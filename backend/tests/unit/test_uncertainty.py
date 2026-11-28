from app.main import app
from app.uncertainty.map import build_uncertainty_map
from app.uncertainty.models import UncertaintyMapRequest
from fastapi.testclient import TestClient

client = TestClient(app)


def test_default_inputs_are_classified_as_assumptions():
    result = build_uncertainty_map(UncertaintyMapRequest())

    assert result.total_inputs == 11
    assert result.counts["assumption"] == 11
    assert result.counts["observed"] == 0
    assert len(result.unverified_inputs) == 11


def test_evidence_metadata_overrides_default_classification():
    request = UncertaintyMapRequest(
        evidence={
            "baseline_orders": {
                "status": "observed",
                "source": "Verified order database export",
            },
            "gross_margin": {
                "status": "estimated",
                "source": "Finance estimate",
                "confidence": 0.8,
            },
            "fraud_loss_rate": {
                "status": "unknown",
                "note": "No validated fraud data available.",
            },
        }
    )

    result = build_uncertainty_map(request)

    assert result.counts["observed"] == 1
    assert result.counts["estimated"] == 1
    assert result.counts["unknown"] == 1
    assert result.counts["assumption"] == 8
    assert "fraud_loss_rate" in result.unverified_inputs


def test_observed_evidence_requires_a_source():
    response = client.post(
        "/api/v1/uncertainty/map",
        json={
            "evidence": {
                "baseline_orders": {"status": "observed"}
            }
        },
    )

    assert response.status_code == 422


def test_unknown_input_field_is_rejected():
    response = client.post(
        "/api/v1/uncertainty/map",
        json={
            "evidence": {
                "made_up_field": {"status": "unknown"}
            }
        },
    )

    assert response.status_code == 422


def test_uncertainty_map_api():
    response = client.post(
        "/api/v1/uncertainty/map",
        json={},
    )

    assert response.status_code == 200

    body = response.json()
    assert body["analysis_type"] == "input_evidence_uncertainty_map"
    assert body["total_inputs"] == 11
    assert body["counts"]["assumption"] == 11
    assert len(body["items"]) == 11