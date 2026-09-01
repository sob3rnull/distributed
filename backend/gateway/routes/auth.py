import hashlib
import time
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends, Header
from pydantic import BaseModel, Field
from pymongo import MongoClient
import os

router = APIRouter(prefix="/api/auth", tags=["Authentication & Users"])

def get_db():
    mongo_uri = os.getenv("MONGO_URI", "mongodb://localhost:27017")
    client = MongoClient(mongo_uri)
    return client["auction_db"]

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()

class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=30, example="john_manager")
    full_name: str = Field(..., min_length=2, max_length=60, example="John Manager")
    email: str = Field(..., min_length=5, max_length=100, example="john@auction.com")
    password: str = Field(..., min_length=6, example="password123")
    role: str = Field("CUSTOMER", description="Role: 'CUSTOMER' or 'MANAGER'", example="CUSTOMER")

class LoginRequest(BaseModel):
    username_or_email: str = Field(..., example="alice_collector")
    password: str = Field(..., example="password123")

@router.post("/register", summary="Register a new User (Customer or Manager)")
async def register(req: RegisterRequest):
    db = get_db()
    users_col = db["users"]

    if users_col.find_one({"username": req.username.lower()}):
        raise HTTPException(status_code=400, detail="Username is already taken.")
    if users_col.find_one({"email": req.email.lower()}):
        raise HTTPException(status_code=400, detail="Email is already registered.")

    role = req.role.upper()
    if role not in ["CUSTOMER", "MANAGER"]:
        role = "CUSTOMER"

    user_doc = {
        "username": req.username.lower(),
        "full_name": req.full_name,
        "email": req.email.lower(),
        "password_hash": hash_password(req.password),
        "role": role,
        "balance": 25000.0 if role == "CUSTOMER" else 0.0,
        "created_at": int(time.time() * 1000)
    }

    res = users_col.insert_one(user_doc)
    user_doc["_id"] = str(res.inserted_id)
    del user_doc["password_hash"]

    return {
        "success": True,
        "message": f"Successfully registered as {role}!",
        "user": user_doc,
        "token": f"token_{user_doc['username']}_{int(time.time())}"
    }

@router.post("/login", summary="Login with username/email and password")
async def login(req: LoginRequest):
    db = get_db()
    users_col = db["users"]

    query_val = req.username_or_email.lower().strip()
    user_doc = users_col.find_one({
        "$or": [{"username": query_val}, {"email": query_val}]
    })

    if not user_doc or user_doc.get("password_hash") != hash_password(req.password):
        raise HTTPException(status_code=401, detail="Invalid username or password.")

    user_doc["_id"] = str(user_doc["_id"])
    del user_doc["password_hash"]

    return {
        "success": True,
        "message": "Login successful!",
        "user": user_doc,
        "token": f"token_{user_doc['username']}_{int(time.time())}"
    }

@router.get("/me", summary="Get profile of logged-in user")
async def get_current_user_profile(authorization: Optional[str] = Header(None)):
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    
    token = authorization.replace("Bearer ", "").strip()
    parts = token.split("_")
    if len(parts) < 2:
        raise HTTPException(status_code=401, detail="Invalid session token.")
    
    username = parts[1]
    db = get_db()
    user_doc = db["users"].find_one({"username": username})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found.")

    user_doc["_id"] = str(user_doc["_id"])
    del user_doc["password_hash"]
    return user_doc

@router.get("/users", summary="List all platform users")
async def list_users():
    db = get_db()
    users = list(db["users"].find({}, {"password_hash": 0}))
    for u in users:
        u["_id"] = str(u["_id"])
    return {"total": len(users), "users": users}
