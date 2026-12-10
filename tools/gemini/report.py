"""Validate inert proposals using deterministic fixtures on a separate runner."""

import base64
import json
import os
from pathlib import Path
import sys
import time
from urllib.parse import urljoin, urlsplit

from assignment import ASSIGNMENT_ID, CASE_EXPECTATIONS, DESCRIPTION, MAX_PROPOSAL, MODEL
from assignment import REPOSITORY, REVISION, manifest_context

BASE = "https://example.invalid/games/lantern/"
FIXTURES = {
    "nested-launch": ("./", "./"),
    "origin-root-launch": ("/", "./"),
    "launch-outside-scope": ("../other/", "./"),
}
STATUSES = {
    "proposal", "quota", "missing-key", "api-error", "transport-error", "invalid-response",
}


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate JSON key")
        result[key] = value
    return result


def load_json(text):
    return json.loads(text, object_pairs_hook=unique_object)


def evaluate(start, scope):
    launch = urlsplit(urljoin(BASE, start))
    boundary = urlsplit(urljoin(BASE, scope))
    origin = urlsplit(BASE)
    inside = (
        (launch.scheme, launch.netloc) == (boundary.scheme, boundary.netloc) == (origin.scheme, origin.netloc)
        and boundary.path == origin.path
        and launch.path.startswith(boundary.path)
    )
    return "accept" if inside else "reject"


def validate(answer, manifest):
    if not isinstance(answer, str) or not 0 < len(answer.encode()) <= MAX_PROPOSAL:
        raise ValueError("invalid proposal size")
    proposal = load_json(answer)
    if not isinstance(proposal, dict) or set(proposal) != {"title", "rationale", "cases"}:
        raise ValueError("invalid proposal keys")
    for key, limit in (("title", 100), ("rationale", 320)):
        value = proposal[key]
        if not isinstance(value, str) or not 1 <= len(value.strip()) <= limit or not value.isprintable():
            raise ValueError("invalid text field")
        if len(value) > limit:
            raise ValueError("oversized text field")
    cases = proposal["cases"]
    if not isinstance(cases, list) or len(cases) != len(FIXTURES):
        raise ValueError("invalid case count")
    checks = {"source-manifest": evaluate(manifest["start_url"], manifest["scope"])}
    if checks["source-manifest"] != "accept":
        raise ValueError("source manifest failed")
    seen = set()
    for case in cases:
        if not isinstance(case, dict) or set(case) != {"id", "expect"}:
            raise ValueError("invalid case keys")
        name = case["id"]
        if not isinstance(name, str) or name not in CASE_EXPECTATIONS or name in seen:
            raise ValueError("invalid or duplicate case")
        seen.add(name)
        checks[name] = evaluate(*FIXTURES[name])
        if case["expect"] != CASE_EXPECTATIONS[name] or checks[name] != case["expect"]:
            raise ValueError("fixture expectation failed")
    return proposal, checks


def receipt(encoded, mode, producer_result, manifest):
    started = time.monotonic()
    report = {
        "assignment_id": ASSIGNMENT_ID, "repository": REPOSITORY, "source_revision": REVISION,
        "worker_revision": os.getenv("GITHUB_SHA"), "description": DESCRIPTION,
        "execution_mode": mode, "model": MODEL, "status": "blocked", "reason": "live-gate-closed",
        "proposal": None, "validation": {"status": "not-run"}, "api_request_count": 0,
        "request_duration_ms": None,
        "independent_review": "Required before any code change. Review the proposal and fixtures.",
        "evidence": {
            "workflow": f"https://github.com/{REPOSITORY}/actions/runs/{os.getenv('GITHUB_RUN_ID', '0')}",
            "source": f"https://github.com/{REPOSITORY}/blob/{REVISION}/manifest.webmanifest",
        },
    }
    if producer_result != "skipped" or encoded:
        report.update(status="failure", reason="missing-or-invalid-envelope",
                      api_request_count=None if mode == "live" else 0)
        try:
            if len(encoded) > 10000 or producer_result != "success":
                raise ValueError("producer did not complete")
            result = load_json(base64.b64decode(encoded, validate=True))
            if not isinstance(result, dict) or set(result) != {"status", "requests", "duration_ms", "answer"}:
                raise ValueError("bad result envelope")
            status, count, elapsed = result["status"], result["requests"], result["duration_ms"]
            if not isinstance(status, str) or status not in STATUSES:
                raise ValueError("bad producer status")
            expected = 0 if mode == "simulated" or status == "missing-key" else 1
            if type(count) is not int or count != expected or type(elapsed) is not int or not 0 <= elapsed <= 240000:
                raise ValueError("bad request metrics")
            report.update(api_request_count=count, request_duration_ms=elapsed, reason=status)
            if status == "proposal":
                report.update(reason="invalid-proposal", validation={"status": "failed"})
                proposal, checks = validate(result["answer"], manifest)
                report.update(status="success", reason=None, proposal=proposal,
                              validation={"status": "passed", "fixtures": checks})
            elif status in ("missing-key", "quota"):
                report["status"] = "blocked"
        except (ValueError, TypeError, KeyError, RecursionError):
            pass
    report["validation_duration_ms"] = round((time.monotonic() - started) * 1000)
    return report


if __name__ == "__main__":
    result = receipt(os.getenv("ENVELOPE", ""), os.environ["WORKER_MODE"],
                     os.environ["PRODUCER_RESULT"], manifest_context())
    Path(sys.argv[1]).write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(f"{ASSIGNMENT_ID}: {result['execution_mode']} {result['status']}; "
          f"API requests: {result['api_request_count']}; validation: {result['validation']['status']}")
    raise SystemExit(0 if result["status"] == "success" else 1)
