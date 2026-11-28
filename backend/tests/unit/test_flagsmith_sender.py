import httpx
import pytest
from app.integrations.flagsmith.sender import FlagsmithEventSender

ENVIRONMENT_KEY = "test-environment-key"

OUTCOME = {
    "participant_id": "participant-001",
    "decision_id": "decision-001",
    "assigned_variant": "interactive",
}


def build_sender(handler):
    client = httpx.Client(transport=httpx.MockTransport(handler))
    return FlagsmithEventSender(
        environment_key=ENVIRONMENT_KEY,
        client=client,
    ), client


def test_sender_uses_flagsmith_event_api_contract():
    captured = {}

    def handler(request):
        captured["url"] = str(request.url)
        captured["headers"] = request.headers
        captured["payload"] = request.read()
        return httpx.Response(202)

    sender, client = build_sender(handler)
    try:
        result = sender.send(OUTCOME)

        assert result.status == "delivered"
        assert result.status_code == 202
        assert captured["url"] == (
            "http://localhost:8002/api/v1/events"
        )
        assert captured["headers"]["X-Environment-Key"] == ENVIRONMENT_KEY

        import json
        payload = json.loads(captured["payload"])
        event = payload["events"][0]

        assert event["event"] == "decision_correct"
        assert event["feature_name"] is None
        assert event["identifier"] == "participant-001"
        assert event["value"] == "1"
        assert event["traits"] is None
        assert event["metadata"] == {
            "decision_id": "decision-001",
            "variant": "interactive",
        }
        assert isinstance(event["timestamp"], int)
    finally:
        client.close()


@pytest.mark.parametrize("status_code", [200, 201, 202, 204])
def test_successful_http_responses_are_delivered(status_code):
    sender, client = build_sender(
        lambda request: httpx.Response(status_code)
    )
    try:
        result = sender.send(OUTCOME)
        assert result.status == "delivered"
        assert result.status_code == status_code
    finally:
        client.close()


@pytest.mark.parametrize(
    "status_code",
    [408, 429, 500, 502, 503, 504],
)
def test_temporary_http_responses_are_retryable(status_code):
    sender, client = build_sender(
        lambda request: httpx.Response(status_code)
    )
    try:
        result = sender.send(OUTCOME)
        assert result.status == "retry"
        assert result.status_code == status_code
    finally:
        client.close()


@pytest.mark.parametrize("status_code", [400, 401, 403, 404, 422])
def test_permanent_http_rejections_are_failed(status_code):
    sender, client = build_sender(
        lambda request: httpx.Response(status_code)
    )
    try:
        result = sender.send(OUTCOME)
        assert result.status == "failed"
        assert result.status_code == status_code
    finally:
        client.close()


def test_network_error_is_retryable():
    def handler(request):
        raise httpx.ConnectError("simulated connection failure")

    sender, client = build_sender(handler)
    try:
        result = sender.send(OUTCOME)
        assert result.status == "retry"
        assert result.error == "Temporary network or request failure."
    finally:
        client.close()


def test_invalid_participant_is_rejected_without_http():
    sender, client = build_sender(
        lambda request: httpx.Response(200)
    )
    try:
        result = sender.send({**OUTCOME, "participant_id": ""})
        assert result.status == "failed"
        assert result.status_code is None
    finally:
        client.close()


def test_invalid_variant_is_rejected_without_http():
    sender, client = build_sender(
        lambda request: httpx.Response(200)
    )
    try:
        result = sender.send({
            **OUTCOME,
            "assigned_variant": "unexpected",
        })
        assert result.status == "failed"
    finally:
        client.close()


def test_missing_environment_key_is_rejected():
    with pytest.raises(ValueError, match="environment key"):
        FlagsmithEventSender(environment_key=" ")