import pytest
from app.causal.graph import build_refund_policy_graph
from app.causal.models import CausalEdge, CausalGraph, CausalNode
from app.causal.validation import validate_causal_graph
from app.main import app
from fastapi.testclient import TestClient
from pydantic import ValidationError

client = TestClient(app)


def test_default_graph_is_acyclic():
    graph = build_refund_policy_graph()
    result = validate_causal_graph(graph)

    assert result.valid is True
    assert result.is_acyclic is True
    assert result.node_count == 12
    assert result.edge_count == 13
    assert len(result.topological_order) == 12


def test_default_graph_marks_assumptions():
    graph = build_refund_policy_graph()

    assert all(
        node.evidence_status == "assumption"
        for node in graph.nodes
    )
    assert all(
        edge.evidence_status == "assumption"
        for edge in graph.edges
    )


def test_unknown_edge_endpoint_is_rejected():
    with pytest.raises(ValidationError):
        CausalGraph(
            name="Invalid graph",
            description="Test",
            nodes=[
                CausalNode(
                    id="revenue",
                    label="Revenue",
                    unit="currency",
                    description="Revenue",
                )
            ],
            edges=[
                CausalEdge(
                    source="unknown_node",
                    target="revenue",
                    relationship="positive",
                    mechanism="Invalid reference",
                )
            ],
        )


def test_duplicate_node_ids_are_rejected():
    node = CausalNode(
        id="revenue",
        label="Revenue",
        unit="currency",
        description="Revenue",
    )

    with pytest.raises(ValidationError):
        CausalGraph(
            name="Duplicate graph",
            description="Test",
            nodes=[node, node],
            edges=[],
        )


def test_cyclic_graph_is_detected():
    graph = CausalGraph(
        name="Cyclic graph",
        description="Cycle detection test",
        nodes=[
            CausalNode(
                id="revenue",
                label="Revenue",
                unit="currency",
                description="Revenue",
            ),
            CausalNode(
                id="cost",
                label="Cost",
                unit="currency",
                description="Cost",
            ),
        ],
        edges=[
            CausalEdge(
                source="revenue",
                target="cost",
                relationship="positive",
                mechanism="Test edge",
            ),
            CausalEdge(
                source="cost",
                target="revenue",
                relationship="positive",
                mechanism="Test reverse edge",
            ),
        ],
    )

    result = validate_causal_graph(graph)

    assert result.valid is False
    assert result.is_acyclic is False
    assert result.topological_order == []
    assert len(result.cycles) == 1


def test_causal_graph_api():
    response = client.get("/api/v1/causal/graph")

    assert response.status_code == 200

    body = response.json()

    assert body["graph"]["name"] == "E-commerce Refund Policy"
    assert body["validation"]["valid"] is True
    assert body["validation"]["node_count"] == 12


def test_causal_validation_api():
    response = client.get("/api/v1/causal/validate")

    assert response.status_code == 200
    assert response.json()["is_acyclic"] is True