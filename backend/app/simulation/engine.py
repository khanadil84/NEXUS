import numpy as np

from app.simulation.models import (
    MetricSummary,
    ScenarioSummary,
    SimulationAssumptions,
    SimulationRequest,
    SimulationResponse,
)


def _summarize(values: np.ndarray) -> MetricSummary:
    return MetricSummary(
        mean=float(np.mean(values)),
        median=float(np.median(values)),
        p05=float(np.percentile(values, 5)),
        p95=float(np.percentile(values, 95)),
    )


def _build_scenario(
    policy: str,
    orders: np.ndarray,
    average_order_value: np.ndarray,
    refund_rate: np.ndarray,
    assumptions: SimulationAssumptions,
) -> ScenarioSummary:
    gross_sales = orders * average_order_value
    refund_amount = gross_sales * refund_rate
    net_revenue = gross_sales - refund_amount

    refund_count = orders * refund_rate
    refund_handling_cost = (
        refund_count * assumptions.refund_handling_cost
    )

    support_tickets = (
        orders * assumptions.baseline_support_ticket_rate
        + refund_count * assumptions.refund_related_tickets_per_refund
    )
    support_cost = support_tickets * assumptions.support_cost_per_ticket

    fraud_loss = gross_sales * assumptions.fraud_loss_rate
    gross_profit = net_revenue * assumptions.gross_margin

    operating_profit = (
        gross_profit
        - refund_handling_cost
        - support_cost
        - fraud_loss
    )

    return ScenarioSummary(
        policy=policy,
        orders=_summarize(orders),
        refund_rate=_summarize(refund_rate),
        gross_sales=_summarize(gross_sales),
        refund_amount=_summarize(refund_amount),
        net_revenue=_summarize(net_revenue),
        refund_handling_cost=_summarize(refund_handling_cost),
        support_cost=_summarize(support_cost),
        fraud_loss=_summarize(fraud_loss),
        operating_profit=_summarize(operating_profit),
    )


def run_simulation(request: SimulationRequest) -> SimulationResponse:
    assumptions = request.assumptions
    rng = np.random.default_rng(request.seed)
    runs = request.runs

    # Shared market conditions make the policy comparison more consistent.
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

    extended_orders = rng.poisson(
        assumptions.baseline_orders
        * (1 + assumptions.extended_order_volume_uplift),
        runs,
    ).astype(float)

    baseline_refund_rate = np.clip(
        assumptions.baseline_refund_rate + market_noise,
        0.0,
        1.0,
    )

    extended_refund_rate = np.clip(
        baseline_refund_rate
        + assumptions.extended_refund_rate_delta,
        0.0,
        1.0,
    )

    baseline = _build_scenario(
        policy="7-day refund policy",
        orders=baseline_orders,
        average_order_value=average_order_value,
        refund_rate=baseline_refund_rate,
        assumptions=assumptions,
    )

    extended = _build_scenario(
        policy="30-day refund policy",
        orders=extended_orders,
        average_order_value=average_order_value,
        refund_rate=extended_refund_rate,
        assumptions=assumptions,
    )

    # Reconstruct paired profit arrays for the comparison.
    baseline_profit = (
        baseline_orders
        * average_order_value
        * (1 - baseline_refund_rate)
        * assumptions.gross_margin
        - baseline_orders
        * baseline_refund_rate
        * assumptions.refund_handling_cost
        - (
            baseline_orders * assumptions.baseline_support_ticket_rate
            + baseline_orders
            * baseline_refund_rate
            * assumptions.refund_related_tickets_per_refund
        )
        * assumptions.support_cost_per_ticket
        - baseline_orders
        * average_order_value
        * assumptions.fraud_loss_rate
    )

    extended_profit = (
        extended_orders
        * average_order_value
        * (1 - extended_refund_rate)
        * assumptions.gross_margin
        - extended_orders
        * extended_refund_rate
        * assumptions.refund_handling_cost
        - (
            extended_orders * assumptions.baseline_support_ticket_rate
            + extended_orders
            * extended_refund_rate
            * assumptions.refund_related_tickets_per_refund
        )
        * assumptions.support_cost_per_ticket
        - extended_orders
        * average_order_value
        * assumptions.fraud_loss_rate
    )

    probability = float(np.mean(extended_profit > baseline_profit))
    median_difference = float(
        np.median(extended_profit - baseline_profit)
    )

    if probability >= 0.70:
        interpretation = (
            "The extended policy has a higher simulated profit in most "
            "runs under the supplied assumptions. This is not proof of "
            "real-world performance."
        )
    elif probability <= 0.30:
        interpretation = (
            "The baseline policy has a higher simulated profit in most "
            "runs under the supplied assumptions. This is not proof of "
            "real-world performance."
        )
    else:
        interpretation = (
            "The simulation does not show a strong profit advantage for "
            "either policy under the supplied assumptions."
        )

    return SimulationResponse(
        runs=runs,
        seed=request.seed,
        assumptions={
            key: float(value)
            for key, value in assumptions.model_dump().items()
        },
        baseline=baseline,
        extended=extended,
        probability_extended_more_profitable=probability,
        median_profit_difference=median_difference,
        interpretation=interpretation,
    )
