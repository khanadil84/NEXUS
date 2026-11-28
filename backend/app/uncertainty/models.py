from typing import Literal

from pydantic import BaseModel, Field, model_validator

from app.simulation.models import SimulationAssumptions

EvidenceStatus = Literal[
    "observed",
    "assumption",
    "estimated",
    "unknown",
]


class EvidenceMetadata(BaseModel):
    status: EvidenceStatus
    source: str | None = None
    confidence: float | None = Field(default=None, ge=0, le=1)
    note: str | None = None

    @model_validator(mode="after")
    def validate_observed_source(self):
        if self.status == "observed" and not self.source:
            raise ValueError(
                "Observed evidence must include a source."
            )
        return self


class UncertaintyMapRequest(BaseModel):
    assumptions: SimulationAssumptions = Field(
        default_factory=SimulationAssumptions
    )
    evidence: dict[str, EvidenceMetadata] = Field(
        default_factory=dict
    )

    @model_validator(mode="after")
    def validate_evidence_fields(self):
        valid_fields = set(SimulationAssumptions.model_fields)
        invalid_fields = set(self.evidence) - valid_fields

        if invalid_fields:
            raise ValueError(
                "Unknown simulation input fields: "
                + ", ".join(sorted(invalid_fields))
            )

        return self


class UncertaintyItem(BaseModel):
    field_name: str
    label: str
    configured_value: float
    unit: str
    status: EvidenceStatus
    source: str | None
    confidence: float | None
    note: str | None


class UncertaintyMapResponse(BaseModel):
    analysis_type: str
    total_inputs: int
    counts: dict[str, int]
    items: list[UncertaintyItem]
    unverified_inputs: list[str]
    interpretation: str