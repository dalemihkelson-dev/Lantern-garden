"""The reviewed public payload projection of a single private assignment."""

import json
import subprocess

REPOSITORY = "dalemihkelson-dev/Lantern-garden"
ASSIGNMENT_ID = "GEM-001"
REVISION = "90638a535e454f35cb4ae14b043109fd08ada48f"
MODEL = "gemini-3.1-flash-lite"
DESCRIPTION = "Propose regression assertions for manifest launch and app scope under nested hosting."
MAX_PROPOSAL = 4096
CASE_EXPECTATIONS = {
    "nested-launch": "accept",
    "origin-root-launch": "reject",
    "launch-outside-scope": "reject",
}

SCHEMA = {
    "type": "object",
    "properties": {
        "title": {"type": "string"},
        "rationale": {"type": "string"},
        "cases": {
            "type": "array", "minItems": 3, "maxItems": 3,
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string", "enum": list(CASE_EXPECTATIONS)},
                    "expect": {"type": "string", "enum": ["accept", "reject"]},
                },
                "required": ["id", "expect"],
                "additionalProperties": False,
            },
        },
    },
    "required": ["title", "rationale", "cases"],
    "additionalProperties": False,
}


def manifest_context():
    raw = subprocess.check_output(["git", "show", f"{REVISION}:manifest.webmanifest"], timeout=5)
    if len(raw) > 16384:
        raise ValueError("manifest too large")
    manifest = json.loads(raw)
    return {key: manifest[key] for key in ("start_url", "scope")}
