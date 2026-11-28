from types import SimpleNamespace

import pytest
from app.core.config import settings
from app.integrations.flagsmith.dependencies import (
    get_flagsmith_outbox_processor,
)
from app.main import app
from fastapi.testclient import TestClient


class FakeProcessor:
    def __init__(self):
        self.calls = 0

    def process_pending(self):
        self.calls += 1
        return SimpleNamespace(
            claimed=4,
            delivered=2,
            retried=1,
            failed=1,
            state_conflicts=0,
        )


@pytest.fixture
def admin_settings(monkeypatch):
    monkeypatch.setattr(settings, "admin_token", "test-admin-secret")


def test_outbox_endpoint_requires_admin_token(admin_settings):
    with TestClient(app) as client:
        response = client.post("/api/v1/flagsmith/process-outbox")

    assert response.status_code == 401


def test_outbox_endpoint_rejects_invalid_admin_token(admin_settings):
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/flagsmith/process-outbox",
            headers={"X-NEXUS-Admin-Token": "wrong-token"},
        )

    assert response.status_code == 403


def test_outbox_endpoint_requires_configured_admin_token(monkeypatch):
    monkeypatch.setattr(settings, "admin_token", None)

    with TestClient(app) as client:
        response = client.post(
            "/api/v1/flagsmith/process-outbox",
            headers={"X-NEXUS-Admin-Token": "any-token"},
        )

    assert response.status_code == 503


def test_outbox_endpoint_rejects_unavailable_processor(admin_settings):
    app.dependency_overrides[
        get_flagsmith_outbox_processor
    ] = lambda: None

    try:
        with TestClient(app) as client:
            response = client.post(
                "/api/v1/flagsmith/process-outbox",
                headers={"X-NEXUS-Admin-Token": "test-admin-secret"},
            )

        assert response.status_code == 503
    finally:
        app.dependency_overrides.pop(
            get_flagsmith_outbox_processor,
            None,
        )


def test_outbox_endpoint_processes_batch_with_valid_admin(
    admin_settings,
):
    processor = FakeProcessor()
    app.dependency_overrides[
        get_flagsmith_outbox_processor
    ] = lambda: processor

    try:
        with TestClient(app) as client:
            response = client.post(
                "/api/v1/flagsmith/process-outbox",
                headers={"X-NEXUS-Admin-Token": "test-admin-secret"},
            )

        assert response.status_code == 200
        assert response.json() == {
            "status": "completed",
            "claimed": 4,
            "delivered": 2,
            "retried": 1,
            "failed": 1,
            "state_conflicts": 0,
        }
        assert processor.calls == 1

    finally:
        app.dependency_overrides.pop(
            get_flagsmith_outbox_processor,
            None,
        )