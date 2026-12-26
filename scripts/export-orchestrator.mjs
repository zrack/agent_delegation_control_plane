// Offline adapter: turn one orchestrator's recorded evidence into an edit-and-test capture.
// It follows docs/producer/INPUT_CONTRACT.md. Every source field is copied from a record and its spelling converted.
// Nothing is computed except the three digests the format defines over capture files. Messages name positions, never contents.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { readBytes } from './bounded-file.mjs';

const KiB = 1024;
const limits = { ledger: 32 * KiB, log: 32 * KiB, receipt: 16 * KiB, output: 128 * KiB, note: 16 * KiB };
const usage = 'Usage: node scripts/export-orchestrator.mjs --records DIRECTORY --output NEW_DIRECTORY';
const sha256 = value => createHash('sha256').update(value).digest('hex');
const json = value => JSON.stringify(value) + '\n';
const lines = rows => rows.map(json).join('');
const unsupported = message => Object.assign(new Error(message), { code: 'UNSUPPORTED_SOURCE' });
const verbs = { write: 'file:write', 'run-test': 'test:execute' };
const ledgerKeys = ['grant_id', 'parent', 'issued_by', 'issued_to', 'on_behalf_of', 'may_delegate', 'not_before', 'not_after'];
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function read(directory, name, limit) {
  const path = join(directory, name);
  const info = lstatSync(path, { throwIfNoEntry: false });
  if (!info) return null;
  if (!info.isFile()) throw unsupported(`${name} must be a regular file. Symbolic links are rejected.`);
  try { return readBytes(path, limit, { noFollow: true }); }
  catch { throw unsupported(`${name} is unreadable or larger than ${limit} bytes.`); }
}
function decode(bytes, name) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { throw unsupported(`${name} is not UTF-8 text.`); }
}

// Conversions change a value's spelling and nothing else. A value that does not fit is reported as missing.
const time = value => {
  const match = typeof value === 'string' && /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?) UTC$/.exec(value);
  return match ? `${match[1]}T${match[2]}+00:00` : undefined;
};
const resource = value => {
  const match = typeof value === 'string' && /^([^:\s]+):(\S+)$/.exec(value);
  return match ? `repo:${match[1]}/${match[2]}` : undefined;
};
const yesNo = value => value === 'yes' ? true : value === 'no' ? false : undefined;

// The ledger is a fixed two-level YAML shape. Any other line stops the export so nothing is guessed.
function parseLedger(text) {
  const grants = [];
  text.split('\n').forEach((line, index) => {
    const number = index + 1;
    if (!line.trim() || line.startsWith('#') || line === 'grants:') return;
    const start = /^ {2}- grant_id: (\S+)$/.exec(line);
    if (start) { grants.push({ grant_id: start[1], allow: [], first: number, last: number }); return; }
    const grant = grants.at(-1);
    const field = /^ {4}(\w+): (.+)$/.exec(line), verb = /^ {6}- verb: (\S+)$/.exec(line), path = /^ {8}path: (\S+)$/.exec(line);
    if (grant && line === '    allow:') grant.allowed = true;
    else if (grant && field && ledgerKeys.includes(field[1]) && !Object.hasOwn(grant, field[1])) grant[field[1]] = field[2];
    else if (grant?.allowed && verb) grant.allow.push({ verb: verb[1] });
    else if (grant?.allowed && path && grant.allow.at(-1) && !grant.allow.at(-1).path) grant.allow.at(-1).path = path[1];
    else throw unsupported(`orchestrator/grants.yaml line ${number} is not a supported ledger line.`);
    grant.last = number;
  });
  return grants;
}
function parseLog(text) {
  return text.split('\n').map((line, index) => ({ line, number: index + 1 })).filter(({ line }) => line.trim()).map(({ line, number }) => {
    let row;
    try { row = JSON.parse(line); } catch { /* Reported below. */ }
    if (!isObject(row) || typeof row.kind !== 'string') throw unsupported(`orchestrator/run-log.ndjson line ${number} is not a JSON record with a kind.`);
    return { ...row, number };
  });
}

// Build the capture in memory. Returns { files, sourceMap, fieldMap, notes } or { missing } when a source field has no record.
export function exportRecords(directory) {
  if (!lstatSync(directory, { throwIfNoEntry: false })?.isDirectory()) throw unsupported('Select the records directory itself.');
  const ledgerBytes = read(directory, 'orchestrator/grants.yaml', limits.ledger);
  const logBytes = read(directory, 'orchestrator/run-log.ndjson', limits.log);
  if (!ledgerBytes || !logBytes) throw unsupported('This adapter reads orchestrator/grants.yaml and orchestrator/run-log.ndjson. One of them is absent.');
  const folders = readdirSync(directory, { withFileTypes: true }).filter(entry => entry.isDirectory() && entry.name !== 'orchestrator'
    && lstatSync(join(directory, entry.name, 'receipt.json'), { throwIfNoEntry: false })).map(entry => entry.name);
  if (folders.length > 1) throw unsupported('More than one folder holds a receipt.json. Supply the records of one run.');
  const runner = folders[0] ?? null;

  const missing = [], notes = [], sourceMap = [];
  const need = (value, field, where) => { if (value === undefined || value === null || value === '') missing.push(`${field} (${where})`); return value; };
  const cite = (file, record, sources) => sourceMap.push({ file, record, sources });
  const ledgerAt = grant => `orchestrator/grants.yaml:${grant.first}-${grant.last}`;
  const logAt = row => `orchestrator/run-log.ndjson:${row.number}`;

  const grants = parseLedger(decode(ledgerBytes, 'orchestrator/grants.yaml')).map((grant, index) => {
    const where = ledgerAt(grant);
    cite('grants.jsonl', index + 1, [where]);
    return { id: grant.grant_id, parentGrantId: need(grant.parent, 'grants.jsonl parentGrantId', where) === 'none' ? null : grant.parent,
      issuer: need(grant.issued_by, 'grants.jsonl issuer', where), subject: need(grant.issued_to, 'grants.jsonl subject', where),
      principal: need(grant.on_behalf_of, 'grants.jsonl principal', where),
      capabilities: need(grant.allow.length ? grant.allow : undefined, 'grants.jsonl capabilities', where)?.map(item => ({
        action: need(verbs[item.verb], 'grants.jsonl capabilities action', where), resource: need(resource(item.path), 'grants.jsonl capabilities resource', where) })),
      canDelegate: need(yesNo(grant.may_delegate), 'grants.jsonl canDelegate', where),
      validFrom: need(time(grant.not_before), 'grants.jsonl validFrom', where), expiresAt: need(time(grant.not_after), 'grants.jsonl expiresAt', where) };
  });

  const log = parseLog(decode(logBytes, 'orchestrator/run-log.ndjson'));
  const starts = log.filter(row => row.kind === 'setup');
  if (starts.length !== 1) throw unsupported('The run log must hold exactly one setup record. Supply the records of one run.');
  const [start] = starts;
  const at = logAt(start);
  const setup = { runId: need(start.change, 'setup.json runId', at), repository: need(typeof start.repo === 'string' && start.repo ? 'repo:' + start.repo : undefined, 'setup.json repository', at),
    baseRevision: need(start.base, 'setup.json baseRevision', at), originalSourceSha256: need(start.source_digest, 'setup.json originalSourceSha256', at),
    frozenTestSha256: need(start.test_digest, 'setup.json frozenTestSha256', at), setupAt: need(time(start.at), 'setup.json setupAt', at) };
  cite('setup.json', 1, [at]);

  const attemptRows = log.filter(row => row.kind === 'attempt');
  const attempts = attemptRows.map((row, index) => {
    const where = logAt(row);
    cite('attempts.jsonl', index + 1, [where]);
    return { runId: need(row.change, 'attempts.jsonl runId', where), attemptId: need(row.id, 'attempts.jsonl attemptId', where),
      actor: need(row.who, 'attempts.jsonl actor', where), grantId: need(row.grant, 'attempts.jsonl grantId', where),
      action: need(verbs[row.verb], 'attempts.jsonl action', where), resource: need(resource(row.path), 'attempts.jsonl resource', where),
      revision: need(row.commit, 'attempts.jsonl revision', where), startedAt: need(time(row.at), 'attempts.jsonl startedAt', where) };
  });
  for (const action of Object.values(verbs)) {
    if (attempts.filter(row => row.action === action).length > 1) {
      throw unsupported(`The run log holds more than one ${action} attempt. The capture format holds one for each stage.`);
    }
  }

  // Only a done record completes an attempt. Anything else, such as a rejection, leaves it an attempt.
  const actions = [];
  let tested = null;
  for (const row of log.filter(item => !['setup', 'attempt'].includes(item.kind))) {
    const where = logAt(row);
    const index = attemptRows.findIndex(item => item.id === row.attempt);
    if (row.kind !== 'done') { notes.push(`${where} has kind ${JSON.stringify(row.kind)} and completes nothing. Its attempt stays an attempt.`); continue; }
    if (index < 0) { missing.push(`actions.jsonl attemptId (${where} names no recorded attempt)`); continue; }
    const attempt = attempts[index], edit = attempt.action === 'file:write';
    const outcome = edit ? { ok: 'completed' }[row.result] : { pass: 'passed', fail: 'failed' }[row.result];
    if (edit && row.result !== undefined && !outcome) { notes.push(`${where} records an edit that did not complete. Its attempt stays an attempt.`); continue; }
    const action = { ...attempt, completedAt: need(time(row.at), 'actions.jsonl completedAt', where), eventId: need(row.id, 'actions.jsonl eventId', where),
      outcome: need(outcome, 'actions.jsonl outcome', where) };
    if (edit) action.evidence = { beforeSha256: need(row.before, 'actions.jsonl evidence.beforeSha256', where), afterSha256: need(row.after, 'actions.jsonl evidence.afterSha256', where) };
    else { action.dependsOnEventId = need(row.after_event, 'actions.jsonl dependsOnEventId', where); tested = { action, where, attemptAt: logAt(attemptRows[index]) }; }
    actions.push(action);
    cite('actions.jsonl', actions.length, [logAt(attemptRows[index]), where]);
  }
  for (const [index, row] of attemptRows.entries()) {
    if (!actions.some(action => action.attemptId === row.id)) notes.push(`${logAt(row)} has no completion. No action is written for attempt ${index + 1}.`);
  }

  // The receipt and its outputs belong to a completed test. Without one there is nothing to bind them to.
  const files = {};
  if (tested) {
    const name = runner ? runner + '/receipt.json' : null;
    const bytes = runner && read(directory, name, limits.receipt);
    let source;
    try { source = bytes && JSON.parse(decode(bytes, name)); } catch { /* Reported below. */ }
    if (bytes && !isObject(source)) throw unsupported(`${name} is not a JSON record.`);
    if (!source) missing.push('test-receipt.json (the completed test has no receipt record)');
    else {
      const where = name + ':1', { action } = tested;
      const receipt = { runId: action.runId, attemptId: need(source.attempt, 'test-receipt.json attemptId', where), eventId: need(source.event, 'test-receipt.json eventId', where),
        grantId: action.grantId, actor: action.actor, resource: action.resource, startedAt: action.startedAt, completedAt: action.completedAt,
        testedRevision: need(source.commit, 'test-receipt.json testedRevision', where), tree: need(source.tree, 'test-receipt.json tree', where),
        testSha256: need(source.test_file_sha256, 'test-receipt.json testSha256', where), testedSourceSha256: need(source.source_sha256, 'test-receipt.json testedSourceSha256', where),
        command: need(Array.isArray(source.argv) ? source.argv : undefined, 'test-receipt.json command', where) };
      if (source.python !== undefined) receipt.python = source.python;
      Object.assign(receipt, { exitCode: need(source.exit, 'test-receipt.json exitCode', where),
        stdoutFile: 'test-stdout.bin', stdoutSha256: need(source.stdout?.sha256, 'test-receipt.json stdoutSha256', where),
        stderrFile: 'test-stderr.txt', stderrSha256: need(source.stderr?.sha256, 'test-receipt.json stderrSha256', where) });
      files['test-receipt.json'] = json(receipt);
      cite('test-receipt.json', 1, [where, tested.attemptAt, tested.where]);
      // Output bytes are copied as saved. Their digests come from the receipt and are never recomputed here.
      for (const [stream, target] of [['stdout', 'test-stdout.bin'], ['stderr', 'test-stderr.txt']]) {
        const file = source[stream]?.file;
        const saved = typeof file === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(file) ? read(directory, `${runner}/${file}`, limits.output) : null;
        if (saved) files[target] = saved;
        else missing.push(`${target} (${where} names an output file with no saved bytes)`);
      }
      action.evidence = { receiptFile: 'test-receipt.json', receiptSha256: sha256(files['test-receipt.json']) };
    }
  } else if (runner) notes.push(`${runner}/receipt.json is not exported because no test completed.`);
  if (missing.length) return { missing: [...new Set(missing)], notes };

  const ledger = lines(grants);
  const capture = { 'setup.json': json({ ...setup, grantFileSha256: sha256(ledger) }), 'grants.jsonl': ledger, 'attempts.jsonl': lines(attempts),
    'actions.jsonl': lines(actions), ...files };
  capture.SHA256SUMS = Object.entries(capture).map(([name, value]) => sha256(value) + '  ' + name + '\n').join('');

  // The nine pilot facts, as far as these records show them.
  const fact = (found, source, note = '') => ({ state: found ? 'present' : 'absent', source: found ? source : '', note });
  const held = id => grants.some(grant => grant.id === id);
  const by = action => attempts.find(row => row.action === action);
  const refs = read(directory, 'git/refs.txt', limits.note), pull = read(directory, 'scm/pull-request.json', limits.note);
  let proposed = refs && /^head \S+$/m.test(decode(refs, 'git/refs.txt')) ? 'git/refs.txt' : '';
  try { if (!proposed && pull && JSON.parse(decode(pull, 'scm/pull-request.json')).head) proposed = 'scm/pull-request.json'; } catch { /* Left absent. */ }
  const logName = 'orchestrator/run-log.ndjson', receiptName = runner ? runner + '/receipt.json' : '';
  const fieldMap = { repository: fact(true, logName), proposedRevision: fact(Boolean(proposed), proposed, 'The capture has no field for it.'),
    testedRevision: fact(Boolean(tested), receiptName), editorGrant: fact(held(by('file:write')?.grantId), 'orchestrator/grants.yaml'),
    verifierGrant: fact(held(by('test:execute')?.grantId), 'orchestrator/grants.yaml'), attempts: fact(attempts.length > 0, logName),
    completedActions: fact(actions.length > 0, logName), testIdentity: fact(true, logName), outputReceipts: fact(Boolean(tested), receiptName) };
  return { files: capture, sourceMap, fieldMap, notes };
}

export function writeExport(result, output) {
  if (existsSync(output)) throw unsupported('Choose an output directory that does not exist yet.');
  mkdirSync(join(output, 'capture'), { recursive: true });
  for (const [name, value] of Object.entries(result.files)) writeFileSync(join(output, 'capture', name), value, { flag: 'wx' });
  writeFileSync(join(output, 'source-map.json'), JSON.stringify(result.sourceMap, null, 2) + '\n', { flag: 'wx' });
  writeFileSync(join(output, 'field-map.json'), JSON.stringify(result.fieldMap, null, 2) + '\n', { flag: 'wx' });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let values = {};
  try { ({ values } = parseArgs({ options: { records: { type: 'string' }, output: { type: 'string' }, help: { type: 'boolean', short: 'h' } } })); }
  catch { /* Usage is printed below. */ }
  if (values.help) console.log(usage);
  else if (!values.records || !values.output) { console.error(usage); process.exitCode = 2; }
  else {
    try {
      const result = exportRecords(values.records);
      for (const note of result.notes) console.error('Note: ' + note);
      if (result.missing) {
        console.error('Stopped. No capture was written. These source fields have no record:');
        for (const item of result.missing) console.error('  ' + item);
        console.error('Report them to the owner of the records. Do not fill them from another fact.');
        process.exitCode = 1;
      } else {
        writeExport(result, values.output);
        console.log(`Wrote ${Object.keys(result.files).length} capture files, source-map.json and field-map.json.`);
        console.log(`Next: node scripts/validate-capture.mjs --edit-test-folder ${join(values.output, 'capture')}`);
      }
    } catch (error) {
      console.error(error.code === 'UNSUPPORTED_SOURCE' ? error.message : 'Could not export these records.');
      process.exitCode = 2;
    }
  }
}
