# Culture facts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The 38 lessons outside history get fact cards and the topic game from short `facts/<id>.json` files.

**Architecture:** A checker `scripts/facts-check.mjs` validates the files; the build lists them in `dist/facts/index.json`; `lesson-formats.js` shows Карточкалар/Ойын when a lesson has a deep file or a facts file and loads the entry from the matching folder. The book stays deep-only.

**Tech Stack:** vanilla JS, node:test, Playwright.

**Spec:** docs/superpowers/specs/2026-12-20-culture-facts-design.md

## Global Constraints

- Files: `facts/<id>.json` = `{id, kk:{terms, traps}, ru:{terms, traps}, timeline, sources, checked}`.
- terms 4–6 pairs, term ≤ 40 chars, meaning ≤ 120 chars; traps 2–3, each ≤ 122 chars.
- timeline 0–5 items `{y, kk, ru}`, every `y` accepted by `SANA_FORMATS_CORE.ruDate`, kk/ru ≤ 122 chars.
- sources ≥ 1, https urls; the first is the lesson's own `source`.
- id must be a lesson outside the `history` category.
- No verbatim copying; no fact without a source; no protected file changes.

## Review Focus

- English: no cards tab (as for history).
- A lesson with both deep and facts would be ambiguous: deep wins (none exist; the checker rejects history ids).
- facts/index.json missing (old deploy): the lesson shows text and book only, no error.
- A guest opening `#lesson/yurt/cards`: register prompt, not the cards.
- A term from a facts lesson in homework after reload: the term cache is filled from the facts entry.

---

### Task 1: Checker, build index, UI

**Files:**
- Create: `scripts/facts-check.mjs`, `tests/facts.test.mjs`, `facts/yurt.json` (first real file)
- Modify: `scripts/build.mjs`, `lesson-formats.js`, `tests/lesson-formats-ui.test.mjs`

**Interfaces:**
- Produces: `checkFacts(entry, ctx) -> string[]` (uses `loadContext` from deep-check.mjs); `dist/facts/index.json` = sorted ids.

- [ ] Step 1: tests in `tests/facts.test.mjs`: 'a valid facts entry passes', 'invalid facts entries are rejected' (no ru, 3 terms, 7 terms, long meaning, 1 trap, bad date `XIV ғ.`, history id, no source, http url), 'every facts file is valid', 'every lesson outside history has a facts file', 'the build lists the lessons that have a facts file'. UI subtest: '#lesson/yurt/cards' shows `.fact-card`, switcher has 4 links, no `.deep-toggle`.
- [ ] Step 2: run, expect FAIL (no checker).
- [ ] Step 3: implement checker, build index (same as deep), `lesson-formats.js`: `hasFacts` from `facts/index.json`; `cardsOk = hasDeep || hasFacts`; `entryOf(id, folder)`; book keeps `rich = hasDeep`.
- [ ] Step 4: run, expect PASS except 'every lesson … has a facts file'.
- [ ] Step 5: commit.

### Task 2: The 38 files

**Files:** Create `facts/<id>.json` for every lesson outside history.

- [ ] Step 1: write the files category by category from the lesson text and its source.
- [ ] Step 2: `node --test tests/facts.test.mjs` → all pass.
- [ ] Step 3: `npm test` → all pass; commit; push.
