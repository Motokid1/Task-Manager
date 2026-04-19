# Task Manager API — Complete Documentation

> A beginner-friendly guide covering every file, every line, and every concept in the project.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Project Structure](#2-project-structure)
3. [How a Request Flows Through the App](#3-how-a-request-flows-through-the-app)
4. [Theoretical Concepts](#4-theoretical-concepts)
5. [main.py — The Entry Point](#5-mainpy--the-entry-point)
6. [app/core/config.py — Settings](#6-appccoreconfigpy--settings)
7. [app/core/database.py — Database Setup](#7-appcoredatabasepy--database-setup)
8. [app/core/security.py — Passwords & JWT](#8-appcoresecuritypy--passwords--jwt)
9. [app/models/user.py — User Table](#9-appmodelsuserpy--user-table)
10. [app/models/task.py — Task Table](#10-appmodelstaskpy--task-table)
11. [app/schemas/user.py — User Schemas](#11-appschemasuserpy--user-schemas)
12. [app/schemas/task.py — Task Schemas](#12-appschemasstaskpy--task-schemas)
13. [app/dependencies/auth.py — Auth Guard](#13-appdependenciesauthpy--auth-guard)
14. [app/routers/auth.py — Auth Endpoints](#14-approutersauthpy--auth-endpoints)
15. [app/routers/tasks.py — Task CRUD Endpoints](#15-approuterstaskspy--task-crud-endpoints)
16. [HTTP Status Codes Reference](#16-http-status-codes-reference)
17. [End-to-End Request Walkthrough](#17-end-to-end-request-walkthrough)
18. [Common Errors & Fixes](#18-common-errors--fixes)

---

## 1. Project Overview

This is a **REST API** (Application Programming Interface) built with **FastAPI**. It allows a frontend application (or tools like Postman) to:

- Register and login users securely
- Create, read, update, and delete tasks
- Protect task data so only the owner can access it

### What is an API?

An API is a contract between a server and a client. The client sends an **HTTP request** (like "give me all tasks") and the server responds with **data** (usually JSON). Neither side cares how the other is built internally — they only care about the format of the messages.

```
Client (Browser / Postman)          Server (FastAPI)
        │                                   │
        │  POST /auth/login                 │
        │  {"username": "ali", ...}  ──────►│
        │                                   │  1. Validate data
        │                                   │  2. Check password
        │                                   │  3. Create JWT token
        │◄────────────────────────────────  │
        │  {"access_token": "eyJ..."}       │
```

---

## 2. Project Structure

```
task_manager_api/
│
├── main.py                     ← App starts here. Creates FastAPI instance.
│
├── requirements.txt            ← All Python packages the project needs
├── .env.example                ← Template for secret environment variables
│
└── app/
    ├── core/
    │   ├── config.py           ← App settings (secret key, DB URL, etc.)
    │   ├── database.py         ← SQLAlchemy engine, session, get_db()
    │   └── security.py         ← Password hashing, JWT create/decode
    │
    ├── models/
    │   ├── user.py             ← "users" database table definition
    │   └── task.py             ← "tasks" database table definition
    │
    ├── schemas/
    │   ├── user.py             ← Pydantic: what user data looks like in API
    │   └── task.py             ← Pydantic: what task data looks like in API
    │
    ├── dependencies/
    │   └── auth.py             ← get_current_user() — reusable auth check
    │
    └── routers/
        ├── auth.py             ← /auth/register, /auth/login, /auth/me
        └── tasks.py            ← /tasks CRUD endpoints
```

### Why this structure?

Each folder has a **single responsibility**:

| Folder          | Responsibility                                        |
| --------------- | ----------------------------------------------------- |
| `core/`         | Infrastructure — config, database, security utilities |
| `models/`       | What the database looks like                          |
| `schemas/`      | What the API request/response looks like              |
| `dependencies/` | Reusable logic injected into endpoints                |
| `routers/`      | The actual API endpoints                              |

This is called **Separation of Concerns** — keeping different types of logic in different places so the codebase is easy to navigate and modify.

---

## 3. How a Request Flows Through the App

When a user hits `POST /tasks/` to create a task, here is the exact order of execution:

```
HTTP Request arrives
        │
        ▼
   main.py (FastAPI app receives it)
        │
        ▼
   app/routers/tasks.py  (router matches the route)
        │
        ▼
   FastAPI runs Dependencies first:
   ┌──────────────────────────────────┐
   │  get_db()       → DB session    │
   │  get_current_user() → User obj  │
   └──────────────────────────────────┘
        │
        ▼
   Pydantic validates request body (TaskCreate schema)
        │
        ▼
   Endpoint function runs (create_task)
        │
        ▼
   SQLAlchemy writes to database
        │
        ▼
   Pydantic serializes response (TaskResponse schema)
        │
        ▼
HTTP Response sent back to client
```

---

## 4. Theoretical Concepts

Before reading the code, understand these key ideas.

---

### 4.1 REST (Representational State Transfer)

REST is a set of conventions for building APIs. Key rules:

- **Resources** are nouns, not verbs. Use `/tasks`, not `/getTasks`
- **HTTP methods** describe what you do to the resource:

| Method   | Action         | Example                               |
| -------- | -------------- | ------------------------------------- |
| `GET`    | Read           | `GET /tasks/` — list all tasks        |
| `POST`   | Create         | `POST /tasks/` — create a task        |
| `PATCH`  | Partial update | `PATCH /tasks/1` — update some fields |
| `PUT`    | Full replace   | `PUT /tasks/1` — replace entire task  |
| `DELETE` | Delete         | `DELETE /tasks/1` — remove a task     |

- **Stateless** — each request must be self-contained. The server doesn't remember you between requests. That's why we send a token with every request.

---

### 4.2 HTTP Status Codes

Every response has a numeric status code:

| Code  | Meaning               | When Used                      |
| ----- | --------------------- | ------------------------------ |
| `200` | OK                    | Successful GET, PATCH          |
| `201` | Created               | Successful POST (new resource) |
| `204` | No Content            | Successful DELETE              |
| `400` | Bad Request           | Invalid data sent              |
| `401` | Unauthorized          | Not logged in / bad token      |
| `403` | Forbidden             | Logged in but not allowed      |
| `404` | Not Found             | Resource doesn't exist         |
| `422` | Unprocessable Entity  | Pydantic validation failed     |
| `500` | Internal Server Error | Bug in server code             |

---

### 4.3 JSON (JavaScript Object Notation)

The format used to send and receive data. It looks like a Python dictionary:

```json
{
  "id": 1,
  "title": "Buy groceries",
  "completed": false,
  "priority": "high"
}
```

FastAPI automatically converts Python dictionaries and Pydantic objects to JSON.

---

### 4.4 ORM — Object-Relational Mapping

A database stores data in **tables** (rows and columns), but Python works with **objects** (classes and attributes). An ORM bridges this gap.

Without ORM — raw SQL:

```sql
INSERT INTO tasks (title, priority, owner_id)
VALUES ('Buy groceries', 'high', 1);
```

With ORM (SQLAlchemy):

```python
task = Task(title="Buy groceries", priority="high", owner_id=1)
db.add(task)
db.commit()
```

Both do the same thing. The ORM is safer (prevents SQL injection) and more Pythonic.

---

### 4.5 JWT — JSON Web Tokens

JWT is a way to prove identity without storing session data on the server. A JWT has three parts separated by dots:

```
eyJhbGciOiJIUzI1NiJ9  .  eyJzdWIiOiJhbGkifQ  .  SflKxwRJSMeKKF2QT4fw
      HEADER                    PAYLOAD               SIGNATURE
```

- **Header** — algorithm used (HS256)
- **Payload** — the data (e.g., `{"sub": "ali", "exp": 1710000000}`)
- **Signature** — proves the token hasn't been tampered with

The server signs the token with a `SECRET_KEY`. Anyone can read the payload, but only the server can create a valid signature. If someone edits the payload, the signature breaks and the server rejects it.

**Flow:**

```
1. User logs in with password
2. Server verifies password → creates JWT → sends to client
3. Client stores token (localStorage)
4. Client sends token in every request header:
   Authorization: Bearer eyJhbGci...
5. Server decodes token → trusts the identity → processes request
```

---

### 4.6 Bcrypt — Password Hashing

Passwords must **never** be stored as plain text. If the database leaks, users are exposed.

**Hashing** converts a password into an irreversible string:

```
"secret123"  →  "$2b$12$K9eNjHj3UNFSzDcE..."
```

Key properties of bcrypt:

- **One-way**: You cannot reverse a hash back to the original password
- **Salted**: A random "salt" is added before hashing, so the same password always produces a different hash — prevents rainbow table attacks
- **Slow by design**: bcrypt is intentionally slow (configurable rounds), making brute-force attacks expensive

**Verification** works by hashing the attempt and comparing:

```python
bcrypt.checkpw("secret123".encode(), stored_hash.encode())
# → True if match, False if not
```

---

### 4.7 Dependency Injection

Instead of repeating the same setup code (getting a DB session, checking the token) in every endpoint, FastAPI lets you declare **dependencies** — functions that run before the endpoint and pass their result in.

```python
# Without dependency injection — repeated in every endpoint:
def get_tasks(token: str = Header(...)):
    username = decode_token(token)
    user = db.query(User).filter(...).first()
    ...

# With dependency injection — write once, use everywhere:
def get_tasks(current_user: User = Depends(get_current_user)):
    ...  # current_user is already resolved
```

FastAPI resolves the full dependency tree automatically, including nested dependencies.

---

### 4.8 Pydantic — Data Validation

Pydantic validates data at the Python level using type annotations. If the data doesn't match the schema, FastAPI returns a `422` error automatically — you don't write any manual validation.

```python
class TaskCreate(BaseModel):
    title: str          # Required, must be a string
    priority: Priority  # Must be one of: "low", "medium", "high"
    description: str | None = None  # Optional
```

If a client sends `{"title": 123}` — Pydantic coerces `123` to `"123"`.  
If a client sends `{"priority": "urgent"}` — Pydantic rejects it (not in enum).

---

### 4.9 SQLAlchemy Sessions

A **session** is a unit of work with the database. Think of it like a shopping basket — you add items (db.add), then checkout (db.commit), or abandon the basket (db.rollback).

```
db = SessionLocal()   # Open connection
db.add(task)          # Stage changes (not saved yet)
db.commit()           # Write to database permanently
db.refresh(task)      # Re-read from DB (gets auto-generated id)
db.close()            # Release connection back to pool
```

Each HTTP request gets its own session via `get_db()`, and it's always closed when the request is done — even if an error occurs.

---

## 5. main.py — The Entry Point

```python
from fastapi import FastAPI
from app.core.database import Base, engine
from app.routers import auth, tasks
from app.core.config import settings
from app.models import user, task  # noqa: F401
```

### What is happening here?

`from fastapi import FastAPI` — imports the FastAPI class. This is the framework itself.

`from app.core.database import Base, engine` — imports the SQLAlchemy base class (which knows about all tables) and the database engine (the connection).

`from app.models import user, task` — **Critical import.** SQLAlchemy only knows about a table if its model class has been imported at least once. Importing these modules causes Python to execute them, which registers `User` and `Task` with `Base`. Without this line, `create_all()` creates an empty database.

```python
Base.metadata.create_all(bind=engine)
```

This tells SQLAlchemy: "Look at all models registered with Base, and create their tables in the database if they don't exist yet." It's safe to call on every startup — it won't recreate existing tables.

```python
app = FastAPI(
    title=settings.APP_NAME,
    description="...",
    version="1.0.0",
)
```

Creates the application instance. The `title`, `description`, and `version` appear in the auto-generated `/docs` page (Swagger UI).

```python
app.include_router(auth.router)
app.include_router(tasks.router)
```

Attaches the routers to the app. Each router was created with a `prefix`, so:

- `auth.router` with `prefix="/auth"` → all its routes become `/auth/...`
- `tasks.router` with `prefix="/tasks"` → all its routes become `/tasks/...`

```python
@app.get("/", tags=["Root"])
def read_root():
    return {"message": "Welcome to Task Manager API 🚀"}
```

A simple route. `@app.get("/")` means: "when someone sends a GET request to `/`, call this function." The return value (a dict) is automatically converted to JSON.

---

## 6. app/core/config.py — Settings

```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "Task Manager API"
    DATABASE_URL: str = "sqlite:///./taskmanager.db"
    SECRET_KEY: str = "supersecretkey-change-this-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    class Config:
        env_file = ".env"

settings = Settings()
```

### Key Concepts

**`BaseSettings`** — Pydantic's special class for configuration. It reads values from:

1. Environment variables (highest priority)
2. A `.env` file
3. The defaults defined in the class

This means you can override `SECRET_KEY` in production by setting an environment variable `SECRET_KEY=myrealkey` without changing any code.

**`DATABASE_URL`** — SQLAlchemy connection string. Format: `dialect://path`

- SQLite: `sqlite:///./taskmanager.db` (file in current directory)
- PostgreSQL: `postgresql://user:password@localhost/dbname`
- MySQL: `mysql://user:password@localhost/dbname`

**`SECRET_KEY`** — The secret used to sign JWT tokens. If this leaks, anyone can forge tokens. Always change this in production. Use a long random string like:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

**`ALGORITHM: str = "HS256"`** — HMAC with SHA-256. This is a symmetric algorithm — the same key is used to sign and verify tokens.

**`settings = Settings()`** — Creates one shared instance. All files import this same object, so settings are consistent across the app.

---

## 7. app/core/database.py — Database Setup

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from app.core.config import settings

engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False},
)
```

### `create_engine()`

The engine is the core interface to the database. It manages a **connection pool** — a set of pre-opened connections that are reused across requests, making the app efficient.

`connect_args={"check_same_thread": False}` — SQLite was designed for single-threaded use. FastAPI is async and uses multiple threads. This argument disables SQLite's thread safety check so it works correctly with FastAPI.

This argument is **only needed for SQLite**. Remove it when switching to PostgreSQL.

```python
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)
```

**`sessionmaker`** — A factory (a class that makes other objects). Every call to `SessionLocal()` creates a brand new `Session` object.

**`autocommit=False`** — Changes are not saved automatically. You must explicitly call `db.commit()`. This gives you control — if something goes wrong midway, you can rollback.

**`autoflush=False`** — SQLAlchemy won't automatically sync pending changes to the DB before a query. Manual control is cleaner for beginners.

```python
class Base(DeclarativeBase):
    pass
```

All SQLAlchemy models inherit from `Base`. This is how SQLAlchemy knows which classes represent database tables. When you call `Base.metadata.create_all()`, it creates tables for every class that inherits from `Base`.

```python
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

**`get_db()`** is a **generator function** (notice `yield` instead of `return`).

When FastAPI calls this as a dependency:

1. `db = SessionLocal()` — opens a new session
2. `yield db` — pauses and hands the session to the endpoint
3. The endpoint runs (using db)
4. Control returns here after the endpoint finishes
5. `db.close()` — always runs, even if an error occurred (because it's in `finally`)

This pattern is called a **context manager** — it guarantees cleanup happens.

---

## 8. app/core/security.py — Passwords & JWT

### Password Hashing

```python
import bcrypt

def hash_password(plain_password: str) -> str:
    password_bytes = plain_password.encode("utf-8")[:72]
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password_bytes, salt)
    return hashed.decode("utf-8")
```

**Step by step:**

1. `plain_password.encode("utf-8")` — converts the string to bytes. bcrypt works on bytes, not strings.
2. `[:72]` — truncates to 72 bytes. bcrypt has a hard limit of 72 bytes. Characters beyond this are ignored, which could cause security issues if not handled explicitly.
3. `bcrypt.gensalt()` — generates a random salt. A salt is random data mixed into the password before hashing, ensuring that two users with the same password get different hashes.
4. `bcrypt.hashpw(password_bytes, salt)` — performs the actual hashing. Returns bytes.
5. `.decode("utf-8")` — converts bytes back to string for storage in the database.

**Example:**

```
Input:   "secret123"
Salt:    "$2b$12$K9eNjHj3UNFSz..." (random)
Output:  "$2b$12$K9eNjHj3UNFSzDcE.xvfYeNHr..."
```

```python
def verify_password(plain_password: str, hashed_password: str) -> bool:
    password_bytes = plain_password.encode("utf-8")[:72]
    hashed_bytes = hashed_password.encode("utf-8")
    return bcrypt.checkpw(password_bytes, hashed_bytes)
```

`bcrypt.checkpw()` re-hashes the plain password with the salt that's embedded in the stored hash, then compares. Returns `True` or `False`.

---

### JWT Token Creation

```python
from jose import JWTError, jwt

def create_access_token(data: dict) -> str:
    to_encode = data.copy()

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    to_encode.update({"exp": expire})

    token = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return token
```

**Step by step:**

1. `data.copy()` — we copy the dict so we don't mutate the original.
2. `datetime.now(timezone.utc)` — current time in UTC (always use UTC for consistency across time zones).
3. `timedelta(minutes=30)` — adds 30 minutes to the current time. This is the expiry.
4. `to_encode.update({"exp": expire})` — adds the expiry time to the payload. JWT libraries automatically check `"exp"` when decoding.
5. `jwt.encode(...)` — signs the payload with the SECRET_KEY using HS256 and returns a compact string like `eyJhbG...`

**What the payload looks like:**

```json
{
  "sub": "ali",
  "exp": 1710000000
}
```

`"sub"` (subject) is the standard JWT claim for identifying the user. `"exp"` is the expiry timestamp.

---

### JWT Token Decoding

```python
def decode_access_token(token: str) -> str | None:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username: str = payload.get("sub")
        return username
    except JWTError:
        return None
```

`jwt.decode()` does three things automatically:

1. Verifies the signature (was it signed with our SECRET_KEY?)
2. Checks the expiry (`"exp"` — is the token still valid?)
3. Returns the payload dict

If any check fails, it raises `JWTError`, which we catch and return `None`. The caller then knows the token is invalid.

---

## 9. app/models/user.py — User Table

```python
from sqlalchemy import Integer, String, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base

class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    username: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    email: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    tasks: Mapped[list["Task"]] = relationship("Task", back_populates="owner")
```

### Key Concepts

**`class User(Base)`** — inheriting from `Base` tells SQLAlchemy this class maps to a database table.

**`__tablename__ = "users"`** — the actual table name in the database. By convention, table names are lowercase and plural.

**`Mapped[int]`** — Python type hint telling SQLAlchemy (and your IDE) what type this column holds. This is the modern SQLAlchemy 2.0 syntax.

**`mapped_column()`** — configures the column. Options used:

| Option             | Meaning                                                    |
| ------------------ | ---------------------------------------------------------- |
| `primary_key=True` | This column uniquely identifies each row. Auto-increments. |
| `index=True`       | Creates a database index for faster lookups                |
| `unique=True`      | No two rows can have the same value                        |
| `nullable=False`   | This column cannot be empty (SQL `NOT NULL`)               |
| `default=True`     | Default value if not provided                              |

**`relationship("Task", back_populates="owner")`** — defines a Python-level link between `User` and `Task`. This doesn't add a column — it lets you do:

```python
user.tasks        # → list of all Task objects belonging to this user
task.owner        # → the User object who owns this task
```

SQLAlchemy handles the JOIN query automatically behind the scenes.

---

## 10. app/models/task.py — Task Table

```python
import enum
from sqlalchemy import Integer, String, Boolean, ForeignKey, Enum as SAEnum

class Priority(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"

class Task(Base):
    __tablename__ = "tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(String(500), nullable=True)
    completed: Mapped[bool] = mapped_column(Boolean, default=False)
    priority: Mapped[Priority] = mapped_column(SAEnum(Priority), default=Priority.medium)

    owner_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"))
    owner: Mapped["User"] = relationship("User", back_populates="tasks")
```

### Key Concepts

**`class Priority(str, enum.Enum)`** — an Enum restricts a field to a fixed set of allowed values. Inheriting from both `str` and `enum.Enum` means each value is both a string and an enum member. This makes it work seamlessly with Pydantic and SQLAlchemy.

```python
Priority.low    # → "low"
Priority.high   # → "high"
```

**`String(100)`** — limits the column to 100 characters. SQLAlchemy enforces this at the database level.

**`ForeignKey("users.id")`** — creates a relationship between tables. `owner_id` in the `tasks` table must match an `id` in the `users` table. This is how relational databases link data.

```
users table              tasks table
┌────┬──────────┐        ┌────┬──────────────┬──────────┐
│ id │ username │        │ id │ title        │ owner_id │
├────┼──────────┤        ├────┼──────────────┼──────────┤
│  1 │ ali      │◄───────│  1 │ Buy groceries│    1     │
│  2 │ bob      │        │  2 │ Read a book  │    1     │
└────┴──────────┘        │  3 │ Walk the dog │    2     │
                         └────┴──────────────┴──────────┘
```

---

## 11. app/schemas/user.py — User Schemas

```python
from pydantic import BaseModel, EmailStr

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    is_active: bool
    model_config = {"from_attributes": True}

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
```

### Models vs Schemas — The Key Difference

This is one of the most important concepts to understand:

|          | SQLAlchemy Model                        | Pydantic Schema                      |
| -------- | --------------------------------------- | ------------------------------------ |
| Purpose  | Define database table structure         | Define API request/response shape    |
| Lives in | `app/models/`                           | `app/schemas/`                       |
| Used for | Reading/writing to DB                   | Validating input, serializing output |
| Contains | All columns including `hashed_password` | Only what's appropriate to expose    |

Notice that `UserResponse` does **not** include `password` or `hashed_password`. This is intentional — you should never expose password data in API responses.

**`EmailStr`** — a special Pydantic type that validates the string is a properly formatted email address. If you send `"notanemail"`, Pydantic rejects it with a 422 error.

**`model_config = {"from_attributes": True}`** — tells Pydantic it can read attributes from a SQLAlchemy model object (not just a dict). Without this, Pydantic would fail when you try to return a SQLAlchemy `User` object as a `UserResponse`.

**`token_type: str = "bearer"`** — the `= "bearer"` means this field has a default value. The client doesn't need to send it — Pydantic fills it in automatically.

---

## 12. app/schemas/task.py — Task Schemas

```python
class TaskCreate(BaseModel):
    title: str
    description: str | None = None
    priority: Priority = Priority.medium

class TaskUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    completed: bool | None = None
    priority: Priority | None = None

class TaskResponse(BaseModel):
    id: int
    title: str
    description: str | None
    completed: bool
    priority: Priority
    owner_id: int
    model_config = {"from_attributes": True}
```

### Three Schemas for One Resource — Why?

| Schema         | When Used                     | Fields                                 |
| -------------- | ----------------------------- | -------------------------------------- |
| `TaskCreate`   | Client creates a task (POST)  | Only what the user provides            |
| `TaskUpdate`   | Client updates a task (PATCH) | All optional — update only what's sent |
| `TaskResponse` | Server returns a task         | Full data including `id`, `owner_id`   |

This pattern is called the **DTO pattern** (Data Transfer Object) — different shapes of data for different operations.

**`str | None = None`** — Python union type. This means the field can be either a `str` or `None`, and defaults to `None`. This makes the field completely optional.

**`TaskUpdate` — all fields optional:** When updating a task, the client might only want to change the title, not the description or priority. Making all fields `None` by default means the client sends only what changed:

```json
{ "completed": true }
```

And the server only updates `completed`, leaving `title`, `description`, and `priority` unchanged.

---

## 13. app/dependencies/auth.py — Auth Guard

```python
from fastapi.security import OAuth2PasswordBearer

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    username = decode_access_token(token)
    if username is None:
        raise credentials_exception

    user = db.query(User).filter(User.username == username).first()
    if user is None:
        raise credentials_exception

    return user
```

### Key Concepts

**`OAuth2PasswordBearer`** — a FastAPI utility that:

1. Tells Swagger UI to show a login form and an "Authorize" button
2. Automatically extracts the Bearer token from the `Authorization` header of incoming requests
3. Passes the token as a string to the function

`tokenUrl="/auth/login"` — tells Swagger where to send credentials to get a token.

**`Depends(oauth2_scheme)`** — FastAPI calls `oauth2_scheme(request)` automatically, extracts the token from `Authorization: Bearer <token>`, and passes it as the `token` parameter.

**The function's job:**

```
token (string)
    ↓
decode_access_token(token)  →  "ali"  (or None if invalid)
    ↓
db.query(User).filter(User.username == "ali").first()  →  User object
    ↓
return User object (injected into the endpoint)
```

**`raise HTTPException(...)`** — immediately stops execution and returns an error response. The endpoint function never runs.

**`headers={"WWW-Authenticate": "Bearer"}`** — the HTTP standard says a 401 response should include this header to tell the client what authentication scheme to use.

**`db.query(User).filter(User.username == username).first()`** — translates to:

```sql
SELECT * FROM users WHERE username = 'ali' LIMIT 1;
```

`.first()` returns the first result or `None` if no row matches.

---

## 14. app/routers/auth.py — Auth Endpoints

### APIRouter

```python
router = APIRouter(prefix="/auth", tags=["Authentication"])
```

**`prefix="/auth"`** — all routes defined in this router automatically get `/auth` prepended. So `@router.post("/register")` becomes `POST /auth/register`.

**`tags=["Authentication"]`** — groups these endpoints under "Authentication" in the Swagger docs at `/docs`.

---

### POST /auth/register

```python
@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
```

**`response_model=UserResponse`** — FastAPI will:

1. Take whatever the function returns (a SQLAlchemy `User` object)
2. Pass it through `UserResponse` schema
3. Only include fields defined in `UserResponse` (no password!)
4. Convert it to JSON

**`status_code=status.HTTP_201_CREATED`** — sets the response status to 201 instead of the default 200. 201 means "a new resource was created."

**`user_data: UserCreate`** — FastAPI reads the JSON body of the request and validates it against `UserCreate`. If validation fails, it returns 422 automatically.

```python
existing_user = db.query(User).filter(User.username == user_data.username).first()
if existing_user:
    raise HTTPException(status_code=400, detail="Username already registered")
```

Checks for uniqueness before attempting to insert. If we didn't check and just inserted, the database would raise an `IntegrityError` (because of the `unique=True` constraint), which would be a 500 error. Checking first lets us return a proper 400 with a clear message.

```python
new_user = User(
    username=user_data.username,
    email=user_data.email,
    hashed_password=hash_password(user_data.password),
)
db.add(new_user)
db.commit()
db.refresh(new_user)
return new_user
```

1. Create a `User` object (not saved yet)
2. `db.add(new_user)` — stages it (like `git add`)
3. `db.commit()` — saves to database (like `git commit`)
4. `db.refresh(new_user)` — re-reads from DB to get the auto-generated `id`
5. Return the user — FastAPI runs it through `UserResponse` schema

---

### POST /auth/login

```python
@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
```

**`OAuth2PasswordRequestForm`** — unlike most endpoints that accept JSON, login accepts **form data** (content-type: `application/x-www-form-urlencoded`). This is the OAuth2 standard. The form must have `username` and `password` fields.

This is why the frontend sends login data as `URLSearchParams`, not JSON.

```python
user = db.query(User).filter(User.username == form_data.username).first()

if not user or not verify_password(form_data.password, user.hashed_password):
    raise HTTPException(status_code=401, detail="Invalid username or password")
```

**Security note:** We give the same error message whether the username doesn't exist or the password is wrong. This is intentional — telling attackers "username not found" helps them enumerate valid usernames.

```python
token = create_access_token(data={"sub": user.username})
return {"access_token": token, "token_type": "bearer"}
```

Creates and returns the JWT. The client stores this and sends it with every future request.

---

## 15. app/routers/tasks.py — Task CRUD Endpoints

### POST /tasks/ — Create

```python
@router.post("/", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    task_data: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    new_task = Task(
        title=task_data.title,
        description=task_data.description,
        priority=task_data.priority,
        owner_id=current_user.id,
    )
    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    return new_task
```

**`current_user: User = Depends(get_current_user)`** — this single line does everything: reads the token, validates it, looks up the user in the DB, and provides the `User` object. If the token is missing or invalid, the endpoint never runs.

**`owner_id=current_user.id`** — the task is automatically linked to the logged-in user. The client doesn't send an `owner_id` — the server determines it from the token. This prevents users from creating tasks on behalf of others.

---

### GET /tasks/ — List with Filtering and Pagination

```python
@router.get("/", response_model=list[TaskResponse])
def get_tasks(
    completed: bool | None = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
```

**Query Parameters** — these come from the URL, not the body:

```
GET /tasks/?completed=false&skip=0&limit=20
```

**`Query(default=None)`** — makes the parameter optional. If not provided, it's `None`.

**`ge=0`** — "greater than or equal to 0". `Query()` supports built-in validation:

- `ge` — greater than or equal
- `le` — less than or equal
- `gt` — greater than
- `lt` — less than

```python
query = db.query(Task).filter(Task.owner_id == current_user.id)

if completed is not None:
    query = query.filter(Task.completed == completed)

tasks = query.offset(skip).limit(limit).all()
```

**Building queries dynamically:**

1. Start with a base query (only this user's tasks)
2. Conditionally add more filters
3. Apply pagination at the end

**`.offset(skip).limit(limit)`** — pagination in SQL:

- `OFFSET 0 LIMIT 10` → first page (tasks 1–10)
- `OFFSET 10 LIMIT 10` → second page (tasks 11–20)
- `OFFSET 20 LIMIT 10` → third page (tasks 21–30)

---

### PATCH /tasks/{task_id} — Partial Update

```python
@router.patch("/{task_id}", response_model=TaskResponse)
def update_task(task_id: int, task_data: TaskUpdate, ...):
    task = db.query(Task).filter(
        Task.id == task_id,
        Task.owner_id == current_user.id,
    ).first()

    if not task:
        raise HTTPException(status_code=404, ...)

    update_data = task_data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)
    return task
```

**`{task_id}` — path parameter.** The `{task_id}` in the route string becomes an argument `task_id: int`. FastAPI extracts it from the URL:

```
PATCH /tasks/42  →  task_id = 42
```

**`.filter(Task.id == task_id, Task.owner_id == current_user.id)`** — two filters in one query. This ensures you can only update your own tasks. If you try to update task ID 5 which belongs to another user, the query returns `None` and you get a 404.

**`model_dump(exclude_unset=True)`** — returns only the fields the client actually sent. If the client sent `{"completed": true}`, this returns `{"completed": True}` — not `{"completed": True, "title": None, "description": None, "priority": None}`. This prevents accidentally overwriting fields with `None`.

**`setattr(task, field, value)`** — Python's built-in for setting an attribute by name dynamically:

```python
setattr(task, "completed", True)
# is the same as:
task.completed = True
```

Using a loop means we don't need a separate `if` for each field.

---

### DELETE /tasks/{task_id} — Delete

```python
@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: int, db: Session = Depends(get_db), ...):
    ...
    db.delete(task)
    db.commit()
    # No return value
```

**`HTTP_204_NO_CONTENT`** — the standard response for a successful delete. 204 means "it worked and there's nothing to return." The response body is empty.

**`db.delete(task)`** — marks the object for deletion. The actual DELETE SQL runs on `db.commit()`.

---

## 16. HTTP Status Codes Reference

A complete reference for codes used in this project:

| Code                       | Name              | Used When                             |
| -------------------------- | ----------------- | ------------------------------------- |
| `200 OK`                   | Success           | Default for GET, PATCH                |
| `201 Created`              | Resource created  | POST /auth/register, POST /tasks/     |
| `204 No Content`           | Success, no body  | DELETE /tasks/{id}                    |
| `400 Bad Request`          | Client error      | Username already taken                |
| `401 Unauthorized`         | Auth required     | No token / bad token / wrong password |
| `404 Not Found`            | Resource missing  | Task ID doesn't exist or isn't yours  |
| `422 Unprocessable Entity` | Validation failed | Missing required field, wrong type    |

---

## 17. End-to-End Request Walkthrough

### Scenario: User logs in and creates a task

#### Step 1 — Login

**Request:**

```
POST /auth/login
Content-Type: application/x-www-form-urlencoded

username=ali&password=secret123
```

**What happens:**

1. FastAPI routes to `login()` in `auth.py`
2. `OAuth2PasswordRequestForm` extracts `username` and `password`
3. `db.query(User).filter(User.username == "ali").first()` → finds User
4. `verify_password("secret123", "$2b$12$...stored_hash...")` → `True`
5. `create_access_token({"sub": "ali"})` → `"eyJhbGci..."`
6. Returns `{"access_token": "eyJhbGci...", "token_type": "bearer"}`

**Response:**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhbGkiLCJleHAiOjE3...}",
  "token_type": "bearer"
}
```

---

#### Step 2 — Create a Task

**Request:**

```
POST /tasks/
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
Content-Type: application/json

{
  "title": "Buy groceries",
  "priority": "high"
}
```

**What happens:**

1. FastAPI routes to `create_task()` in `tasks.py`
2. Dependencies run first:
   - `get_db()` → opens a DB session
   - `get_current_user()`:
     - `oauth2_scheme` extracts `"eyJhbGciOiJIUzI1NiJ9..."` from the header
     - `decode_access_token(token)` → `"ali"`
     - `db.query(User).filter(User.username == "ali").first()` → `User(id=1)`
3. `TaskCreate` schema validates the body → `task_data.title = "Buy groceries"`, `task_data.priority = Priority.high`, `task_data.description = None`
4. `Task(title="Buy groceries", priority="high", owner_id=1)` created
5. `db.add(new_task)` → `db.commit()` → `db.refresh(new_task)`
6. `TaskResponse` serializes the object to JSON

**Response:**

```json
{
  "id": 1,
  "title": "Buy groceries",
  "description": null,
  "completed": false,
  "priority": "high",
  "owner_id": 1
}
```

---

## 18. Common Errors & Fixes

### `ValueError: password cannot be longer than 72 bytes`

**Cause:** `passlib` version conflict with `bcrypt`.
**Fix:** Use `bcrypt` directly (done in `security.py`). Uninstall passlib: `pip uninstall passlib`.

---

### `500 Internal Server Error` on register

**Cause:** Models not imported before `Base.metadata.create_all()` — tables never created.
**Fix:** Add to `main.py` before `create_all()`:

```python
from app.models import user, task  # noqa: F401
```

---

### `401 Unauthorized` on every request after login

**Cause:** Token not being sent, or sent incorrectly.
**Fix:** The header must be exactly: `Authorization: Bearer <your_token>`

---

### `422 Unprocessable Entity`

**Cause:** Request body doesn't match the Pydantic schema.
**Fix:** Check the error detail in the response body — it tells you exactly which field failed and why.

---

### `404 Not Found` when the task exists

**Cause:** The task exists but belongs to a different user. The query filters by both `task_id` AND `owner_id`.
**Fix:** Make sure you're logged in as the user who created the task.

---

### `OperationalError: no such table: users`

**Cause:** Database was created before model imports were fixed.
**Fix:** Delete `taskmanager.db` and restart uvicorn. The tables will be recreated.

---

_End of Documentation_
