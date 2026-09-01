import os
import time
import hashlib
from pymongo import MongoClient

def hash_pass(p):
    return hashlib.sha256(p.encode("utf-8")).hexdigest()

def seed_database():
    mongo_uri = os.getenv("MONGO_URI", "mongodb://localhost:27017")
    client = MongoClient(mongo_uri)
    for attempt in range(30):
        try:
            client.admin.command("ping")
            break
        except Exception:
            if attempt == 29:
                raise
            time.sleep(1)
    db = client["auction_db"]

    print(f"[*] Seeding MongoDB at {mongo_uri}...")
    
    # Clean old records
    db.users.delete_many({})
    db.auctions.delete_many({})
    db.bids.delete_many({})
    db.events.delete_many({})
    db.analytics_trending.delete_many({})
    db.analytics_recommendations.delete_many({})
    db.analytics_fraud.delete_many({})

    now = int(time.time() * 1000)
    day_ms = 86400 * 1000

    # 1. Seed Users (Managers and Customers)
    default_users = [
        {
            "username": "admin_manager",
            "full_name": "Alexander Vance (Chief Auctioneer)",
            "email": "admin@novaauction.io",
            "password_hash": hash_pass("password123"),
            "role": "MANAGER",
            "balance": 0.0,
            "created_at": now
        },
        {
            "username": "sarah_manager",
            "full_name": "Sarah Connor (Operations Lead)",
            "email": "sarah@novaauction.io",
            "password_hash": hash_pass("password123"),
            "role": "MANAGER",
            "balance": 0.0,
            "created_at": now
        },
        {
            "username": "alice_collector",
            "full_name": "Alice Morgan (VIP Collector)",
            "email": "alice@gmail.com",
            "password_hash": hash_pass("password123"),
            "role": "CUSTOMER",
            "balance": 50000.0,
            "created_at": now
        },
        {
            "username": "bob_trader",
            "full_name": "Bob Jenkins (High-Frequency Trader)",
            "email": "bob@gmail.com",
            "password_hash": hash_pass("password123"),
            "role": "CUSTOMER",
            "balance": 35000.0,
            "created_at": now
        },
        {
            "username": "charlie_sniper",
            "full_name": "Charlie King (Tech Enthusiast)",
            "email": "charlie@gmail.com",
            "password_hash": hash_pass("password123"),
            "role": "CUSTOMER",
            "balance": 20000.0,
            "created_at": now
        },
        {
            "username": "diana_vip",
            "full_name": "Diana Ross (Fine Art Investor)",
            "email": "diana@gmail.com",
            "password_hash": hash_pass("password123"),
            "role": "CUSTOMER",
            "balance": 75000.0,
            "created_at": now
        }
    ]
    db.users.insert_many(default_users)
    print(f"[OK] Seeded {len(default_users)} user accounts (Managers + Customers).")

    # 2. Seed Auctions (with generous active durations so items NEVER vanish!)
    sample_auctions = [
        {
            "title": "Rolex Daytona 116500LN (Panda Dial)",
            "description": "Iconic stainless steel chronograph with black Cerachrom bezel and white dial.",
            "category": "Watches & Luxury",
            "start_price": 18500.0,
            "current_price": 19200.0,
            "highest_bidder": "alice_collector",
            "start_time": now - (3600 * 1000),
            "end_time": now + (3 * day_ms),  # 3 days remaining
            "status": "ACTIVE",
            "shard_id": 1,
            "total_bids": 4,
            "created_at": now - (3600 * 1000)
        },
        {
            "title": "Apple Vision Pro (1TB Developer Edition)",
            "description": "Spatial computer with M2 + R1 dual chip architecture, pristine condition with travel case.",
            "category": "Electronics",
            "start_price": 3200.0,
            "current_price": 3650.0,
            "highest_bidder": "bob_trader",
            "start_time": now - (1800 * 1000),
            "end_time": now + (2 * day_ms),  # 2 days remaining
            "status": "ACTIVE",
            "shard_id": 2,
            "total_bids": 5,
            "created_at": now - (1800 * 1000)
        },
        {
            "title": "Cyberpunk Neon Cyber-Katana Replica",
            "description": "Full-scale LED illumination Damascus steel forged collector masterpiece.",
            "category": "Art & Collectibles",
            "start_price": 450.0,
            "current_price": 580.0,
            "highest_bidder": "charlie_sniper",
            "start_time": now - (7200 * 1000),
            "end_time": now + (5 * day_ms),  # 5 days remaining
            "status": "ACTIVE",
            "shard_id": 1,
            "total_bids": 6,
            "created_at": now - (7200 * 1000)
        },
        {
            "title": "Custom Liquid-Cooled RTX 4090 Gaming Rig",
            "description": "Intel Core i9-14900KS, 64GB DDR5 7200MHz, Custom Hardline Loop, 4TB NVMe.",
            "category": "Gaming & Tech",
            "start_price": 4200.0,
            "current_price": 4450.0,
            "highest_bidder": "diana_vip",
            "start_time": now - (900 * 1000),
            "end_time": now + (1 * day_ms),  # 1 day remaining
            "status": "ACTIVE",
            "shard_id": 2,
            "total_bids": 3,
            "created_at": now - (900 * 1000)
        },
        {
            "title": "1967 Shelby GT500 Eleanor Diecast 1:18",
            "description": "Numbered limited run serialized diecast model in gunmetal grey with certificate.",
            "category": "Automotive",
            "start_price": 280.0,
            "current_price": 340.0,
            "highest_bidder": "bob_trader",
            "start_time": now - (5000 * 1000),
            "end_time": now + (4 * day_ms),  # 4 days remaining
            "status": "ACTIVE",
            "shard_id": 1,
            "total_bids": 3,
            "created_at": now - (5000 * 1000)
        },
        {
            "title": "Patek Philippe Nautilus 5711/1A-010",
            "description": "Original blue ribbed dial luxury timepiece, mint complete box and papers.",
            "category": "Watches & Luxury",
            "start_price": 65000.0,
            "current_price": 68500.0,
            "highest_bidder": "alice_collector",
            "start_time": now - (1200 * 1000),
            "end_time": now + (6 * day_ms),  # 6 days remaining
            "status": "ACTIVE",
            "shard_id": 2,
            "total_bids": 4,
            "created_at": now - (1200 * 1000)
        }
    ]

    for item in sample_auctions:
        res = db.auctions.insert_one(item)
        aid = str(res.inserted_id)

        # Log creation event
        db.events.insert_one({
            "event_type": "AUCTION_CREATED",
            "auction_id": aid,
            "category": item["category"],
            "start_price": item["start_price"],
            "shard_id": item["shard_id"],
            "timestamp": item["start_time"]
        })

        # Log bids & bid events
        if item["total_bids"] > 0:
            db.bids.insert_one({
                "auction_id": aid,
                "bidder": item["highest_bidder"],
                "amount": item["current_price"],
                "timestamp": now - 10000,
                "shard_id": item["shard_id"]
            })
            db.events.insert_one({
                "event_type": "BID_PLACED",
                "auction_id": aid,
                "bidder": item["highest_bidder"],
                "amount": item["current_price"],
                "category": item["category"],
                "shard_id": item["shard_id"],
                "timestamp": now - 10000
            })

    print(f"[OK] Seeded {len(sample_auctions)} sample auctions into MongoDB!")

if __name__ == "__main__":
    seed_database()
