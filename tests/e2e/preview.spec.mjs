import { expect, test } from '@playwright/test';
import { ADDRESSES } from './site.mjs';

// A pull request preview is the same build under /pr-preview/pr-N/. Everything it loads and every
// link between pages must stay there, or a reviewer is looking at the live site without knowing.
for (const address of ADDRESSES) {
  test(`${address} works from a preview's address and stays there`, async ({ page, request, baseURL }) => {
    const here = baseURL ?? '';
    /** @type {string[]} */
    const outside = [];
    page.on('request', (r) => !r.url().startsWith(here) && outside.push(r.url()));
    page.on('response', (r) => r.status() >= 400 && outside.push(`${r.status()}: ${r.url()}`));
    await page.goto(address, { waitUntil: 'networkidle' });
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(233, 225, 214)');
    expect(outside).toEqual([]);

    const own = await page.locator('a').evaluateAll((all) =>
      all.map((a) => /** @type {HTMLAnchorElement} */ (a).href).filter((href) => new URL(href).origin === location.origin),
    );
    expect(own.length).toBeGreaterThanOrEqual(3);
    for (const link of new Set(own)) {
      expect(link.startsWith(here), link).toBe(true);
      expect((await request.get(link)).status(), link).toBe(200);
    }
  });
}
