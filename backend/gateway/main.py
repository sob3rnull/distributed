import os
import sys
from contextlib import asynccontextmanager

# Add paths
current_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.dirname(current_dir)
root_dir = os.path.dirname(backend_dir)
for p in [current_dir, backend_dir, root_dir]:
    if p not in sys.path:
        sys.path.insert(0, p)

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

try:
    from backend.gateway.routes.auth import router as auth_router
    from backend.gateway.routes.auctions import router as auctions_router
    from backend.gateway.routes.analytics import router as analytics_router
    from backend.gateway.websocket_manager import ws_manager
except ModuleNotFoundError as exc:
    if exc.name != "backend":
        raise
    from routes.auth import router as auth_router
    from routes.auctions import router as auctions_router
    from routes.analytics import router as analytics_router
    from websocket_manager import ws_manager

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("=== [FastAPI Gateway] Distributed Auction Gateway Starting Up ===")
    yield
    print("=== [FastAPI Gateway] Distributed Auction Gateway Shutting Down ===")

app = FastAPI(
    title="NovaAuction API Gateway",
    description="Distributed Auction API Gateway with gRPC, MongoDB, WebSockets, Role-Based Auth, and PySpark analytics.",
    version="2.1.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all route modules
app.include_router(auth_router)
app.include_router(auctions_router)
app.include_router(analytics_router)


@app.get("/api/health", tags=["Health"])
async def health_check():
    return {
        "status": "online",
        "service": "FastAPI gRPC Gateway",
        "version": "2.1.0"
    }


# WebSocket endpoint for specific auction room
@app.websocket("/ws/auctions/{auction_id}")
async def websocket_auction_endpoint(websocket: WebSocket, auction_id: str):
    await ws_manager.connect_auction(websocket, auction_id)
    try:
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text('{"type": "pong"}')
    except WebSocketDisconnect:
        ws_manager.disconnect_auction(websocket, auction_id)
    except Exception:
        ws_manager.disconnect_auction(websocket, auction_id)


# WebSocket endpoint for global live feed
@app.websocket("/ws/live")
async def websocket_global_endpoint(websocket: WebSocket):
    await ws_manager.connect_global(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text('{"type": "pong"}')
    except WebSocketDisconnect:
        ws_manager.disconnect_global(websocket)
    except Exception:
        ws_manager.disconnect_global(websocket)


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    print(f"[*] Starting FastAPI Gateway on port {port}...")
    uvicorn.run(app, host="0.0.0.0", port=port)
