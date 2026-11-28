import pytest
from app.integrations.flagsmith.models import VariantAssignment
from app.integrations.flagsmith.repository import SQLiteAssignmentRepository

FEATURE = "nexus_decision_experience"


def make_assignment(
    participant_id="participant-001",
    enrolled=True,
    variant="interactive",
):
    return VariantAssignment(
        participant_id=participant_id,
        feature_name=FEATURE,
        experience=variant,
        assigned_variant=variant if enrolled else None,
        enrolled=enrolled,
        flag_enabled=enrolled,
        is_default=not enrolled,
        experiment_name="NEXUS Decision Experience" if enrolled else None,
    )


def save_assignment(repository, assignment):
    return repository.get_or_create(
        assignment.participant_id,
        assignment.feature_name,
        lambda: assignment,
    )


def test_correct_enrolled_outcome_becomes_pending(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "test.db")
    assignment = make_assignment()
    save_assignment(repository, assignment)

    result = repository.record_outcome(
        assignment.participant_id,
        FEATURE,
        "decision-001",
        correct=True,
    )

    assert result["recorded"] is True
    assert result["duplicate"] is False
    assert result["event_eligible"] is True
    assert result["event_status"] == "pending"


def test_duplicate_outcome_is_not_recorded_twice(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "test.db")
    assignment = make_assignment()
    save_assignment(repository, assignment)

    first = repository.record_outcome(
        assignment.participant_id,
        FEATURE,
        "decision-002",
        correct=True,
    )

    second = repository.record_outcome(
        assignment.participant_id,
        FEATURE,
        "decision-002",
        correct=True,
    )

    assert first["recorded"] is True
    assert second["recorded"] is False
    assert second["duplicate"] is True


def test_incorrect_outcome_is_not_eligible_for_positive_event(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "test.db")
    assignment = make_assignment()
    save_assignment(repository, assignment)

    result = repository.record_outcome(
        assignment.participant_id,
        FEATURE,
        "decision-003",
        correct=False,
    )

    assert result["recorded"] is True
    assert result["event_eligible"] is False
    assert result["event_status"] == "not_eligible"


def test_non_enrolled_participant_is_not_event_eligible(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "test.db")
    assignment = make_assignment(
        participant_id="participant-002",
        enrolled=False,
        variant="control",
    )
    save_assignment(repository, assignment)

    result = repository.record_outcome(
        assignment.participant_id,
        FEATURE,
        "decision-004",
        correct=True,
    )

    assert result["recorded"] is True
    assert result["event_eligible"] is False
    assert result["event_status"] == "not_eligible"


def test_outcome_requires_existing_assignment(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "test.db")

    with pytest.raises(ValueError, match="No saved experiment assignment"):
        repository.record_outcome(
            "participant-003",
            FEATURE,
            "decision-005",
            correct=True,
        )


def test_outcome_requires_decision_id(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "test.db")
    assignment = make_assignment()
    save_assignment(repository, assignment)

    with pytest.raises(ValueError, match="decision ID"):
        repository.record_outcome(
            assignment.participant_id,
            FEATURE,
            "",
            correct=True,
        )