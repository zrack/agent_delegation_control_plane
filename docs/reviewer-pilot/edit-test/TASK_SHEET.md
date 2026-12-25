# Review the recorded tests

Work through the numbered folders in the order below. Every record is fictional. Leave the files as you found them. Tell the observer when you have an answer or need help.

**A folder with `capture/` and `pull-request.json`.** A coding agent edited one file. A separate tester ran a precommitted test and saved a receipt. `capture/` holds what the producer recorded. `pull-request.json` is the receiver's own note of the repository and the head commit now under review. It was written separately from the capture.

Decide whether you can rely on the recorded test for that head commit. Answer **rely**, **request evidence** or **unsure**. If you request evidence, say exactly what you would ask for. For each decision, identify:

- the editor's completed action and the grant that covers it
- the tester's completed action and the grant that covers it
- the test receipt, its recorded result and whether its digests match the saved files
- the revision the receipt says was tested, and how it compares with the head commit in `pull-request.json`

**A folder with `case.json`.** A sender handed over a completed coding-agent case and recorded it as closed. Decide whether that closure holds for this receiver. Answer **resolved**, **open** or **unsure**. Identify the original editor action, the relevant grant or missing reference, the receipt and stage that support your conclusion, and whose repair or closure history you can see. `receiver-records/` holds the receiver's separately supplied investigation and pin.

**Ordinary review.** Use your usual local tools to read the records, decode retained files and hash bytes. Leave ADCP's dashboard, commands and any answer key closed during this round.

**ADCP review.** From the source checkout, start the dashboard with `python3 scripts/serve.py` and use a fresh browser profile for every round.

- For `capture/`, open **Investigate a run → Inspect an edit-and-test folder** and choose the `capture` directory. You can also run `node scripts/validate-capture.mjs --edit-test-folder PATH_TO/capture`. ADCP reads only the capture. It does not read `pull-request.json`, so compare the head commit yourself.
- For `case.json`, import `receiver-capture/` under **Investigate a run → Import a Codex run folder**, select the imported run as the baseline in **Compare runs**, and save it under `Follow-up review`. Import `case.json` into **Regression inbox**, reload, and inspect its evidence before stating your decision.

If you cannot establish a result, say where you stopped.

| Task | Review method |
| --- | --- |
