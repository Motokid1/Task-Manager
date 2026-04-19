from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import Base, engine
from app.routers import auth, tasks
from app.core.config import settings

# ----------------------------------------------------------
# IMPORTANT: Import models BEFORE create_all()
# ----------------------------------------------------------
from app.models import user, task  # noqa: F401

# ----------------------------------------------------------
# Create database tables
# ----------------------------------------------------------
Base.metadata.create_all(bind=engine)

# ----------------------------------------------------------
# Create FastAPI app
# ----------------------------------------------------------

# FastAPI() creates the main application instance.
app = FastAPI(
    title=settings.APP_NAME,
    description="""
## 📝 Task Manager API

Features:
- ✅ CRUD Operations
- 🔐 JWT Authentication
- 🗄️ SQLAlchemy ORM
- 📦 Pydantic Validation
- 🔗 Dependency Injection
""",
    version="1.0.0",
)

# ============================================================
# 🌐 CORS CONFIGURATION
# ============================================================

origins = [
    "http://localhost:3000",      # React / Vite
    "http://127.0.0.1:3000",
    "http://localhost:5173",      # Vite default
    "http://127.0.0.1:5173",
    "http://localhost:4200",      # Angular (optional)
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,        # Allowed frontend URLs
    allow_credentials=True,       # Allow cookies / auth headers
    allow_methods=["*"],          # Allow all HTTP methods
    allow_headers=["*"],          # Allow all headers
)

# ----------------------------------------------------------
# Include Routers
# ----------------------------------------------------------
app.include_router(auth.router)
app.include_router(tasks.router)

# ----------------------------------------------------------
# Root Endpoint
# ----------------------------------------------------------
@app.get("/", tags=["Root"])
def read_root():
    return {
        "message": "Welcome to Task Manager API 🚀",
        "docs": "/docs",
        "redoc": "/redoc",
    }