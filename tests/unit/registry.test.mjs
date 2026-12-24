// What croft.ing counts, held to the contract (croft-pwa docs/TALLY-CONTRACT.md) and to the owner's
// decision of 2026-12-22 (plans/2026-12-23-plan-usage-counts.md).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { NAME_RE, expandRegistry, registryProblem } from 'croft-pwa/tally';
import { PAGE_NAMES, REGISTRY } from '../../counting/registry.mjs';

const root = join(import.meta.dirname, '..', '..');
/** @param {string} name */
const json = (name) => JSON.parse(readFileSync(join(root, name), 'utf8'));
const entries = Object.entries(REGISTRY.metrics);
/** @param {string} type */
const namesOf = (type) => entries.filter(([, metric]) => metric.type === type).map(([name]) => name);

describe('what croft.ing counts', () => {
  it('counts ten pages, six moves from home and two links out', () => {
    // By name, not worked out: this is the list the receiver has to hold.
    assert.deepEqual(namesOf('page'), [
      'page_home', 'page_plot', 'page_wall', 'page_valley', 'page_library',
      'page_arecipe', 'page_bluebird', 'page_terms', 'page_ens', 'page_usage',
    ]);
    assert.deepEqual(namesOf('move'), [
      'nav_home__to__plot', 'nav_home__to__wall', 'nav_home__to__valley',
      'nav_home__to__library', 'nav_home__to__arecipe', 'nav_home__to__bluebird',
    ]);
    assert.deepEqual(namesOf('feature'), ['feature_opened_arecipe', 'feature_opened_bluebird']);
    assert.deepEqual(namesOf('timing'), ['time_load', 'time_fcp', 'time_lcp']);
  });

  it('has one counter for every published page, and none for a page that is not', () => {
    assert.deepEqual(
      Object.keys(PAGE_NAMES).sort(),
      json('site.json').pages.toSorted(),
      'A page was added or removed. Give it a counter in counting/registry.mjs; the receiver learns the new name FIRST.',
    );
    assert.deepEqual(Object.values(PAGE_NAMES), namesOf('page'));
  });

  it('comes to 74 names on the wire, and a receiver will load it', () => {
    // 10 pages + 6 moves + 2 links + 3 timings x 7 + 17 places + 5 browsers + 4 engines + 6 systems + 3 devices
    const wire = expandRegistry(REGISTRY);
    assert.equal(wire.size, 74);
    assert.equal(registryProblem(REGISTRY), null);
    for (const name of wire.keys()) assert.match(name, NAME_RE);
  });

  it('lists the five once-a-day counters last, for the note that sits under them', () => {
    assert.deepEqual(entries.slice(-5).map(([name, metric]) => `${name} ${metric.type}`), [
      'active_place place', 'active_browser browser', 'active_engine engine', 'active_system system', 'active_device device',
    ]);
  });

  it('says every counter in plain words, without the full stop the page adds', () => {
    for (const [name, { disclosure }] of entries) assert.match(disclosure, /^(That|How long) .*[^.\s]$/, name);
  });

  it('is the list the receiver was given', () => {
    assert.deepEqual(
      json('tally-registry.json'),
      REGISTRY,
      'The counters changed. The receiver must learn the new names FIRST, or it drops them without an error: copy the ' +
        'new list to croft-stack tally/deploy/registries/croft-ing.json and converge it, then run `npm run usage:list` here.',
    );
  });
});
