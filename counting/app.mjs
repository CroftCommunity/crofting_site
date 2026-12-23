// Usage counting on croft.ing: one page view, a followed link, and how long the page took. The
// library is croft-pwa/tally; what is counted is registry.mjs; the reasons are in
// plans/2026-12-23-plan-usage-counts.md.
//
// Nothing here may put content into a counter. The build names each page's counter in the page
// itself, so no address is read to work it out.
import { commonTimings, createSharing, createTally, destinationFor, watchPage } from 'croft-pwa/tally';
import { REGISTRY } from './registry.mjs';
import { counterForClick, placementFor } from './rules.mjs';

/** Put in by the build (build/scripts.mjs): the receiver's address, or ''. */
/* global __TALLY_ENDPOINT__ */

/**
 * Reaching for storage can throw when it is blocked. Here the library sees the throw, and counts
 * in memory for the page instead.
 * @param {() => Storage} reach
 * @returns {import('croft-pwa/tally').StoragePort}
 */
const port = (reach) => ({
  getItem: (key) => reach().getItem(key),
  setItem: (key, value) => reach().setItem(key, value),
  removeItem: (key) => reach().removeItem(key),
});

/** Count this page, and what happens on it from here on. */
const start = () => {
  const { endpoint, ...named } = placementFor(location.origin, __TALLY_ENDPOINT__);
  const storage = port(() => localStorage);
  const sharing = createSharing({ app: REGISTRY.app, storage, ...named });
  const destination = destinationFor(endpoint, (line, report) => console.debug(`[usage] ${line}`, report));
  const tally = createTally({
    registry: REGISTRY,
    storage,
    session: port(() => sessionStorage),
    transport: destination.transport,
    sharing: sharing.on,
    page: () => location.pathname,
    ...named,
  });

  const counter = document.querySelector('meta[name="counted-as"]')?.getAttribute('content') ?? '';
  // Moves are judged from the site's root, the library's default. A preview is another build.
  watchPage(tally, /** @type {import('croft-pwa/tally').PageName<typeof REGISTRY>} */ (counter), window, { except: [`${location.origin}/pr-preview/`] });
  for (const type of /** @type {const} */ (['click', 'auxclick'])) {
    // Capturing, so that it is stored before the page is left.
    document.addEventListener(type, (event) => {
      const followed = counterForClick(event);
      if (followed !== null) tally.record(followed);
    }, { capture: true });
  }
  commonTimings(tally, window);
  return { tally, sharing, destination, firstReport: tally.start(document) };
};

/**
 * Counting must never break the page it counts: a failure is one warning.
 * @param {(counting: ReturnType<typeof start>) => void} [then]
 */
export const count = (then) => {
  try {
    const counting = start();
    then?.(counting);
  } catch (err) {
    console.warn(`[usage] counting is unavailable on this page: ${String(err)}`);
  }
};
