from pydantic import BaseModel

from app.simulation.models import SimulationAssumptions


class SensitivityRequest(BaseModel):
    assumptions: SimulationAssumptions


class SensitivityItem(BaseModel):
    parameter: str
    baseline_value: float
    low_value: float
    high_value: float
    profit_difference_at_low: float
    profit_difference_at_high: float
    impact_range: float


class SensitivityResponse(BaseModel):
    methodology: str
    baseline_profit_difference: float
    results: list[SensitivityItem]
    interpretation: str