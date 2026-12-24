# ADR 0045: the RAG app's published ports listen on this laptop only

**Date:** 2026-12-24
**Status:** **Accepted and applied.** Owner approved on 2026-12-24.
**Outside the eleven additions of `PRD.md` §5.2**, which is why this record exists. It adds nothing to
the app: it narrows eight port lines that were already there.

## Context

`Target_RAG-App/docker-compose.yml` published its ports with no address, so Docker opened them on every
network interface. Kavach's own ports have been limited to 127.0.0.1 since the 2026-12-08 security
audit, and `PRD.md` §12 said that closed the network route. It did not: containers can reach
loopback-only host ports, so an open port on the target could lead back to Kavach.

## Decision

Every published port in the target's compose file starts with `127.0.0.1:`. This includes the two
services that are off by default (`ollama` and `prometheus`). No image, setting, volume or line of
application code changed.

Kavach and its Prometheus reach the target through `host.docker.internal`, which still works.

## Consequences

- The app and its chat page open on this laptop only, not from a phone or another computer.
- This covers simple-rag only. Every other target needs the same rule in its own compose file.
- Ollama runs on the host, outside Docker, so this does not limit it.
- The change itself is a commit in the target's own repository.
