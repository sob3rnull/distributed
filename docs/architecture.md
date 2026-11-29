# Architecture

Reviewed 29 November 2026 at `9621f5a8dac3`.

A distributed auction demonstration using a FastAPI gateway, gRPC shard services, shared MongoDB storage, WebSocket updates and PySpark analytics.

## Component and data flow

```mermaid
flowchart LR
  U["React browser"] -->|REST and WebSocket| G["FastAPI gateway"]
  G -->|gRPC| S["Shard workers"] --> M["Shared MongoDB"]
  M --> A["PySpark batch analytics"]
  G --> M
```

- [backend/gateway/main.py](../backend/gateway/main.py) — REST and WebSocket entry points.
- [backend/gateway/routes](../backend/gateway/routes) — Authentication, auctions and analytics routes.
- [backend/shard/server.py](../backend/shard/server.py) — gRPC auction operations.
- [backend/shard/db.py](../backend/shard/db.py) — Conditional bid updates and event persistence.
- [proto/auction.proto](../proto/auction.proto) — Service contract.
- [analytics](../analytics) — Batch analytics.
- [docker-compose.yml](../docker-compose.yml) — Local service composition.

## Runtime and dependencies

React, Vite, TypeScript, FastAPI, gRPC, Protocol Buffers, MongoDB, PySpark, Docker Compose.

Docker Compose defines the full stack. MONGO_URI, SHARD_HOSTS, SHARD_ID and PORT are read by the backend. Review authentication settings before launching. MongoDB and gRPC ports are published by the demo composition.

## Boundaries and limitations

- MongoDB's conditional auction update is atomic, but bid/event inserts follow separately without one multi-document transaction.
- Shard workers share one MongoDB database; this is not proof of database sharding or high availability.
- README performance and streaming claims exceed the measured evidence.
- Tracked frontend/node_modules and Python bytecode make the repository unnecessarily large.

See [security](security.md) for trust boundaries and [design decisions](design-decisions.md) for trade-offs.
