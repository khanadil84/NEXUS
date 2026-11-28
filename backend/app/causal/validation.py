import networkx as nx

from app.causal.models import CausalGraph, GraphValidationResult


def validate_causal_graph(
    causal_graph: CausalGraph,
) -> GraphValidationResult:
    graph = nx.DiGraph()

    graph.add_nodes_from(
        node.id for node in causal_graph.nodes
    )

    graph.add_edges_from(
        (edge.source, edge.target)
        for edge in causal_graph.edges
    )

    is_acyclic = nx.is_directed_acyclic_graph(graph)

    cycles = []

    if not is_acyclic:
        cycle_edges = nx.find_cycle(graph)
        cycle_nodes = [edge[0] for edge in cycle_edges]
        cycle_nodes.append(cycle_nodes[0])
        cycles.append(cycle_nodes)

    topological_order = (
        list(nx.topological_sort(graph))
        if is_acyclic
        else []
    )

    return GraphValidationResult(
        valid=is_acyclic,
        is_acyclic=is_acyclic,
        node_count=graph.number_of_nodes(),
        edge_count=graph.number_of_edges(),
        topological_order=topological_order,
        cycles=cycles,
    )