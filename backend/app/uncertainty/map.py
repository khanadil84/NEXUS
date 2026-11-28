from app.uncertainty.models import (
    UncertaintyItem,
    UncertaintyMapRequest,
    UncertaintyMapResponse,
)

FIELD_DETAILS = {
    "baseline_orders": ("Baseline orders", "orders"),
    "average_order_value": ("Average order value", "currency / order"),
    "gross_margin": ("Gross margin", "ratio"),
    "baseline_refund_rate": ("Baseline refund rate", "ratio"),
    "extended_refund_rate_delta": (
        "Extended-policy refund rate change",
        "ratio",
    ),
    "extended_order_volume_uplift": (
        "Extended-policy order volume uplift",
        "ratio",
    ),
    "baseline_support_ticket_rate": (
        "Baseline support tickets per order",
        "tickets / order",
    ),
    "refund_related_tickets_per_refund": (
        "Additional support tickets per refund",
        "tickets / refund",
    ),
    "support_cost_per_ticket": (
        "Support cost per ticket",
        "currency / ticket",
    ),
    "refund_handling_cost": (
        "Refund handling cost",
        "currency / refund",
    ),
    "fraud_loss_rate": ("Fraud loss rate", "ratio"),
}

DEFAULT_SOURCE = (
    "Illustrative NEXUS default; not measured business data."
)


def build_uncertainty_map(
    request: UncertaintyMapRequest,
) -> UncertaintyMapResponse:
    configured_values = request.assumptions.model_dump()

    counts = {
        "observed": 0,
        "assumption": 0,
        "estimated": 0,
        "unknown": 0,
    }

    items = []
    unverified_inputs = []

    for field_name, configured_value in configured_values.items():
        label, unit = FIELD_DETAILS[field_name]
        metadata = request.evidence.get(field_name)

        if metadata is None:
            status = "assumption"
            source = DEFAULT_SOURCE
            confidence = None
            note = (
                "No business evidence supplied. This value is "
                "an illustrative model assumption."
            )
        else:
            status = metadata.status
            source = metadata.source
            confidence = metadata.confidence
            note = metadata.note

            if status == "assumption" and source is None:
                source = DEFAULT_SOURCE

        counts[status] += 1

        if status in ("assumption", "unknown"):
            unverified_inputs.append(field_name)

        items.append(
            UncertaintyItem(
                field_name=field_name,
                label=label,
                configured_value=float(configured_value),
                unit=unit,
                status=status,
                source=source,
                confidence=confidence,
                note=note,
            )
        )

    interpretation = (
        "Configured values are shown separately from their evidence "
        "status. Assumptions and unknowns are not verified business "
        "facts. Confidence scores are user-supplied, not calculated "
        "by NEXUS."
    )

    return UncertaintyMapResponse(
        analysis_type="input_evidence_uncertainty_map",
        total_inputs=len(items),
        counts=counts,
        items=items,
        unverified_inputs=unverified_inputs,
        interpretation=interpretation,
    )