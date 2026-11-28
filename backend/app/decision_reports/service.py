from app.causal.graph import build_refund_policy_graph
from app.causal.validation import validate_causal_graph
from app.counterfactual.models import CounterfactualRequest
from app.counterfactual.replay import run_counterfactual_replay
from app.decision_reports.models import (
    DecisionReportRequest,
    DecisionReportResponse,
    DecisionSummary,
)
from app.simulation.engine import run_simulation
from app.simulation.models import SimulationRequest
from app.stress_testing.engine import run_stress_test
from app.stress_testing.models import StressTestRequest
from app.uncertainty.map import build_uncertainty_map
from app.uncertainty.models import UncertaintyMapRequest


def generate_decision_report(
    request: DecisionReportRequest,
) -> DecisionReportResponse:
    assumptions = request.assumptions

    # 1. Causal graph and validation
    causal_graph = build_refund_policy_graph()
    graph_validation = validate_causal_graph(causal_graph)

    # 2. Monte Carlo simulation
    simulation = run_simulation(
        SimulationRequest(
            runs=request.runs,
            seed=request.seed,
            assumptions=assumptions,
        )
    )

    # 3. Counterfactual replay
    counterfactual = run_counterfactual_replay(
        CounterfactualRequest(
            runs=request.runs,
            seed=request.seed,
            baseline_policy_name=request.baseline_policy_name,
            alternative_policy_name=request.alternative_policy_name,
            assumptions=assumptions,
        )
    )

    # 4. Uncertainty and evidence classification
    uncertainty = build_uncertainty_map(
        UncertaintyMapRequest(
            assumptions=assumptions,
            evidence=request.evidence,
        )
    )

    # 5. Hypothetical stress testing
    stress_testing = run_stress_test(
        StressTestRequest(
            runs=request.runs,
            seed=request.seed,
            assumptions=assumptions,
        )
    )

    # 6. Interpret model signal
    win_probability = (
        counterfactual.probability_alternative_more_profitable
    )

    if win_probability >= 0.70:
        model_signal = "alternative_policy_favored_by_simulation"
    elif win_probability <= 0.30:
        model_signal = "baseline_policy_favored_by_simulation"
    else:
        model_signal = "inconclusive_simulation_result"

    findings = [
        (
            "Causal graph validation: "
            f"{'passed' if graph_validation.valid else 'failed'}."
        ),
        f"Monte Carlo simulation: {simulation.interpretation}",
        f"Counterfactual comparison: {counterfactual.interpretation}",
        f"Stress testing: {stress_testing.overall_interpretation}",
        (
            f"{len(uncertainty.unverified_inputs)} of "
            f"{uncertainty.total_inputs} inputs are unverified."
        ),
    ]

    limitations = [
        "Simulation results depend on configured assumptions.",
        "Default business inputs are illustrative, not measured data.",
        "Causal graph relationships are assumptions, not proven effects.",
        "Stress scenarios are hypothetical.",
        "Simulation results do not guarantee future business performance.",
        "A human decision-maker must review the evidence before acting.",
    ]

    if not graph_validation.valid:
        limitations.append(
            "The causal graph failed structural validation."
        )

    return DecisionReportResponse(
        report_name="NEXUS Refund Policy Decision Report",
        runs=request.runs,
        seed=request.seed,
        causal_analysis={
            "graph": causal_graph.model_dump(mode="json"),
            "validation": graph_validation.model_dump(mode="json"),
        },
        simulation=simulation.model_dump(mode="json"),
        counterfactual=counterfactual.model_dump(mode="json"),
        uncertainty=uncertainty.model_dump(mode="json"),
        stress_testing=stress_testing.model_dump(mode="json"),
        decision_summary=DecisionSummary(
            model_signal=model_signal,
            alternative_win_probability=win_probability,
            key_findings=findings,
            limitations=limitations,
        ),
    )