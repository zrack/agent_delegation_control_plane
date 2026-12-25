# Roadmap

**After alpha.18 · Review an agent-written pull request**

The tests passed on commit A. A contributor pushed commit B. The old test receipt still verifies. Can the reviewer tell which change was tested, who was allowed to edit it and who was allowed to run the test?

That is the next decision ADCP should help an engineer make. Start with a team that already records one edit and a separately authorized Python test. If evidence is missing, the reviewer should know what to request before relying on the result.

[Pick a task](BUILD_PLAN.md) · [Contributor setup](CONTRIBUTING.md) · [Hand off work to a coding assistant](AGENTS.md) · [Original 160-hour plan and delivery history](docs/ROADMAP_HISTORY.md)

## What works today

- **Trace authority.** Inspect delegation at action time. A missing grant leaves authority unverifiable even if the test passed and its receipt matches. [Inspect an edit-and-test folder](docs/ALPHA_REVIEW.md#inspect-an-edit-and-test-folder)
- **Review a regression.** Compare normalized runs against a workflow pin. Recheck saved decisions, receipts and corrections. Portable Codex and invoice cases have [different baseline rules](ARCHITECTURE.md#local-producer-and-receiver-commands).
- **Explain a blocked case.** In the [alpha.18 dashboard demo](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.18/adcp-results-dashboard-demo-v0.1.0-alpha.18.zip), compare a verified resolution with a damaged original after reload. A valid follow-up cannot restore the original bytes. [Two-case walkthrough](docs/ALPHA_REVIEW.md#review-a-resolved-case-and-a-blocked-case-after-reload)

The edit-and-test inspector checks the revision **inside** the supplied records. It has no independent PR target. It also clears the inspection on reload. A workflow pin defines a reference for comparison. A PR target identifies the specific change being reviewed. A receipt records the claimed result. Each answers a different question.

## What to start

**Two tasks are ready from a clean checkout.** Take [P2](BUILD_PLAN.md#p2) to put the failed file and both digests together, or [P3](BUILD_PLAN.md#p3) to prepare an independent review exercise. These tasks can run in parallel. Check [open issues](https://github.com/zrack/agent_delegation_control_plane/issues) and [pull requests](https://github.com/zrack/agent_delegation_control_plane/pulls) before starting.

A maintainer with a willing team and permission to use its records can begin [P1](BUILD_PLAN.md#p1). The observed comparison in [P4](BUILD_PLAN.md#p4) needs that team. Keep it pending if the team is unavailable. A fictional rehearsal can validate the exercise while human results remain unknown.

## Investment order

The [build plan](BUILD_PLAN.md) divides **144 estimated development hours into 21 tasks**. Start with the first 20 hours. The other 124 depend on what the team encounters. Each row describes a possible outcome, with no release date implied.

| Work | Hours | When to invest | Result |
| --- | ---: | --- | --- |
| [P1–P4](BUILD_PLAN.md#p1) · Test the decision | 20 | First, subject to participant availability | A measured comparison and a focused receipt UI improvement |
| [R1–R5](BUILD_PLAN.md#r1) · Compare revisions | 32 | A reviewer needs to distinguish evidence for A from evidence for B | Independent repository and head selection, matching CLI and dashboard results, safe text to copy |
| [CAP1–CAP4](BUILD_PLAN.md#cap1) · Collect evidence | 32 | Preparing records dominates the effort and the source holds the facts | One repeatable local export and validation path |
| [G1–G3](BUILD_PLAN.md#g1) · Bring the result to a PR | 20 | After R, reviewers repeatedly copy findings by hand | A read-only advisory summary in one pilot workflow |
| [H1–H5](BUILD_PLAN.md#h1) · Recheck a correction | 40 | After R, a second reviewer needs to resume or transfer edit-and-test work | A bounded, opt-in review with independently verified closure |

If the records are easy to supply and the missing decision is revision coverage, P followed by R takes **52 hours**. If preparation is the obstacle, CAP can go first after P. G and H are separate choices. Re-estimate H after the storage prototype. Estimates include implementation, tests and documentation for one contributor. Recruitment, approvals and time between PRs are separate.

## How we decide to continue

In the [published dashboard exercise](docs/RESULTS_DASHBOARD_PILOT.md), agent reviewers supported four of four explanations on the new view and three of four on alpha.17. They started with preloaded cases. We still need to see whether an engineer can get usable records, follow the evidence and choose ADCP again.

Compare equal tasks with the team's ordinary review. Count time spent preparing, reviewing and correcting the record. Preserve wrong answers, requests for help and abandoned attempts. [Pilot worksheet](BUILD_PLAN.md#pilot-worksheet)

- **Continue** when the producer and reviewer return on another eligible change and either reduce total effort or catch a consequential gap ordinary review missed.
- **Wait** when there has been no second opportunity. If a source lacks issued authority, record the gap and try a better instrumented workflow. Never reconstruct permission from a successful action.
- **Pause** when the existing process reaches the same supported answer with less effort. Any false verification or disclosure of private evidence blocks the affected change.

## What stays outside this plan

ADCP reviews completed, unsigned records locally. It cannot establish who actually produced them, prove that every action was captured or prevent a live action. Revisit [producer signatures](experiments/receipt-provenance/README.md) if issuer identity prevents adoption. Consider shared storage only after repeated transfers expose an access or retention problem. Runtime enforcement needs a separate authorization design and failure policy.

The original A–F work, the portable case summary, selective backup, invoice verifier, SDK compatibility checks and the signature experiment are recorded in the [historical roadmap](docs/ROADMAP_HISTORY.md). The experiment remains separate from the product.
