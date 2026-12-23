import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { expect, test } from '@playwright/test';

// The build that is published, read at the address it is published at. Every request is answered
// here: the pages from dist-sending/, a preview beside them from dist/ (as GitHub serves the two),
// and the receiver by a stand-in. Nothing reaches croft.ing or the real receiver.

const root = join(import.meta.dirname, '..', '..');
const SITE = 'https://croft.ing';
const PREVIEW = '/pr-preview/pr-1';
/** @type {Record<string, string>} */
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

/** @param {string} path */
const fileFor = (path) => {
  const [folder, name] = path.startsWith(`${PREVIEW}/`) ? ['dist', path.slice(PREVIEW.length)] : ['dist-sending', path];
  const file = join(root, folder, name);
  const page = existsSync(file) && statSync(file).isDirectory() ? join(file, 'index.html') : file;
  return existsSync(page) ? page : null;
};

/**
 * @typedef {{ url: string, body: { app: string, counts: Record<string, number> }, headers: Record<string, string> }} Sent
 * @type {Sent[]}
 */
let sent = [];
/** @type {string[]} */
let problems = [];

test.beforeEach(async ({ context, page }) => {
  sent = [];
  problems = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === SITE) {
      const file = fileFor(url.pathname);
      return file === null ? route.fulfill({ status: 404 }) : route.fulfill({ body: readFileSync(file), contentType: TYPES[extname(file)] ?? 'text/plain' });
    }
    if (url.href === 'https://tally.croft.ing/v1/report') {
      sent.push({ url: url.href, body: JSON.parse(request.postData() ?? 'null'), headers: await request.allHeaders() });
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': SITE }, body: '{"ok":true}' });
    }
    return route.fulfill({ status: 204 }); // a link out: the reader stays where they were
  });
});

test('a first visit sends one report: the page, and the five once-a-day words', async ({ page }) => {
  await page.goto(`${SITE}/`);
  await expect.poll(() => sent.length).toBe(1);
  const [report] = sent;
  expect(report?.body.app).toBe('croft-ing');
  expect(Object.keys(report?.body.counts ?? {}).filter((name) => !name.startsWith('time_')).map((name) => name.replace(/__.*/, '')).sort()).toEqual([
    'active_browser', 'active_device', 'active_engine', 'active_place', 'active_system', 'page_home',
  ]);
  expect(report?.headers['cookie']).toBeUndefined();
  expect(report?.headers['referer']).toBeUndefined();
  expect(problems).toEqual([]);
});

test('the rest goes with Send now, and the page says who got it', async ({ page }) => {
  await page.goto(`${SITE}/`);
  await expect.poll(() => sent.length).toBe(1);
  await page.getByRole('link', { name: 'Bluebird', exact: true }).click();
  await page.getByRole('link', { name: 'bluebird.croft.ing', exact: true }).click();
  await page.goto(`${SITE}/usage/`);
  await page.getByRole('button', { name: 'Send now (to tally.croft.ing)' }).click();
  await expect.poll(() => sent.length).toBe(2);
  expect(sent[1]?.body.counts).toMatchObject({ page_bluebird: 1, page_usage: 1, nav_home__to__bluebird: 1, feature_opened_bluebird: 1 });
  await expect(page.locator('[data-tally="last-attempt"]')).toContainText('sent');
});

test('turned off, nothing is sent: not at once, not on the next page, not by the button', async ({ page }) => {
  // Chosen before the first page is opened: that page would otherwise send at once.
  await page.addInitScript(() => localStorage.getItem('tally:croft-ing:sharing') ?? localStorage.setItem('tally:croft-ing:sharing', 'off'));
  await page.goto(`${SITE}/`);
  await page.goto(`${SITE}/plot.html`);
  await page.goto(`${SITE}/usage/`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^Send now/ }).click();
  await expect(page.locator('[data-tally="next-empty"]')).toContainText('nothing will be sent');
  expect(sent).toEqual([]);

  // The same button turns it on, so the silence above was the choice and not a fault.
  await page.getByRole('button', { name: 'Turn sharing on' }).click();
  await page.goto(`${SITE}/wall.html`);
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]?.body.counts['page_wall']).toBe(1);
  expect(sent[0]?.body.counts['page_plot']).toBeUndefined(); // counted while off: never sent
});

test('the Usage data page, opened first, shows its own report as sent', async ({ page }) => {
  await page.goto(`${SITE}/usage/`);
  await expect(page.locator('[data-tally^="count:"][data-tally$=":page_usage"]')).toContainText('sent 1');
  await expect(page.locator('[data-tally="last-attempt"]')).toContainText('sent');
});

test('the button on the page stops what comes after it', async ({ page }) => {
  await page.goto(`${SITE}/usage/`);
  await expect.poll(() => sent.length).toBe(1);
  await page.getByRole('button', { name: 'Turn sharing off' }).click();
  await page.goto(`${SITE}/plot.html`);
  await page.goto(`${SITE}/usage/`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^Send now/ }).click();
  await expect(page.locator('[data-tally="next-empty"]')).toBeVisible();
  expect(sent).toHaveLength(1);
});

test('a preview beside the site sends nothing, and is not taken for part of it', async ({ page }) => {
  await page.goto(`${SITE}${PREVIEW}/`);
  await page.goto(`${SITE}${PREVIEW}/plot.html`, { waitUntil: 'networkidle' });
  expect(sent).toEqual([]);

  await page.goto(`${SITE}/`);
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]?.body.counts['page_home']).toBe(1);
  expect(sent[0]?.body.counts['page_plot']).toBeUndefined();
  const names = await page.evaluate(() => Object.keys(localStorage));
  expect(names).toContain('tally:croft-ing:no-receiver:counts');
  expect(names).toContain('tally:croft-ing:counts');
});

test('going from home to a preview and back into the site is not a move from home', async ({ page }) => {
  await page.goto(`${SITE}/`);
  await page.goto(`${SITE}${PREVIEW}/plot.html`, { referer: `${SITE}/` });
  await page.goto(`${SITE}/library.html`, { referer: `${SITE}${PREVIEW}/plot.html` });
  await page.goto(`${SITE}/usage/`);
  await expect(page.locator('[data-tally^="count:"][data-tally$=":page_library"]')).toBeVisible();
  await expect(page.locator('[data-tally^="count:"][data-tally*=":nav_"]')).toHaveCount(0);
});

test('the page before is remembered for this tab only', async ({ page, context }) => {
  await page.goto(`${SITE}/`);
  const other = await context.newPage();
  await other.goto(`${SITE}/plot.html`, { referer: `${SITE}/` });
  await other.goto(`${SITE}/usage/`);
  await expect(other.locator('[data-tally^="count:"][data-tally$=":page_plot"]')).toBeVisible();
  await expect(other.locator('[data-tally^="count:"][data-tally*=":nav_"]')).toHaveCount(0);
});

test('a page whose script is missing reads as before', async ({ page, context }) => {
  await context.route(/count\.[0-9a-f]+\.js$/, (route) => route.fulfill({ status: 404 }));
  await page.goto(`${SITE}/`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('GROW YOUR OWN.');
  expect(sent).toEqual([]);
});
