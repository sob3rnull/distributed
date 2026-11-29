# Distributed auction system

A distributed auction demonstration using a FastAPI gateway, gRPC shard services, shared MongoDB storage, WebSocket updates and PySpark analytics.

**Status:** Prototype or proof of concept. Source reviewed on 29 November 2026 at `9621f5a8dac3`. This status does not imply production readiness.

[Architecture](docs/architecture.md) · [Development log](docs/development-log.md) · [Design decisions](docs/design-decisions.md) · [Security](docs/security.md) · [Earlier project reference](docs/project-reference.md)

## What is implemented

| Location | Responsibility |
|---|---|
| [backend/gateway/main.py](backend/gateway/main.py) | REST and WebSocket entry points |
| [backend/gateway/routes](backend/gateway/routes) | Authentication, auctions and analytics routes |
| [backend/shard/server.py](backend/shard/server.py) | gRPC auction operations |
| [backend/shard/db.py](backend/shard/db.py) | Conditional bid updates and event persistence |
| [proto/auction.proto](proto/auction.proto) | Service contract |
| [analytics](analytics) | Batch analytics |
| [docker-compose.yml](docker-compose.yml) | Local service composition |

**Stack:** React, Vite, TypeScript, FastAPI, gRPC, Protocol Buffers, MongoDB, PySpark, Docker Compose.

## Setup and run

Commands below start in the repository root unless an explicit directory change is shown.

Docker Compose defines the full stack. MONGO_URI, SHARD_HOSTS, SHARD_ID and PORT are read by the backend. Review authentication settings before launching. MongoDB and gRPC ports are published by the demo composition.

```powershell
docker compose config --quiet
# After reviewing demo ports and configuration:
docker compose up --build
```

## Verification

backend/test_system.py exists but requires running services. Configuration validation can run without starting the stack. No throughput or fault-tolerance benchmark was reproduced.

Audit run: docker compose config --quiet passed. Services, integrations and load tests were not started.

## Known limitations

- MongoDB's conditional auction update is atomic, but bid/event inserts follow separately without one multi-document transaction.
- Shard workers share one MongoDB database; this is not proof of database sharding or high availability.
- README performance and streaming claims exceed the measured evidence.
- Tracked frontend/node_modules and Python bytecode make the repository unnecessarily large.

## Proposed next step

Add a clean install and one concurrent-bid correctness test before expanding analytics or adding more services.

## License

No project license file is present at the repository root in this snapshot. No new license has been selected; retain all existing third-party notices.
