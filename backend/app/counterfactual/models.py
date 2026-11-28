from pydantic import BaseModel, Field

from app.simulation.models import (
    ScenarioSummary,
    SimulationAssumptions,
)


class CounterfactualRequest(BaseModel):
    runs: int = Field(default=5000, ge=100, le=50000)
    seed: int = Field(default=42, ge=0)
    baseline_policy_name: str = "7-day refund policy"
    alternative_policy_name: str = "30-day refund policy"
    assumptions: SimulationAssumptions = Field(
        default_factory=SimulationAssumptions
    )


class CounterfactualMetric(BaseModel):
    mean: float
    median: float
    p05: float
    p95: float


class CounterfactualReplayResponse(BaseModel):
    analysis_type: str
    runs: int
    seed: int
    baseline: ScenarioSummary
    alternative: ScenarioSummary
    net_revenue_difference: CounterfactualMetric
    operating_profit_difference: CounterfactualMetric
    probability_alternative_more_profitable: float
    assumptions: dict[str, float]
    interpretation: str