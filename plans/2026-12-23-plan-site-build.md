# croft.ing gets a build, checks that block publishing, and previews

**Status:** DRAFT 2026-12-23. Nothing is built.

Parent: discovery `alpha/plans/2026-12-22-plan-croft-pwa-standards-three-sites.md`, milestone S1.
Next after it: usage counts for this site (M10 of the usage roadmap; R25 to R27).

## Problem Statement

Today a merge to `main` is live at croft.ing within minutes, whatever it contains. GitHub Pages
serves the repo's files as they are. The one check script, `checks/check_site.py`, runs only
when someone remembers to run it.

What that has already let through:

- Some text is too faint to read comfortably. The menu links and the small section labels
  have a contrast of 1.84 to 1; the accessibility floor is 4.5. All nine pages fail.
- Most standalone links are 19 to 38 pixels tall on a phone. Our floor is 44.
- The repo's working files are public web pages: `croft.ing/CLAUDE.html`,
  `croft.ing/RUN-01-SUMMARY.html`, `croft.ing/checks/check_site.py`.

The site is also about to run its first script, for usage counts. Before it does, a browser
should be told exactly what the pages may load. Nothing does that now.

## Approach

Alice changes a sentence on the arecipe guide and opens a pull request. The checks run, and a
copy of the whole site with her change appears at its own preview address. If she has broken a
link or made text too faint, the checks fail. When she merges, the checks run again, and only
if they pass does a build publish the site.

1. **The pages stay plain files.** `index.html` and the rest keep working when opened directly.
   A small build copies them to `dist/` and adds what a browser needs.
2. **The build adds** the content security policy (a list of what a page may load), a
   fingerprint on the stylesheet, and links that also work from a preview address.
3. **One command, `npm test`, is the gate.** It runs the existing script, lint, type checks,
   unit tests, the build, and a real browser over every page.
4. **The built site goes to a `gh-pages` branch**, by croft-pwa's own publish script.
5. **GitHub Pages is switched to that branch**, as the last step and only with the owner's yes.

```
 pull request ──► npm test ──► pass / fail
      └─────────► build ──► gh-pages:/pr-preview/pr-N/   (removed when the PR closes)

 merge to main ─► npm test ──✗──► nothing is published
                     └──✓──► build ──► gh-pages:/  ──► croft.ing
```

## Reasoning

**Plain pages, changed by the build, not templates.** croft-pwa's pages carry placeholders such
as `%CSP%` that only its build fills in. Here Pages keeps serving `main` until the switch, so
pages with placeholders would go live broken. Plain pages also keep the way back simple: if the
switch goes wrong, Pages is pointed at `main` again and the old site is there, complete.

**Root links are rewritten in the build.** The nested pages link to `/styles.css` and every
wordmark to `/`. From a preview at `/pr-preview/pr-7/` those would load the live site's
stylesheet and leave the preview. The build turns each into a relative link and fails if one is
left. The source keeps its links, which `check_site.py` asserts.

**croft-pwa's publish script and test server are used from the package, not copied.** arecipe
has a byte-identical copy of `pages-deploy.sh`; `SHARED-CODE.md` rule 4 calls a copy a debt.
The package publishes only `lib/` today, so croft-pwa first adds those two files to its package
list. This also gives the pinned dependency a use now, before counting needs it.

**No bundler yet.** This plan ships no script, so esbuild would have nothing to do. It arrives
with counting. The build here uses Node's standard library only.

**No offline worker and no install prompt.** The roadmap's S1 does not list them. Both need a
script or a manifest on a site whose pages are meant to be read in full without one. See Open
Questions.

**The policy.** Everything is refused except what the pages use:

```
default-src 'none'; base-uri 'none'; form-action 'none';
img-src 'self' data:; font-src 'self'; style-src 'self'
```

Scripts are refused outright; counting will open exactly what it needs. `data:` is for the
drystone divider in the stylesheet. `upgrade-insecure-requests` is left out on purpose: croft.ing
has no working HTTPS yet, and that line would break every page.

**The stylesheet's address changes only when its contents do** (`styles.css?v=<hash>`).
croft-pwa uses the build version, which makes every visitor download it again after a change of
words.

**What is published is a list.** The build copies the nine pages, the stylesheet, the fonts with
their licences, the icon, `LICENSE` and `CNAME`. The working files named above stop being web
pages. This narrows the roadmap's "every address that works today still works" to the site's own
addresses.

**The look changes as little as the standard allows.** Two darker colours, for text only: grey
`#5B6163` (4.86 to 1) and ruddy `#97492A` (4.91 to 1; 6.05 when pressed, `#833E22`). The palette's own
grey and ruddy stay for lines, the divider and the headline's full stop. Links gain height by
padding, taken back from the space around them, so pages barely move. The owner sees current
beside proposed before it merges.

## Verified Assumptions

Read or measured at `b4db332`, 2026-12-23.

| # | Claim | How |
|---|---|---|
| V1 | Nine pages, one stylesheet, no scripts, no inline styles, no images in pages | tracked files; search |
| V2 | The live home page is byte-identical to `main` | `curl` and `cmp` |
| V3 | Addresses without `.html` work (`/plot`); `/arecipe` redirects to `/arecipe/` | `curl`: 200; 301 |
| V4 | Contrast failures on all nine pages: menu links and section labels 1.84; the wordmark's `.ing` and the button 3.52; the line at the foot of the arecipe guide 1.84. Nothing else serious | axe 4 in Chromium, 390 px |
| V5 | No page is wider than the screen at 320, 360, 390 or 1280 px, and `html`/`body` do not hide overflow | measured per element; stylesheet |
| V6 | With the proposed styles, all nine pages have no accessibility findings | same scan, styles injected into the current pages |
| V7 | `check_site.py` searches every folder for `.html`, so it would fail on files inside `node_modules` and `dist` | read `html_files()` |
| V8 | croft-pwa's and arecipe's `pages-deploy.sh` are identical, and it keeps `pr-preview/` when it publishes the root | hash; read |
| V9 | Adding both files to croft-pwa's `files` puts them in the package | `npm pack` in a scratch copy: both files present, the script still executable |
| V10 | While Pages publishes from a branch, setting the custom domain makes GitHub commit `CNAME` to that branch | GitHub's documentation |
| V11 | `main` has no branch protection, so GitHub itself will not stop a red merge. The publish job's `needs` is what stops it reaching the site | GitHub API |

## Phases

### Phase 0: Before building
- [ ] **P1: croft-pwa's package includes `scripts/pages-deploy.sh` and `tools/serve.mjs`.** Its own
  pull request in croft-pwa, with a test that the packed file list is exactly what is meant.
  Consumers that pin older commits are unaffected.
- [ ] **D1: Does the pinned package install in this repo's CI**, and does `security / deps` stay
  green? Probe: phase 1's draft pull request. If it does not: stop, fix it in croft-pwa.

### Phase 1: One command that checks
**Changes:** `.nvmrc`, `.npmrc` (`engine-strict`), `.gitignore`, `package.json` and lockfile, `tsconfig.json`,
`eslint.config.js`, `site.json` (the list of pages and files to publish), `checks/check_site.py`.
**Tests:** `check_site.py` reads `site.json`; it fails when a page exists that is not listed, and
when a listed page is missing; it no longer looks inside `node_modules` or `dist`. All 30 existing
checks stay.
**Done when:** `npm test` passes on a fresh clone, and fails on a wrong Node version.
**Depends on:** P1.

### Phase 2: The build
**Changes:** `build.mjs`, `build/page.mjs` (pure functions: page text in, page text out).
**Tests (unit):** a root link becomes relative at each depth, keeping `#growing`; external links are
untouched; the policy comes before anything the page loads; the fingerprint matches the published
bytes; the build stops if a page has no stylesheet link, has two, already carries a policy, contains
an inline style or script, or has a root link left. `dist/` holds exactly the listed files.
**Done when:** the built pages' visible text equals the source's, for all nine.
Mutation testing on `build/page.mjs`; survivors triaged in the pull request.

### Phase 3: The look
**Changes:** `styles.css`: the two text colours with their measured ratios in comments, 44 px link
heights, a visible 3 px keyboard focus outline.
**Tests:** written first, in phase 4's browser suite, and seen to fail on today's stylesheet.
**Owner step:** current beside proposed, phone and desktop, all page types. **This phase is live on
merge**, because Pages still serves `main`.
**Done when:** approved, and no page has a serious finding.

### Phase 4: The browser checks and the workflows
**Changes:** `playwright.config.ts`, `tests/e2e/*.spec.ts`, `.github/workflows/ci.yml`, `preview.yml`.
**Tests, on the built site, every page:**
- accessibility: no serious or critical finding, with outside requests blocked;
- fits at 320, 360 and 390 px;
- standalone links and buttons are at least 44 px in both directions; links inside a sentence are exempt;
- no policy violation, the stylesheet applied and all four fonts loaded;
- from `/pr-preview/pr-1/`: nothing fails to load, and every internal link stays inside the preview;
- with scripts off, the same text;
- Tab reaches every link in order, with a visible outline.

**Workflows:** croft-pwa's shapes and `docs/CI.md` rules 1 to 9. The gate runs on pull requests and on
`main`; publishing needs the gate and `main`. Previews are linked as
`http://croft.ing/pr-preview/pr-N/` until HTTPS works.
**Done when:** a draft pull request that makes text too faint fails its checks; the first publish
fills `gh-pages`; a preview appears and is removed when its pull request closes; the manual run
publishes once.
**Order:** phases 3 and 4 are one branch. The tests come first.

### Phase 5: The switch
1. Compare `gh-pages` with the live site: same visible text on all nine pages.
2. **Owner step:** ask, then point Pages at `gh-pages`, folder `/`. Domain and HTTPS settings are
   recorded before and compared after.
3. Check live: every address in V3 and every page, stylesheet and font answers as before; each page
   carries the policy; no browser reports a violation; the working files answer 404.
4. Merge one small change and see it live, to prove the whole path.

**If it goes wrong:** point Pages back at `main`. The source pages are still a complete site.
**The HTTPS repair is separate** and can happen before or after. It removes and re-adds the domain,
which GitHub does by committing to whichever branch Pages serves (V10). Afterwards, `CNAME` on that
branch and on `main` must both still say `croft.ing`.

### Phase 6: Say so
README (the "No dependencies, by design" section and the preview and check instructions), this
repo's `CLAUDE.md`, the header comment in `styles.css`. Discovery's visual-identity document gains the
two text colours, since it is the palette's source of record. In CroftC: the `CI-PATTERN.md` table,
`SHARED-CODE.md`, `ARCHITECTURE.md`. The workspace audit runs clean for this repo. The page footers do not
change here: "No cookies, no scripts, no tracking" stays true until counting.

## Edge cases

| Case | What happens |
|---|---|
| A new page is added and not listed | `check_site.py` fails and names it |
| A visitor holds yesterday's page and today's stylesheet | the page asks for the old address, gets new contents, and its fingerprint refuses them: an unstyled but readable page until reload. Pages caches for ten minutes. croft-pwa accepts the same |
| Built pages opened straight from disk | fingerprints do not work there; open the source pages instead, as today |
| A pull request from a fork | the gate runs; no preview |
| Two publishes at once | they queue; neither is cancelled |

## Open Questions

1. **Should croft.ing be installable, with an offline copy?** *Recommended: no.* It is a site to
   read, not an app, and an offline worker needs a script. Not blocking; for the owner after counting.

## Pass Log

- 2026-12-23, draft: audit against croft-pwa's CI, previews, security, accessibility, mobile,
  practices and web-testing documents; live site measured.

## Review Findings

_None yet._

## Discoveries

_None yet._
