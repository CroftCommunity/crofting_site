import { expect, test } from '@playwright/test';
import { ADDRESSES } from './site.mjs';

// What is counted, in the build that sends nothing. arecipe.app and Bluebird are real sites, and
// arecipe counts its own visitors: no request to another site leaves here. "No content" is the
// answer that leaves the reader on the page they were on.
test.beforeEach(async ({ context }) => {
  await context.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.fulfill({ status: 204 }));
});

/**
 * Everything counted so far, but for the once-a-day kinds and the speeds, which vary by machine.
 * @param {import('@playwright/test').Page} page  on the Usage data page
 */
const counted = async (page) => {
  await page.goto('./usage/');
  const lines = await page.locator('[data-tally^="count:"]').allTextContents();
  return Object.fromEntries(
    lines.map((line) => /^(\S+)\s+(.*)$/.exec(line)).filter((m) => m !== null && !/^(active|time)_/.test(m[1] ?? '')).map((m) => [m?.[1], (m?.[2] ?? '').split(' · ').reduce((sum, part) => sum + Number(/\d+$/.exec(part)?.[0]), 0)]),
  );
};
/** @param {import('@playwright/test').Page} page */
const openArecipe = (page) => page.getByRole('link', { name: 'Open arecipe' });

test('home, the arecipe guide, and on to arecipe: two pages, one move, one link out', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'arecipe', exact: true }).click();
  await expect(page).toHaveURL(/\/arecipe\/$/);
  await openArecipe(page).click();
  expect(await counted(page)).toEqual({ page_home: 1, page_arecipe: 1, page_usage: 1, nav_home__to__arecipe: 1, feature_opened_arecipe: 1 });
});

test('every page counts itself, once', async ({ page }) => {
  for (const address of ADDRESSES.filter((a) => a !== './usage/')) await page.goto(address);
  const counts = await counted(page);
  expect(Object.keys(counts)).toHaveLength(ADDRESSES.length);
  expect(new Set(Object.values(counts))).toEqual(new Set([1]));
});

test("What's growing moves down the home page and does not open it again", async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: "What's growing", exact: true }).click();
  await expect(page).toHaveURL(/#growing$/);
  expect(await counted(page)).toEqual({ page_home: 1, page_usage: 1 });
});

test('Back counts the page again, and no move', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Library', exact: true }).click();
  await expect(page).toHaveURL(/library/);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  expect(await counted(page)).toEqual({ page_home: 2, page_library: 1, page_usage: 1, nav_home__to__library: 1 });
});

test('a middle click and the keyboard follow a link; a right click does not', async ({ page }) => {
  await page.goto('./arecipe/');
  await openArecipe(page).click({ button: 'right' });
  expect((await counted(page))['feature_opened_arecipe']).toBeUndefined();
  await page.goto('./arecipe/');
  await openArecipe(page).click({ button: 'middle' });
  await page.goto('./arecipe/');
  await openArecipe(page).focus();
  await page.keyboard.press('Enter');
  expect((await counted(page))['feature_opened_arecipe']).toBe(2);
});

test('the Usage data page shows it all, and remembers that sharing was turned off', async ({ page }) => {
  await page.goto('./usage/');
  await expect(page.locator('#usage-data')).not.toContainText('did not run');
  await expect(page.locator('[data-tally^="registry:"]')).toHaveCount(26); // 10 pages, 6 moves, 2 links, 3 speeds, 5 kinds
  await expect(page.locator('#usage-data')).toContainText('no receiver is configured');
  await expect(page.locator('#usage-data')).toContainText('The host that serves these pages is separate');
  await expect(page.locator('[data-tally="counters-note"]')).toBeVisible();
  // A build with no receiver has sent nothing, and must not say it has.
  await page.getByRole('button', { name: /^Send now/ }).click();
  await expect(page.locator('[data-tally="last-attempt"]')).toContainText('logged to the console');

  const off = page.getByRole('button', { name: 'Turn sharing off' });
  await expect(off).toHaveCSS('background-color', 'rgb(151, 73, 42)'); // the one that stands out
  await off.click();
  await page.reload();
  await expect(page.locator('[data-tally="sharing-state"]')).toContainText('Sharing is off because you turned it off.');
});

test('how long pages took is counted, in ranges', async ({ page }) => {
  await page.goto('./');
  // The browser reports both a moment after the page has loaded; leaving sooner loses them.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('tally:croft-ing:no-receiver:counts') ?? '')).toMatch(/time_load__.*time_fcp__|time_fcp__.*time_load__/s);
  await page.goto('./usage/');
  for (const name of ['time_load__', 'time_fcp__']) await expect(page.locator(`[data-tally*=":${name}"]`).first()).toBeVisible();
});

test('a page works, and says nothing went wrong, when the browser blocks storage', async ({ page }) => {
  /** @type {string[]} */
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(window, name, { get: () => { throw new Error('blocked'); } });
  });
  await page.goto('./usage/');
  await expect(page.locator('#usage-data')).toContainText('not letting the page store anything');
  expect(errors).toEqual([]);
});

test.describe('with scripts off', () => {
  test.use({ javaScriptEnabled: false });
  test('the Usage data page says what that means', async ({ page }) => {
    await page.goto('./usage/');
    await expect(page.locator('main')).toContainText('with scripts turned off, nothing is counted and nothing is sent');
  });
});
