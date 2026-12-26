// Checks the producer input contract against the validator and the fictional Harbor records.
// The contract says where each capture field comes from. The validator is the independent source for what a capture needs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { expected, rawRecords, referenceCapture, validate, writeTree } from '../../scripts/pilot-producer.mjs';
import { editTestFiles } from '../fixtures/edit-test.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const contract = JSON.parse(readFileSync(join(root, 'docs/producer/input-contract.json'), 'utf8'));
const guide = readFileSync(join(root, 'docs/producer/INPUT_CONTRACT.md'), 'utf8');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const text = value => Buffer.from(value).toString('utf8');
const json = value => JSON.stringify(value) + '\n';
const lines = rows => rows.map(json).join('');
const rows = value => text(value).trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
const records = { 'setup.json': 'setup', 'grants.jsonl': 'grants', 'attempts.jsonl': 'attempts', 'actions.jsonl': 'actions', 'test-receipt.json': 'receipt' };
const needed = ['source', 'repeated', 'fixed'];
const sample = referenceCapture(contract.sample);

function open(files) {
  return { setup: JSON.parse(text(files['setup.json'])), grants: rows(files['grants.jsonl']), attempts: rows(files['attempts.jsonl']),
    actions: rows(files['actions.jsonl']), receipt: JSON.parse(text(files['test-receipt.json'])),
    stdout: files['test-stdout.bin'], stderr: files['test-stderr.txt'] };
}
// Apply a change, recompute every derived value, then apply a late change that the derived values must not hide.
function rebuild(files, change = () => {}, late = () => {}) {
  const parts = open(files);
  change(parts);
  const tested = parts.actions.find(row => row.action === 'test:execute');
  if (tested?.evidence) tested.evidence.receiptSha256 = sha256(json(parts.receipt));
  parts.setup.grantFileSha256 = sha256(lines(parts.grants));
  late(parts);
  const built = { 'setup.json': json(parts.setup), 'grants.jsonl': lines(parts.grants), 'attempts.jsonl': lines(parts.attempts),
    'actions.jsonl': lines(parts.actions), 'test-receipt.json': json(parts.receipt), 'test-stdout.bin': parts.stdout, 'test-stderr.txt': parts.stderr };
  built.SHA256SUMS = Object.entries(built).map(([name, value]) => sha256(value) + '  ' + name + '\n').join('');
  return built;
}
function check(t, files) {
  const directory = mkdtempSync(join(tmpdir(), 'adcp-input-contract-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  writeTree(join(directory, 'capture'), files);
  return validate(join(directory, 'capture'));
}
const list = value => Array.isArray(value) ? value : [value];
const applies = (rule, row) => !rule.only || row.action === rule.only;
const has = (row, path) => path.split('.').reduce((value, key) => value?.[key], row) !== undefined;
function remove(row, path) {
  const keys = path.split('.');
  const last = keys.pop();
  delete keys.reduce((value, key) => value[key], row)[last];
}
const flat = row => Object.entries(row).flatMap(([key, value]) =>
  key === 'evidence' ? Object.keys(value).map(inner => 'evidence.' + inner) : [key]);
const jsonFiles = Object.entries(contract.files).filter(([name]) => records[name]);

test('the contract names every field of the sample capture and nothing the sample lacks', () => {
  assert.deepEqual(Object.keys(contract.files), Object.keys(sample));
  const parts = open(sample);
  for (const [file, { fields }] of jsonFiles) {
    for (const row of list(parts[records[file]])) {
      for (const key of flat(row)) assert.ok(fields[key] && applies(fields[key], row), `${file} ${key} is not in the contract`);
      for (const [key, rule] of Object.entries(fields)) {
        if (rule.class !== 'optional' && applies(rule, row)) assert.ok(has(row, key), `${file} ${key} is missing from the sample`);
      }
    }
    for (const rule of Object.values(fields)) assert.ok(Object.hasOwn(contract.classes, rule.class));
  }
  for (const file of Object.keys(contract.files)) assert.ok(guide.includes('`' + file + '`'), file);
  for (const [, { fields }] of jsonFiles) for (const key of Object.keys(fields)) assert.ok(guide.includes('`' + key + '`'), key);
});

test('the sample verifies, and every field it takes from a source names a real Harbor record', t => {
  assert.deepEqual(check(t, sample), { exit: 0, status: 'verified', findings: [] });
  assert.deepEqual(expected(contract.sample), { ...expected(contract.sample), capture: 'verified', exit: contract.results.verified.exit });
  const raw = rawRecords(contract.sample);
  const covered = new Set();
  const cite = rule => {
    const [file, path] = rule.sample.split(' ');
    assert.ok(raw[file], file);
    if (!path) return;
    const keys = path.split('.');
    if (file.endsWith('.ndjson')) {
      assert.ok(rows(raw[file]).some(row => row.kind === keys[0] && Object.hasOwn(row, keys[1])), rule.sample);
    } else if (file.endsWith('.yaml')) {
      assert.match(text(raw[file]), new RegExp('^\\s+(- )?' + keys[0] + ':', 'm'), rule.sample);
    } else {
      assert.notEqual(keys.reduce((value, key) => value?.[key], JSON.parse(text(raw[file]))), undefined, rule.sample);
    }
  };
  for (const entry of Object.values(contract.files)) {
    for (const rule of entry.fields ? Object.values(entry.fields) : [entry]) {
      if (rule.class !== 'source') continue;
      cite(rule);
      covered.add(rule.fact);
    }
  }
  assert.deepEqual([...covered].sort(), [...contract.facts].sort());
});

test('a capture cannot verify without each field the contract marks as needed', t => {
  let removed = 0;
  for (const [file, { fields }] of jsonFiles) {
    for (const [key, rule] of Object.entries(fields)) {
      if (!needed.includes(rule.class)) continue;
      const count = list(open(sample)[records[file]]).length;
      for (let index = 0; index < count; index++) {
        if (!applies(rule, list(open(sample)[records[file]])[index])) continue;
        const result = check(t, rebuild(sample, parts => remove(list(parts[records[file]])[index], key)));
        assert.notEqual(result.exit, 0, `${file} record ${index + 1} verified without ${key}`);
        removed++;
      }
    }
  }
  assert.equal(removed, 93);
  // The two output files are needed as well.
  for (const file of ['test-stdout.bin', 'test-stderr.txt']) {
    const { [file]: dropped, ...rest } = sample;
    assert.equal(check(t, { ...rest, SHA256SUMS: text(rest.SHA256SUMS).split('\n').filter(line => !line.endsWith(file)).join('\n') }).exit, 1, file);
  }
});

test('optional fields change nothing, and the two fixture extras that stopped the P1 producers are optional', t => {
  const optional = jsonFiles.flatMap(([file, { fields }]) => Object.entries(fields).filter(([, rule]) => rule.class === 'optional').map(([key]) => file + ' ' + key));
  assert.deepEqual(optional, ['setup.json grantRoles', 'setup.json expectedResultsSha256', 'test-receipt.json python']);
  assert.equal(check(t, rebuild(sample, parts => { delete parts.receipt.python; })).exit, 0);
  assert.equal(check(t, rebuild(sample, parts => Object.assign(parts.setup, { grantRoles: { any: 'label' }, expectedResultsSha256: sha256('fictional') }))).exit, 0);
  const fixture = editTestFiles('passing');
  assert.ok(Object.hasOwn(open(fixture).setup, 'grantRoles') && Object.hasOwn(open(fixture).setup, 'expectedResultsSha256'));
  const trimmed = rebuild(fixture, parts => { delete parts.setup.grantRoles; delete parts.setup.expectedResultsSha256; });
  assert.deepEqual(check(t, trimmed), { exit: 0, status: 'verified', findings: [] });
});

test('each derived value is a digest of capture bytes, and a different value is reported', t => {
  const parts = open(sample);
  assert.equal(parts.setup.grantFileSha256, sha256(sample['grants.jsonl']));
  assert.equal(parts.actions[1].evidence.receiptSha256, sha256(sample['test-receipt.json']));
  const sums = Object.entries(sample).filter(([name]) => name !== 'SHA256SUMS').map(([name, value]) => sha256(value) + '  ' + name + '\n').join('');
  assert.equal(text(sample.SHA256SUMS), sums);
  const other = sha256('fictional other bytes');
  assert.deepEqual(check(t, rebuild(sample, () => {}, p => { p.setup.grantFileSha256 = other; })).findings, ['GRANT_HASH_MISMATCH']);
  assert.deepEqual(check(t, rebuild(sample, () => {}, p => { p.actions[1].evidence.receiptSha256 = other; })).findings, ['RECEIPT_HASH_MISMATCH']);
  assert.deepEqual(check(t, { ...sample, SHA256SUMS: text(sample.SHA256SUMS).replace(/^[0-9a-f]{64}/, other) }).findings, ['MANIFEST_HASH_MISMATCH']);
  const derived = Object.values(contract.files).flatMap(entry => entry.fields ? Object.values(entry.fields) : [entry]).filter(rule => rule.class === 'derived');
  assert.deepEqual(derived.map(rule => rule.over), ['grants.jsonl', 'test-receipt.json', 'every other capture file']);
});

test('the test depends on the edit while the two actors hold sibling grants', t => {
  const { grants, actions } = open(sample);
  const [rootGrant, editGrant, testGrant] = grants;
  const [edited, tested] = actions;
  assert.equal(rootGrant.parentGrantId, null);
  assert.deepEqual([editGrant.parentGrantId, testGrant.parentGrantId], [rootGrant.id, rootGrant.id]);
  assert.deepEqual([editGrant.issuer, testGrant.issuer], [rootGrant.subject, rootGrant.subject]);
  assert.deepEqual([editGrant.canDelegate, testGrant.canDelegate], [false, false]);
  assert.notEqual(edited.actor, tested.actor);
  assert.deepEqual([edited.grantId, tested.grantId], [editGrant.id, testGrant.id]);
  assert.equal(tested.dependsOnEventId, edited.eventId);

  // Authority inferred from execution order: the tester's grant rewritten as a delegation from the editor.
  const chained = check(t, rebuild(sample, parts => {
    parts.grants[1].canDelegate = true;
    Object.assign(parts.grants[2], { parentGrantId: parts.grants[1].id, issuer: parts.grants[1].subject });
  }));
  assert.equal(chained.exit, 1);
  for (const code of ['GRANT_PARENT_INVALID', 'STAGE_GRANT_NOT_DELEGATED']) assert.ok(chained.findings.includes(code), code);

  // The test run under the editor's grant because it followed the edit.
  const borrowed = check(t, rebuild(sample, parts => {
    for (const row of [parts.attempts[1], parts.actions[1], parts.receipt]) row.grantId = parts.grants[1].id;
  }));
  assert.equal(borrowed.exit, 1);
  for (const code of ['ACTOR_MISMATCH', 'ACTION_OUTSIDE_SCOPE', 'INDEPENDENCE_MISMATCH']) assert.ok(borrowed.findings.includes(code), code);

  // The dependency is a recorded link. Sibling grants and a later start time do not supply it.
  const unlinked = check(t, rebuild(sample, parts => { parts.actions[1].dependsOnEventId = 'fictional-other-event'; }));
  assert.deepEqual(unlinked, { exit: 1, status: 'open', findings: ['EDIT_TEST_DEPENDENCY_MISMATCH'] });
});

test('a missing grant record leaves an open capture, and a missing grant reference stops the export', t => {
  // The action names a grant the ledger does not hold. The completed test and its receipt fill nothing.
  const unrecorded = check(t, rebuild(sample, parts => { parts.grants.pop(); }));
  assert.deepEqual(unrecorded, { exit: contract.results.open.exit, status: 'open', findings: ['MISSING_VERIFIER_GRANT'] });
  const editor = check(t, rebuild(sample, parts => { parts.grants.splice(1, 1); }));
  assert.deepEqual(editor, { exit: 1, status: 'open', findings: ['MISSING_EDITOR_GRANT'] });

  // The source recorded no grant for the test at all. Nothing can be written in grantId, so there is no capture.
  const unreferenced = check(t, rebuild(sample, parts => {
    for (const row of [parts.attempts[1], parts.actions[1], parts.receipt]) delete row.grantId;
  }));
  assert.equal(unreferenced.exit, 2);
  assert.equal(referenceCapture('quarry'), null);
  assert.equal(expected('quarry').capture, 'none');
  assert.equal(contract.results.stopped.exit, null);

  // One grant for one actor is recorded as it is. Open is a result to return.
  const single = check(t, referenceCapture('lattice'));
  assert.deepEqual([single.exit, single.status], [1, 'open']);
  assert.ok(single.findings.includes('INDEPENDENCE_MISMATCH'));
  // A test that was attempted and never completed stays an attempt.
  const attempted = check(t, editTestFiles('attempt-only'));
  assert.equal(attempted.exit, 1);
  assert.ok(attempted.findings.includes('NO_COMPLETED_VERIFICATION'));
  // A command the format does not support is recorded as the runner recorded it.
  const command = check(t, rebuild(sample, parts => { parts.receipt.command = ['python3', '-m', 'pytest']; }));
  assert.deepEqual(command, { exit: 1, status: 'open', findings: ['TEST_RESULT_MISMATCH'] });
});
