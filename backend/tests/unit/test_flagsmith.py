from types import SimpleNamespace

import pytest
from app.integrations.flagsmith.models import VariantAssignment
from app.integrations.flagsmith.service import FlagsmithExperimentService


class FakeFlagsmithClient:
    def __init__(self, flag):
        self.flag = flag
        self.evaluation_calls = []
        self.event_calls = []

    def get_experiment_flag(self, **kwargs):
        self.evaluation_calls.append(kwargs)
        return self.flag

    def track_event(self, **kwargs):
        self.event_calls.append(kwargs)


def make_flag(
    variant="interactive",
    enrolled=True,
    enabled=True,
    is_default=False,
):
    experiment = SimpleNamespace(
        in_experiment=enrolled,
        name="NEXUS Decision Experience",
    )

    return SimpleNamespace(
        enabled=enabled,
        variant=variant,
        is_default=is_default,
        experiment=experiment,
        reason=None,
    )


def test_enrolled_participant_receives_interactive_variant():
    client = FakeFlagsmithClient(make_flag())
    service = FlagsmithExperimentService(client)

    result = service.evaluate_variant(
        "nexus_decision_experience",
        "participant-001",
    )

    assert result.enrolled is True
    assert result.experience == "interactive"
    assert result.assigned_variant == "interactive"
    assert result.experiment_name == "NEXUS Decision Experience"


def test_non_enrolled_participant_is_not_counted_as_exposed():
    client = FakeFlagsmithClient(make_flag(enrolled=False))
    service = FlagsmithExperimentService(client)

    result = service.evaluate_variant(
        "nexus_decision_experience",
        "participant-002",
    )

    assert result.enrolled is False
    assert result.assigned_variant is None
    assert result.experience == "control"


def test_default_flag_is_not_experiment_enrollment():
    flag = SimpleNamespace(
        enabled=False,
        variant=None,
        is_default=True,
        experiment=None,
        reason="Default flag returned",
    )

    service = FlagsmithExperimentService(
        FakeFlagsmithClient(flag)
    )

    result = service.evaluate_variant(
        "nexus_decision_experience",
        "participant-003",
    )

    assert result.enrolled is False
    assert result.is_default is True


def test_correct_decision_records_event_for_enrolled_participant():
    client = FakeFlagsmithClient(make_flag())
    service = FlagsmithExperimentService(client)

    assignment = service.evaluate_variant(
        "nexus_decision_experience",
        "participant-004",
    )

    result = service.record_decision_outcome(
        assignment=assignment,
        correct=True,
        decision_id="decision-001",
    )

    assert result.recorded is True
    assert len(client.event_calls) == 1
    assert client.event_calls[0]["event"] == "decision_correct"
    assert client.event_calls[0]["identifier"] == "participant-004"


def test_incorrect_decision_does_not_record_positive_event():
    client = FakeFlagsmithClient(make_flag())
    service = FlagsmithExperimentService(client)

    assignment = service.evaluate_variant(
        "nexus_decision_experience",
        "participant-005",
    )

    result = service.record_decision_outcome(
        assignment=assignment,
        correct=False,
        decision_id="decision-002",
    )

    assert result.recorded is False
    assert len(client.event_calls) == 0


def test_non_enrolled_participant_cannot_record_conversion():
    client = FakeFlagsmithClient(make_flag(enrolled=False))
    service = FlagsmithExperimentService(client)

    assignment = service.evaluate_variant(
        "nexus_decision_experience",
        "participant-006",
    )

    result = service.record_decision_outcome(
        assignment=assignment,
        correct=True,
        decision_id="decision-003",
    )

    assert result.recorded is False
    assert len(client.event_calls) == 0


def test_disabled_service_uses_local_control_without_exposure():
    service = FlagsmithExperimentService(None)

    result = service.evaluate_variant(
        "nexus_decision_experience",
        "participant-007",
    )

    assert result.experience == "control"
    assert result.enrolled is False
    assert result.is_default is True


def test_empty_participant_identity_is_rejected():
    service = FlagsmithExperimentService(None)

    with pytest.raises(ValueError):
        service.evaluate_variant(
            "nexus_decision_experience",
            "",
        )


def test_empty_decision_id_is_rejected():
    service = FlagsmithExperimentService(None)

    assignment = VariantAssignment(
        participant_id="participant-008",
        feature_name="nexus_decision_experience",
        experience="control",
    )

    with pytest.raises(ValueError):
        service.record_decision_outcome(
            assignment,
            correct=True,
            decision_id="",
        )