# crofting_site

The source for **croft.ing** — the landing page for Croft, a quiet, personal
space on the modern web. A plot of your own, built to last. No profit motive.

## Plain pages

The site is plain HTML and one CSS file, readable in full as they are, with scripts on or off.
There is no framework, and nothing is loaded from another site: fonts are self-hosted, and there
are no CDN links and no external images.

A small build (`build.mjs`) copies the pages to `dist/` and adds what a browser needs to hold
them to that: a content security policy, which refuses anything the pages do not use, and a
fingerprint on the stylesheet. It also makes every link work from a preview's address, and adds
the one script there is, which counts how the site is used.

## Usage counts

The published site counts which of its pages are opened, which way people go from the home page,
when someone goes on to arecipe or Bluebird, and roughly how long pages take to appear. Once a day
it also counts a part of the world, and the kind of browser, system and device. A count is a name
and a number. No cookie, no identity, no address and no time of day is in a report.

- **What is counted** is declared in `counting/registry.mjs`, 74 names, and published as
  `tally-registry.json`. The library and the contract are croft-pwa's (`docs/TALLY-CONTRACT.md`).
- **Readers see all of it** on [Usage data](https://croft.ing/usage/), linked from every page:
  each count, exactly what the next report carries, and the button that turns sharing off.
- **Only the published site sends**, to `tally.croft.ing`. Previews and local builds send nothing.
- **A new page needs a counter**, and the receiver has to know its name first, or the count is
  dropped without an error. Order: `counting/registry.mjs`; the receiver's copy in croft-stack
  (`tally/deploy/registries/croft-ing.json`), converged; then `npm run usage:list` and the merge here.

Outbound links are limited to the allowlist in `checks/check_site.py`, and every
one is a link the reader can click: `croft.ing`, `arecipe.app`,
`arecipe.croft.ing`, `bluebird.croft.ing`, `recipe.exchange`, `pluralistic.net`,
and `github.com/CroftCommunity/*`. Nothing is loaded from a third party.

## Preview

```
npm ci
npm run build
npm run serve
```

then open <http://localhost:4273>: the site as it is published. To read a page's source as it
stands, open `index.html` directly in a browser.

Every open pull request also gets a copy of the built site at
`https://croft.ing/pr-preview/pr-<number>/`. It is removed when the pull request closes.

## Publishing

Merging to `main` publishes, if the checks pass. `.github/workflows/ci.yml` runs `npm test`, and
only then builds the site and puts it on the `gh-pages` branch, which GitHub Pages serves. If a
check fails, croft.ing stays as it was. Nobody edits `gh-pages` by hand.

- **Which commit is live:** `curl -s https://croft.ing/ | grep 'name="build"'`. GitHub keeps a copy
  of each page for up to ten minutes.
- **To undo a change:** revert it on `main`; the revert publishes like any other change.
- **If the publishing itself is broken:** in the repository's Pages settings, set the source to
  `main`, folder `/`. The source pages are a complete site.

## The depth-tier convention

Croft's writing is layered into four tiers of increasing depth. The same idea is
told briefly at the top and more fully as you go down:

1. **Signpost** — the one-line version.
2. **Surface** — the two-to-three-sentence elevator pitch.
3. **Soil** — the one-page essay.
4. **Bedrock** — links into the [discovery repo](https://github.com/CroftCommunity/discovery)
   where the full thinking lives.

The pillar pages (`plot.html`, `wall.html`, `valley.html`) show all four tiers
explicitly, with visible tier labels, so the layers sit side by side. The
**Signpost** and **Surface** text on each pillar page is intentionally identical
to the corresponding text on the landing page: they are meant to be kept in sync,
not de-duplicated. If you edit one, edit the other to match.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | The landing page. |
| `plot.html` | Pillar page: The Plot. |
| `wall.html` | Pillar page: The Wall. |
| `valley.html` | Pillar page: The Valley. |
| `library.html` | The Bedrock index — links out to the discovery repo. |
| `arecipe/index.html` | Guide page for arecipe (served at `croft.ing/arecipe`). |
| `skylite/index.html` | Guide page for Bluebird, formerly Skylite (served at `croft.ing/skylite`; the path predates the rename). |
| `terms/index.html` | The terms index (served at `croft.ing/terms`). |
| `terms/ens/index.html` | Terms page: ENS (served at `croft.ing/terms/ens`). |
| `usage/index.html` | Usage data (served at `croft.ing/usage`). |
| `styles.css` | The single stylesheet. |
| `checks/check_site.py` | Standing regression net — see below. |
| `site.json` | What is published: the pages, the stylesheet, the other files. |
| `build.mjs`, `build/` | The build. |
| `counting/` | What is counted, and the script that counts it. |
| `tally-registry.json` | The published list of what is counted. |
| `assets/fonts/` | Self-hosted Lora and Inter (woff2) plus their OFL licenses. |
| `assets/favicon.svg` | The drystone-cairn favicon. |
| `CNAME` | The custom domain (`croft.ing`) for GitHub Pages. |

## Guide pages

Beyond the pillar pages, individual crops get their own depth-tiered guide page
under a directory so they resolve as clean paths (`croft.ing/arecipe`,
`croft.ing/skylite` for Bluebird). These pages reuse the shared header, footer, palette, type,
and tier-label styling; because they live one level deep, they reference shared
assets by absolute root paths (`/styles.css`, `/assets/favicon.svg`).

## Checks

```
npm ci        # Node 22; refuses another version
npm test      # the gate, and what CI runs
```

`npm test` runs, in order: `checks/check_site.py`, lint, type checks, the unit tests, the build,
and a real browser over every built page: accessibility, 320, 360 and 390 px screens, link sizes,
the keyboard, the content policy, the same pages from a preview's address, what is counted, and
the build that sends, read at `https://croft.ing` from disk with a stand-in for the receiver. `python3 checks/check_site.py` also runs on its own (Python 3 standard library only). It
verifies the source pages: no `<script>` in any of them (the build adds the only one), `CNAME` is exactly `croft.ing`, every page
is listed in `site.json`, every internal link and asset leads to something that is published,
external URLs stay on a small allowlist, and the pillar pages' tier labels and
Signpost/Surface text stay in sync with the landing page.

**To add a page or a file,** add it to `site.json` too: only what is listed there is built. A page
also needs a counter (§ Usage counts).

## Palette and type — source of record

The tectonic palette and the Lora / Inter type choices are defined by the
discovery repo's visual-identity document,
`beta/socialization/visual-identity-and-the-progressive-depth-website.md`. The
working token values live in `styles.css` under `:root`. Treat the discovery doc
as the source of record; the CSS mirrors it.

- Headings: **Lora** (500, 600), self-hosted, SIL OFL 1.1.
- Body / UI: **Inter** (400, 600), self-hosted, SIL OFL 1.1.

## License

Site content and code: **AGPL-3.0** (see `LICENSE`). The bundled fonts are under
the SIL Open Font License 1.1 (see `assets/fonts/OFL-Lora.txt` and
`assets/fonts/OFL-Inter.txt`).
