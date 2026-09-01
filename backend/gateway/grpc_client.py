import time
import os
import sys
import hashlib
import logging
from typing import Dict, List, Optional, Any
from bson import ObjectId
import grpc
from pymongo import MongoClient, ReturnDocument

logger = logging.getLogger(__name__)
GRPC_TIMEOUT_SECONDS = float(os.getenv("GRPC_TIMEOUT_SECONDS", "3"))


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
            hash_val = int(hashlib.md5(title.encode("utf-8")).hexdigest(), 16)
            target_shard = (hash_val % self.num_shards) + 1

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
                proto_res = stub.CreateAuction(req, timeout=GRPC_TIMEOUT_SECONDS)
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
        return self._mongo_auction_to_dict(doc)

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
                    res = stub.GetAuction(req, timeout=GRPC_TIMEOUT_SECONDS)
                    if res and res.id:
                        return self._proto_auction_to_dict(res)
            except Exception:
                pass

        # Fallback: direct MongoDB read
        try:
            client = MongoClient(self.mongo_uri)
            oid = ObjectId(auction_id) if ObjectId.is_valid(auction_id) else auction_id
            doc = client["auction_db"]["auctions"].find_one({"_id": oid})
            if doc:
                return self._mongo_auction_to_dict(doc)
        except Exception as e:
            logger.exception("MongoDB get_auction fallback failed for auction %s", auction_id)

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
                res = stub.PlaceBid(req, timeout=GRPC_TIMEOUT_SECONDS)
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

        # Fallback to direct MongoDB logic. The gateway Docker image does not
        # include backend/shard, so this must not import shard.db.
        try:
            now = int(time.time() * 1000)
            oid = ObjectId(auction_id) if ObjectId.is_valid(auction_id) else auction_id
            client = MongoClient(self.mongo_uri)
            db = client["auction_db"]
            auctions = db["auctions"]
            bids = db["bids"]
            events = db["events"]

            current_doc = auctions.find_one({"_id": oid})
            if not current_doc:
                return {"success": False, "message": "Auction not found."}

            if current_doc.get("status") != "ACTIVE" or now >= current_doc.get("end_time", 0):
                if current_doc.get("status") == "ACTIVE":
                    auctions.update_one({"_id": oid}, {"$set": {"status": "ENDED"}})
                return {"success": False, "message": "Auction has already ended."}

            current_price = current_doc.get("current_price", 0.0)
            if amount <= current_price:
                return {
                    "success": False,
                    "message": f"Bid amount (${amount:.2f}) must be higher than current price (${current_price:.2f}).",
                    "current_price": current_price,
                    "highest_bidder": current_doc.get("highest_bidder", "")
                }

            updated_doc = auctions.find_one_and_update(
                {
                    "_id": oid,
                    "status": "ACTIVE",
                    "end_time": {"$gt": now},
                    "current_price": {"$lt": amount}
                },
                {
                    "$set": {
                        "current_price": amount,
                        "highest_bidder": bidder
                    },
                    "$inc": {"total_bids": 1}
                },
                return_document=ReturnDocument.AFTER
            )

            if not updated_doc:
                fresh = auctions.find_one({"_id": oid})
                curr_p = fresh.get("current_price", 0.0) if fresh else amount
                return {
                    "success": False,
                    "message": f"Concurrent bid detected. Current price is now ${curr_p:.2f}.",
                    "current_price": curr_p,
                    "highest_bidder": fresh.get("highest_bidder", "") if fresh else ""
                }

            updated_auction = self._mongo_auction_to_dict(updated_doc)

            bid_doc = {
                "auction_id": str(oid),
                "bidder": bidder,
                "amount": amount,
                "timestamp": now,
                "shard_id": actual_shard
            }
            bids.insert_one(bid_doc)

            events.insert_one({
                "event_type": "BID_PLACED",
                "auction_id": str(oid),
                "bidder": bidder,
                "amount": amount,
                "category": updated_doc.get("category", "General"),
                "shard_id": actual_shard,
                "timestamp": now
            })

            return {
                "success": True,
                "message": "Bid accepted successfully!",
                "current_price": amount,
                "highest_bidder": bidder,
                "timestamp": now,
                "updated_auction": updated_auction
            }
        except Exception as e:
            print(f"[Gateway] direct DB placeBid fallback failed: {e}")
            return {"success": False, "message": "Bid failed while shard was unavailable."}

    def list_bids(self, auction_id: str, limit: int = 50, shard_id: Optional[int] = None) -> List[Dict[str, Any]]:
        auction = self.get_auction(auction_id, shard_id)
        actual_shard = auction.get("shard_id", self.get_shard_id_for_auction(auction_id)) if auction else 1

        stub = self.get_stub(actual_shard)
        if stub:
            try:
                req = auction_pb2.ListBidsRequest(auction_id=auction_id, limit=limit, shard_id=actual_shard)
                res = stub.ListBids(req, timeout=GRPC_TIMEOUT_SECONDS)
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
                b["id"] = str(b["_id"])
                del b["_id"]
                results.append(b)
            return results
        except Exception as e:
            logger.exception("MongoDB list_bids fallback failed for auction %s", auction_id)
            return []

    def list_all_auctions(self, status: Optional[str] = None, limit: int = 100) -> List[Dict[str, Any]]:
        all_auctions = []
        failed_shards = []
        # Query gRPC Shards
        for sid, stub in self.stubs.items():
            try:
                req = auction_pb2.ListAuctionsRequest(
                    shard_id=sid,
                    status=status or "",
                    limit=limit
                )
                res = stub.ListAuctions(req, timeout=GRPC_TIMEOUT_SECONDS)
                for a in res.auctions:
                    all_auctions.append(self._proto_auction_to_dict(a))
            except Exception as e:
                failed_shards.append(sid)
                logger.exception("Failed to list auctions from shard %s", sid)

        # If any shard failed, query MongoDB for that missing shard's data.
        if failed_shards or not all_auctions:
            try:
                client = MongoClient(self.mongo_uri)
                query = {}
                if status:
                    query["status"] = status
                if failed_shards:
                    query["shard_id"] = {"$in": failed_shards}

                seen_ids = {a.get("id") for a in all_auctions}
                cursor = client["auction_db"]["auctions"].find(query).sort("created_at", -1).limit(limit)
                now = int(time.time() * 1000)
                for doc in cursor:
                    if doc.get("status") == "ACTIVE" and now >= doc.get("end_time", 0):
                        client["auction_db"]["auctions"].update_one(
                            {"_id": doc["_id"], "status": "ACTIVE"},
                            {"$set": {"status": "ENDED"}}
                        )
                        doc["status"] = "ENDED"
                    auction = self._mongo_auction_to_dict(doc)
                    if auction["id"] not in seen_ids:
                        seen_ids.add(auction["id"])
                        all_auctions.append(auction)
            except Exception as e:
                logger.exception("MongoDB list_all_auctions fallback failed")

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

    def _mongo_auction_to_dict(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        auction = dict(doc)
        if "_id" in auction:
            auction["id"] = str(auction["_id"])
            del auction["_id"]
        return auction


# Global singleton instance
grpc_pool = GrpcShardClientPool()
