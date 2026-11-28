from fastapi import APIRouter

from app.decision_reports.models import (
    DecisionReportRequest,
    DecisionReportResponse,
)
from app.decision_reports.service import generate_decision_report

router = APIRouter(
    prefix="/decision-reports",
    tags=["Decision Reports"],
)


@router.post(
    "/generate",
    response_model=DecisionReportResponse,
)
def create_decision_report(
    request: DecisionReportRequest,
) -> DecisionReportResponse:
    return generate_decision_report(request)