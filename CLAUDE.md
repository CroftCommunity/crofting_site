# crofting_site — agent orientation

## Identity (workspace architecture)

**Scope:** the croft.ing landing page — quiet, personal, no profit motive.
**Not this repo:** the product (croft), the standards site (croft-pwa), the directory (connect).
**Before a push:** `npm test`, the one gate command. A new page or file goes in `site.json`.
**A new page also needs a counter**, and the receiver learns its name FIRST (README § Usage counts).
**Do not visit croft.ing to test it** without turning sharing off: visits are counted.
**What is live:** the `gh-pages` branch, which only CI writes, after the checks pass on `main`
(README § Publishing).
Card + altitudes: `CroftC/.claude/ARCHITECTURE.md`. `terms/` holds the static terms
pages served under croft.ing. Concurrent-session norms:
`CroftC/.claude/COORDINATION.md` (multi-turn work in a worktree —
`git -C crofting_site worktree add ../worktrees/<feature>/crofting_site -b claude/<feature>` —
never this checkout).
