from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ExperimentVariant = Literal["control", "interactive"]


class VariantAssignment(BaseModel):
    """Result of evaluating a participant's experiment assignment."""

    model_config = ConfigDict(frozen=True)

    participant_id: str
    feature_name: str
    experience: ExperimentVariant
    assigned_variant: str | None = None
    enrolled: bool = False
    flag_enabled: bool = False
    is_default: bool = True
    experiment_name: str | None = None
    reason: str | None = None


class DecisionEventResult(BaseModel):
    """Result of attempting to record a decision outcome."""

    recorded: bool
    event_name: str = "decision_correct"
    reason: str


class VariantEvaluationRequest(BaseModel):
    """Request to evaluate a participant for the NEXUS experiment."""

    participant_id: str = Field(
        min_length=8,
        max_length=128,
        pattern=r"^[A-Za-z0-9._:-]+$",
        description="Opaque, stable participant identifier; never an email.",
    )


class DecisionOutcomeRequest(BaseModel):
    participant_id: str = Field(
        min_length=8, max_length=128, pattern=r"^[A-Za-z0-9._:-]+$"
    )
    decision_id: str = Field(
        min_length=8, max_length=128, pattern=r"^[A-Za-z0-9._:-]+$"
    )
    correct: bool


class DecisionOutcomeResponse(BaseModel):
    recorded: bool
    duplicate: bool = False
    event_eligible: bool = False
    event_status: str
    reason: str


class FlagsmithStatusResponse(BaseModel):
    enabled: bool
    mode: Literal["live", "local_fallback"]
    feature_name: str
    conversion_tracking_ready: bool
