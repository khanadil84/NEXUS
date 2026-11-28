from app.simulation.models import SimulationAssumptions
from app.simulation.sensitivity_models import (
    SensitivityItem,
    SensitivityResponse,
)


def _expected_profit(
    orders: float,
    average_order_value: float,
    refund_rate: float,
    assumptions: SimulationAssumptions,
) -> float:
    gross_sales = orders * average_order_value
    refund_amount = gross_sales * refund_rate
    net_revenue = gross_sales - refund_amount

    gross_profit = net_revenue * assumptions.gross_margin

    handling_cost = (
        orders * refund_rate * assumptions.refund_handling_cost
    )

    support_tickets = (
        orders * assumptions.baseline_support_ticket_rate
        + orders
        * refund_rate
        * assumptions.refund_related_tickets_per_refund
    )

    support_cost = (
        support_tickets * assumptions.support_cost_per_ticket
    )

    fraud_loss = gross_sales * assumptions.fraud_loss_rate

    return (
        gross_profit
        - handling_cost
        - support_cost
        - fraud_loss
    )


def _profit_difference(
    assumptions: SimulationAssumptions,
) -> float:
    baseline_orders = float(assumptions.baseline_orders)
    extended_orders = (
        baseline_orders
        * (1 + assumptions.extended_order_volume_uplift)
    )

    baseline_rate = assumptions.baseline_refund_rate
    extended_rate = (
        baseline_rate + assumptions.extended_refund_rate_delta
    )

    baseline_profit = _expected_profit(
        baseline_orders,
        assumptions.average_order_value,
        baseline_rate,
        assumptions,
    )

    extended_profit = _expected_profit(
        extended_orders,
        assumptions.average_order_value,
        extended_rate,
        assumptions,
    )

    return extended_profit - baseline_profit


def _bounds(parameter: str, value: float, assumptions: SimulationAssumptions):
    if parameter == "extended_refund_rate_delta":
        step = max(abs(value) * 0.20, 0.005)
        low = max(-assumptions.baseline_refund_rate, value - step)
        high = min(1 - assumptions.baseline_refund_rate, value + step)
        return low, high

    if parameter == "extended_order_volume_uplift":
        step = max(abs(value) * 0.20, 0.01)
        return max(-0.5, value - step), min(2.0, value + step)

    if parameter == "gross_margin":
        return max(0.0, value * 0.8), min(1.0, value * 1.2)

    if parameter == "fraud_loss_rate":
        return max(0.0, value * 0.8), min(1.0, value * 1.2)

    return max(0.0, value * 0.8), value * 1.2


def run_sensitivity_analysis(
    assumptions: SimulationAssumptions,
) -> SensitivityResponse:
    parameters = [
        "extended_refund_rate_delta",
        "extended_order_volume_uplift",
        "gross_margin",
        "support_cost_per_ticket",
        "refund_handling_cost",
        "fraud_loss_rate",
    ]

    baseline_difference = _profit_difference(assumptions)
    results = []

    for parameter in parameters:
        original_value = float(getattr(assumptions, parameter))
        low_value, high_value = _bounds(
            parameter,
            original_value,
            assumptions,
        )

        low_data = assumptions.model_dump()
        low_data[parameter] = low_value
        low_assumptions = SimulationAssumptions(**low_data)

        high_data = assumptions.model_dump()
        high_data[parameter] = high_value
        high_assumptions = SimulationAssumptions(**high_data)

        low_difference = _profit_difference(low_assumptions)
        high_difference = _profit_difference(high_assumptions)

        results.append(
            SensitivityItem(
                parameter=parameter,
                baseline_value=original_value,
                low_value=low_value,
                high_value=high_value,
                profit_difference_at_low=low_difference,
                profit_difference_at_high=high_difference,
                impact_range=abs(high_difference - low_difference),
            )
        )

    results.sort(key=lambda item: item.impact_range, reverse=True)

    strongest = results[0].parameter if results else "none"

    return SensitivityResponse(
        methodology=(
            "One-at-a-time deterministic sensitivity analysis. "
            "Each selected assumption is varied while all other "
            "assumptions are held constant. Most parameters use "
            "a plus or minus 20 percent range; bounded parameters "
            "are clipped to their valid ranges. This is not a "
            "probabilistic confidence interval."
        ),
        baseline_profit_difference=baseline_difference,
        results=results,
        interpretation=(
            f"The largest tested impact on the profit difference "
            f"comes from: {strongest}. This identifies sensitivity "
            f"under the selected ranges, not empirical causation."
        ),
    )