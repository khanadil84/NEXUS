import numpy as np

from app.counterfactual.models import (
    CounterfactualMetric,
    CounterfactualReplayResponse,
    CounterfactualRequest,
)
from app.simulation.engine import _build_scenario


def _summarize_difference(values: np.ndarray) -> CounterfactualMetric:
    return CounterfactualMetric(
        mean=float(np.mean(values)),
        median=float(np.median(values)),
        p05=float(np.percentile(values, 5)),
        p95=float(np.percentile(values, 95)),
    )


def _calculate_profit(
    orders: np.ndarray,
    average_order_value: np.ndarray,
    refund_rate: np.ndarray,
    assumptions,
) -> np.ndarray:
    gross_sales = orders * average_order_value
    net_revenue = gross_sales * (1 - refund_rate)

    gross_profit = net_revenue * assumptions.gross_margin

    refund_count = orders * refund_rate
    handling_cost = (
        refund_count * assumptions.refund_handling_cost
    )

    support_tickets = (
        orders * assumptions.baseline_support_ticket_rate
        + refund_count * assumptions.refund_related_tickets_per_refund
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


def run_counterfactual_replay(
    request: CounterfactualRequest,
) -> CounterfactualReplayResponse:
    assumptions = request.assumptions
    rng = np.random.default_rng(request.seed)
    runs = request.runs

    # Shared market conditions for both policy scenarios.
    market_noise = rng.normal(0.0, 0.012, runs)
    average_order_value = np.maximum(
        rng.normal(
            assumptions.average_order_value,
            assumptions.average_order_value * 0.08,
            runs,
        ),
        0.01,
    )

    baseline_orders = rng.poisson(
        assumptions.baseline_orders,
        runs,
    ).astype(float)

    # Apply the volume uplift to the same demand draw.
    # This pairs the scenarios instead of introducing a second
    # independent order-volume random draw.
    alternative_orders = (
        baseline_orders
        * (1 + assumptions.extended_order_volume_uplift)
    )

    baseline_refund_rate = np.clip(
        assumptions.baseline_refund_rate + market_noise,
        0.0,
        1.0,
    )

    alternative_refund_rate = np.clip(
        baseline_refund_rate
        + assumptions.extended_refund_rate_delta,
        0.0,
        1.0,
    )

    baseline = _build_scenario(
        policy=request.baseline_policy_name,
        orders=baseline_orders,
        average_order_value=average_order_value,
        refund_rate=baseline_refund_rate,
        assumptions=assumptions,
    )

    alternative = _build_scenario(
        policy=request.alternative_policy_name,
        orders=alternative_orders,
        average_order_value=average_order_value,
        refund_rate=alternative_refund_rate,
        assumptions=assumptions,
    )

    baseline_net_revenue = (
        baseline_orders
        * average_order_value
        * (1 - baseline_refund_rate)
    )
    alternative_net_revenue = (
        alternative_orders
        * average_order_value
        * (1 - alternative_refund_rate)
    )

    baseline_profit = _calculate_profit(
        baseline_orders,
        average_order_value,
        baseline_refund_rate,
        assumptions,
    )
    alternative_profit = _calculate_profit(
        alternative_orders,
        average_order_value,
        alternative_refund_rate,
        assumptions,
    )

    profit_difference = alternative_profit - baseline_profit
    revenue_difference = (
        alternative_net_revenue - baseline_net_revenue
    )

    probability = float(np.mean(profit_difference > 0))

    if probability >= 0.70:
        interpretation = (
            "The alternative policy has higher simulated profit in "
            "most paired runs under these assumptions. This is not "
            "evidence of a real-world causal effect."
        )
    elif probability <= 0.30:
        interpretation = (
            "The baseline policy has higher simulated profit in "
            "most paired runs under these assumptions. This is not "
            "evidence of a real-world causal effect."
        )
    else:
        interpretation = (
            "The paired simulation does not show a strong profit "
            "advantage for either policy under these assumptions."
        )

    return CounterfactualReplayResponse(
        analysis_type="simulated_paired_counterfactual",
        runs=runs,
        seed=request.seed,
        baseline=baseline,
        alternative=alternative,
        net_revenue_difference=_summarize_difference(
            revenue_difference
        ),
        operating_profit_difference=_summarize_difference(
            profit_difference
        ),
        probability_alternative_more_profitable=probability,
        assumptions={
            key: float(value)
            for key, value in assumptions.model_dump().items()
        },
        interpretation=interpretation,
    )