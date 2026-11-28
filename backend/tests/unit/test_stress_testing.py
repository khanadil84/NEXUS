from app.main import app
from app.stress_testing.engine import run_stress_test
from app.stress_testing.models import StressTestRequest
from fastapi.testclient import TestClient

client = TestClient(app)


def test_stress_test_returns_five_scenarios():
    result = run_stress_test(
        StressTestRequest(runs=300, seed=42)
    )

    assert result.scenario_count == 5
    assert len(result.results) == 5


def test_stress_scenario_ids_are_unique():
    result = run_stress_test(
        StressTestRequest(runs=300, seed=42)
    )

    ids = [item.scenario_id for item in result.results]

    assert len(ids) == len(set(ids))


def test_stress_test_probabilities_are_bounded():
    result = run_stress_test(
        StressTestRequest(runs=300, seed=42)
    )

    for item in result.results:
        assert 0 <= item.probability_alternative_more_profitable <= 1


def test_stress_test_is_reproducible():
    request = StressTestRequest(runs=300, seed=123)

    first = run_stress_test(request)
    second = run_stress_test(request)

    assert [
        item.mean_profit_difference for item in first.results
    ] == [
        item.mean_profit_difference for item in second.results
    ]


def test_stress_testing_api():
    response = client.post(
        "/api/v1/stress-testing/run",
        json={"runs": 300, "seed": 42},
    )

    assert response.status_code == 200

    body = response.json()
    assert body["analysis_type"] == "hypothetical_causal_stress_test"
    assert body["scenario_count"] == 5
    assert len(body["results"]) == 5