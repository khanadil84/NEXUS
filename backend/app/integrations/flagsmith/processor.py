from dataclasses import dataclass

from app.integrations.flagsmith.repository import SQLiteAssignmentRepository
from app.integrations.flagsmith.sender import (
    EventSendResult,
    FlagsmithEventSender,
)


@dataclass(frozen=True)
class OutboxProcessingSummary:
    claimed: int
    delivered: int
    retried: int
    failed: int
    state_conflicts: int


class FlagsmithOutboxProcessor:
    """Process persisted decision outcomes through the Flagsmith sender."""

    def __init__(
        self,
        repository: SQLiteAssignmentRepository,
        sender: FlagsmithEventSender,
        batch_size: int = 50,
        max_attempts: int = 5,
        lease_seconds: int = 300,
    ) -> None:
        if batch_size < 1 or max_attempts < 1 or lease_seconds < 0:
            raise ValueError("Invalid outbox processor settings.")

        self.repository = repository
        self.sender = sender
        self.batch_size = batch_size
        self.max_attempts = max_attempts
        self.lease_seconds = lease_seconds

    def process_pending(self) -> OutboxProcessingSummary:
        """Claim and process one batch of eligible outcomes."""
        events = self.repository.claim_pending_outcomes(
            limit=self.batch_size,
            max_attempts=self.max_attempts,
            lease_seconds=self.lease_seconds,
        )

        delivered = 0
        retried = 0
        failed = 0
        state_conflicts = 0

        for event in events:
            participant_id = str(event["participant_id"])
            decision_id = str(event["decision_id"])

            try:
                result = self.sender.send(event)
            except Exception:
                # Avoid storing exception details that could contain secrets.
                result = EventSendResult(
                    status="retry",
                    error="Unexpected sender error.",
                )

            if result.status == "delivered":
                updated = self.repository.mark_event_delivered(
                    participant_id,
                    decision_id,
                )
                if updated:
                    delivered += 1
                else:
                    state_conflicts += 1

            elif result.status == "retry":
                error = result.error or "Temporary delivery failure."
                status = self.repository.mark_event_retry(
                    participant_id,
                    decision_id,
                    error,
                    max_attempts=self.max_attempts,
                )
                if status == "retry":
                    retried += 1
                else:
                    failed += 1

            else:
                error = result.error or "Permanent delivery failure."
                updated = self.repository.mark_event_failed(
                    participant_id,
                    decision_id,
                    error,
                )
                if updated:
                    failed += 1
                else:
                    state_conflicts += 1

        return OutboxProcessingSummary(
            claimed=len(events),
            delivered=delivered,
            retried=retried,
            failed=failed,
            state_conflicts=state_conflicts,
        )