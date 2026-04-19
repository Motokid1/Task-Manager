# 🖥️ TaskFlow Frontend — Vanilla JS + Vite

A modular, beginner-friendly frontend for the Task Manager API.
**Zero frameworks** — pure vanilla JS with ES modules, teaching you how frontends work under the hood.

---

## 📁 Project Structure

```
task_manager_frontend/
│
├── index.html                        # Single HTML shell — the SPA entry point
├── vite.config.js                    # Dev server + API proxy config
├── package.json                      # Dependencies (just Vite!)
│
└── src/
    ├── main.js                       # App entry — sets up routing, initializes auth
    ├── styles.css                    # Full design system (IBM Plex fonts, CSS vars)
    │
    ├── services/
    │   └── api.js                    # ALL API calls to FastAPI — centralized
    │
    ├── context/
    │   └── auth.js                   # Auth state — token, user, login/logout/subscribe
    │
    ├── utils/
    │   └── router.js                 # Hash-based client-side router (#/login, #/dashboard)
    │
    ├── components/
    │   ├── ui/
    │   │   └── elements.js           # Reusable: el(), showToast(), spinner(), badge(), confirm()
    │   └── tasks/
    │       ├── TaskCard.js           # Single task — toggle, edit modal, delete
    │       └── CreateTaskForm.js     # "Add task" form with expandable description
    │
    └── pages/
        ├── login.js                  # Login + Register tabs
        └── dashboard.js             # Main app — sidebar, task list, filters, stats
```

---

## 🚀 Setup & Run

### Prerequisites
- Node.js 18+ installed
- FastAPI backend running on `http://localhost:8000`

### Steps

```bash
# 1. Navigate to frontend folder
cd task_manager_frontend

# 2. Install Vite (the only dependency)
npm install

# 3. Start the dev server
npm run dev

# 4. Open in browser
# → http://localhost:3000
```

> **Important**: Start the FastAPI backend FIRST, then the frontend.
> Vite proxies `/api/*` → `http://localhost:8000` so there are no CORS issues.

---

## 🎯 How It All Connects to the Backend

```
Frontend Action          →  API Call               →  FastAPI Endpoint
──────────────────────────────────────────────────────────────────────
Click "Register"         →  POST /auth/register    →  auth router
Click "Sign In"          →  POST /auth/login        →  auth router (form data)
Page load (has token)    →  GET  /auth/me           →  auth router
Dashboard loads          →  GET  /tasks/?limit=100  →  tasks router
Click "Add Task"         →  POST /tasks/            →  tasks router
Click ✓ (toggle done)    →  PATCH /tasks/{id}       →  tasks router
Click ✎ (edit)           →  PATCH /tasks/{id}       →  tasks router
Click ✕ (delete)         →  DELETE /tasks/{id}      →  tasks router
```

---

## 📖 Frontend Concepts Covered

### 1. ES Modules (import/export)
```js
// Named exports
export function login(token) { ... }

// Named import
import { login, logout } from '../context/auth.js'
```

### 2. Fetch API + async/await
```js
// All API calls use fetch() under the hood
const response = await fetch('/api/tasks/', {
  method: 'GET',
  headers: { Authorization: `Bearer ${token}` }
})
const data = await response.json()
```

### 3. Client-Side Routing (Hash-based SPA)
```js
// URL changes without page reload
window.location.hash = '#/dashboard'

// Listen for URL changes
window.addEventListener('hashchange', render)
```

### 4. Token Storage & Auth Persistence
```js
// Store token so user stays logged in after refresh
localStorage.setItem('access_token', token)

// Read it back
const token = localStorage.getItem('access_token')
```

### 5. Pub/Sub Pattern (State Management)
```js
// Subscribe to auth changes
const unsub = subscribe(({ user }) => {
  console.log('Auth changed!', user)
})

// Later: clean up
unsub()
```

### 6. DOM Manipulation (No Framework)
```js
// Create elements programmatically
const card = el('div', { class: 'task-card' }, 'Hello!')
document.body.appendChild(card)
```

### 7. Form Data vs JSON
```js
// FastAPI /auth/login expects form data (OAuth2 standard)
const formData = new URLSearchParams()
formData.append('username', username)

// Most other endpoints expect JSON
fetch('/api/tasks/', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ title, priority })
})
```

### 8. Vite Proxy (No CORS Issues)
```js
// vite.config.js
proxy: {
  '/api': {
    target: 'http://localhost:8000',
    rewrite: path => path.replace(/^\/api/, '')
  }
}
// /api/tasks/ → http://localhost:8000/tasks/
```

---

## 🔄 Full User Flow

```
1. Open http://localhost:3000
2. Redirected to /#/login (not logged in)
3. Register a new account → auto-switches to login tab
4. Login → JWT token stored in localStorage
5. Redirected to /#/dashboard
6. Dashboard fetches GET /tasks/ → shows task list
7. Add task → POST /tasks/ → card appears instantly
8. Click ✓ → PATCH /tasks/{id} → card dims (completed)
9. Filter by "Pending" → only incomplete tasks shown
10. Edit task → modal → PATCH /tasks/{id} → card updates
11. Delete task → confirm dialog → DELETE /tasks/{id} → card animates out
12. Sign out → token cleared → back to /#/login
```

---

## 🏗️ Build for Production

```bash
npm run build      # Creates /dist folder
npm run preview    # Preview the production build locally
```

---

## 🔧 Tech Stack

| Tool       | Purpose                                     |
|------------|---------------------------------------------|
| Vite       | Dev server, bundler, HMR, proxy             |
| Vanilla JS | No framework — raw ES modules               |
| CSS vars   | Design tokens for consistent theming        |
| IBM Plex   | Monospaced + sans-serif font pairing        |
| localStorage | JWT token persistence                     |
| Fetch API  | HTTP requests to FastAPI                    |
