// What the site says about itself must be true of what it does (owner, 2026-12-22 and 2026-12-23).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const root = join(import.meta.dirname, '..', '..');
/** @param {string} name */
const read = (name) => readFileSync(join(root, name), 'utf8');
/** @type {{ pages: string[] }} */
const { pages } = JSON.parse(read('site.json'));

const LINE = '<p>AGPL-3.0. No cookies. This site counts how its pages are used, never who used them. <a href="/usage/">Usage data</a></p>';

describe('the promise', () => {
  it('is the approved one at the foot of every page, with the way to the off switch', () => {
    for (const page of pages) assert.equal(read(page).split(LINE).length, 2, page);
  });

  it('is nowhere the old one, which counting made untrue', () => {
    for (const file of [...pages, 'README.md', 'styles.css']) {
      const words = read(file).replace(/\s+/g, ' ');
      for (const old of [/no scripts/i, /no tracking/i, /no analytics/i, /no JavaScript/i, /\bNo JS\b/, /no\s+external requests/i, /none of them reaches a reader/i]) {
        assert.doesNotMatch(words, old, file);
      }
    }
  });
});

describe('the Usage data page\'s introduction', () => {
  const words = read('usage/index.html').replace(/\s+/g, ' ');

  it('names the once-a-day counts, which are nearly half of what is counted', () => {
    assert.ok(words.includes('and, once a day, roughly where in the world and on what kind of browser and device.'));
  });

  it('says a browser can start sharing off, and not only the reader', () => {
    assert.ok(words.includes('Sharing is on unless your browser asks sites not to share your data, or you turn it off here.'));
    assert.ok(!words.includes('Sharing is on unless you turn it off here'));
  });
});

describe('the workflows', () => {
  const files = readdirSync(join(root, '.github', 'workflows'));
  const ADDRESS = 'TALLY_ENDPOINT: https://tally.croft.ing/v1/report';

  it('give the receiver\'s address to one step: the build the publish job makes on main', () => {
    const named = files.flatMap((file) => [...read(`.github/workflows/${file}`).matchAll(/TALLY_ENDPOINT|tally\.croft\.ing/g)].map(() => file));
    assert.deepEqual(named, ['ci.yml', 'ci.yml']);
    const [, deploy = ''] = read('.github/workflows/ci.yml').split(/^ {2}deploy:$/m);
    assert.match(deploy, /^ {4}if: github\.ref == 'refs\/heads\/main'$/m);
    assert.ok(deploy.includes(`- run: npm run build\n        env:\n          ${ADDRESS}\n`));
  });

  it('keep the last publish\'s fingerprinted files, after the build and before the publish', () => {
    const ci = read('.github/workflows/ci.yml');
    const steps = ['- run: npm run build', '- run: node tools/keep-previous.mjs', 'pages-deploy.sh root dist'].map((step) => ci.indexOf(step));
    assert.ok(steps.every((at) => at > 0));
    assert.deepEqual(steps, steps.toSorted((a, b) => a - b));
  });
});
