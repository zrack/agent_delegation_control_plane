#!/usr/bin/env python3
"""Offline checks for the standalone source package; never starts a live model."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--with-sdk", action="store_true", help="Also run offline SDK replay tests using this Python environment")
parser.add_argument("--with-sandbox", action="store_true", help="Also run real Docker isolation and sandbox SDK replay checks; requires --with-sdk and a prebuilt image")
args = parser.parse_args()
if args.with_sandbox and not args.with_sdk:
    parser.error("--with-sandbox requires --with-sdk")
checks = [("syntax " + path.name, ["node", "--check", str(path.relative_to(ROOT))])
          for path in sorted((ROOT / "src").iterdir()) if path.suffix in {".js", ".mjs"}]
checks += [
    ("domain", ["node", "--test", "tests/evaluator/evaluator.test.mjs", "tests/evaluator/comparison.test.mjs"]),
    ("browser-local persistence", ["node", "--test", "tests/evaluator/storage.test.mjs"]),
    ("offline regression command", ["node", "--test", "tests/evaluator/regression.test.mjs"]),
    ("regression review inbox", ["node", "--test", "tests/evaluator/review.test.mjs", "tests/evaluator/case-summary.test.mjs"]),
    ("selective backup and atomic restore", ["node", "--test", "tests/evaluator/backup.test.mjs"]),
    ("offline Codex folder", ["node", "--test", "tests/evaluator/codex-import.test.mjs"]),
    ("offline edit-and-test folder", ["node", "--test", "tests/evaluator/edit-test-import.test.mjs", "tests/evaluator/edit-test-grants.test.mjs"]),
    ("portable case verifier and import preview", ["node", "--test", "tests/evaluator/verify-case.test.mjs", "tests/evaluator/codex-inspection.test.mjs"]),
    ("reviewer pilot assignments and scoring", [sys.executable, "-m", "unittest", "discover", "-s", "tests/evaluator", "-p", "test_reviewer_pilot.py", "-v"]),
    ("edit-and-test reviewer exercise and key", [sys.executable, "-m", "unittest", "discover", "-s", "tests/evaluator", "-p", "test_edit_test_pilot.py", "-v"]),
    ("simulated producer profiles and scorer", ["node", "--test", "tests/evaluator/pilot-producer.test.mjs"]),
    ("producer input contract", ["node", "--test", "tests/evaluator/input-contract.test.mjs"]),
    ("orchestrator record export", ["node", "--test", "tests/evaluator/export-orchestrator.test.mjs"]),
    ("capture packaging", ["node", "--test", "tests/evaluator/package-capture.test.mjs"]),
    ("edit-and-test scenarios", ["node", "--test", "tests/evaluator/capture-scenarios.test.mjs"]),
    ("fictional Codex handoff kit", ["node", "--test", "tests/evaluator/codex-handoff.test.mjs"]),
    ("offline receipt signature experiment", ["node", "--test", "experiments/receipt-provenance/prototype.test.mjs"]),
    ("producer capture validation", ["node", "--test", "tests/evaluator/validate-capture.test.mjs"]),
    ("SDK producer compatibility corpus", [sys.executable, "-m", "unittest", "discover", "-s", "tests/evaluator", "-p", "test_sdk_folder.py", "-v"]),
    ("offline invoice folder", ["node", "--test", "tests/evaluator/invoice-import.test.mjs"]),
    ("private alpha rehearsal kit", ["node", "--test", "tests/evaluator/alpha-rehearsal.test.mjs"]),
    ("loopback HTTP", [sys.executable, "-m", "unittest", "discover", "-s", "tests/evaluator", "-p", "test_server.py", "-v"]),
    ("import and controlled capture", ["node", "--test", "integrations/openai-agents/import.test.mjs", "experiments/controlled-capture/capture.test.mjs"]),
]
if args.with_sdk:
    checks.append(("offline SDK replay", [sys.executable, "-m", "unittest", "discover", "-s", "integrations/openai-agents", "-p", "test_*.py", "-v"]))
if args.with_sandbox:
    os.environ.setdefault("ADCP_SANDBOX_IMAGE", "adcp-invoice-sandbox:v1")
    checks.append(("sandbox isolation and offline SDK replay", [sys.executable, "-m", "unittest", "discover", "-s", "experiments/sandbox-agent", "-p", "test_*.py", "-v"]))
failed = []
for name, argv in checks:
    print("Check: " + name, flush=True)
    try:
        result = subprocess.run(argv, cwd=ROOT, timeout=120, check=False)
        if result.returncode:
            failed.append(name)
    except (OSError, subprocess.TimeoutExpired):
        failed.append(name)
if failed:
    print("Failed check groups: " + ", ".join(failed), file=sys.stderr)
    raise SystemExit(1)
print("All selected offline check groups passed. No live model request was made.")
