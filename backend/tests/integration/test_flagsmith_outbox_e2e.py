import sqlite3

from app.integrations.flagsmith.models import VariantAssignment
from app.integrations.flagsmith.processor import FlagsmithOutboxProcessor
from app.integrations.flagsmith.repository import SQLiteAssignmentRepository
from app.integrations.flagsmith.sender import EventSendResult

FEATURE = "nexus_decision_experience"


def create_enrolled_assignment(repository, participant_id):
    assignment = VariantAssignment(
        participant_id=participant_id,
        feature_name=FEATURE,
        experience="interactive",
        assigned_variant="interactive",
        enrolled=True,
        flag_enabled=True,
        is_default=False,
        experiment_name="NEXUS Decision Experience",
    )

    return repository.get_or_create(
        participant_id=participant_id,
        feature_name=FEATURE,
        factory=lambda: assignment,
    )


class FakeSender:
    def __init__(self, results):
        self.results = list(results)
        self.sent_events = []

    def send(self, outcome):
        self.sent_events.append(dict(outcome))
        return self.results.pop(0)


def read_outcome(database_path, participant_id, decision_id):
    with sqlite3.connect(database_path) as connection:
        return connection.execute(
            """
            SELECT event_status, attempts, assigned_variant
            FROM decision_outcomes
            WHERE participant_id = ? AND decision_id = ?
            """,
            (participant_id, decision_id),
        ).fetchone()


def test_complete_local_outbox_flow_reaches_delivered(tmp_path):
    database_path = tmp_path / "nexus-e2e.db"
    repository = SQLiteAssignmentRepository(database_path)

    participant_id = "participant-e2e-001"
    decision_id = "decision-e2e-001"

    create_enrolled_assignment(repository, participant_id)

    outcome = repository.record_outcome(
        participant_id=participant_id,
        feature_name=FEATURE,
        decision_id=decision_id,
        correct=True,
    )

    assert outcome["recorded"] is True
    assert outcome["event_eligible"] is True
    assert outcome["event_status"] == "pending"

    sender = FakeSender([
        EventSendResult(status="delivered", status_code=202)
    ])

    processor = FlagsmithOutboxProcessor(
        repository=repository,
        sender=sender,
    )

    summary = processor.process_pending()

    assert summary.claimed == 1
    assert summary.delivered == 1
    assert summary.retried == 0
    assert summary.failed == 0
    assert summary.state_conflicts == 0

    saved = read_outcome(database_path, participant_id, decision_id)

    assert saved == ("delivered", 1, "interactive")
    assert len(sender.sent_events) == 1
    assert sender.sent_events[0]["decision_id"] == decision_id
    assert sender.sent_events[0]["assigned_variant"] == "interactive"


def test_local_outbox_retries_then_delivers(tmp_path):
    database_path = tmp_path / "nexus-retry.db"
    repository = SQLiteAssignmentRepository(database_path)

    participant_id = "participant-e2e-002"
    decision_id = "decision-e2e-002"

    create_enrolled_assignment(repository, participant_id)

    repository.record_outcome(
        participant_id=participant_id,
        feature_name=FEATURE,
        decision_id=decision_id,
        correct=True,
    )

    sender = FakeSender([
        EventSendResult(
            status="retry",
            status_code=503,
            error="Temporary test failure.",
        ),
        EventSendResult(status="delivered", status_code=202),
    ])

    processor = FlagsmithOutboxProcessor(
        repository=repository,
        sender=sender,
    )

    first = processor.process_pending()

    assert first.claimed == 1
    assert first.retried == 1
    assert first.delivered == 0

    retry_state = read_outcome(
        database_path,
        participant_id,
        decision_id,
    )
    assert retry_state[0] == "retry"
    assert retry_state[1] == 1

    second = processor.process_pending()

    assert second.claimed == 1
    assert second.delivered == 1
    assert second.retried == 0

    final_state = read_outcome(
        database_path,
        participant_id,
        decision_id,
    )
    assert final_state[0] == "delivered"
    assert final_state[1] == 2
    assert len(sender.sent_events) == 2


def test_incorrect_outcome_never_reaches_sender(tmp_path):
    database_path = tmp_path / "nexus-ineligible.db"
    repository = SQLiteAssignmentRepository(database_path)

    participant_id = "participant-e2e-003"
    decision_id = "decision-e2e-003"

    create_enrolled_assignment(repository, participant_id)

    outcome = repository.record_outcome(
        participant_id=participant_id,
        feature_name=FEATURE,
        decision_id=decision_id,
        correct=False,
    )

    assert outcome["event_eligible"] is False
    assert outcome["event_status"] == "not_eligible"

    sender = FakeSender([])
    processor = FlagsmithOutboxProcessor(
        repository=repository,
        sender=sender,
    )

    summary = processor.process_pending()

    assert summary.claimed == 0
    assert summary.delivered == 0
    assert sender.sent_events == []

    saved = read_outcome(database_path, participant_id, decision_id)
    assert saved[0] == "not_eligible"