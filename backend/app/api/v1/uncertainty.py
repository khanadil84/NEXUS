from fastapi import APIRouter

from app.uncertainty.map import build_uncertainty_map
from app.uncertainty.models import (
    UncertaintyMapRequest,
    UncertaintyMapResponse,
)

router = APIRouter(
    prefix="/uncertainty",
    tags=["Uncertainty Map"],
)


@router.post(
    "/map",
    response_model=UncertaintyMapResponse,
)
def get_uncertainty_map(
    request: UncertaintyMapRequest,
) -> UncertaintyMapResponse:
    return build_uncertainty_map(request)