import { codexReceiptNames } from './codex-import.mjs';
import { regressionLabels } from './comparison.mjs';
import { reviewDecisions } from './review.mjs';

const headings = { resolved: 'Why this case closed', ready: 'Why this case is still open', blocked: 'Why this case is still open' };
const dispositions = { resolved: 'Verified resolved', ready: 'Ready to close', blocked: 'Open · blocked' };
const senderClosures = { recorded: 'Closure recorded for the exported decision and follow-up.',
  omitted: 'No closure recorded in this export.', invalid: 'The supplied closure could not be bound to this case.' };
const repairHistories = { reported: 'Sender history includes a repair.', 'no-repair': 'The supplied history includes no repair entry.',
  omitted: 'Repair history unavailable. This export omitted sender history.', invalid: 'The supplied sender history was invalid or did not match this case.' };
const pins = { matched: 'The workflow pin matches the recorded run ID and fingerprint.',
  conflict: 'The workflow pin points to a different baseline.', missing: 'This workflow has no pin in this browser.',
  unreadable: 'The saved workflow pins could not be read.' };
const receiptStates = { missing: 'missing', unlisted: 'missing manifest digest', mismatch: 'digest mismatch', invalid: 'unreadable' };
const stageNames = { original: 'Original', 'follow-up': 'Follow-up' };
const stageConsequences = { original: 'Closure requires the receiver to reproduce the original finding.',
  'follow-up': 'Closure requires a verified passing follow-up.' };
const stageSources = { original: 'Use Restore original Codex receipts with a portable copy of this case exported with receipts.',
  'follow-up': 'Attach the corrected Codex folder again with its manifest and retained files.' };

// A failed file keeps the name, status and both digests from its own stage's
// inspection entry. Nothing here reads an error string, a sender claim or a
// fixed filename, and an inspection filed under the other stage is ignored.
export function failedReceiptComparisons(inspections) {
  return Object.keys(stageNames).flatMap(stage => {
    const inspection = inspections?.[stage];
    if (inspection?.stage !== stage || !Array.isArray(inspection.checks)) return [];
    return inspection.checks.filter(check => check.status !== 'matched')
      .map(({ name, status, expected, actual }) => ({ stage, name, status, expected, actual }));
  });
}

// Only the selected case uses this presentation. All eligibility and receipt
// checks come from the regular recheck; sender data is a separate display column.
export function codexClosureExplanation({ item, original, followUp, closure, inspections = {}, decisionFingerprint, checklist = '', escape }) {
  if (!item.codex || !Object.hasOwn(headings, closure)) return '';
  const sender = item.senderRecord;
  const history = item.senderHistory?.entries ?? [];
  const absent = 'Unavailable from the saved handoff.';
  const code = value => '<code>' + escape(value) + '</code>';
  const detail = (label, value) => value ? '<details><summary>' + label + '</summary>' + code(value) + '</details>' : '';
  const runId = id => id ? detail('Run ' + escape(id.length > 20 ? id.slice(0, 18) + '…' : id), id) : '';
  const row = (label, reported, checked) => '<tr><th scope="row">' + label + '</th><td>' + reported + '</td><td>' + checked + '</td></tr>';
  const recordedResult = status => regressionLabels[status] ?? 'No recorded result.';
  const receiverResult = (check, inspection) => (check?.verdict ? recordedResult(check.verdict.status) : 'Comparison unavailable.')
    + runId(check?.codex?.chain.id ?? inspection?.runId);

  function receipts(check, inspection, error) {
    const checks = inspection?.checks;
    if (checks?.length) {
      const failed = checks.filter(file => file.status !== 'matched');
      const after = checks.find(file => file.name === 'after.md');
      return (checks.length - failed.length) + ' of ' + checks.length + ' retained receipts matched the manifest.'
        + failed.map(file => '<br>' + code(file.name) + ' · ' + escape(receiptStates[file.status] ?? 'unverifiable')).join('')
        + detail('Received after.md SHA-256', after?.actual);
    }
    if (check?.codex) return check.codex.verifiedFileCount + ' of ' + codexReceiptNames.length + ' retained receipts matched the manifest.'
      + detail('Received after.md SHA-256', check.codex.evidence.hashes['after.md']);
    return error ? 'Could not verify the receipts. ' + escape(error) : 'Receipt checks unavailable.';
  }

  // One disclosure per failed file. The expected value is the manifest entry and
  // the received value is the digest of the saved bytes, both for the same stage.
  function receiptComparison({ stage, name, status, expected, actual }) {
    const file = escape(name);
    const comparable = status === 'mismatch' && Boolean(expected && actual);
    const noDigest = 'The ' + stage + (status === 'unlisted' ? ' manifest lists no digest for this file.'
      : actual ? ' manifest entry for this file is not a SHA-256 digest.' : ' manifest has no usable SHA-256 digest for this file.');
    const noBytes = status === 'missing' ? 'The saved ' + stage + ' evidence has no bytes for this file.'
      : 'The saved ' + stage + ' bytes for this file could not be read.';
    let next;
    if (comparable) next = 'The saved bytes for ' + code(name) + ' differ from the ' + stage + ' manifest. ' + stageConsequences[stage];
    else if (!actual) {
      next = 'Supply the retained ' + code(name) + ' from the ' + stage + ' run. '
        + (expected ? 'Its SHA-256 must equal the expected value.' : 'Include the manifest that lists its SHA-256.');
    } else next = 'Supply the ' + stage + ' manifest that lists a SHA-256 for ' + code(name) + '. A received digest cannot verify itself.';
    if (!comparable) next += ' ' + stageSources[stage] + ' ' + stageConsequences[stage];
    const value = (label, digest, unavailable) => '<div><dt>' + label + '</dt><dd>' + (digest ? code(digest) : 'Unavailable. ' + unavailable) + '</dd></div>';
    return `<details class="receipt-comparison" data-receipt-stage="${stage}" data-receipt-file="${file}" data-receipt-status="${escape(status)}">
      <summary>${comparable ? 'Compare ' + stage + ' ' + file + ' digests' : 'What to supply for ' + stage + ' ' + file}</summary>
      <div role="group" aria-label="${stageNames[stage]} ${file} SHA-256 values"><dl class="receipt-digests">
        ${value('Expected SHA-256 · ' + stage + ' manifest', expected, noDigest)}
        ${value('Received SHA-256 · saved ' + stage + ' bytes', actual, noBytes)}
      </dl></div>
      <p>${next}</p>
    </details>`;
  }
  const failedReceipts = failedReceiptComparisons(inspections).map(receiptComparison).join('');

  const senderDisposition = sender ? senderClosures[sender.closure] : history.some(entry => entry.kind === 'closure')
    ? 'Sender history lists a closure event. The exported closure record is unavailable.' : absent;
  let binding = '';
  if (sender?.resolution && followUp.closureFingerprint) {
    binding = sender.closure === 'recorded' && sender.resolution === followUp.closureFingerprint
      ? '<br>The closure fingerprint matches the sender record.' : '<br>The exported closure does not bind the current decision and follow-up.';
  }
  const historySummary = repairHistories[sender?.repairHistory] ?? 'Repair history unavailable for this handoff.';
  const decisionChanged = sender?.decisionFingerprint && decisionFingerprint && sender.decisionFingerprint !== decisionFingerprint;
  const decision = item.decision ? reviewDecisions[item.decision.kind] + (decisionChanged ? '<br>The decision or its reason has changed.' : '')
    + detail('Saved decision SHA-256', decisionFingerprint) : 'No saved decision.';
  const missingGrants = [...new Set((original.candidateResult?.findings ?? [])
    .filter(finding => finding.code === 'GRANT_MISSING').map(finding => finding.grantId))];
  const firstMissing = missingGrants[0];
  const followUpCheck = followUp.assessment;
  let originalFinding = receiverResult(original, inspections.original);
  if (firstMissing) originalFinding += '<br>Missing grant ' + code(firstMissing);
  let correction = item.followUp ? receiverResult(followUpCheck, inspections['follow-up']) : 'No follow-up attached.';
  if (sender?.followUp && item.followUp && sender.followUp.id !== item.followUp.id) correction += ' The saved follow-up differs from the exported one.';
  if (followUp.incompatible) correction += ' This follow-up could not be paired with the verified original.';
  else if (followUpCheck?.verdict?.status === 'pass' && firstMissing && followUpCheck.codex?.chain.grants.some(grant => grant.id === firstMissing)) {
    correction += '<br>Supplies grant ' + code(firstMissing);
  }
  const pin = followUp.pinState;
  const pinDetails = pin?.status === 'conflict' ? detail('Pinned run ID', pin.pin?.runId) + detail('Pinned SHA-256', pin.pin?.fingerprint) : '';
  const reportedReceipt = hash => 'Manifest supplied for five retained receipts.' + detail('Expected after.md SHA-256', hash);
  const summary = closure === 'resolved' ? 'This browser reproduced the original finding and a passing correction against the same baseline. The saved closure binds the decision to that follow-up, and the workflow pin matches.'
    : closure === 'ready' ? 'The original finding and passing correction verify against the matching pin. An explicit closure is still needed.'
      : original.error ? 'The original evidence failed verification. ' + escape(original.error)
        : followUp.error ? 'The corrected evidence failed verification. ' + escape(followUp.error.replace(/^Follow-up Codex evidence: /, ''))
          : pins[pin?.status] && pin.status !== 'matched' ? pins[pin.status] : 'One or more closure checks still need attention.';
  return `<section class="closure-explanation" data-closure="${closure}" aria-labelledby="codex-closure-explanation-title">
    <div class="closure-explanation-heading"><h3 id="codex-closure-explanation-title">${headings[closure]}</h3>
      <span class="badge ${closure === 'resolved' ? 'valid' : 'unknown'}">${dispositions[closure]}</span></div>
    <p>${summary}</p>
    ${failedReceipts ? '<div class="receipt-comparisons">' + failedReceipts + '</div>' : ''}
    <div class="closure-comparison-wrap"><table class="closure-comparison" aria-label="Sender record and receiver recheck">
    <thead><tr><th scope="col">Check</th><th scope="col">Sender record</th><th scope="col">Receiver recheck</th></tr></thead>
    <tbody>
      ${row('Closure', senderDisposition + detail('Recorded closure SHA-256', sender?.resolution) + '<br>' + historySummary,
        dispositions[closure] + binding + detail('Recomputed closure SHA-256', followUp.closureFingerprint))}
      ${row('Review decision', sender ? reviewDecisions[sender.decision] + detail('Exported decision SHA-256', sender.decisionFingerprint) : absent, decision)}
      ${row('Baseline', sender ? escape(item.codex.workflow) + detail('Case run ID', item.report.baselineId) + detail('Case SHA-256', item.report.baselineFingerprint) : absent,
        (pins[pin?.status] ?? 'Pin check unavailable.') + pinDetails)}
      ${row('Original comparison', sender ? recordedResult(item.report.status) + runId(item.report.candidateId) : absent, originalFinding)}
      ${row('Original receipts', sender ? reportedReceipt(sender.output) : absent, receipts(original, inspections.original, original.error))}
      ${row('Follow-up comparison', sender?.followUp ? recordedResult(sender.followUp.status) + runId(sender.followUp.runId) : sender ? 'No follow-up supplied.' : absent, correction)}
      ${row('Follow-up receipts', sender?.followUp ? reportedReceipt(sender.followUp.output) : sender ? 'No follow-up supplied.' : absent,
        item.followUp ? receipts(followUpCheck, inspections['follow-up'], followUp.error) : 'No follow-up attached.')}
    </tbody></table></div>
    ${checklist}
  </section>`;
}
