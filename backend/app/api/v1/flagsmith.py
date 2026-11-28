import hmac
import logging
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException

from app.core.config import settings
from app.integrations.flagsmith.dependencies import (
    get_assignment_repository,
    get_flagsmith_outbox_processor,
    get_flagsmith_service,
)
from app.integrations.flagsmith.models import (
    DecisionOutcomeRequest,
    DecisionOutcomeResponse,
    FlagsmithStatusResponse,
    VariantAssignment,
    VariantEvaluationRequest,
)
from app.integrations.flagsmith.processor import FlagsmithOutboxProcessor
from app.integrations.flagsmith.repository import SQLiteAssignmentRepository
from app.integrations.flagsmith.service import FlagsmithExperimentService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/flagsmith", tags=["Flagsmith Experiment"])

FEATURE_NAME = "nexus_decision_experience"

ServiceDependency = Annotated[
    FlagsmithExperimentService,
    Depends(get_flagsmith_service),
]

RepositoryDependency = Annotated[
    SQLiteAssignmentRepository,
    Depends(get_assignment_repository),
]

ProcessorDependency = Annotated[
    FlagsmithOutboxProcessor | None,
    Depends(get_flagsmith_outbox_processor),
]


@router.get("/status", response_model=FlagsmithStatusResponse)
def flagsmith_status() -> FlagsmithStatusResponse:
    """Return safe integration status without exposing credentials."""

    enabled = settings.flagsmith_enabled

    return FlagsmithStatusResponse(
        enabled=enabled,
        mode="live" if enabled else "local_fallback",
        feature_name=FEATURE_NAME,
        conversion_tracking_ready=False,
    )


@router.post("/evaluate", response_model=VariantAssignment)
def evaluate_experiment(
    request: VariantEvaluationRequest,
    service: ServiceDependency,
    repository: RepositoryDependency,
) -> VariantAssignment:
    """Return a participant's persisted experiment assignment."""

    try:
        return repository.get_or_create(
            participant_id=request.participant_id,
            feature_name=FEATURE_NAME,
            factory=lambda: service.evaluate_variant(
                feature_name=FEATURE_NAME,
                participant_id=request.participant_id,
            ),
        )
    except Exception as exc:
        logger.exception("Flagsmith assignment evaluation failed")
        raise HTTPException(
            status_code=503,
            detail="Experiment assignment is temporarily unavailable.",
        ) from exc


@router.post("/outcome", response_model=DecisionOutcomeResponse)
def record_decision_outcome(
    request: DecisionOutcomeRequest,
    repository: RepositoryDependency,
) -> DecisionOutcomeResponse:
    try:
        result = repository.record_outcome(
            participant_id=request.participant_id,
            feature_name=FEATURE_NAME,
            decision_id=request.decision_id,
            correct=request.correct,
        )
        return DecisionOutcomeResponse(**result)
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Decision outcome recording failed")
        raise HTTPException(
            status_code=503,
            detail="Decision outcome recording is temporarily unavailable.",
        ) from exc


@router.post("/process-outbox")
def process_flagsmith_outbox(
    admin_token: Annotated[
        str | None,
        Header(alias="X-NEXUS-Admin-Token"),
    ] = None,
    processor: ProcessorDependency = None,
):
    """Process one batch of persisted events using protected admin access."""

    configured_token = settings.admin_token

    if not configured_token or not configured_token.strip():
        raise HTTPException(
            status_code=503,
            detail="Administrative processing is not configured.",
        )

    if not admin_token:
        raise HTTPException(
            status_code=401,
            detail="Administrative authentication is required.",
        )

    if not hmac.compare_digest(admin_token, configured_token):
        raise HTTPException(
            status_code=403,
            detail="Administrative authentication failed.",
        )

    if processor is None:
        raise HTTPException(
            status_code=503,
            detail="Flagsmith event processing is unavailable.",
        )

    try:
        summary = processor.process_pending()

        return {
            "status": "completed",
            "claimed": summary.claimed,
            "delivered": summary.delivered,
            "retried": summary.retried,
            "failed": summary.failed,
            "state_conflicts": summary.state_conflicts,
        }

    except Exception as exc:
        logger.exception("Flagsmith outbox processing failed")
        raise HTTPException(
            status_code=503,
            detail="Outbox processing is temporarily unavailable.",
        ) from exc