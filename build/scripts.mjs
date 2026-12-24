// Bundles the two counting scripts, each into one file. The library is several modules, and a page
// should ask for one.
import { join } from 'node:path';
import { build } from 'esbuild';

const from = join(import.meta.dirname, '..', 'counting');

/** @param {string} name @param {string} endpoint */
const bundle = async (name, endpoint) => {
  const { outputFiles } = await build({
    entryPoints: [join(from, `${name}.mjs`)],
    bundle: true,
    minify: true,
    write: false,
    format: 'esm',
    target: 'es2022',
    legalComments: 'none',
    define: { __TALLY_ENDPOINT__: JSON.stringify(endpoint) },
  });
  return outputFiles.map((file) => file.text).join('');
};

/**
 * @param {string} endpoint  the receiver's address, or '' for a build that sends nothing
 * @returns {Promise<{ count: string, usage: string }>}
 */
export const bundleScripts = async (endpoint) => {
  const [count, usage] = await Promise.all([bundle('count', endpoint), bundle('usage', endpoint)]);
  return { count, usage };
};
