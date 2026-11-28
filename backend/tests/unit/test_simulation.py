import pytest
from app.main import app
from app.simulation.engine import run_simulation
from app.simulation.models import SimulationRequest
from fastapi.testclient import TestClient

client = TestClient(app)


def test_simulation_is_reproducible():
    request = SimulationRequest(runs=500, seed=123)
    first = run_simulation(request)
    second = run_simulation(request)

    assert (
        first.baseline.operating_profit.mean
        == second.baseline.operating_profit.mean
    )
    assert (
        first.extended.operating_profit.mean
        == second.extended.operating_profit.mean
    )


def test_simulation_returns_expected_run_count():
    result = run_simulation(SimulationRequest(runs=500, seed=7))

    assert result.runs == 500
    assert result.seed == 7


def test_simulation_percentiles_are_ordered():
    result = run_simulation(SimulationRequest(runs=500))

    for scenario in (result.baseline, result.extended):
        metric = scenario.operating_profit
        assert metric.p05 <= metric.median <= metric.p95


def test_probability_is_between_zero_and_one():
    result = run_simulation(SimulationRequest(runs=500))

    assert 0.0 <= result.probability_extended_more_profitable <= 1.0


def test_invalid_extended_refund_rate_is_rejected():
    with pytest.raises(ValueError):
        SimulationRequest(
            assumptions={
                "baseline_refund_rate": 0.90,
                "extended_refund_rate_delta": 0.20,
            }
        )


def test_simulation_api():
    response = client.post(
        "/api/v1/simulation/run",
        json={"runs": 500, "seed": 42},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["runs"] == 500
    assert "baseline" in body
    assert "extended" in body
    assert "probability_extended_more_profitable" in body
