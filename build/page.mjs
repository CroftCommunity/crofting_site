// What the build changes in a page. The source pages are complete, plain files that also work
// unbuilt; this adds what a browser needs to hold them to their word, the one script that counts,
// and makes their links work from any address, including a preview's.

/**
 * @typedef {object} Added
 * @property {string} path        the page's path from the site root, e.g. `terms/ens/index.html`
 * @property {string} policy      the content security policy
 * @property {string} stylesheet  the published stylesheet's file name
 * @property {string} integrity   its fingerprint
 * @property {string} commit      the commit this build is made from
 * @property {string} counter     the name this page is counted under
 * @property {{ file: string, integrity: string }} script  the counting script and its fingerprint
 */

const TAG = /<[a-z](?:"[^"]*"|'[^']*'|[^'">])*>/gi;
const CHARSET = '<meta charset="utf-8">';
const SOURCE_STYLESHEET = /^(?:\.\.\/)*styles\.css$/;

/** What no source page may contain: the policy would refuse it, a preview would break on it, or it
 * is a script other than the one the build adds. */
const REFUSED = /** @type {const} */ ([
  [/^<script\b/i, 'a script'],
  [/^<style\b|\sstyle\s*=/i, 'an inline style'],
  [/\son[a-z]+\s*=/i, 'an event handler'],
  [/^<meta\b.*\bcontent-security-policy\b/is, 'its own policy; the build adds one'],
  [/\s(?:href|src|srcset|poster|action)\s*=\s*["']?\//i, 'a root link the build did not rewrite'],
]);

/**
 * One source page as it is published.
 * @param {string} source
 * @param {Added} added
 * @returns {string}
 */
export function renderPage(source, { path, policy, stylesheet, integrity, commit, counter, script }) {
  const toRoot = '../'.repeat(path.split('/').length - 1);

  // `/` alone becomes `./` on a top-level page: an empty link would mean "this page".
  const relative = source.replace(TAG, (tag) =>
    tag.replace(/(\s(?:href|src)=")\/(?!\/)([^"]*)"/g, (_, before, rest) => `${before}${toRoot}${rest}"`.replace('=""', '="./"')),
  );

  const tags = relative.match(TAG) ?? [];
  for (const tag of tags) {
    const found = REFUSED.find(([pattern]) => pattern.test(tag));
    if (found) throw new Error(`build: ${path} has ${found[1]}: ${tag}`);
  }

  const sheets = tags.filter((tag) => /\srel="stylesheet"/.test(tag));
  const [sheet] = sheets;
  const href = /\shref="([^"]*)"/.exec(sheet ?? '')?.[1] ?? '';
  if (sheet === undefined || sheets.length !== 1 || !SOURCE_STYLESHEET.test(href)) {
    throw new Error(`build: ${path} must link exactly one stylesheet, styles.css; found ${sheets.length}`);
  }
  if (!relative.includes(CHARSET)) throw new Error(`build: ${path} has no ${CHARSET}, which the policy follows`);

  return relative
    .replace(
      sheet,
      `<link rel="stylesheet" href="${toRoot}${stylesheet}" integrity="${integrity}" crossorigin="anonymous">\n` +
        // A module waits for the page, so it never holds up what the reader sees.
        `  <script type="module" src="${toRoot}${script.file}" integrity="${script.integrity}" crossorigin="anonymous"></script>`,
    )
    .replace(
      CHARSET,
      `${CHARSET}\n  <meta http-equiv="Content-Security-Policy" content="${policy}">\n  <meta name="build" content="${commit}">\n  <meta name="counted-as" content="${counter}">`,
    );
}
