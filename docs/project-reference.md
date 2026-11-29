# Earlier project reference

Preserved from the README at `9621f5a8dac3927278cc7ba2d5afe9ea0535abfe`. This is historical reference material, not the current setup or verification record. Statements about live deployment, test counts, completed integrations and future features may be stale. Use the [current README](../README.md) and reviewed documents for current source-backed status. Credential examples and private addresses have been omitted.

# Distributed Auction System (React + FastAPI + MongoDB + gRPC + PySpark + Docker)

A modern, high-performance, real-time distributed auction and bidding platform built with microservices and distributed computing principles.

---

## 📁 Project Structure

```
.
├── frontend/                        # React 18 + Vite + TailwindCSS Web UI
│   ├── src/
│   │   ├── components/              # Live Bidding Room, Timers, Analytics & Architecture Views
│   │   ├── services/                # REST & WebSocket Clients
│   │   └── types.ts                 # TypeScript Interfaces
│   ├── package.json
│   └── vite.config.ts
├── backend/                         # FastAPI Gateway & Distributed gRPC Shards
│   ├── gateway/                     # FastAPI ASGI Server, WebSocket Hub & Shard Router
│   │   ├── routes/                  # /api/auctions, /api/analytics
│   │   ├── grpc_client.py           # gRPC Client Connection Pool
│   │   └── websocket_manager.py     # Real-time WebSockets Manager
│   ├── shard/                       # gRPC Auction Shard Workers
│   │   ├── server.py                # gRPC Server Implementation
│   │   └── db.py                    # MongoDB Atomic Concurrency Operations
│   ├── test_system.py               # Automated Concurrency & Analytics Verification Script
│   └── requirements.txt             # Python Backend Dependencies
├── database/                        # MongoDB Database Initialization & Schemas
│   ├── init_mongo.js                # Auto-executed collection & index setup
│   ├── seed.py                      # Demo auction & bid event seeder
│   └── README.md                    # Data dictionary & concurrency documentation
├── proto/                           # Protocol Buffers Contract
│   └── auction.proto                # Strongly-typed gRPC Service & Message Specs
├── analytics/                       # Distributed PySpark Analytics
│   ├── spark_trending.py            # Trending Velocity & Price Surge Computation
│   ├── spark_recommendations.py     # User Collaborative Filtering (Recommendations)
│   ├── spark_fraud_detection.py     # Shill Bidding & Anomaly Scanner
│   ├── run_all.py                   # Master Analytics Pipeline Runner
│   └── requirements.txt             # PySpark Dependencies
├── docker/                          # All Docker Configurations
│   ├── docker-compose.yml           # Multi-Container Compose Orchestrator
│   ├── Dockerfile.frontend          # React Nginx Production Container
│   ├── Dockerfile.gateway           # FastAPI Gateway Container
│   ├── Dockerfile.shard             # gRPC Shard Worker Container
│   ├── Dockerfile.analytics         # PySpark Analytics Container
│   └── nginx.conf                   # Frontend Reverse Proxy Config
├── docker-compose.yml               # Root Docker Compose (delegates to docker/)
├── generate_proto.py                # Protobuf Python Compiler Script
└── README.md
```

---

## 🏛️ System Architecture

```
[React 18 Frontend] (Port 3000)
       ↕ (HTTP REST & WebSockets)
[FastAPI Gateway] (Port 8000)
       ↕ (gRPC over HTTP/2)
┌──────────────┴──────────────┐
▼                             ▼
[Auction Shard 1] (50051)   [Auction Shard 2] (50052)
└──────────────┬──────────────┘
       ↕ (Atomic Concurrency)
[MongoDB Database] (Port 27017)
       ↕ (Batch & Streaming Analytics)
[PySpark Analytics Engine]
```

---

## 🚀 How to Run

### Option 1: One Command with Docker Compose
```bash
docker compose up -d --build
```
- **React Frontend:** [http://localhost:3000](http://localhost:3000)
- **FastAPI Swagger API Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)

### Option 2: Running Locally in PowerShell
1. **Start MongoDB:** `docker run -d -p 27017:27017 --name mongodb mongo:7.0` (or local MongoDB service)
2. **Terminal 1 (Shard 1):**
   ```powershell
   cd backend\shard; $env:SHARD_ID="1"; $env:PORT="50051"; $env:MONGO_URI="mongodb://localhost:27017"; python server.py
   ```
3. **Terminal 2 (Shard 2):**
   ```powershell
   cd backend\shard; $env:SHARD_ID="2"; $env:PORT="50052"; $env:MONGO_URI="mongodb://localhost:27017"; python server.py
   ```
4. **Terminal 3 (FastAPI Gateway):**
   ```powershell
   cd backend\gateway; $env:SHARD_HOSTS="localhost:50051,localhost:50052"; $env:MONGO_URI="mongodb://localhost:27017"; $env:PORT="8000"; python main.py
   ```
5. **Terminal 4 (PySpark Analytics):**
   ```powershell
   cd analytics; $env:MONGO_URI="mongodb://localhost:27017"; python run_all.py
   ```
6. **Terminal 5 (React Frontend):**
   ```powershell
   cd frontend; npm install; npm run dev
   ```
