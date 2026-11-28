from flagsmith import Flagsmith

from app.core.config import Settings, settings


def create_flagsmith_client(
    configuration: Settings = settings,
) -> Flagsmith | None:
    """Create a Flagsmith client when integration is enabled."""

    if not configuration.flagsmith_enabled:
        return None

    environment_key = configuration.flagsmith_environment_key

    if not environment_key or not environment_key.strip():
        raise ValueError(
            "Flagsmith is enabled, but its environment key is missing."
        )

    return Flagsmith(
        environment_key=environment_key,
        api_url=configuration.flagsmith_api_url,
        request_timeout_seconds=(
            configuration.flagsmith_request_timeout_seconds
        ),
        enable_events=True,
    )