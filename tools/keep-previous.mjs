// The publish job's last step before publishing: node tools/keep-previous.mjs
// Copies into dist/ the fingerprinted files that the pages now on gh-pages ask for
// (build/previous.mjs says why).
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { filesToKeep } from '../build/previous.mjs';

const root = join(import.meta.dirname, '..');
/** @param {string[]} args */
const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 64 * 1024 * 1024 });

git('fetch', '--no-tags', '--depth=1', 'origin', 'gh-pages');
const published = git('ls-tree', '-r', '--name-only', 'FETCH_HEAD').toString().split('\n').filter((f) => !f.startsWith('pr-preview/'));
/** @type {{ pages: string[] }} */
const { pages } = JSON.parse(readFileSync(join(root, 'site.json'), 'utf8'));
const html = pages.filter((page) => published.includes(page)).map((page) => git('show', `FETCH_HEAD:${page}`).toString());
const keep = filesToKeep(html, readdirSync(join(root, 'dist'))).filter((file) => published.includes(file));
for (const file of keep) writeFileSync(join(root, 'dist', file), git('show', `FETCH_HEAD:${file}`));
console.log(`kept for pages already handed out: ${keep.join(', ') || 'nothing'}`);
