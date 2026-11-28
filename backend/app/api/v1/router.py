from fastapi import APIRouter

from app.api.v1.causal import router as causal_router
from app.api.v1.counterfactual import router as counterfactual_router
from app.api.v1.decision_reports import router as decision_reports_router
from app.api.v1.flagsmith import router as flagsmith_router
from app.api.v1.health import router as health_router
from app.api.v1.simulation import router as simulation_router
from app.api.v1.stress_testing import router as stress_testing_router
from app.api.v1.uncertainty import router as uncertainty_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(causal_router)
api_router.include_router(simulation_router)
api_router.include_router(counterfactual_router)
api_router.include_router(uncertainty_router)
api_router.include_router(stress_testing_router)
api_router.include_router(decision_reports_router)
api_router.include_router(flagsmith_router)