# Build plan after alpha.18

[Product decision](ROADMAP.md) · [Task prompts](docs/task-prompts/INDEX.md) · [Setup and checks](CONTRIBUTING.md) · [Coding assistant handoff](AGENTS.md) · [Pilot worksheet](#pilot-worksheet)

Use one ID per change. **Ready** means the task can start with fictional inputs. **Simulated** runs a producer agent or agent reviewers on fictional records. Live model calls and spend need the maintainer's authorization for each batch. **Conditional** requires the listed work and evidence. **Delivered** links the merged pull request. A task description never grants permission. Check current assignments in [issues](https://github.com/zrack/agent_delegation_control_plane/issues) and [PRs](https://github.com/zrack/agent_delegation_control_plane/pulls). Link the merged PR or a public-safe outcome when changing a task's state. Keep IDs stable.

No human team takes part in this plan. Every pilot result comes from a simulated team or an agent reviewer and carries that label. The [roadmap](ROADMAP.md#what-this-plan-cannot-establish) says what such results cannot show.

**Nothing is ready to start.** The P and CAP blocks are delivered. [R1–R5](#r1) are paused by the P4 result, and G and H follow R. Two things would open new work: a pilot in which a reviewer relies on evidence for the wrong commit, or a second source whose records the [adapter](docs/producer/EXPORT.md) could read.

The [pilot rules](docs/SIMULATED_PILOT.md) from P0 are frozen. Nothing in P1, P4 or P5 may change them. R2 and R3 can split after R1 fixes the comparison contract. Coordinate edits to shared fixtures, the checker, the server allowlist and documentation in the linked issue. The [older C1–C4](docs/ROADMAP_HISTORY.md#c-grant-lookup) refer to grant lookup. New capture tasks use **CAP**.

For each task, record an expected outcome and a plausible failure before coding. Use the listed files as starting points. Follow the [checks for your change](CONTRIBUTING.md#checks-for-your-change) and report results, skipped checks and remaining uncertainty. The 23 entries total 150 hours. 118 are estimated and 32 are placeholders for H2–H5.

## P · Can a simulated team use its records? · 26 h

### P0

**Fix the simulation rules · 3 h · Delivered** · [Prompt](docs/task-prompts/P0.md) · [Issue #108](https://github.com/zrack/agent_delegation_control_plane/issues/108) · [PR #112](https://github.com/zrack/agent_delegation_control_plane/pull/112)

No prerequisites and no model call. The result is [docs/SIMULATED_PILOT.md](docs/SIMULATED_PILOT.md), frozen on 2026-12-25 with four team profiles.

- **Deliver** two or three fictional team profiles that differ in what they record. Include one that issues scoped grants and keeps test receipts, one that keeps CI logs and no issued grants, and one where the editor runs its own test. Fix each reviewer configuration: the model, the tools allowed in each method, what the reviewer is told and what it never receives. Fix the run count per configuration, method and task, the scorer's blinding and who marks citations.
- **Accept** a committed document that states the result opening R, the result opening CAP and the result pausing each. Every threshold must be computable from the exercise scorer or the P1 maps. Count an incorrect acceptance under ADCP separately from one under ordinary review. A later change to a threshold starts a new pilot and keeps the earlier results.

### P1

**Map the simulated producers · 4 h · Delivered** · [Prompt](docs/task-prompts/P1.md) · [Issue #84](https://github.com/zrack/agent_delegation_control_plane/issues/84) · [PR #113](https://github.com/zrack/agent_delegation_control_plane/pull/113)

Needed P0. The [results](docs/SIMULATED_PILOT_RESULTS.md) hold the twelve producer runs and the decision. The [producer guide](docs/producer/simulated/FACILITATOR.md) holds the four field maps.

- **Deliver** one field map per team profile for repository, proposed revision, tested revision, editor and verifier grants, attempts, completed actions, test identity and output receipts. Give a producer agent only that profile's raw records and have it assemble a capture the [validator](scripts/validate-capture.mjs) accepts. Record who supplies each fact and every record the agent had to write by hand.
- **Accept** when each field is marked present, absent or costly to recover for each profile. Flag an action without its issued grant even when its test passed. Never reconstruct a grant from a successful action. Label the result as simulated.

### P2

**Compare the failed receipt beside the verdict · 6 h · Delivered** · [Prompt](docs/task-prompts/P2.md) · [Issue #85](https://github.com/zrack/agent_delegation_control_plane/issues/85) · [PR #106](https://github.com/zrack/agent_delegation_control_plane/pull/106)

Use the [two-case exercise](docs/ALPHA_REVIEW.md#review-a-resolved-case-and-a-blocked-case-after-reload). Start in [closure-explanation.mjs](src/closure-explanation.mjs). This is a Codex presentation change. Leave storage, eligibility and the edit-and-test inspector alone.

- **Deliver** one accessible disclosure for a mismatch. Name the stage and actual filename, for example **Compare original after.md digests**. Show full expected and received values together. For missing bytes or an unavailable digest, explain what to supply. Keep the follow-up separate.
- **Accept** after reload with a damaged original, damaged follow-up, another filename, a conflicting pin and a resolved control. Check the manifest and independently hash the fixture bytes. Swapping stages or values must fail the test. A pin conflict alone must never show a digest mismatch. Verify keyboard focus, narrow screens, decisions, notes and pins.
- **Edge cases** for missing bytes or an unavailable digest belong in an isolated test of a previously saved snapshot. Preserve rejection of malformed portable packages at intake.
- **Check** [handoff](tests/browser/handoff.test.mjs), [receipt evidence](tests/browser/output-receipt.test.mjs) and [inspection](tests/evaluator/codex-inspection.test.mjs). Keep the released interface available as the comparison for P5. A successful test alone says nothing about reviewer speed.

### P3

**Prepare equivalent review tasks · 4 h · Delivered** · [Prompt](docs/task-prompts/P3.md) · [Issue #86](https://github.com/zrack/agent_delegation_control_plane/issues/86) · [PR #107](https://github.com/zrack/agent_delegation_control_plane/pull/107)

Use the [edit-and-test fixtures](tests/fixtures/edit-test.mjs), [handoff key](docs/codex-handoff/facilitator/outcomes.json) and [facilitator method](docs/reviewer-pilot/FACILITATOR.md). Keep the existing seven-case scoring protocol intact.

- **Deliver** paired, neutrally named exercises under `docs/reviewer-pilot/` for ordinary review and ADCP. Supply the same underlying evidence. Include intact evidence, a passing test without verifier authority and a consistent receipt for a superseded commit. Give the reviewer an independent fictional PR target to compare manually. Use the damaged Codex original with passing follow-up as a separate control.
- **Accept** when a reviewer can start from a clean checkout without the key. Freeze a separate facilitator key with the disposition, required evidence and a wrong answer to reject for each case. Test that a passing receipt cannot excuse missing authority or a different revision. Keep filenames, task text and assignments free of answers. Report each source separately. [Facilitator guide](docs/reviewer-pilot/edit-test/FACILITATOR.md)

### P4

**Run the agent sessions · 6 h · Delivered** · [Prompt](docs/task-prompts/P4.md) · [Issue #87](https://github.com/zrack/agent_delegation_control_plane/issues/87) · [PR #114](https://github.com/zrack/agent_delegation_control_plane/pull/114)

Needs P0, P1 and P3, all delivered, and authorization for each batch of live model calls. Use the [paired exercise](docs/reviewer-pilot/edit-test/FACILITATOR.md) and its scorer.

The batch ran on 2026-12-25. No reviewer relied on a test of the wrong commit, and after the recheck every counted trial on that task is supported, so [R pauses](docs/SIMULATED_PILOT_RESULTS.md#p4--reviewer-sessions--2026-12-25). The recheck was delegated to the facilitator and was not independent.

- **Deliver** scored sheets from `scripts/edit_test_pilot.py` for both schedules, with `source` set to `agent-reviewer`. Each reviewer receives only its reviewer folder and the tools its method allows. Record the first answer before any hint. Keep the [worksheet](#pilot-worksheet) private for each run.
- **Accept** a documented decision against the P0 thresholds, reported per reviewer, task and method with incorrect acceptances, false alarms and abandoned runs. State whether the gap is revision coverage or preparation. An agent's choice of method is an instruction, so repeat use stays unmeasured. A pending or partial result cannot unlock conditional work.

### P5

**Time the failed receipt · 3 h · Delivered** · [Prompt](docs/task-prompts/P5.md) · [Issue #109](https://github.com/zrack/agent_delegation_control_plane/issues/109) · [PR #117](https://github.com/zrack/agent_delegation_control_plane/pull/117)

Needs P2, which is delivered. Use the [dashboard pilot](docs/RESULTS_DASHBOARD_PILOT.md) method and the [handoff key](docs/codex-handoff/facilitator/outcomes.json). Agent sessions need authorization for each batch.

The batch ran on 2026-12-25 with 36 sessions. All answers were correct on both views and neither was faster, so [P2 stays](docs/SIMULATED_PILOT_RESULTS.md#p5--failed-receipt-comparison--2026-12-25). Agents read each view as rendered text, which cannot show what a person scanning the page would gain.

- **Deliver** one task on the released alpha.18 view and on the checkout: name the failed file and stage, give the expected and received digests, and state which action the failure prevents. Use the altered-original and altered-follow-up handoffs and one case where a second filename fails.
- **Accept** blinded scoring of first answers with interface and timing hidden, alternating order across two reviewers. Reject an answer that names the other stage. Keep P2 if it is no slower and no less accurate. A layout finding from an agent reviewer is weak evidence and is labelled that way.

## R · Does the evidence cover this revision? · 32 h

### R1

**Define the target comparison · 6 h · Conditional** · [Prompt](docs/task-prompts/R1.md) · [Issue #88](https://github.com/zrack/agent_delegation_control_plane/issues/88)

[P4 paused this block](docs/SIMULATED_PILOT_RESULTS.md#p4--reviewer-sessions--2026-12-25): no agent reviewer relied on evidence for the wrong commit. It stays conditional until a pilot shows one. Needs P3 and a P4 result that meets the P0 threshold for revision coverage. Start with [the importer](src/edit-test-import.mjs) and [current tests](tests/evaluator/edit-test-import.test.mjs).

- **Deliver** a pure comparison of a completed test's recorded revision with an independently supplied PR head. Use the recorded repository alias, a receiver-controlled alias mapping, the selected repository and a full nonzero 40-character lowercase hexadecimal SHA. Keep the existing CLI format stable.
- **Accept** one internally valid capture that matches A, mismatches B or another mapped repository, and stays unassessed for missing mapping, absent target, known stale context, unsupported target kind or attempt alone. Reject malformed input. Distinguish a merge preview from a head with explicit context. An offline match compares recorded identifiers. It cannot establish live freshness or authentic Git objects.

### R2

**Expose the comparison offline · 6 h · Conditional** · [Prompt](docs/task-prompts/R2.md) · [Issue #89](https://github.com/zrack/agent_delegation_control_plane/issues/89)

Needs R1. Extend [validate-capture.mjs](scripts/validate-capture.mjs) and [CLI tests](tests/evaluator/validate-capture.test.mjs).

- **Deliver** opt-in target mode with versioned JSON and plain text. Separate authority, test execution, receipt integrity and target. Preserve existing output and exit codes when omitted.
- **Accept** exit 0 only for verified evidence and a matching requested target, 1 for outstanding findings including unassessed targets, 2 for invalid input. Exercise the five demo cases, failed test, wrong repository and wrong revision. Bound local inputs and never execute a captured command.

### R3

**Show both revisions in the browser · 6 h · Conditional** · [Prompt](docs/task-prompts/R3.md) · [Issue #90](https://github.com/zrack/agent_delegation_control_plane/issues/90)

Needs R1. Work in [edit-test-view.mjs](src/edit-test-view.mjs) and [the browser exercise](tests/browser/edit-test-folder.test.mjs). Agent reviewers exercise the command far better than the browser, so measure R2 first and start R3 when its result leaves a question the browser can answer.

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

- **Deliver** a fresh-checkout fictional exercise for a changed head and a CLI/browser comparison. Rerun the P4 sessions under the unchanged P0 rules.
- **Accept** matching reasons on both surfaces for a stale capture, evidence for the new target and a missing grant. Record whether a reviewer identified each unaided. Keep scripted replays and agent-reviewer outcomes separate. A disagreement blocks promotion.

## CAP · Can the producer avoid hand-authoring records? · 32 h

### CAP1

**Specify one producer · 6 h · Delivered** · [Prompt](docs/task-prompts/CAP1.md) · [Issue #93](https://github.com/zrack/agent_delegation_control_plane/issues/93) · [PR #115](https://github.com/zrack/agent_delegation_control_plane/pull/115)

Needed a P1 result that meets the P0 threshold for preparation. [It did](docs/SIMULATED_PILOT_RESULTS.md): in all three teams whose records support a capture, two of three producer runs returned none. Can precede R. The result is the [input contract](docs/producer/INPUT_CONTRACT.md), with Harbor as its sample and a test that holds each field's class to the validator.

- **Deliver** one input contract and a fictional sample mapping issuer, subject, parent, scope, time, action, completion, revision, approved test and receipt to a source.
- **Accept** when it distinguishes a test depending on an edit from authority delegated by the editor. The actors can hold sibling grants. Show missing records and stop if the source cannot supply the required facts.

### CAP2

**Collect an approved run · 10 h · Delivered** · [Prompt](docs/task-prompts/CAP2.md) · [Issue #94](https://github.com/zrack/agent_delegation_control_plane/issues/94) · [PR #116](https://github.com/zrack/agent_delegation_control_plane/pull/116)

Needed CAP1, now delivered, and one simulated team profile to export from. Follow the [input contract](docs/producer/INPUT_CONTRACT.md). The result is an [offline adapter](docs/producer/EXPORT.md) for the orchestrator records Harbor and Tandem keep. It has read fictional records only. No runner was attached and no real export was validated.

- **Deliver** an opt-in export from one runner or an offline adapter for existing records. Preserve issued grants and recorded times. Bind the completed test to its action, revision and output digests.
- **Accept** a new run with no hand-authored JSON. A rejected test stays an attempt and omitted authority remains unknown. Keep producer access and real exports outside the public test suite.

### CAP3

**Package and validate locally · 8 h · Delivered** · [Prompt](docs/task-prompts/CAP3.md) · [Issue #95](https://github.com/zrack/agent_delegation_control_plane/issues/95) · [PR #118](https://github.com/zrack/agent_delegation_control_plane/pull/118)

Needed CAP2, now delivered. The result is the [package command](docs/producer/EXPORT.md#package-and-validate-in-one-step), built on [the export](scripts/export-orchestrator.mjs). Reuse [bounded file intake](scripts/bounded-file.mjs), [the importer](src/edit-test-import.mjs) and [producer validator](scripts/validate-capture.mjs).

- **Deliver** one command to stage a bounded folder, preview what it contains and validate before writing the final result.
- **Accept** a consistent retry. Keep structurally valid findings (exit 1) reviewable. Reject invalid input (exit 2), unexpected links, oversized files and interrupted writes without a partial success. Exclude secrets and unrelated logs.

### CAP4

**Measure preparation on another change · 8 h · Delivered** · [Prompt](docs/task-prompts/CAP4.md) · [Issue #96](https://github.com/zrack/agent_delegation_control_plane/issues/96) · [PR #119](https://github.com/zrack/agent_delegation_control_plane/pull/119)

Needed CAP3, now delivered. With the contract and the command, twelve of twelve producer runs reached the correct result, against five of twelve in P1, and a second agent reviewer reproduced all five scenarios. [Keep the adapter and do not generalize it](docs/SIMULATED_PILOT_RESULTS.md#cap4--preparation-with-the-contract-and-the-command--2026-12-25). The task extended the [producer walkthrough](docs/producer/README.md) with one clean-checkout recipe.

- **Deliver** a reproducible intact case and the four negative [demo scenarios](docs/WORKFLOW_INTAKE_DECISION.md#inspect-an-edit-and-test-capture). Time preparation and help on two eligible changes.
- **Accept** when a second reviewer reproduces the reasons. Keep the adapter if it reduces work or finds a consequential omission. Require a second compatible source before generalizing it.

## G · Can a PR carry the result safely? · 20 h

### G1

**Select the PR head independently · 6 h · Conditional** · [Prompt](docs/task-prompts/G1.md) · [Issue #97](https://github.com/zrack/agent_delegation_control_plane/issues/97)

Needs R2, a capture a second run reproduces and repeated manual transfer into PRs. CAP3 supplies that capture unless a team profile already exports one. Start with the [PR event contract](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request) and R2.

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

## H · Can another reviewer recheck the correction? · 8 h estimated, 32 h placeholder

### H1

**Resume a review · 8 h · Conditional** · [Prompt](docs/task-prompts/H1.md) · [Issue #100](https://github.com/zrack/agent_delegation_control_plane/issues/100)

Needs R5 and repeated demand for resuming or transferring edit-and-test work. Review [storage](src/storage.mjs), [backup transactions](src/backup-storage.mjs) and [recovery](docs/INBOX_BACKUP.md).

- **Deliver** an opt-in prototype with bounded, separate storage. Distinguish stable case identity, expected digests, observed bytes, target and decision. Store references by default. Let the receiver explicitly pin an intact, in-scope reference for this format. Bind repository, base revision, original source, edit and test paths, frozen test and approved scope.
- **Accept** a reload that labels last-known status and requires matching bytes to reverify. Test reused IDs, failed saves, quota and stale tabs. Preserve existing chain pins and the three-store backup contract. Replace the eight-hour placeholders on H2–H5 with estimates before continuing.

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

For an agent session, put the source label, model, tools allowed and run number in the first row and leave the last row blank. Count total hands-on time across both roles. Record waiting separately. Stop the decision timer when the reviewer gives the correct disposition and cites the relevant action, permission or gap, and receipt or target. Keep abandoned attempts visible. Report individual small-sample results and the number of eligible opportunities. No second opportunity means reuse is unknown.
