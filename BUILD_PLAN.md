# Build plan after alpha.18

[Product decision](ROADMAP.md) · [Task prompts](docs/task-prompts/INDEX.md) · [Setup and checks](CONTRIBUTING.md) · [Coding assistant handoff](AGENTS.md) · [Pilot worksheet](#pilot-worksheet)

Use one ID per change. **Ready** means the task can start with fictional inputs. **Partner** needs a maintainer and explicit permission. **Conditional** requires the listed work and evidence. A task description never grants permission. Check current assignments in [issues](https://github.com/zrack/agent_delegation_control_plane/issues) and [PRs](https://github.com/zrack/agent_delegation_control_plane/pulls). Link the merged PR or a public-safe outcome when changing a task's state. Keep IDs stable.

| Start here | Who can take it | First handoff |
| --- | --- | --- |
| [P2](#p2) · Ready | UI developer | One failed receipt comparison and a browser test |
| [P3](#p3) · Ready | Test developer or independent reviewer | Two equivalent exercises, separate key and scoring check |
| [P1](#p1) · Partner | Maintainer and workflow owner | A source assessment with gaps marked |
| [P4](#p4) · Partner | Observer with P1 and P3 | A measured decision on R, CAP or stopping |

P2 owns the dashboard change. P3 owns new exercise materials. They can start independently. R2 and R3 can split after R1 fixes the comparison contract. Coordinate edits to shared fixtures, the checker, the server allowlist and documentation in the linked issue. The [older C1–C4](docs/ROADMAP_HISTORY.md#c-grant-lookup) refer to grant lookup. New capture tasks use **CAP**.

For each task, record an expected outcome and a plausible failure before coding. Use the listed files as starting points. Follow the [checks for your change](CONTRIBUTING.md#checks-for-your-change) and report results, skipped checks and remaining uncertainty. The 21 estimates total 144 hours.

## P · Can one team use its own records? · 20 h

### P1

**Map one workflow · 4 h · Partner** · [Prompt](docs/task-prompts/P1.md) · [Issue #84](https://github.com/zrack/agent_delegation_control_plane/issues/84)

Needs a willing producer, reviewer and permission to work with a minimized sample. Start from the [source assessment](docs/WORKFLOW_INTAKE_DECISION.md). A contributor can prepare a blank map using fictional records while the partner decision is pending.

- **Deliver** a field map for repository, proposed revision, tested revision, editor and verifier grants, attempts, completed actions, test identity and output receipts. Record who independently supplies each fact and where it is retained.
- **Accept** when the reviewer describes a recent decision and the owner marks each field present, absent or expensive to recover. Flag an action without its issued grant. Keep actual records and identifying details outside the public repo.

### P2

**Compare the failed receipt beside the verdict · 6 h · Ready** · [Prompt](docs/task-prompts/P2.md) · [Issue #85](https://github.com/zrack/agent_delegation_control_plane/issues/85)

Use the [two-case exercise](docs/ALPHA_REVIEW.md#review-a-resolved-case-and-a-blocked-case-after-reload). Start in [closure-explanation.mjs](src/closure-explanation.mjs). This is a Codex presentation change. Leave storage, eligibility and the edit-and-test inspector alone.

- **Deliver** one accessible disclosure for a mismatch. Name the stage and actual filename, for example **Compare original after.md digests**. Show full expected and received values together. For missing bytes or an unavailable digest, explain what to supply. Keep the follow-up separate.
- **Accept** after reload with a damaged original, damaged follow-up, another filename, a conflicting pin and a resolved control. Check the manifest and independently hash the fixture bytes. Swapping stages or values must fail the test. A pin conflict alone must never show a digest mismatch. Verify keyboard focus, narrow screens, decisions, notes and pins.
- **Edge cases** for missing bytes or an unavailable digest belong in an isolated test of a previously saved snapshot. Preserve rejection of malformed portable packages at intake.
- **Check** [handoff](tests/browser/handoff.test.mjs), [receipt evidence](tests/browser/output-receipt.test.mjs) and [inspection](tests/evaluator/codex-inspection.test.mjs). Keep the released interface available as the comparison for P4. A successful test alone says nothing about human speed.

### P3

**Prepare equivalent review tasks · 4 h · Ready** · [Prompt](docs/task-prompts/P3.md) · [Issue #86](https://github.com/zrack/agent_delegation_control_plane/issues/86)

Use the [edit-and-test fixtures](tests/fixtures/edit-test.mjs), [handoff key](docs/codex-handoff/facilitator/outcomes.json) and [facilitator method](docs/reviewer-pilot/FACILITATOR.md). Keep the existing seven-case scoring protocol intact.

- **Deliver** paired, neutrally named exercises under `docs/reviewer-pilot/` for ordinary review and ADCP. Supply the same underlying evidence. Include intact evidence, a passing test without verifier authority and a consistent receipt for a superseded commit. Give the reviewer an independent fictional PR target to compare manually. Use the damaged Codex original with passing follow-up as a separate control.
- **Accept** when a reviewer can start from a clean checkout without the key. Freeze a separate facilitator key with the disposition, required evidence and a wrong answer to reject for each case. Test that a passing receipt cannot excuse missing authority or a different revision. Keep filenames, task text and assignments free of answers. Report an agent rehearsal separately from human trials.

### P4

**Observe the first decision and the return visit · 6 h · Partner** · [Prompt](docs/task-prompts/P4.md) · [Issue #87](https://github.com/zrack/agent_delegation_control_plane/issues/87)

Needs P1, P3 and an approved session. A manual conversion is acceptable if timed. Test P2 separately against the released interface when available.

- **Deliver** a private [worksheet](#pilot-worksheet) for each equivalent change. Alternate method order with a second reviewer when possible. Record the first answer before helping. Observe the next eligible change without prompting the pair to use ADCP.
- **Accept** a documented decision to continue, wait or stop under the [roadmap criteria](ROADMAP.md#how-we-decide-to-continue). Identify what changed the answer and what cost time. If no usable source or repeat opportunity exists, record that limit. A pending result cannot unlock conditional work.

## R · Does the evidence cover this revision? · 32 h

### R1

**Define the target comparison · 6 h · Conditional** · [Prompt](docs/task-prompts/R1.md) · [Issue #88](https://github.com/zrack/agent_delegation_control_plane/issues/88)

Needs P3 and P4 evidence that revision coverage matters. Start with [the importer](src/edit-test-import.mjs) and [current tests](tests/evaluator/edit-test-import.test.mjs).

- **Deliver** a pure comparison of a completed test's recorded revision with an independently supplied PR head. Use the recorded repository alias, a receiver-controlled alias mapping, the selected repository and a full nonzero 40-character lowercase hexadecimal SHA. Keep the existing CLI format stable.
- **Accept** one internally valid capture that matches A, mismatches B or another mapped repository, and stays unassessed for missing mapping, absent target, known stale context, unsupported target kind or attempt alone. Reject malformed input. Distinguish a merge preview from a head with explicit context. An offline match compares recorded identifiers. It cannot establish live freshness or authentic Git objects.

### R2

**Expose the comparison offline · 6 h · Conditional** · [Prompt](docs/task-prompts/R2.md) · [Issue #89](https://github.com/zrack/agent_delegation_control_plane/issues/89)

Needs R1. Extend [validate-capture.mjs](scripts/validate-capture.mjs) and [CLI tests](tests/evaluator/validate-capture.test.mjs).

- **Deliver** opt-in target mode with versioned JSON and plain text. Separate authority, test execution, receipt integrity and target. Preserve existing output and exit codes when omitted.
- **Accept** exit 0 only for verified evidence and a matching requested target, 1 for outstanding findings including unassessed targets, 2 for invalid input. Exercise the five demo cases, failed test, wrong repository and wrong revision. Bound local inputs and never execute a captured command.

### R3

**Show both revisions in the browser · 6 h · Conditional** · [Prompt](docs/task-prompts/R3.md) · [Issue #90](https://github.com/zrack/agent_delegation_control_plane/issues/90)

Needs R1. Work in [edit-test-view.mjs](src/edit-test-view.mjs) and [the browser exercise](tests/browser/edit-test-folder.test.mjs). Can run alongside R2.

- **Deliver** requested and tested revisions, target source, finding and next action using R1. Allow inspection without selecting a target.
- **Accept** a switch from A to B that immediately removes the old match even if a previous read finishes late. Keep a missing grant visible alongside a matching target. Reload must clear this in-memory inspection and the selected target.

### R4

**Preview a safe PR summary · 6 h · Conditional** · [Prompt](docs/task-prompts/R4.md) · [Issue #91](https://github.com/zrack/agent_delegation_control_plane/issues/91)

Needs R2 and R3. Reuse the [case summary](src/case-summary.mjs) privacy pattern for edit-and-test evidence. Follow [sharing guidance](docs/PRIVACY.md#sharing-a-pr-summary).

- **Deliver** one bounded formatter for the CLI and browser showing the target, outcome, failed checks and next requested evidence. Copy only by explicit action.
- **Accept** after rechecking the selected target and bytes before copying. If evidence is unavailable, request reselection. A change invalidates the preview. Test hostile text and prohibit raw output, prompts, paths, notes, unbounded identifiers and grant contents.

### R5

**Replay on a second change · 8 h · Conditional** · [Prompt](docs/task-prompts/R5.md) · [Issue #92](https://github.com/zrack/agent_delegation_control_plane/issues/92)

Needs R2–R4. Extend the [walkthrough](docs/ALPHA_REVIEW.md) and [edit-and-test checks](tests/evaluator/edit-test-import.test.mjs).

- **Deliver** a fresh-checkout fictional exercise for a changed head and a CLI/browser comparison. Observe an approved second review when available.
- **Accept** matching reasons on both surfaces for a stale capture, evidence for the new target and a missing grant. Record whether a reviewer identified each unaided. Keep automation and participant outcomes separate. A disagreement blocks promotion.

## CAP · Can the producer avoid hand-authoring records? · 32 h

### CAP1

**Specify one producer · 6 h · Conditional** · [Prompt](docs/task-prompts/CAP1.md) · [Issue #93](https://github.com/zrack/agent_delegation_control_plane/issues/93)

Needs P1 and P4 evidence that preparation is costly and the source has the facts. Can precede R. Start with [workflow intake](docs/WORKFLOW_INTAKE_DECISION.md) and [grant checks](src/edit-test-grants.mjs).

- **Deliver** one input contract and a fictional sample mapping issuer, subject, parent, scope, time, action, completion, revision, approved test and receipt to a source.
- **Accept** when it distinguishes a test depending on an edit from authority delegated by the editor. The actors can hold sibling grants. Show missing records and stop if the source cannot supply the required facts.

### CAP2

**Collect an approved run · 10 h · Conditional** · [Prompt](docs/task-prompts/CAP2.md) · [Issue #94](https://github.com/zrack/agent_delegation_control_plane/issues/94)

Needs CAP1 and authorization from the source owner. Use the [producer guide](docs/producer/README.md) and [fixture format](tests/fixtures/edit-test.mjs).

- **Deliver** an opt-in export from one runner or an offline adapter for existing records. Preserve issued grants and recorded times. Bind the completed test to its action, revision and output digests.
- **Accept** a new run with no hand-authored JSON. A rejected test stays an attempt and omitted authority remains unknown. Keep producer access and real exports outside the public test suite.

### CAP3

**Package and validate locally · 8 h · Conditional** · [Prompt](docs/task-prompts/CAP3.md) · [Issue #95](https://github.com/zrack/agent_delegation_control_plane/issues/95)

Needs CAP2. Reuse [bounded file intake](scripts/bounded-file.mjs), [the importer](src/edit-test-import.mjs) and [producer validator](scripts/validate-capture.mjs).

- **Deliver** one command to stage a bounded folder, preview what it contains and validate before writing the final result.
- **Accept** a consistent retry. Keep structurally valid findings (exit 1) reviewable. Reject invalid input (exit 2), unexpected links, oversized files and interrupted writes without a partial success. Exclude secrets and unrelated logs.

### CAP4

**Measure preparation on another change · 8 h · Conditional** · [Prompt](docs/task-prompts/CAP4.md) · [Issue #96](https://github.com/zrack/agent_delegation_control_plane/issues/96)

Needs CAP3. Extend the [producer walkthrough](docs/producer/README.md) with one clean-checkout recipe.

- **Deliver** a reproducible intact case and the four negative [demo scenarios](docs/WORKFLOW_INTAKE_DECISION.md#inspect-an-edit-and-test-capture). Time preparation and help on two eligible changes.
- **Accept** when a second reviewer reproduces the reasons. Keep the adapter if it reduces work or finds a consequential omission. Require a second compatible source before generalizing it.

## G · Can a PR carry the result safely? · 20 h

### G1

**Select the PR head independently · 6 h · Conditional** · [Prompt](docs/task-prompts/G1.md) · [Issue #97](https://github.com/zrack/agent_delegation_control_plane/issues/97)

Needs R5, a reproducible capture and repeated manual transfer into PRs. Start with the [PR event contract](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request) and R2.

- **Deliver** a wrapper that reads the head repository and SHA from a trusted event separately from the folder, then applies the receiver's mapping. Label event time, fork, merge preview and rerun context. A claim about the current head requires a fresh independent read.
- **Accept** recorded event B with receipt A as a mismatch. Missing or unsupported context stays unassessed. Test on fictional events before enabling any workflow.

### G2

**Publish an advisory job summary · 8 h · Conditional** · [Prompt](docs/task-prompts/G2.md) · [Issue #98](https://github.com/zrack/agent_delegation_control_plane/issues/98)

Needs G1, R4 and explicit permission in one pilot repository. Review [existing CI](.github/workflows/project-integrity.yml) and the [threat model](docs/architecture/THREAT_MODEL.md).

- **Deliver** an escaped summary from trusted checker code and bounded inputs with read-only permissions. Keep it advisory. No comment token, automatic merge or captured code execution.
- **Accept** that untrusted changes cannot supply checker code. A missing report, skipped check or parse failure never appears verified. Inspect output and logs for leaks before enabling the pilot.

### G3

**Measure use of the advisory · 6 h · Conditional** · [Prompt](docs/task-prompts/G3.md) · [Issue #99](https://github.com/zrack/agent_delegation_control_plane/issues/99)

Needs G2. Use the [worksheet](#pilot-worksheet) to compare ordinary review with the advisory.

- **Deliver** changed-head, missing-grant, altered-output and clean replays plus an observation of repeat use when available.
- **Accept** matching CLI and CI results and an explicit keep or retire decision. Count unnecessary follow-ups. Retain R4 alone if copyable text suffices. Requiring the check for merges is a separate policy decision.

## H · Can another reviewer recheck the correction? · 40 h provisional

### H1

**Resume a review · 8 h · Conditional** · [Prompt](docs/task-prompts/H1.md) · [Issue #100](https://github.com/zrack/agent_delegation_control_plane/issues/100)

Needs R5 and repeated demand for resuming or transferring edit-and-test work. Review [storage](src/storage.mjs), [backup transactions](src/backup-storage.mjs) and [recovery](docs/INBOX_BACKUP.md).

- **Deliver** an opt-in prototype with bounded, separate storage. Distinguish stable case identity, expected digests, observed bytes, target and decision. Store references by default. Let the receiver explicitly pin an intact, in-scope reference for this format. Bind repository, base revision, original source, edit and test paths, frozen test and approved scope.
- **Accept** a reload that labels last-known status and requires matching bytes to reverify. Test reused IDs, failed saves, quota and stale tabs. Preserve existing chain pins and the three-store backup contract. Re-estimate H2–H5 before continuing.

### H2

**Transfer a bounded review · 8 h · Conditional** · [Prompt](docs/task-prompts/H2.md) · [Issue #101](https://github.com/zrack/agent_delegation_control_plane/issues/101)

Needs H1 and a reviewed storage budget. Follow the [backup preview](src/backup-view.mjs) and [privacy](docs/PRIVACY.md) patterns.

- **Deliver** a versioned package with independent options for evidence and notes. Preview contents, conflicts and size before a single confirmed import.
- **Accept** a minimal import followed by reselection of matching local evidence. A receipt-free package cannot establish verified status. Failed imports and conflicts preserve local pins, decisions and history.

### H3

**Recheck transferred evidence offline · 8 h · Conditional** · [Prompt](docs/task-prompts/H3.md) · [Issue #102](https://github.com/zrack/agent_delegation_control_plane/issues/102)

Needs H2 and R2. Extend the [receiver command](scripts/verify-case.mjs) and [verifier tests](tests/evaluator/verify-case.test.mjs) with a separate adapter.

- **Deliver** the same assessment in the browser and CLI with an independently supplied receiver reference and target for each run.
- **Accept** agreement on changed bytes, absent evidence, a different pin and a wrong revision. Reject unsupported versions. Sender claims cannot create receiver actions or establish a local pin. Preserve Codex and invoice behavior.

### H4

**Separate repair from correction · 8 h · Conditional** · [Prompt](docs/task-prompts/H4.md) · [Issue #103](https://github.com/zrack/agent_delegation_control_plane/issues/103)

Needs H3. Compare with the [existing case logic](src/review.mjs) and [handoff tests](tests/browser/handoff.test.mjs).

- **Deliver** preview and confirmation for restoring matching original bytes. Attach a later correction as a separate run with the same reviewed work, approved test identity and an explicit expected target.
- **Accept** that a passing later run cannot repair damaged original evidence. A reused run, changed test, scope drift or unrelated correction cannot clear the finding. Legitimate scope changes start a new review.

### H5

**Require explicit closure · 8 h · Conditional** · [Prompt](docs/task-prompts/H5.md) · [Issue #104](https://github.com/zrack/agent_delegation_control_plane/issues/104)

Needs H4. Use the [browser suite](tests/browser/README.md) and [receiver command](scripts/verify-case.mjs) to verify the result.

- **Deliver** a ready state and an explicit decision bound to the original, correction, baseline and targets. Retain a local record of that decision.
- **Accept** verified closure only after explicit action and successful recheck. Reopen after reload and transfer to a fresh profile. Confirm that changed evidence, a changed target or a conflicting pin blocks verification. Compare with the CLI and rerun existing Codex and invoice controls.

## Pilot worksheet

Keep a private copy per eligible change. Use a neutral case ID. Never paste participant records into a public issue, PR or assistant prompt. Only share approved, nonidentifying conclusions.

| Measure | Ordinary review | ADCP |
| --- | --- | --- |
| Case ID, method order and expected decision | | |
| Producer preparation, reviewer setup, investigation and rework in minutes | | |
| First answer, evidence cited and time to a supported answer | | |
| Incorrect acceptance, false alarm, help, abandonment or missing facts | | |
| What changed the decision or effort | | |
| Next eligible change, method chosen without prompting and reason | | |

Count total hands-on time across both roles. Record waiting separately. Stop the decision timer when the reviewer gives the correct disposition and cites the relevant action, permission or gap, and receipt or target. Keep abandoned attempts visible. Report individual small-sample results and the number of eligible opportunities. No second opportunity means reuse is unknown.
