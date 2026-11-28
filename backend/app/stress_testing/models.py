from pydantic import BaseModel, Field

from app.simulation.models import SimulationAssumptions


class StressTestRequest(BaseModel):
    runs: int = Field(default=5000, ge=100, le=50000)
    seed: int = Field(default=42, ge=0)
    assumptions: SimulationAssumptions = Field(
        default_factory=SimulationAssumptions
    )


class StressScenarioResult(BaseModel):
    scenario_id: str
    scenario_name: str
    description: str
    changed_assumptions: dict[str, float]
    baseline_mean_profit: float
    alternative_mean_profit: float
    mean_profit_difference: float
    probability_alternative_more_profitable: float
    interpretation: str


class StressTestResponse(BaseModel):
    analysis_type: str
    runs_per_scenario: int
    seed: int
    scenario_count: int
    results: list[StressScenarioResult]
    overall_interpretation: str