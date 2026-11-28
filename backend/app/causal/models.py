from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

EvidenceStatus = Literal[
    "observed",
    "assumption",
    "estimated",
    "unknown",
]


class CausalNode(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(pattern=r"^[a-z][a-z0-9_]*$")
    label: str
    unit: str
    description: str
    evidence_status: EvidenceStatus = "assumption"


class CausalEdge(BaseModel):
    model_config = ConfigDict(extra="forbid")

    source: str
    target: str
    relationship: Literal[
        "positive",
        "negative",
        "conditional",
        "unknown",
    ]
    mechanism: str
    evidence_status: EvidenceStatus = "assumption"


class CausalGraph(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str
    description: str
    nodes: list[CausalNode]
    edges: list[CausalEdge]

    @model_validator(mode="after")
    def validate_structure(self):
        node_ids = [node.id for node in self.nodes]

        if len(node_ids) != len(set(node_ids)):
            raise ValueError("Causal node IDs must be unique.")

        known_nodes = set(node_ids)
        edge_pairs = set()

        for edge in self.edges:
            if edge.source not in known_nodes:
                raise ValueError(
                    f"Unknown source node: {edge.source}"
                )

            if edge.target not in known_nodes:
                raise ValueError(
                    f"Unknown target node: {edge.target}"
                )

            if edge.source == edge.target:
                raise ValueError(
                    "Self-referencing causal edges are not allowed."
                )

            pair = (edge.source, edge.target)

            if pair in edge_pairs:
                raise ValueError(
                    f"Duplicate causal edge: {pair}"
                )

            edge_pairs.add(pair)

        return self


class GraphValidationResult(BaseModel):
    valid: bool
    is_acyclic: bool
    node_count: int
    edge_count: int
    topological_order: list[str]
    cycles: list[list[str]]