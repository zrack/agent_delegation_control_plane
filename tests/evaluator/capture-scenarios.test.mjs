// The scenario key is compared with outcomes written here by hand from the workflow intake table.
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { prepare, scenarios } from '../../scripts/capture-scenarios.mjs';
import { validate } from '../../scripts/pilot-producer.mjs';

// docs/WORKFLOW_INTAKE_DECISION.md, "Inspect an edit-and-test capture".
const independent = {
  intact: { exit: 0, status: 'verified', has: [] },
  'missing-verifier-grant': { exit: 1, status: 'open', has: ['MISSING_VERIFIER_GRANT'] },
  'altered-receipt': { exit: 1, status: 'open', has: ['RECEIPT_HASH_MISMATCH'] },
  'altered-output': { exit: 1, status: 'open', has: ['OUTPUT_HASH_MISMATCH'] },
  'attempt-only': { exit: 1, status: 'open', has: ['NO_COMPLETED_VERIFICATION'] },
};

test('the five scenarios reproduce from a clean directory and match the intake table', t => {
  const work = mkdtempSync(join(tmpdir(), 'adcp-scenarios-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const key = prepare(join(work, 'a'));
  assert.deepEqual(prepare(join(work, 'b')), key);
  assert.throws(() => prepare(join(work, 'a')), /unused/);
  assert.deepEqual(key.map(row => row.id).sort(), Object.keys(independent).sort());
  assert.deepEqual(readdirSync(join(work, 'a', 'reviewer')).sort(), scenarios.map(item => 'scenario-' + item.number).sort());
  for (const row of key) {
    const want = independent[row.id];
    const checked = validate(join(work, 'a', 'reviewer', 'scenario-' + row.number, 'capture'));
    assert.deepEqual([checked.exit, checked.status], [want.exit, want.status], row.id);
    assert.deepEqual([row.exit, row.status], [want.exit, want.status], row.id);
    for (const code of want.has) assert.ok(checked.findings.includes(code), row.id + ' ' + code);
    if (!want.has.length) assert.deepEqual(checked.findings, []);
    // Only the capture reaches the reviewer, and no folder name gives the scenario away.
    assert.deepEqual(readdirSync(join(work, 'a', 'reviewer', 'scenario-' + row.number)), ['capture']);
    assert.doesNotMatch('scenario-' + row.number, new RegExp(row.id));
  }
  // A capture damaged after packaging no longer matches the validation its package recorded.
  const recorded = JSON.parse(readFileSync(join(work, 'a', 'facilitator', 'packages', 'altered-receipt', 'validation.json'), 'utf8'));
  assert.equal(recorded.status, 'verified');
  assert.equal(key.find(row => row.id === 'altered-receipt').packageExit, 0);
  // Each open scenario has a finding no other scenario has, so a reason can be told apart.
  const firsts = key.filter(row => row.exit === 1).map(row => independent[row.id].has[0]);
  for (const row of key.filter(item => item.exit === 1)) {
    assert.equal(key.filter(other => other.findings.includes(independent[row.id].has[0])).length, 1, row.id);
  }
  assert.equal(new Set(firsts).size, 4);
});
