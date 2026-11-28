from fastapi import APIRouter

from app.counterfactual.models import (
    CounterfactualReplayResponse,
    CounterfactualRequest,
)
from app.counterfactual.replay import run_counterfactual_replay

router = APIRouter(
    prefix="/counterfactual",
    tags=["Counterfactual Replay"],
)


@router.post(
    "/replay",
    response_model=CounterfactualReplayResponse,
)
def replay_counterfactual(
    request: CounterfactualRequest,
) -> CounterfactualReplayResponse:
    return run_counterfactual_replay(request)