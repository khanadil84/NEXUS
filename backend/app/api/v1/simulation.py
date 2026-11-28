from fastapi import APIRouter

from app.simulation.engine import run_simulation
from app.simulation.models import SimulationRequest, SimulationResponse
from app.simulation.sensitivity import run_sensitivity_analysis
from app.simulation.sensitivity_models import (
    SensitivityRequest,
    SensitivityResponse,
)

router = APIRouter(prefix="/simulation", tags=["Simulation"])


@router.post("/run", response_model=SimulationResponse)
def simulate(request: SimulationRequest) -> SimulationResponse:
    return run_simulation(request)


@router.post("/sensitivity", response_model=SensitivityResponse)
def analyze_sensitivity(
    request: SensitivityRequest,
) -> SensitivityResponse:
    return run_sensitivity_analysis(request.assumptions)