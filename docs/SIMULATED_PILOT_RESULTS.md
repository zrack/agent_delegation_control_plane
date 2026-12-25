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
