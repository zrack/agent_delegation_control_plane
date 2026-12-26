// One local command: assemble an edit-and-test capture from one orchestrator's records, preview it, validate it and
// make it available only when all of that has finished. It reads and hashes files. It never runs a captured command.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { editTestFolderLimits } from '../src/edit-test-import.mjs';
import { exportRecords } from './export-orchestrator.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const usage = 'Usage: node scripts/package-capture.mjs --records DIRECTORY (--preview | --output NEW_DIRECTORY)';
const sha256 = value => createHash('sha256').update(value).digest('hex');
const refuse = message => Object.assign(new Error(message), { code: 'REFUSED' });
const MAX_ENTRIES = 200;
// A short list of well-known credential shapes. It catches an obvious leak. It is not a secret scanner.
const secretShapes = [
  ['a private key block', new RegExp('-----BEGIN [A-Z ]*' + 'PRIVATE' + ' KEY-----')], // Assembled so this file does not match its own pattern.
  ['an access key ID', /\bAKIA[0-9A-Z]{16}\b/],
  ['a hosting token', /\bgh[pousr]_[A-Za-z0-9]{30,}\b/],
  ['an API key', /\bsk-[A-Za-z0-9_-]{20,}\b/],
  ['a bearer token', /\bBearer\s+[A-Za-z0-9._~+/-]{20,}=*/],
  ['a signed web token', /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/],
];

// Every entry under the records directory, without following anything. A link anywhere stops the package.
function inventory(directory) {
  const entries = [];
  const walk = current => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(current, entry.name), name = relative(directory, path).split(sep).join('/');
      if (entries.length >= MAX_ENTRIES) throw refuse(`The records directory holds more than ${MAX_ENTRIES} entries. Supply the records of one run.`);
      if (entry.isSymbolicLink()) throw refuse(`${name} is a link. Links are rejected.`);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) entries.push(name);
      else throw refuse(`${name} is not a regular file.`);
    }
  };
  if (!lstatSync(directory, { throwIfNoEntry: false })?.isDirectory()) throw refuse('Select the records directory itself. Links are rejected.');
  walk(directory);
  return entries;
}

// Build everything in memory. Nothing is written here.
export function assemble(records) {
  const present = inventory(records);
  let result;
  try { result = exportRecords(records); }
  catch (error) { throw refuse(error.code === 'UNSUPPORTED_SOURCE' ? error.message : 'Could not read these records.'); }
  if (result.missing) {
    throw Object.assign(refuse('No capture can be built. These source fields have no record:\n  ' + result.missing.join('\n  ')), { notes: result.notes });
  }
  for (const [name, value] of Object.entries(result.files)) {
    const size = Buffer.byteLength(value);
    if (size > editTestFolderLimits[name]) throw refuse(`${name} would be ${size} bytes. The capture format allows ${editTestFolderLimits[name]}.`);
    const text = Buffer.from(value).toString('latin1');
    for (const [label, shape] of secretShapes) if (shape.test(text)) throw refuse(`${name} holds what looks like ${label}. Remove it at the source and export again.`);
  }
  const used = new Set(result.sourceMap.flatMap(entry => entry.sources.map(source => source.replace(/:\d+(-\d+)?$/, ''))));
  const receipt = result.files['test-receipt.json'] && [...used].find(name => name.endsWith('/receipt.json'));
  if (receipt) for (const stream of ['stdout', 'stderr']) {
    const file = JSON.parse(readFileSync(join(records, receipt), 'utf8'))[stream]?.file;
    if (file) used.add(dirname(receipt) + '/' + file);
  }
  const included = Object.entries(result.files).map(([name, value]) => ({ file: 'capture/' + name, bytes: Buffer.byteLength(value), sha256: sha256(value) }));
  const files = Object.fromEntries(Object.entries(result.files).map(([name, value]) => ['capture/' + name, value]));
  files['source-map.json'] = JSON.stringify(result.sourceMap, null, 2) + '\n';
  files['field-map.json'] = JSON.stringify(result.fieldMap, null, 2) + '\n';
  return { files, preview: { included, readFrom: present.filter(name => used.has(name)), leftOut: present.filter(name => !used.has(name)), notes: result.notes } };
}

function validate(directory) {
  const result = spawnSync(process.execPath, [join(root, 'scripts/validate-capture.mjs'), '--edit-test-folder', directory, '--json'], { encoding: 'utf8' });
  let report = null;
  try { report = JSON.parse(result.stdout); } catch { /* Treated as invalid below. */ }
  return { exit: result.status, report };
}
const identical = (directory, files) => {
  const names = [];
  const walk = current => readdirSync(current, { withFileTypes: true }).forEach(entry => entry.isDirectory() ? walk(join(current, entry.name)) : names.push(relative(directory, join(current, entry.name)).split(sep).join('/')));
  walk(directory);
  return names.sort().join('\n') === Object.keys(files).sort().join('\n')
    && names.every(name => Buffer.compare(readFileSync(join(directory, name)), Buffer.from(files[name])) === 0);
};

// Stage beside the output, validate the staged folder, then rename it into place. Returns { exit, status, findings, preview, reused }.
export function packageRecords(records, output, { beforeCommit = () => {} } = {}) {
  const target = resolve(output), staging = join(dirname(target), `.${basename(target)}.staging`);
  const { files, preview } = assemble(records);
  if (existsSync(target)) {
    const previous = lstatSync(target).isDirectory() && existsSync(join(target, 'validation.json')) ? JSON.parse(readFileSync(join(target, 'validation.json'), 'utf8')) : null;
    if (!previous || !identical(target, { ...files, 'validation.json': readFileSync(join(target, 'validation.json')) })) {
      throw refuse('The output directory already exists and holds something else. Choose a new directory.');
    }
    return { exit: previous.exit, status: previous.status, findings: previous.findings, preview, reused: true };
  }
  // A staging folder left by an interrupted run was never a result. Clear it and start again.
  rmSync(staging, { recursive: true, force: true });
  try {
    mkdirSync(join(staging, 'capture'), { recursive: true });
    for (const [name, value] of Object.entries(files)) writeFileSync(join(staging, name), value, { flag: 'wx' });
    const checked = validate(join(staging, 'capture'));
    if (![0, 1].includes(checked.exit) || !checked.report) throw refuse('The assembled folder is not a valid capture: ' + (checked.report?.diagnostics?.[0]?.message ?? 'the validator could not read it.'));
    const summary = { exit: checked.exit, status: checked.report.status, findings: checked.report.diagnostics.map(item => item.code) };
    writeFileSync(join(staging, 'validation.json'), JSON.stringify({ ...summary, report: checked.report }, null, 2) + '\n', { flag: 'wx' });
    beforeCommit();
    renameSync(staging, target);
    return { ...summary, preview, reused: false };
  } catch (error) {
    rmSync(staging, { recursive: true, force: true });
    throw error;
  }
}

function printPreview(preview) {
  console.log('Included in the package:');
  for (const item of preview.included) console.log(`  ${item.file} · ${item.bytes} bytes · SHA-256 ${item.sha256}`);
  console.log('  source-map.json, field-map.json and validation.json');
  console.log('Read from the records: ' + preview.readFrom.join(', '));
  console.log('Left out: ' + (preview.leftOut.length ? preview.leftOut.join(', ') : 'nothing'));
  for (const note of preview.notes) console.log('Note: ' + note);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  let values = {};
  try { ({ values } = parseArgs({ options: { records: { type: 'string' }, output: { type: 'string' }, preview: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } })); }
  catch { /* Usage is printed below. */ }
  if (values.help) console.log(usage);
  else if (!values.records || Boolean(values.preview) === Boolean(values.output)) { console.error(usage); process.exitCode = 2; }
  else {
    try {
      if (values.preview) {
        printPreview(assemble(values.records).preview);
        console.log('Nothing was written.');
      } else {
        const result = packageRecords(values.records, values.output);
        printPreview(result.preview);
        console.log(result.reused ? 'This package already exists with the same contents. Nothing was written.' : 'Wrote the package.');
        console.log(`Validation · ${result.status}` + (result.findings.length ? ' · ' + result.findings.join(', ') : ''));
        if (result.exit === 1) console.log('The capture is valid and has findings. Review it as it is. Do not change a record to clear a finding.');
        process.exitCode = result.exit;
      }
    } catch (error) {
      for (const note of error.notes ?? []) console.error('Note: ' + note);
      console.error(error.code === 'REFUSED' ? error.message : 'Could not package these records.');
      console.error('Nothing was made available.');
      process.exitCode = 2;
    }
  }
}
