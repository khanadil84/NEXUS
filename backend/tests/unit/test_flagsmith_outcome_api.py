from app.integrations.flagsmith.dependencies import get_assignment_repository
from app.integrations.flagsmith.models import VariantAssignment
from app.integrations.flagsmith.repository import SQLiteAssignmentRepository
from app.main import app
from fastapi.testclient import TestClient

FEATURE = "nexus_decision_experience"


def make_repository(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "outcomes.db")
    assignment = VariantAssignment(
        participant_id="participant-api-101",
        feature_name=FEATURE,
        experience="interactive",
        assigned_variant="interactive",
        enrolled=True,
        flag_enabled=True,
        is_default=False,
        experiment_name="NEXUS Decision Experience",
    )
    repository.get_or_create(
        assignment.participant_id,
        FEATURE,
        lambda: assignment,
    )
    return repository


def test_outcome_api_records_correct_enrolled_outcome(tmp_path):
    repository = make_repository(tmp_path)
    app.dependency_overrides[get_assignment_repository] = lambda: repository

    try:
        with TestClient(app) as client:
            response = client.post(
                "/api/v1/flagsmith/outcome",
                json={
                    "participant_id": "participant-api-101",
                    "decision_id": "decision-api-101",
                    "correct": True,
                },
            )

        assert response.status_code == 200
        data = response.json()
        assert data["recorded"] is True
        assert data["duplicate"] is False
        assert data["event_eligible"] is True
        assert data["event_status"] == "pending"
    finally:
        app.dependency_overrides.pop(get_assignment_repository, None)


def test_outcome_api_prevents_duplicate_outcome(tmp_path):
    repository = make_repository(tmp_path)
    app.dependency_overrides[get_assignment_repository] = lambda: repository

    try:
        with TestClient(app) as client:
            payload = {
                "participant_id": "participant-api-101",
                "decision_id": "decision-api-102",
                "correct": True,
            }
            first = client.post("/api/v1/flagsmith/outcome", json=payload)
            second = client.post("/api/v1/flagsmith/outcome", json=payload)

        assert first.status_code == 200
        assert second.status_code == 200
        assert first.json()["recorded"] is True
        assert second.json()["recorded"] is False
        assert second.json()["duplicate"] is True
    finally:
        app.dependency_overrides.pop(get_assignment_repository, None)


def test_outcome_api_rejects_missing_assignment(tmp_path):
    repository = SQLiteAssignmentRepository(tmp_path / "empty.db")
    app.dependency_overrides[get_assignment_repository] = lambda: repository

    try:
        with TestClient(app) as client:
            response = client.post(
                "/api/v1/flagsmith/outcome",
                json={
                    "participant_id": "participant-api-999",
                    "decision_id": "decision-api-999",
                    "correct": True,
                },
            )

        assert response.status_code == 409
    finally:
        app.dependency_overrides.pop(get_assignment_repository, None)
