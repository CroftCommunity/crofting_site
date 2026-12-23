// Where counts go, and which followed links are counted. The whole journey runs in a browser
// (tests/e2e/counting.spec.mjs, sending.spec.mjs).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { counterForClick, placementFor } from '../../counting/rules.mjs';

const RECEIVER = 'https://tally.croft.ing/v1/report';

describe('where a build keeps and sends its counts', () => {
  it('sends from the published site, when the build was given the address', () => {
    assert.deepEqual(placementFor('https://croft.ing', RECEIVER), { endpoint: RECEIVER });
  });

  it('keeps a build with no address apart, though a preview has the same origin as the site', () => {
    assert.deepEqual(placementFor('https://croft.ing', ''), { endpoint: '', storageName: 'no-receiver' });
  });

  it('never sends from anywhere else, whatever the build was given', () => {
    for (const origin of ['http://localhost:4273', 'http://croft.ing', 'https://croft.ing.example', 'null']) {
      assert.deepEqual(placementFor(origin, RECEIVER), { endpoint: '', storageName: 'no-receiver' }, origin);
    }
  });
});

describe('a followed link', () => {
  /** @param {string | null} href @param {{ type?: string, button?: number }} [how] */
  const click = (href, { type = 'click', button = 0 } = {}) =>
    counterForClick({ type, button, target: { closest: () => (href === null ? null : { hostname: new URL(href).hostname }) } });

  it('to arecipe or Bluebird is counted, wherever in them it leads', () => {
    assert.equal(click('https://arecipe.app'), 'feature_opened_arecipe');
    assert.equal(click('https://arecipe.app/calendar-setup.html'), 'feature_opened_arecipe');
    assert.equal(click('https://bluebird.croft.ing'), 'feature_opened_bluebird');
  });

  it('to anywhere else is not', () => {
    for (const href of ['https://arecipe.croft.ing', 'https://croft.ing/arecipe/', 'https://github.com/CroftCommunity', 'https://notarecipe.app', 'https://croft.ing/constructor']) {
      assert.equal(click(href), null, href);
    }
    assert.equal(counterForClick({ type: 'click', button: 0, target: { closest: () => ({ hostname: 'constructor' }) } }), null);
  });

  it('is counted for a middle click, and not for a right click', () => {
    assert.equal(click('https://arecipe.app', { type: 'auxclick', button: 1 }), 'feature_opened_arecipe');
    assert.equal(click('https://arecipe.app', { type: 'auxclick', button: 2 }), null);
  });

  it('is not a click beside a link, or on something that is not an element', () => {
    assert.equal(click(null), null);
    assert.equal(counterForClick({ type: 'click', button: 0, target: null }), null);
    assert.equal(counterForClick({ type: 'click', button: 0, target: {} }), null);
  });
});
