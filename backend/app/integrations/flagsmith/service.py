from collections.abc import Mapping
from typing import Any

from app.integrations.flagsmith.models import (
    DecisionEventResult,
    VariantAssignment,
)


class FlagsmithExperimentService:
    """Evaluate experiment variants and record qualified outcomes."""

    ALLOWED_VARIANTS = {"control", "interactive"}

    def __init__(self, client: Any | None) -> None:
        self.client = client

    def evaluate_variant(
        self,
        feature_name: str,
        participant_id: str,
        traits: Mapping[str, Any] | None = None,
    ) -> VariantAssignment:
        """
        Evaluate a feature for an opaque, stable participant identity.

        The SDK records exposure only for a valid enrolled experiment
        assignment. A fallback is never treated as enrollment.
        """

        if not participant_id or not participant_id.strip():
            raise ValueError("A non-empty participant ID is required.")

        if not feature_name or not feature_name.strip():
            raise ValueError("A feature name is required.")

        if self.client is None:
            return VariantAssignment(
                participant_id=participant_id,
                feature_name=feature_name,
                experience="control",
                assigned_variant=None,
                enrolled=False,
                flag_enabled=False,
                is_default=True,
                reason="Flagsmith is disabled; local control experience used.",
            )

        flag = self.client.get_experiment_flag(
            feature_name=feature_name,
            identifier=participant_id,
            traits=traits,
        )

        experiment = getattr(flag, "experiment", None)
        is_default = bool(getattr(flag, "is_default", False))
        enabled = bool(flag.enabled)

        candidate_variant = getattr(flag, "variant", None)

        enrolled = bool(
            enabled
            and not is_default
            and experiment is not None
            and experiment.in_experiment
            and candidate_variant in self.ALLOWED_VARIANTS
        )

        assigned_variant = candidate_variant if enrolled else None
        experience = assigned_variant if enrolled else "control"

        reason = getattr(flag, "reason", None)

        if not enrolled and not reason:
            reason = "No valid experiment enrollment was returned."

        return VariantAssignment(
            participant_id=participant_id,
            feature_name=feature_name,
            experience=experience,
            assigned_variant=assigned_variant,
            enrolled=enrolled,
            flag_enabled=enabled,
            is_default=is_default,
            experiment_name=(
                experiment.name if experiment is not None else None
            ),
            reason=reason,
        )

    def record_decision_outcome(
        self,
        assignment: VariantAssignment,
        correct: bool,
        decision_id: str,
    ) -> DecisionEventResult:
        """
        Record a positive conversion only for a correct completed task.

        Incorrect outcomes are not sent as decision_correct events.
        """

        if not decision_id or not decision_id.strip():
            raise ValueError("A decision ID is required.")

        if not correct:
            return DecisionEventResult(
                recorded=False,
                reason="Decision was not correct; no positive event sent.",
            )

        if not assignment.enrolled:
            return DecisionEventResult(
                recorded=False,
                reason="Participant is not enrolled in the experiment.",
            )

        if self.client is None:
            return DecisionEventResult(
                recorded=False,
                reason="Flagsmith client is unavailable.",
            )

        self.client.track_event(
            event="decision_correct",
            identifier=assignment.participant_id,
            value=1,
            metadata={
                "decision_id": decision_id,
                "variant": assignment.assigned_variant,
            },
        )

        return DecisionEventResult(
            recorded=True,
            reason="Correct decision event submitted to Flagsmith.",
        )