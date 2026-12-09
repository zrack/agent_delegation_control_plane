import { importEditTestFolder } from './edit-test-import.mjs';

const authorityLabels = {
  'within-scope': 'Within scope', violation: 'Violation',
  unverifiable: 'Unverifiable', unassessed: 'Unassessed',
};
const receiptLabels = {
  verified: 'Verified', mismatch: 'Mismatch', missing: 'Missing',
  unverified: 'Unverified', 'not-applicable': 'No completed test to verify',
};
const statusLabels = {
  verified: 'Edit and test verified',
  open: 'Investigation open',
  'invalid-input': 'Could not inspect folder',
};

function element(tag, text) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  return node;
}

function fields(entries) {
  const list = element('dl');
  list.className = 'event-details';
  for (const [name, value] of entries) {
    const row = element('div');
    row.append(element('dt', name), element('dd', value ?? 'Unavailable'));
    list.append(row);
  }
  return list;
}

function panel(title) {
  const section = element('section');
  section.className = 'compare-run';
  section.append(element('h3', title));
  return section;
}

function stagePanel(title, stage) {
  const section = panel(title);
  if (!stage?.eventId && !stage?.attemptId) {
    section.append(element('p', 'No attempt or completed action was supplied for this stage.'));
    return section;
  }
  section.append(fields([
    ['Actor', stage.actor], ['Recorded action', stage.action], ['Target resource', stage.resource],
    ['Recorded outcome', stage.completed ? stage.outcome : 'No completed action recorded'],
    ['Started at', stage.startedAt], ['Completed at', stage.completedAt],
    ['Attempt ID', stage.attemptId], ['Action ID', stage.eventId],
    ...(title === 'Verifier' ? [['Depends on action', stage.dependsOnEventId]] : []),
    [title === 'Editor' ? 'Editor base revision' : 'Verifier revision', stage.revision],
  ]));
  section.append(element('h4', 'Supporting grant'), fields([
    ['Authority', authorityLabels[stage.authority]], ['Referenced grant', stage.grantId],
  ]));
  const grant = stage.grant;
  if (!grant) {
    section.append(element('p', 'The supplied records do not establish a matching grant.'));
    return section;
  }
  section.append(fields([
    ['Issuer', grant.issuer], ['Subject', grant.subject], ['Parent grant', grant.parentGrantId ?? 'Root grant'],
    ['Principal', grant.principal], ['Valid from', grant.validFrom], ['Expires at', grant.expiresAt],
    ['May delegate', grant.canDelegate ? 'Yes' : 'No'],
  ]));
  section.append(element('h4', 'Granted actions and resources'));
  const scopes = element('ul');
  for (const pair of grant.capabilities) scopes.append(element('li', `${pair.action} · ${pair.resource}`));
  section.append(scopes.childElementCount ? scopes : element('p', 'No capabilities recorded.'));
  return section;
}

function digestCheck(expected, actual) {
  if (!expected || !actual) return 'Unavailable';
  return expected === actual ? 'Match' : 'Mismatch';
}

function verdictReason(result) {
  if (result.status === 'verified') {
    return 'Both actions were within scope. The test passed on the edited revision, and the receipt and output digests match.';
  }
  const findings = result.diagnostics ?? [];
  // Show a failure against the action or receipt before a redundant outer-manifest warning.
  const issue = findings.find(item => !item.code.startsWith('MANIFEST_')) ?? findings[0];
  if (!issue) return 'Choose the extracted run folder containing setup.json and SHA256SUMS.';
  switch (issue.code) {
    case 'MISSING_VERIFIER_GRANT':
      return `The verifier references grant ${result.verifier.grantId}, which is missing from the supplied ledger.`;
    case 'NO_COMPLETED_VERIFICATION':
      return result.verifier.attemptId
        ? 'The verifier recorded a test attempt. A completed test action is required to check its receipt.'
        : 'The records contain no completed test action to link to a receipt.';
    case 'RECEIPT_HASH_MISMATCH':
      return 'test-receipt.json differs from the digest recorded by the completed test action.';
    case 'OUTPUT_HASH_MISMATCH':
      return `${issue.file} differs from the digest recorded in the test receipt.`;
    default:
      return [issue.file, issue.message].filter(Boolean).join(' · ');
  }
}

function verdictPanel(result, reason) {
  const section = element('header');
  section.className = 'edit-test-verdict';
  section.append(element('h2', statusLabels[result.status]), element('p', reason));
  if (result.runId) {
    const context = element('div');
    context.className = 'edit-test-context';
    const run = element('span', 'Run ');
    run.append(element('code', result.runId));
    const recorded = result.verifier.completed
      ? (result.verifier.outcome === 'passed' ? 'Passed' : 'Failed')
      : (result.verifier.attemptId ? 'Attempt only' : 'No test recorded');
    const test = element('span', 'Recorded test ');
    test.append(element('strong', recorded));
    context.append(run, test);
    section.append(context);
  }
  return section;
}

function checkCard(title, value, detail, tone) {
  const card = element('div');
  card.className = 'edit-test-check';
  card.dataset.tone = tone;
  card.append(element('h3', title), element('strong', value), element('p', detail));
  return card;
}

function authorityCard(title, stage) {
  const detail = stage.actor ? `${stage.actor} · grant ${stage.grantId}` : 'No action or attempt supplied';
  const tone = stage.authority === 'within-scope' ? 'good' : stage.authority === 'violation' ? 'bad' : 'unknown';
  return checkCard(title, authorityLabels[stage.authority], detail, tone);
}

function evidenceCards({ editor, verifier, receipt }) {
  const cards = element('div');
  cards.className = 'edit-test-checks';
  cards.append(authorityCard('Editor authority', editor), authorityCard('Verifier authority', verifier));
  if (receipt.status === 'not-applicable') {
    cards.append(checkCard('Receipt digest', 'Not assessed', 'No completed test', 'unknown'),
      checkCard('Output digests', 'Not assessed', 'No completed test', 'unknown'));
    return cards;
  }
  const check = digestCheck(receipt.expectedSha256, receipt.actualSha256);
  const tone = check === 'Match' ? 'good' : check === 'Mismatch' ? 'bad' : 'unknown';
  cards.append(checkCard('Receipt digest', check, 'test-receipt.json', tone));
  const outputs = receipt.outputs ?? [];
  if (!outputs.length) {
    cards.append(checkCard('Output digests', 'Not assessed', 'No readable output references', 'unknown'));
  } else {
    const matches = outputs.filter(output => digestCheck(output.expectedSha256, output.actualSha256) === 'Match').length;
    const mismatch = outputs.some(output => digestCheck(output.expectedSha256, output.actualSha256) === 'Mismatch');
    cards.append(checkCard('Output digests', `${matches} of ${outputs.length} match`, 'Compared with the test receipt',
      mismatch ? 'bad' : matches === outputs.length ? 'good' : 'unknown'));
  }
  return cards;
}

function receiptPanels(receipt, editor) {
  const section = panel('Test receipt');
  if (receipt.status === 'not-applicable') {
    section.append(fields([['Receipt check', receiptLabels[receipt.status]]]));
    return [section];
  }
  section.append(fields([
    ['Receipt', 'test-receipt.json'], ['Receipt check', receiptLabels[receipt.status]],
    ['Receipt digest', digestCheck(receipt.expectedSha256, receipt.actualSha256)],
    ['Expected SHA-256', receipt.expectedSha256], ['Computed SHA-256', receipt.actualSha256],
    ['Tested revision', receipt.testedRevision], ['Tested tree', receipt.tree],
    ['Edited source SHA-256', editor?.afterSha256], ['Tested source SHA-256', receipt.testedSourceSha256],
    ['Test file SHA-256', receipt.testSha256], ['Recorded test command', receipt.command?.join(' ')],
    ['Recorded test result', Number.isInteger(receipt.exitCode) ? (receipt.exitCode === 0 ? 'Passed' : 'Failed') : null],
    ['Recorded exit code', receipt.exitCode],
  ]));
  if (!receipt.outputs?.length) return [section];
  const outputs = panel('Test output digests');
  for (const output of receipt.outputs) {
    outputs.append(element('h4', output.file), fields([
      ['Digest check', digestCheck(output.expectedSha256, output.actualSha256)],
      ['Expected SHA-256', output.expectedSha256], ['Computed SHA-256', output.actualSha256],
    ]));
  }
  return [section, outputs];
}

function renderResult(container, result) {
  const reason = verdictReason(result);
  container.append(verdictPanel(result, reason));
  if (result.status !== 'invalid-input') container.append(evidenceCards(result));
  const detail = element('details');
  detail.className = 'edit-test-evidence';
  const count = result.diagnostics?.length ?? 0;
  const label = result.status === 'invalid-input' ? 'View diagnostics' : 'View grants, receipt and full digests';
  const summary = element('summary', label);
  if (count) summary.append(element('span', `${count} ${count === 1 ? 'finding' : 'findings'}`));
  detail.append(summary);
  if (result.diagnostics?.length) {
    const diagnostics = panel('Diagnostics');
    const list = element('ul');
    for (const { code, file, message } of result.diagnostics) {
      const item = element('li');
      item.append(element('code', [code, file].filter(Boolean).join(' · ')), ' ', message);
      list.append(item);
    }
    diagnostics.append(list);
    detail.append(diagnostics);
  }
  if (result.status !== 'invalid-input') {
    const stages = element('div');
    stages.className = 'compare-sides';
    stages.append(stagePanel('Editor', result.editor), stagePanel('Verifier', result.verifier));
    detail.append(stages);
    if (result.receipt) detail.append(...receiptPanels(result.receipt, result.editor));
  }
  if (detail.childElementCount > 1) container.append(detail);
  return `${statusLabels[result.status]}. ${reason}`;
}

export function connectEditTestInspector() {
  const picker = document.querySelector('#edit-test-folder');
  const status = document.querySelector('#edit-test-status');
  const results = document.querySelector('#edit-test-results');
  let selection = 0;
  if (!('webkitdirectory' in picker)) {
    picker.disabled = true;
    status.textContent = 'This browser does not support folder selection.';
    return;
  }
  picker.addEventListener('change', async () => {
    const current = ++selection;
    results.replaceChildren();
    delete results.dataset.status;
    status.classList.remove('sr-only');
    status.textContent = 'Checking the selected folder…';
    try {
      const pending = importEditTestFolder(picker.files);
      picker.value = '';
      const result = await pending;
      if (current !== selection) return;
      status.textContent = renderResult(results, result);
      results.dataset.status = result.status;
      status.classList.add('sr-only');
    } catch (error) {
      if (current !== selection) return;
      results.replaceChildren();
      const diagnostics = error?.code === 'INVALID_EDIT_TEST_INPUT' ? [error] : [];
      status.textContent = renderResult(results, { status: 'invalid-input', diagnostics });
      status.classList.add('sr-only');
      results.dataset.status = 'invalid-input';
    }
  });
}
