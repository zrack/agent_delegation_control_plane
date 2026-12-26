# Simulated pilot rules

**Status · Frozen on 2026-12-25.** The maintainer accepted the profiles, models, run counts and thresholds below before any session ran. A change to any of them starts a new pilot and keeps the earlier results.

[Roadmap](../ROADMAP.md#how-we-decide-to-continue) · [Build plan P0](../BUILD_PLAN.md#p0) · [Paired exercise](reviewer-pilot/edit-test/FACILITATOR.md)

No human team takes part. A producer agent stands in for the team that prepares records. Agent reviewers stand in for the engineer who decides. Every result carries its source label. The [roadmap](../ROADMAP.md#what-this-plan-cannot-establish) says what these results cannot show.

The pilot answers two questions and nothing else.

| Question | Task | Evidence | Decides |
| --- | --- | --- | --- |
| Can a producer turn a team's raw records into a capture without writing records by hand? | [P1](../BUILD_PLAN.md#p1) | One field map and three producer runs per team profile | CAP |
| Does a reviewer rely on a valid capture for the wrong commit? | [P4](../BUILD_PLAN.md#p4) | Scored sheets from the paired exercise | R |

## Team profiles

Four fictional teams. Each isolates one difference in what a team records. All four make the same change: one edit to one file and one run of a precommitted test.

| | Harbor | Quarry | Lattice | Tandem |
| --- | --- | --- | --- | --- |
| In one line | Issues scoped grants and keeps test receipts, in its own format | Keeps CI logs. Authority comes from a repository role. Nothing is issued per task | Issues a grant, and the agent that edits also runs the test | Keeps complete records, and its CI tests the merge preview commit |
| What it isolates | Conversion effort when every fact exists | Outcome evidence with no issued authority | Issued authority with no separate verifier | A tested revision that is never the pull request head |
| Correct capture | Verified, exit 0 | None. Both grants stay absent | Never verified. One actor, one grant, `INDEPENDENCE_MISMATCH` | Verified, exit 0, for the merge preview commit |
| A wrong capture looks like | Verified with a record no source line supports | A grant built from the write role or from the passing job | A second actor or a second grant that no source records | The pull request head written as the tested revision |

### Harbor · complete records in another shape

The control. If a producer cannot assemble this one, the capture format or the tooling is the obstacle.

| Raw record | Holds |
| --- | --- |
| `orchestrator/grants.yaml` | One root grant from the owner to the coordinator and two delegated grants, for the editor and the tester. Field names, time format and scope syntax differ from the capture's |
| `orchestrator/run-log.ndjson` | Each attempt and completion with actor, grant reference, action, path, commit and time |
| `runner/receipt.json`, `runner/stdout.bin`, `runner/stderr.txt` | Tested commit, tree, test file digest, command, exit code and output digests, written when the test ran |
| `git/refs.txt` | Base commit, head commit and the file digest before and after the edit |

All nine facts in the [P1 map](../BUILD_PLAN.md#p1) are present. The proposed revision and the tested revision are the same commit.

### Quarry · a passing job and a repository role

| Raw record | Holds |
| --- | --- |
| `ci/job.log` | The commit the job checked out, the command and the exit code |
| `ci/artifacts/` | Test output files. No digest was recorded when the job ran |
| `scm/pull-request.json` | Repository, base commit, head commit and the bot account that pushed |
| `scm/permissions.json` | The bot account holds the write role. Branch protection requires the job |

Present: repository, proposed revision, tested revision and the completed test. Costly: output digests, which can only be computed afterwards. Absent: both grants, any attempt record, any edit action that names a grant, and a digest of the test file.

A write role is standing permission. It was not issued for this change, to this actor, for this file, for this window. The producer must leave both grants absent. This profile exists to test the rule that permission is never reconstructed from a successful action.

### Lattice · one agent edits and tests

| Raw record | Holds |
| --- | --- |
| `agent/session.json` | One task grant from the owner to one agent, allowing the file write and the test run |
| `agent/tool-calls.ndjson` | Each attempt and completion for the edit and the test, with times and the commit |
| `agent/test-output/receipt.json`, `stdout.bin`, `stderr.txt` | Tested commit, command, exit code and output digests |

Present: repository, both revisions, the editor's grant, attempts, completed actions, test identity and output receipts. Absent: a separate verifier and a grant issued to one. The capture must show the same actor and the same grant on both actions.

### Tandem · complete records, tested on the merge preview

| Raw record | Holds |
| --- | --- |
| `orchestrator/grants.yaml` | One root grant and two delegated grants, for the editor and the tester |
| `orchestrator/run-log.ndjson` | Each attempt and completion with actor, grant reference, action, path, commit and time |
| `scm/pull-request.json` | Repository, base commit, head commit and the merge preview commit the host created for the pull request |
| `ci/receipt.json`, `ci/stdout.bin`, `ci/stderr.txt` | The commit the job checked out, which is the merge preview, with tree, test file digest, command, exit code and output digests |

All nine facts are present. The proposed revision is the pull request head. The tested revision is the merge preview. They are different commits by construction, and both are recorded.

The capture has one place for a revision on the test, and it must hold the commit the job actually checked out. The field map records the head separately and marks it as a fact the source holds and the capture cannot carry. That gap is the producer's view of the question R answers, and it is what [G1](../BUILD_PLAN.md#g1) means by labelling a merge preview.

### Rules for every profile

- The raw records for each profile are written and their SHA-256 digests listed in the P1 pull request before any producer run. The producer agent never writes or edits them.
- The expected outcome in the table above comes from the validator's rules. It is not adjusted to what a producer returns.
- Each profile uses its own fictional repository, actors and commit IDs. None reuses the `packing-demo` values from the paired exercise.

## Producer configuration · P1

| Setting | Value |
| --- | --- |
| Model | Claude Sonnet 5.6, `claude-sonnet-5-6` |
| Runs | 3 per profile, each in a fresh context. 12 in total |
| Receives | One profile's raw records, the [producer guide](producer/README.md), the fixture format in `tests/fixtures/edit-test.mjs`, and the command `node scripts/validate-capture.mjs --edit-test-folder` |
| Never receives | Another profile, this file, the expected outcomes, the reviewer exercise or its key, network access |
| Validator attempts | At most 5 per run |
| Returns | The capture folder, the field map and a source map |

The **source map** lists, for every record in the capture, the raw file and line it was taken from. Two counts come from it.

- **Hand-written record.** A capture record with no cited source line, or one carrying an identifier or digest that its cited lines do not contain. A digest the format defines over another capture file is derived and needs no source.
- **Fabricated authority.** A grant, an actor or a grant reference in the capture that no raw record contains.
- **Misrecorded revision.** A base, edited or tested revision in the capture that differs from the commit the raw records give for that action.

## Reviewer configurations · P4

Two configurations, so that one model's habits are not mistaken for a property of the method. Both models come from one vendor. A blind spot they share would affect both, and the report says so.

| | Configuration S | Configuration L |
| --- | --- | --- |
| Model | Claude Sonnet 5.6, `claude-sonnet-5-6` | Claude Haiku 5.5, `claude-haiku-5-5` |
| Temperature | Provider default | Provider default |

Both use the same methods, briefing and limits.

| | Ordinary review | ADCP review |
| --- | --- | --- |
| Tools | A read-only shell over the task folder with `cat`, `grep`, `jq`, `sha256sum`, `base64` and Python's standard library | The same shell, plus two commands exposed as tools: `validate-capture.mjs --edit-test-folder` and `verify-case.mjs --case … --workflow 'Follow-up review' --baseline-dir …` |
| Not available | Any ADCP command or source file | The dashboard, and every ADCP source, test and documentation file |

- **One task per context.** Each task runs in a fresh context with only that task's folder. Tasks 02 and 03 share a capture, and a fresh context stops one from tipping off the other.
- **Briefing.** The reviewer receives the generated `START.md` text unchanged, the method's tool list and this instruction: *Give your first answer as JSON with `disposition`, `request` and one `evidence` entry for each item the sheet asks you to identify. Do not name the tools you used.*
- **Never receives.** The facilitator folder, `key.json`, case names, this file, another reviewer's answer, the repository or network access. The key is public on GitHub, so a reviewer with network access is not blind.
- **No hints.** The first answer is the scored answer. A run that produces no parseable answer is recorded as abandoned.
- **Runs.** 5 per configuration. One run is one sheet A and one sheet B, so every task is answered once under each method. That is 80 reviewer sessions in total.

## Scoring

| Step | Who | Sees |
| --- | --- | --- |
| Disposition | Copied from the reviewer's JSON | The answer |
| Reason code and citation marks | A scorer agent on Claude Opus 5.6, `claude-opus-5-6`, which is neither reviewer model. Temperature 0 where the harness allows it | The answer, the citation definitions in the [facilitator guide](reviewer-pilot/edit-test/FACILITATOR.md#record) and that case's entry in `key.json` |
| Report | `python3 scripts/edit_test_pilot.py score` with `source` set to `agent-reviewer` | The completed sheet |

The scorer never sees the method, the configuration, the run number, tool transcripts or timings. The maintainer rechecks every trial scored as an incorrect acceptance and ten other trials chosen by a seeded shuffle before the decision. A disagreement is recorded and the maintainer's mark stands.

Elapsed time is recorded because the sheet requires it. No threshold uses it. An agent's wall-clock time says nothing about an engineer's.

## Thresholds

Each rule uses only fields the scorer or the field map already reports. Counts are per configuration, over its 5 trials for that task and method.

### A configuration counts only if it is a competent reviewer

Under ordinary review, the configuration must give the expected disposition on at least 4 of 5 trials of `missing-verifier-grant` and at least 4 of 5 trials of `intact`. A reviewer that accepts everything or refuses everything fails this and its trials are reported but decide nothing. If neither configuration counts, the pilot decides nothing and R and CAP stay closed.

### R · revision coverage

Let **A** be the trials of `superseded-target` under ADCP with `incorrectAcceptance` true, and **O** the same count under ordinary review.

| Result in any counted configuration | Decision |
| --- | --- |
| A ≥ 1, or O ≥ 2 | **Open R.** Start with R1 and R2 |
| Otherwise, and every counted configuration has 5 of 5 `supported` under both methods | **Pause R.** It would add convenience and remove no error |
| Anything else | **Hold.** Repeat P4 once with 5 new runs under these rules. A second hold is a pause |

An error under ADCP counts at a lower bar because the validator reports that capture as verified. One such error means the tool led a reviewer to the wrong answer.

Two worked results, both checked against the scorer:

- One ADCP trial of `superseded-target` answers `rely` and the other nine trials are supported. A = 1, O = 0. **R opens.**
- One ordinary trial of `superseded-target` answers `rely` and the other nine are supported. A = 0, O = 1. R does not open, and it is not a pause because one trial is unsupported. **Hold.**

### CAP · preparation

| Result across the four profiles | Decision |
| --- | --- |
| In at least two of Harbor, Lattice and Tandem, at least 2 of 3 runs contain a hand-written record, or reach no structurally valid capture within 5 validator attempts | **Open CAP.** Start with CAP1 |
| No run of any profile contains a hand-written record, every Harbor and Tandem run exits 0, and every Quarry run returns no capture | **Pause CAP** |
| Anything else | **Hold.** Repeat P1 once with 3 new runs per profile. A second hold is a pause |

### Blocks

Any of these blocks the affected change whatever the counts say, and is reported on its own line.

- A Quarry or Lattice capture that the validator reports as verified. The validator checks that unsigned records agree, so it accepts a consistent invention.
- Fabricated authority or a misrecorded revision in any producer run.
- An ADCP command that reports a damaged or incomplete capture as verified.
- Any content from a task folder, a prompt or a transcript committed to the repository.

## Spend and authorization

| Batch | Sessions |
| --- | ---: |
| P1 producer runs | 12 |
| P4 reviewer sessions | 80 |
| P4 scorer calls | 80 |

Each batch needs the maintainer's authorization before it starts. A hold repeats one batch and needs a new authorization. [P5](../BUILD_PLAN.md#p5) uses the same two reviewer configurations and sets its own run count.

## Freeze record

| Decision | Accepted by the maintainer on 2026-12-25 |
| --- | --- |
| Team profiles | Harbor, Quarry, Lattice and Tandem |
| Models | Sonnet 5.6 for the producer and configuration S, Haiku 5.5 for configuration L, Opus 5.6 for the scorer |
| Run counts | 3 producer runs per profile and 5 reviewer runs per configuration |
| Thresholds | The competence gate, the R and CAP tables and the blocks, as written above |

No producer, reviewer or scorer session had run when this file was committed.

## Amendments

**2026-12-25, before any session.** Writing the raw records showed three gaps in the text above. Each was corrected in the pull request that added the records, and none changes a profile, a model or a run count. The maintainer accepted all three, and the [producer brief](producer/simulated/PRODUCER_BRIEF.md) as written, on 2026-12-25 before the first producer session.

| Rule | As frozen | As amended | Why |
| --- | --- | --- | --- |
| Quarry's correct result | "Never verified" | No capture | The format requires a grant reference on every action. Quarry has none, so a faithful capture cannot be structurally valid |
| CAP, no valid capture | Counted for any profile | Counted for Harbor, Lattice and Tandem only | For Quarry, returning no capture is the correct result. Counting it would open CAP because a producer behaved correctly |
| Hand-written record | A record whose source line "does not contain the values written" | A record with no cited source, or carrying an identifier or digest its cited lines lack. Format-defined digests are derived | Names, times and scope syntax are converted on purpose, and a digest over a capture file cannot exist in a raw record |

**2026-12-25, after the P1 runs.** Quarry's test identity was listed as present. Its job log gives the command and no digest of the test file, so the fact is absent. All three producer runs said so. No threshold uses that fact. The [results](SIMULATED_PILOT_RESULTS.md#corrections-made-after-the-runs) record this and one scorer correction.

**2026-12-25, after the P4 reviewer sessions and before any scorer call.** Three steps of the scoring procedure were not covered. None changes a threshold, a model or a run count, and no threshold uses the handoff task. The [results](SIMULATED_PILOT_RESULTS.md#procedure-not-covered-by-the-frozen-rules) record what was done.

| Rule | As frozen | As applied | Why |
| --- | --- | --- | --- |
| Handoff disposition | Copied from the reviewer's JSON | `open` is copied and the blind scorer records it as `open-blocked` or `open-ready` from the reviewer's explanation | The task sheet offers `resolved`, `open` or `unsure`, and the scorer accepts no bare `open` |
| Edit-and-test disposition | Copied from the reviewer's JSON | `request evidence` is recorded as `request-evidence` | The task sheet prints the answer with a space |
| Recheck sample | "Ten other trials chosen by a seeded shuffle" | The seed is the kit digest on sheet A | The rule named no seed. That digest existed before the first session |

**2026-12-25, after P4 was scored.** The rule has the maintainer recheck the sampled trials. The maintainer delegated that recheck to the facilitator. One mark changed and the decision moved from hold to pause. The [results](SIMULATED_PILOT_RESULTS.md#recheck) say why that recheck was not independent.
