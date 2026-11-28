import sqlite3
from collections.abc import Callable, Iterator
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from pathlib import Path

from app.integrations.flagsmith.models import VariantAssignment


class SQLiteAssignmentRepository:
    """Persist experiment assignments and manage the decision event outbox."""

    def __init__(self, database_path: str | Path) -> None:
        self.database_path = Path(database_path)
        self.database_path.parent.mkdir(parents=True, exist_ok=True)
        self._initialize()

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        connection = sqlite3.connect(self.database_path, timeout=10)
        connection.row_factory = sqlite3.Row
        try:
            yield connection
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.close()

    def _initialize(self) -> None:
        with self._connect() as connection:
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS experiment_assignments (
                    participant_id TEXT NOT NULL,
                    feature_name TEXT NOT NULL,
                    experience TEXT NOT NULL,
                    assigned_variant TEXT,
                    enrolled INTEGER NOT NULL,
                    flag_enabled INTEGER NOT NULL,
                    is_default INTEGER NOT NULL,
                    experiment_name TEXT,
                    reason TEXT,
                    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (participant_id, feature_name)
                )
                """
            )
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS decision_outcomes (
                    participant_id TEXT NOT NULL,
                    feature_name TEXT NOT NULL,
                    decision_id TEXT NOT NULL,
                    correct INTEGER NOT NULL,
                    assigned_variant TEXT,
                    event_eligible INTEGER NOT NULL,
                    event_status TEXT NOT NULL,
                    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (participant_id, decision_id)
                )
                """
            )

            # Safe, additive migration for databases created by earlier steps.
            columns = {
                row["name"]
                for row in connection.execute(
                    "PRAGMA table_info(decision_outcomes)"
                ).fetchall()
            }
            migrations = {
                "attempts": "INTEGER NOT NULL DEFAULT 0",
                "claimed_at": "TEXT",
                "last_error": "TEXT",
                "updated_at": "TEXT",
            }
            for name, definition in migrations.items():
                if name not in columns:
                    connection.execute(
                        f"ALTER TABLE decision_outcomes ADD COLUMN {name} {definition}"
                    )

    @staticmethod
    def _from_row(row: sqlite3.Row) -> VariantAssignment:
        return VariantAssignment(
            participant_id=row["participant_id"],
            feature_name=row["feature_name"],
            experience=row["experience"],
            assigned_variant=row["assigned_variant"],
            enrolled=bool(row["enrolled"]),
            flag_enabled=bool(row["flag_enabled"]),
            is_default=bool(row["is_default"]),
            experiment_name=row["experiment_name"],
            reason=row["reason"],
        )

    def get(
        self, participant_id: str, feature_name: str
    ) -> VariantAssignment | None:
        with self._connect() as connection:
            row = connection.execute(
                """
                SELECT * FROM experiment_assignments
                WHERE participant_id = ? AND feature_name = ?
                """,
                (participant_id, feature_name),
            ).fetchone()
        return self._from_row(row) if row else None

    def get_or_create(
        self,
        participant_id: str,
        feature_name: str,
        factory: Callable[[], VariantAssignment],
    ) -> VariantAssignment:
        """Return an existing assignment or create it once."""
        with self._connect() as connection:
            connection.execute("BEGIN IMMEDIATE")
            row = connection.execute(
                """
                SELECT * FROM experiment_assignments
                WHERE participant_id = ? AND feature_name = ?
                """,
                (participant_id, feature_name),
            ).fetchone()
            if row:
                return self._from_row(row)

            assignment = factory()
            connection.execute(
                """
                INSERT INTO experiment_assignments (
                    participant_id, feature_name, experience,
                    assigned_variant, enrolled, flag_enabled,
                    is_default, experiment_name, reason
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    assignment.participant_id,
                    assignment.feature_name,
                    assignment.experience,
                    assignment.assigned_variant,
                    int(assignment.enrolled),
                    int(assignment.flag_enabled),
                    int(assignment.is_default),
                    assignment.experiment_name,
                    assignment.reason,
                ),
            )
            return assignment

    def record_outcome(
        self,
        participant_id: str,
        feature_name: str,
        decision_id: str,
        correct: bool,
    ) -> dict[str, object]:
        """Store a verified outcome once; never send an event here."""
        if not participant_id or not participant_id.strip():
            raise ValueError("A participant ID is required.")
        if not feature_name or not feature_name.strip():
            raise ValueError("A feature name is required.")
        if not decision_id or not decision_id.strip():
            raise ValueError("A decision ID is required.")

        with self._connect() as connection:
            connection.execute("BEGIN IMMEDIATE")
            existing = connection.execute(
                """
                SELECT * FROM decision_outcomes
                WHERE participant_id = ? AND decision_id = ?
                """,
                (participant_id, decision_id),
            ).fetchone()

            if existing:
                return {
                    "recorded": False,
                    "duplicate": True,
                    "event_eligible": bool(existing["event_eligible"]),
                    "event_status": existing["event_status"],
                    "reason": "This decision outcome has already been recorded.",
                }

            assignment = connection.execute(
                """
                SELECT * FROM experiment_assignments
                WHERE participant_id = ? AND feature_name = ?
                """,
                (participant_id, feature_name),
            ).fetchone()
            if assignment is None:
                raise ValueError(
                    "No saved experiment assignment exists for this participant."
                )

            enrolled = bool(assignment["enrolled"])
            variant = assignment["assigned_variant"]
            eligible = bool(
                correct and enrolled and variant in {"control", "interactive"}
            )
            status = "pending" if eligible else "not_eligible"

            connection.execute(
                """
                INSERT INTO decision_outcomes (
                    participant_id, feature_name, decision_id, correct,
                    assigned_variant, event_eligible, event_status,
                    attempts, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
                """,
                (
                    participant_id,
                    feature_name,
                    decision_id,
                    int(correct),
                    variant,
                    int(eligible),
                    status,
                    datetime.now(UTC).isoformat(),
                ),
            )
            return {
                "recorded": True,
                "duplicate": False,
                "event_eligible": eligible,
                "event_status": status,
                "reason": (
                    "Verified outcome saved for event processing."
                    if eligible
                    else "Outcome saved without a positive experiment event."
                ),
            }

    def claim_pending_outcomes(
        self,
        limit: int = 50,
        max_attempts: int = 5,
        lease_seconds: int = 300,
    ) -> list[dict[str, object]]:
        """
        Atomically claim pending/retry events.

        Expired processing claims can be recovered after a worker crash.
        """
        if limit < 1 or max_attempts < 1 or lease_seconds < 0:
            raise ValueError("Invalid outbox claim settings.")

        now = datetime.now(UTC)
        now_text = now.isoformat()
        expired_before = (now - timedelta(seconds=lease_seconds)).isoformat()

        with self._connect() as connection:
            connection.execute("BEGIN IMMEDIATE")
            rows = connection.execute(
                """
                SELECT participant_id, feature_name, decision_id,
                       assigned_variant, attempts
                FROM decision_outcomes
                WHERE event_eligible = 1
                  AND attempts < ?
                  AND (
                    event_status IN ('pending', 'retry')
                    OR (
                        event_status = 'processing'
                        AND claimed_at <= ?
                    )
                  )
                ORDER BY created_at, participant_id, decision_id
                LIMIT ?
                """,
                (max_attempts, expired_before, limit),
            ).fetchall()

            claimed = []
            for row in rows:
                connection.execute(
                    """
                    UPDATE decision_outcomes
                    SET event_status = 'processing',
                        attempts = attempts + 1,
                        claimed_at = ?,
                        updated_at = ?,
                        last_error = NULL
                    WHERE participant_id = ? AND decision_id = ?
                    """,
                    (now_text, now_text, row["participant_id"], row["decision_id"]),
                )
                item = dict(row)
                item["attempts"] = int(row["attempts"]) + 1
                item["event_status"] = "processing"
                claimed.append(item)

            return claimed

    def mark_event_delivered(
        self, participant_id: str, decision_id: str
    ) -> bool:
        """Mark a claimed outcome delivered after confirmed HTTP success."""
        with self._connect() as connection:
            cursor = connection.execute(
                """
                UPDATE decision_outcomes
                SET event_status = 'delivered',
                    claimed_at = NULL,
                    last_error = NULL,
                    updated_at = ?
                WHERE participant_id = ? AND decision_id = ?
                  AND event_status = 'processing'
                """,
                (
                    datetime.now(UTC).isoformat(),
                    participant_id,
                    decision_id,
                ),
            )
            return cursor.rowcount == 1

    def mark_event_retry(
        self,
        participant_id: str,
        decision_id: str,
        error: str,
        max_attempts: int = 5,
    ) -> str:
        """Schedule another attempt or mark the event failed."""
        if max_attempts < 1:
            raise ValueError("max_attempts must be at least 1.")

        with self._connect() as connection:
            row = connection.execute(
                """
                SELECT attempts, event_status FROM decision_outcomes
                WHERE participant_id = ? AND decision_id = ?
                """,
                (participant_id, decision_id),
            ).fetchone()
            if row is None or row["event_status"] != "processing":
                raise ValueError("No currently claimed event exists.")

            status = "failed" if row["attempts"] >= max_attempts else "retry"
            connection.execute(
                """
                UPDATE decision_outcomes
                SET event_status = ?,
                    claimed_at = NULL,
                    last_error = ?,
                    updated_at = ?
                WHERE participant_id = ? AND decision_id = ?
                """,
                (
                    status,
                    error[:500],
                    datetime.now(UTC).isoformat(),
                    participant_id,
                    decision_id,
                ),
            )
            return status

    def mark_event_failed(
        self, participant_id: str, decision_id: str, error: str
    ) -> bool:
        """Mark a claimed event permanently rejected."""
        with self._connect() as connection:
            cursor = connection.execute(
                """
                UPDATE decision_outcomes
                SET event_status = 'failed',
                    claimed_at = NULL,
                    last_error = ?,
                    updated_at = ?
                WHERE participant_id = ? AND decision_id = ?
                  AND event_status = 'processing'
                """,
                (
                    error[:500],
                    datetime.now(UTC).isoformat(),
                    participant_id,
                    decision_id,
                ),
            )
            return cursor.rowcount == 1