from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Literal

import httpx

DeliveryStatus = Literal["delivered", "retry", "failed"]

DEFAULT_EVENTS_API_URL = "http://localhost:8002/api/"
RETRYABLE_STATUS_CODES = frozenset({408, 429, 500, 502, 503, 504})


@dataclass(frozen=True)
class EventSendResult:
    status: DeliveryStatus
    status_code: int | None = None
    error: str | None = None


class FlagsmithEventSender:
    """Send one NEXUS decision event using the Flagsmith events API."""

    def __init__(
        self,
        environment_key: str,
        api_url: str = DEFAULT_EVENTS_API_URL,
        timeout_seconds: float = 3.0,
        client: httpx.Client | None = None,
    ) -> None:
        if not environment_key or not environment_key.strip():
            raise ValueError("A Flagsmith environment key is required.")

        if timeout_seconds <= 0:
            raise ValueError("The request timeout must be positive.")

        self._environment_key = environment_key
        self._endpoint = f"{api_url.rstrip('/')}/v1/events"
        self._timeout_seconds = timeout_seconds
        self._owns_client = client is None
        self._client = client or httpx.Client(
            timeout=timeout_seconds,
            follow_redirects=False,
        )

    def send(self, outcome: dict[str, object]) -> EventSendResult:
        """Send one persisted, eligible decision outcome."""
        participant_id = outcome.get("participant_id")
        decision_id = outcome.get("decision_id")
        variant = outcome.get("assigned_variant")

        if not isinstance(participant_id, str) or not participant_id.strip():
            return EventSendResult("failed", error="Invalid participant ID.")

        if not isinstance(decision_id, str) or not decision_id.strip():
            return EventSendResult("failed", error="Invalid decision ID.")

        if variant not in {"control", "interactive"}:
            return EventSendResult("failed", error="Invalid experiment variant.")

        timestamp_ms = int(datetime.now(UTC).timestamp() * 1000)

        payload = {
            "events": [
                {
                    "event": "decision_correct",
                    "feature_name": None,
                    "identifier": participant_id,
                    "value": "1",
                    "traits": None,
                    "metadata": {
                        "decision_id": decision_id,
                        "variant": variant,
                    },
                    "timestamp": timestamp_ms,
                }
            ]
        }

        headers = {
            "Content-Type": "application/json; charset=utf-8",
            "X-Environment-Key": self._environment_key,
        }

        try:
            response = self._client.post(
                self._endpoint,
                json=payload,
                headers=headers,
                timeout=self._timeout_seconds,
            )
        except httpx.RequestError:
            # Do not expose credentials or request details in stored errors.
            return EventSendResult(
                "retry",
                error="Temporary network or request failure.",
            )

        status_code = response.status_code

        if 200 <= status_code < 300:
            return EventSendResult(
                "delivered",
                status_code=status_code,
            )

        if status_code in RETRYABLE_STATUS_CODES:
            return EventSendResult(
                "retry",
                status_code=status_code,
                error=f"Temporary Flagsmith response: HTTP {status_code}.",
            )

        return EventSendResult(
            "failed",
            status_code=status_code,
            error=f"Flagsmith rejected the event: HTTP {status_code}.",
        )

    def close(self) -> None:
        """Close only a client created by this sender."""
        if self._owns_client:
            self._client.close()