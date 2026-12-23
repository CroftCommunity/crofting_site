// npm run build: the source pages, as published, into dist/.
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { buildSite } from './build/site.mjs';

const root = import.meta.dirname;
const commit = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const built = buildSite({ root, out: join(root, 'dist'), commit });
console.log(`built ${commit} -> dist/  (${built.pages} pages, ${built.files} files, ${built.stylesheet})`);
