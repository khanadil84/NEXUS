from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.logging_config import configure_logging
from app.integrations.flagsmith.client import create_flagsmith_client
from app.integrations.flagsmith.processor import FlagsmithOutboxProcessor
from app.integrations.flagsmith.repository import SQLiteAssignmentRepository
from app.integrations.flagsmith.sender import FlagsmithEventSender
from app.integrations.flagsmith.service import FlagsmithExperimentService

configure_logging()


@asynccontextmanager
async def lifespan(application: FastAPI):
    """Initialize and close application-scoped integrations."""

    flagsmith_client = create_flagsmith_client()
    event_sender = None
    outbox_processor = None

    database_path = (
        Path(__file__).resolve().parents[1]
        / "data"
        / "nexus.db"
    )

    repository = SQLiteAssignmentRepository(database_path)

    if flagsmith_client is not None:
        event_sender = FlagsmithEventSender(
            environment_key=settings.flagsmith_environment_key,
            api_url=settings.flagsmith_events_api_url,
            timeout_seconds=settings.flagsmith_request_timeout_seconds,
        )

        outbox_processor = FlagsmithOutboxProcessor(
            repository=repository,
            sender=event_sender,
        )

    application.state.flagsmith_service = FlagsmithExperimentService(
        flagsmith_client
    )
    application.state.flagsmith_repository = repository
    application.state.flagsmith_event_sender = event_sender
    application.state.flagsmith_outbox_processor = outbox_processor

    try:
        yield
    finally:
        if event_sender is not None:
            event_sender.close()

        if flagsmith_client is not None:
            flagsmith_client.close()


app = FastAPI(
    title=settings.app_name,
    description="Autonomous Reality Testing Engine",
    version="0.1.0",
    lifespan=lifespan,
)

app.include_router(api_router, prefix="/api/v1")


@app.get("/")
def root():
    return {
        "name": "NEXUS",
        "description": "Autonomous Reality Testing Engine",
        "version": "0.1.0",
        "status": "operational",
    }