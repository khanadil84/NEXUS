from app.counterfactual.models import CounterfactualRequest
from app.counterfactual.replay import run_counterfactual_replay
from app.main import app
from fastapi.testclient import TestClient

client = TestClient(app)


def test_counterfactual_replay_is_reproducible():
    request = CounterfactualRequest(runs=500, seed=123)

    first = run_counterfactual_replay(request)
    second = run_counterfactual_replay(request)

    assert (
        first.operating_profit_difference.mean
        == second.operating_profit_difference.mean
    )


def test_counterfactual_uses_paired_scenarios():
    result = run_counterfactual_replay(
        CounterfactualRequest(runs=500, seed=42)
    )

    assert result.baseline.orders.mean > 0
    assert result.alternative.orders.mean > result.baseline.orders.mean


def test_identical_policy_assumptions_produce_zero_difference():
    result = run_counterfactual_replay(
        CounterfactualRequest(
            runs=500,
            seed=42,
            assumptions={
                "extended_refund_rate_delta": 0,
                "extended_order_volume_uplift": 0,
            },
        )
    )

    assert abs(result.operating_profit_difference.mean) < 1e-8
    assert abs(result.net_revenue_difference.mean) < 1e-8
    assert result.probability_alternative_more_profitable == 0.0


def test_counterfactual_probability_is_bounded():
    result = run_counterfactual_replay(
        CounterfactualRequest(runs=500, seed=42)
    )

    assert 0 <= result.probability_alternative_more_profitable <= 1


def test_counterfactual_api():
    response = client.post(
        "/api/v1/counterfactual/replay",
        json={"runs": 500, "seed": 42},
    )

    assert response.status_code == 200

    body = response.json()
    assert body["analysis_type"] == "simulated_paired_counterfactual"
    assert body["runs"] == 500
    assert "baseline" in body
    assert "alternative" in body
    assert "operating_profit_difference" in body