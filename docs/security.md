# Security considerations

This is a source-based review of `9621f5a8dac3`, prepared 29 November 2026; it is not a security certification or exhaustive penetration test.

## Trust boundaries

- gRPC uses an insecure listener and MongoDB is exposed in the local Compose configuration.
- A demo signing default must not be used for shared deployment.
- WebSocket endpoints in gateway/main.py do not perform identity checks.

## Known implementation limits

- MongoDB's conditional auction update is atomic, but bid/event inserts follow separately without one multi-document transaction.
- Shard workers share one MongoDB database; this is not proof of database sharding or high availability.
- README performance and streaming claims exceed the measured evidence.
- Tracked frontend/node_modules and Python bytecode make the repository unnecessarily large.

## Evidence

- [backend/gateway/main.py](../backend/gateway/main.py) — REST and WebSocket entry points.
- [backend/gateway/routes](../backend/gateway/routes) — Authentication, auctions and analytics routes.
- [backend/shard/server.py](../backend/shard/server.py) — gRPC auction operations.
- [backend/shard/db.py](../backend/shard/db.py) — Conditional bid updates and event persistence.
- [proto/auction.proto](../proto/auction.proto) — Service contract.
- [analytics](../analytics) — Batch analytics.
- [docker-compose.yml](../docker-compose.yml) — Local service composition.

## Verification still required

backend/test_system.py exists but requires running services. Configuration validation can run without starting the stack. No throughput or fault-tolerance benchmark was reproduced.

Add a clean install and one concurrent-bid correctness test before expanding analytics or adding more services.

Do not put credentials, real personal records or internal topology into public issues or demonstration artifacts. Report suspected sensitive-data exposure privately to the maintainers; no dedicated security contact or response SLA is asserted here.
