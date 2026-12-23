// Writes the published site: exactly what site.json lists, and nothing else.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { renderPage } from './page.mjs';

// Everything a page may load. Scripts are refused outright.
// - `data:` is the drystone divider, drawn inside the stylesheet.
// - No `frame-ancestors`: browsers ignore it in a <meta> tag (croft-pwa docs/SECURITY.md).
const POLICY = [
  "default-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "img-src 'self' data:",
  "font-src 'self'",
  "style-src 'self'",
].join('; ');

/**
 * @param {{ root: string, out: string, commit: string }} options
 * @returns {{ pages: number, files: number, stylesheet: string }}
 */
export function buildSite({ root, out, commit }) {
  /** @type {{ pages: string[], stylesheet: string, files: string[] }} */
  const site = JSON.parse(readFileSync(join(root, 'site.json'), 'utf8'));
  /** @param {string} name @param {string | Buffer} body */
  const write = (name, body) => {
    mkdirSync(dirname(join(out, name)), { recursive: true });
    writeFileSync(join(out, name), body);
  };

  const css = readFileSync(join(root, site.stylesheet));
  // The hash is in the name, not after a `?`: GitHub's cache ignores what follows a `?`, and could
  // answer a new page with the old stylesheet, which its fingerprint then refuses.
  const stylesheet = `styles.${createHash('sha256').update(css).digest('hex').slice(0, 12)}.css`;
  const integrity = `sha384-${createHash('sha384').update(css).digest('base64')}`;

  rmSync(out, { recursive: true, force: true });
  for (const path of site.pages) {
    write(path, renderPage(readFileSync(join(root, path), 'utf8'), { path, policy: POLICY, stylesheet, integrity, commit }));
  }
  write(stylesheet, css);
  for (const file of [site.stylesheet, ...site.files]) cpSync(join(root, file), join(out, file), { recursive: true });
  write('.nojekyll', ''); // GitHub serves the files as they are.

  return { pages: site.pages.length, files: site.files.length, stylesheet };
}
