from types import SimpleNamespace

from app.integrations.flagsmith.dependencies import (
    get_assignment_repository,
    get_flagsmith_service,
)
from app.integrations.flagsmith.repository import SQLiteAssignmentRepository
from app.integrations.flagsmith.service import FlagsmithExperimentService
from app.main import app
from fastapi.testclient import TestClient


def test_flagsmith_status_is_safe_in_disabled_mode(monkeypatch):
    from app.core.config import settings
    monkeypatch.setattr(settings, 'flagsmith_enabled', False)
    with TestClient(app) as client:
        response = client.get("/api/v1/flagsmith/status")

    assert response.status_code == 200

    data = response.json()

    assert data["enabled"] is False
    assert data["mode"] == "local_fallback"
    assert data["feature_name"] == "nexus_decision_experience"
    assert data["conversion_tracking_ready"] is False
    assert "environment_key" not in data
    assert "api_key" not in data


def test_flagsmith_evaluation_uses_local_control_fallback(tmp_path, monkeypatch):
    from app.core.config import settings
    monkeypatch.setattr(settings, 'flagsmith_enabled', False)
    repository = SQLiteAssignmentRepository(tmp_path / "test.db")
    app.dependency_overrides[get_assignment_repository] = lambda: repository

    try:
        with TestClient(app) as client:
            response = client.post(
                "/api/v1/flagsmith/evaluate",
                json={"participant_id": "participant-api-001"},
            )

        assert response.status_code == 200

        data = response.json()

        assert data["experience"] == "control"
        assert data["enrolled"] is False
        assert data["assigned_variant"] is None
        assert data["is_default"] is True

    finally:
        app.dependency_overrides.pop(
            get_assignment_repository,
            None,
        )


def test_flagsmith_evaluation_rejects_short_identity():
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/flagsmith/evaluate",
            json={"participant_id": "abc"},
        )

    assert response.status_code == 422


def test_flagsmith_evaluation_rejects_email_identity():
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/flagsmith/evaluate",
            json={"participant_id": "person@example.com"},
        )

    assert response.status_code == 422


def test_flagsmith_api_uses_injected_service(tmp_path):
    class FakeClient:
        def get_experiment_flag(self, **kwargs):
            return SimpleNamespace(
                enabled=True,
                variant="interactive",
                is_default=False,
                experiment=SimpleNamespace(
                    in_experiment=True,
                    name="NEXUS Decision Experience",
                ),
                reason=None,
            )

    service = FlagsmithExperimentService(FakeClient())
    repository = SQLiteAssignmentRepository(tmp_path / "test.db")

    app.dependency_overrides[get_flagsmith_service] = lambda: service
    app.dependency_overrides[get_assignment_repository] = lambda: repository

    try:
        with TestClient(app) as client:
            response = client.post(
                "/api/v1/flagsmith/evaluate",
                json={"participant_id": "participant-api-002"},
            )

        assert response.status_code == 200

        data = response.json()

        assert data["experience"] == "interactive"
        assert data["enrolled"] is True
        assert data["assigned_variant"] == "interactive"

    finally:
        app.dependency_overrides.pop(get_flagsmith_service, None)
        app.dependency_overrides.pop(
            get_assignment_repository,
            None,
        )


def test_api_reuses_saved_assignment_without_reevaluating_flagsmith(tmp_path):
    class ChangingFakeClient:
        def __init__(self):
            self.calls = 0

        def get_experiment_flag(self, **kwargs):
            self.calls += 1

            variant = "interactive" if self.calls == 1 else "control"

            return SimpleNamespace(
                enabled=True,
                variant=variant,
                is_default=False,
                experiment=SimpleNamespace(
                    in_experiment=True,
                    name="NEXUS Decision Experience",
                ),
                reason=None,
            )

    fake_client = ChangingFakeClient()
    service = FlagsmithExperimentService(fake_client)
    repository = SQLiteAssignmentRepository(tmp_path / "test.db")

    app.dependency_overrides[get_flagsmith_service] = lambda: service
    app.dependency_overrides[get_assignment_repository] = lambda: repository

    try:
        with TestClient(app) as client:
            first = client.post(
                "/api/v1/flagsmith/evaluate",
                json={"participant_id": "participant-stable-001"},
            )
            second = client.post(
                "/api/v1/flagsmith/evaluate",
                json={"participant_id": "participant-stable-001"},
            )

        assert first.status_code == 200
        assert second.status_code == 200
        assert first.json()["assigned_variant"] == "interactive"
        assert second.json()["assigned_variant"] == "interactive"
        assert fake_client.calls == 1

    finally:
        app.dependency_overrides.pop(get_flagsmith_service, None)
        app.dependency_overrides.pop(
            get_assignment_repository,
            None,
        )