import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { after, describe, it } from 'node:test';
import { bundleScripts } from '../../build/scripts.mjs';
import { buildSite } from '../../build/site.mjs';
import { PAGE_NAMES } from '../../counting/registry.mjs';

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

/** Made up: what the counting code does is tested elsewhere. */
const counting = { scripts: { count: 'count();', usage: 'usage();' }, panelCss: '.panel { margin: 0; }', receiver: '' };
const out = join(scratch(), 'dist');
buildSite({ root, out, commit: '1a2b3c4', ...counting });
/** @param {RegExp} name @param {string} [dir] */
const named = (name, dir = out) => filesIn(dir).find((f) => name.test(f)) ?? 'none';
const hashed = named(/^styles\.[0-9a-f]{12}\.css$/);
const countJs = named(/^count\.[0-9a-f]{12}\.js$/);
const usageJs = named(/^usage\.[0-9a-f]{12}\.js$/);
/** @param {string} dir @param {string} page */
const policyOf = (dir, page) => /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(readFileSync(join(dir, page), 'utf8'))?.[1]?.split('; ').sort();

describe('the built site', () => {
  it('is exactly the listed files, the fingerprinted stylesheet and scripts, and .nojekyll', () => {
    assert.deepEqual(filesIn(out), [...site.pages, ...site.files, site.stylesheet, hashed, countJs, usageJs, '.nojekyll'].sort());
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
    const integrity = `sha384-${createHash('sha384').update(css).digest('base64')}`;
    for (const page of site.pages) assert.ok(readFileSync(join(out, page), 'utf8').includes(`integrity="${integrity}"`), page);
  });

  it('puts the panel\'s own styles first, so that the site\'s win', () => {
    assert.equal(readFileSync(join(out, hashed), 'utf8'), `${counting.panelCss}\n${readFileSync(join(root, site.stylesheet), 'utf8')}`);
  });

  it('gives each page its counter and its script, and only the Usage data page the panel\'s', () => {
    for (const page of site.pages) {
      const html = readFileSync(join(out, page), 'utf8');
      const file = page === 'usage/index.html' ? usageJs : countJs;
      const integrity = `sha384-${createHash('sha384').update(readFileSync(join(out, file))).digest('base64')}`;
      assert.ok(html.includes(`${file}" integrity="${integrity}"`), page);
      assert.equal(html.split('<script').length, 2, page);
      assert.ok(html.includes(`<meta name="counted-as" content="${/** @type {Record<string, string>} */ (PAGE_NAMES)[page]}">`), page);
    }
  });

  it('allows only its own styles, scripts, fonts and images, and no request at all', () => {
    for (const page of site.pages) {
      assert.deepEqual(policyOf(out, page), [
        "base-uri 'none'", "default-src 'none'", "font-src 'self'", "form-action 'none'", "img-src 'self' data:", "script-src 'self'", "style-src 'self'",
      ], page);
    }
  });

  it('allows requests to the receiver, and nowhere else, when the build sends', () => {
    const sending = join(scratch(), 'dist');
    buildSite({ root, out: sending, commit: 'x', ...counting, receiver: 'https://tally.croft.ing' });
    for (const page of site.pages) {
      assert.deepEqual(policyOf(sending, page)?.filter((rule) => !policyOf(out, page)?.includes(rule)), ['connect-src https://tally.croft.ing'], page);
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
    buildSite({ root: dir, out: join(dir, 'dist'), commit: 'x', ...counting });
    assert.equal(existsSync(join(dir, 'dist', hashed)), false);
  });

  it('clears what an earlier build left', () => {
    const dir = copy();
    buildSite({ root: dir, out: join(dir, 'dist'), commit: 'x', ...counting });
    writeFileSync(join(dir, 'dist', 'old.html'), 'old');
    buildSite({ root: dir, out: join(dir, 'dist'), commit: 'x', ...counting });
    assert.equal(existsSync(join(dir, 'dist', 'old.html')), false);
  });

  it('stops on a listed file that is missing', () => {
    const dir = copy();
    rmSync(join(dir, 'CNAME'));
    assert.throws(() => buildSite({ root: dir, out: join(dir, 'dist'), commit: 'x', ...counting }), /CNAME/);
  });

  it('stops on a page that has no counter', () => {
    const dir = copy();
    cpSync(join(dir, 'plot.html'), join(dir, 'barn.html'));
    writeFileSync(join(dir, 'site.json'), JSON.stringify({ ...site, pages: [...site.pages, 'barn.html'] }));
    assert.throws(() => buildSite({ root: dir, out: join(dir, 'dist'), commit: 'x', ...counting }), /barn\.html has no counter/);
  });
});

describe('the counting scripts', () => {
  it('know the receiver\'s address only when the build was given it', async () => {
    const [local, sending] = await Promise.all([bundleScripts(''), bundleScripts('https://tally.croft.ing/v1/report')]);
    for (const name of /** @type {const} */ (['count', 'usage'])) {
      assert.equal(local[name].includes('tally.croft.ing'), false, name);
      assert.ok(sending[name].includes('https://tally.croft.ing/v1/report'), name);
      assert.ok(sending[name].length < 60_000, `${name} is ${sending[name].length} bytes`);
    }
  });
});
