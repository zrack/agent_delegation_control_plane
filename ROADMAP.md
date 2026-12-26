# Roadmap

**After alpha.18 · Review an agent-written pull request**

The tests passed on commit A. A contributor pushed commit B. The old test receipt still verifies. Can the reviewer tell which change was tested, who was allowed to edit it and who was allowed to run the test?

That is the decision ADCP should help a reviewer make. This plan tests it with **simulated teams and agent reviewers only**. No human team takes part. The plan can therefore show where a reviewer goes wrong and which change removes the error. It cannot show that a person reviews faster or that a team would choose ADCP again. Those two questions stay open and nothing here claims an answer.

[Pick a task](BUILD_PLAN.md) · [Contributor setup](CONTRIBUTING.md) · [Hand off work to a coding assistant](AGENTS.md) · [Original 160-hour plan and delivery history](docs/ROADMAP_HISTORY.md)

## What works today

- **Trace authority.** Inspect delegation at action time. A missing grant leaves authority unverifiable even if the test passed and its receipt matches. [Inspect an edit-and-test folder](docs/ALPHA_REVIEW.md#inspect-an-edit-and-test-folder)
- **Review a regression.** Compare normalized runs against a workflow pin. Recheck saved decisions, receipts and corrections. Portable Codex and invoice cases have [different baseline rules](ARCHITECTURE.md#local-producer-and-receiver-commands).
- **Explain a blocked case.** In the [alpha.18 dashboard demo](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.18/adcp-results-dashboard-demo-v0.1.0-alpha.18.zip), compare a verified resolution with a damaged original after reload. A valid follow-up cannot restore the original bytes. [Two-case walkthrough](docs/ALPHA_REVIEW.md#review-a-resolved-case-and-a-blocked-case-after-reload)
- **Compare the failed receipt.** In the source checkout, a blocked Codex case names each failed file under the verdict. One control shows the manifest digest beside the digest of the saved bytes for that stage. [Source checkout walkthrough](docs/ALPHA_REVIEW.md#read-the-results-dashboard-in-the-source-checkout)
- **Run a paired review exercise.** Two reviewers get the same four fictional folders under opposite methods. The head commit is supplied separately from the capture, and a frozen key names the evidence each answer needs. [Facilitator guide](docs/reviewer-pilot/edit-test/FACILITATOR.md)

The edit-and-test inspector checks the revision **inside** the supplied records. It has no independent PR target, and it reports a capture for an older commit as verified. It also clears the inspection on reload. A workflow pin defines a reference for comparison. A PR target identifies the specific change being reviewed. A receipt records the claimed result. Each answers a different question.

## What to start

**The rules are fixed.** The [pilot rules](docs/SIMULATED_PILOT.md) name four simulated teams, the reviewer configurations, the number of runs and the result that opens each later block. They were frozen before any session. A threshold chosen afterwards measures nothing, so a change to them starts a new pilot.

**The producer half is done and CAP is open.** In [P1](BUILD_PLAN.md#p1), a producer agent tried to assemble a capture from each simulated team's raw records. In all three teams whose records support one, two of three runs returned nothing, mostly because nothing says which capture fields are required. No run invented authority. [Results](docs/SIMULATED_PILOT_RESULTS.md) · [CAP1](BUILD_PLAN.md#cap1) wrote the [input contract](docs/producer/INPUT_CONTRACT.md) they were missing, [CAP2](BUILD_PLAN.md#cap2) added an [export](docs/producer/EXPORT.md) that follows it for one fictional source, and [CAP3](BUILD_PLAN.md#cap3) packages and validates it in one command. In [CAP4](BUILD_PLAN.md#cap4), twelve of twelve producer runs then reached the correct result. [Results](docs/SIMULATED_PILOT_RESULTS.md#cap4--preparation-with-the-contract-and-the-command--2026-12-25)

**The reviewer half is done and R is paused.** In [P4](BUILD_PLAN.md#p4), agent reviewers worked the [paired exercise](docs/reviewer-pilot/edit-test/FACILITATOR.md) without the key. None relied on a test of the wrong commit under either method, so revision comparison would remove no error they made. The task sheet asked them to compare the commits, so this does not show what a reviewer does unprompted. [Results](docs/SIMULATED_PILOT_RESULTS.md#p4--reviewer-sessions--2026-12-25)

**The failed-receipt control stays.** [P5](BUILD_PLAN.md#p5) gave agent reviewers the same task on the alpha.18 view and the current one. Every answer was correct on both and neither was faster, so the comparison could not tell them apart. Whether the control saves an engineer time is unmeasured. [Results](docs/SIMULATED_PILOT_RESULTS.md#p5--failed-receipt-comparison--2026-12-25)

Check [open issues](https://github.com/zrack/agent_delegation_control_plane/issues) and [pull requests](https://github.com/zrack/agent_delegation_control_plane/pulls) before starting.

## Investment order

The [build plan](BUILD_PLAN.md) holds **23 tasks**. **118 hours are estimated** and **32 are placeholders** until the storage prototype. Each row describes a possible outcome, with no release date implied.

| Work | Hours | State | When to invest | Result |
| --- | ---: | --- | --- | --- |
| [P2](BUILD_PLAN.md#p2) · Compare the failed receipt | 6 | Delivered | Done | One control per failed file beside the verdict |
| [P3](BUILD_PLAN.md#p3) · Prepare equivalent tasks | 4 | Delivered | Done | Two neutral packets, a frozen key and a scorer |
| [P0](BUILD_PLAN.md#p0) · Fix the simulation rules | 3 | Delivered | Done | Four team profiles, reviewer configurations, run counts and opening thresholds, frozen before any run |
| [P1](BUILD_PLAN.md#p1) · Map the simulated producers | 4 | Delivered | Done | Four field maps and twelve producer runs. CAP opened |
| [P4](BUILD_PLAN.md#p4) · Run the agent sessions | 6 | Delivered | Done | Scored sheets per reviewer, task and method, and a decision against the P0 thresholds |
| [P5](BUILD_PLAN.md#p5) · Time the failed receipt | 3 | Delivered | Done | Agent timings on alpha.18 and the current checkout. No difference found |
| [R1–R5](BUILD_PLAN.md#r1) · Compare revisions | 32 | Conditional. Paused by P4 | P4 found no reviewer relying on evidence for the wrong commit. A later pilot that shows one reopens it | Independent repository and head selection, matching CLI and dashboard results, safe text to copy |
| [CAP1–CAP4](BUILD_PLAN.md#cap1) · Collect evidence | 32 | Delivered. Keep the adapter. A second compatible source is required before generalizing | P1 showed producers cannot assemble a capture from what they are told | One input contract, then one repeatable local export and validation path |
| [G1–G3](BUILD_PLAN.md#g1) · Bring the result to a PR | 20 | Conditional | After R2 and a capture another run reproduces | A read-only advisory summary in one pilot workflow |
| [H1](BUILD_PLAN.md#h1) · Resume a review | 8 | Conditional | After R5, a second reviewer has to resume or transfer work | A bounded storage prototype and a new estimate |
| [H2–H5](BUILD_PLAN.md#h2) · Recheck a correction | 32 placeholder | Unestimated | After H1 | Set after the prototype |

**Nine hours remain in P and none of them waits on anyone.** If the pilot shows revision coverage is the gap, P followed by R is 58 hours. If assembling records is the gap, CAP goes first.

**Agent reviewers read text and call commands.** They exercise the validator and its JSON far better than the dashboard. Within R, build the comparison and the command first ([R1](BUILD_PLAN.md#r1), [R2](BUILD_PLAN.md#r2)) and let those results decide whether the browser view ([R3](BUILD_PLAN.md#r3)) is worth its six hours. G can follow R2 for the same reason. A finding about a dashboard layout from an agent is weak evidence and should be labelled that way.

Estimates include implementation, tests and documentation for one contributor. Model spend and time between PRs are separate.

## How we decide to continue

In the [published dashboard exercise](docs/RESULTS_DASHBOARD_PILOT.md), agent reviewers supported four of four explanations on the new view and three of four on alpha.17. Each cell was one trial on a preloaded case. The pilot in this plan uses the same kind of reviewer with more runs, a frozen key and thresholds set in advance.

Compare equal tasks under ordinary review and ADCP. Give both the same folders. Record every first answer, every wrong answer and every abandoned run. Score with the facilitator key and keep the scorer blind to method and timing. [Pilot worksheet](BUILD_PLAN.md#pilot-worksheet)

- **Open R** when reviewers rely on a valid capture for a superseded commit, in either method, at or above the rate in the [pilot rules](docs/SIMULATED_PILOT.md#thresholds). The validator calls that capture verified, so an error under ADCP weighs more: the tool led the reviewer there.
- **Open CAP** when the producer agent cannot assemble a valid capture from a team profile's raw records without hand-written JSON, for more profiles than the pilot rules allow.
- **Pause a block** when both methods reach the supported answer at the same rate. The block then buys convenience and should wait behind one that removes an error.
- **Block a change** on any false verification or any disclosure of evidence the packet marks private.

Label every result with its source. Never pool agent runs with a rehearsal by someone who knows the cases. If a human team ever reviews, report it separately and let it override the agent results.

## What this plan cannot establish

Agent reviewers show whether the packet can be answered, where a reviewer is misled and which change removes the error. They do not get tired, they do not have a review habit to displace, and they do not choose a tool. **Human review time, onboarding, repeat use and willingness to pay remain unmeasured.** Do not describe a result from this plan as adoption or as time saved for an engineer.

If the intended first reviewer is itself an agent in a pull-request pipeline, say so in the product description. The simulated pilot then tests the real user, the command and CI surfaces matter more than the dashboard, and G moves ahead of H.

## What stays outside this plan

ADCP reviews completed, unsigned records locally. It cannot establish who actually produced them, prove that every action was captured or prevent a live action. Revisit [producer signatures](experiments/receipt-provenance/README.md) if issuer identity prevents adoption. Consider shared storage only after repeated transfers expose an access or retention problem. Runtime enforcement needs a separate authorization design and failure policy.

The original A–F work, the portable case summary, selective backup, invoice verifier, SDK compatibility checks and the signature experiment are recorded in the [historical roadmap](docs/ROADMAP_HISTORY.md). The experiment remains separate from the product.
