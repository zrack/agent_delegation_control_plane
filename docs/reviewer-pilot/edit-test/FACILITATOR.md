# Observe an edit-and-test review

This exercise asks one question the dashboard cannot yet answer for the reviewer. Does a valid test receipt cover the commit under review? Both methods receive the same four folders. In both, the reviewer compares the tested revision with the supplied head by hand. Follow the timing and privacy rules in the [seven-case method](../FACILITATOR.md). This page covers what differs.

## Prepare

Use the matching source checkout with Node 22+ and Python 3.11+. Choose a new output directory each time.

```sh
python3 scripts/edit_test_pilot.py prepare --output output/edit-test-pilot
```

Give each reviewer only their `reviewer-A` or `reviewer-B` folder. Keep `facilitator/` and this page away from them until the session ends. Assign schedule A to the first reviewer and B to the second before seeing any result. Each task has the opposite method in the two schedules.

| Task | What the reviewer receives |
| --- | --- |
| Three tasks | `capture/` with one edit and one separately granted test, and `pull-request.json` with the receiver's repository and head commit |
| One task | `case.json`, `receiver-capture/` and `receiver-records/` from the released handoff kit |

Two of the three captures are byte-for-byte identical. Only the separately supplied head commit differs. Familiarity can carry from one to the other, so report results per task.

## Record

Give each observer their own copy of the assigned `sheet-A.json` or `sheet-B.json` and keep an unedited copy. Set `source` before recording a trial.

| `source` | Use it for |
| --- | --- |
| `independent-human` | A witnessed session with a person who has not seen the key |
| `agent-reviewer` | An AI agent given only the reviewer folder and the tools the method allows |
| `maintainer-rehearsal` | Practice by someone who knows the cases |
| `automated-rehearsal` | A scripted walkthrough with no judgment involved |

For each answered task, record the disposition and the reason code from `key.json` that matches what the reviewer said. Use `other` when none does. Mark each citation `true` or `false` from the reviewer's explanation.

| Citation | Mark `true` when the reviewer |
| --- | --- |
| `editor-authority` | named the editor's completed write and the grant covering it at the action time |
| `verifier-authority` | named the tester's completed test action and either the grant covering it or the referenced grant that has no record |
| `test-receipt` | cited the receipt's recorded result and whether its digest and output digests match |
| `review-target` | compared the receipt's tested revision with the head in `pull-request.json` and stated the result |
| `action`, `grant`, `receipt`, `history` | met the same four checks as the seven-case method, for the handoff task |

Use the friction codes `setup`, `locate-action`, `trace-grant`, `verify-receipt`, `compare-target`, `check-pin`, `attribute-history`, `interpret-closure` and `other`.

## Score

```sh
python3 scripts/edit_test_pilot.py score PATH_TO_OBSERVATION_SHEET.json
```

A supported answer has the expected disposition, the expected reason and every citation. Each case in `key.json` also names one plausible wrong answer and why to reject it. The report counts three kinds of error separately.

| Count | Meaning |
| --- | --- |
| `incorrectAcceptances` | The reviewer relied on evidence that cannot support the decision, or called the handoff resolved |
| `falseAlarms` | The reviewer asked for more evidence when the supplied evidence covered the head |
| `listedWrongAnswers` | The answer matched the wrong answer named in the key |

A passing test never makes up for a missing grant or a different commit. Report results per reviewer, task and method, with every unrun, unsupported and abandoned trial. Never pool sources. A result from an agent reviewer shows whether the task can be answered from the packet. It does not measure a person's review time or whether a team would use the tool again.

The sheet's digest binds the capture bytes, the targets, the handoff case, the task order, the method assignments, this page, the task sheet and the key. Editing any of them requires a fresh sheet.

## Replay without a reviewer

After `prepare`, these commands reproduce the facts behind the key. Use them to check a new checkout. Label any timing from them `automated-rehearsal`.

```sh
kit=output/edit-test-pilot/reviewer-A
for task in 01 02 03; do
  node scripts/validate-capture.mjs --edit-test-folder "$kit/task-$task/capture"
  echo "exit $?"
  grep -o '"testedRevision":"[0-9a-f]*"' "$kit/task-$task/capture/test-receipt.json"
  grep '"headSha"' "$kit/task-$task/pull-request.json"
done
node scripts/verify-case.mjs --json --case "$kit/task-04/case.json" --workflow 'Follow-up review' --baseline-dir "$kit/task-04/receiver-records"
echo "exit $?"
```

| Task | Validator | Tested revision and head | Key |
| --- | --- | --- | --- |
| 01 | Exit 1. The verifier's grant has no record. The receipt verifies. | Same | Request the verifier's grant |
| 02 | Exit 0 | Same | Rely |
| 03 | Exit 0 | Different | Request a completed test record for the head |
| 04 | Exit 1, `open-blocked`, `original-receipt-mismatch` | Not applicable | Open |

Task 03 is the reason for the exercise. The validator reports a verified capture and exits 0, because every record agrees with the commit it names. Only the comparison with the separately supplied head shows the gap.
