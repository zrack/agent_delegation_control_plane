import assert from 'node:assert/strict';
import { test } from 'node:test';
import { join } from 'node:path';
import { browserSession, expand, profile, work } from './dashboard.mjs';
import { editTestFiles, expectedOutput, expectedRevision, privateMarker, writeFolder } from '../fixtures/edit-test.mjs';

// Independently specified from the edit-and-test walkthrough. A passing action alone
// cannot establish authority, verify the receipt bytes, or verify the output bytes.
const cases = [
  { scenario: 'passing', state: 'verified', why: /test passed on the edited revision/i,
    test: 'Passed', verifier: 'Within scope', receipt: 'Match', outputs: '2 of 2 match' },
  { scenario: 'missing-grant', state: 'open', why: /grant verify.*missing/i, code: 'MISSING_VERIFIER_GRANT',
    test: 'Passed', verifier: 'Unverifiable', receipt: 'Match', outputs: '2 of 2 match' },
  { scenario: 'altered-receipt', state: 'open', why: /test-receipt\.json.*completed test action/i, code: 'RECEIPT_HASH_MISMATCH',
    test: 'Passed', verifier: 'Within scope', receipt: 'Mismatch', outputs: '2 of 2 match' },
  { scenario: 'altered-output', state: 'open', why: /test-stderr\.txt.*test receipt/i, code: 'OUTPUT_HASH_MISMATCH',
    test: 'Passed', verifier: 'Within scope', receipt: 'Match', outputs: '1 of 2 match' },
  { scenario: 'attempt-only', state: 'open', why: /attempt.*completed test action/i, code: 'NO_COMPLETED_VERIFICATION',
    test: 'Attempt only', verifier: 'Within scope', receipt: 'Not assessed', outputs: 'Not assessed' },
  { scenario: 'failed-test', state: 'open', why: /failing test/i, code: 'TEST_FAILED',
    test: 'Failed', verifier: 'Within scope', receipt: 'Match', outputs: '2 of 2 match' },
];

test('review the outcome, two grants, receipt and outputs when switching captures', async t => {
  const page = await profile(await browserSession(t), t);
  await expand(page, 'Inspect an edit-and-test folder');
  const input = page.getByLabel('Edit-and-test run folder', { exact: true });
  const results = page.locator('#edit-test-results');
  const verdict = results.locator('.edit-test-verdict');
  const detail = results.locator('.edit-test-evidence');
  const card = title => results.locator('.edit-test-check').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
  const panel = title => detail.locator('section').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
  const field = (area, label) => area.getByText(label, { exact: true }).locator('xpath=following-sibling::dd[1]');

  for (const expected of cases) {
    await t.test(expected.scenario, async () => {
      const files = editTestFiles(expected.scenario);
      const directory = await writeFolder(join(work, 'edit-test-ui', expected.scenario), files);
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), input.click()]);
      await chooser.setFiles(directory);
      await page.locator(`#edit-test-results[data-status="${expected.state}"]`).waitFor();
      const heading = expected.state === 'verified' ? 'Edit and test verified' : 'Investigation open';
      assert.equal(await verdict.getByRole('heading').innerText(), heading);
      assert.match(await verdict.locator('p').innerText(), expected.why);
      assert.equal(await verdict.locator('.edit-test-context strong').innerText(), expected.test);
      assert.equal(await detail.getAttribute('open'), null, 'Switching folders must reset the disclosure');
      const check = title => card(title).locator('strong').innerText();
      assert.deepEqual(await Promise.all(['Editor authority', 'Verifier authority', 'Receipt digest', 'Output digests'].map(check)),
        ['Within scope', expected.verifier, expected.receipt, expected.outputs]);
      assert.equal(await results.getByRole('heading', { name: 'Test receipt', exact: true }).isVisible(), false);
      const toggle = detail.locator('summary');
      await toggle.focus();
      await toggle.press('Enter');
      if (expected.code) assert.match(await panel('Diagnostics').innerText(), new RegExp(expected.code));
      const editor = panel('Editor'), verifier = panel('Verifier'), receipt = panel('Test receipt');
      assert.equal(await field(editor, 'Subject').innerText(), 'demo-editor');
      assert.equal(await field(editor, 'Authority').innerText(), 'Within scope');
      if (expected.scenario === 'passing') {
        assert.equal(await field(verifier, 'Subject').innerText(), 'demo-tester');
        assert.equal(await field(verifier, 'Parent grant').innerText(), 'root');
        assert.equal(await field(verifier, 'Issuer').innerText(), 'demo-coordinator');
        assert.equal(await field(receipt, 'Tested revision').innerText(), expectedRevision);
        assert.equal(await field(receipt, 'Recorded test command').innerText(), 'python3 -I -B -m unittest discover -s tests -v');
        assert.equal(await field(receipt, 'Recorded exit code').innerText(), '0');
        assert.ok((await panel('Test output digests').innerText()).includes(expectedOutput));
      } else if (expected.scenario === 'missing-grant') {
        assert.equal(await field(verifier, 'Authority').innerText(), 'Unverifiable');
        assert.equal(await field(receipt, 'Receipt check').innerText(), 'Verified');
      } else if (expected.scenario === 'attempt-only') {
        assert.equal(await field(verifier, 'Recorded outcome').innerText(), 'No completed action recorded');
        assert.equal(await field(receipt, 'Receipt check').innerText(), 'No completed test to verify');
        assert.equal(await panel('Test output digests').count(), 0);
      } else if (expected.scenario === 'failed-test') {
        assert.equal(await field(receipt, 'Recorded exit code').innerText(), '1');
        assert.equal(await field(receipt, 'Receipt check').innerText(), 'Verified');
      } else {
        assert.equal(await field(receipt, 'Receipt check').innerText(), 'Mismatch');
      }
      assert.ok(!(await results.textContent()).includes(privateMarker));
    });
  }

  await t.test('invalid folder clears the previous evidence and identifies the missing file', async () => {
    await input.setInputFiles(await writeFolder(join(work, 'edit-test-ui', 'invalid'), { 'setup.json': '{' }));
    await page.locator('#edit-test-results[data-status="invalid-input"]').waitFor();
    assert.equal(await verdict.getByRole('heading').innerText(), 'Could not inspect folder');
    assert.match(await verdict.locator('p').innerText(), /SHA256SUMS.*missing/i);
    assert.equal(await results.locator('.edit-test-check').count(), 0);
    assert.ok(!(await results.textContent()).includes(expectedRevision));
    await detail.locator('summary').click();
    assert.match(await panel('Diagnostics').innerText(), /INVALID_EDIT_TEST_INPUT/);
    await page.reload();
    assert.equal(await results.textContent(), '');
  });
});
