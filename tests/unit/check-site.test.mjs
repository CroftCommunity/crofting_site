import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const root = join(import.meta.dirname, '..', '..');
const site = JSON.parse(readFileSync(join(root, 'site.json'), 'utf8'));

/**
 * Run the checks on a copy of the site, after changing the copy.
 * @param {(dir: string) => void} change
 */
function checkAfter(change) {
  const dir = mkdtempSync(join(tmpdir(), 'check-site-'));
  try {
    for (const name of ['site.json', 'checks', site.stylesheet, ...site.pages, ...site.files]) {
      cpSync(join(root, name), join(dir, name), { recursive: true });
    }
    change(dir);
    const run = spawnSync('python3', [join(dir, 'checks', 'check_site.py')], { encoding: 'utf8' });
    return { ok: run.status === 0, output: run.stdout + run.stderr };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
/** @param {string} dir @param {string} name @param {string} body */
function write(dir, name, body) {
  mkdirSync(join(dir, name, '..'), { recursive: true });
  writeFileSync(join(dir, name), body);
}

describe('check_site.py', () => {
  it('passes on the site as it is', () => {
    const { ok, output } = checkAfter(() => {});
    assert.ok(ok, output);
  });

  it('ignores pages that belong to installed packages, builds and reports', () => {
    const { ok, output } = checkAfter((dir) => {
      for (const top of ['node_modules/x', 'dist', 'playwright-report', 'test-results/y']) {
        write(dir, `${top}/index.html`, '<script src="https://elsewhere.example/x.js"></script>');
      }
    });
    assert.ok(ok, output);
  });

  it('fails on a page nobody listed, and names it', () => {
    const { ok, output } = checkAfter((dir) => write(dir, 'field/index.html', '<!DOCTYPE html><title>Field</title>'));
    assert.equal(ok, false);
    assert.match(output, /page not listed in site\.json: field\/index\.html/);
  });

  it('fails on a listed page or file that is missing, and names it', () => {
    for (const name of ['wall.html', 'assets/fonts/OFL-Lora.txt']) {
      const { ok, output } = checkAfter((dir) => rmSync(join(dir, name)));
      assert.equal(ok, false);
      assert.ok(output.includes(`listed in site.json but missing: ${name}`), output);
    }
  });

  it('fails on a link to a file that exists here but is not published', () => {
    const { ok, output } = checkAfter((dir) => {
      write(dir, 'NOTES.md', 'working notes');
      const page = join(dir, 'library.html');
      writeFileSync(page, readFileSync(page, 'utf8').replace('</main>', '<a href="NOTES.md">Notes</a></main>'));
    });
    assert.equal(ok, false);
    assert.match(output, /'NOTES\.md' in library\.html/);
  });

  it('still refuses a script', () => {
    const { ok } = checkAfter((dir) => {
      const page = join(dir, 'plot.html');
      writeFileSync(page, readFileSync(page, 'utf8').replace('</body>', '<script>1</script></body>'));
    });
    assert.equal(ok, false);
  });
});
