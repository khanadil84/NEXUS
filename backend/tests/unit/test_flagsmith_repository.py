from app.integrations.flagsmith.models import VariantAssignment
from app.integrations.flagsmith.repository import SQLiteAssignmentRepository


def make_assignment(variant="interactive"):
    return VariantAssignment(
        participant_id="participant-001",
        feature_name="nexus_decision_experience",
        experience=variant,
        assigned_variant=variant,
        enrolled=True,
        flag_enabled=True,
        is_default=False,
        experiment_name="NEXUS Decision Experience",
    )


def test_repository_saves_and_retrieves_assignment(tmp_path):
    repository = SQLiteAssignmentRepository(
        tmp_path / "nexus_test.db"
    )
    assignment = make_assignment()

    saved = repository.get_or_create(
        assignment.participant_id,
        assignment.feature_name,
        lambda: assignment,
    )

    retrieved = repository.get(
        assignment.participant_id,
        assignment.feature_name,
    )

    assert saved == assignment
    assert retrieved == assignment


def test_existing_assignment_is_not_replaced(tmp_path):
    repository = SQLiteAssignmentRepository(
        tmp_path / "nexus_test.db"
    )
    original = make_assignment("interactive")

    repository.get_or_create(
        original.participant_id,
        original.feature_name,
        lambda: original,
    )

    def unexpected_factory():
        raise AssertionError("Existing assignment must be reused.")

    result = repository.get_or_create(
        original.participant_id,
        original.feature_name,
        unexpected_factory,
    )

    assert result.assigned_variant == "interactive"


def test_different_participants_have_separate_assignments(tmp_path):
    repository = SQLiteAssignmentRepository(
        tmp_path / "nexus_test.db"
    )

    first = make_assignment("interactive")
    second = VariantAssignment(
        participant_id="participant-002",
        feature_name="nexus_decision_experience",
        experience="control",
        enrolled=False,
    )

    repository.get_or_create(
        first.participant_id,
        first.feature_name,
        lambda: first,
    )
    repository.get_or_create(
        second.participant_id,
        second.feature_name,
        lambda: second,
    )

    assert repository.get(first.participant_id, first.feature_name) == first
    assert repository.get(second.participant_id, second.feature_name) == second