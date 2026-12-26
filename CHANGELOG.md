# Changelog

## Unreleased

- Added the [post-alpha.18 roadmap](ROADMAP.md), [build plan](BUILD_PLAN.md) and [developer and coding assistant handoff](AGENTS.md).
- Re-ran the simulated producers with the input contract and the package command. Twelve of twelve runs reached the correct result, against five of twelve before, and a second agent reviewer reproduced five scenarios. The adapter stays and is not generalized: it has read one source layout. [Results](docs/SIMULATED_PILOT_RESULTS.md#cap4--preparation-with-the-contract-and-the-command--2026-12-25)
- Reproduce five edit-and-test scenarios with `node scripts/capture-scenarios.mjs prepare --output NEW_DIRECTORY`. [Recipe](docs/producer/README.md#reproduce-five-edit-and-test-scenarios-from-a-clean-checkout)
- Preview, validate and package a capture with `node scripts/package-capture.mjs --records DIRECTORY --output NEW_DIRECTORY`. The folder appears only after validation. Exit 1 keeps a valid capture with findings for review, and exit 2 leaves nothing behind. Links, oversized files and a few obvious credential shapes are refused. [Guide](docs/producer/EXPORT.md#package-and-validate-in-one-step)
- Compared the failed-receipt control with the alpha.18 view in 36 agent reviewer sessions. Every answer was correct on both and neither was faster, so the control stays. Whether it saves an engineer time is unmeasured. [Results](docs/SIMULATED_PILOT_RESULTS.md#p5--failed-receipt-comparison--2026-12-25)
- Export one orchestrator's recorded evidence as an edit-and-test capture with `node scripts/export-orchestrator.mjs --records DIRECTORY --output NEW_DIRECTORY`. It copies each field from a record, stops when a source field has no record, and writes the lines each capture record came from. It has read fictional records only. [Guide](docs/producer/EXPORT.md)
- Added [what an edit-and-test capture needs](docs/producer/INPUT_CONTRACT.md). It says which fields must come from a source record, which the format repeats or sets, which are computed and which can be left out, with one fictional team's records mapped field by field. An open capture is a result to return, and a test that depends on an edit takes no authority from the editor.
- Ran 80 agent reviewer sessions on the paired exercise. No reviewer relied on a test of the wrong commit under either method, so revision comparison is paused. The batch first scored as a hold. A recheck the maintainer delegated to the facilitator changed one citation mark. [Results](docs/SIMULATED_PILOT_RESULTS.md#p4--reviewer-sessions--2026-12-25)
- Ran twelve simulated producer sessions. Producers returned no valid capture in two of three runs for every team whose records support one, and none invented authority. CAP is open. [Results](docs/SIMULATED_PILOT_RESULTS.md)
- Added the raw records for four simulated teams, a facilitator reference for each and a scorer for one producer run. [Facilitator guide](docs/producer/simulated/FACILITATOR.md)
- Froze the [simulated pilot rules](docs/SIMULATED_PILOT.md): four team profiles, the producer and reviewer configurations, run counts and the thresholds that open or pause later work.
- Revised the roadmap and build plan for a pilot with simulated teams and agent reviewers only. P0 fixes the pilot rules before any session, P5 times the failed-receipt comparison, and the roadmap states what agent results cannot establish.
- A blocked Codex case names each failed receipt under the verdict. Expand **Compare original after.md digests** to read the manifest digest beside the digest of the saved bytes for that stage. Missing bytes or an absent manifest digest show what to supply. [Source checkout walkthrough](docs/ALPHA_REVIEW.md#read-the-results-dashboard-in-the-source-checkout)
- Prepare a paired review exercise for one edit and a separately granted test. Two reviewers get the same four folders under opposite methods, with the head commit supplied separately from the capture. A frozen key names the evidence each answer needs and one wrong answer to reject. [Facilitator guide](docs/reviewer-pilot/edit-test/FACILITATOR.md)

## [v0.1.0-alpha.18](https://github.com/zrack/agent_delegation_control_plane/releases/tag/v0.1.0-alpha.18)

- Updated the security tools’ cache dependency, `filelock`, to 4.3.0 to address advisories reported against 4.2.7.
- The regression inbox shows counts for blocked, ready-to-close, verified-resolved and clear cases. Select a count to filter the queue, then open a Codex case to compare the sender’s decision, runs and receipts with the receiver’s checks. [Dashboard walkthrough](docs/ALPHA_REVIEW.md#review-a-resolved-case-and-a-blocked-case-after-reload)

## Earlier technical alpha changes

- Edit-and-test results show the recorded test outcome alongside the editor grant, verifier grant, receipt digest and output checks. The [alpha.17 exercise](docs/ALPHA_REVIEW.md#inspect-an-edit-and-test-folder) begins with two captures that record a passing test. Only one supplies both grants.
- Verify receipt-inclusive invoice cases offline, with separate results for authority, output and execution.
- Back up selected cases and workflow pins, preview any conflicts, and recover from an interrupted restore.
- Preview and copy a pull-request summary with the current disposition, grant reference, receipt digests and next action.
- Validate the account-review folder written by the repository’s Agents SDK runner. Exercise its supported format with an offline replay.
- Added a separate signature experiment for exact case bytes, receiver-pinned producer keys and revocation. Case closure still requires the existing independent checks.

- Added a deterministic fictional sender-to-receiver handoff kit with separately supplied receiver baselines, optional repair history, and an offline command for checking portable Codex cases.
- Added direct grant lookup, producer diagnostics, verified inbox filters and an optional preview before importing a Codex case.

- Add a fictional coding-agent import demo covering a clean baseline, a write outside scope, a missing grant and a corrected follow-up verified against the original baseline.
- Generate an offline private alpha kit with six fictional review packages, a reviewer task sheet and a separate facilitator answer key.
- Record review decisions, check follow-up packages against the original pinned baseline, and resolve cases after a verified passing follow-up.
- Import portable review packages in one step. The invoice check packages the report and matching evidence, and the inbox can download the package with an optional saved note.
- Import offline regression reports with matching evidence into a local inbox. Open flagged records, reproduce verdicts and save review notes and completion status across reloads.
- Check completed invoice runs automatically against a pinned local baseline. Save the three-outcome verdict with evidence references, and support rerunning the check offline on saved exports.
- Pin a saved baseline per named workflow and check candidates for permission and action regressions or evidence that needs review. Verdict reasons link to records and hops.
- Compare two saved runs by permission, action and evidence changes. Expand a difference for both raw records and follow action and evidence changes to their original hops.

- Persist imported investigations and normalized evidence across reloads in bounded browser-local storage. Revalidate and reevaluate saved records; add clearing and visible storage-failure handling, with six persistence tests.
- Document three completed live fictional-invoice sandbox cases, exact output validation, final-executor rechecks without additional model calls, and the observed selected-hop reload test. The full offline application suite now contains 60 tests, including 17 sandbox tests.
- Prepare private security-reporting guidance, an alpha review worksheet and publication checks. Defer websockets 17 while the pinned Agents SDK requires versions below 17; keep the hash-pinned compatible dependencies and advisory checks.

- Added an optional Coder → Verifier sandbox pilot with model-written Python, disposable resource-limited Docker execution, narrow pre-action authorization and independent physical-output validation; 17 offline policy/isolation tests and a bounded live-run command. Run artifacts remain private and ignored.

- Bounded evaluator work and finding expansion for accepted imports and direct callers; preserve proven violations and explicit incomplete results at limits. Compared evidence is serialized on demand.
- Added six workload/field-size regressions, hash-verified dependency installs, Python dependency monitoring, offline secret/static checks, advisory checks and a staged-content commit hook with four safeguard tests.

- Updated pinned CI setup actions for Python and Node to v7.1.0; selected test runtimes remain Python 3.12 and Node 22.

- Retrospective authority investigation with three fictional examples, per-hop comparisons and raw evidence.
- Bounded browser-local import of completed investigation envelopes with explicit unverified-source labels.
- Optional three-agent SDK workflow with fixed local tools, captured handoffs and local evidence artifacts.
- Separate scripted capture experiment for valid, expanded-authority and missing-grant branches.
- Current architecture, editable C4/sequence diagrams and offline checks.

- Applied Apache-2.0, retained copyright attribution, removed private operational records and filtered retained source history for public preparation.

Saved private run evidence and the original repository's history are kept outside this public tree.
