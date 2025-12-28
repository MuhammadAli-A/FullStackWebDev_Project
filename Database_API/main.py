# Import required modules
import dotenv
import os
from fastapi import FastAPI, HTTPException, status, Request
from fastapi.middleware.cors import CORSMiddleware
import jwt
from pymongo import MongoClient
import bcrypt
from pydantic import BaseModel

# Loading the environment variables
dotenv.load_dotenv()

# Initialize the FastAPI app
app = FastAPI()

# Define the allowed origins for CORS
origins = [
    "http://localhost:8080",
    "http://127.0.0.1:8080",
]

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security headers middleware
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Strict-Transport-Security"] = "max-age=31536000"
    return response

# Connect to MongoDB
try:
    mongo_uri = os.environ.get('MONGODB_URI', 'mongodb://localhost:27017/')
    client = MongoClient(mongo_uri)
    db = client[os.environ.get('MONGODB_DB', 'voter_db')]
    voters_collection = db['voters']
    print("Connected to MongoDB successfully!")
except Exception as err:
    print(f"MongoDB connection error: {err}")

# Pydantic models for request validation
class RegisterWallet(BaseModel):
    voter_id: str
    ethereum_address: str

# Define the authentication middleware
async def authenticate(request: Request):
    try:
        auth_header = request.headers.get('authorization')
        if not auth_header:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authorization header missing"
            )
        
        api_key = auth_header.replace("Bearer ", "")
        # Verify JWT token
        try:
            decoded = jwt.decode(api_key, os.environ['SECRET_KEY'], algorithms=['HS256'])
            voter = voters_collection.find_one({"voter_id": decoded['voter_id']})
            if not voter:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid token"
                )
        except jwt.InvalidTokenError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token"
            )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Forbidden"
        )

# Define the POST endpoint for login
@app.get("/login")
async def login(voter_id: str, password: str):
    role = await get_role(voter_id, password)

    # Assuming authentication is successful, generate a token
    token = jwt.encode({'password': password, 'voter_id': voter_id, 'role': role}, os.environ['SECRET_KEY'], algorithm='HS256')

    return {'token': token, 'role': role}

# Replace 'admin' with the actual role based on authentication
async def get_role(voter_id, password):
    try:
        voter = voters_collection.find_one({"voter_id": voter_id})
        if not voter:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid voter id or password"
            )
        
        # Check if password is hashed (new format) or plain text (legacy)
        stored_password = voter.get('password')
        
        # If password is bytes (hashed), verify with bcrypt
        if isinstance(stored_password, bytes):
            if bcrypt.checkpw(password.encode('utf-8'), stored_password):
                return voter['role']
            else:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid voter id or password"
                )
        else:
            # Legacy plain text comparison (for backward compatibility)
            # WARNING: This should be removed after migration
            if stored_password == password:
                # Auto-migrate to hashed password
                hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
                voters_collection.update_one(
                    {"voter_id": voter_id},
                    {"$set": {"password": hashed}}
                )
                return voter['role']
            else:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid voter id or password"
                )
    except HTTPException:
        raise
    except Exception as err:
        print(f"Authentication error: {err}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Authentication error"
        )

# Wallet registration endpoint
@app.post("/register-wallet")
async def register_wallet(data: RegisterWallet, request: Request):
    await authenticate(request)
    
    try:
        # Check if voter exists
        existing = voters_collection.find_one({"voter_id": data.voter_id})
        if not existing:
            raise HTTPException(status_code=404, detail="Voter not found")
        
        # Normalize address to lowercase
        normalized_address = data.ethereum_address.lower()
        
        # Check if address already used by another voter
        address_used = voters_collection.find_one({
            "ethereum_address": normalized_address,
            "voter_id": {"$ne": data.voter_id}
        })
        if address_used:
            raise HTTPException(
                status_code=400, 
                detail="This wallet address is already registered to another voter"
            )
        
        # Link address to voter
        voters_collection.update_one(
            {"voter_id": data.voter_id},
            {"$set": {"ethereum_address": normalized_address}}
        )
        
        return {"message": "Wallet registered successfully", "address": normalized_address}
    except HTTPException:
        raise
    except Exception as err:
        print(f"Wallet registration error: {err}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Wallet registration failed"
        )

# Verify wallet registration
@app.get("/verify-wallet")
async def verify_wallet(voter_id: str, ethereum_address: str):
    try:
        normalized_address = ethereum_address.lower()
        voter = voters_collection.find_one({
            "voter_id": voter_id,
            "ethereum_address": normalized_address
        })
        
        if voter:
            return {"verified": True, "voter_id": voter_id}
        else:
            # Check if voter exists but wallet not registered
            voter_exists = voters_collection.find_one({"voter_id": voter_id})
            if voter_exists and not voter_exists.get('ethereum_address'):
                raise HTTPException(
                    status_code=403, 
                    detail="Wallet not registered. Please register your wallet first."
                )
            else:
                raise HTTPException(
                    status_code=403, 
                    detail="Wallet address does not match registered voter"
                )
    except HTTPException:
        raise
    except Exception as err:
        print(f"Wallet verification error: {err}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Wallet verification failed"
        )

# Get wallet registration status
@app.get("/wallet-status")
async def wallet_status(request: Request):
    await authenticate(request)
    
    try:
        # Extract voter_id from token
        auth_header = request.headers.get('authorization')
        token = auth_header.replace("Bearer ", "")
        decoded = jwt.decode(token, os.environ['SECRET_KEY'], algorithms=['HS256'])
        
        voter = voters_collection.find_one({"voter_id": decoded['voter_id']})
        if not voter:
            raise HTTPException(status_code=404, detail="Voter not found")
        
        has_wallet = bool(voter.get('ethereum_address'))
        
        return {
            "voter_id": voter['voter_id'],
            "wallet_registered": has_wallet,
            "ethereum_address": voter.get('ethereum_address') if has_wallet else None
        }
    except HTTPException:
        raise
    except Exception as err:
        print(f"Wallet status error: {err}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get wallet status"
        )
