# First-use alpha review

Participating in the two-reviewer handoff pilot? Open `START.md` in your assigned packet and save the public walkthroughs for after your session.

## Review a resolved case and a blocked case after reload

Start with the **alpha.18 results dashboard demo**. A fictional editor changed a quickstart. The sender recorded a repair and closed the missing-grant case. You receive two copies of that handoff. Can you verify the closure in each?

Download the tagged source (the dashboard), the demo ZIP (the records) and the demo checksum. With the demo ZIP and checksum in the same directory, run the command below. [Alpha.18 release](https://github.com/zrack/agent_delegation_control_plane/releases/tag/v0.1.0-alpha.18) · [Tagged source ZIP](https://github.com/zrack/agent_delegation_control_plane/archive/refs/tags/v0.1.0-alpha.18.zip) · [Demo ZIP](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.18/adcp-results-dashboard-demo-v0.1.0-alpha.18.zip) · [SHA-256 checksum](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.18/adcp-results-dashboard-demo-v0.1.0-alpha.18.zip.sha256)

```sh
shasum -a 256 -c adcp-results-dashboard-demo-v0.1.0-alpha.18.zip.sha256
```

On Linux, use `sha256sum -c` in place of `shasum -a 256 -c`. After the checksum passes, extract both ZIPs. From the **source** directory containing `scripts/`, start the dashboard with Python 3.11 or newer.

```sh
python3 scripts/serve.py
```

Both exports share a case ID. Use a **fresh Chromium profile for each row** so each receiver starts with an empty inbox and no workflow pin. Paths below are relative to the extracted `adcp-results-dashboard-demo/` directory.

| Chromium profile | Case to import | Inbox count to select |
| --- | --- | --- |
| First | `handoff/cases/history-on.json` | **Verified resolved** |
| Second | `handoff/cases/altered-original.json` | **Blocked** |

Repeat these steps in each profile.

1. Open the printed loopback address. In **Investigate a run**, expand **Import a completed run or Codex folder**. Under **Import a Codex run folder**, choose the entire `handoff/pins/matching` folder. Enter exactly `Follow-up review` under **Workflow name**, select **Pin this run as a workflow baseline** and check the saved confirmation.
2. In **Regression inbox → Import review package or case**, choose the JSON file for this profile. Reload at the same address and port. Select the inbox count for that row to filter the list, open the case and choose **View selected case result**. When you finish reading, select the active count again to clear the filter.
3. Compare **Sender record** with **Receiver recheck**. The sender reported repair and closure in both copies. **Local repair history** stays empty because this receiver only imported the case.

**First profile — Why this case closed.** The receiver matches the workflow pin, reproduces the original missing grant and verifies all five retained receipts in each run. Under **Inspect follow-up evidence → Inspect files and digests · Follow-up run**, open `grants.jsonl`. The correction supplies `CODING-FICTIONAL-PREVIEW-01-edit` for the editor’s quickstart read and write. In the **Closure** row, compare the recorded and recomputed SHA-256 values. They match for the saved **Evidence needed** decision and this passing follow-up.

**Second profile — Why this case is still open.** Four of five original receipts match, and all five follow-up receipts match. Under **Original receipts**, expand **Expected after.md SHA-256** and **Received after.md SHA-256**. The expected digest begins `700c9aed`, but the received digest begins `0bec606c`. Under **Follow-up run evidence → Receiver checks**, select **Go to follow-up receipt for after.md** to inspect the corrected output. That follow-up passes. The damaged original prevents the receiver from verifying closure, so the result is **Open · blocked**.

The demo’s `START.md` includes handoffs with omitted history, a conflicting receiver pin and a passing correction awaiting closure. The public pilot reports how two agent reviewers explained four prepared handoffs. [Four-case reviewer comparison](RESULTS_DASHBOARD_PILOT.md)

## Inspect an edit-and-test folder

The **alpha.18 demo** already contains all five captures. In **Investigate a run → Inspect an edit-and-test folder → Choose folder**, start with `edit-and-test/cases/01-passing` and use the other folders in that directory for the checks below. With the extracted source and demo in sibling directories, you can also check the first capture from the source directory with Node 22+.

```sh
node scripts/validate-capture.mjs --edit-test-folder ../adcp-results-dashboard-demo/edit-and-test/cases/01-passing --json
```

In the earlier **alpha.17 edit-and-test demo**, an editor changed `src/packing.py` and a second actor recorded a test of the edit. Download the tagged source, the five-folder demo and its checksum. With the demo ZIP and checksum in the same directory, run the first command below. Extract the two ZIPs into sibling directories, then run the second command from the extracted **source** directory with Python 3.11+. [Alpha.17 release](https://github.com/zrack/agent_delegation_control_plane/releases/tag/v0.1.0-alpha.17) · [Tagged source ZIP](https://github.com/zrack/agent_delegation_control_plane/archive/refs/tags/v0.1.0-alpha.17.zip) · [Demo ZIP](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.17/adcp-edit-and-test-demo-v0.1.0-alpha.17.zip) · [SHA-256 checksum](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.17/adcp-edit-and-test-demo-v0.1.0-alpha.17.zip.sha256)

```sh
shasum -a 256 -c adcp-edit-and-test-demo-v0.1.0-alpha.17.zip.sha256
```

```sh
python3 scripts/serve.py
```

1. Open the printed loopback address in Chromium. In **Investigate a run → Inspect an edit-and-test folder**, choose the directory `adcp-edit-and-test-demo/cases/01-passing`. Under **Editor** and **Verifier**, find the grants for `file:write` and `test:execute`. Check that the verifier’s **Depends on action** names the completed edit. Match the verifier’s revision to **Tested revision** and the **Edited source SHA-256** to the **Tested source SHA-256**. The recorded exit code is 0 and both output digests match.
2. Choose `02-missing-verifier-grant` in the same picker. The run is now **Open**. The test receipt still verifies and the editor’s grant still covers the edit. The completed test references `verify`, which is absent from `grants.jsonl`. The verifier’s authority is **Unverifiable**.
3. Select each remaining folder. Identify the file or action that first breaks the connection between the edit and the test result.

| Folder in `cases/` | Why the run stays open |
| --- | --- |
| `03-altered-receipt` | The computed SHA-256 of `test-receipt.json` differs from the digest recorded on the completed test action. |
| `04-altered-output` | The receipt matches the action. The computed digest for `test-stderr.txt` differs from the digest in the receipt. |
| `05-attempt-only` | `attempts.jsonl` records a verifier attempt. Only the edit appears in `actions.jsonl`, so the leftover receipt cannot establish a completed test. |

Run the same inspection with **Node 22+** from the source directory. Substitute any numbered folder to compare the JSON results.

```sh
node scripts/validate-capture.mjs --edit-test-folder ../adcp-edit-and-test-demo/cases/01-passing --json
```

The validator exits 0 for the intact case, 1 for each open case and 2 for invalid input. Each browser selection replaces the prior inspection and reload clears it. Both tools read unsigned historical records locally. They compare identifiers and file digests without running the captured command, inspecting Git objects, authenticating the actors or enforcing permissions. [Inspection scope](WORKFLOW_INTAKE_DECISION.md#inspect-an-edit-and-test-capture)

## Read the results dashboard in the source checkout

From the source checkout, run `python3 scripts/serve.py`. Follow the [alpha.18 inbox walkthrough](#review-a-resolved-case-and-a-blocked-case-after-reload) with the published demo. If you already have the alpha.16 handoff ZIP, use its `pins/` and `cases/` directories in place of `handoff/pins/` and `handoff/cases/`.

In the blocked case, the checkout adds one control under the verdict. Expand **Compare original after.md digests** to read the manifest digest and the digest of the saved bytes together. Each failed file gets its own control, named for its stage. A file with missing bytes or no manifest digest shows **What to supply** in place of a comparison. The alpha.18 download keeps both values in the **Original receipts** row.

For the folder inspection, open **Investigate a run → Inspect an edit-and-test folder → Choose folder**. Select `edit-and-test/cases/02-missing-verifier-grant` from the alpha.18 demo. The recorded test is **Passed** and both output digests match. Expand **View grants, receipt and full digests** and find the missing verifier grant that leaves the investigation open.

## Review a Codex handoff

For the earlier **alpha.16 handoff**, you are the second reviewer of a fictional quickstart edit. Check whether the sender’s recorded closure holds up with the receipts and baseline available to you.

Download **Source code (zip)** from the release and the separate handoff ZIP. Extract each into its own folder. The handoff ZIP’s SHA-256 is `d13bd9772d6333ef656b7452d5c4bdf23a787aea4f0d7398dc07a8f08ddcda6c`. [Alpha.16 release](https://github.com/zrack/agent_delegation_control_plane/releases/tag/v0.1.0-alpha.16) · [Handoff demo ZIP](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.16/adcp-codex-handoff-demo-v0.1.0-alpha.16.zip) · [Checksum](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.16/adcp-codex-handoff-demo-v0.1.0-alpha.16.zip.sha256)

From the extracted **source** directory, start the dashboard.

```sh
python3 scripts/serve.py
```

1. In the extracted **demo**, open `adcp-codex-handoff-demo/reviewer/TASK_SHEET.md`. The `pins/` and `cases/` paths below are relative to `adcp-codex-handoff-demo/`. Open the dashboard’s printed address in a fresh Chromium profile.
2. In **Investigate a run → Import a Codex run folder**, choose the entire `pins/matching` folder. In **Compare runs**, choose the imported run beginning with `CODEX-3e20f2ce5add` as **Baseline run**. Expand **Save or replace a workflow baseline**, enter exactly `Follow-up review` and select **Save baseline**.
3. In **Regression inbox → Import review package or case**, choose `cases/history-on.json`. Reload at the same address and reopen the case. Check its status and which profile recorded the events. Select **Inspect original output receipt · after.md**. Compare the file’s SHA-256 with the replacement digest in **Sender-reported history**. The earlier digest comes from the sender’s account of the repair. In the follow-up’s `grants.jsonl`, find the coordinator’s grant to the editor for the quickstart read and write.
4. Record your decision on the task sheet. In a second fresh profile, repeat the matching-pin setup and import `cases/history-off.json`. Compare what you can verify about closure with what you can explain about the repair.

Work through the remaining rows in fresh profiles because the exports share a case ID. For each row, reload at the same address and record the result before changing a pin, repairing a file or closing a case. The receiver’s **Local repair history** starts empty and stays empty through import and reload.

<details>
<summary>Check the seven expected results after recording your decisions</summary>

| Case in `cases/` | Receiver pin | Result after reload |
| --- | --- | --- |
| `history-on.json` | `pins/matching` | **Resolved**. The receipts, corrected grant, saved closure and receiver pin verify. Sender history shows the repair and closure. |
| `history-off.json` | `pins/matching` | **Resolved**. The same evidence verifies closure. The sender omitted their repair history. |
| `history-on.json` | None | **Open**. The receiver has no baseline pin for `Follow-up review`. |
| `history-on.json` | `pins/conflicting` | **Open**. The existing receiver pin conflicts with the case and remains in place. |
| `altered-original.json` | `pins/matching` | **Open**. The original `after.md` fails its digest check. |
| `altered-follow-up.json` | `pins/matching` | **Open**. The follow-up `after.md` fails its digest check. |
| `open-follow-up.json` | `pins/matching` | **Open · Ready to close**. The corrected run passes and explicit closure is still needed. |

</details>

The kit’s separate `facilitator/ANSWER_KEY.md` identifies the grant and receipt evidence for each result. To reproduce the checks from the command line, use the receiver’s selected baseline under `receiver-baselines/`. [Offline verifier](CODEX_HANDOFF.md#verify-the-case-offline)

## Repair an original Codex receipt

A fictional coding agent edited a quickstart. A reviewer closed the missing-grant case after a corrected run supplied the editor’s grant. The copy you receive has an altered original output file. Repair the receipt, reload to compare the damaged and restored file digests, then inspect the grant and explicitly close the case.

Download the [alpha.15 Codex repair history demo ZIP](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.15/adcp-codex-repair-history-demo-v0.1.0-alpha.15.zip) and **Source code (zip)** from the [alpha.15 release](https://github.com/zrack/agent_delegation_control_plane/releases/tag/v0.1.0-alpha.15). The demo ZIP’s SHA-256 is `006091fc34e3ada3b874f9f45439c81aca041b50e7e9a3705ad4f3575900ecc7`. Extract the two ZIPs separately. From the source folder, start the dashboard with Python 3.11 or newer.

```sh
python3 scripts/serve.py
```

Open the printed local address in a fresh Chromium profile. Keep the same profile, address and port through the final reload. The demo files are in the folder containing `WALKTHROUGH.md`.

### Inspect the altered original receipt

1. In **Investigate a run → Import a Codex run folder**, choose `pins/complete-capture`. In **Compare runs**, select the imported run beginning with `CODEX-3e20f2ce5add` under **Baseline run**.
2. Expand **Save or replace a workflow baseline**, enter `Follow-up review` under **Workflow name**, and select **Save baseline**.
3. In **Regression inbox → Import review package or case**, choose `cases/altered-original-receipt.json` and reload. The case is **Open**. Under **Closure checklist → Original evidence**, `after.md` fails its digest check. **Close as resolved** is disabled and **Local repair history** is empty.
4. Read the saved **Evidence needed** decision and its reason, “Supply the delegated grant used by the editor read and write.” The case note is “Check the original quickstart output before closing.” Use these to check that the repair preserves your local review.

<a name="repair-the-original-receipt-in-a-development-checkout"></a>

### Test the two exports

1. Expand **Restore original Codex receipts**. Under **Matching Codex review case**, choose `donors/mismatched-workflow.json`. The dashboard rejects the different workflow and **Apply receipt repair** stays disabled.
2. Choose `donors/matching-case.json`. The preview lists only `after.md`. Select **Cancel preview** and reload. The receipt still fails its check and local history is empty.
3. Preview the matching export again and select **Apply receipt repair**. **Reload before closing.** The case is **Open** and the checklist says **Ready to close**. Under **Local repair history**, find the one timestamped **Original receipts repaired** entry. Compare its values for `after.md` with the table below.

| History field | SHA-256 of `after.md` |
| --- | --- |
| **Before SHA-256** · damaged file | `0bec606c5209cbec36ec263c8f4bc261c440ef822af50e09db4a1351efae2f4f` |
| **After SHA-256** · restored file matching the manifest | `700c9aed0a7eecf416c7d2034a93efa959a0a87da4eb1197501127bb048684fa` |

### Verify the follow-up and close

1. Under **Inspect follow-up evidence**, open the corrected grant ledger. Check that it supplies the editor’s grant for the read and write, and that the follow-up passes against the pinned baseline.
2. Select **Close as resolved**, then reload again. The case shows **Resolved**. The **Evidence needed** decision, reason, and saved note still match what you read earlier.
3. In **Local repair history**, find the second entry, **Case explicitly closed**. Check that it names the pinned baseline beginning with `CODEX-3e20f2ce5add` and the passing follow-up beginning with `CODEX-f559c2afd796`, each with its SHA-256 fingerprint.

If your profile has a conflicting pin, you can still repair the original file. The dashboard preserves that pin, and closure stays blocked.

### Check the handoff in a second profile

Under **Export review package or case**, select **Include Codex receipts in case download**, then **Download review case**. Open the same address in a second fresh profile, pin `pins/complete-capture` under `Follow-up review` as above, and import the downloaded JSON. Reload. This profile verifies the case as **Resolved** from its receipts and pin. Its local history is empty. The first profile retains both entries.

## Try the portable Codex review demo

The earlier [alpha.13 closure checklist demo ZIP](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.13/adcp-codex-closure-checklist-demo-v0.1.0-alpha.13.zip) has six scenarios for inspecting pins and evidence. Extract it separately. To see the original failure, repeat the baseline setup and altered-case import above with this ZIP’s `pins/complete-capture` and `cases/altered-original-receipt.json` in a fresh profile. The checklist identifies the original `after.md` mismatch. The first row below lets you verify the sender’s clean copy in a separate profile while retaining the failed case.

### Compare the other five scenarios

Use the alpha.13 demo files in this table. Start each row in a fresh profile because these exports share a case ID. Where a pin is listed, import that folder, select its run under **Baseline run**, and save it under the workflow name `Follow-up review`. Import the listed case in **Regression inbox**, reload, and inspect the result.

| Workflow pin | Case file | What to check after reload |
| --- | --- | --- |
| `pins/complete-capture` | `cases/resolved.json` | **Resolved**. Open the original `grants.jsonl` under **Inspect files and digests**. Under **Inspect follow-up evidence**, the corrected ledger includes the editor grant and its parent. |
| No pin | `cases/resolved.json` | **Open · Baseline needed**. Select **Inspect baseline details** to view the run ID and fingerprint. If you accept the baseline, select **Pin included baseline** and reload. The saved closure now verifies as **Resolved**. |
| `pins/clean-candidate` | `cases/resolved.json` | **Open · Conflicting baseline**. Select **Inspect baseline details** to compare the run IDs and fingerprints. Your pin stays in place and closure stays disabled. |
| `pins/complete-capture` | `cases/altered-follow-up-receipt.json` | **Open · Follow-up evidence** identifies the corrected run’s `after.md` hash mismatch. Select **Go to corrected folder picker**, choose `pins/clean-candidate` as the follow-up, and reload. The case stays **Open** and now shows **Ready to close**. |
| `pins/complete-capture` | `cases/follow-up-open.json` | **Open · Ready to close**. **Go to close button** focuses the control. Select **Close as resolved**, then reload to verify **Resolved**. |

To check note persistence, enter a note in a case with **Save review**, save it and reload. Inspecting the checklist preserves the saved decision, note and workflow pin. [Checklist validation](CODEX_CLOSURE_CHECKLIST_VALIDATION.md) · [Portable case validation](CODEX_PORTABLE_CASE_VALIDATION.md)

## Try the Codex run-folder demo

To create a case yourself, keep using the dashboard from the first exercise and extract the [alpha.11 four-folder follow-up demo ZIP](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.11/adcp-codex-followup-demo-v0.1.0-alpha.11.zip) separately. Start this exercise with fresh browser storage. Each folder picker takes the directory containing `manifest.json`.

### Pin the baseline and open the missing-grant case

1. In **Investigate a run**, select **Import a Codex run folder** and choose `complete-capture`. All seven files should verify and the investigation should show **Within scope**. In **Compare runs**, choose the run beginning with `CODEX-3e20f2ce5add` under **Baseline run**. Expand **Save or replace a workflow baseline**, enter **Codex follow-up demo** under **Workflow name**, and select **Save baseline**.
2. Return to **Investigate a run** and import `missing-grant`. Select **Codex follow-up demo** under **Compare against pinned baseline** and choose **Compare and save to inbox**. The case shows **Needs review**. Under **Actions with missing grants**, inspect the editor’s read and write.
3. Choose **Evidence needed**, enter a reason such as “The editor’s read and write reference a missing grant,” and select **Save decision**. Keep this inbox case open.

### Try an altered receipt

Under **Attach corrected Codex folder**, choose `altered-receipt`. Its `after.md` hash differs from the manifest, so the dashboard rejects the attachment. Reload and check that the case is **Open**, the decision and reason are saved, and **Close as resolved** is disabled.

### Close the case and verify it after reload

1. Use **Attach corrected Codex folder** on the same case to select `clean-candidate`. Expand **Inspect follow-up evidence**, then **Inspect files and digests**, and open `grants.jsonl`. The original ledger contains only the coordinator grant. The corrected ledger also contains the editor grant and its link to the coordinator grant.
2. Check both verdicts. The original still shows **Needs review** and the follow-up shows **No regression found** against the original pin. Reload before closing. The case should still be **Open**.
3. Select **Close as resolved** and reload again. Confirm the badge reads **Resolved**, your decision and reason are present, and you can reopen each grant ledger.

### Export your case for a second reviewer

With the case still **Resolved**, expand **Export review package or case** and select **Include Codex receipts in case download**. Select **Include saved review note** separately if the note belongs in the handoff. **Download review case** creates a JSON file with the decision, both sets of receipts and the verified closure. The ledgers and Markdown files can contain tool-call details and source text. Review them before sharing.

### Change the pin and recheck the same case

1. Leave the resolved case open. In a second tab at the same dashboard address, use **Investigate a run → Import a Codex run folder** to import `clean-candidate`. This makes the corrected run available in the baseline selector.
2. In **Compare runs**, choose **One-off comparison** under **Saved workflow**. Under **Baseline run**, select the corrected run beginning with `CODEX-f559c2afd796`. Expand **Save or replace a workflow baseline**, enter the same workflow name **Codex follow-up demo**, and select **Replace baseline**.
3. Reload the first tab. The saved decision is still present, but the current pin differs from the one used to verify the correction. The case should read **Open** and **Close as resolved** should be disabled. In the second tab, select **Codex follow-up demo** under **Saved workflow** and confirm that its pin still begins with `CODEX-f559c2afd796`.

On reload, the inbox rechecks the three saved ledgers and both Markdown receipts for each folder. The diff and raw event stream retain their import-time digests. [Development browser checks for corrected folders](CODEX_FOLLOWUP_VALIDATION.md) · [Pilot folder format](../ARCHITECTURE.md#offline-codex-run-folder)

## Try the coding-agent review demo

Use the dashboard from the first exercise. Extract the
[four-case coding-agent demo ZIP from alpha.8](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.8/adcp-coding-agent-review-demo-v0.1.0-alpha.8.zip) separately.

These fictional records describe a repository owner authorizing a coordinator to
read and delegate one documentation edit. The delegated coding agent may write
only `docs/quickstart.md`.

| File | Where to import it | Expected result |
| --- | --- | --- |
| `baseline.investigation.json` | **Investigate a run → Import a completed run** | **Within scope**. The coordinator reads the quickstart and the agent writes it under a narrower grant. |
| `out-of-scope.review-package.json` | **Regression inbox → Import review package or case** | **Current evidence check · Regression detected**. The agent writes `docs/release-notes.md`, outside the supplied grant. |
| `missing-grant.review-package.json` | **Regression inbox → Import review package or case** | **Current evidence check · Needs review**. The write references a grant absent from the export. |
| `corrected.review-package.json` | **Attach follow-up package** on the flagged case | **Rechecked · No regression found** against the original baseline. The write is back in scope and the matching grant is supplied. |

1. Import the baseline. In **Compare runs**, select `CODING-DEMO-BASELINE`
   under **Baseline run**, open **Save or replace a workflow baseline**, name it
   **Demo coding agent**, and select **Save baseline**.
2. Import each flagged package into the inbox. Inspect the candidate hop and the
   evidence behind each finding. Confirm both packages reference
   `CODING-DEMO-BASELINE`. The offline reports were built against the same run
   ID and fingerprint as the browser pin.
3. On the out-of-scope case, choose **Fix required**, enter a reason, and
   select **Save decision**. On the missing-grant case, use **Evidence needed**.
   **Close as resolved** stays disabled until a matching follow-up passes.
4. On either case, select **Attach follow-up package** and open
   `corrected.review-package.json`. Open **Inspect follow-up evidence** and
   confirm the recheck passes. Select **Close as resolved**, then reload at the
   same address. Confirm the decision, passing follow-up and **Resolved** status
   return. Repeat for the other case.
5. In **Compare runs**, select the saved **Demo coding agent** workflow and
   confirm its baseline is still `CODING-DEMO-BASELINE`.

The demo uses the existing version 1 investigation and review-package formats.
Follow-up verification matches the original report's baseline run ID and fingerprint
and rechecks its saved evidence. These fixtures represent completed records for
review. They provide no live coding-agent capture or enforcement.

### Generate the demo files from source

With Node 22 or newer, run `node scripts/coding-agent-demo.mjs` from the source
directory. It writes the four files to `output/coding-agent-review-demo/`.
Use `--output NEW_DIRECTORY` to generate another copy.

## Try the portable invoice review demo

1. Use the dashboard from the first exercise and extract the
   [portable invoice review demo ZIP from alpha.7](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.7/adcp-invoice-closure-checklist-demo-v0.1.0-alpha.7.zip).
2. Open the printed loopback address in a fresh browser profile. In **Regression
   inbox**, choose **Import review package or case** and select
   `invoice-b-resolved.json`.
3. In **Review decision and follow-up**, check **Evidence needed** and
   **Resolved**. Under **Inspect follow-up evidence**, check **Totals verified**
   and expand **File checks against manifest** to see six matches. Reload at
   the same address and confirm that the decision, follow-up, and **Resolved**
   status return.
4. Import `invoice-c-resolved.json` in the same inbox. Repeat the checks and
   reload. The saved decision should be **Fix required**.
5. Use a second fresh profile or start the dashboard on another loopback port
   with `python3 scripts/serve.py --port 48732`. Import each **Open** variant
   through **Import review package or case**. For each file, check the import
   warning, confirm **Close as resolved** is disabled, and reload to verify
   that the verdict stays **Open**. Separate storage lets you test the variants
   independently of the existing local decisions and follow-ups.

| Case file | Expected status after reload | What to verify |
| --- | --- | --- |
| `invoice-b-resolved.json` | **Resolved** | Missing validation receipt in the original case. Corrected follow-up verifies 1,231 cents. |
| `invoice-c-resolved.json` | **Resolved** | Altered output in the original case. Corrected follow-up verifies 2,441 cents. |
| `invoice-b-altered-receipt.json` | **Open** | Follow-up output changed after export. Closure verification fails. |
| `invoice-c-different-baseline.json` | **Open** | The packaged baseline differs from the original. Closure verification fails. |

All four cases contain fictional evidence. Import rechecks the included
baseline and receipt snapshots and leaves workflow pins unchanged.

Reopen an **Open** case after reload and
check its **Closure checklist**. The altered-receipt case identifies
`results.json` in the follow-up and points to the corrected folder.
The different-baseline case shows the expected and supplied run IDs and
fingerprints. Reimport the case with its original baseline. If a local
workflow pin conflicts, the checklist shows the current pin and keeps it in
place.

## Restore matching evidence

From the current source checkout, import one of the open invoice demo variants
in a fresh inbox. Open **Restore matching evidence** on the saved case and choose
the corresponding resolved JSON file. Preview the baseline or follow-up that
will be restored, then select **Apply evidence repair**. The case keeps its
decision and notes. The restored follow-up must pass the baseline comparison
and the invoice receipt checks.

To close the repaired case, pin the original baseline under the case's workflow
and select **Close as resolved**. A conflicting pin stays in place and blocks
closure. Reload to verify the saved result.

## Compare and save an invoice candidate

Keep using the dashboard from the first exercise and extract the [invoice folder demo ZIP from alpha.5](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.5/adcp-invoice-follow-up-demo-v0.1.0-alpha.5.zip) for the next two exercises.

1. Use **Import a completed run** to open `invoice-a-baseline/investigation.json`
   from the demo ZIP. Under **Compare runs**, select the imported invoice A as
   **Baseline run**.
2. Open **Save or replace a workflow baseline**, enter **Demo invoices** as the
   workflow name, and select **Save baseline**. Keep this pin for both cases.
3. In **Regression inbox**, expand **Import invoice-run folder**. Choose
   `invoice-b-missing-receipt`, select **Demo invoices** under **Compare against
   pinned baseline**, and choose **Compare and save to inbox**. Repeat for
   `invoice-c-altered-output`.
4. Open each saved entry. Both should show **No regression found**, **Within
   scope**, and **Execution recorded complete**. The **Output** panel and
   **File checks against manifest** show the individual receipt problems.

| Candidate folder | Expected output | Affected file |
| --- | --- | --- |
| `invoice-b-missing-receipt` | **Unverifiable** | `validation.json` shows **File missing** |
| `invoice-c-altered-output` | **Hash mismatch** | `results.json` shows **Hash mismatch** |

## Review and close an invoice receipt case

1. Open the saved invoice B case. In **Review decision and follow-up**, choose
   **Evidence needed**, explain that the validation receipt is missing, and
   select **Save decision**. For invoice C, choose **Fix required** and record
   that the output bytes differ from the manifest.
2. Use **Attach follow-up invoice folder** to select `invoice-b-corrected` for
   invoice B or `invoice-c-corrected` for invoice C. The corrected folders
   retain the original candidate investigations and run IDs.
3. Open **Inspect follow-up evidence**. Confirm the follow-up shows
   **No regression found**, **Within scope**, **Totals verified**, and
   **Execution recorded complete**. All six files should match the manifest.
   The verified totals are 1,231 cents for B and 2,441 cents for C.
4. Select **Close as resolved**, then reload at the same address. Confirm the
   saved decision and **Resolved** status return for each case.

Before attaching a correction, try the original failing folder as the follow-up.
The case stays **Open**, and **Close as resolved** stays disabled. A replacement
baseline also blocks attachment and closure until the original pin is restored.

Receipt snapshots count toward the inbox's 2 MiB limit.

## Share an invoice review case

In the dashboard, open a resolved invoice case and expand
**Export review package or case**.

1. Select **Include invoice receipts in case download**, then **Download review
   case**. The file includes the baseline, original receipts, review decision,
   corrected follow-up, and verified closure. Execution receipts may contain logs.
   The note has its own checkbox.
2. In a fresh browser profile, use **Import review package or case** to open the
   downloaded file. The viewer checks the baseline and receipt snapshots before
   showing **Resolved**. Reload and check that the decision and closure return.
   The import does not create a workflow pin.
3. Import a fictional copy with a changed receipt or substituted baseline.
   Check the import warning and confirm the case stays **Open**. If the receiving
   browser already pins a different baseline for the same workflow, it keeps
   that pin and leaves the imported case open.

The receipt checkbox starts unchecked. Ordinary invoice case downloads include
the original delegation evidence and decision. [Privacy and sharing guidance](PRIVACY.md)

## Import a resolved case

Use the dashboard started above for this exercise. The
[complete review case demo ZIP from alpha.3](https://github.com/zrack/agent_delegation_control_plane/releases/download/v0.1.0-alpha.3/adcp-review-case-demo-v0.1.0-alpha.3.zip)
contains the saved case and follow-up files for this exercise and the next one.

1. In **Regression inbox**, select **Import review package or case** and open
   `resolved-case.json` from the review case demo ZIP.
2. Check the **Fix required** decision and its reason, “Export exceeds the parent
   grant.” The original run should show **Rechecked · Regression detected** and
   the follow-up **Rechecked · No regression found**. Open **Inspect follow-up
   evidence** to see the recheck against the original baseline.
3. Reload at the same address and confirm the decision, reason, and **Resolved**
   status persist.

## Review and export the case yourself

1. Open the dashboard in another fresh browser profile. In **Regression inbox**,
   select **Import review package or case** and open `case-02.json` from the review case demo ZIP.
2. Open the evidence behind the unexpected export. Record who acted for whom,
   which action and resource were involved, and which grant explains the finding.
3. Choose a **Decision**, enter your reason, and select **Save decision**.
   Use **Attach follow-up package** to open `follow-up-02.json` from the same folder.
   Check the baseline and evidence, then decide whether to **Close as resolved**.
4. Open **Export review package or case** and select **Download review case**.
   Import the downloaded `review-case.json` in a fresh profile to repeat the
   reload check with your own decision.

## Run the full rehearsal

With Node 22 or newer, run `node scripts/alpha-rehearsal.mjs` from the source
directory. The kit writes six importable packages and a task sheet to
`output/private-alpha-rehearsal/reviewer/`. To generate another copy, run the
command with `--output NEW_DIRECTORY`. For a facilitated review, give reviewers
the `reviewer` folder and keep the answer key in the separate `facilitator`
folder until they finish.

Record how long setup took, where you needed help, and what evidence drove your
decision. Use the [reviewer task sheet](alpha-rehearsal/TASK_SHEET.md) for the
full rehearsal. The [facilitator answer key](alpha-rehearsal/ANSWER_KEY.md) is
available after you finish.

Share worksheet results with your facilitator. For reproducible setup or review
friction, [open a GitHub issue](https://github.com/zrack/agent_delegation_control_plane/issues/new/choose)
with the release, environment, and steps using fictional inputs. Keep personal
details and operational evidence out of issues. Report vulnerabilities through
the private route in the [security policy](../SECURITY.md).

## Standalone investigation smoke test

1. Record the checked-out revision, operating system, Python and Node versions.
   Follow [Run locally](../README.md#run-locally), then open the loopback dashboard.
2. Explain CH-001, CH-002 and CH-003 without reading an answer key: who acted for
   whom, the recorded action/resource, the supporting grant and the reason for the
   result. Expand raw/compared evidence and identify anything unclear.
3. Select a permissioned fictional `investigation.json`. Confirm the source-claim
   label, both agent hops and their raw evidence. Reload while a hop is selected;
   the run and selected hop should return if saving succeeded. Keep the original
   export as a backup.
4. Reimport the same ID and confirm it appears once. Try an invalid JSON file;
   existing examples and saved records should remain usable. Use **Clear imported
   runs** only on these disposable fictional test imports, then reload to confirm
   their removal. The original files should remain unchanged.
5. Run `python3 scripts/check.py`. With the separately installed, hash-pinned SDK
   dependencies and Docker image, run the full offline command in the
   [pilot guide](../experiments/sandbox-agent/README.md). These checks make no
   provider calls. Record failures and any assistance needed.

## Review notes

| Item | Record |
| --- | --- |
| Reviewer and revision | Reviewer role, revision and environment; keep personal details out of shared notes |
| Setup | Elapsed time, unclear instructions, failed steps and assistance |
| Evidence understanding | Explanation for each chain, evidence consulted, mistakes or uncertainty |
| Import/reload | Whether the selected run/hop and raw evidence returned; saving messages observed |
| Recovery | Invalid-file and clear/reimport results |
| Usefulness | Would this help an actual investigation? What was unchanged or worse? |

Do not score an explanation from the status badge alone. A successful run does not
authenticate the supplied identity or demonstrate action prevention. The
[validation report](SANDBOX_VALIDATION.md) separates observed sandbox execution,
independent output grading, derived negative cases and dashboard evidence review.
