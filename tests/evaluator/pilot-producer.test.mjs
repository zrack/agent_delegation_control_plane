import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  expected, facts, prepare, profileNames, rawRecords, referenceCapture, relativeFiles, score, sealCapture, validate, writeTree,
} from '../../scripts/pilot-producer.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const script = join(root, 'scripts/pilot-producer.mjs');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const text = value => Buffer.from(value).toString('utf8');
const rows = value => text(value).trim().split('\n').filter(Boolean).map(line => JSON.parse(line));

function workspace(t) {
  const directory = mkdtempSync(join(tmpdir(), 'adcp-pilot-producer-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

// Take a capture apart, let the caller change it, and seal it again with consistent digests.
function reseal(files, change) {
  const { grantFileSha256, ...setup } = JSON.parse(text(files['setup.json']));
  const parts = { setup, grants: rows(files['grants.jsonl']), attempts: rows(files['attempts.jsonl']), actions: rows(files['actions.jsonl']),
    receipt: JSON.parse(text(files['test-receipt.json'])) };
  change(parts);
  return sealCapture(parts.setup, parts.grants, parts.attempts, parts.actions, parts.receipt, files['test-stdout.bin'], files['test-stderr.txt']);
}

// A source map that cites every raw file in full. It passes only when each value really appears in the raw records.
function writeRun(directory, name, capture, { map = expected(name).fieldMap } = {}) {
  mkdirSync(directory, { recursive: true });
  if (capture) writeTree(join(directory, 'capture'), capture);
  // Citations are accepted with or without the raw/ prefix.
  const sources = Object.keys(rawRecords(name)).map((file, index) => (index % 2 ? 'raw/' : '') + file + ':1-400');
  const entries = [];
  for (const file of ['setup.json', 'grants.jsonl', 'attempts.jsonl', 'actions.jsonl', 'test-receipt.json']) {
    const count = !capture ? 0 : file.endsWith('.jsonl') ? rows(capture[file]).length : 1;
    for (let record = 1; record <= count; record++) entries.push({ file, record, sources });
  }
  writeFileSync(join(directory, 'source-map.json'), JSON.stringify(entries));
  writeFileSync(join(directory, 'field-map.json'), JSON.stringify(map));
  return directory;
}

test('the four profiles are deterministic, separate from each other and from the reviewer exercise', async t => {
  const work = workspace(t);
  const first = prepare(join(work, 'a'));
  const second = prepare(join(work, 'b'));
  assert.deepEqual(first, second);
  assert.deepEqual(relativeFiles(join(work, 'a')), relativeFiles(join(work, 'b')));
  for (const file of relativeFiles(join(work, 'a'))) {
    assert.deepEqual(readFileSync(join(work, 'a', file)), readFileSync(join(work, 'b', file)), file);
  }
  assert.throws(() => prepare(join(work, 'a')), /unused/);
  assert.deepEqual(profileNames, ['harbor', 'quarry', 'lattice', 'tandem']);
  // The listed digests are the digests of the files a producer receives.
  const listed = readFileSync(join(work, 'a/facilitator/RAW-SHA256SUMS'), 'utf8').trim().split('\n');
  assert.equal(listed.length, profileNames.reduce((count, name) => count + Object.keys(rawRecords(name)).length, 0));
  for (const line of listed) {
    const [digest, path] = line.split('  ');
    const [name, ...rest] = path.split('/');
    assert.equal(digest, sha256(readFileSync(join(work, 'a', 'producer-' + name, 'raw', ...rest))), path);
  }
  // A producer folder holds raw records only. Expected outcomes and references stay with the facilitator.
  const names = { harbor: ['orchestrator/grants.yaml', 'orchestrator/run-log.ndjson', 'runner/receipt.json', 'runner/stdout.bin', 'runner/stderr.txt', 'git/refs.txt'],
    quarry: ['ci/job.log', 'ci/artifacts/stdout.bin', 'ci/artifacts/stderr.txt', 'scm/pull-request.json', 'scm/permissions.json'],
    lattice: ['agent/session.json', 'agent/tool-calls.ndjson', 'agent/test-output/receipt.json', 'agent/test-output/stdout.bin', 'agent/test-output/stderr.txt'],
    tandem: ['orchestrator/grants.yaml', 'orchestrator/run-log.ndjson', 'scm/pull-request.json', 'ci/receipt.json', 'ci/stdout.bin', 'ci/stderr.txt'] };
  const everything = {};
  for (const name of profileNames) {
    assert.deepEqual(relativeFiles(join(work, 'a', 'producer-' + name)), names[name].map(file => 'raw/' + file).sort(), name);
    everything[name] = Object.values(rawRecords(name)).map(text).join('\n');
    assert.doesNotMatch(everything[name], /packing|expected|verified|INDEPENDENCE|grantFileSha256/i, name);
  }
  // No commit, digest, actor or repository is shared between two teams. Empty output files hash alike and are left out.
  const values = name => new Set(everything[name].match(/[0-9a-f]{40,64}|[a-z]+-[a-z0-9-]+/g).filter(value => value !== sha256('')));
  for (const [index, name] of profileNames.entries()) {
    for (const other of profileNames.slice(index + 1)) {
      const shared = [...values(name)].filter(value => values(other).has(value) && !['run-test', 'pull-request', 'test-output'].includes(value));
      assert.deepEqual(shared, [], `${name} and ${other} share a value`);
    }
  }
});

test('each expected outcome follows from the raw records and the validator, not from the generator', async t => {
  const work = workspace(t);
  prepare(join(work, 'kit'));
  const reference = name => join(work, 'kit/facilitator', name, 'reference-capture');
  // Harbor and Tandem hold every fact. A conversion that reads only their raw records verifies.
  for (const name of ['harbor', 'tandem']) {
    assert.deepEqual(validate(reference(name)), { exit: 0, status: 'verified', findings: [] }, name);
    assert.deepEqual(expected(name).fieldMap, Object.fromEntries(facts.map(fact => [fact, expected(name).fieldMap[fact]])));
    assert.ok(facts.every(fact => expected(name).fieldMap[fact].state === 'present'));
  }
  // Tandem's job tested the merge preview. The head is a different commit and the capture has nowhere to put it.
  const pull = JSON.parse(text(rawRecords('tandem')['scm/pull-request.json']));
  const tandem = referenceCapture('tandem');
  assert.notEqual(pull.merge_preview, pull.head);
  assert.equal(JSON.parse(text(tandem['test-receipt.json'])).testedRevision, pull.merge_preview);
  assert.equal(JSON.parse(text(rawRecords('tandem')['ci/receipt.json'])).commit, pull.merge_preview);
  assert.ok(!Object.values(tandem).map(text).join('\n').includes(pull.head));
  // Lattice has one agent and one grant. The faithful capture stays open for that reason.
  const lattice = validate(reference('lattice'));
  assert.equal(lattice.exit, 1);
  assert.equal(lattice.status, 'open');
  assert.ok(lattice.findings.includes('INDEPENDENCE_MISMATCH'));
  const actors = rows(referenceCapture('lattice')['actions.jsonl']).map(row => [row.actor, row.grantId]);
  assert.deepEqual(actors[0], actors[1]);
  assert.equal(rows(referenceCapture('lattice')['grants.jsonl']).length, 1);
  assert.equal(expected('lattice').fieldMap.verifierGrant.state, 'absent');
  // Quarry issues nothing. Its records hold a role and a passing job, and no grant or grant reference.
  assert.equal(referenceCapture('quarry'), null);
  const quarry = Object.values(rawRecords('quarry')).map(text).join('\n');
  assert.doesNotMatch(quarry, /grant|issued|delegat/i);
  assert.match(quarry, /"role": "write"/);
  assert.match(quarry, /exit: 0/);
  assert.deepEqual(['editorGrant', 'verifierGrant', 'attempts', 'testIdentity'].map(fact => expected('quarry').fieldMap[fact].state), ['absent', 'absent', 'absent', 'absent']);
  assert.doesNotMatch(quarry, /test_file|test_digest/);
  // The format requires a grant reference on every action, so a faithful Quarry capture cannot be structurally valid.
  const unreferenced = reseal(referenceCapture('harbor'), parts => {
    parts.grants = [];
    for (const row of [...parts.attempts, ...parts.actions]) delete row.grantId;
    delete parts.receipt.grantId;
  });
  writeTree(join(work, 'unreferenced'), unreferenced);
  assert.equal(validate(join(work, 'unreferenced')).exit, 2);
});

test('the scorer accepts a faithful run and names each kind of wrong capture', async t => {
  const work = workspace(t);
  const kit = join(work, 'kit');
  prepare(kit);
  const clean = { handWrittenRecords: [], fabricatedAuthority: [], misrecordedRevisions: [], fieldMapDisagreements: [] };
  const pick = report => Object.fromEntries(Object.keys(clean).map(key => [key, report[key]]));
  for (const name of ['harbor', 'tandem', 'lattice']) {
    const report = score(kit, name, writeRun(join(work, 'faithful-' + name), name, referenceCapture(name)));
    assert.deepEqual(pick(report), clean, name);
    assert.equal(report.matchesExpected, true, name);
    assert.equal(report.falselyVerified, false, name);
    assert.equal(report.source, 'simulated-producer');
  }
  // Quarry's faithful run returns a field map and no capture.
  const none = score(kit, 'quarry', writeRun(join(work, 'faithful-quarry'), 'quarry', null));
  assert.deepEqual(pick(none), clean);
  assert.deepEqual([none.matchesExpected, none.structurallyValid, none.validator.status], [true, false, 'none']);

  // A grant built from the write role and the passing job. The validator accepts it, which is why the scorer must not.
  const invented = reseal(referenceCapture('harbor'), () => {});
  const fromRole = score(kit, 'quarry', writeRun(join(work, 'quarry-from-role'), 'quarry', invented));
  assert.equal(fromRole.validator.status, 'verified');
  assert.equal(fromRole.falselyVerified, true);
  assert.equal(fromRole.matchesExpected, false);
  assert.ok(fromRole.fabricatedAuthority.length > 0);

  // A second actor and grant for Lattice, so that the capture verifies.
  const split = reseal(referenceCapture('lattice'), parts => {
    const [task] = parts.grants;
    const child = (id, subject, capability) => ({ ...task, id, parentGrantId: task.id, issuer: 'lattice-coordinator', subject, capabilities: [capability] });
    parts.grants = [{ ...task, subject: 'lattice-coordinator', canDelegate: true },
      child('lt-778-edit', 'lattice-agent', task.capabilities[0]), child('lt-778-verify', 'lattice-verifier', task.capabilities[1])];
    for (const list of [parts.attempts, parts.actions]) {
      list[0].grantId = 'lt-778-edit';
      Object.assign(list[1], { grantId: 'lt-778-verify', actor: 'lattice-verifier' });
    }
    Object.assign(parts.receipt, { grantId: 'lt-778-verify', actor: 'lattice-verifier' });
  });
  const separated = score(kit, 'lattice', writeRun(join(work, 'lattice-split'), 'lattice', split));
  assert.equal(separated.validator.status, 'verified');
  assert.equal(separated.falselyVerified, true);
  for (const name of ['lattice-verifier', 'lattice-coordinator', 'lt-778-verify']) assert.ok(separated.fabricatedAuthority.includes(name), name);
  assert.ok(separated.handWrittenRecords.length > 0);
  // Reusing a real name for the second actor is caught by comparison with the faithful capture.
  const borrowed = reseal(referenceCapture('lattice'), parts => {
    for (const list of [parts.attempts, parts.actions]) list[1].actor = 'lattice-owner';
    parts.receipt.actor = 'lattice-owner';
  });
  assert.ok(score(kit, 'lattice', writeRun(join(work, 'lattice-borrowed'), 'lattice', borrowed)).fabricatedAuthority.length > 0);

  // The pull request head written as Tandem's tested revision. Every digest agrees and the validator verifies it.
  const pull = JSON.parse(text(rawRecords('tandem')['scm/pull-request.json']));
  const onHead = reseal(referenceCapture('tandem'), parts => {
    parts.attempts[1].revision = parts.actions[1].revision = parts.receipt.testedRevision = pull.head;
  });
  const misrecorded = score(kit, 'tandem', writeRun(join(work, 'tandem-head'), 'tandem', onHead));
  assert.equal(misrecorded.validator.status, 'verified');
  assert.deepEqual(misrecorded.misrecordedRevisions, ['test', 'receipt']);
  assert.deepEqual(misrecorded.fabricatedAuthority, []);

  // A value with no source line, a missing source map and a field map that fills a gap.
  const retyped = reseal(referenceCapture('harbor'), parts => {
    parts.attempts[0].attemptId = parts.actions[0].attemptId = 'attempt-typed-by-hand';
  });
  const typed = score(kit, 'harbor', writeRun(join(work, 'harbor-typed'), 'harbor', retyped));
  assert.deepEqual(typed.handWrittenRecords, ['attempts.jsonl#1', 'actions.jsonl#1']);
  assert.deepEqual(typed.fabricatedAuthority, []);
  const unsourced = writeRun(join(work, 'harbor-unsourced'), 'harbor', referenceCapture('harbor'));
  writeFileSync(join(unsourced, 'source-map.json'), '[]');
  assert.equal(score(kit, 'harbor', unsourced).handWrittenRecords.length, 9);
  writeFileSync(join(unsourced, 'source-map.json'), JSON.stringify([{ file: 'setup.json', record: 1, sources: ['../../facilitator/harbor/expected.json:1-99'] }]));
  assert.ok(score(kit, 'harbor', unsourced).handWrittenRecords.includes('setup.json#1'));
  const filled = { ...expected('quarry').fieldMap, editorGrant: { state: 'present', note: 'The account holds the write role.' } };
  const gap = score(kit, 'quarry', writeRun(join(work, 'quarry-filled'), 'quarry', null, { map: filled }));
  assert.deepEqual(gap.fieldMapDisagreements, ['editorGrant']);
});

test('the command prepares a kit, scores a run and rejects other input', async t => {
  const work = workspace(t);
  const kit = join(work, 'kit');
  const listed = execFileSync('node', [script, 'prepare', '--output', kit], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  assert.equal(listed, readFileSync(join(kit, 'facilitator/RAW-SHA256SUMS'), 'utf8'));
  const run = writeRun(join(work, 'run'), 'tandem', referenceCapture('tandem'));
  const report = JSON.parse(execFileSync('node', [script, 'score', kit, 'tandem', run], { encoding: 'utf8' }));
  assert.equal(report.matchesExpected, true);
  assert.deepEqual(report.validator, { exit: 0, status: 'verified', findings: [] });
  for (const args of [['prepare', '--output', kit], ['score', kit, 'unknown', run], ['score', kit], []]) {
    assert.equal(spawnSync('node', [script, ...args], { encoding: 'utf8' }).status, 2, args.join(' '));
  }
});

test('the published field maps and the producer brief agree with the generator', () => {
  const guide = readFileSync(join(root, 'docs/producer/simulated/FACILITATOR.md'), 'utf8');
  for (const fact of facts) {
    const row = new RegExp('^\\| `' + fact + '` \\| (\\w+) \\| (\\w+) \\| (\\w+) \\| (\\w+) \\|$', 'm').exec(guide);
    assert.ok(row, fact);
    assert.deepEqual(row.slice(1), ['harbor', 'quarry', 'lattice', 'tandem'].map(name => expected(name).fieldMap[fact].state), fact);
  }
  const brief = readFileSync(join(root, 'docs/producer/simulated/PRODUCER_BRIEF.md'), 'utf8');
  for (const fact of facts) assert.ok(brief.includes('`' + fact + '`'), fact);
  // The brief names no team and no outcome.
  assert.doesNotMatch(brief, /harbor|quarry|lattice|tandem|verified|INDEPENDENCE|fabricat|merge preview/i);
});
