// What croft.ing counts, in the shape of the tally contract (croft-pwa docs/TALLY-CONTRACT.md).
// This is the one place a counter is declared. A counter is a name and a number: none carries
// content, an address, or anything about who visited.
//
// A NEW NAME goes to the receiver first: croft-stack tally/deploy/registries/croft-ing.json,
// converged before the site that sends it is published. The receiver drops a name it does not know
// and says nothing. tally-registry.json is the list as the receiver was last given it.

const UNTIL = '2027-12-31';
const BUCKETS = 'as one of seven broad ranges';

/** Every published page (site.json) and its counter. */
export const PAGE_NAMES = /** @type {const} */ ({
  'index.html': 'page_home',
  'plot.html': 'page_plot',
  'wall.html': 'page_wall',
  'valley.html': 'page_valley',
  'library.html': 'page_library',
  'arecipe/index.html': 'page_arecipe',
  'skylite/index.html': 'page_bluebird', // Bluebird's guide; the address keeps its old name
  'terms/index.html': 'page_terms',
  'terms/ens/index.html': 'page_ens',
  'usage/index.html': 'page_usage',
});

/** @satisfies {import('croft-pwa/tally').TallyRegistry} */
export const REGISTRY = /** @type {const} */ ({
  v: 1,
  app: 'croft-ing',
  origins: ['https://croft.ing'],
  grain: 'day',
  metrics: {
    page_home: { type: 'page', expires: UNTIL, disclosure: 'That the home page was opened' },
    page_plot: { type: 'page', expires: UNTIL, disclosure: 'That The Plot was opened' },
    page_wall: { type: 'page', expires: UNTIL, disclosure: 'That The Wall was opened' },
    page_valley: { type: 'page', expires: UNTIL, disclosure: 'That The Valley was opened' },
    page_library: { type: 'page', expires: UNTIL, disclosure: 'That The Library was opened' },
    page_arecipe: { type: 'page', expires: UNTIL, disclosure: "That this site's page about arecipe was opened" },
    page_bluebird: { type: 'page', expires: UNTIL, disclosure: "That this site's page about Bluebird was opened" },
    page_terms: { type: 'page', expires: UNTIL, disclosure: 'That the Terms page was opened' },
    page_ens: { type: 'page', expires: UNTIL, disclosure: 'That the ENS page was opened' },
    page_usage: { type: 'page', expires: UNTIL, disclosure: 'That this Usage data page was opened' },
    nav_home__to__plot: { type: 'move', expires: UNTIL, disclosure: 'That the page opened after the home page was The Plot' },
    nav_home__to__wall: { type: 'move', expires: UNTIL, disclosure: 'That the page opened after the home page was The Wall' },
    nav_home__to__valley: { type: 'move', expires: UNTIL, disclosure: 'That the page opened after the home page was The Valley' },
    nav_home__to__library: { type: 'move', expires: UNTIL, disclosure: 'That the page opened after the home page was The Library' },
    nav_home__to__arecipe: { type: 'move', expires: UNTIL, disclosure: 'That the page opened after the home page was the one about arecipe' },
    nav_home__to__bluebird: { type: 'move', expires: UNTIL, disclosure: 'That the page opened after the home page was the one about Bluebird' },
    feature_opened_arecipe: { type: 'feature', expires: UNTIL, disclosure: 'That a link to arecipe.app was followed' },
    feature_opened_bluebird: { type: 'feature', expires: UNTIL, disclosure: 'That a link to bluebird.croft.ing was followed' },
    time_load: { type: 'timing', expires: UNTIL, disclosure: `How long a page took to finish loading, ${BUCKETS}` },
    time_fcp: { type: 'timing', expires: UNTIL, disclosure: `How long until something first appeared on a page, ${BUCKETS}` },
    time_lcp: { type: 'timing', expires: UNTIL, disclosure: `How long until the largest part of a page appeared, ${BUCKETS}` },
    // Once a day each, counted by the library. The words are the owner's, the same on every Croft
    // site. They stay last: the page's note about them sits directly under the list.
    active_place: { type: 'place', expires: UNTIL, disclosure: "That the app was used on a given day, and in which of seventeen parts of the world, taken from this device's time zone setting (never from its address)" },
    active_browser: { type: 'browser', expires: UNTIL, disclosure: 'That the app was used on a given day, and in which kind of browser (Chrome, Safari, Firefox, Edge or another), with no version' },
    active_engine: { type: 'engine', expires: UNTIL, disclosure: 'That the app was used on a given day, and on which browser engine (Chromium, WebKit, Gecko or another), with no version' },
    active_system: { type: 'system', expires: UNTIL, disclosure: 'That the app was used on a given day, and on which kind of system (Android, iOS, Windows, macOS, Linux or another), with no version' },
    active_device: { type: 'device', expires: UNTIL, disclosure: 'That the app was used on a given day, and whether on a phone, a tablet or a desktop' },
  },
});
