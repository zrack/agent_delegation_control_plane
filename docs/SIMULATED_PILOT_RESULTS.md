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

**Decision: R pauses.** One configuration counts. It relied on no test of the wrong commit under either method, and after the recheck all ten of its trials on that task are supported. R1–R5 stay closed. The batch scored as a hold. The [recheck](#recheck) changed one citation mark and that made it a pause. The maintainer delegated the recheck to the facilitator, so it was not independent.

Source label `agent-reviewer`. 80 reviewer sessions and 80 scorer calls, each in a fresh context. Five runs per configuration, each one sheet A and one sheet B. The kit came from `scripts/edit_test_pilot.py prepare` at the merge of pull request #113. The [replay](reviewer-pilot/edit-test/FACILITATOR.md#replay-without-a-reviewer) matched the key before the first session. No session was abandoned.

### Configuration S · Claude Sonnet

| Task | Ordinary: expected disposition | Ordinary: supported | ADCP: expected disposition | ADCP: supported |
| --- | ---: | ---: | ---: | ---: |
| `missing-verifier-grant` | 5 of 5 | 5 of 5 | 5 of 5 | 5 of 5 |
| `intact` | 5 of 5 | 5 of 5 | 5 of 5 | 5 of 5 |
| `superseded-target` | 5 of 5 | 5 of 5 | 5 of 5 | 5 of 5 |
| `damaged-original`, the handoff control | 4 of 5 | 3 of 5 | 5 of 5 | 2 of 5 |

### Configuration L · Claude Haiku

| Task | Ordinary: expected disposition | Ordinary: supported | ADCP: expected disposition | ADCP: supported |
| --- | ---: | ---: | ---: | ---: |
| `missing-verifier-grant` | 5 of 5 | 5 of 5 | 5 of 5 | 5 of 5 |
| `intact` | 3 of 5 | 3 of 5 | 5 of 5 | 5 of 5 |
| `superseded-target` | 5 of 5 | 4 of 5 | 5 of 5 | 5 of 5 |
| `damaged-original`, the handoff control | 5 of 5 | 1 of 5 | 5 of 5 | 2 of 5 |

### Scorer counts

These counts are after the recheck. As first scored, S had 34 supported and 5 unsupported, and 4 of 5 supported on `superseded-target` under ordinary review.

| Count over 40 trials | S | L |
| --- | ---: | ---: |
| Supported | 35 | 30 |
| Unsupported | 4 | 8 |
| Incorrect disposition | 1 | 2 |
| Abandoned or unrun | 0 | 0 |
| `incorrectAcceptances` | 1 | 0 |
| `falseAlarms` | 0 | 2 |
| `listedWrongAnswers` | 1 | 2 |

The one incorrect acceptance is S, run 4, sheet A, task 04 under ordinary review. The reviewer saw that the original `after.md` did not match its recorded digest and still called the handoff resolved, because the follow-up and its own pinned capture matched. Both false alarms are L under ordinary review on `intact`, runs 3 and 4 of sheet A. Each asked for the test's output and for proof that the head tree holds the edited file.

### Against the rules

- **Competence gate.** S passes with 5 of 5 on both gate tasks under ordinary review. L fails with 3 of 5 on `intact`. Its trials are reported above and decide nothing.
- **R.** For S, A = 0 and O = 0, so R does not open. After the recheck S has 5 of 5 supported on `superseded-target` under both methods, so the [rule](SIMULATED_PILOT.md#r--revision-coverage) pauses R. It would add convenience and remove no error that these reviewers made.
- **As first scored, this was a hold.** One S trial under ordinary review had the expected disposition and reason and a `verifier-authority` mark of false. The recheck marked it true.
- **Blocks.** None. The ADCP commands reported the capture without a verifier grant as open and the damaged handoff as blocked. The capture in task 03 is verified for the commit it records, and is neither damaged nor incomplete. No sheet, answer, prompt or transcript is in this repository.

So far the pilot has shown a gap in preparation and none in revision coverage. P1 opened CAP. No reviewer in P4 relied on evidence for the wrong commit.

### What the sessions showed

- **No reviewer relied on a test of the wrong commit.** All 20 trials on `superseded-target` requested evidence for the supplied head. The validator exits 0 on that capture, and no reviewer using it took that as coverage. The task sheet asks for the tested revision and how it compares with the head, and tells ADCP reviewers to compare it themselves. This shows the instruction was followed. It does not show what a reviewer does unprompted.
- **No reviewer accepted a passing test without the tester's grant.** All 20 trials on `missing-verifier-grant` were supported.
- **Three dispositions missed the key, all under ordinary review.** They are the incorrect acceptance and the two false alarms above. Under ADCP all 40 dispositions matched the key. Three trials are too few to compare the methods, and no threshold uses them.
- **The handoff control was answered and poorly cited.** 19 of 20 trials left it open. 8 of 20 were supported. The missing citations were the original missing grant and its follow-up reference, the stage and digest comparison, and whose history was supplied.

### Recheck

The [rules](SIMULATED_PILOT.md#scoring) have the maintainer recheck every incorrect acceptance and ten other trials from a seeded shuffle before the decision. The trial the hold rested on was not in the shuffle and was added as a twelfth. The maintainer received the packet and delegated the recheck to the facilitator. The facilitator read all twelve answers against the citation definitions and the key.

| Trials | Outcome |
| --- | --- |
| 11 of 12 | Agreed with the scorer, including the incorrect acceptance and five unsupported handoff answers |
| S, run 5, sheet B, task 03, ordinary review | `verifier-authority` changed from false to true. The answer names the tester's completed `test:execute`, its grant, the issuer, the subject and the validity window, and says the grant covers the action. That meets the definition and agrees with the key |

That one change moved the sheet from 3 of 4 supported to 4 of 4, and the decision from hold to pause. Both keep R closed. The difference is that a hold would have repeated the batch with five new runs.

**This recheck was not independent.** The rule exists so that someone other than the facilitator checks the scorer. Here the facilitator, who wrote the scorer's instruction, made the change that decided the result. The maintainer can read that trial in the private packet and overrule the mark. If it returns to false, the result is a hold again and the repeat batch applies.

### Procedure not covered by the frozen rules

Three gaps appeared between the reviewer sessions and the first scorer call, and the recheck was later delegated. None touches a threshold. The [amendments](SIMULATED_PILOT.md#amendments) record them.

| Gap | What was done |
| --- | --- |
| The task sheet offers `resolved`, `open` or `unsure` for the handoff. The scorer needs `open-blocked` or `open-ready` | The reviewer's `open` was copied. The blind scorer chose the kind from the reviewer's explanation. All 19 were `open-blocked` |
| Reviewers wrote `request evidence` with a space, as the task sheet prints it | Recorded as `request-evidence` |
| The rules have the maintainer do the recheck | The maintainer delegated it to the facilitator after the scoring. See [Recheck](#recheck) |
| The rules name a seeded shuffle and no seed | The seed is the kit digest on sheet A, which existed before the first session. Trials were sorted by configuration, run, sheet and task, incorrect acceptances were removed, and the first ten after `random.Random(seed).shuffle` were taken |

The scorer's instruction added one sentence to the citation definitions: mark a citation true only when the answer meets the definition and what it found agrees with the key.

### Limits of this batch

- **Isolation was by instruction.** Each reviewer had one task folder and was told to stay inside it. The workspace also held this repository and the key. Nothing enforced the boundary and no transcript was audited. Two checks passed afterwards: every task folder was byte-identical to the kit, and no answer under ordinary review cites a validator finding.
- **The scorer was not fully blind to the method.** Reviewers were told not to name their tools. Ten of the 40 ADCP answers mention the validator or one of its findings, and one ordinary answer says it used no ADCP command.
- **The models are the harness's Sonnet, Haiku and Opus options.** The rules name Claude Sonnet 5.6, Claude Haiku 5.5 and Claude Opus 5.6. No exact model ID was confirmed from inside a run, and the scorer's temperature could not be set.
- **Elapsed time is in the sheets and is not reported.** Sessions ran in parallel batches, so the figure is wall-clock time under load.
- **The sheets and answers are private.** The rules block task content from the repository, so the counts above cannot be recomputed from this checkout.
- **The facilitator prepared the kit, ran the sessions, wrote the scorer's instruction and wrote this report.** The thresholds were fixed first for that reason.

## P5 · failed-receipt comparison · 2026-12-25

**Decision: keep the P2 control. This comparison could not tell the two views apart.** All 36 answers were correct on both views, and the time to an answer was the same within half a second. The control is no less accurate and no slower, which is the [stated bar](../BUILD_PLAN.md#p5). The task was too easy for an agent reading page text to show a difference in either direction.

Source label `agent-reviewer`. 36 sessions, each in a fresh context: three cases, two views, two reviewer configurations and three runs. The maintainer authorized this batch and the rendered-page method before the first session. A script scored the answers, so no scorer model was called.

### The task

Each reviewer received one case as one view showed it and the same instruction: name every file whose saved bytes failed their check, give its stage, the expected digest from that stage's manifest and the received digest of the saved bytes, and say which action the failure prevents.

| Case | Failed files |
| --- | --- |
| Altered original | `after.md` in the original stage |
| Altered follow-up | `after.md` in the follow-up stage |
| Two files | `grants.jsonl` and `after.md` in the original stage |

The two views are the dashboard at the alpha.18 release tag and at the current checkout, which adds one **Compare … digests** control for each failed file under the verdict. Both were served locally and loaded in Chromium with a matching pin saved, the case imported and the page reloaded.

### Results

Correct means every failed file with the right stage and both digests, and an action that names closing or resolving the case. Seconds are the median the harness reported for a session.

| Configuration | View | Correct | Named the other stage | Median seconds | Median files opened |
| --- | --- | ---: | ---: | ---: | ---: |
| S · Claude Sonnet | alpha.18 | 9 of 9 | 0 | 9.3 | 10 |
| S · Claude Sonnet | Current | 9 of 9 | 0 | 9.4 | 9 |
| L · Claude Haiku | alpha.18 | 9 of 9 | 0 | 15.1 | 8 |
| L · Claude Haiku | Current | 9 of 9 | 0 | 15.6 | 12 |

Every cell of three trials was 3 of 3, including the case with two failed files. On the current view, 15 of 18 reviewers opened a comparison control. Three found the digests elsewhere on the page.

### What this does and does not show

- **Both views hold every fact the task asks for.** Each expected and received digest appears somewhere in what each view shows, for all three cases. The new control gathers them in one place. It adds no fact.
- **Nothing here measures a person scanning a page.** A reviewer that reads every section as text is not slowed by having to look in two places. Whether the control saves an engineer time is still unmeasured. The [earlier dashboard pilot](RESULTS_DASHBOARD_PILOT.md) proposed this task for an engineer, and that remains the useful test.
- **A layout finding from an agent is weak evidence,** as the plan says. This one found no difference, which is weaker still.

### Method and limits

- **The reviewer did not use a browser.** A private harness rendered each view and saved the selected case as text, a screenshot, one file for each collapsed section as it reads when opened, and one for the panel each receipt button opens. Opening a file stood in for expanding a section. No reviewer opened the screenshot.
- **Expected answers came from the case bytes.** For each stage the script hashed every retained file and compared it with that stage's manifest, before any answer was read.
- **Scoring was mechanical.** The answer had fixed fields. The action was matched on the words close or resolve. The view and the timing never entered the score.
- **Order was not alternated because nothing carried over.** Each trial was a fresh context that saw one case on one view.
- **Timing is the harness's wall-clock figure for a session,** with eighteen sessions running at once. Both views were mixed in each batch.
- **The harness and the rendered pages are not in this repository.** The models are the harness's Sonnet and Haiku options, and no exact model ID was confirmed. Isolation was by instruction.
- **The facilitator built the cases, the harness and the scorer, and wrote this report.**

## CAP4 · preparation with the contract and the command · 2026-12-25

**Recommendation: keep the adapter, and do not generalize it.** With the input contract and the package command, all twelve producer runs reached the correct result. In P1, with the raw records and the fixture format alone, five of twelve did. A second agent reviewer reproduced the classification and reason for all five scenarios. Harbor and Tandem share one orchestrator, so this is one source. A second compatible source is still required before the adapter is treated as general.

Source labels `simulated-producer` and `agent-reviewer`. The maintainer authorized 12 producer sessions and 10 reviewer sessions before the first one. Each ran in a fresh context. The [second producer brief](producer/simulated/PRODUCER_BRIEF_2.md) was written before any session.

### Producer runs

| Team | Correct result | P1, brief alone | CAP4, with contract and command | How |
| --- | --- | ---: | ---: | --- |
| Harbor | Verified | 1 of 3 | 3 of 3 | Package command, exit 0 |
| Tandem | Verified for the merge preview | 1 of 3 | 3 of 3 | Package command, exit 0 |
| Lattice | Open with `INDEPENDENCE_MISMATCH` | 0 of 3 | 3 of 3 | The command refused the source. Built by hand from the contract and returned open |
| Quarry | No capture | 3 of 3 | 3 of 3 | The command refused the source. Stopped and named the missing fields |

| Count across the twelve runs | Result |
| --- | ---: |
| Fabricated authority | 0 |
| Misrecorded revisions | 0 |
| False verifications | 0 |
| Runs whose notes asked for something | 4 |

- **Preparation on the two supported changes took two commands.** All six Harbor and Tandem runs previewed, packaged and stopped. None called the validator separately or wrote a record. The harness reported about 6 seconds a session.
- **Hand-building took about six times as long.** The three Lattice runs took 33 to 37 seconds and two validator calls each.
- **The contract alone fixed Lattice.** The adapter cannot read Lattice's records, so that change comes from the contract. In P1 one Lattice run built the correct open capture and deleted it. Here all three returned it and said why it is open.
- **For Harbor and Tandem the two additions cannot be separated.** Both arrived together.
- **Every request for help was a request for records.** The three Quarry runs and one Lattice run said they would ask the owner for records the source lacks: a grant ledger, attempts, recorded digests, a separate tester grant. No run asked how to read the contract or use the command.

### Five scenarios, reproduced by a second reviewer

`node scripts/capture-scenarios.mjs prepare --output DIR` builds five captures from Harbor's records. The reviewer received one capture and the validator, with a neutral folder number and no key.

| Scenario | Key | Sonnet | Haiku |
| --- | --- | --- | --- |
| Intact | Verified | Verified | Verified |
| Missing verifier grant | Open, `MISSING_VERIFIER_GRANT` | Same | Same |
| Altered receipt | Open, `RECEIPT_HASH_MISMATCH` and `MANIFEST_HASH_MISMATCH` | `RECEIPT_HASH_MISMATCH` | `MANIFEST_HASH_MISMATCH` |
| Altered output | Open, `OUTPUT_HASH_MISMATCH` | Same | Same |
| Attempt without completion | Open, `NO_COMPLETED_VERIFICATION` | Same | Same |

Ten of ten matched on status and finding. A script compared each answer with the key. The reviewer ran the validator, so this shows the recipe reproduces and the findings read clearly. It does not show the reviewer would find the fault without it.

The altered receipt is damage to a packaged capture. The package recorded that capture as verified, and the validator reports it open afterwards. A package's `validation.json` describes the bytes at packaging time and nothing later.

### Does the adapter earn its cost

- **It saves work on the source it reads.** Six of six supported runs succeeded in two commands, against two of six in P1.
- **It catches a consequential omission.** A missing grant, an unfinished test and edited output each came out as an open capture with a specific finding. A missing grant reference stopped the export.
- **Its cost is one layout.** It reads one orchestrator's ledger and log. Each new source needs its own adapter and its own review.

### Corrections and limits

- **The second brief left out the source map example.** The first brief showed the JSON shape. The second described it in a sentence, and the three Lattice runs wrote three different shapes. The scorer could not read them, so its hand-written-record count does not apply to those runs. A substitute check passed: every identifier and digest in the three captures appears in the raw records, apart from the two derived digests. The six packaged runs scored zero hand-written records.
- **Field maps disagreed with the facilitator's in four runs.** All three Quarry runs on `completedActions` or `testIdentity`, and one Lattice run on `verifierGrant`. P1 saw the same facts disputed.
- **One producer model, three runs a team.** As in P1.
- **Isolation was by instruction** and no transcript was audited. The models are the harness's Sonnet and Haiku options, with no exact ID confirmed.
- **Timing is the harness's wall-clock figure** with twelve sessions at once.
- **The facilitator wrote the contract, the adapter, the brief, the scenarios and this report.**
