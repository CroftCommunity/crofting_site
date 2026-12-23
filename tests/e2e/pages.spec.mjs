import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { ADDRESSES } from './site.mjs';

// Every page, as built. Standards: croft-pwa docs/ACCESSIBILITY.md and docs/MOBILE-FIRST.md.

test.beforeEach(async ({ page }) => {
  // This build asks nothing of any other site, so nothing from elsewhere may change what is checked.
  await page.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.abort());
});

/** The links that are always controls, however the page around them is worded. */
const ALWAYS_CHECKED = ['.wordmark', '.site-nav a', '.hero-links a', '.pillar .more a', '.button'];

for (const address of ADDRESSES) {
  test.describe(address, () => {
    test('has no accessibility problem', async ({ page }) => {
      await page.goto(address);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
    });

    test('loads only what its policy allows, and all of it', async ({ page }) => {
      /** @type {string[]} */
      const problems = [];
      page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
      page.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`));
      page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()}: ${r.url()}`));
      await page.goto(address, { waitUntil: 'networkidle' });
      expect(problems).toEqual([]);

      await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(233, 225, 214)');
      const fonts = await page.evaluate(() => [...document.fonts].map((f) => `${f.family} ${f.weight} ${f.status}`.replaceAll('"', '')));
      expect(fonts.filter((f) => f.endsWith('error'))).toEqual([]);
      expect(fonts).toContain('Inter 400 loaded');
      expect(fonts).toContain('Lora 600 loaded');
    });

    for (const width of [320, 360, 390]) {
      test(`fits a ${width} px screen`, async ({ page }) => {
        await page.setViewportSize({ width, height: 780 });
        await page.goto(address);
        const wide = await page.evaluate(() => {
          const edge = document.documentElement.clientWidth + 1;
          return [...document.querySelectorAll('body *')]
            .filter((el) => el.getBoundingClientRect().right > edge)
            .map((el) => `${el.tagName} ${el.className} ${Math.round(el.getBoundingClientRect().right)}`);
        });
        expect(wide).toEqual([]);
      });
    }

    test('has links and buttons big enough to tap', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(address);
      const { checked, small } = await page.evaluate((always) => {
        // A link inside a sentence is exempt (WCAG 2.5.5): its paragraph or list item has words that
        // are not links.
        const inSentence = (/** @type {Element} */ a) => {
          const block = a.closest('p, li')?.cloneNode(true);
          if (!(block instanceof Element)) return false;
          block.querySelectorAll('a').forEach((link) => link.remove());
          return /[\p{L}\p{N}]/u.test(block.textContent ?? '');
        };
        const controls = [...document.querySelectorAll('a, button')].filter((a) => a.matches(always) || !inSentence(a));
        const sized = controls.map((a) => ({ name: a.textContent?.trim(), box: a.getBoundingClientRect() }));
        return {
          checked: sized.length,
          small: sized.filter(({ box }) => box.width < 44 || box.height < 44).map(({ name, box }) => `${name} ${Math.round(box.width)}x${Math.round(box.height)}`),
        };
      }, ALWAYS_CHECKED.join(', '));
      expect(small).toEqual([]);
      expect(checked).toBeGreaterThanOrEqual(3); // the wordmark and the two menu links, at least
    });

    test('has no two tap areas on top of each other', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 780 });
      await page.goto(address);
      const overlaps = await page.evaluate(() => {
        // One box per line: a link that wraps does not cover the words beside it.
        const boxes = [...document.querySelectorAll('a, button')].flatMap((a) => [...a.getClientRects()].map((box) => ({ a, box })));
        return boxes.flatMap((one, i) =>
          boxes.slice(i + 1).filter((two) => two.a !== one.a).flatMap((two) => {
            const x = Math.min(one.box.right, two.box.right) - Math.max(one.box.left, two.box.left);
            const y = Math.min(one.box.bottom, two.box.bottom) - Math.max(one.box.top, two.box.top);
            return x > 1 && y > 1 ? [`${one.a.textContent} / ${two.a.textContent} by ${Math.round(y)} px`] : [];
          }),
        );
      });
      expect(overlaps).toEqual([]);
    });

    test('can be walked with the Tab key, and shows where you are', async ({ page }) => {
      await page.goto(address);
      const links = await page.locator('a, button').evaluateAll((all) => all.map((a) => a.textContent?.trim()));
      const walked = [];
      while (walked.length < links.length) {
        await page.keyboard.press('Tab');
        walked.push(await page.evaluate(() => {
          const at = document.activeElement;
          const style = at && getComputedStyle(at);
          return { name: at?.textContent?.trim(), ring: style ? `${style.outlineStyle} ${style.outlineWidth}` : 'none' };
        }));
      }
      expect(walked).toEqual(links.map((name) => ({ name, ring: 'solid 3px' })));
    });
  });
}

test('the home page uses all four fonts', async ({ page }) => {
  await page.goto('./', { waitUntil: 'networkidle' });
  const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight}`.replaceAll('"', '')));
  expect(loaded.sort()).toEqual(['Inter 400', 'Inter 600', 'Lora 500', 'Lora 600']);
});
