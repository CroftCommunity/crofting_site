// GitHub may hand out an old page for ten minutes after a publish, and that page asks for its
// stylesheet and script by their fingerprinted names. So a publish keeps those, and no older ones.

const FINGERPRINTED = /\b[a-z]+\.[0-9a-f]{12}\.(?:css|js)\b/g;

/**
 * @param {string[]} publishedPages  the pages being replaced
 * @param {string[]} built           the files of the new build
 * @returns {string[]}
 */
export const filesToKeep = (publishedPages, built) =>
  [...new Set(publishedPages.flatMap((html) => html.match(FINGERPRINTED) ?? []))].filter((file) => !built.includes(file));
