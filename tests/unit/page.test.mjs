import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderPage } from '../../build/page.mjs';

const added = { policy: "default-src 'none'", stylesheet: 'styles.abc123.css', integrity: 'sha384-xyz', commit: '1a2b3c4',
  counter: 'page_terms', script: { file: 'count.def456.js', integrity: 'sha384-abc' } };
/** @param {string} body @param {string} [head] */
const source = (body, head = '<link rel="stylesheet" href="/styles.css">') =>
  `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <title>T</title>\n  ${head}\n</head>\n<body>${body}</body>\n</html>\n`;
/** @param {string} path @param {string} body */
const body = (path, body) => /<body>(.*)<\/body>/s.exec(renderPage(source(body), { path, ...added }))?.[1];

describe('links', () => {
  it('to the root become relative at every depth, keeping the place on the page', () => {
    const links = '<a href="/">home</a><a href="/index.html#growing">growing</a><a href="/terms/ens/">ENS</a>';
    assert.equal(body('plot.html', links), '<a href="./">home</a><a href="index.html#growing">growing</a><a href="terms/ens/">ENS</a>');
    assert.equal(body('terms/index.html', links), '<a href="../">home</a><a href="../index.html#growing">growing</a><a href="../terms/ens/">ENS</a>');
    assert.equal(body('terms/ens/index.html', links), '<a href="../../">home</a><a href="../../index.html#growing">growing</a><a href="../../terms/ens/">ENS</a>');
  });

  it('that are already relative, on the same page or elsewhere are untouched', () => {
    const links = '<a href="wall.html">w</a><a href="#growing">g</a><a href="https://arecipe.app/">a</a><img src="assets/x.svg">';
    assert.equal(body('terms/index.html', links), links);
  });

  it('in words on the page are not links', () => {
    const words = '<p>Write href="/" to mean home.</p>';
    assert.equal(body('terms/index.html', words), words);
  });
});

describe('the head', () => {
  const html = renderPage(source(''), { path: 'terms/index.html', ...added });

  it('carries the policy before anything the page loads, and after the character set', () => {
    const policy = html.indexOf(`<meta http-equiv="Content-Security-Policy" content="default-src 'none'">`);
    assert.ok(policy > html.indexOf('<meta charset="utf-8">'));
    assert.ok(policy < html.indexOf('<title>'));
    assert.ok(policy < html.indexOf('<link'));
  });

  it('names the page\'s counter, and loads the one script by its fingerprint', () => {
    assert.ok(html.includes('<meta name="counted-as" content="page_terms">'));
    assert.ok(html.includes('<script type="module" src="../count.def456.js" integrity="sha384-abc" crossorigin="anonymous"></script>'));
    assert.equal(html.split('<script').length, 2);
  });

  it('names the commit the page was built from', () => {
    assert.ok(html.includes('<meta name="build" content="1a2b3c4">'));
  });

  it('links the fingerprinted stylesheet from where the page is', () => {
    assert.ok(html.includes('<link rel="stylesheet" href="../styles.abc123.css" integrity="sha384-xyz" crossorigin="anonymous">'));
    assert.equal(html.split('rel="stylesheet"').length, 2);
  });
});

describe('a page the build cannot make safe stops it, and is named', () => {
  /** @type {Array<[string, string, RegExp]>} */
  const refused = [
    ['no stylesheet', source('', ''), /exactly one stylesheet.*found 0/],
    ['two stylesheets', source('', '<link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/more.css">'), /exactly one stylesheet.*found 2/],
    ['another stylesheet', source('', '<link rel="stylesheet" href="/other.css">'), /exactly one stylesheet/],
    ['no character set', source('').replace('<meta charset="utf-8">', ''), /<meta charset="utf-8">/],
    ['its own policy', source('', '<link rel="stylesheet" href="/styles.css"><meta http-equiv="content-security-policy" content="x">'), /own policy/],
    ['its own policy, in the usual capitals', source('', '<link rel="stylesheet" href="/styles.css"><meta http-equiv="Content-Security-Policy" content="x">'), /own policy/],
    ['a style element', source('<style>p{}</style>'), /inline style/],
    ['a style attribute', source('<p class="a" style="color:red">x</p>'), /inline style/],
    ['a script', source('<script src="x.js"></script>'), /script/],
    ['an event handler', source('<p onclick="x()">x</p>'), /event handler/],
    ['a root link in single quotes', source("<a href='/plot.html'>x</a>"), /root link/],
    ['a root link with no quotes', source('<a href=/plot.html>x</a>'), /root link/],
    ['a root image', source('<img srcset="/a.png 2x">'), /root link/],
    ['a link that borrows the page\'s scheme', source('<a href="//elsewhere.example/">x</a>'), /root link/],
  ];
  for (const [name, html, message] of refused) {
    it(name, () => {
      assert.throws(() => renderPage(html, { path: 'wall.html', ...added }), (/** @type {Error} */ e) => {
        assert.match(e.message, message);
        assert.match(e.message, /wall\.html/);
        return true;
      });
    });
  }

  it('a link that borrows the page\'s scheme, on a nested page', () => {
    assert.throws(() => body('terms/index.html', '<a href="//elsewhere.example/">x</a>'), /root link/);
  });

  it('but the same words written as text are fine', () => {
    assert.doesNotThrow(() => body('wall.html', '<p>style="x", onclick="y" and href="/z" are attributes.</p>'));
  });
});
