from app.causal.models import CausalEdge, CausalGraph, CausalNode


def build_refund_policy_graph() -> CausalGraph:
    nodes = [
        CausalNode(
            id="refund_window_days",
            label="Refund Window",
            unit="days",
            description="Number of days customers can request a refund.",
        ),
        CausalNode(
            id="refund_request_rate",
            label="Refund Request Rate",
            unit="percentage",
            description="Share of orders resulting in refund requests.",
        ),
        CausalNode(
            id="retention_rate",
            label="Customer Retention",
            unit="percentage",
            description="Share of customers who return.",
        ),
        CausalNode(
            id="satisfaction_score",
            label="Customer Satisfaction",
            unit="score",
            description="Customer satisfaction measurement.",
        ),
        CausalNode(
            id="fraud_rate",
            label="Fraud Rate",
            unit="percentage",
            description="Share of transactions identified as fraudulent.",
        ),
        CausalNode(
            id="average_order_value",
            label="Average Order Value",
            unit="currency",
            description="Average monetary value per order.",
        ),
        CausalNode(
            id="revenue",
            label="Revenue",
            unit="currency",
            description="Total sales revenue.",
        ),
        CausalNode(
            id="gross_profit",
            label="Gross Profit",
            unit="currency",
            description="Revenue minus cost of goods sold.",
        ),
        CausalNode(
            id="refund_cost",
            label="Refund Cost",
            unit="currency",
            description="Total financial cost of refunds.",
        ),
        CausalNode(
            id="support_tickets",
            label="Support Tickets",
            unit="count",
            description="Number of customer support tickets.",
        ),
        CausalNode(
            id="support_cost",
            label="Support Cost",
            unit="currency",
            description="Total customer support operating cost.",
        ),
        CausalNode(
            id="operating_profit",
            label="Operating Profit",
            unit="currency",
            description="Gross profit less refund and support costs.",
        ),
    ]

    def edge(
        source: str,
        target: str,
        relationship: str,
        mechanism: str,
    ) -> CausalEdge:
        return CausalEdge(
            source=source,
            target=target,
            relationship=relationship,
            mechanism=mechanism,
            evidence_status="assumption",
        )

    edges = [
        edge(
            "refund_window_days",
            "refund_request_rate",
            "positive",
            "A longer eligibility period may create more opportunities " +
            "to request refunds.",
        ),
        edge(
            "refund_window_days",
            "retention_rate",
            "positive",
            "A more flexible refund policy may improve customer trust.",
        ),
        edge(
            "refund_window_days",
            "satisfaction_score",
            "positive",
            "A more flexible policy may improve customer experience.",
        ),
        edge(
            "refund_request_rate",
            "refund_cost",
            "positive",
            "More refund requests may increase total refund costs.",
        ),
        edge(
            "refund_request_rate",
            "support_tickets",
            "positive",
            "More refund requests may increase support workload.",
        ),
        edge(
            "fraud_rate",
            "refund_cost",
            "positive",
            "More fraudulent refunds may increase financial losses.",
        ),
        edge(
            "retention_rate",
            "revenue",
            "positive",
            "Retained customers may generate additional sales.",
        ),
        edge(
            "average_order_value",
            "revenue",
            "positive",
            "Higher average order values increase revenue, all else equal.",
        ),
        edge(
            "revenue",
            "gross_profit",
            "positive",
            "Revenue contributes to gross profit, holding other costs constant.",
        ),
        edge(
            "support_tickets",
            "support_cost",
            "positive",
            "More support tickets may increase operating costs.",
        ),
        edge(
            "refund_cost",
            "operating_profit",
            "negative",
            "Higher refund costs reduce operating profit, all else equal.",
        ),
        edge(
            "support_cost",
            "operating_profit",
            "negative",
            "Higher support costs reduce operating profit, all else equal.",
        ),
        edge(
            "gross_profit",
            "operating_profit",
            "positive",
            "Higher gross profit increases operating profit, all else equal.",
        ),
    ]

    return CausalGraph(
        name="E-commerce Refund Policy",
        description=(
            "Initial assumption-based causal model for evaluating "
            "e-commerce refund policy decisions."
        ),
        nodes=nodes,
        edges=edges,
    )