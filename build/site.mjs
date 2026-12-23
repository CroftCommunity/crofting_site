// Writes the published site: exactly what site.json lists, and nothing else.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { PAGE_NAMES } from '../counting/registry.mjs';
import { renderPage } from './page.mjs';

// Everything a page may load. The only script is the build's own.
// - `data:` is the drystone divider, drawn inside the stylesheet.
// - No `frame-ancestors`: browsers ignore it in a <meta> tag (croft-pwa docs/SECURITY.md).
const POLICY = [
  "default-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "img-src 'self' data:",
  "font-src 'self'",
  "style-src 'self'",
  "script-src 'self'",
];

/** @param {string | Buffer} body @param {'sha256' | 'sha384'} kind */
const hash = (body, kind) => createHash(kind).update(body);
/** @param {string | Buffer} body */
const integrityOf = (body) => `sha384-${hash(body, 'sha384').digest('base64')}`;
// The hash is in the name, not after a `?`: GitHub's cache ignores what follows a `?`, and could
// answer a new page with an old file, which its fingerprint then refuses.
/** @param {string} name @param {string | Buffer} body @param {string} kind */
const fingerprinted = (name, body, kind) => `${name}.${hash(body, 'sha256').digest('hex').slice(0, 12)}.${kind}`;

/**
 * @typedef {object} Counting
 * @property {{ count: string, usage: string }} scripts  build/scripts.mjs
 * @property {string} panelCss  the shared panel's own styles
 * @property {string} receiver  the origin reports go to, or '' for a build that sends nothing
 */

/**
 * @param {{ root: string, out: string, commit: string } & Counting} options
 * @returns {{ pages: number, files: number, stylesheet: string }}
 */
export function buildSite({ root, out, commit, scripts, panelCss, receiver }) {
  /** @type {{ pages: string[], stylesheet: string, files: string[] }} */
  const site = JSON.parse(readFileSync(join(root, 'site.json'), 'utf8'));
  /** @param {string} name @param {string | Buffer} body */
  const write = (name, body) => {
    mkdirSync(dirname(join(out, name)), { recursive: true });
    writeFileSync(join(out, name), body);
  };

  const css = `${panelCss}\n${readFileSync(join(root, site.stylesheet), 'utf8')}`;
  const stylesheet = fingerprinted('styles', css, 'css');
  const policy = [...POLICY, ...(receiver === '' ? [] : [`connect-src ${receiver}`])].join('; ');
  const count = { file: fingerprinted('count', scripts.count, 'js'), integrity: integrityOf(scripts.count) };
  const usage = { file: fingerprinted('usage', scripts.usage, 'js'), integrity: integrityOf(scripts.usage) };
  /** @type {Readonly<Record<string, string>>} */
  const counters = PAGE_NAMES;

  rmSync(out, { recursive: true, force: true });
  for (const path of site.pages) {
    const counter = counters[path];
    if (counter === undefined) throw new Error(`build: ${path} has no counter in counting/registry.mjs`);
    const script = counter === PAGE_NAMES['usage/index.html'] ? usage : count;
    write(path, renderPage(readFileSync(join(root, path), 'utf8'), { path, policy, stylesheet, integrity: integrityOf(css), commit, counter, script }));
  }
  write(count.file, scripts.count);
  write(usage.file, scripts.usage);
  write(stylesheet, css);
  for (const file of [site.stylesheet, ...site.files]) cpSync(join(root, file), join(out, file), { recursive: true });
  write('.nojekyll', ''); // GitHub serves the files as they are.

  return { pages: site.pages.length, files: site.files.length, stylesheet };
}
