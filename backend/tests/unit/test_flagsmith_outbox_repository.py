import pytest
from app.integrations.flagsmith.models import VariantAssignment
from app.integrations.flagsmith.repository import SQLiteAssignmentRepository

FEATURE = "nexus_decision_experience"


def setup_pending(repository):
    assignment = VariantAssignment(
        participant_id="participant-001",
        feature_name=FEATURE,
        experience="interactive",
        assigned_variant="interactive",
        enrolled=True,
        flag_enabled=True,
        is_default=False,
    )
    repository.get_or_create(
        assignment.participant_id,
        FEATURE,
        lambda: assignment,
    )
    repository.record_outcome(
        assignment.participant_id,
        FEATURE,
        "decision-001",
        correct=True,
    )
    return assignment


def test_claim_changes_pending_event_to_processing(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "outbox.db")
    setup_pending(repository)

    claimed = repository.claim_pending_outcomes()

    assert len(claimed) == 1
    assert claimed[0]["event_status"] == "processing"
    assert claimed[0]["attempts"] == 1


def test_active_claim_is_not_claimed_twice(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "outbox.db")
    setup_pending(repository)

    first = repository.claim_pending_outcomes()
    second = repository.claim_pending_outcomes()

    assert len(first) == 1
    assert second == []


def test_expired_claim_can_be_recovered(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "outbox.db")
    setup_pending(repository)

    first = repository.claim_pending_outcomes(lease_seconds=300)
    second = repository.claim_pending_outcomes(lease_seconds=0)

    assert len(first) == 1
    assert len(second) == 1
    assert second[0]["attempts"] == 2


def test_retry_can_be_claimed_again(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "outbox.db")
    assignment = setup_pending(repository)

    repository.claim_pending_outcomes()
    status = repository.mark_event_retry(
        assignment.participant_id,
        "decision-001",
        "Temporary network failure",
    )
    claimed_again = repository.claim_pending_outcomes()

    assert status == "retry"
    assert len(claimed_again) == 1
    assert claimed_again[0]["attempts"] == 2


def test_exhausted_retries_become_failed(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "outbox.db")
    assignment = setup_pending(repository)

    repository.claim_pending_outcomes(max_attempts=1)
    status = repository.mark_event_retry(
        assignment.participant_id,
        "decision-001",
        "Temporary failure",
        max_attempts=1,
    )

    assert status == "failed"
    assert repository.claim_pending_outcomes(max_attempts=1) == []


def test_delivered_event_cannot_be_claimed_again(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "outbox.db")
    assignment = setup_pending(repository)

    repository.claim_pending_outcomes()
    delivered = repository.mark_event_delivered(
        assignment.participant_id,
        "decision-001",
    )

    assert delivered is True
    assert repository.claim_pending_outcomes() == []


def test_permanent_failure_is_not_retried(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "outbox.db")
    assignment = setup_pending(repository)

    repository.claim_pending_outcomes()
    failed = repository.mark_event_failed(
        assignment.participant_id,
        "decision-001",
        "Invalid environment key",
    )

    assert failed is True
    assert repository.claim_pending_outcomes() == []


def test_retry_requires_a_claimed_event(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "outbox.db")
    assignment = setup_pending(repository)

    with pytest.raises(ValueError, match="currently claimed"):
        repository.mark_event_retry(
            assignment.participant_id,
            "decision-001",
            "Failure",
        )