// The two decisions counting makes for itself. Everything else is the shared library's.
import { REGISTRY } from './registry.mjs';

const [PUBLISHED] = REGISTRY.origins;

/**
 * Where a build sends its reports, and the name it keeps its counts under. Only the published
 * site, built with the receiver's address, sends. A preview is served from croft.ing too, so it
 * shares the browser's storage with the real site: its counts go under a name of their own.
 * @param {string} origin
 * @param {string} endpoint  the receiver's address the build was given, or ''
 * @returns {{ endpoint: string, storageName?: string }}
 */
export const placementFor = (origin, endpoint) =>
  origin === PUBLISHED && endpoint !== '' ? { endpoint } : { endpoint: '', storageName: 'no-receiver' };

/** @type {ReadonlyMap<string, 'feature_opened_arecipe' | 'feature_opened_bluebird'>} */
const COUNTED_SITES = new Map([
  ['arecipe.app', 'feature_opened_arecipe'],
  ['bluebird.croft.ing', 'feature_opened_bluebird'],
]);
const MIDDLE = 1;

/**
 * The counter for a followed link, or null. A browser reports a middle click and a right click as
 * the same kind of event (`auxclick`), and only the first follows the link.
 * @param {{ type: string, button: number, target: unknown }} event
 */
export const counterForClick = ({ type, button, target }) => {
  if (type === 'auxclick' && button !== MIDDLE) return null;
  const from = /** @type {{ closest?: (selector: string) => { hostname: string } | null } | null} */ (target);
  const link = from?.closest?.('a[href]');
  return COUNTED_SITES.get(link?.hostname ?? '') ?? null;
};
