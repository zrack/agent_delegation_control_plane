// The export is checked against sources it did not write: the facilitator's reference captures, the producer scorer
// that reads cited raw lines, and the validator.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { prepare, referenceCapture, score, validate } from '../../scripts/pilot-producer.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const script = join(root, 'scripts/export-orchestrator.mjs');
const log = 'orchestrator/run-log.ndjson', ledger = 'orchestrator/grants.yaml';

function kit(t) {
  const work = mkdtempSync(join(tmpdir(), 'adcp-export-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  prepare(join(work, 'kit'));
  return { work, raw: name => join(work, 'kit', 'producer-' + name, 'raw') };
}
function run(records, output) {
  const result = spawnSync('node', [script, '--records', records, '--output', output], { encoding: 'utf8' });
  return { exit: result.status, out: result.stdout, err: result.stderr };
}
const edit = (records, file, change) => writeFileSync(join(records, file), change(readFileSync(join(records, file), 'utf8')));
const rows = path => readFileSync(path, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
const logLines = (records, change) => edit(records, log, text => change(text.trim().split('\n').map(line => JSON.parse(line))).map(row => JSON.stringify(row) + '\n').join(''));

for (const name of ['harbor', 'tandem']) {
  test(`${name}: the export equals the facilitator's reference, cites its sources and repeats exactly`, t => {
    const { work, raw } = kit(t);
    const first = run(raw(name), join(work, 'first'));
    assert.equal(first.exit, 0, first.err);
    const reference = referenceCapture(name);
    assert.deepEqual(readdirSync(join(work, 'first', 'capture')).sort(), Object.keys(reference).sort());
    for (const [file, bytes] of Object.entries(reference)) assert.deepEqual(readFileSync(join(work, 'first', 'capture', file)), Buffer.from(bytes), file);
    assert.deepEqual(validate(join(work, 'first', 'capture')), { exit: 0, status: 'verified', findings: [] });
    // The scorer reads the raw lines each record cites and compares authority and revisions with the reference.
    const report = score(join(work, 'kit'), name, join(work, 'first'));
    for (const key of ['handWrittenRecords', 'fabricatedAuthority', 'misrecordedRevisions', 'fieldMapDisagreements']) assert.deepEqual(report[key], [], key);
    assert.equal(report.matchesExpected, true);
    assert.equal(run(raw(name), join(work, 'second')).exit, 0);
    for (const file of ['source-map.json', 'field-map.json', 'capture/SHA256SUMS']) {
      assert.deepEqual(readFileSync(join(work, 'second', file)), readFileSync(join(work, 'first', file)), file);
    }
    const again = run(raw(name), join(work, 'first'));
    assert.equal(again.exit, 2);
    assert.match(again.err, /does not exist yet/);
  });
}

test('a grant the ledger does not hold stays missing, and the capture is written open', t => {
  const { work, raw } = kit(t);
  edit(raw('harbor'), ledger, text => text.slice(0, text.indexOf('  - grant_id: hb-0412-test')));
  assert.equal(run(raw('harbor'), join(work, 'out')).exit, 0);
  assert.equal(rows(join(work, 'out', 'capture', 'grants.jsonl')).length, 2);
  assert.equal(rows(join(work, 'out', 'capture', 'attempts.jsonl'))[1].grantId, 'hb-0412-test');
  assert.deepEqual(validate(join(work, 'out', 'capture')), { exit: 1, status: 'open', findings: ['MISSING_VERIFIER_GRANT'] });
  const map = JSON.parse(readFileSync(join(work, 'out', 'field-map.json'), 'utf8'));
  assert.deepEqual([map.editorGrant.state, map.verifierGrant.state], ['present', 'absent']);
});

test('an attempt without a completion, or with a rejection, stays an attempt and takes no receipt', t => {
  const { work, raw } = kit(t);
  for (const [label, last] of [['dropped', null], ['rejected', { kind: 'rejected', id: 'hb-0412-rej-2', attempt: 'hb-0412-att-2', reason: 'fictional policy' }]]) {
    const records = raw(label === 'dropped' ? 'harbor' : 'tandem');
    logLines(records, list => last ? [...list.slice(0, -1), { ...last, attempt: list.at(-1).attempt }] : list.slice(0, -1));
    const result = run(records, join(work, label));
    assert.equal(result.exit, 0, result.err);
    assert.match(result.err, /has no completion\. No action is written/);
    if (last) assert.match(result.err, /completes nothing/);
    const capture = join(work, label, 'capture');
    assert.equal(rows(join(capture, 'attempts.jsonl')).length, 2);
    assert.deepEqual(rows(join(capture, 'actions.jsonl')).map(row => row.action), ['file:write']);
    assert.deepEqual(readdirSync(capture).sort(), ['SHA256SUMS', 'actions.jsonl', 'attempts.jsonl', 'grants.jsonl', 'setup.json']);
    const checked = validate(capture);
    assert.equal(checked.exit, 1);
    assert.ok(checked.findings.includes('NO_COMPLETED_VERIFICATION'));
  }
});

test('a source field with no record stops the export and writes nothing', t => {
  const { work, raw } = kit(t);
  const cases = [
    ['attempts.jsonl grantId', records => logLines(records, list => list.map(row => row.id === 'hb-0412-att-2' ? (({ grant, ...rest }) => rest)(row) : row))],
    ['setup.json frozenTestSha256', records => logLines(records, list => list.map(row => row.kind === 'setup' ? (({ test_digest, ...rest }) => rest)(row) : row))],
    ['test-receipt.json stdoutSha256', records => edit(records, 'runner/receipt.json', text => { const r = JSON.parse(text); delete r.stdout.sha256; return JSON.stringify(r) + '\n'; })],
    ['grants.jsonl validFrom', records => edit(records, ledger, text => text.replace(/ {4}not_before: .*\n/, ''))],
    ['actions.jsonl completedAt', records => logLines(records, list => list.map(row => row.id === 'hb-0412-evt-1' ? { ...row, at: 'yesterday afternoon' } : row))],
    ['test-stderr.txt', records => rmSync(join(records, 'runner/stderr.txt'))],
    ['test-receipt.json (the completed test has no receipt record)', records => rmSync(join(records, 'runner/receipt.json'))],
  ];
  for (const [field, damage] of cases) {
    const fresh = kit(t);
    damage(fresh.raw('harbor'));
    const result = run(fresh.raw('harbor'), join(work, 'stopped'));
    assert.equal(result.exit, 1, field + result.err);
    assert.ok(result.err.includes(field), field + '\n' + result.err);
    assert.match(result.err, /No capture was written/);
    assert.equal(existsSync(join(work, 'stopped')), false, field);
  }
  // No message repeats a recorded value.
  const fresh = kit(t);
  logLines(fresh.raw('harbor'), list => list.map(row => row.id === 'hb-0412-evt-1' ? { ...row, at: 'yesterday afternoon' } : row));
  assert.doesNotMatch(run(fresh.raw('harbor'), join(work, 'stopped')).err, /yesterday/);
  assert.ok(raw);
});

test('digests and bindings are copied as recorded, so the validator sees what the source recorded', t => {
  const { work, raw } = kit(t);
  // Output bytes changed after the run. The export does not recompute the digest to match.
  writeFileSync(join(raw('harbor'), 'runner/stderr.txt'), 'fictional output edited after the run\n');
  assert.equal(run(raw('harbor'), join(work, 'output')).exit, 0);
  assert.deepEqual(validate(join(work, 'output', 'capture')).findings, ['OUTPUT_HASH_MISMATCH']);
  // A receipt that names another completion is exported as it is.
  edit(raw('tandem'), 'ci/receipt.json', text => JSON.stringify({ ...JSON.parse(text), event: 'td-0931-evt-9' }) + '\n');
  assert.equal(run(raw('tandem'), join(work, 'bound')).exit, 0);
  assert.deepEqual(validate(join(work, 'bound', 'capture')).findings, ['RECEIPT_ACTION_MISMATCH']);
  // A tested revision that is not the one the attempt named is exported as it is.
  const fresh = kit(t);
  edit(fresh.raw('harbor'), 'runner/receipt.json', text => { const r = JSON.parse(text); return JSON.stringify({ ...r, commit: r.tree }) + '\n'; });
  assert.equal(run(fresh.raw('harbor'), join(work, 'revision')).exit, 0);
  assert.deepEqual(validate(join(work, 'revision', 'capture')).findings, ['TESTED_CONTENT_MISMATCH']);
});

test('records from another kind of source, ambiguous runs and links are refused', t => {
  const { work, raw } = kit(t);
  for (const name of ['quarry', 'lattice']) {
    const result = run(raw(name), join(work, name));
    assert.equal(result.exit, 2);
    assert.equal(existsSync(join(work, name)), false);
  }
  const second = kit(t);
  logLines(second.raw('harbor'), list => [...list, { ...list[3], id: 'hb-0412-att-3' }]);
  assert.match(run(second.raw('harbor'), join(work, 'twice')).err, /more than one test:execute attempt/);
  const odd = kit(t);
  edit(odd.raw('harbor'), ledger, text => text + '    note: added by hand\n');
  const refused = run(odd.raw('harbor'), join(work, 'odd'));
  assert.equal(refused.exit, 2);
  assert.match(refused.err, /line \d+ is not a supported ledger line/);
  const linked = kit(t);
  rmSync(join(linked.raw('harbor'), ledger));
  symlinkSync(join(linked.raw('tandem'), ledger), join(linked.raw('harbor'), ledger));
  assert.equal(run(linked.raw('harbor'), join(work, 'linked')).exit, 2);
  assert.equal(run(raw('harbor'), '').exit, 2);
});
