import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { after, describe, it } from 'node:test';
import { buildSite } from '../../build/site.mjs';

const root = join(import.meta.dirname, '..', '..');
const site = JSON.parse(readFileSync(join(root, 'site.json'), 'utf8'));
/** @type {string[]} */
const made = [];
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));
const scratch = () => {
  const dir = mkdtempSync(join(tmpdir(), 'build-site-'));
  made.push(dir);
  return dir;
};
/** @param {string} dir */
const filesIn = (dir) =>
  /** @type {string[]} */ (readdirSync(dir, { recursive: true })).filter((f) => statSync(join(dir, f)).isFile()).sort();
/** @param {string} html */
const visible = (html) => html.replace(/<head>.*<\/head>/s, '').replace(/<[^>]+>/g, '');

const out = join(scratch(), 'dist');
buildSite({ root, out, commit: '1a2b3c4' });
const hashed = filesIn(out).find((f) => /^styles\.[0-9a-f]{12}\.css$/.test(f)) ?? 'none';

describe('the built site', () => {
  it('is exactly the listed files, the fingerprinted stylesheet and .nojekyll', () => {
    assert.deepEqual(filesIn(out), [...site.pages, ...site.files, site.stylesheet, hashed, '.nojekyll'].sort());
  });

  it('says what the source says, on every page', () => {
    for (const page of site.pages) {
      assert.equal(visible(readFileSync(join(out, page), 'utf8')), visible(readFileSync(join(root, page), 'utf8')), page);
    }
  });

  it('carries every other file byte for byte', () => {
    for (const file of [...site.files, site.stylesheet]) {
      assert.deepEqual(readFileSync(join(out, file)), readFileSync(join(root, file)), file);
    }
  });

  it('fingerprints the bytes it publishes', () => {
    const css = readFileSync(join(out, hashed));
    assert.deepEqual(css, readFileSync(join(root, site.stylesheet)));
    const integrity = `sha384-${createHash('sha384').update(css).digest('base64')}`;
    for (const page of site.pages) assert.ok(readFileSync(join(out, page), 'utf8').includes(`integrity="${integrity}"`), page);
  });

  it('allows only its own styles, fonts and images', () => {
    for (const page of site.pages) {
      const policy = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(readFileSync(join(out, page), 'utf8'))?.[1];
      assert.deepEqual(policy?.split('; ').sort(), [
        "base-uri 'none'", "default-src 'none'", "font-src 'self'", "form-action 'none'", "img-src 'self' data:", "style-src 'self'",
      ], page);
    }
  });

  it('links only to files it contains', () => {
    for (const page of site.pages) {
      const links = [...readFileSync(join(out, page), 'utf8').matchAll(/(?:href|src)="([^"]*)"/g)].map((m) => m[1] ?? '');
      for (const link of links.filter((l) => !/^(https?:|#)/.test(l))) {
        const target = posix.join(dirname(page), link.replace(/#.*/, ''), link.replace(/#.*/, '').endsWith('/') ? 'index.html' : '');
        assert.ok(existsSync(join(out, target)), `${link} on ${page}`);
      }
    }
  });
});

describe('building', () => {
  const copy = () => {
    const dir = scratch();
    for (const name of ['site.json', site.stylesheet, ...site.pages, ...site.files]) cpSync(join(root, name), join(dir, name));
    return dir;
  };

  it('a changed stylesheet gets a new name', () => {
    const dir = copy();
    writeFileSync(join(dir, site.stylesheet), 'body { color: black; }');
    buildSite({ root: dir, out: join(dir, 'dist'), commit: 'x' });
    assert.equal(existsSync(join(dir, 'dist', hashed)), false);
  });

  it('clears what an earlier build left', () => {
    const dir = copy();
    buildSite({ root: dir, out: join(dir, 'dist'), commit: 'x' });
    writeFileSync(join(dir, 'dist', 'old.html'), 'old');
    buildSite({ root: dir, out: join(dir, 'dist'), commit: 'x' });
    assert.equal(existsSync(join(dir, 'dist', 'old.html')), false);
  });

  it('stops on a listed file that is missing', () => {
    const dir = copy();
    rmSync(join(dir, 'CNAME'));
    assert.throws(() => buildSite({ root: dir, out: join(dir, 'dist'), commit: 'x' }), /CNAME/);
  });
});
