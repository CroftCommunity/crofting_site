# croft.ing counts how it is used

**Status:** DONE 2026-12-23. Live since #10 (`f0dab0b`); the receiver was converged first. One supervised
visit: two reports, both 200, 15 names, none dropped. Visits with sharing off: no request. The owner
approved the words, and both corrections to them, the same day.

Parent: discovery `alpha/plans/2026-11-29-plan-usage-measurement-roadmap.md` (M10; R23 to R27).
Contract: croft-pwa `docs/TALLY-CONTRACT.md`, version 3. Worked example: fun
`plans/2026-12-22-plan-usage-counts.md`. The build this stands on: `2026-12-23-plan-site-build.md`.

## Problem Statement

The owner cannot tell whether anybody reads croft.ing, which of its pages they reach from the
home page, or whether it sends anyone on to arecipe or Bluebird. His limit: "counters and
telemetry only, no personal information sent or logged", and "we show them exactly what that
telemtry entails and offer an opt-out" (2026-12-22).

Every page promises "No cookies, no scripts, no tracking". Counting needs a script, so the
promise has to change in the same moment the script arrives.

## Approach

Alice opens croft.ing. Her browser adds one to "the home page was opened". She follows the link
to the arecipe guide: one to that page, and one to "went from home to the arecipe guide". She
presses Open arecipe: one more. The first count goes to the receiver at once, the rest the next
time she opens a page here, at most every five minutes. The receiver adds them to the day's totals and keeps nothing about her. The footer links to a
page that shows her all of it, with a button that turns it off.

1. The receiver learns croft.ing's list of names first.
2. Then one merge brings the script, the Usage data page, the new words and sending, together.

## Reasoning

**One merge, not five.** fun counted for a while before it sent. Here a merge publishes, and the
day any script ships, "no scripts" is false on nine pages. So the words, the script, the page and
sending land together (R23, R25). The work is still built and committed in steps.

**The source pages stay free of scripts.** The build adds the one script tag, as it already adds
the policy and the stylesheet's fingerprint. `check_site.py` keeps refusing a script in a source
page, and the build refuses any but its own. Someone reading the source reads plain pages. R25 said
the check would change with the words; the build's check changes instead, and the source's stays.
*Rejected:* a script tag in every source page: ten copies of a line that needs a fingerprint.

**With scripts off, every page still shows all its text**, and nothing is counted or sent. The
Usage data page says so in plain HTML, which the script replaces with the panel.

**Previews live at croft.ing's own address**, so the browser gives them the same storage as the
real site. A build is told at build time whether it may send. Only the publish job on `main` is
given the receiver's address; every other build keeps its counts under the storage name `no-receiver`
and says "logged", never "sent". The published site also ignores arrivals from `/pr-preview/`. This is
croft-pwa's arrangement with one difference: croft-pwa's pages share one directory and these do
not, so a move is judged from the site's root, or none to `/arecipe/` would ever count.

**The policy opens by exactly two entries:** `script-src 'self'`, and `connect-src` for the receiver's
address, in the published build only. Everywhere else `connect-src` stays refused, so a preview
could not send even if its code tried.

**esbuild is added, as a build tool.** The library is several modules, and the pages should load
one file. croft-pwa, arecipe and fun all bundle with it. The library alone measures 26.4 KB for a
page (10.6 KB as sent), 32.7 KB for the Usage data page (13.2 KB). It loads after the page and
never blocks it.

**A publish keeps the last one's fingerprinted files.** GitHub may hand out an old page for ten
minutes, and that page asks for the old stylesheet and script by name. Today the publish deletes
them, so such a page would show unstyled. The publish step now keeps whatever the pages it replaces
still ask for. Found by review; the stylesheet half has been live since the switch.

**Counting never breaks a page.** Every call is wrapped: a failure is one console warning.

**Known undercount, accepted at launch (R27).** A report goes when a page opens or is returned to,
at most every five minutes. Someone who reads three pages once and never returns may deliver
only the first. Moves and clicks out are the most affected.

### The counters: 74 names of 512

App name `croft-ing`, origin `https://croft.ing`.

| Kind | Names | On the wire |
|---|---|---|
| Pages | `page_` home, plot, wall, valley, library, arecipe, bluebird, terms, ens, usage | 10 |
| Moves from home | `nav_home__to__` plot, wall, valley, library, arecipe, bluebird | 6 |
| Clicks out | `feature_opened_arecipe`, `feature_opened_bluebird` | 2 |
| Speed | `time_load`, `time_fcp`, `time_lcp`, seven ranges each | 21 |
| Once a day | place 17, browser 5, engine 4, system 6, device 3 | 35 |

A click out is a followed link whose host is `arecipe.app` or `bluebird.croft.ing`, on any page, by a
normal or a middle click, or the keyboard; a right click is not. `arecipe.croft.ing`, the essay, is not the app and is not counted. The two
guides are croft.ing pages, not the apps.

### Words, approved by the owner 2026-12-23

They go live with counting, not before. The line under every page, before and after:

> AGPL-3.0. No cookies, no scripts, no tracking.

> AGPL-3.0. No cookies. This site counts how its pages are used, never who used them. Usage data

"Usage data" links to `/usage/`. "No cookies" stays true: the counts are in the browser's own storage,
and the page says so. The Usage data page opens with:

> This site counts how it is used: which pages are opened, which way people go from the home
> page, when someone goes on to arecipe or Bluebird, roughly how long pages take to appear, and,
> once a day, roughly where in the world and on what kind of browser and device. A count is a name
> and a number. It never says who visited. Everything counted is on this page, along with exactly
> what the next report carries. Sharing is on unless your browser asks sites not to share your
> data, or you turn it off here.

The once-a-day words and the words about the browser are corrections the reviews asked for; the
owner approved them on 2026-12-23, for fun and forage as well.

The two approved sentences about the receiver and the once-a-day counts come from the package.

## Verified Assumptions

Read or measured at `f701afb`, 2026-12-23.

| # | Claim | How |
|---|---|---|
| V1 | The promise is on all nine pages, once each, in the same words; the README has its own | search |
| V2 | The names come to 74 | 10 + 6 + 2 + 21 + 35, from the contract's lists |
| V3 | Home links to all six counted destinations | read `index.html`; the library link is in the menu |
| V4 | The library draws with neither inline styles nor `innerHTML`, so the policy allows it | search of the installed package |
| V5 | `panel.css` uses two variables croft.ing lacks (`--border`, `--font-mono`) and has fallbacks | read |
| V6 | The bundle sizes above | esbuild 0.24.2 on the pinned package |
| V7 | Previews are served from croft.ing's own origin | pull request #9's preview, live |
| V8 | A move is not counted on a reload, a Back, or an arrival from another site | croft-pwa `src/tally/kinds.ts` `moveFor` |

## Phases

### Phase 1: The receiver learns first
**Changes (croft-stack):** `tally/deploy/registries/croft-ing.json`; the tests that pin the set of files;
`croft-ing` in the overview's `SITE_NAMES` capture list; a test of its own; `CHANGELOG.md`; a `TODO.md` line.
**Owner step:** converge, with a claim, only after the dry run is shown and approved. Read back the
hash; a second dry run shows nothing left; a `sessions/` record.
**Depends on:** the list, which is written in phase 2's first commit and copied from there.

### Phase 2: The list
**Changes:** `counting/registry.mjs`; `tally-registry.json`, published; the plain part of `usage/index.html`;
croft-pwa moves to `dependencies` (its code now reaches a reader); esbuild `^0.28.1`; `counting` and `tools`
join the type check.
**Tests:** exactly 74 names; every page in `site.json` has exactly one page counter and the reverse;
`registryProblem` finds nothing; the published file equals the module.
**Done when:** adding a page without a counter fails, and the message says the receiver learns first.

### Phase 3: Counting
**Changes:** `counting/app.mjs`, `counting/count.mjs`; `build/` bundles them, names the file by its hash, adds the
script tag with its fingerprint and the page's name, and opens the policy. The home page's "What's
growing" becomes `#growing`: as `index.html#growing` it loaded the page again and counted it twice.
`tools/keep-previous.mjs` and its step in `ci.yml`.
**Tests (unit):** the published origin with an address sends; without one, or anywhere else, it logs
under its own storage name; blocked storage breaks nothing; the build still refuses any other script.
**Tests (browser):** M10's journey: home, the arecipe guide, the link out; both pages, the move and the
click at 1. A middle click counts. A right click and the essay link do not. A Back counts the page,
not a move. With scripts off, every page's text is unchanged. Every browser test refuses requests to
other sites: arecipe.app counts its visitors too.
**Tests (the build that sends):** the gate also makes the build with the address, and a browser reads it
at `https://croft.ing`, answered from disk, with a stand-in for the receiver: one report with sharing on,
none with it off, no policy violation, and a preview beside it keeps its own counts.
**Mutation testing** on the placement and link rules; survivors triaged in the pull request.

### Phase 4: The Usage data page, the words, sending
**Changes:** `counting/usage-page.mjs`; the package's `panel.css` ahead of `styles.css` in the published stylesheet;
the footers; README (the "no JavaScript", "no analytics … no tracking" and "none of them reaches a
reader" lines, the page table, the checks); the header of `styles.css`; `CLAUDE.md`; a `CHANGELOG.md`, owed since
this repo began to publish; the receiver's address in `ci.yml`, on the publish job's build step only.
**Tests:** the page joins every existing check (accessibility, 320 to 390 px, 44 px, keyboard, policy);
the keyboard and overlap checks cover buttons as well as links; turning sharing off survives a
reload; a preview build logs and its policy names no other host; the address appears once in the
workflows; no page, nor README, nor stylesheet keeps the old promise.
**Done when:** the gate is green and one merge ships phases 2 to 4.
**Depends on:** 1 converged.

### Phase 5: Prove it
One supervised visit with sharing on, with arecipe.app and Bluebird blocked: the first report, then
"Send now" on the Usage data page for the move and the click; 200, nothing dropped. One visit with
sharing off: no request. The owner looks for croft.ing on `tally.croft.ing/overview/` (it needs a
sign-in). Then CroftC: `SHARED-CODE.md` (consumer, copy, and the publish-script row), the
`ARCHITECTURE.md` card, `CHANGELOGS.md`'s list of repos that ship nothing, the focus line; and the
roadmap's M10 and R25.
**Rollback, in order:** (1) take the address out of `ci.yml` and publish: newly opened pages stop sending,
the Usage data page stays, and counts already on devices wait unsent; (2) set the app's `accept` to
off on the receiver, a converge, for pages already open; (3) revert the merge only if the script
itself does harm, because that also takes away the page with the off switch.

## Edge cases

| Case | What happens |
|---|---|
| Storage blocked | counted in memory for that page; nothing breaks |
| The browser sends the Global Privacy Control signal | sharing starts off, as on every other site |
| `/plot` and `/plot.html` | one page, one counter: the name is in the page, not read from the address |
| Someone opens a saved copy of the page | not `https://croft.ing`, so nothing is sent |
| The script is blocked or fails to load | the page reads as before; nothing is counted |
| The wordmark on the home page, or Library on the Library page | the page loads again, so it counts again; accepted |

## Open Questions

None. Both are answered (owner, 2026-12-23): the two corrections to the introduction are made, on fun
and forage as well, and the converge is done (croft-stack
`sessions/2026-12-23-tally-croft-ing-registry.md`).

## Review Log

Two independent read-only reviews, 2026-12-23, one on outcomes (with a prototype run in three browser
engines), one on facts. 25 findings; all taken but these:
- *Bluebird's guide says "in its default mode nothing about the explorer leaves the device".* Kept. It
  is about Bluebird, the app, which does not count; the footer below it speaks for this page.
- *Require the previous address to be the home page before counting a move.* Not needed once a
  publish keeps the last one's files: the page in between then still counts itself.
