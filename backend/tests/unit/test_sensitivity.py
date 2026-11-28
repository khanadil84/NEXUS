from app.main import app
from app.simulation.models import SimulationAssumptions
from app.simulation.sensitivity import run_sensitivity_analysis
from fastapi.testclient import TestClient

client = TestClient(app)


def test_sensitivity_returns_all_selected_parameters():
    result = run_sensitivity_analysis(SimulationAssumptions())

    parameters = {item.parameter for item in result.results}

    assert len(result.results) == 6
    assert "extended_refund_rate_delta" in parameters
    assert "extended_order_volume_uplift" in parameters
    assert "gross_margin" in parameters


def test_sensitivity_results_are_sorted_by_impact():
    result = run_sensitivity_analysis(SimulationAssumptions())

    impacts = [item.impact_range for item in result.results]

    assert impacts == sorted(impacts, reverse=True)


def test_sensitivity_is_deterministic():
    assumptions = SimulationAssumptions()

    first = run_sensitivity_analysis(assumptions)
    second = run_sensitivity_analysis(assumptions)

    assert (
        first.baseline_profit_difference
        == second.baseline_profit_difference
    )
    assert first.results == second.results


def test_sensitivity_api():
    response = client.post(
        "/api/v1/simulation/sensitivity",
        json={"assumptions": {}},
    )

    assert response.status_code == 200

    body = response.json()
    assert len(body["results"]) == 6
    assert "methodology" in body
    assert "interpretation" in body