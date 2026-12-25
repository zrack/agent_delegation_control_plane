// Write the fictional edit-and-test captures and review targets for the paired reviewer exercise.
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { editTestFiles, expectedRevision, writeFolder } from '../tests/fixtures/edit-test.mjs';

const output = process.argv[2];
if (!output || process.argv.length !== 3) throw new Error('Expected the empty staging directory from edit_test_pilot.py.');
const files = { passing: editTestFiles('passing'), 'missing-grant': editTestFiles('missing-grant') };
for (const [name, contents] of Object.entries(files)) await writeFolder(join(output, 'captures', name), contents);
// The later head is a second fictional commit. No capture in this exercise records it.
const later = createHash('sha1').update('fictional later edit').digest('hex');
if (later === expectedRevision) throw new Error('The two fictional revisions must differ.');
const { repository } = JSON.parse(files.passing['setup.json']);
await writeFile(join(output, 'targets.json'), JSON.stringify({ captureAlias: repository, tested: expectedRevision, later }) + '\n', { flag: 'wx' });
