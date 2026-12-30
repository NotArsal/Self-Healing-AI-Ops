# ADR 0048: a paused database no longer stops the whole RAG app

**Date:** 2026-12-30
**Status:** **Accepted and applied.** Owner approved on 2026-12-30.
**Outside the eleven additions of `PRD.md` §5.2**, which is why this record exists.

## Context

`Target_RAG-App/backend/main.py` refreshes its corpus and pool gauges when `/metrics` is read. The
corpus gauge asks the database, and the question ran on the event loop. With the database paused, the
next Prometheus scrape waited for ever and every other request waited behind it, including the config
interface Kavach repairs through.

Measured on 2026-12-30 with `rag_db` paused: `/`, which needs no database, gave no answer in 3 seconds,
twice.

## Decision

The refresh runs on a worker thread, as every route of the app already does. Only one refresh runs at a
time. While it waits, later scrapes skip it and are served the last known values.

No route, setting, query or metric name changed.

## Consequences

- Same test after the change: `/` answered in 4 ms while the database was paused. The first scrape
  still waited, and the second was served.
- During a pause the corpus gauges show the last known values, not the current ones.
- Requests that need the database still wait until it returns. Each waiting one holds a worker thread,
  so a long pause can still use them all up. This change does not fix that.
- The change itself is a commit in the target's own repository.
