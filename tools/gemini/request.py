"""One bounded request to Gemini, or a credential-free simulated response."""

import base64
import json
import os
import sys
import time
import urllib.error
import urllib.request

from assignment import DESCRIPTION, MAX_PROPOSAL, MODEL, SCHEMA, manifest_context

MAX_HTTP_BYTES = 32768
ENDPOINT = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"

MOCK = {
    "title": "Keep manifest launches inside the installed game directory",
    "rationale": "A nested deployment must launch the game rather than its host root or a sibling directory.",
    "cases": [
        {"id": "nested-launch", "expect": "accept"},
        {"id": "origin-root-launch", "expect": "reject"},
        {"id": "launch-outside-scope", "expect": "reject"},
    ],
}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def response_text(data):
    if len(data) > MAX_HTTP_BYTES:
        raise ValueError("response too large")
    candidates = json.loads(data)["candidates"]
    if len(candidates) != 1 or candidates[0]["finishReason"] != "STOP":
        raise ValueError("incomplete response")
    parts = candidates[0]["content"]["parts"]
    visible = [part for part in parts if part.get("thought") is not True]
    if len(visible) != 1 or set(visible[0]) != {"text"}:
        raise ValueError("unexpected response parts")
    answer = visible[0]["text"]
    if not isinstance(answer, str) or not 0 < len(answer.encode()) <= MAX_PROPOSAL:
        raise ValueError("unsupported proposal size")
    return answer


def produce(mode, key, manifest):
    started = time.monotonic()
    count = 0
    answer = None
    if mode == "simulated":
        answer, status = json.dumps(MOCK), "proposal"
    elif not key:
        status = "missing-key"
    else:
        prompt = (
            f"{DESCRIPTION} Public manifest values: {json.dumps(manifest)}. "
            "A game is installed at https://example.invalid/games/lantern/. "
            "Classify these three fixtures: nested-launch uses start_url ./ and scope ./; "
            "origin-root-launch uses start_url / and scope ./; launch-outside-scope "
            "uses start_url ../other/ and scope ./. Include each ID exactly once, "
            "a plain-text title under 100 characters and a rationale under 320. "
            "Propose tests as data only."
        )
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "candidateCount": 1, "maxOutputTokens": 768,
                "responseMimeType": "application/json", "responseJsonSchema": SCHEMA,
                "thinkingConfig": {"thinkingLevel": "minimal"},
            },
        }
        req = urllib.request.Request(
            ENDPOINT, json.dumps(payload).encode(),
            {"Content-Type": "application/json", "x-goog-api-key": key}, method="POST",
        )
        try:
            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
            count = 1
            with opener.open(req, timeout=30) as response:
                answer = response_text(response.read(MAX_HTTP_BYTES + 1))
            status = "proposal"
        except urllib.error.HTTPError as error:
            status = "quota" if error.code == 429 else "api-error"
        except (OSError, TimeoutError):
            status = "transport-error"
        except (ValueError, TypeError, KeyError, AttributeError, RecursionError):
            status = "invalid-response"
    return {
        "status": status, "requests": count, "duration_ms": round((time.monotonic() - started) * 1000),
        "answer": answer,
    }


if __name__ == "__main__":
    mode = sys.argv[1]
    if mode not in ("live", "simulated"):
        raise SystemExit("Unknown worker mode")
    result = produce(mode, os.environ.pop("GEMINI_API_KEY", None), manifest_context())
    # Transfer data without printing it or creating an unvalidated public artifact.
    envelope = base64.b64encode(json.dumps(result, ensure_ascii=False).encode()).decode()
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as out:
        out.write(f"envelope={envelope}\n")
