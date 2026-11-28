import sqlite3

import pytest
from app.integrations.flagsmith.models import VariantAssignment
from app.integrations.flagsmith.processor import FlagsmithOutboxProcessor
from app.integrations.flagsmith.repository import SQLiteAssignmentRepository
from app.integrations.flagsmith.sender import EventSendResult

FEATURE = "nexus_decision_experience"


class FakeSender:
    def __init__(self, result=None, exception=None):
        self.result = result or EventSendResult("delivered", status_code=202)
        self.exception = exception
        self.calls = []

    def send(self, outcome):
        self.calls.append(outcome)
        if self.exception:
            raise self.exception
        return self.result


def create_repository(tmp_path):
    return SQLiteAssignmentRepository(tmp_path / "nexus.db")


def add_outcome(repository, participant_id="participant-001",
                decision_id="decision-001", correct=True):
    assignment = VariantAssignment(
        participant_id=participant_id,
        feature_name=FEATURE,
        experience="interactive",
        assigned_variant="interactive",
        enrolled=True,
        flag_enabled=True,
        is_default=False,
    )
    repository.get_or_create(
        participant_id,
        FEATURE,
        lambda: assignment,
    )
    repository.record_outcome(
        participant_id,
        FEATURE,
        decision_id,
        correct,
    )


def read_outcome(repository, participant_id="participant-001",
                 decision_id="decision-001"):
    with sqlite3.connect(repository.database_path) as connection:
        connection.row_factory = sqlite3.Row
        row = connection.execute(
            """
            SELECT event_status, attempts, last_error
            FROM decision_outcomes
            WHERE participant_id = ? AND decision_id = ?
            """,
            (participant_id, decision_id),
        ).fetchone()
        return dict(row) if row else None


def test_successful_event_is_marked_delivered(tmp_path):
    repository = create_repository(tmp_path)
    add_outcome(repository)
    sender = FakeSender()

    processor = FlagsmithOutboxProcessor(repository, sender)
    summary = processor.process_pending()

    assert summary.claimed == 1
    assert summary.delivered == 1
    assert summary.retried == 0
    assert summary.failed == 0
    assert read_outcome(repository)["event_status"] == "delivered"
    assert len(sender.calls) == 1


def test_temporary_failure_is_scheduled_for_retry(tmp_path):
    repository = create_repository(tmp_path)
    add_outcome(repository)
    sender = FakeSender(
        EventSendResult("retry", status_code=503, error="Temporary failure.")
    )

    summary = FlagsmithOutboxProcessor(
        repository, sender
    ).process_pending()

    row = read_outcome(repository)
    assert summary.retried == 1
    assert row["event_status"] == "retry"
    assert row["attempts"] == 1


def test_retry_exhaustion_marks_event_failed(tmp_path):
    repository = create_repository(tmp_path)
    add_outcome(repository)
    sender = FakeSender(EventSendResult("retry", error="Timeout."))

    summary = FlagsmithOutboxProcessor(
        repository,
        sender,
        max_attempts=1,
    ).process_pending()

    assert summary.failed == 1
    assert read_outcome(repository)["event_status"] == "failed"


def test_permanent_failure_is_not_retried(tmp_path):
    repository = create_repository(tmp_path)
    add_outcome(repository)
    sender = FakeSender(
        EventSendResult("failed", status_code=403, error="Rejected.")
    )

    summary = FlagsmithOutboxProcessor(
        repository, sender
    ).process_pending()

    assert summary.failed == 1
    assert read_outcome(repository)["event_status"] == "failed"


def test_unexpected_sender_exception_is_retryable(tmp_path):
    repository = create_repository(tmp_path)
    add_outcome(repository)
    sender = FakeSender(exception=RuntimeError("simulated failure"))

    summary = FlagsmithOutboxProcessor(
        repository, sender
    ).process_pending()

    row = read_outcome(repository)
    assert summary.retried == 1
    assert row["event_status"] == "retry"
    assert row["last_error"] == "Unexpected sender error."


def test_empty_outbox_does_not_call_sender(tmp_path):
    repository = create_repository(tmp_path)
    sender = FakeSender()

    summary = FlagsmithOutboxProcessor(
        repository, sender
    ).process_pending()

    assert summary.claimed == 0
    assert summary.delivered == 0
    assert sender.calls == []


def test_ineligible_outcome_is_not_claimed(tmp_path):
    repository = create_repository(tmp_path)
    add_outcome(repository, correct=False)
    sender = FakeSender()

    summary = FlagsmithOutboxProcessor(
        repository, sender
    ).process_pending()

    assert summary.claimed == 0
    assert sender.calls == []


def test_batch_size_limits_processing(tmp_path):
    repository = create_repository(tmp_path)
    add_outcome(repository, "participant-001", "decision-001")
    add_outcome(repository, "participant-002", "decision-002")
    sender = FakeSender()

    summary = FlagsmithOutboxProcessor(
        repository,
        sender,
        batch_size=1,
    ).process_pending()

    assert summary.claimed == 1
    assert summary.delivered == 1
    assert len(sender.calls) == 1


def test_invalid_processor_settings_are_rejected(tmp_path):
    repository = create_repository(tmp_path)
    sender = FakeSender()

    with pytest.raises(ValueError):
        FlagsmithOutboxProcessor(repository, sender, batch_size=0)

    with pytest.raises(ValueError):
        FlagsmithOutboxProcessor(repository, sender, max_attempts=0)