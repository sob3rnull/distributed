import base64
import hashlib
import hmac
import json
import os
import time
from typing import Any, Dict, Optional

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field
from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError

router = APIRouter(prefix="/api/auth", tags=["Authentication & Users"])

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
AUTH_SECRET = os.getenv("AUTH_SECRET", "dev-secret-change-me")
mongo_client = MongoClient(MONGO_URI)
user_indexes_ready = False


def get_db():
    return mongo_client["auction_db"]


def ensure_user_indexes():
    global user_indexes_ready
    if user_indexes_ready:
        return
    users = get_db()["users"]
    users.create_index("username", unique=True)
    users.create_index("email", unique=True)
    user_indexes_ready = True


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def create_token(username: str) -> str:
    payload = {
        "username": username,
        "iat": int(time.time()),
    }
    raw_payload = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    encoded_payload = base64.urlsafe_b64encode(raw_payload).decode("ascii")
    signature = hmac.new(
        AUTH_SECRET.encode("utf-8"),
        encoded_payload.encode("ascii"),
        hashlib.sha256,
    ).hexdigest()
    return f"{encoded_payload}.{signature}"


def verify_token(token: str) -> str:
    try:
        encoded_payload, signature = token.split(".", 1)
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid session token.")

    expected_signature = hmac.new(
        AUTH_SECRET.encode("utf-8"),
        encoded_payload.encode("ascii"),
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(signature, expected_signature):
        raise HTTPException(status_code=401, detail="Invalid session token.")

    try:
        raw_payload = base64.urlsafe_b64decode(encoded_payload.encode("ascii"))
        payload = json.loads(raw_payload.decode("utf-8"))
        username = payload["username"]
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid session token.")

    if not isinstance(username, str) or not username:
        raise HTTPException(status_code=401, detail="Invalid session token.")
    return username


def bearer_token_from_header(authorization: Optional[str]) -> str:
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated.")

    scheme, _, value = authorization.partition(" ")
    if scheme.lower() != "bearer" or not value.strip():
        raise HTTPException(status_code=401, detail="Invalid authorization header.")
    return value.strip()


def public_user(user_doc: Dict[str, Any]) -> Dict[str, Any]:
    user = dict(user_doc)
    if "_id" in user:
        user["id"] = str(user.pop("_id"))
    user.pop("password_hash", None)
    return user


def get_current_user(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    token = bearer_token_from_header(authorization)
    username = verify_token(token)

    user_doc = get_db()["users"].find_one({"username": username})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found.")
    return public_user(user_doc)


def require_manager(authorization: Optional[str] = Header(None)) -> Dict[str, Any]:
    user = get_current_user(authorization)
    if user.get("role") != "MANAGER":
        raise HTTPException(status_code=403, detail="Managers only.")
    return user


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
    ensure_user_indexes()

    username = req.username.lower().strip()
    email = req.email.lower().strip()

    if users_col.find_one({"username": username}):
        raise HTTPException(status_code=400, detail="Username is already taken.")
    if users_col.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email is already registered.")

    role = req.role.upper()
    if role not in ["CUSTOMER", "MANAGER"]:
        role = "CUSTOMER"

    user_doc = {
        "username": username,
        "full_name": req.full_name,
        "email": email,
        "password_hash": hash_password(req.password),
        "role": role,
        "balance": 25000.0 if role == "CUSTOMER" else 0.0,
        "created_at": int(time.time() * 1000),
    }

    try:
        res = users_col.insert_one(user_doc)
    except DuplicateKeyError:
        raise HTTPException(status_code=400, detail="Username or email already exists.")

    user_doc["_id"] = res.inserted_id
    user = public_user(user_doc)

    return {
        "success": True,
        "message": f"Successfully registered as {role}!",
        "user": user,
        "token": create_token(user["username"]),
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

    user = public_user(user_doc)

    return {
        "success": True,
        "message": "Login successful!",
        "user": user,
        "token": create_token(user["username"]),
    }


@router.get("/me", summary="Get profile of logged-in user")
async def get_current_user_profile(authorization: Optional[str] = Header(None)):
    return get_current_user(authorization)


@router.get("/users", summary="List all platform users")
async def list_users():
    users = list(get_db()["users"].find({}, {"password_hash": 0}))
    return {"total": len(users), "users": [public_user(u) for u in users]}
