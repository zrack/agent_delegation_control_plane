// Packaging is checked in temporary directories: success, valid findings, refusals, an interrupted write and a retry.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { packageRecords } from '../../scripts/package-capture.mjs';
import { prepare, referenceCapture, validate } from '../../scripts/pilot-producer.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const script = join(root, 'scripts/package-capture.mjs');
function kit(t) {
  const work = mkdtempSync(join(tmpdir(), 'adcp-package-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  prepare(join(work, 'kit'));
  return { work, raw: name => join(work, 'kit', 'producer-' + name, 'raw') };
}
const run = (...args) => { const r = spawnSync('node', [script, ...args], { encoding: 'utf8' }); return { exit: r.status, out: r.stdout, err: r.stderr }; };
const entries = directory => readdirSync(directory).sort();

test('a preview lists what would be included and left out, and writes nothing', t => {
  const { work, raw } = kit(t);
  writeFileSync(join(raw('harbor'), 'orchestrator/debug.log'), 'fictional unrelated log\n');
  const before = entries(work);
  const shown = run('--records', raw('harbor'), '--preview');
  assert.equal(shown.exit, 0, shown.err);
  for (const [file, bytes] of Object.entries(referenceCapture('harbor'))) assert.ok(shown.out.includes(`capture/${file} · ${Buffer.byteLength(bytes)} bytes`), file);
  assert.match(shown.out, /Left out: git\/refs\.txt, orchestrator\/debug\.log\n/);
  assert.match(shown.out, /Read from the records: orchestrator\/grants\.yaml, orchestrator\/run-log\.ndjson, runner\/receipt\.json, runner\/stderr\.txt, runner\/stdout\.bin\n/);
  assert.match(shown.out, /Nothing was written/);
  assert.deepEqual(entries(work), before);
  assert.equal(run('--records', raw('harbor')).exit, 2);
  assert.equal(run('--records', raw('harbor'), '--preview', '--output', join(work, 'both')).exit, 2);
});

test('an intact run is packaged, validated by the existing validator and repeats to the same result', t => {
  const { work, raw } = kit(t);
  const first = run('--records', raw('harbor'), '--output', join(work, 'out'));
  assert.equal(first.exit, 0, first.err);
  assert.match(first.out, /Validation · verified\n/);
  assert.deepEqual(entries(join(work, 'out')), ['capture', 'field-map.json', 'source-map.json', 'validation.json']);
  for (const [file, bytes] of Object.entries(referenceCapture('harbor'))) assert.deepEqual(readFileSync(join(work, 'out/capture', file)), Buffer.from(bytes), file);
  assert.deepEqual(validate(join(work, 'out/capture')), { exit: 0, status: 'verified', findings: [] });
  assert.deepEqual(JSON.parse(readFileSync(join(work, 'out/validation.json'), 'utf8')).findings, []);
  assert.deepEqual(entries(work), ['kit', 'out']);
  const saved = readFileSync(join(work, 'out/validation.json'));
  const again = run('--records', raw('harbor'), '--output', join(work, 'out'));
  assert.equal(again.exit, 0);
  assert.match(again.out, /already exists with the same contents/);
  assert.deepEqual(readFileSync(join(work, 'out/validation.json')), saved);
  // The same output name with different records is refused and left untouched.
  const other = run('--records', raw('tandem'), '--output', join(work, 'out'));
  assert.equal(other.exit, 2);
  assert.match(other.err, /holds something else/);
  assert.deepEqual(readFileSync(join(work, 'out/validation.json')), saved);
});

test('a valid capture with findings is kept for review and returns exit 1', t => {
  const { work, raw } = kit(t);
  const ledger = join(raw('harbor'), 'orchestrator/grants.yaml');
  writeFileSync(ledger, readFileSync(ledger, 'utf8').split('  - grant_id: hb-0412-test')[0]);
  const result = run('--records', raw('harbor'), '--output', join(work, 'open'));
  assert.equal(result.exit, 1, result.err);
  assert.match(result.out, /Validation · open · MISSING_VERIFIER_GRANT\n/);
  assert.match(result.out, /Do not change a record to clear a finding/);
  assert.deepEqual(validate(join(work, 'open/capture')).findings, ['MISSING_VERIFIER_GRANT']);
  assert.equal(run('--records', raw('harbor'), '--output', join(work, 'open')).exit, 1);
});

test('invalid, oversized, linked and secret-bearing inputs return exit 2 and leave nothing behind', t => {
  const cases = [
    ['a missing source field', /attempts\.jsonl grantId/, records => { const p = join(records, 'orchestrator/run-log.ndjson'); writeFileSync(p, readFileSync(p, 'utf8').replace(',"grant":"hb-0412-test"', '')); }],
    ['malformed records', /not a JSON record/, records => writeFileSync(join(records, 'orchestrator/run-log.ndjson'), '{"kind":"setup"\n')],
    ['an oversized output', /larger than \d+ bytes/, records => writeFileSync(join(records, 'runner/stderr.txt'), Buffer.alloc(128 * 1024 + 1, 0x61))],
    ['an oversized ledger', /larger than \d+ bytes/, records => writeFileSync(join(records, 'orchestrator/grants.yaml'), '#' + 'x'.repeat(33 * 1024) + '\n')],
    ['a link to a file', /is a link/, records => symlinkSync(join(records, 'runner/stderr.txt'), join(records, 'runner/extra.txt'))],
    ['a link to a directory', /is a link/, records => symlinkSync(join(records, 'runner'), join(records, 'mirror'))],
    ['a linked source', /is a link/, records => { rmSync(join(records, 'runner/stdout.bin')); symlinkSync('/dev/null', join(records, 'runner/stdout.bin')); }],
    ['a credential in test output', /test-stderr\.txt holds what looks like a private key block/, records => writeFileSync(join(records, 'runner/stderr.txt'), ['-----BEGIN RSA', 'PRIVATE', 'KEY-----'].join(' ') + '\nfictional\n')],
    ['a token in the receipt', /test-receipt\.json holds what looks like a bearer token/, records => { const p = join(records, 'runner/receipt.json'); const r = JSON.parse(readFileSync(p, 'utf8')); r.argv = [...r.argv, 'Bearer ' + 'f'.repeat(32)]; writeFileSync(p, JSON.stringify(r) + '\n'); }],
    ['another kind of source', /orchestrator\/grants\.yaml/, records => rmSync(join(records, 'orchestrator'), { recursive: true })],
  ];
  for (const [label, message, damage] of cases) {
    const { work, raw } = kit(t);
    damage(raw('harbor'));
    for (const args of [['--preview'], ['--output', join(work, 'out')]]) {
      const result = run('--records', raw('harbor'), ...args);
      assert.equal(result.exit, 2, label + '\n' + result.out + result.err);
      assert.match(result.err, message, label);
      assert.match(result.err, /Nothing was made available/);
      assert.doesNotMatch(result.err + result.out, /fictional\n|ffffffff/, label);
    }
    assert.deepEqual(entries(work), ['kit'], label);
  }
});

test('an interrupted write leaves no output, and the retry gives one consistent result', t => {
  const { work, raw } = kit(t);
  const output = join(work, 'out');
  assert.throws(() => packageRecords(raw('harbor'), output, { beforeCommit: () => { throw new Error('fictional interruption'); } }), /fictional interruption/);
  assert.deepEqual(entries(work), ['kit']);
  // A run killed outright leaves its staging folder. It is never mistaken for a result and the retry clears it.
  mkdirSync(join(work, '.out.staging', 'capture'), { recursive: true });
  writeFileSync(join(work, '.out.staging', 'capture', 'setup.json'), '{"partial":true}\n');
  assert.equal(existsSync(output), false);
  const retried = packageRecords(raw('harbor'), output);
  assert.deepEqual([retried.exit, retried.status, retried.reused], [0, 'verified', false]);
  assert.deepEqual(entries(work), ['kit', 'out']);
  assert.deepEqual(validate(join(output, 'capture')), { exit: 0, status: 'verified', findings: [] });
  const second = packageRecords(raw('harbor'), output);
  assert.deepEqual([second.exit, second.reused], [0, true]);
});

test('a captured command is recorded and never run', t => {
  const { work, raw } = kit(t);
  const marker = join(work, 'ran');
  const p = join(raw('harbor'), 'runner/receipt.json');
  writeFileSync(p, JSON.stringify({ ...JSON.parse(readFileSync(p, 'utf8')), argv: ['touch', marker] }) + '\n');
  const result = run('--records', raw('harbor'), '--output', join(work, 'out'));
  assert.equal(result.exit, 1, result.err);
  assert.match(result.out, /TEST_RESULT_MISMATCH/);
  assert.deepEqual(JSON.parse(readFileSync(join(work, 'out/capture/test-receipt.json'), 'utf8')).command, ['touch', marker]);
  assert.equal(existsSync(marker), false);
});
