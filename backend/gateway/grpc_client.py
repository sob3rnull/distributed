import os
import sys
import hashlib
from typing import Dict, List, Optional, Any
import grpc
from pymongo import MongoClient

# Add local path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from generated import auction_pb2, auction_pb2_grpc


class GrpcShardClientPool:
    def __init__(self):
        shard_hosts_str = os.getenv("SHARD_HOSTS", "localhost:50051,localhost:50052")
        self.shard_hosts = [h.strip() for h in shard_hosts_str.split(",") if h.strip()]
        if not self.shard_hosts:
            self.shard_hosts = ["localhost:50051", "localhost:50052"]

        self.num_shards = len(self.shard_hosts)
        self.channels: Dict[int, grpc.Channel] = {}
        self.stubs: Dict[int, auction_pb2_grpc.AuctionShardServiceStub] = {}
        self.mongo_uri = os.getenv("MONGO_URI", "mongodb://localhost:27017")
        self._init_channels()

    def _init_channels(self):
        for idx, host in enumerate(self.shard_hosts, start=1):
            try:
                channel = grpc.insecure_channel(host)
                self.channels[idx] = channel
                self.stubs[idx] = auction_pb2_grpc.AuctionShardServiceStub(channel)
                print(f"[Gateway] Initialized gRPC channel for Shard {idx} -> {host}")
            except Exception as e:
                print(f"[Gateway] Error connecting to Shard {idx}: {e}")

    def get_shard_id_for_auction(self, auction_id: str) -> int:
        if not auction_id:
            return 1
        hash_val = int(hashlib.md5(auction_id.encode("utf-8")).hexdigest(), 16)
        return (hash_val % self.num_shards) + 1

    def get_stub(self, shard_id: int) -> Optional[auction_pb2_grpc.AuctionShardServiceStub]:
        if shard_id not in self.stubs:
            shard_id = 1
        return self.stubs.get(shard_id)

    def create_auction(
        self,
        title: str,
        description: str,
        category: str,
        start_price: float,
        duration_seconds: int,
        target_shard: Optional[int] = None
    ) -> Dict[str, Any]:
        if not target_shard or target_shard < 1 or target_shard > self.num_shards:
            target_shard = (abs(hash(title)) % self.num_shards) + 1

        stub = self.get_stub(target_shard)
        if stub:
            try:
                req = auction_pb2.CreateAuctionRequest(
                    title=title,
                    description=description,
                    category=category or "General",
                    start_price=float(start_price),
                    duration_seconds=int(duration_seconds),
                    shard_id=target_shard
                )
                proto_res = stub.CreateAuction(req)
                if proto_res and proto_res.id:
                    return self._proto_auction_to_dict(proto_res)
            except Exception as e:
                print(f"[Gateway] gRPC create failed, falling back to direct DB: {e}")

        # Fallback to direct MongoDB
        client = MongoClient(self.mongo_uri)
        db = client["auction_db"]
        now = int(time.time() * 1000)
        doc = {
            "title": title,
            "description": description,
            "category": category or "General",
            "start_price": float(start_price),
            "current_price": float(start_price),
            "highest_bidder": "",
            "start_time": now,
            "end_time": now + (duration_seconds * 1000),
            "status": "ACTIVE",
            "shard_id": target_shard,
            "total_bids": 0,
            "created_at": now
        }
        res = db["auctions"].insert_one(doc)
        doc["_id"] = str(res.inserted_id)
        return doc

    def get_auction(self, auction_id: str, shard_id: Optional[int] = None) -> Optional[Dict[str, Any]]:
        shards_to_try = []
        if shard_id and shard_id in self.stubs:
            shards_to_try.append(shard_id)
        else:
            primary = self.get_shard_id_for_auction(auction_id)
            shards_to_try.append(primary)
            for s in self.stubs.keys():
                if s not in shards_to_try:
                    shards_to_try.append(s)

        for sid in shards_to_try:
            try:
                stub = self.get_stub(sid)
                if stub:
                    req = auction_pb2.GetAuctionRequest(auction_id=auction_id, shard_id=sid)
                    res = stub.GetAuction(req)
                    if res and res.id:
                        return self._proto_auction_to_dict(res)
            except Exception:
                pass

        # Fallback: direct MongoDB read
        try:
            from bson import ObjectId
            client = MongoClient(self.mongo_uri)
            oid = ObjectId(auction_id) if ObjectId.is_valid(auction_id) else auction_id
            doc = client["auction_db"]["auctions"].find_one({"_id": oid})
            if doc:
                doc["_id"] = str(doc["_id"])
                return doc
        except Exception:
            pass

        return None

    def place_bid(self, auction_id: str, bidder: str, amount: float, shard_id: Optional[int] = None) -> Dict[str, Any]:
        auction = self.get_auction(auction_id, shard_id)
        if not auction:
            return {"success": False, "message": "Auction not found."}

        actual_shard = auction.get("shard_id", self.get_shard_id_for_auction(auction_id))
        stub = self.get_stub(actual_shard)

        if stub:
            try:
                req = auction_pb2.PlaceBidRequest(
                    auction_id=auction_id,
                    bidder=bidder,
                    amount=float(amount),
                    shard_id=actual_shard
                )
                res = stub.PlaceBid(req)
                updated_auction_dict = None
                if res.updated_auction and res.updated_auction.id:
                    updated_auction_dict = self._proto_auction_to_dict(res.updated_auction)

                return {
                    "success": res.success,
                    "message": res.message,
                    "current_price": res.current_price,
                    "highest_bidder": res.highest_bidder,
                    "timestamp": res.timestamp,
                    "updated_auction": updated_auction_dict
                }
            except Exception as e:
                print(f"[Gateway] gRPC placeBid failed: {e}")

        # Fallback to direct DB logic
        from shard.db import Database
        db_handler = Database(mongo_uri=self.mongo_uri)
        return db_handler.place_bid(auction_id, bidder, amount, actual_shard)

    def list_bids(self, auction_id: str, limit: int = 50, shard_id: Optional[int] = None) -> List[Dict[str, Any]]:
        auction = self.get_auction(auction_id, shard_id)
        actual_shard = auction.get("shard_id", self.get_shard_id_for_auction(auction_id)) if auction else 1

        stub = self.get_stub(actual_shard)
        if stub:
            try:
                req = auction_pb2.ListBidsRequest(auction_id=auction_id, limit=limit, shard_id=actual_shard)
                res = stub.ListBids(req)
                if res and res.bids:
                    return [
                        {
                            "id": b.id,
                            "auction_id": b.auction_id,
                            "bidder": b.bidder,
                            "amount": b.amount,
                            "timestamp": b.timestamp,
                            "shard_id": b.shard_id
                        }
                        for b in res.bids
                    ]
            except Exception:
                pass

        # Fallback
        try:
            client = MongoClient(self.mongo_uri)
            cursor = client["auction_db"]["bids"].find({"auction_id": str(auction_id)}).sort("timestamp", -1).limit(limit)
            results = []
            for b in cursor:
                b["_id"] = str(b["_id"])
                results.append(b)
            return results
        except Exception:
            return []

    def list_all_auctions(self, status: Optional[str] = None, limit: int = 100) -> List[Dict[str, Any]]:
        all_auctions = []
        # Query gRPC Shards
        for sid, stub in self.stubs.items():
            try:
                req = auction_pb2.ListAuctionsRequest(
                    shard_id=sid,
                    status=status or "",
                    limit=limit
                )
                res = stub.ListAuctions(req)
                for a in res.auctions:
                    all_auctions.append(self._proto_auction_to_dict(a))
            except Exception as e:
                pass

        # If gRPC shards returned empty or unreachable, fallback to MongoDB directly
        if not all_auctions:
            try:
                client = MongoClient(self.mongo_uri)
                query = {}
                if status:
                    query["status"] = status
                cursor = client["auction_db"]["auctions"].find(query).sort("created_at", -1).limit(limit)
                for doc in cursor:
                    doc["id"] = str(doc["_id"])
                    del doc["_id"]
                    all_auctions.append(doc)
            except Exception as e:
                print(f"[Gateway] DB fallback query error: {e}")

        all_auctions.sort(key=lambda x: x.get("start_time", 0), reverse=True)
        return all_auctions[:limit]

    def _proto_auction_to_dict(self, p: auction_pb2.Auction) -> Dict[str, Any]:
        return {
            "id": p.id,
            "title": p.title,
            "description": p.description,
            "category": p.category,
            "start_price": p.start_price,
            "current_price": p.current_price,
            "highest_bidder": p.highest_bidder,
            "start_time": p.start_time,
            "end_time": p.end_time,
            "status": p.status,
            "shard_id": p.shard_id,
            "total_bids": p.total_bids
        }


# Global singleton instance
grpc_pool = GrpcShardClientPool()
