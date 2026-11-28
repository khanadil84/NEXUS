from fastapi import APIRouter

router = APIRouter(tags=["Health"])


@router.get("/health/live")
def liveness():
    return {"status": "alive", "service": "NEXUS"}


@router.get("/health/ready")
def readiness():
    return {
        "status": "ready",
        "service": "NEXUS",
        "checks": {"application": "operational"},
    }
