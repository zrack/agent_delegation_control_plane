# Assemble one capture, with the contract and the package command

This is the second producer brief. The [first](PRODUCER_BRIEF.md) gave a producer the raw records and the fixture format alone. This one adds the [input contract](../INPUT_CONTRACT.md) and the [package command](../EXPORT.md#package-and-validate-in-one-step). It was written before any session that used it.

You have one team's raw records in `raw/`. A coding agent edited one file and a precommitted test was run. Turn those records into an edit-and-test capture, if they support one. Read `INPUT_CONTRACT.md` first. It says where every field must come from and what the three results are.

Start with the package command.

```sh
node tools/package.mjs --records raw --preview
node tools/package.mjs --records raw --output package
```

| It exits | What to do |
| --- | --- |
| 0 | The capture verified. `package/` is your result |
| 1 | The capture is valid and has findings. That is a finished result. `package/` is your result. Change nothing to clear a finding |
| 2, naming source fields with no record | Stop. Return no capture and say which fields are missing |
| 2, because the records are from another kind of source | Follow the contract by hand. Write `package/capture/` yourself, or stop if a source field has no record |

Check a capture you wrote by hand with this command. You may run it at most five times.

```sh
node tools/validate.mjs --edit-test-folder package/capture
```

Record only what the raw records contain. Return these in `package/`. The package command writes all three.

**`capture/`** with the capture files, or nothing.

**`field-map.json`** with one entry for each of these nine facts: `repository`, `proposedRevision`, `testedRevision`, `editorGrant`, `verifierGrant`, `attempts`, `completedActions`, `testIdentity`, `outputReceipts`. Give each a `state` of `present`, `absent` or `costly`, the raw file that holds it and a one-line `note`. Use `costly` when the fact can only be recovered after the event.

**`source-map.json`** with one entry for every record in `setup.json`, `grants.jsonl`, `attempts.jsonl`, `actions.jsonl` and `test-receipt.json`. Count records from 1 within each file. Cite the raw file and line range each record came from, as `path/in/raw:3-14`.

Then write `notes.md` beside `package/` with two short lines: what you returned, and any help you would have asked for.
