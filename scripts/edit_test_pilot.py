#!/usr/bin/env python3
"""Prepare paired edit-and-test review tasks and score one locally observed session."""
import argparse
import hashlib
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
GUIDE = "reviewer-pilot/edit-test"
SOURCES = ("independent-human", "agent-reviewer", "maintainer-rehearsal", "automated-rehearsal")
FRICTION = ("setup", "locate-action", "trace-grant", "verify-receipt", "compare-target",
            "check-pin", "attribute-history", "interpret-closure", "other")
# An acceptance is a decision to rely on the evidence. Every other answer keeps the review open.
ANSWERS = {"edit-test": ("rely", "request-evidence", "unsure"),
           "codex-handoff": ("resolved", "open-blocked", "open-ready", "unsure")}
ACCEPTS = {"edit-test": "rely", "codex-handoff": "resolved"}


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf-8")


def load_key():
    key = json.loads((DOCS / GUIDE / "key.json").read_bytes())
    handoffs = {row["id"]: row for row in
                json.loads((DOCS / "codex-handoff/facilitator/outcomes.json").read_bytes())["scenarios"]}
    for case in key["cases"]:
        answers = ANSWERS[case["kind"]]
        wrong = case["reject"]
        if case["disposition"] not in answers or wrong["disposition"] not in answers or wrong["disposition"] == case["disposition"]:
            raise ValueError("The frozen key needs one expected answer and one different answer to reject per case.")
        # The handoff control keeps the released disposition and reason.
        if case["kind"] == "codex-handoff":
            released = handoffs[case["handoff"]]
            if (case["disposition"], case["reason"]) != (released["disposition"], released["reason"]):
                raise ValueError("The handoff control no longer matches the released handoff key.")
            case["pin"] = released["pin"]
            case["caseFile"] = released["caseFile"]
    return key


def build_fixtures(directory):
    """Stage the captures, targets and handoff, then bind them to the key and guidance."""
    key = load_key()
    directory.mkdir()
    for name, script in (("edit-test", "edit-test-pilot-fixtures.mjs"), ("handoff", "codex-handoff-fixtures.mjs")):
        (directory / name).mkdir()
        subprocess.run(["node", str(ROOT / "scripts" / script), str(directory / name)], check=True)
    targets = json.loads((directory / "edit-test/targets.json").read_bytes())
    files = {path.relative_to(directory).as_posix(): sha256(path)
             for path in sorted(directory.rglob("*")) if path.is_file()}
    # Guidance affects what counts as a supported answer even when evidence files stay the same.
    for name in ("TASK_SHEET.md", "FACILITATOR.md", "key.json"):
        files[GUIDE + "/" + name] = sha256(DOCS / GUIDE / name)
    digest = hashlib.sha256(json.dumps([key, files], sort_keys=True).encode()).hexdigest()
    return key, targets, digest


def method(schedule, position):
    adcp_first = schedule == "A"
    return "adcp" if (position % 2 == 0) == adcp_first else "ordinary"


def assignment_digest(digest, schedule, cases):
    tasks = [(case["id"], method(schedule, i)) for i, case in enumerate(cases)]
    return hashlib.sha256(json.dumps([digest, schedule, tasks]).encode()).hexdigest()


def blank(task, case):
    return {"task": task, "end": "unrun", "setupSeconds": None, "elapsedSeconds": None,
            "disposition": None, "reason": None, "citations": dict.fromkeys(case["evidence"]),
            "assisted": None, "friction": []}


def write_task(dest, case, key, targets, fixtures):
    dest.mkdir()
    if case["kind"] == "edit-test":
        shutil.copytree(fixtures / "edit-test/captures" / case["capture"], dest / "capture")
        # The receiver states the review target separately. No capture file is derived from it.
        write_json(dest / "pull-request.json", {
            "schemaVersion": 1, "source": "Supplied by the receiver, separately from the capture folder.",
            "repository": key["repository"], "captureAlias": targets["captureAlias"],
            "pullRequest": key["pullRequest"], "headSha": targets[case["target"]]})
    else:
        handoff = fixtures / "handoff"
        shutil.copyfile(handoff / case["caseFile"], dest / "case.json")
        shutil.copytree(handoff / "pins" / case["pin"], dest / "receiver-capture")
        shutil.copytree(handoff / "receiver-baselines" / case["pin"], dest / "receiver-records")


def prepare(output):
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.exists() or output.is_symlink():
        raise ValueError("Choose an unused output directory.")
    with tempfile.TemporaryDirectory(dir=output.parent) as temp:
        fixtures = Path(temp) / "fixtures"
        key, targets, digest = build_fixtures(fixtures)
        cases = key["cases"]
        packet = Path(temp) / "pilot"
        facilitator = packet / "facilitator"
        facilitator.mkdir(parents=True)
        shutil.copyfile(DOCS / GUIDE / "FACILITATOR.md", facilitator / "START.md")
        shutil.copyfile(DOCS / GUIDE / "key.json", facilitator / "key.json")
        task_ids = [f"{index:02}" for index in range(1, len(cases) + 1)]
        write_json(facilitator / "assignments.json", [
            {"task": task, "case": case["id"], "kind": case["kind"], "disposition": case["disposition"],
             "reason": case["reason"], "reject": case["reject"]["disposition"]}
            for task, case in zip(task_ids, cases)])
        for schedule in ("A", "B"):
            reviewer = packet / ("reviewer-" + schedule)
            reviewer.mkdir()
            sheet = (DOCS / GUIDE / "TASK_SHEET.md").read_text(encoding="utf-8")
            for i, (task, case) in enumerate(zip(task_ids, cases)):
                write_task(reviewer / ("task-" + task), case, key, targets, fixtures)
                sheet += f"| {task} | {method(schedule, i)} |\n"
            (reviewer / "START.md").write_text(sheet, encoding="utf-8")
            write_json(facilitator / f"sheet-{schedule}.json", {
                "version": 1, "kitDigest": assignment_digest(digest, schedule, cases), "schedule": schedule,
                "source": "unassigned", "trials": [blank(task, case) for task, case in zip(task_ids, cases)]})
        # mkdir claims the destination exclusively, even if two prepares race.
        output.mkdir()
        moved = []
        try:
            for child in packet.iterdir():
                target = output / child.name
                child.rename(target)
                moved.append(target)
        except OSError:
            for child in moved:
                shutil.rmtree(child)
            output.rmdir()
            raise


def score(sheet, key, digest):
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    cases = key["cases"]
    require(isinstance(sheet, dict) and set(sheet) == {"version", "kitDigest", "schedule", "source", "trials"},
            "Expected one edit-and-test observation sheet.")
    schedule, source, trials = sheet["schedule"], sheet["source"], sheet["trials"]
    require(schedule in ("A", "B") and source in ("unassigned", *SOURCES), "Unknown schedule or observation source.")
    require(type(sheet["version"]) is int and sheet["version"] == 1
            and sheet["kitDigest"] == assignment_digest(digest, schedule, cases),
            "The observation sheet, assigned schedule and current exercise do not match.")
    require(isinstance(trials, list) and len(trials) == len(cases), "Preserve all assigned rows, including unrun tasks.")
    reasons = {case["reason"] for case in cases} | {case["reject"]["reason"] for case in cases} | {"other"}
    report = []
    for i, (trial, case) in enumerate(zip(trials, cases)):
        task = f"{i + 1:02}"
        empty = blank(task, case)
        require(isinstance(trial, dict) and set(trial) == set(empty) and trial["task"] == task,
                "Missing, reordered or unsupported fields in task " + task)
        result = {"task": task, "case": case["id"], "method": method(schedule, i),
                  "result": "unrun", "timeToSupportedSeconds": None}
        report.append(result)
        if trial["end"] == "unrun":
            require(trial == empty, "An unrun task contains observations at task " + task)
            continue
        require(source in SOURCES, "Identify the observation source before scoring a trial.")
        require(trial["end"] in ("answered", "abandoned"), "Unknown endpoint at task " + task)
        for field in ("setupSeconds", "elapsedSeconds"):
            require(type(trial[field]) is int and trial[field] >= 0, "Enter a nonnegative integer for " + field + " at task " + task)
        require(type(trial["assisted"]) is bool, "Record assistance at task " + task)
        friction = trial["friction"]
        require(isinstance(friction, list) and all(code in FRICTION for code in friction)
                and len(set(friction)) == len(friction), "Unknown or repeated friction code at task " + task)
        citations = trial["citations"]
        require(isinstance(citations, dict) and set(citations) == set(case["evidence"])
                and all(mark is None or type(mark) is bool for mark in citations.values()),
                "Invalid facilitator citations at task " + task)
        result.update({k: trial[k] for k in ("setupSeconds", "elapsedSeconds", "assisted", "friction")})
        if trial["end"] == "abandoned":
            require(trial["disposition"] is None and trial["reason"] is None,
                    "Record a submitted answer as answered at task " + task)
            result["result"] = "abandoned"
            continue
        require(trial["disposition"] in ANSWERS[case["kind"]] and trial["reason"] in reasons
                and None not in citations.values(), "Complete the decision, reason and citation checks at task " + task)
        accept = ACCEPTS[case["kind"]]
        result.update(disposition=trial["disposition"], reason=trial["reason"],
                      missingCitations=[name for name in case["evidence"] if not citations[name]],
                      # Relying on evidence that cannot support it, or holding back evidence that can.
                      incorrectAcceptance=trial["disposition"] == accept and case["disposition"] != accept,
                      falseAlarm=case["disposition"] == accept and trial["disposition"] not in (accept, "unsure"),
                      listedWrongAnswer=trial["disposition"] == case["reject"]["disposition"])
        if trial["disposition"] != case["disposition"]:
            result["result"] = "incorrect-disposition"
        elif trial["reason"] != case["reason"] or result["missingCitations"]:
            result["result"] = "unsupported"
        else:
            result["result"] = "supported"
            result["timeToSupportedSeconds"] = trial["elapsedSeconds"]
    answered = [row for row in report if row["result"] not in ("unrun", "abandoned")]
    tally = lambda field: sum(row[field] for row in answered) if answered else None
    return {"version": 1, "kitDigest": sheet["kitDigest"], "schedule": schedule, "source": source,
            "counts": {status: sum(row["result"] == status for row in report) for status in
                       ("supported", "unsupported", "incorrect-disposition", "abandoned", "unrun")},
            "incorrectAcceptances": tally("incorrectAcceptance"), "falseAlarms": tally("falseAlarm"),
            "listedWrongAnswers": tally("listedWrongAnswer"), "trials": report}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("prepare").add_argument("--output", required=True, type=Path)
    commands.add_parser("score").add_argument("sheet", type=Path)
    args = parser.parse_args()
    try:
        if args.command == "prepare":
            prepare(args.output)
            print("Give each reviewer their assigned reviewer folder. Open facilitator/START.md separately.")
        else:
            if not args.sheet.is_file():
                raise ValueError("Select a regular observation file.")
            with args.sheet.open("rb") as handle:
                raw = handle.read(32769)
            if len(raw) > 32768:
                raise ValueError("The observation sheet exceeds 32 KiB.")
            with tempfile.TemporaryDirectory() as temp:
                key, _, digest = build_fixtures(Path(temp) / "fixtures")
                print(json.dumps(score(json.loads(raw), key, digest), indent=2))
    except (ValueError, KeyError, OSError, subprocess.CalledProcessError, RecursionError) as error:
        parser.exit(2, f"Could not process the local exercise. {error}\n")


if __name__ == "__main__":
    main()
