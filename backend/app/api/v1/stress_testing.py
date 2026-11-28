from fastapi import APIRouter

from app.stress_testing.engine import run_stress_test
from app.stress_testing.models import (
    StressTestRequest,
    StressTestResponse,
)

router = APIRouter(
    prefix="/stress-testing",
    tags=["Causal Stress Testing"],
)


@router.post(
    "/run",
    response_model=StressTestResponse,
)
def run_causal_stress_test(
    request: StressTestRequest,
) -> StressTestResponse:
    return run_stress_test(request)