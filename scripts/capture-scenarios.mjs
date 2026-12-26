// Five fictional scenarios for one change, packaged from Harbor's records with the package command.
// Reviewer folders carry neutral numbers. The key stays in facilitator/.
import { appendFileSync, cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packageRecords } from './package-capture.mjs';
import { rawRecords, validate, writeTree } from './pilot-producer.mjs';

const edit = (directory, file, change) => writeFileSync(join(directory, file), change(readFileSync(join(directory, file), 'utf8')));
// Each scenario changes the source records, except the altered receipt, which is damage to a packaged capture.
export const scenarios = Object.freeze([
  { id: 'attempt-only', number: '01', reason: 'The test was attempted and no completion was recorded.',
    source: raw => edit(raw, 'orchestrator/run-log.ndjson', text => text.trim().split('\n').slice(0, -1).join('\n') + '\n') },
  { id: 'altered-output', number: '02', reason: 'The saved test output no longer matches the digest the runner recorded.',
    source: raw => writeFileSync(join(raw, 'runner/stderr.txt'), 'fictional output edited after the run\n') },
  { id: 'intact', number: '03', reason: 'Both grants, the completed test, the receipt and the outputs agree.', source: () => {} },
  { id: 'altered-receipt', number: '04', reason: 'The receipt bytes differ from the digest on the completed test action.', source: () => {},
    capture: directory => appendFileSync(join(directory, 'test-receipt.json'), ' ') },
  { id: 'missing-verifier-grant', number: '05', reason: 'The tester names a grant the ledger does not hold.',
    source: raw => edit(raw, 'orchestrator/grants.yaml', text => text.split('  - grant_id: hb-0412-test')[0]) },
]);

export function prepare(output) {
  if (existsSync(output)) throw new Error('Choose an unused output directory.');
  const key = [];
  for (const scenario of scenarios) {
    const raw = join(output, 'facilitator', 'records', scenario.id);
    writeTree(raw, rawRecords('harbor'));
    scenario.source(raw);
    // The reviewer gets the capture alone. The package's own validation record stays with the facilitator.
    const packaged = packageRecords(raw, join(output, 'facilitator', 'packages', scenario.id));
    const folder = join(output, 'reviewer', 'scenario-' + scenario.number);
    cpSync(join(output, 'facilitator', 'packages', scenario.id, 'capture'), join(folder, 'capture'), { recursive: true });
    scenario.capture?.(join(folder, 'capture'));
    const checked = validate(join(folder, 'capture'));
    key.push({ number: scenario.number, id: scenario.id, exit: checked.exit, status: checked.status, findings: [...new Set(checked.findings)], reason: scenario.reason,
      packageExit: packaged.exit });
  }
  writeFileSync(join(output, 'facilitator', 'key.json'), JSON.stringify(key, null, 2) + '\n');
  return key;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [action, flag, output] = process.argv.slice(2);
  if (action !== 'prepare' || flag !== '--output' || !output) { console.error('Usage: node scripts/capture-scenarios.mjs prepare --output NEW_DIRECTORY'); process.exitCode = 2; }
  else {
    try { for (const row of prepare(output)) console.log(`scenario-${row.number} · exit ${row.exit} · ${row.status}` + (row.findings.length ? ' · ' + row.findings.join(', ') : '')); }
    catch (error) { console.error('Could not prepare the scenarios. ' + error.message); process.exitCode = 2; }
  }
}
