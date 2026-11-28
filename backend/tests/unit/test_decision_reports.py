from app.main import app
from fastapi.testclient import TestClient

client = TestClient(app)


def test_generate_decision_report():
    response = client.post(
        "/api/v1/decision-reports/generate",
        json={"runs": 100, "seed": 42},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["report_name"] == (
        "NEXUS Refund Policy Decision Report"
    )
    assert data["runs"] == 100
    assert data["seed"] == 42

    assert "graph" in data["causal_analysis"]
    assert "validation" in data["causal_analysis"]
    assert data["causal_analysis"]["validation"]["valid"] is True

    assert "baseline" in data["simulation"]
    assert "extended" in data["simulation"]

    assert "baseline" in data["counterfactual"]
    assert "alternative" in data["counterfactual"]

    assert data["uncertainty"]["total_inputs"] == 11
    assert data["stress_testing"]["scenario_count"] == 5

    assert (
        data["decision_summary"]["decision_status"]
        == "review_required"
    )
    assert (
        data["decision_summary"]["human_review_required"]
        is True
    )


def test_decision_report_preserves_assumption_warnings():
    response = client.post(
        "/api/v1/decision-reports/generate",
        json={"runs": 100, "seed": 42},
    )

    assert response.status_code == 200

    summary = response.json()["decision_summary"]

    assert summary["decision_status"] == "review_required"
    assert len(summary["limitations"]) >= 5


def test_decision_report_rejects_invalid_run_count():
    response = client.post(
        "/api/v1/decision-reports/generate",
        json={"runs": 10},
    )

    assert response.status_code == 422