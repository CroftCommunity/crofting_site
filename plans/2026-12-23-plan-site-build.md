# croft.ing gets a build, checks that block publishing, and previews

**Status:** Phases 0 to 5 are done (2026-12-23): croft.ing serves the built site. What is left is
phase 6's notes in other repos.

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
drystone divider in the stylesheet. `upgrade-insecure-requests` is left out: every address on
the pages is the site's own or `https://`, so there is nothing to upgrade, and it would break the
local test server's plain HTTP.

**The stylesheet's file name carries its fingerprint** (`styles.<hash>.css`). croft-pwa puts the
version after a question mark (`styles.css?v=…`), and GitHub's cache ignores that part: asked for
a version nobody had requested, it answered with the copy it already held. A new page could then
be handed the old stylesheet, whose fingerprint does not match, and show unstyled. A new file
name cannot be answered with an old file. Plain `styles.css` is published too, so its address
still works.

**Each page names the commit it was built from**, in a `<meta name="build">` tag, so "is my change
live?" has an exact answer. croft-pwa shows a version in the footer; here the footer is prose.
croft-pwa's size limit for the stylesheet is not taken: this one is under 3 KB compressed.

**What is published is a list.** The build copies the nine pages, the stylesheet, the fonts with
their licences, the icon, `LICENSE`, `CNAME` and `.nojekyll` (which tells GitHub to serve files untouched).
The working files named above stop being web pages. This narrows the roadmap's "every address that
works today still works" to the site's own addresses, so the owner is told when asked for the switch.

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
| V12 | GitHub's cache ignores what follows `?` in an address | `/styles.css` and `/styles.css?v=<random>` returned the same request id and age |
| V13 | A third job waiting to publish cancels the second, unless the group says `queue: max` | GitHub's published workflow schema; arecipe has four cancelled preview runs, one of them traced to this |
| V14 | Node's version pin stops `npm ci`, not `npm test` | run on a mismatched version |
| V15 | GitHub lets only `main` deploy to this repo's Pages environment today; croft-pwa and arecipe list `gh-pages` too | GitHub API. Whether the switch adds it by itself is not known |

## Phases

### Phase 0: Before building
- [x] **P1: croft-pwa's package includes `scripts/pages-deploy.sh` and `tools/serve.mjs`.** Its own
  pull request in croft-pwa, with a test that the packed file list is exactly what is meant.
  Consumers that pin older commits are unaffected.
- [x] **P2: croft-pwa's publish jobs wait their turn instead of being cancelled** (`queue: max`, V13).
- [x] **D1: Does the pinned package install in this repo's CI**, and does `security / deps` stay
  green? Probe: phase 1's pull request, which brings the first workflow that runs `npm ci`. If it
  does not: stop, fix it in croft-pwa.

### Phase 1: One command that checks
**Changes:** `.nvmrc`, `.npmrc` (`engine-strict`), `.gitignore`, `package.json` and lockfile, `tsconfig.json`,
`eslint.config.js`, `site.json` (the list of pages and files to publish), `checks/check_site.py`,
`.github/workflows/ci.yml` with the gate job only, and README's "No dependencies, by design"
section, which stops being true here. The lockfile resolves `@playwright/test` to 1.61.1, the
workspace's version.
**Tests:** `check_site.py` reads `site.json`; it fails when a page exists that is not listed, and
when a listed page is missing; it no longer looks inside `node_modules` or `dist`. All 30 existing
checks stay.
**Done when:** `npm test` passes on a fresh clone and in CI, and `npm ci` refuses a wrong Node version.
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
- links and buttons are at least 44 px in both directions. A link is exempt only when its own
  paragraph or list item has words outside links. The wordmark, the menu and the home page's
  main links are named, so no exemption can skip them;
- no policy violation, the stylesheet applied, no font failed, and all four in use on the home page;
- from `/pr-preview/pr-1/`: nothing fails to load, and every internal link stays inside the preview;
- Tab reaches every link in order, with a visible outline.

**Workflows:** croft-pwa's shapes and `docs/CI.md` rules 1 to 9. The gate runs on pull requests and on
`main`; publishing needs the gate and `main`. One difference: the preview job installs packages
before it removes a preview too, because the publish script lives in the package. Previews are
linked as `https://croft.ing/pr-preview/pr-N/`, and the links open only after phase 5.
**Done when:**
- a draft pull request that makes text too faint fails its checks;
- a failing gate stops a publish. A pull request cannot show this, since it never publishes. So on
  that throwaway branch the publish job is also allowed to run for the branch, it is run by hand,
  the publish job is skipped, and `gh-pages` has not moved;
- the first publish fills `gh-pages`, and a manual run publishes once;
- a preview's files appear on `gh-pages` and leave it when the pull request closes.
**Order:** phases 3 and 4 are one branch. The tests come first.

### Phase 5: The switch
1. Compare `gh-pages` with the live site: same visible text on all nine pages.
2. **Owner step.** The request shows the built site (served locally), names the addresses that stop
   working (every tracked file the site does not list, D-5), and says how
   to go back. Then Pages is pointed at `gh-pages`, folder `/`.
3. Before and after, record the domain, the HTTPS setting and the list of branches allowed to
   deploy. If `gh-pages` is refused, that list is the first place to look (V15).
4. Wait for the Pages run to succeed, then ten minutes for old copies to expire. Then check live:
   every address in V3 and every page, stylesheet and font answers as before; each page carries the
   policy and the expected commit; no browser reports a violation; the working files answer 404.
5. Open one small change as a pull request, read its preview at its address, merge it, see the new
   commit live, and see the preview gone.

**If it goes wrong:** point Pages back at `main`. The source pages are still a complete site.

**The HTTPS repair is done** (D-1). The switch must keep the domain and Enforce HTTPS as they are.

### Phase 6: Say so
README's preview, check and publishing instructions, this repo's `CLAUDE.md`, the header comment in `styles.css`. Discovery's visual-identity document gains the
two text colours, since it is the palette's source of record. In CroftC: the `CI-PATTERN.md` table,
`SHARED-CODE.md`, `ARCHITECTURE.md`. The workspace audit runs clean for this repo. The page footers do not
change here: "No cookies, no scripts, no tracking" stays true until counting.

## Edge cases

| Case | What happens |
|---|---|
| A new page is added and not listed | `check_site.py` fails and names it |
| A visitor holds the previous page when the stylesheet changes | the page asks for the previous file name. If no cache still has it, the page shows unstyled but readable until reloaded. Pages caches for ten minutes |
| Built pages opened straight from disk | fingerprints do not work there; open the source pages instead, as today |
| A pull request from a fork | the gate runs; no preview |
| Several publishes at once | they queue and all run (V13) |

## Open Questions

1. **Should croft.ing be installable, with an offline copy?** *Recommended: no.* It is a site to
   read, not an app, and an offline worker needs a script. Not blocking; for the owner after counting.

## Pass Log

- 2026-12-23, draft: audit against croft-pwa's CI, previews, security, accessibility, mobile,
  practices and web-testing documents; live site measured.

## Review Findings

Two independent reviews, 2026-12-23: one against the repos, one for risk to the live site. Both
found the approach sound; twenty findings, several of them the same.

- **Taken:** preview links are dead until the switch; the failing pull request did not prove that
  publishing stops; preview removal needs the package installed; the link-size check would have
  skipped the menu; not every page uses all four fonts; the stylesheet's address (V12); cancelled
  publishes (V13); the Node claim (V14); the deploy branch list (V15); D1 had nothing to run it;
  `.nojekyll`; the Playwright version; the commit tag; README's claim moves to phase 1; the HTTPS
  repair's limits; what the owner is told before the switch; the scripts-off test is cut, since
  nothing here could make it fail, and belongs with counting.
- **Not taken:** dropping lint, type checks, link sizes and the focus outline as beyond S1. The owner
  chose croft-pwa's full set for all three sites (2026-12-22).

## Discoveries

- **2026-12-23, the HTTPS repair ran before the build** (D-1). The stray DNS record was removed, the
  domain removed and re-added, and the certificate issued within a minute. GitHub wrote `Delete CNAME`
  and `Create CNAME` to `main`, as V10 says; removal commits too. The site answered throughout as far
  as it was checked. `http://` addresses now redirect to `https://`.
- **2026-12-23, `node --test` instead of vitest** (D-2). Two small build files do not need another test
  runner. Counting, which brings TypeScript, may.
- **2026-12-23, `check_site.py` crashed on a missing page** instead of naming it (D-3). Fixed in phase 1.
- **2026-12-23, a red gate stops the publish** (D-4). On a throwaway branch with the grey text back at
  its old colour, and the publish job allowed to run there, 9 browser checks failed, the publish job
  was skipped and `gh-pages` stayed at `b900099` (run 51389529503). The same branch as a draft pull
  request (#8, closed) failed its gate; its preview appeared on `gh-pages` and left when it closed.
  The first publish filled `gh-pages`. A manual run with nothing new made no commit ("no changes to
  publish"). All nine published pages, at 390 and 1280 px, are pixel-identical to the live site.
- **2026-12-23, more working files are public than first listed** (D-5). Pages serves every tracked file
  outside dot-folders: also `/build.mjs`, `/build/`, `/tests/`, `/plans/`, `/site.json`, `/package.json`,
  `/package-lock.json` and the config files, 27 addresses in all. No page links to any of them, and all
  stop working at the switch.
- **2026-12-23, the switch** (D-6). Pages went from `main` to `gh-pages`, folder `/`, at 17:10Z with the
  owner's yes. The domain, Enforce HTTPS and the certificate stayed as they were. GitHub added
  `gh-pages` to the branches allowed to deploy by itself, which settles V15. It did not start a Pages
  build by itself within 15 seconds; one was requested through the API (`POST …/pages/builds`) and
  was live about a minute after the switch. Checked live: 14 page addresses with the policy and the
  expected commit, 8 files byte for byte, 4 redirects, 10 internal links, 9 pages in a browser with no
  error and no outside request, and 404 for every retired address.
