# Export one orchestrator's records

[What a capture needs](INPUT_CONTRACT.md) · [Validate a capture](README.md) · [Simulated teams](simulated/FACILITATOR.md)

`scripts/export-orchestrator.mjs` turns the records one orchestrator already keeps into an edit-and-test capture. Nobody writes JSON by hand. It reads local files, writes a new folder and makes no network or model call. Every record in this repository is fictional.

It reads one source: a grant ledger, a run log and a test runner's receipt, laid out as the simulated Harbor and Tandem teams keep them. Records from another kind of source are refused.

## Run it

```sh
node scripts/pilot-producer.mjs prepare --output output/producers
node scripts/export-orchestrator.mjs --records output/producers/producer-harbor/raw --output output/harbor-export
node scripts/validate-capture.mjs --edit-test-folder output/harbor-export/capture
```

The first command writes the fictional records. The second writes `capture/`, `source-map.json` and `field-map.json` into a folder that must not exist yet. The third exits 0 for Harbor.

| Exit | Meaning |
| --- | --- |
| 0 | A capture was written. Validate it next. It may verify or stay open |
| 1 | Stopped. Nothing was written. The message lists each source field that has no record |
| 2 | The records are unreadable, ambiguous or from a source this adapter does not read |

## Package and validate in one step

`scripts/package-capture.mjs` runs the same export, shows what it would include, validates the result and makes the folder available only when all of that has finished.

```sh
node scripts/package-capture.mjs --records output/producers/producer-harbor/raw --preview
node scripts/package-capture.mjs --records output/producers/producer-harbor/raw --output output/harbor-package
```

The preview writes nothing. It lists each capture file with its size and digest, the record files it read and the record files it left out. The second command writes `capture/`, `source-map.json`, `field-map.json` and `validation.json`.

| Exit | Meaning |
| --- | --- |
| 0 | The package was written and the capture verified |
| 1 | The package was written. The capture is valid and has findings. Review it as it is |
| 2 | Nothing was made available. The message says why |

- **Nothing partial appears.** The folder is built beside the output under a hidden staging name, validated there by `scripts/validate-capture.mjs`, then renamed into place. A failure removes the staging folder. One left by a killed run is cleared on the next attempt and is never treated as a result.
- **A retry gives the same result.** Running it again with the same records and output reports the existing package and its exit code, and writes nothing. The same output name with different contents is refused.
- **Links are rejected.** A symbolic link anywhere under the records directory stops the package.
- **Only the capture leaves.** Unrelated files in the records directory are named in the preview and left out.
- **Obvious credentials stop it.** A capture file that holds a private key block or one of a few well-known token shapes is refused, with the file and the kind named and the value not printed. The list is short. It is not a secret scanner, and test output can hold a secret it does not recognize.
- **No captured command is run.** The command in the receipt is recorded as text.

## What it reads

| Record | Becomes |
| --- | --- |
| `orchestrator/grants.yaml` | `grants.jsonl`, one line for each grant as issued |
| The setup line in `orchestrator/run-log.ndjson` | `setup.json` |
| Each `attempt` line | One line in `attempts.jsonl` |
| Each `done` line | One line in `actions.jsonl`, joined to its attempt |
| `receipt.json` in the one other folder that holds one | `test-receipt.json` |
| The two output files the receipt names | `test-stdout.bin` and `test-stderr.txt`, byte for byte |

It computes three values, the ones the [contract](INPUT_CONTRACT.md#five-kinds-of-field) calls derived. Everything else is copied, with its spelling converted.

## What it will not do

- **Fill a missing field.** An attempt with no grant reference, a setup line with no test digest or a time it cannot read stops the export. Report the field to whoever owns the records.
- **Supply a missing grant.** If an attempt names a grant the ledger lacks, the reference is kept and the ledger is written as it is. The capture is open with `MISSING_VERIFIER_GRANT` or `MISSING_EDITOR_GRANT`.
- **Complete an attempt.** Only a `done` line completes one. A rejected or unfinished test stays an attempt, gets no action line and takes no receipt.
- **Recompute a digest the runner recorded.** If the saved output no longer matches, the validator reports `OUTPUT_HASH_MISMATCH`.
- **Choose the tested revision.** It copies the commit in the receipt. For Tandem that is the merge preview, never the pull request head.
- **Print a recorded value.** Messages name a file, a line and a field.

## The source map

`source-map.json` cites the file and lines each capture record came from. `node scripts/pilot-producer.mjs score KIT PROFILE EXPORT_FOLDER` reads those lines and reports any identifier or digest they lack. For Harbor and Tandem it reports none, and the capture is byte-identical to the facilitator's reference.

## Limits

- **One source layout, and it is fictional.** A real orchestrator needs its own adapter and its own review of what its records mean.
- **No live run.** The adapter reads records after the fact. It has not been attached to a runner, and no real export has been validated.
- **The reference shares an author.** The facilitator's conversion and this adapter are separate code written by the same hand. Agreement between them shows consistency, not independence.
- **Unsigned.** A capture built from altered records is as consistent as one built from true ones.
- **The export alone writes a folder and stops.** Use the package command below to preview, validate and publish it in one step.
