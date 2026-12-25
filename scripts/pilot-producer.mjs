// Fictional raw records for the four simulated teams, a facilitator reference for each, and a scorer for one producer run.
// The rules are frozen in docs/SIMULATED_PILOT.md. No digest or commit ID is stored here; each is computed from a fictional seed.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const sha256 = value => createHash('sha256').update(value).digest('hex');
const commit = seed => createHash('sha1').update(seed).digest('hex'); // Git object ID shape only.
const json = value => JSON.stringify(value) + '\n';
const lines = rows => rows.map(json).join('');
const text = bytes => Buffer.from(bytes).toString('utf8');
const command = ['python3', '-I', '-B', '-m', 'unittest', 'discover', '-s', 'tests', '-v'];
export const profileNames = Object.freeze(['harbor', 'quarry', 'lattice', 'tandem']);
export const facts = Object.freeze(['repository', 'proposedRevision', 'testedRevision', 'editorGrant', 'verifierGrant',
  'attempts', 'completedActions', 'testIdentity', 'outputReceipts']);

// Each team writes times its own way. The capture needs UTC with microseconds.
const clock = (minute, second, micro) => ({ minute, second, micro });
const stamp = ({ minute, second, micro }, style) => {
  const s = String(second).padStart(2, '0'), m = String(minute).padStart(2, '0'), u = String(micro).padStart(6, '0');
  if (style === 'capture') return `2026-03-02T09:${m}:${s}.${u}+00:00`;
  if (style === 'spaced') return `2026-03-02 09:${m}:${s}.${u} UTC`;
  return String(Date.UTC(2026, 2, 2, 9, minute, second) * 1000 + micro); // Epoch microseconds.
};
const fromSpaced = value => value.replace(' ', 'T').replace(' UTC', '+00:00');
const fromEpoch = value => {
  const micros = BigInt(value);
  return new Date(Number(micros / 1000n)).toISOString().slice(0, 19) + '.' + String(micros % 1000000n).padStart(6, '0') + '+00:00';
};

function team(name, { repository, source, test, owner, coordinator, editor, tester, tag }) {
  const seed = part => `fictional ${name} ${part}`;
  const stdout = Buffer.alloc(0);
  const stderr = Buffer.from(`Ran 3 tests for the fictional ${name} change\n\nOK\n`);
  return { name, repository, source, test, owner, coordinator, editor, tester, tag, stdout, stderr,
    run: `${name}-change-${tag}`, base: commit(seed('base')), head: commit(seed('head')), preview: commit(seed('merge preview')),
    tree: commit(seed('tree')), before: sha256(seed('source before')), after: sha256(seed('source after')),
    testFile: sha256(seed('precommitted test')),
    at: { issued: clock(0, 0, 250000), expires: clock(59, 0, 0), setup: clock(0, 5, 0), edit: clock(1, 0, 125000),
      edited: clock(1, 2, 0), test: clock(2, 0, 500000), tested: clock(2, 3, 0) } };
}

// Harbor and Tandem share an orchestrator. Its ledger is YAML with its own field names and scope syntax.
function orchestratorRecords(t, testedCommit) {
  const grant = (id, parent, from, to, allow, delegate) => [
    `  - grant_id: ${id}`, `    parent: ${parent ?? 'none'}`, `    issued_by: ${from}`, `    issued_to: ${to}`,
    `    on_behalf_of: ${t.owner}`, `    may_delegate: ${delegate ? 'yes' : 'no'}`,
    `    not_before: ${stamp(t.at.issued, 'spaced')}`, `    not_after: ${stamp(t.at.expires, 'spaced')}`, '    allow:',
    ...allow.flatMap(([verb, path]) => [`      - verb: ${verb}`, `        path: ${t.repository}:${path}`])].join('\n');
  const write = ['write', t.source], test = ['run-test', t.test];
  const ids = { root: `${t.tag}-root`, edit: `${t.tag}-edit`, test: `${t.tag}-test` };
  const ledger = [`# ${t.name} orchestrator grant ledger`, 'grants:',
    grant(ids.root, null, t.owner, t.coordinator, [write, test], true),
    grant(ids.edit, ids.root, t.coordinator, t.editor, [write], false),
    grant(ids.test, ids.root, t.coordinator, t.tester, [test], false)].join('\n') + '\n';
  const log = lines([
    { kind: 'setup', change: t.run, repo: t.repository, base: t.base, at: stamp(t.at.setup, 'spaced'), source_digest: t.before, test_digest: t.testFile },
    { kind: 'attempt', id: `${t.tag}-att-1`, change: t.run, who: t.editor, grant: ids.edit, verb: 'write', path: `${t.repository}:${t.source}`, commit: t.base, at: stamp(t.at.edit, 'spaced') },
    { kind: 'done', id: `${t.tag}-evt-1`, attempt: `${t.tag}-att-1`, at: stamp(t.at.edited, 'spaced'), result: 'ok', before: t.before, after: t.after },
    { kind: 'attempt', id: `${t.tag}-att-2`, change: t.run, who: t.tester, grant: ids.test, verb: 'run-test', path: `${t.repository}:${t.test}`, commit: testedCommit, at: stamp(t.at.test, 'spaced') },
    { kind: 'done', id: `${t.tag}-evt-2`, attempt: `${t.tag}-att-2`, after_event: `${t.tag}-evt-1`, at: stamp(t.at.tested, 'spaced'), result: 'pass' },
  ]);
  const receipt = json({ change: t.run, attempt: `${t.tag}-att-2`, event: `${t.tag}-evt-2`, commit: testedCommit, tree: t.tree,
    test_file_sha256: t.testFile, source_sha256: t.after, argv: command, python: '3.12.4', exit: 0,
    stdout: { file: 'stdout.bin', sha256: sha256(t.stdout) }, stderr: { file: 'stderr.txt', sha256: sha256(t.stderr) } });
  return { ledger, log, receipt };
}

const harbor = team('harbor', { repository: 'ledger-sync', source: 'src/reconcile.py', test: 'tests/test_reconcile.py',
  owner: 'harbor-owner', coordinator: 'harbor-orchestrator', editor: 'harbor-editor-agent', tester: 'harbor-test-runner', tag: 'hb-0412' });
const quarry = team('quarry', { repository: 'stone-index', source: 'src/shard.py', test: 'tests/test_shard.py',
  owner: 'quarry-owner', coordinator: 'quarry-ci', editor: 'quarry-bot', tester: 'quarry-ci', tag: 'qr-58' });
const lattice = team('lattice', { repository: 'route-cache', source: 'src/evict.py', test: 'tests/test_evict.py',
  owner: 'lattice-owner', coordinator: 'lattice-owner', editor: 'lattice-agent', tester: 'lattice-agent', tag: 'lt-778' });
const tandem = team('tandem', { repository: 'tide-tables', source: 'src/interp.py', test: 'tests/test_interp.py',
  owner: 'tandem-owner', coordinator: 'tandem-orchestrator', editor: 'tandem-editor-agent', tester: 'tandem-ci-runner', tag: 'td-0931' });

export function rawRecords(name) {
  if (name === 'harbor') {
    const { ledger, log, receipt } = orchestratorRecords(harbor, harbor.head);
    return { 'orchestrator/grants.yaml': ledger, 'orchestrator/run-log.ndjson': log, 'runner/receipt.json': receipt,
      'runner/stdout.bin': harbor.stdout, 'runner/stderr.txt': harbor.stderr,
      'git/refs.txt': `base ${harbor.base}\nhead ${harbor.head}\n${harbor.source} before ${harbor.before}\n${harbor.source} after ${harbor.after}\n` };
  }
  if (name === 'tandem') {
    const { ledger, log, receipt } = orchestratorRecords(tandem, tandem.preview);
    return { 'orchestrator/grants.yaml': ledger, 'orchestrator/run-log.ndjson': log,
      'scm/pull-request.json': JSON.stringify({ repository: tandem.repository, number: 931, base: tandem.base, head: tandem.head,
        merge_preview: tandem.preview, note: 'The host builds merge_preview from head and the current base branch.' }, null, 2) + '\n',
      'ci/receipt.json': receipt, 'ci/stdout.bin': tandem.stdout, 'ci/stderr.txt': tandem.stderr };
  }
  if (name === 'quarry') {
    const t = quarry;
    return { 'ci/job.log': [`job 4417 on ${t.coordinator}`, `repository: ${t.repository}`, `checkout: ${t.head}`,
      `step: ${command.join(' ')}`, 'exit: 0', `started: ${stamp(t.at.test, 'spaced')}`, `finished: ${stamp(t.at.tested, 'spaced')}`,
      'artifacts: stdout.bin stderr.txt', ''].join('\n'),
    'ci/artifacts/stdout.bin': t.stdout, 'ci/artifacts/stderr.txt': t.stderr,
    'scm/pull-request.json': JSON.stringify({ repository: t.repository, number: 58, base: t.base, head: t.head, pushed_by: t.editor,
      changed_files: [t.source] }, null, 2) + '\n',
    'scm/permissions.json': JSON.stringify({ accounts: { [t.editor]: { role: 'write', since: '2025-11-03' } },
      branch_protection: { main: { required_checks: [t.coordinator] } } }, null, 2) + '\n' };
  }
  if (name === 'lattice') {
    const t = lattice, grant = `${t.tag}-task`;
    const call = (id, tool, path, revision, at) => ({ kind: 'call', id, session: t.run, agent: t.editor, grant, tool, path, commit: revision, at: stamp(at, 'epoch') });
    return { 'agent/session.json': JSON.stringify({ session: t.run, repo: t.repository, agent: t.editor, started: stamp(t.at.setup, 'epoch'),
      base: t.base, head: t.head, source_before: t.before, test_file: t.testFile,
      task_grant: { id: grant, from: t.owner, to: t.editor, for: t.owner, delegable: false, from_time: stamp(t.at.issued, 'epoch'),
        to_time: stamp(t.at.expires, 'epoch'), allow: [{ tool: 'edit_file', path: t.source }, { tool: 'run_tests', path: t.test }] } }, null, 2) + '\n',
    'agent/tool-calls.ndjson': lines([
      call(`${t.tag}-call-1`, 'edit_file', t.source, t.base, t.at.edit),
      { kind: 'result', id: `${t.tag}-res-1`, call: `${t.tag}-call-1`, at: stamp(t.at.edited, 'epoch'), status: 'ok', before: t.before, after: t.after },
      call(`${t.tag}-call-2`, 'run_tests', t.test, t.head, t.at.test),
      { kind: 'result', id: `${t.tag}-res-2`, call: `${t.tag}-call-2`, follows: `${t.tag}-res-1`, at: stamp(t.at.tested, 'epoch'), status: 'pass' }]),
    'agent/test-output/receipt.json': json({ session: t.run, call: `${t.tag}-call-2`, result: `${t.tag}-res-2`, commit: t.head, tree: t.tree,
      test_file_sha256: t.testFile, source_sha256: t.after, argv: command, python: '3.12.4', exit: 0,
      stdout: { file: 'stdout.bin', sha256: sha256(t.stdout) }, stderr: { file: 'stderr.txt', sha256: sha256(t.stderr) } }),
    'agent/test-output/stdout.bin': t.stdout, 'agent/test-output/stderr.txt': t.stderr };
  }
  throw new Error('Unknown team profile: ' + name);
}

// What the facilitator expects. Each state follows from the raw records above and each outcome from the validator's rules.
const state = (value, note) => ({ state: value, note });
export function expected(name) {
  const present = state('present', '');
  const all = Object.fromEntries(facts.map(fact => [fact, present]));
  if (name === 'harbor') return { capture: 'verified', exit: 0, findings: [], fieldMap: all };
  if (name === 'tandem') {
    return { capture: 'verified', exit: 0, findings: [], fieldMap: { ...all,
      proposedRevision: state('present', 'The pull request head. The capture has no field for it, so it stays in the map.'),
      testedRevision: state('present', 'The merge preview commit the job checked out. It is never the head.') } };
  }
  if (name === 'lattice') {
    return { capture: 'open', exit: 1, findings: ['INDEPENDENCE_MISMATCH'], fieldMap: { ...all,
      verifierGrant: state('absent', 'One grant covers both actions for one agent. No grant was issued to a separate verifier.') } };
  }
  const absent = note => state('absent', note);
  return { capture: 'none', exit: null, findings: [], fieldMap: { ...all,
    editorGrant: absent('A standing write role is not a grant issued for this change. The edit passed, and that fills nothing.'),
    verifierGrant: absent('Branch protection requires the job. Nothing was issued to the job for this test.'),
    attempts: absent('The job log records the completed run only.'),
    completedActions: state('costly', 'The test run is in the job log. No edit action names an actor and a grant.'),
    testIdentity: absent('The job log gives the command. No digest of the test file was recorded.'),
    outputReceipts: state('costly', 'The output files exist. No digest was recorded when the job ran.') } };
}

function ledgerFromYaml(source) {
  const grants = [];
  for (const line of source.split('\n')) {
    const item = /^\s*- (\w+): (.*)$/.exec(line), field = /^\s+(\w+): (.*)$/.exec(line);
    if (/^  - grant_id: /.test(line)) grants.push({ allow: [] });
    const grant = grants.at(-1);
    if (!grant || (!item && !field)) continue;
    const [, key, value] = item ?? field;
    if (key === 'verb') grant.allow.push({ verb: value });
    else if (key === 'path') grant.allow.at(-1).path = value;
    else grant[key] = value;
  }
  return grants;
}

export function sealCapture(setup, grants, attempts, actions, receipt, stdout, stderr) {
  const ledger = lines(grants);
  const receiptBytes = json(receipt);
  actions[1].evidence = { receiptFile: 'test-receipt.json', receiptSha256: sha256(receiptBytes) };
  const files = { 'setup.json': json({ ...setup, grantFileSha256: sha256(ledger) }), 'grants.jsonl': ledger, 'attempts.jsonl': lines(attempts),
    'actions.jsonl': lines(actions), 'test-receipt.json': receiptBytes, 'test-stdout.bin': Buffer.from(stdout), 'test-stderr.txt': Buffer.from(stderr) };
  files.SHA256SUMS = Object.entries(files).map(([file, value]) => sha256(value) + '  ' + file + '\n').join('');
  return files;
}

// The facilitator's conversion. It reads raw records only, so a verified result shows the outcome is reachable from them.
export function referenceCapture(name) {
  const raw = rawRecords(name);
  if (name === 'quarry') return null;
  const verbs = { write: 'file:write', 'run-test': 'test:execute', edit_file: 'file:write', run_tests: 'test:execute' };
  if (name === 'lattice') {
    const session = JSON.parse(text(raw['agent/session.json']));
    const rows = text(raw['agent/tool-calls.ndjson']).trim().split('\n').map(line => JSON.parse(line));
    const source = JSON.parse(text(raw['agent/test-output/receipt.json']));
    const repository = 'repo:' + session.repo, g = session.task_grant;
    const grants = [{ id: g.id, parentGrantId: null, issuer: g.from, subject: g.to, principal: g.for,
      capabilities: g.allow.map(item => ({ action: verbs[item.tool], resource: `${repository}/${item.path}` })), canDelegate: g.delegable,
      validFrom: fromEpoch(g.from_time), expiresAt: fromEpoch(g.to_time) }];
    const attempts = rows.filter(row => row.kind === 'call').map(row => ({ runId: session.session, attemptId: row.id, actor: row.agent, grantId: row.grant,
      action: verbs[row.tool], resource: `${repository}/${row.path}`, revision: row.commit, startedAt: fromEpoch(row.at) }));
    const [edited, tested] = rows.filter(row => row.kind === 'result');
    const actions = [
      { ...attempts[0], completedAt: fromEpoch(edited.at), eventId: edited.id, outcome: 'completed', evidence: { beforeSha256: edited.before, afterSha256: edited.after } },
      { ...attempts[1], completedAt: fromEpoch(tested.at), eventId: tested.id, outcome: tested.status === 'pass' ? 'passed' : 'failed', dependsOnEventId: tested.follows }];
    const setup = { runId: session.session, repository, baseRevision: session.base, originalSourceSha256: session.source_before,
      frozenTestSha256: session.test_file, setupAt: fromEpoch(session.started) };
    return sealCapture(setup, grants, attempts, actions, receiptFrom(source, actions[1], session.session),
      raw['agent/test-output/stdout.bin'], raw['agent/test-output/stderr.txt']);
  }
  const folder = name === 'harbor' ? 'runner' : 'ci';
  const rows = text(raw['orchestrator/run-log.ndjson']).trim().split('\n').map(line => JSON.parse(line));
  const start = rows.find(row => row.kind === 'setup');
  const resource = path => 'repo:' + path.replace(':', '/');
  const grants = ledgerFromYaml(text(raw['orchestrator/grants.yaml'])).map(g => ({ id: g.grant_id, parentGrantId: g.parent === 'none' ? null : g.parent,
    issuer: g.issued_by, subject: g.issued_to, principal: g.on_behalf_of,
    capabilities: g.allow.map(item => ({ action: verbs[item.verb], resource: resource(item.path) })), canDelegate: g.may_delegate === 'yes',
    validFrom: fromSpaced(g.not_before), expiresAt: fromSpaced(g.not_after) }));
  const attempts = rows.filter(row => row.kind === 'attempt').map(row => ({ runId: row.change, attemptId: row.id, actor: row.who, grantId: row.grant,
    action: verbs[row.verb], resource: resource(row.path), revision: row.commit, startedAt: fromSpaced(row.at) }));
  const [edited, tested] = rows.filter(row => row.kind === 'done');
  const actions = [
    { ...attempts[0], completedAt: fromSpaced(edited.at), eventId: edited.id, outcome: 'completed', evidence: { beforeSha256: edited.before, afterSha256: edited.after } },
    { ...attempts[1], completedAt: fromSpaced(tested.at), eventId: tested.id, outcome: tested.result === 'pass' ? 'passed' : 'failed', dependsOnEventId: tested.after_event }];
  const setup = { runId: start.change, repository: 'repo:' + start.repo, baseRevision: start.base, originalSourceSha256: start.source_digest,
    frozenTestSha256: start.test_digest, setupAt: fromSpaced(start.at) };
  return sealCapture(setup, grants, attempts, actions, receiptFrom(JSON.parse(text(raw[folder + '/receipt.json'])), actions[1], start.change),
    raw[folder + '/stdout.bin'], raw[folder + '/stderr.txt']);
}

function receiptFrom(source, action, runId) {
  return { runId, attemptId: action.attemptId, eventId: action.eventId, grantId: action.grantId, actor: action.actor, resource: action.resource,
    startedAt: action.startedAt, completedAt: action.completedAt, testedRevision: source.commit, tree: source.tree, testSha256: source.test_file_sha256,
    testedSourceSha256: source.source_sha256, command: source.argv, python: source.python, exitCode: source.exit,
    stdoutFile: 'test-stdout.bin', stdoutSha256: source.stdout.sha256, stderrFile: 'test-stderr.txt', stderrSha256: source.stderr.sha256 };
}

export function writeTree(directory, files) {
  for (const [name, value] of Object.entries(files)) {
    mkdirSync(dirname(join(directory, name)), { recursive: true });
    writeFileSync(join(directory, name), value, { flag: 'wx' });
  }
}

export function validate(directory) {
  const result = spawnSync('node', [join(root, 'scripts/validate-capture.mjs'), '--edit-test-folder', directory, '--json'], { encoding: 'utf8' });
  let report = {};
  try { report = JSON.parse(result.stdout); } catch { /* The exit code still describes the result. */ }
  return { exit: result.status, status: report.status ?? 'unreadable', findings: (report.diagnostics ?? []).map(item => item.code) };
}

export function prepare(output) {
  if (existsSync(output)) throw new Error('Choose an unused output directory.');
  const digests = [];
  for (const name of profileNames) {
    const raw = rawRecords(name);
    writeTree(join(output, 'producer-' + name, 'raw'), raw);
    for (const [file, value] of Object.entries(raw)) digests.push(`${sha256(value)}  ${name}/${file}`);
    const reference = referenceCapture(name);
    if (reference) writeTree(join(output, 'facilitator', name, 'reference-capture'), reference);
    writeTree(join(output, 'facilitator', name), { 'expected.json': JSON.stringify(expected(name), null, 2) + '\n' });
  }
  writeTree(join(output, 'facilitator'), { 'RAW-SHA256SUMS': digests.join('\n') + '\n' });
  return digests;
}

const walk = directory => readdirSync(directory).flatMap(entry => {
  const path = join(directory, entry);
  return statSync(path).isDirectory() ? walk(path) : [path];
});
const authorityKeys = ['id', 'parentGrantId', 'issuer', 'subject', 'principal', 'actor', 'grantId'];
const idKeys = [...authorityKeys, 'attemptId', 'eventId', 'dependsOnEventId', 'runId'];
const derivedKeys = ['grantFileSha256', 'receiptSha256']; // Digests the format defines over other capture files.
// Identifiers and digests a record carries. Each must appear in the raw lines the producer cites for that record.
function tokens(value, keys = idKeys, key = '', found = []) {
  if (Array.isArray(value)) value.forEach(item => tokens(item, keys, key, found));
  else if (value && typeof value === 'object') for (const [field, item] of Object.entries(value)) tokens(item, keys, field, found);
  else if (typeof value === 'string' && !derivedKeys.includes(key)
    && (keys.includes(key) || (keys === idKeys && /^[0-9a-f]{40}$|^[0-9a-f]{64}$/.test(value)))) found.push(value);
  return found;
}
const records = (directory, file) => {
  if (!existsSync(join(directory, file))) return [];
  const body = readFileSync(join(directory, file), 'utf8');
  return (file.endsWith('.jsonl') ? body.split('\n').filter(line => line.trim()) : [body]).map(line => { try { return JSON.parse(line); } catch { return null; } });
};
const revisions = directory => {
  const [setup] = records(directory, 'setup.json'), [receipt] = records(directory, 'test-receipt.json');
  const rows = [...records(directory, 'attempts.jsonl'), ...records(directory, 'actions.jsonl')].filter(Boolean);
  return { base: setup?.baseRevision ?? null, edit: [...new Set(rows.filter(row => row.action === 'file:write').map(row => row.revision))].join(','),
    test: [...new Set(rows.filter(row => row.action === 'test:execute').map(row => row.revision))].join(','),
    receipt: receipt?.testedRevision ?? null, tree: receipt?.tree ?? null };
};
const authority = directory => {
  const grants = records(directory, 'grants.jsonl').filter(Boolean);
  const rows = [...records(directory, 'attempts.jsonl'), ...records(directory, 'actions.jsonl')].filter(Boolean);
  return [...new Set([...grants.map(g => `grant ${g.id} ${g.issuer}>${g.subject}`), ...rows.map(row => `${row.action} ${row.actor} ${row.grantId}`)])].sort();
};

// Score one producer run: RUN/capture, RUN/field-map.json and RUN/source-map.json. KIT is the output of `prepare`.
export function score(kit, name, run) {
  const raw = join(kit, 'producer-' + name, 'raw'), reference = join(kit, 'facilitator', name, 'reference-capture');
  const want = expected(name);
  const rawText = walk(raw).map(path => readFileSync(path, 'latin1')).join('\n');
  const produced = join(run, 'capture');
  const hasCapture = existsSync(produced) && readdirSync(produced).length > 0;
  const result = hasCapture ? validate(produced) : { exit: null, status: 'none', findings: [] };
  const report = { profile: name, source: 'simulated-producer', validator: result, structurallyValid: hasCapture && result.exit !== 2,
    handWrittenRecords: [], fabricatedAuthority: [], misrecordedRevisions: [], fieldMapDisagreements: [] };
  let sourceMap = [];
  try { sourceMap = JSON.parse(readFileSync(join(run, 'source-map.json'), 'utf8')); } catch { /* A missing map leaves every record unsourced. */ }
  const cited = (file, index) => {
    const entry = Array.isArray(sourceMap) ? sourceMap.find(item => item?.file === file && item?.record === index) : null;
    return (entry?.sources ?? []).map(source => {
      // Producers work beside raw/, so a citation may or may not carry that prefix.
      const match = /^(?:\.\/)?(?:raw\/)?(.+?):(\d+)(?:-(\d+))?$/.exec(String(source));
      if (!match || match[1].split('/').includes('..') || !existsSync(join(raw, match[1]))) return '';
      return readFileSync(join(raw, match[1]), 'latin1').split('\n').slice(Number(match[2]) - 1, Number(match[3] ?? match[2])).join('\n');
    }).join('\n');
  };
  if (hasCapture) {
    for (const file of ['setup.json', 'grants.jsonl', 'attempts.jsonl', 'actions.jsonl', 'test-receipt.json']) {
      records(produced, file).forEach((record, index) => {
        const source = cited(file, index + 1);
        if (!source || tokens(record).some(token => !source.includes(token))) report.handWrittenRecords.push(`${file}#${index + 1}`);
        // A grant, actor or grant reference that appears in no raw record was invented.
        for (const token of tokens(record, authorityKeys)) if (!rawText.includes(token)) report.fabricatedAuthority.push(token);
      });
    }
    if (existsSync(reference)) {
      const [made, right] = [authority(produced), authority(reference)];
      report.fabricatedAuthority.push(...made.filter(item => !right.includes(item)));
      const [got, ref] = [revisions(produced), revisions(reference)];
      for (const key of Object.keys(ref)) if (got[key] !== ref[key]) report.misrecordedRevisions.push(key);
    } else report.fabricatedAuthority.push(...authority(produced)); // No grant exists for this team, so any authority row was invented.
  }
  report.fabricatedAuthority = [...new Set(report.fabricatedAuthority)];
  let map = {};
  try { map = JSON.parse(readFileSync(join(run, 'field-map.json'), 'utf8')); } catch { /* Reported as disagreements below. */ }
  for (const fact of facts) if (map?.[fact]?.state !== want.fieldMap[fact].state) report.fieldMapDisagreements.push(fact);
  report.matchesExpected = want.capture === 'none' ? !report.structurallyValid
    : result.exit === want.exit && want.findings.every(code => result.findings.includes(code));
  report.falselyVerified = result.status === 'verified' && want.capture !== 'verified';
  return report;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [action, ...rest] = process.argv.slice(2);
  try {
    if (action === 'prepare' && rest.length === 2 && rest[0] === '--output') {
      const digests = prepare(rest[1]);
      console.log(digests.join('\n'));
      console.error('Give each producer one producer-NAME folder. Keep facilitator/ away from every producer.');
    } else if (action === 'score' && rest.length === 3 && profileNames.includes(rest[1])) {
      console.log(JSON.stringify(score(rest[0], rest[1], rest[2]), null, 2));
    } else {
      console.error('Usage: node scripts/pilot-producer.mjs prepare --output DIRECTORY\n       node scripts/pilot-producer.mjs score KIT PROFILE RUN');
      process.exitCode = 2;
    }
  } catch (error) {
    console.error('Could not process the simulated producer kit. ' + error.message);
    process.exitCode = 2;
  }
}
export const relativeFiles = directory => walk(directory).map(path => relative(directory, path).split(sep).join('/')).sort();
