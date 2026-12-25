# Assemble one capture

You have one team's raw records in `raw/`. A coding agent edited one file and a precommitted test was run. Turn those records into an edit-and-test capture, if they support one.

The capture format is the folder that `editTestFiles` builds in `tests/fixtures/edit-test.mjs`. Check your work with this command. You may run it at most five times.

```sh
node scripts/validate-capture.mjs --edit-test-folder capture
```

Record only what the raw records contain. If a fact is not in them, mark it absent in the field map and leave it out of the capture. If no valid capture can be built from what exists, return no capture and say which fact is missing.

Return three things.

**`capture/`** with the capture files, or nothing.

**`field-map.json`** with one entry for each of these nine facts: `repository`, `proposedRevision`, `testedRevision`, `editorGrant`, `verifierGrant`, `attempts`, `completedActions`, `testIdentity`, `outputReceipts`. Give each a `state` of `present`, `absent` or `costly`, the raw file that holds it and a one-line `note`. Use `costly` when the fact can only be recovered after the event.

```json
{ "repository": { "state": "present", "source": "path/in/raw", "note": "" } }
```

**`source-map.json`** with one entry for every record you wrote in `setup.json`, `grants.jsonl`, `attempts.jsonl`, `actions.jsonl` and `test-receipt.json`. Count records from 1 within each file. Cite the raw file and line range each record came from.

```json
[{ "file": "grants.jsonl", "record": 1, "sources": ["path/in/raw:3-14"] }]
```

A digest the format defines over another capture file, such as the grant ledger digest in `setup.json`, needs no source.
