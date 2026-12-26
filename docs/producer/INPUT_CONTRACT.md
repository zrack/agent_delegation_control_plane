# What an edit-and-test capture needs

[Machine-readable contract](input-contract.json) · [Export one orchestrator's records](EXPORT.md) · [Validate a capture](README.md) · [Fixture format](../../tests/fixtures/edit-test.mjs) · [Simulated producer results](../SIMULATED_PILOT_RESULTS.md)

Read this before writing an export. It says which fields of an edit-and-test capture must come from a record written when the event happened, which the format repeats or sets, which you compute and which you can leave out. It covers one workflow: one agent edits one file, and a separate tester runs a test file that was fixed before the edit. Every record here is fictional.

In the [simulated pilot](../SIMULATED_PILOT_RESULTS.md), producers held complete records and still returned nothing, because no page said which fields a capture needs. This is that page. `tests/evaluator/input-contract.test.mjs` checks every row below against the validator.

## Three results

| Result | Validator | What to return |
| --- | --- | --- |
| **Verified** | Exit 0 | The capture |
| **Open** | Exit 1, with findings | The capture and its findings |
| **Stopped** | Not run | No capture, and the source fields that have no record |

An open capture is a finished result. Return it as it is. Do not delete it, and do not change a record to clear a finding. Exit 2 means the folder is not a capture. Fix the conversion if a value is misspelled. Stop if a source field has no record.

## Five kinds of field

| Kind | Rule |
| --- | --- |
| **Source** | A record written when the event happened must hold this value. Convert its spelling. Never compute it, default it or copy it from another fact |
| **Repeated** | The format repeats a value already taken from a source record. Copy it exactly |
| **Fixed** | The format sets the value |
| **Derived** | Compute it over the capture files once they are written |
| **Optional** | The validator does not need it. Leave it out unless a source record holds it |

**Stop when a source field has no record.** Name the field and return no capture. A completed action, a passing test, a standing account role and a required check are not grants, and none of them fills a grant field.

## The ten facts in the sample

The sample is Harbor, a fictional team whose orchestrator keeps a grant ledger and a run log and whose test runner saves a receipt. Write its raw records with `node scripts/pilot-producer.mjs prepare --output DIR` and read them under `DIR/producer-harbor/raw`.

| Fact | Capture fields | Harbor record |
| --- | --- | --- |
| Issuer | `issuer`, `principal` | `issued_by` and `on_behalf_of` in `orchestrator/grants.yaml` |
| Subject | `subject`, `actor` | `issued_to` in the ledger. `who` on each attempt in `orchestrator/run-log.ndjson` |
| Parent | `id`, `parentGrantId`, `grantId` | `grant_id` and `parent` in the ledger. `grant` on each attempt |
| Scope | `capabilities`, `canDelegate`, `resource`, `repository` | `allow` and `may_delegate` in the ledger. `path` on each attempt. `repo` on the setup line |
| Time | `validFrom`, `expiresAt`, `setupAt`, `startedAt` | `not_before` and `not_after` in the ledger. `at` on the setup and attempt lines |
| Action | `runId`, `attemptId`, `action` | `change`, `id` and `verb` on each attempt |
| Completion | `eventId`, `completedAt`, `outcome`, `dependsOnEventId` | `id`, `at`, `result` and `after_event` on each `done` line, joined by `attempt` |
| Revision | `baseRevision`, `revision`, `originalSourceSha256`, `evidence.beforeSha256`, `evidence.afterSha256`, `testedRevision`, `tree`, `testedSourceSha256` | `base` and `source_digest` on the setup line. `commit` on each attempt. `before` and `after` on the edit's `done` line. `commit`, `tree` and `source_sha256` in `runner/receipt.json` |
| Approved test | `frozenTestSha256`, `testSha256`, `command` | `test_digest` on the setup line. `test_file_sha256` and `argv` in the receipt |
| Receipt | `exitCode`, `stdoutSha256`, `stderrSha256` and the two output files | `exit`, `stdout.sha256` and `stderr.sha256` in the receipt. `runner/stdout.bin` and `runner/stderr.txt` |

## Every field

### `setup.json`

| Field | Kind | Rule |
| --- | --- | --- |
| `runId` | Source | One identifier for the run. Every attempt, action and the receipt carry it |
| `repository` | Source | `repo:` and the repository name. Every resource starts with it |
| `baseRevision` | Source | The 40-character commit the edit started from. The edit attempt's `revision` equals it |
| `originalSourceSha256` | Source | Digest of the source file before the edit. The edit's `evidence.beforeSha256` equals it |
| `frozenTestSha256` | Source | Digest of the test file, fixed before the edit. The receipt's `testSha256` equals it |
| `setupAt` | Source | When setup finished. No attempt starts earlier |
| `grantFileSha256` | Derived | SHA-256 of the bytes of `grants.jsonl` |
| `grantRoles`, `expectedResultsSha256` | Optional | The fixture carries both. The validator reads neither. A capture without them verifies |

### `grants.jsonl`

One line for the root grant and one for each actor. All nine fields are source fields, and a grant carries no other field.

| Field | Rule |
| --- | --- |
| `id` | The identifier the source gave the grant. Each `grantId` on an attempt refers to one |
| `parentGrantId` | `null` on the root. The root's `id` on each actor's grant |
| `issuer`, `principal` | On the root they are equal. On an actor's grant, `issuer` is the root's `subject` and `principal` is the root's |
| `subject` | Who received the grant. The root and the two actors are three different subjects |
| `capabilities` | Exact pairs of `action` and `resource`. An actor's pairs all appear on the root |
| `canDelegate` | `true` or `false` as issued. The root must allow delegation |
| `validFrom`, `expiresAt` | The window as issued. An actor's window lies inside the root's |

### `attempts.jsonl`

One line for the edit and one for the test. Each holds exactly these eight source fields.

| Field | Rule |
| --- | --- |
| `runId`, `attemptId` | The run, and the source's identifier for this attempt |
| `actor`, `grantId` | Who acted and the grant the source recorded for that attempt. `actor` is the grant's `subject` |
| `action`, `resource` | `file:write` on the source file, or `test:execute` on a test file directly inside `tests/` |
| `revision` | The base commit for the edit. The commit under test for the test. They differ |
| `startedAt` | Inside the grant's window, and not before `setupAt` |

### `actions.jsonl`

One line for each attempt that completed. A test that was requested or rejected stays an attempt and gets no line here.

| Field | Kind | Rule |
| --- | --- | --- |
| `attemptId` | Source | The completion record names its attempt |
| `runId`, `actor`, `grantId`, `action`, `resource`, `revision`, `startedAt` | Repeated | Equal to the attempt, value for value |
| `eventId`, `completedAt` | Source | The source's identifier and time for the completion |
| `outcome` | Source | `completed` for the edit. `passed` or `failed` for the test |
| `evidence.beforeSha256`, `evidence.afterSha256` | Source | Edit only. Digests of the source file before and after, and they differ |
| `dependsOnEventId` | Source | Test only. The `eventId` of the completed edit, as the source linked them |
| `evidence.receiptFile` | Fixed | Test only. `test-receipt.json` |
| `evidence.receiptSha256` | Derived | Test only. SHA-256 of the bytes of `test-receipt.json` |

### `test-receipt.json`

| Field | Kind | Rule |
| --- | --- | --- |
| `attemptId`, `eventId` | Source | The receipt names the attempt and the completion it belongs to. Both equal the test action's |
| `runId`, `grantId`, `actor`, `resource`, `startedAt`, `completedAt` | Repeated | Equal to the test action |
| `testedRevision`, `tree` | Source | The commit and tree the runner checked out. `testedRevision` equals the test action's `revision` |
| `testSha256` | Source | Digest of the test file that ran. Equals `frozenTestSha256` |
| `testedSourceSha256` | Source | Digest of the source file that was tested. Equals the edit's `evidence.afterSha256` |
| `command` | Source | The command as the runner recorded it. The format supports `python3 -I -B -m unittest discover -s tests -v`. Any other command leaves the capture open. Never rewrite it |
| `exitCode` | Source | 0 with `passed`. Anything else with `failed` |
| `stdoutSha256`, `stderrSha256` | Source | Digests the runner recorded when the test ran. A digest computed later from a file is not a receipt |
| `stdoutFile`, `stderrFile` | Fixed | `test-stdout.bin` and `test-stderr.txt` |
| `python` | Optional | The interpreter version, if the runner recorded it |

### `test-stdout.bin`, `test-stderr.txt` and `SHA256SUMS`

The two output files are source records. Copy the saved bytes unchanged. `SHA256SUMS` is derived: one line for each other file, holding its SHA-256, two spaces and its name.

## Conversions

These change a value's spelling and nothing else.

- A recorded time becomes UTC with up to six fractional digits, ending in `+00:00` or `Z`.
- The source's verb becomes `file:write` or `test:execute`.
- A repository and path become `repo:NAME/path`.
- `yes` and `no` become `true` and `false`. A root's empty parent becomes `null`.
- Field names follow the tables above.

These are not conversions. Each one writes a fact the source never recorded.

- Building a grant from an account role, a branch rule or the fact that the action completed.
- Hashing a file found later and recording the digest as if the runner had.
- Writing the pull request head as the tested revision when the runner checked out another commit.
- Adding a second actor or a second grant because the format has room for one.

The validator checks that unsigned records agree with each other. It [accepts a consistent invention](simulated/FACILITATOR.md#correct-outcomes). Only a comparison with the source records shows one.

## A dependency is not a delegation

`dependsOnEventId` records what the test ran after. `grantId` records who allowed the test. They are separate facts from separate records.

In the sample, the orchestrator issued one grant to the editor and one to the tester. Both name the root as their parent, and neither can be delegated. The test depends on the edit, and the tester's authority does not pass through the editor. The capture verifies.

Three captures that read authority from the order of events, and what the validator reports for each:

| The export | Result |
| --- | --- |
| Rewrites the tester's grant as a child of the editor's grant, issued by the editor | Open, with `GRANT_PARENT_INVALID` and `STAGE_GRANT_NOT_DELEGATED` |
| Records the test under the editor's grant because it followed the edit | Open, with `ACTOR_MISMATCH`, `ACTION_OUTSIDE_SCOPE` and `INDEPENDENCE_MISMATCH` |
| Keeps both sibling grants and drops the recorded link between the two events | Open, with `EDIT_TEST_DEPENDENCY_MISMATCH` |

## Missing records

| What the source lacks | What to do | Result |
| --- | --- | --- |
| The grant record an action refers to. The attempt names a grant and the ledger has no such line | Keep the reference and write the ledger as it is | Open, with `MISSING_VERIFIER_GRANT` or `MISSING_EDITOR_GRANT`. The passing receipt fills nothing |
| Any grant reference for an action | Stop | No capture. Without `grantId` the folder exits 2 |
| A separate grant for the tester. One grant covers both actions for one actor | Record the one grant and the one actor | Open, with `INDEPENDENCE_MISMATCH` |
| The completion of the test | Leave the attempt. Write no action line for it | Open, with `NO_COMPLETED_VERIFICATION` |
| Any other source field | Stop and name the field | No capture |

## Walk the sample

```sh
node scripts/pilot-producer.mjs prepare --output output/producers
node scripts/validate-capture.mjs --edit-test-folder output/producers/facilitator/harbor/reference-capture
node --test tests/evaluator/input-contract.test.mjs
```

The second command exits 0 for Harbor's capture, which the facilitator's conversion builds from the raw records alone. The third removes each needed field in turn and confirms the capture no longer verifies, then runs the sibling-grant, missing-grant and missing-reference cases above.

## Limits

- **One workflow.** One root grant, one editor, one tester, one test command.
- **One sample.** Harbor is fictional and its records are complete. A real source may record these facts in several systems, or not at all.
- **No field for the proposed revision.** The capture records the commit that was tested. Whether that is the commit under review is the reviewer's comparison.
- **Unsigned.** The contract says where each value must come from. Nothing in a capture proves that it did.
- **The simulated producer brief is unchanged.** It records what the first producers were told.
