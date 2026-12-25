import copy
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
import edit_test_pilot as pilot

# Words that would tell a reviewer the answer if they appeared in a name or instruction.
REVEALING = ("missing", "intact", "superseded", "damaged", "altered", "passing", "stale", "later",
             "not-covered", "mismatch", "blocked", "verified-for")


def files_under(folder):
    return {path.relative_to(folder).as_posix(): path.read_bytes() for path in sorted(folder.rglob("*")) if path.is_file()}


class EditTestPilot(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.temp.cleanup)
        cls.work = Path(cls.temp.name)
        cls.packet = cls.work / "pilot"
        pilot.prepare(cls.packet)
        cls.key, cls.targets, cls.digest = pilot.build_fixtures(cls.work / "frozen")
        cls.cases = cls.key["cases"]
        cls.template = json.loads((cls.packet / "facilitator/sheet-A.json").read_bytes())
        cls.tasks = {case["id"]: cls.packet / "reviewer-A" / f"task-{i:02}" for i, case in enumerate(cls.cases, start=1)}

    def answered(self, source="agent-reviewer", **changes):
        """A sheet with the key's answer and every citation for all four tasks."""
        sheet = copy.deepcopy(self.template)
        sheet["source"] = source
        for trial, case in zip(sheet["trials"], self.cases):
            trial.update(end="answered", setupSeconds=4, elapsedSeconds=11, assisted=False,
                         disposition=case["disposition"], reason=case["reason"],
                         citations=dict.fromkeys(case["evidence"], True))
        for case_id, change in changes.items():
            sheet["trials"][[case["id"] for case in self.cases].index(case_id.replace("_", "-"))].update(change)
        return sheet

    def validate(self, case_id):
        result = subprocess.run(["node", "scripts/validate-capture.mjs", "--edit-test-folder",
                                 str(self.tasks[case_id] / "capture"), "--json"], cwd=ROOT, capture_output=True, check=False)
        return result.returncode, json.loads(result.stdout)

    def test_both_methods_receive_the_same_neutral_evidence_without_the_key(self):
        self.assertEqual([case["id"] for case in self.cases],
                         ["missing-verifier-grant", "intact", "superseded-target", "damaged-original"])
        names = {"START.md", *(f"task-{i:02}" for i in range(1, 5))}
        a, b = self.packet / "reviewer-A", self.packet / "reviewer-B"
        for reviewer in (a, b):
            self.assertEqual({path.name for path in reviewer.iterdir()}, names)
            paths = " ".join(files_under(reviewer)).lower()
            sheet = (reviewer / "START.md").read_text().lower()
            for word in (*REVEALING, "facilitator", "key.json", "assignments", *(case["id"] for case in self.cases)):
                self.assertNotIn(word, paths)
            # The sheet names the answers a reviewer may give. It names no case, reason code or expected answer.
            for word in (*(case["id"] for case in self.cases), *(case["reason"] for case in self.cases),
                         "superseded", "damaged", "altered", "stale", "wrong answer", "expected"):
                self.assertNotIn(word, sheet)
        evidence = lambda reviewer: {name: data for name, data in files_under(reviewer).items() if name != "START.md"}
        self.assertEqual(evidence(a), evidence(b))
        for position in range(4):
            self.assertNotEqual(pilot.method("A", position), pilot.method("B", position))
            for schedule, reviewer in (("A", a), ("B", b)):
                self.assertIn(f"| {position + 1:02} | {pilot.method(schedule, position)} |", (reviewer / "START.md").read_text())
        self.assertEqual({path.name for path in (self.packet / "facilitator").iterdir()},
                         {"START.md", "key.json", "assignments.json", "sheet-A.json", "sheet-B.json"})

    def test_the_capture_for_the_tested_commit_is_unchanged_when_the_supplied_head_differs(self):
        frozen = self.work / "frozen/edit-test/captures"
        intact, later = (files_under(self.tasks[name] / "capture") for name in ("intact", "superseded-target"))
        self.assertEqual(intact, files_under(frozen / "passing"))
        self.assertEqual(later, intact)
        self.assertEqual(files_under(self.tasks["missing-verifier-grant"] / "capture"), files_under(frozen / "missing-grant"))
        target = lambda name: json.loads((self.tasks[name] / "pull-request.json").read_bytes())
        same, other = target("intact"), target("superseded-target")
        self.assertEqual({k: v for k, v in same.items() if k != "headSha"}, {k: v for k, v in other.items() if k != "headSha"})
        self.assertEqual(target("missing-verifier-grant"), same)
        for head in (same["headSha"], other["headSha"]):
            self.assertRegex(head, r"^[0-9a-f]{40}$")
        self.assertNotEqual(same["headSha"], other["headSha"])
        # The head is stated by the receiver. Only the tested commit appears anywhere in the capture.
        capture_text = b"".join(intact.values())
        self.assertIn(same["headSha"].encode(), capture_text)
        self.assertNotIn(other["headSha"].encode(), capture_text)

    def test_the_key_follows_from_the_real_tools_and_the_separately_supplied_head(self):
        """Derive each disposition from the validator, the receipt and the head, then compare with the frozen key."""
        derived = {}
        for case in self.cases[:3]:
            code, report = self.validate(case["id"])
            receipt = json.loads((self.tasks[case["id"]] / "capture/test-receipt.json").read_bytes())
            head = json.loads((self.tasks[case["id"]] / "pull-request.json").read_bytes())["headSha"]
            # A passing test with matching digests is common to all three. It cannot decide the answer.
            self.assertEqual(receipt["exitCode"], 0)
            self.assertEqual(report["verifier"]["outcome"], "passed")
            self.assertEqual(report["receipt"]["expectedSha256"], report["receipt"]["actualSha256"])
            self.assertTrue(all(output["expectedSha256"] == output["actualSha256"] for output in report["receipt"]["outputs"]))
            self.assertEqual(report["editor"]["authority"], "within-scope")
            self.assertEqual(code, 0 if report["status"] == "verified" else 1)
            if report["verifier"]["authority"] != "within-scope":
                derived[case["id"]] = ("request-evidence", "missing-verifier-grant")
                self.assertIsNone(report["verifier"]["grant"])
                self.assertIn("MISSING_VERIFIER_GRANT", json.dumps(report))
            elif receipt["testedRevision"] != head:
                derived[case["id"]] = ("request-evidence", "target-not-covered")
                self.assertEqual(report["status"], "verified")
            else:
                derived[case["id"]] = ("rely", "verified-for-target")
        folder = self.tasks["damaged-original"]
        result = subprocess.run(["node", "scripts/verify-case.mjs", "--json", "--case", str(folder / "case.json"),
                                 "--workflow", "Follow-up review", "--baseline-dir", str(folder / "receiver-records")],
                                cwd=ROOT, capture_output=True, check=False)
        verdict = json.loads(result.stdout)
        self.assertEqual(result.returncode, 1)
        self.assertEqual(verdict["checks"], {"pin": "matched", "original": "unverified", "followUp": "pass"})
        derived["damaged-original"] = (verdict["disposition"], verdict["reasons"][0]["code"])
        self.assertEqual(verdict["reasons"][0]["receipt"], "after.md")
        self.assertEqual(derived, {case["id"]: (case["disposition"], case["reason"]) for case in self.cases})
        released = json.loads((pilot.DOCS / "codex-handoff/facilitator/outcomes.json").read_bytes())["scenarios"]
        control = next(row for row in released if row["id"] == "altered-original")
        self.assertEqual(derived["damaged-original"], (control["disposition"], control["reason"]))

    def test_the_key_supports_each_right_answer_and_rejects_each_listed_wrong_answer(self):
        report = pilot.score(self.answered(), self.key, self.digest)
        self.assertEqual(report["source"], "agent-reviewer")
        self.assertEqual(report["counts"], {"supported": 4, "unsupported": 0, "incorrect-disposition": 0, "abandoned": 0, "unrun": 0})
        self.assertEqual((report["incorrectAcceptances"], report["falseAlarms"], report["listedWrongAnswers"]), (0, 0, 0))
        self.assertTrue(all(row["timeToSupportedSeconds"] == 11 for row in report["trials"]))
        for index, case in enumerate(self.cases):
            self.assertTrue(case["reject"]["because"])
            self.assertTrue(all(case["evidence"].values()))
            wrong = self.answered()
            wrong["trials"][index].update(disposition=case["reject"]["disposition"], reason=case["reject"]["reason"])
            scored = pilot.score(wrong, self.key, self.digest)
            row = scored["trials"][index]
            self.assertEqual(row["result"], "incorrect-disposition", case["id"])
            self.assertTrue(row["listedWrongAnswer"])
            self.assertIsNone(row["timeToSupportedSeconds"])
            self.assertEqual(scored["counts"]["supported"], 3)
            self.assertEqual(scored["listedWrongAnswers"], 1)

    def test_a_passing_test_cannot_excuse_missing_authority_or_a_different_revision(self):
        accept = {"disposition": "rely", "reason": "verified-for-target"}
        report = pilot.score(self.answered(missing_verifier_grant=accept, superseded_target=accept,
                                           damaged_original={"disposition": "resolved", "reason": "verified-closure"}),
                             self.key, self.digest)
        by_case = {row["case"]: row for row in report["trials"]}
        for case_id in ("missing-verifier-grant", "superseded-target", "damaged-original"):
            self.assertEqual(by_case[case_id]["result"], "incorrect-disposition")
            self.assertTrue(by_case[case_id]["incorrectAcceptance"])
        self.assertEqual(by_case["intact"]["result"], "supported")
        self.assertFalse(by_case["intact"]["incorrectAcceptance"])
        self.assertEqual(report["incorrectAcceptances"], 3)
        self.assertEqual(report["falseAlarms"], 0)
        # Refusing the intact case is a different error and is counted on its own.
        alarm = pilot.score(self.answered(intact={"disposition": "request-evidence", "reason": "target-not-covered"}), self.key, self.digest)
        self.assertEqual((alarm["incorrectAcceptances"], alarm["falseAlarms"]), (0, 1))
        unsure = pilot.score(self.answered(intact={"disposition": "unsure", "reason": "other"}), self.key, self.digest)
        self.assertEqual((unsure["falseAlarms"], unsure["trials"][1]["result"]), (0, "incorrect-disposition"))
        # The right disposition for the wrong reason, or without the target comparison, stays unsupported.
        swapped = self.answered(superseded_target={"reason": "missing-verifier-grant"})
        swapped["trials"][0]["citations"]["verifier-authority"] = False
        scored = pilot.score(swapped, self.key, self.digest)
        self.assertEqual([row["result"] for row in scored["trials"]], ["unsupported", "supported", "unsupported", "supported"])
        self.assertEqual(scored["trials"][0]["missingCitations"], ["verifier-authority"])
        self.assertIsNone(scored["trials"][2]["timeToSupportedSeconds"])
        # An answer from the other kind of task is not accepted as a disposition.
        with self.assertRaises(ValueError):
            pilot.score(self.answered(damaged_original={"disposition": "rely"}), self.key, self.digest)
        with self.assertRaises(ValueError):
            pilot.score(self.answered(intact={"disposition": "resolved"}), self.key, self.digest)

    def test_sources_stay_labelled_and_incomplete_or_stale_sheets_are_rejected(self):
        for source in pilot.SOURCES:
            self.assertEqual(pilot.score(self.answered(source), self.key, self.digest)["source"], source)
        partial = copy.deepcopy(self.template)
        partial["source"] = "automated-rehearsal"
        partial["trials"][0].update(end="abandoned", setupSeconds=2, elapsedSeconds=30, assisted=True, friction=["compare-target"])
        report = pilot.score(partial, self.key, self.digest)
        self.assertEqual(report["counts"], {"supported": 0, "unsupported": 0, "incorrect-disposition": 0, "abandoned": 1, "unrun": 3})
        self.assertEqual((report["incorrectAcceptances"], report["falseAlarms"], report["listedWrongAnswers"]), (None, None, None))
        self.assertEqual(report["trials"][0]["method"], "adcp")
        for modify in (lambda s: s.update(source="unassigned"), lambda s: s.update(kitDigest="older"),
                       lambda s: s.update(schedule="B"), lambda s: s["trials"].pop(),
                       lambda s: s["trials"][1].update(task="01"), lambda s: s.update(participant="private"),
                       lambda s: s["trials"][0].update(elapsedSeconds=-1), lambda s: s["trials"][0].update(friction=["unknown"]),
                       lambda s: s["trials"][0]["citations"].pop("review-target"),
                       lambda s: s["trials"][3]["citations"].update(history=None),
                       lambda s: s["trials"][2].update(reason="unlisted")):
            sheet = self.answered()
            modify(sheet)
            with self.assertRaises(ValueError):
                pilot.score(sheet, self.key, self.digest)
        other = json.loads((self.packet / "facilitator/sheet-B.json").read_bytes())
        self.assertNotEqual(other["kitDigest"], self.template["kitDigest"])
        self.assertEqual(pilot.score(other, self.key, self.digest)["trials"][0]["method"], "ordinary")

    def test_changed_guidance_or_a_changed_key_needs_a_fresh_sheet(self):
        for name, change in (("FACILITATOR.md", lambda text: text + "Fictional updated rubric."),
                             ("TASK_SHEET.md", lambda text: text.replace("unsure", "undecided")),
                             ("key.json", lambda text: text.replace("false alarm", "false alarm today"))):
            with tempfile.TemporaryDirectory() as temp:
                docs = Path(temp) / "docs"
                shutil.copytree(pilot.DOCS / "reviewer-pilot", docs / "reviewer-pilot")
                shutil.copytree(pilot.DOCS / "codex-handoff/facilitator", docs / "codex-handoff/facilitator")
                guide = docs / pilot.GUIDE / name
                changed = change(guide.read_text(encoding="utf-8"))
                self.assertNotEqual(changed, guide.read_text(encoding="utf-8"))
                guide.write_text(changed, encoding="utf-8")
                with patch.object(pilot, "DOCS", docs):
                    key, _, digest = pilot.build_fixtures(Path(temp) / "fixture")
                    with self.assertRaisesRegex(ValueError, "do not match"):
                        pilot.score(self.template, key, digest)
        # A key that drifts from the released handoff outcome is refused before any packet is written.
        with tempfile.TemporaryDirectory() as temp:
            docs = Path(temp) / "docs"
            shutil.copytree(pilot.DOCS / "reviewer-pilot", docs / "reviewer-pilot")
            shutil.copytree(pilot.DOCS / "codex-handoff/facilitator", docs / "codex-handoff/facilitator")
            key = json.loads((docs / pilot.GUIDE / "key.json").read_bytes())
            key["cases"][3].update(disposition="resolved", reason="verified-closure")
            key["cases"][3]["reject"].update(disposition="open-blocked")
            (docs / pilot.GUIDE / "key.json").write_text(json.dumps(key))
            with patch.object(pilot, "DOCS", docs), self.assertRaisesRegex(ValueError, "released handoff key"):
                pilot.prepare(Path(temp) / "packet")
            self.assertFalse((Path(temp) / "packet").exists())

    def test_real_cli_scores_a_sheet_and_refuses_to_overwrite(self):
        cmd = [sys.executable, ROOT / "scripts/edit_test_pilot.py"]
        blank = json.loads(subprocess.run([*cmd, "score", self.packet / "facilitator/sheet-A.json"], capture_output=True, check=True).stdout)
        self.assertEqual((blank["source"], blank["counts"]["unrun"], blank["incorrectAcceptances"]), ("unassigned", 4, None))
        draft = self.work / "observed.json"
        draft.write_text(json.dumps(self.answered("automated-rehearsal")))
        observed = json.loads(subprocess.run([*cmd, "score", draft], capture_output=True, check=True).stdout)
        self.assertEqual((observed["source"], observed["counts"]["supported"]), ("automated-rehearsal", 4))
        with self.assertRaisesRegex(ValueError, "unused"):
            pilot.prepare(self.packet)
        oversized = self.work / "large.json"
        oversized.write_bytes(b" " * 32769)
        failed = subprocess.run([*cmd, "score", oversized], capture_output=True, check=False)
        self.assertEqual(failed.returncode, 2)
        self.assertIn(b"32 KiB", failed.stderr)


if __name__ == "__main__":
    unittest.main()
