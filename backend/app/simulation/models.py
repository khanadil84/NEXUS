from pydantic import BaseModel, Field, model_validator


class SimulationAssumptions(BaseModel):
    baseline_orders: int = Field(default=10000, gt=0)
    average_order_value: float = Field(default=75.0, gt=0)
    gross_margin: float = Field(default=0.40, gt=0, le=1)

    baseline_refund_rate: float = Field(default=0.08, ge=0, le=1)
    extended_refund_rate_delta: float = Field(default=0.025, ge=-1, le=1)

    extended_order_volume_uplift: float = Field(default=0.02, ge=-0.5, le=2)

    baseline_support_ticket_rate: float = Field(default=0.04, ge=0, le=1)
    refund_related_tickets_per_refund: float = Field(default=0.35, ge=0)
    support_cost_per_ticket: float = Field(default=4.50, ge=0)
    refund_handling_cost: float = Field(default=3.00, ge=0)

    fraud_loss_rate: float = Field(default=0.008, ge=0, le=1)

    @model_validator(mode="after")
    def validate_extended_refund_rate(self):
        extended_rate = (
            self.baseline_refund_rate
            + self.extended_refund_rate_delta
        )
        if not 0 <= extended_rate <= 1:
            raise ValueError(
                "Baseline refund rate plus extended refund rate delta "
                "must be between 0 and 1."
            )
        return self


class SimulationRequest(BaseModel):
    runs: int = Field(default=5000, ge=100, le=50000)
    seed: int = Field(default=42, ge=0)
    assumptions: SimulationAssumptions = Field(
        default_factory=SimulationAssumptions
    )


class MetricSummary(BaseModel):
    mean: float
    median: float
    p05: float
    p95: float


class ScenarioSummary(BaseModel):
    policy: str
    orders: MetricSummary
    refund_rate: MetricSummary
    gross_sales: MetricSummary
    refund_amount: MetricSummary
    net_revenue: MetricSummary
    refund_handling_cost: MetricSummary
    support_cost: MetricSummary
    fraud_loss: MetricSummary
    operating_profit: MetricSummary


class SimulationResponse(BaseModel):
    runs: int
    seed: int
    assumptions: dict[str, float]
    baseline: ScenarioSummary
    extended: ScenarioSummary
    probability_extended_more_profitable: float
    median_profit_difference: float
    interpretation: str
