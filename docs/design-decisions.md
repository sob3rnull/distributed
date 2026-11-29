# Design decisions

## Evidence and interpretation

Observed design uses an atomic predicate to reject lower or late bids under contention. Retrospective trade-off: the gateway/shard boundary illustrates distributed RPC while shared persistence simplifies setup and leaves a common failure domain.

## Source anchors

- [backend/gateway/main.py](../backend/gateway/main.py) — REST and WebSocket entry points.
- [backend/gateway/routes](../backend/gateway/routes) — Authentication, auctions and analytics routes.
- [backend/shard/server.py](../backend/shard/server.py) — gRPC auction operations.
- [backend/shard/db.py](../backend/shard/db.py) — Conditional bid updates and event persistence.
- [proto/auction.proto](../proto/auction.proto) — Service contract.
- [analytics](../analytics) — Batch analytics.
- [docker-compose.yml](../docker-compose.yml) — Local service composition.

## Trade-offs visible in the implementation

- MongoDB's conditional auction update is atomic, but bid/event inserts follow separately without one multi-document transaction.
- Shard workers share one MongoDB database; this is not proof of database sharding or high availability.
- README performance and streaming claims exceed the measured evidence.
- Tracked frontend/node_modules and Python bytecode make the repository unnecessarily large.

## Proposed improvement

Add a clean install and one concurrent-bid correctness test before expanding analytics or adding more services.

This proposal is retrospective reviewer analysis, not an accepted roadmap or an implemented feature. No record proving a comparison with unspecified alternative technologies was found in the reviewed material. Existing project guides remain the source for any explicitly documented original rationale.
