from typing import Any, Literal

from pydantic import BaseModel, Field

from app.simulation.models import SimulationAssumptions
from app.uncertainty.models import EvidenceMetadata


class DecisionReportRequest(BaseModel):
    runs: int = Field(default=5000, ge=100, le=50000)
    seed: int = 42
    baseline_policy_name: str = "7-day refund policy"
    alternative_policy_name: str = "30-day refund policy"
    assumptions: SimulationAssumptions = Field(
        default_factory=SimulationAssumptions
    )
    evidence: dict[str, EvidenceMetadata] = Field(default_factory=dict)


class DecisionSummary(BaseModel):
    decision_status: Literal["review_required"] = "review_required"
    model_signal: str
    alternative_win_probability: float
    key_findings: list[str]
    limitations: list[str]
    human_review_required: bool = True


class DecisionReportResponse(BaseModel):
    report_name: str
    runs: int
    seed: int
    causal_analysis: dict[str, Any]
    simulation: dict[str, Any]
    counterfactual: dict[str, Any]
    uncertainty: dict[str, Any]
    stress_testing: dict[str, Any]
    decision_summary: DecisionSummary