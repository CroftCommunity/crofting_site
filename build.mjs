// npm run build: the source pages, as published, into dist/ (or the folder named after it).
// With TALLY_ENDPOINT set, a build that sends its usage counts there. Only the publish job on main
// sets it, and the gate, to test that build before it is published.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readTallyEndpoint } from 'croft-pwa/tally';
import { bundleScripts } from './build/scripts.mjs';
import { buildSite } from './build/site.mjs';

const root = import.meta.dirname;
const folder = process.argv[2] ?? 'dist';
const { endpoint, origin } = readTallyEndpoint(process.env['TALLY_ENDPOINT']);
const commit = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const built = buildSite({
  root,
  out: join(root, folder),
  commit,
  scripts: await bundleScripts(endpoint),
  panelCss: readFileSync(fileURLToPath(import.meta.resolve('croft-pwa/tally/panel.css')), 'utf8'),
  receiver: origin,
});
console.log(`built ${commit} -> ${folder}/  (${built.pages} pages, ${built.files} files, ${built.stylesheet}); reports ${origin === '' ? 'stay here' : `go to ${origin}`}`);
