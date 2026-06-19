import os

# Development mode flag. Set environment variable DEV_MODE to 'true' to enable demo-token fallback.
# Defaults to True for local development.
DEV_MODE = os.getenv("DEV_MODE", "true").lower() in ("1", "true", "yes")
