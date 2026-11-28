from fastapi import APIRouter

from app.causal.graph import build_refund_policy_graph
from app.causal.validation import validate_causal_graph

router = APIRouter(prefix="/causal", tags=["Causal Core"])


@router.get("/graph")
def get_causal_graph():
    graph = build_refund_policy_graph()

    return {
        "graph": graph.model_dump(),
        "validation": validate_causal_graph(graph).model_dump(),
    }


@router.get("/validate")
def validate_default_graph():
    graph = build_refund_policy_graph()

    return validate_causal_graph(graph).model_dump()