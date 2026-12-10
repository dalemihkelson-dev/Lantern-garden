import base64
import copy
import io
import json
import unittest
import urllib.error
from unittest.mock import Mock, patch

from report import receipt, validate
from request import ENDPOINT, MOCK, produce, response_text

MANIFEST = {"start_url": "./", "scope": "./"}


def response(answer=json.dumps(MOCK), finish="STOP"):
    return json.dumps({"candidates": [{
        "finishReason": finish, "content": {"parts": [{"text": answer}]},
    }]}).encode()


def envelope(result):
    return base64.b64encode(json.dumps(result).encode()).decode()


class WorkerTests(unittest.TestCase):
    def test_simulation_avoids_network_and_validates_all_fixtures(self):
        with patch("request.urllib.request.build_opener") as opener:
            result = produce("simulated", None, MANIFEST)
            opener.assert_not_called()
        report = receipt(envelope(result), "simulated", "success", MANIFEST)
        self.assertEqual(report["status"], "success")
        self.assertEqual(report["api_request_count"], 0)
        self.assertEqual(len(report["validation"]["fixtures"]), 4)

    def test_missing_live_key_avoids_network(self):
        with patch("request.urllib.request.build_opener") as opener:
            result = produce("live", None, MANIFEST)
            opener.assert_not_called()
        report = receipt(envelope(result), "live", "success", MANIFEST)
        self.assertEqual((report["status"], report["api_request_count"]), ("blocked", 0))

    def test_live_request_uses_pinned_endpoint_and_no_tools(self):
        handle = Mock()
        handle.open.return_value.__enter__ = Mock(return_value=io.BytesIO(response()))
        handle.open.return_value.__exit__ = Mock(return_value=False)
        with patch("request.urllib.request.build_opener", return_value=handle):
            result = produce("live", "mock-key", MANIFEST)
        handle.open.assert_called_once()
        req = handle.open.call_args.args[0]
        self.assertEqual(req.full_url, ENDPOINT)
        self.assertEqual(req.get_method(), "POST")
        payload = json.loads(req.data)
        self.assertNotIn("tools", payload)
        self.assertNotIn("mock-key", json.dumps(payload))
        self.assertEqual(payload["generationConfig"]["maxOutputTokens"], 768)
        self.assertEqual(result["requests"], 1)
        self.assertEqual(receipt(envelope(result), "live", "success", MANIFEST)["status"], "success")

    def test_api_errors_stop_after_one_attempt(self):
        for code, status in [(429, "blocked"), (503, "failure"), (403, "failure")]:
            with self.subTest(code=code):
                handle = Mock()
                handle.open.side_effect = urllib.error.HTTPError(ENDPOINT, code, "", {}, None)
                with patch("request.urllib.request.build_opener", return_value=handle):
                    result = produce("live", "mock-key", MANIFEST)
                handle.open.assert_called_once()
                report = receipt(envelope(result), "live", "success", MANIFEST)
                self.assertEqual((report["status"], report["api_request_count"]), (status, 1))
                self.assertIsNone(report["proposal"])

    def test_incomplete_or_oversized_response_rejected(self):
        for raw in (response(finish="MAX_TOKENS"), response("a" * 4097), b"x" * 32769):
            with self.subTest(length=len(raw)), self.assertRaises(ValueError):
                response_text(raw)

    def test_proposal_must_match_schema_and_fixture_oracle(self):
        for field, replacement in (
            ("title", "a" * 101), ("rationale", "a\nb"), ("cases", []),
            ("cases", [MOCK["cases"][0]] * 3),
            ("cases", [{"id": "nested-launch", "expect": "reject"}, *MOCK["cases"][1:]]),
        ):
            proposal = copy.deepcopy(MOCK)
            proposal[field] = replacement
            with self.subTest(field=field), self.assertRaises(ValueError):
                validate(json.dumps(proposal), MANIFEST)
        with self.assertRaises(ValueError):
            validate('{"title":"first","title":"duplicate"}', MANIFEST)
        with self.assertRaises(ValueError):
            validate(json.dumps({**MOCK, "command": "unexpected"}), MANIFEST)

    def test_gate_and_failed_runner_report_honest_counts(self):
        gated = receipt("", "live", "skipped", MANIFEST)
        self.assertEqual((gated["status"], gated["api_request_count"]), ("blocked", 0))
        failed = receipt("", "live", "failure", MANIFEST)
        self.assertEqual((failed["status"], failed["api_request_count"]), ("failure", None))


if __name__ == "__main__":
    unittest.main()
