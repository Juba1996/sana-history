# Certificates Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Plus students get a numbered certificate per passed level and per track; anyone can check a number.
**Spec:** docs/superpowers/specs/2026-12-20-certificates-design.md

## Review Focus
- Progress JSON missing, broken or with units out of order → only the in-order prefix counts.
- A second «Алу» for the same level returns the same number (no duplicates).
- A name with markup or control characters → refused or cleaned; always shown escaped.
- Plus ended → issued certificates still open and list; no new ones.
- A wrong or malformed number → 404, page says «табылмады».

### Task 1: server/certs.mjs
`handleCerts(request, env)`: GET /api/certs, POST /api/certs {ref, name?}, GET /api/certs/<CODE>.
scripts/build.mjs adds `trackUnits` to server/course-ids.mjs. Route in server/worker.mjs. Test: tests/certs.test.mjs.

### Task 2: the pages
certs.js (#certs, #cert/<CODE>), certs.css with print styles, auth.js `flush()`, menu links, plus.js/pricing.js text,
index.html. Test: tests/certs-ui.test.mjs.

### Task 3: check and ship
