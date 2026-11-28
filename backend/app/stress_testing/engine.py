from app.simulation.engine import run_simulation
from app.simulation.models import SimulationAssumptions, SimulationRequest
from app.stress_testing.models import (
    StressScenarioResult,
    StressTestRequest,
    StressTestResponse,
)


def _build_stress_cases(
    assumptions: SimulationAssumptions,
) -> list[tuple[str, str, str, dict[str, float]]]:
    values = assumptions.model_dump()

    return [
        (
            "demand_downturn",
            "Demand downturn",
            "Baseline order volume falls by 15%.",
            {
                "baseline_orders": float(
                    max(1, round(values["baseline_orders"] * 0.85))
                )
            },
        ),
        (
            "refund_surge",
            "Refund surge",
            "Alternative-policy refund rate increases by 2 percentage points.",
            {
                "extended_refund_rate_delta": float(
                    min(
                        1.0 - values["baseline_refund_rate"],
                        values["extended_refund_rate_delta"] + 0.02,
                    )
                )
            },
        ),
        (
            "support_cost_increase",
            "Support cost increase",
            "Support cost per ticket increases by 25%.",
            {
                "support_cost_per_ticket": float(
                    values["support_cost_per_ticket"] * 1.25
                )
            },
        ),
        (
            "fraud_surge",
            "Fraud surge",
            "Fraud loss rate increases by 1 percentage point.",
            {
                "fraud_loss_rate": float(
                    min(1.0, values["fraud_loss_rate"] + 0.01)
                )
            },
        ),
        (
            "margin_compression",
            "Margin compression",
            "Gross margin decreases by 5 percentage points.",
            {
                "gross_margin": float(
                    max(0.0, values["gross_margin"] - 0.05)
                )
            },
        ),
    ]


def _interpret_result(
    probability: float,
    mean_difference: float,
) -> str:
    if probability >= 0.70:
        return (
            "The alternative policy has higher simulated profit in "
            "most runs under this stress scenario."
        )

    if probability <= 0.30:
        return (
            "The baseline policy has higher simulated profit in "
            "most runs under this stress scenario."
        )

    return (
        "Neither policy has a strong simulated profit advantage "
        "under this stress scenario."
    )


def run_stress_test(
    request: StressTestRequest,
) -> StressTestResponse:
    results = []

    for scenario_id, name, description, overrides in _build_stress_cases(
        request.assumptions
    ):
        updated_values = {
            **request.assumptions.model_dump(),
            **overrides,
        }

        stressed_assumptions = SimulationAssumptions.model_validate(
            updated_values
        )

        simulation = run_simulation(
            SimulationRequest(
                runs=request.runs,
                seed=request.seed,
                assumptions=stressed_assumptions,
            )
        )

        baseline_profit = simulation.baseline.operating_profit.mean
        alternative_profit = simulation.extended.operating_profit.mean
        mean_difference = alternative_profit - baseline_profit
        probability = (
            simulation.probability_extended_more_profitable
        )

        results.append(
            StressScenarioResult(
                scenario_id=scenario_id,
                scenario_name=name,
                description=description,
                changed_assumptions=overrides,
                baseline_mean_profit=baseline_profit,
                alternative_mean_profit=alternative_profit,
                mean_profit_difference=mean_difference,
                probability_alternative_more_profitable=probability,
                interpretation=_interpret_result(
                    probability,
                    mean_difference,
                ),
            )
        )

    favorable_scenarios = sum(
        item.probability_alternative_more_profitable >= 0.70
        for item in results
    )

    if favorable_scenarios == len(results):
        overall = (
            "The alternative policy performs favorably across all "
            "tested stress scenarios under the supplied assumptions."
        )
    elif favorable_scenarios == 0:
        overall = (
            "The alternative policy does not show a strong simulated "
            "profit advantage in any tested stress scenario."
        )
    else:
        overall = (
            f"The alternative policy performs favorably in "
            f"{favorable_scenarios} of {len(results)} stress scenarios. "
            "Review each scenario before making a decision."
        )

    return StressTestResponse(
        analysis_type="hypothetical_causal_stress_test",
        runs_per_scenario=request.runs,
        seed=request.seed,
        scenario_count=len(results),
        results=results,
        overall_interpretation=overall,
    )