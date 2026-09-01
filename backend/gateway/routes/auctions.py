from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

try:
    from backend.gateway.grpc_client import grpc_pool
    from backend.gateway.routes.auth import get_current_user, require_manager
    from backend.gateway.websocket_manager import ws_manager
except ModuleNotFoundError as exc:
    if exc.name != "backend":
        raise
    from grpc_client import grpc_pool
    from routes.auth import get_current_user, require_manager
    from websocket_manager import ws_manager

router = APIRouter(prefix="/api/auctions", tags=["Auctions"])


class CreateAuctionRequest(BaseModel):
    title: str = Field(..., example="Vintage Rolex Submariner")
    description: str = Field("", example="Rare 1978 original condition luxury watch.")
    category: str = Field("Watches & Luxury", example="Watches & Luxury")
    start_price: float = Field(..., gt=0, example=1500.0)
    duration_seconds: int = Field(3600, gt=5, example=3600)
    shard_id: Optional[int] = Field(None, description="Optional target shard ID (1 or 2)")


class PlaceBidRequest(BaseModel):
    amount: float = Field(..., gt=0, example=1600.0)


@router.post("", summary="Create a new auction")
async def create_auction(
    req: CreateAuctionRequest,
    current_user: Dict[str, Any] = Depends(require_manager)
):
    try:
        auction = await run_in_threadpool(
            grpc_pool.create_auction,
            title=req.title,
            description=req.description,
            category=req.category,
            start_price=req.start_price,
            duration_seconds=req.duration_seconds,
            target_shard=req.shard_id
        )
        if not auction or not auction.get("id"):
            raise HTTPException(status_code=500, detail="Failed to create auction.")
        
        await ws_manager.broadcast_to_auction(
            auction["id"],
            {"type": "AUCTION_CREATED", "auction": auction}
        )
        return auction
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("", summary="List all auctions across shards")
async def list_auctions(
    status: Optional[str] = Query(None, description="Filter by status: ACTIVE, ENDED"),
    limit: int = Query(50, ge=1, le=200)
):
    try:
        auctions = await run_in_threadpool(grpc_pool.list_all_auctions, status=status, limit=limit)
        return {"total": len(auctions), "auctions": auctions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{auction_id}", summary="Get auction details by ID")
async def get_auction(auction_id: str):
    auction = await run_in_threadpool(grpc_pool.get_auction, auction_id)
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    return auction


@router.post("/{auction_id}/bid", summary="Place a bid on an auction via gRPC")
async def place_bid(
    auction_id: str,
    req: PlaceBidRequest,
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    bidder = current_user["username"]
    res = await run_in_threadpool(
        grpc_pool.place_bid,
        auction_id=auction_id,
        bidder=bidder,
        amount=req.amount
    )
    
    if not res.get("success"):
        raise HTTPException(status_code=400, detail=res.get("message", "Bid failed"))

    await ws_manager.broadcast_to_auction(
        auction_id,
        {
            "type": "NEW_BID",
            "auction_id": auction_id,
            "bidder": bidder,
            "amount": req.amount,
            "timestamp": res.get("timestamp"),
            "current_price": res.get("current_price"),
            "updated_auction": res.get("updated_auction")
        }
    )

    return res


@router.get("/{auction_id}/bids", summary="List recent bids for an auction")
async def list_bids(auction_id: str, limit: int = Query(50, ge=1, le=100)):
    bids = await run_in_threadpool(grpc_pool.list_bids, auction_id=auction_id, limit=limit)
    return {"auction_id": auction_id, "total": len(bids), "bids": bids}
