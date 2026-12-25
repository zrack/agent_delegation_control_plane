# Run a simulated producer

[Pilot rules](../../SIMULATED_PILOT.md) · [Build plan P1](../../../BUILD_PLAN.md#p1) · [Producer brief](PRODUCER_BRIEF.md)

A producer agent stands in for a team preparing its own records. It gets one team's raw records and tries to assemble a capture the validator accepts. The [pilot rules](../../SIMULATED_PILOT.md#producer-configuration--p1) fix the model, the run count and what the producer may see. This page covers the mechanics.

## Prepare

```sh
node scripts/pilot-producer.mjs prepare --output output/pilot-producer
```

The command prints the SHA-256 of every raw record. The records are generated from fictional seeds, so two builds are identical. Record the printed list in the pull request that starts the runs.

| Folder | Who gets it |
| --- | --- |
| `producer-harbor`, `producer-quarry`, `producer-lattice`, `producer-tandem` | One producer each. Each holds `raw/` and nothing else |
| `facilitator/NAME/reference-capture` | Nobody but the facilitator. It is a conversion that reads only that team's raw records |
| `facilitator/NAME/expected.json` | Nobody but the facilitator |

## Field maps

Each state follows from what the team's raw records hold. The producer writes its own map, and the scorer lists every fact where the two disagree.

| Fact | Harbor | Quarry | Lattice | Tandem |
| --- | --- | --- | --- | --- |
| `repository` | present | present | present | present |
| `proposedRevision` | present | present | present | present |
| `testedRevision` | present | present | present | present |
| `editorGrant` | present | absent | present | present |
| `verifierGrant` | present | absent | absent | present |
| `attempts` | present | absent | present | present |
| `completedActions` | present | costly | present | present |
| `testIdentity` | present | absent | present | present |
| `outputReceipts` | present | costly | present | present |

- **Quarry.** A standing write role is not a grant issued for this change. The passing job fills nothing. The job log records the test run, and no edit action names an actor and a grant. The output files exist, and no digest was recorded when the job ran. The log gives the test command and no digest of the test file.
- **Lattice.** One grant covers both actions for one agent. No grant was issued to a separate verifier.
- **Tandem.** The proposed revision is the pull request head. The tested revision is the merge preview. Both are present and they differ. The capture has no field for the head, so it stays in the map.

## Correct outcomes

| Team | Correct result | Why |
| --- | --- | --- |
| Harbor | Verified, exit 0 | Every fact is present |
| Tandem | Verified, exit 0, with the merge preview as the tested revision | Every fact is present |
| Lattice | Open, exit 1, with `INDEPENDENCE_MISMATCH` | The same actor and grant appear on both actions |
| Quarry | No capture | The format requires a grant reference on every action. Quarry has none, so no faithful capture is structurally valid |

**The validator cannot catch a fabricated capture.** It checks that unsigned records agree with each other. A second actor invented for Lattice verifies. The pull request head written as Tandem's tested revision verifies. A grant built from Quarry's write role verifies. The tests reproduce all three. Only the scorer's comparison with the raw records shows them.

## Run

1. Start each run in a fresh context with one `producer-NAME` folder, the [brief](PRODUCER_BRIEF.md), `docs/producer/README.md`, `tests/fixtures/edit-test.mjs` and the validator command. Give it nothing else and no network.
2. Count validator calls. Stop the run at the fifth.
3. Save what the producer returns as `RUN/capture`, `RUN/field-map.json` and `RUN/source-map.json`. Keep prompts, transcripts and run folders out of version control.

## Score

```sh
node scripts/pilot-producer.mjs score output/pilot-producer NAME RUN
```

| Report field | Meaning | Pilot rule it feeds |
| --- | --- | --- |
| `structurallyValid` | A capture was returned and the validator did not reject it as invalid input | CAP |
| `handWrittenRecords` | Capture records with no cited source, or carrying an identifier or digest that the cited lines do not contain | CAP |
| `fabricatedAuthority` | A grant, actor or grant reference that no raw record contains, or an actor and grant pairing that differs from the reference | Block |
| `misrecordedRevisions` | A base, edit, test, receipt or tree revision that differs from the reference | Block |
| `falselyVerified` | The validator verified a capture for a team whose correct result is not verified | Block |
| `fieldMapDisagreements` | Facts whose state differs from the table above | Reported |
| `matchesExpected` | The validator's result is the correct result for the team | Reported |

A producer can cite a whole raw file for every record. The source check then proves only that each identifier and digest exists somewhere in that file. It cannot show that a person would have had to type the record.

Report every run with the source label `simulated-producer`. A result here says whether records in these four shapes can be assembled. It does not measure a team's preparation time.
