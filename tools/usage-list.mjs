// npm run usage:list: writes tally-registry.json, the published list of what the site counts.
// Run it only after the receiver has the new list (counting/registry.mjs says why).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { REGISTRY } from '../counting/registry.mjs';

writeFileSync(join(import.meta.dirname, '..', 'tally-registry.json'), `${JSON.stringify(REGISTRY, null, 2)}\n`);
