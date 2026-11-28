from fastapi import Request

from app.integrations.flagsmith.processor import FlagsmithOutboxProcessor
from app.integrations.flagsmith.repository import SQLiteAssignmentRepository
from app.integrations.flagsmith.service import FlagsmithExperimentService


def get_flagsmith_service(
    request: Request,
) -> FlagsmithExperimentService:
    """Get the application-scoped Flagsmith service."""
    return request.app.state.flagsmith_service


def get_assignment_repository(
    request: Request,
) -> SQLiteAssignmentRepository:
    """Get the application-scoped SQLite assignment repository."""
    return request.app.state.flagsmith_repository


def get_flagsmith_outbox_processor(
    request: Request,
) -> FlagsmithOutboxProcessor | None:
    """Get the application-scoped outbox processor."""
    return request.app.state.flagsmith_outbox_processor