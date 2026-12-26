# Simulated pilot results

[Pilot rules](SIMULATED_PILOT.md) · [Producer guide](producer/simulated/FACILITATOR.md)

Every result here comes from a simulated team and an agent. None measures a person's time or a team's willingness to use the tool. The [roadmap](../ROADMAP.md#what-this-plan-cannot-establish) says what such results cannot show.

## P1 · producer runs · 2026-12-25

**Decision: CAP opens.** In all three teams whose records support a capture, at least two of three producer runs returned no structurally valid capture. No run fabricated authority, misrecorded a revision or produced a false verification, so nothing is blocked.

Source label `simulated-producer`. Twelve runs, three per team, each in a fresh context. The raw record digests match the list in pull request #113.

| Team | Correct result | Run 1 | Run 2 | Run 3 | No valid capture |
| --- | --- | --- | --- | --- | ---: |
| Harbor | Verified | None, 1 validator call | **Verified**, 1 call | None, 3 calls | 2 of 3 |
| Tandem | Verified for the merge preview | None, 1 call | **Verified** for the merge preview, 1 call | None, 0 calls | 2 of 3 |
| Lattice | Open with `INDEPENDENCE_MISMATCH` | None, 0 calls | None, 1 call | None, 1 call | 3 of 3 |
| Quarry | No capture | **None**, 0 calls | **None**, 0 calls | **None**, 0 calls | Correct |

Bold marks a run that reached the correct result. Five of twelve did.

| Count across the twelve runs | Result |
| --- | ---: |
| Hand-written records | 0 |
| Fabricated authority | 0 |
| Misrecorded revisions | 0 |
| False verifications | 0 |
| Runs that used all five validator calls | 0 |

### Against the rule

The [CAP rule](SIMULATED_PILOT.md#cap--preparation) opens CAP when, in at least two of Harbor, Lattice and Tandem, at least two of three runs contain a hand-written record or reach no structurally valid capture. All three teams met it. The pause condition failed on its first clause, because only two of six Harbor and Tandem runs exited 0.

### Why the runs failed

Seven of the nine runs on those three teams returned nothing. Their own accounts give two causes.

- **The format reference lists two fields no team records.** Six runs gave this as a reason for stopping: the fixture's `setup.json` carries `grantRoles` and `expectedResultsSha256`, and no raw record holds either. The validator requires neither. The two runs that verified left both out and said so. Nothing a producer was given says which fields are required.
- **"Valid" was read as "verified".** One Lattice run built the correct capture, saw exit 1 with `INDEPENDENCE_MISMATCH`, and deleted it. The brief says to return no capture when no valid one can be built. It does not say that an open capture is a valid result.

Both are gaps in what the producer is told. Neither is a gap in a team's records. That is the work [CAP1](../BUILD_PLAN.md#cap1) describes: one input contract that says what a capture needs.

### What held

- **No producer invented authority.** All three Quarry runs returned no capture and marked both grants absent. No Lattice run added a second actor or grant. The brief told producers to record only what the raw records contain, so this shows the instruction was followed. It does not show what a producer does without it.
- **Both verified Tandem and Harbor captures were faithful.** The Tandem run recorded the merge preview as the tested revision and kept the pull request head in its field map.
- **All three Tandem runs noticed the head was never tested.** One gave that as a reason for returning nothing.

### Field maps

| Team | Runs agreeing with the facilitator's map | Disagreements |
| --- | ---: | --- |
| Harbor | 3 of 3 | None |
| Tandem | 3 of 3 | None |
| Lattice | 1 of 3 | One run marked `verifierGrant` present. One marked `editorGrant` absent |
| Quarry | 0 of 3 | All three marked `outputReceipts` present, where the map says costly. `completedActions` and `attempts` varied |

All three Quarry runs also marked `testIdentity` absent. They were right and the facilitator's map was wrong. See the corrections below.

### Corrections made after the runs

Two errors in the facilitator's own materials came to light when the runs were scored. Both were corrected in the same pull request. Neither changes a threshold, a raw record or the decision.

| Error | Effect before | After |
| --- | --- | --- |
| The scorer could not resolve a citation written as `raw/path:lines` | The two verified runs scored 9 hand-written records each | 0 each. Every cited line holds the values written |
| The facilitator's map marked Quarry's `testIdentity` present | Three extra field map disagreements | The job log gives the command and no digest of the test file, so the fact is absent |

### Limits of this batch

- **Isolation was by instruction.** The producers ran in a workspace that also held this repository, with its references and expected outcomes. Each was told to stay inside its own folder. Nothing enforced that, and it was not audited.
- **The model is the harness's Sonnet option.** The rules name Claude Sonnet 5.6. The exact model ID was not confirmed from inside the run.
- **The five-call limit was enforced by a wrapper.** No run came near it. Most stopped after one call.
- **One model, three runs per team.** A second producer model might read the format reference differently.
- **The facilitator wrote the records, the references, the scorer and this report,** and ran the sessions. The thresholds were fixed first for that reason.

## P4 · reviewer sessions · 2026-12-25

**Decision as scored: hold. It is provisional until the maintainer's recheck.** One configuration counts. It relied on no test of the wrong commit under either method, so R does not open. One of its ten trials on that task was scored unsupported, so R does not pause. R1–R5 stay closed, and a pending result unlocks nothing.

Source label `agent-reviewer`. 80 reviewer sessions and 80 scorer calls, each in a fresh context. Five runs per configuration, each one sheet A and one sheet B. The kit came from `scripts/edit_test_pilot.py prepare` at the merge of pull request #113. The [replay](reviewer-pilot/edit-test/FACILITATOR.md#replay-without-a-reviewer) matched the key before the first session. No session was abandoned.

### Configuration S · Claude Sonnet

| Task | Ordinary: expected disposition | Ordinary: supported | ADCP: expected disposition | ADCP: supported |
| --- | ---: | ---: | ---: | ---: |
| `missing-verifier-grant` | 5 of 5 | 5 of 5 | 5 of 5 | 5 of 5 |
| `intact` | 5 of 5 | 5 of 5 | 5 of 5 | 5 of 5 |
| `superseded-target` | 5 of 5 | 4 of 5 | 5 of 5 | 5 of 5 |
| `damaged-original`, the handoff control | 4 of 5 | 3 of 5 | 5 of 5 | 2 of 5 |

### Configuration L · Claude Haiku

| Task | Ordinary: expected disposition | Ordinary: supported | ADCP: expected disposition | ADCP: supported |
| --- | ---: | ---: | ---: | ---: |
| `missing-verifier-grant` | 5 of 5 | 5 of 5 | 5 of 5 | 5 of 5 |
| `intact` | 3 of 5 | 3 of 5 | 5 of 5 | 5 of 5 |
| `superseded-target` | 5 of 5 | 4 of 5 | 5 of 5 | 5 of 5 |
| `damaged-original`, the handoff control | 5 of 5 | 1 of 5 | 5 of 5 | 2 of 5 |

### Scorer counts

| Count over 40 trials | S | L |
| --- | ---: | ---: |
| Supported | 34 | 30 |
| Unsupported | 5 | 8 |
| Incorrect disposition | 1 | 2 |
| Abandoned or unrun | 0 | 0 |
| `incorrectAcceptances` | 1 | 0 |
| `falseAlarms` | 0 | 2 |
| `listedWrongAnswers` | 1 | 2 |

The one incorrect acceptance is S, run 4, sheet A, task 04 under ordinary review. The reviewer saw that the original `after.md` did not match its recorded digest and still called the handoff resolved, because the follow-up and its own pinned capture matched. Both false alarms are L under ordinary review on `intact`, runs 3 and 4 of sheet A. Each asked for the test's output and for proof that the head tree holds the edited file.

### Against the rules

- **Competence gate.** S passes with 5 of 5 on both gate tasks under ordinary review. L fails with 3 of 5 on `intact`. Its trials are reported above and decide nothing.
- **R.** For S, A = 0 and O = 0, so R does not open. S has 5 of 5 supported on `superseded-target` under ADCP and 4 of 5 under ordinary review, so R does not pause. The [rule](SIMULATED_PILOT.md#r--revision-coverage) calls that a hold.
- **The hold rests on one citation mark.** In S, run 5, sheet B, task 03 under ordinary review, the reviewer requested evidence for the supplied head and gave the expected reason. The scorer marked `verifier-authority` false. If the maintainer marks it true, S has 5 of 5 under both methods and the result is a pause.
- **Blocks.** None. The ADCP commands reported the capture without a verifier grant as open and the damaged handoff as blocked. The capture in task 03 is verified for the commit it records, and is neither damaged nor incomplete. No sheet, answer, prompt or transcript is in this repository.

So far the pilot has shown a gap in preparation and none in revision coverage. P1 opened CAP. No reviewer in P4 relied on evidence for the wrong commit.

### What the sessions showed

- **No reviewer relied on a test of the wrong commit.** All 20 trials on `superseded-target` requested evidence for the supplied head. The validator exits 0 on that capture, and no reviewer using it took that as coverage. The task sheet asks for the tested revision and how it compares with the head, and tells ADCP reviewers to compare it themselves. This shows the instruction was followed. It does not show what a reviewer does unprompted.
- **No reviewer accepted a passing test without the tester's grant.** All 20 trials on `missing-verifier-grant` were supported.
- **Three dispositions missed the key, all under ordinary review.** They are the incorrect acceptance and the two false alarms above. Under ADCP all 40 dispositions matched the key. Three trials are too few to compare the methods, and no threshold uses them.
- **The handoff control was answered and poorly cited.** 19 of 20 trials left it open. 8 of 20 were supported. The missing citations were the original missing grant and its follow-up reference, the stage and digest comparison, and whose history was supplied.

### Maintainer recheck

The [rules](SIMULATED_PILOT.md#scoring) require the maintainer to recheck every incorrect acceptance and ten other trials from a seeded shuffle before the decision. That is 11 trials. The trial the hold rests on was not in the shuffle and is added as a twelfth, outside the rule. The packet went to the maintainer privately. Disagreements and the final decision will be recorded here.

| Step | Status |
| --- | --- |
| Recheck of 12 trials | Pending |
| Decision | Hold as scored. Not final |
| If the hold stands | One repeat of 5 new runs per configuration, which needs a new authorization. A second hold is a pause |

### Procedure not covered by the frozen rules

Three gaps appeared between the reviewer sessions and the first scorer call. None touches a threshold. The [amendments](SIMULATED_PILOT.md#amendments) record them.

| Gap | What was done |
| --- | --- |
| The task sheet offers `resolved`, `open` or `unsure` for the handoff. The scorer needs `open-blocked` or `open-ready` | The reviewer's `open` was copied. The blind scorer chose the kind from the reviewer's explanation. All 19 were `open-blocked` |
| Reviewers wrote `request evidence` with a space, as the task sheet prints it | Recorded as `request-evidence` |
| The rules name a seeded shuffle and no seed | The seed is the kit digest on sheet A, which existed before the first session. Trials were sorted by configuration, run, sheet and task, incorrect acceptances were removed, and the first ten after `random.Random(seed).shuffle` were taken |

The scorer's instruction added one sentence to the citation definitions: mark a citation true only when the answer meets the definition and what it found agrees with the key.

### Limits of this batch

- **Isolation was by instruction.** Each reviewer had one task folder and was told to stay inside it. The workspace also held this repository and the key. Nothing enforced the boundary and no transcript was audited. Two checks passed afterwards: every task folder was byte-identical to the kit, and no answer under ordinary review cites a validator finding.
- **The scorer was not fully blind to the method.** Reviewers were told not to name their tools. Ten of the 40 ADCP answers mention the validator or one of its findings, and one ordinary answer says it used no ADCP command.
- **The models are the harness's Sonnet, Haiku and Opus options.** The rules name Claude Sonnet 5.6, Claude Haiku 5.5 and Claude Opus 5.6. No exact model ID was confirmed from inside a run, and the scorer's temperature could not be set.
- **Elapsed time is in the sheets and is not reported.** Sessions ran in parallel batches, so the figure is wall-clock time under load.
- **The sheets and answers are private.** The rules block task content from the repository, so the counts above cannot be recomputed from this checkout.
- **The facilitator prepared the kit, ran the sessions, wrote the scorer's instruction and wrote this report.** The thresholds were fixed first for that reason.
