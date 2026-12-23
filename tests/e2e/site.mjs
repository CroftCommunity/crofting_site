import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** @type {{ pages: string[] }} */
const site = JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'site.json'), 'utf8'));

/** Every page's address, relative to wherever the site is served: `./`, `plot.html`, `terms/ens/`. */
export const ADDRESSES = site.pages.map((page) => `./${page.replace(/(^|\/)index\.html$/, '$1')}`);
