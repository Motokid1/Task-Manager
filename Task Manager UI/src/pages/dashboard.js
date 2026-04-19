// ============================================================
// src/pages/dashboard.js — Main Dashboard Page
// ============================================================
// Shows: user profile, task stats, task list with filters.
// This is the "protected" page — requires being logged in.
// ============================================================

import { tasksAPI } from '../services/api.js'
import { getUser, logout } from '../context/auth.js'
import { navigate } from '../utils/router.js'
import { el, spinner, emptyState, showToast } from '../components/ui/elements.js'
import { TaskCard } from '../components/tasks/TaskCard.js'
import { CreateTaskForm } from '../components/tasks/CreateTaskForm.js'

export function DashboardPage() {
  const user = getUser()
  let tasks = []
  let activeFilter = 'all'  // 'all' | 'false' (pending) | 'true' (done)

  // ----------------------------------------------------------
  // Build page skeleton
  // ----------------------------------------------------------
  const page = el('div', { class: 'dashboard' })

  page.innerHTML = `
    <!-- SIDEBAR -->
    <aside class="sidebar">
      <div class="sidebar__brand">
        <span class="brand-mark">✦</span>
        <span class="brand-name">TaskFlow</span>
      </div>

      <div class="sidebar__user">
        <div class="user-avatar">${user?.username?.[0]?.toUpperCase() || '?'}</div>
        <div class="user-info">
          <span class="user-name">${user?.username || 'User'}</span>
          <span class="user-email">${user?.email || ''}</span>
        </div>
      </div>

      <nav class="sidebar__nav">
        <button class="nav-item nav-item--active" data-filter="all">
          <span class="nav-item__icon">📋</span> All Tasks
          <span class="nav-count" id="count-all">0</span>
        </button>
        <button class="nav-item" data-filter="false">
          <span class="nav-item__icon">⏳</span> Pending
          <span class="nav-count" id="count-pending">0</span>
        </button>
        <button class="nav-item" data-filter="true">
          <span class="nav-item__icon">✅</span> Completed
          <span class="nav-count" id="count-done">0</span>
        </button>
      </nav>

      <div class="sidebar__footer">
        <button class="btn btn--ghost btn--full" id="logout-btn">Sign Out →</button>
      </div>
    </aside>

    <!-- MAIN CONTENT -->
    <main class="main-content">
      <header class="main-header">
        <div class="main-header__left">
          <h2 class="main-header__title" id="page-title">All Tasks</h2>
          <p class="main-header__sub" id="page-sub">Loading...</p>
        </div>
        <div class="main-header__right">
          <div class="stats-row" id="stats-row"></div>
        </div>
      </header>

      <!-- Create Task Form -->
      <div id="create-form-slot"></div>

      <!-- Filter Bar -->
      <div class="filter-bar">
        <div class="filter-bar__left">
          <span class="filter-label">Priority:</span>
          <button class="filter-chip filter-chip--active" data-priority="all">All</button>
          <button class="filter-chip" data-priority="high">🔴 High</button>
          <button class="filter-chip" data-priority="medium">🟡 Medium</button>
          <button class="filter-chip" data-priority="low">🟢 Low</button>
        </div>
        <button class="btn btn--ghost btn--sm" id="refresh-btn" title="Refresh">↻ Refresh</button>
      </div>

      <!-- Task List -->
      <div class="task-list" id="task-list">
        <!-- Tasks rendered here -->
      </div>
    </main>
  `

  // ----------------------------------------------------------
  // Insert CreateTaskForm into its slot
  // ----------------------------------------------------------
  const createForm = CreateTaskForm({
    onCreate: (newTask) => {
      tasks.unshift(newTask)
      updateCounts()
      renderTasks()
    }
  })
  page.querySelector('#create-form-slot').appendChild(createForm)

  // ----------------------------------------------------------
  // Logout
  // ----------------------------------------------------------
  page.querySelector('#logout-btn').addEventListener('click', () => {
    logout()
    navigate('#/login')
  })

  // ----------------------------------------------------------
  // Sidebar filter navigation
  // ----------------------------------------------------------
  page.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      page.querySelectorAll('.nav-item').forEach(b => b.classList.remove('nav-item--active'))
      btn.classList.add('nav-item--active')
      activeFilter = btn.dataset.filter

      const titles = { all: 'All Tasks', false: 'Pending Tasks', true: 'Completed Tasks' }
      page.querySelector('#page-title').textContent = titles[activeFilter]

      renderTasks()
    })
  })

  // ----------------------------------------------------------
  // Priority filter chips
  // ----------------------------------------------------------
  let activePriority = 'all'
  page.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      page.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('filter-chip--active'))
      chip.classList.add('filter-chip--active')
      activePriority = chip.dataset.priority
      renderTasks()
    })
  })

  // ----------------------------------------------------------
  // Refresh button
  // ----------------------------------------------------------
  page.querySelector('#refresh-btn').addEventListener('click', () => loadTasks())

  // ----------------------------------------------------------
  // renderTasks() — Re-render the task list from current state
  // ----------------------------------------------------------
  function renderTasks() {
    const listEl = page.querySelector('#task-list')
    listEl.innerHTML = ''

    let filtered = tasks

    // Filter by completion status (sidebar)
    if (activeFilter !== 'all') {
      const isDone = activeFilter === 'true'
      filtered = filtered.filter(t => t.completed === isDone)
    }

    // Filter by priority (chips)
    if (activePriority !== 'all') {
      filtered = filtered.filter(t => t.priority === activePriority)
    }

    if (filtered.length === 0) {
      listEl.appendChild(emptyState('No tasks here yet. Create one above!', '📭'))
      return
    }

    filtered.forEach(task => {
      const card = TaskCard({
        task,
        onUpdate: (updated) => {
          const idx = tasks.findIndex(t => t.id === updated.id)
          if (idx !== -1) tasks[idx] = updated
          updateCounts()
        },
        onDelete: (id) => {
          tasks = tasks.filter(t => t.id !== id)
          updateCounts()
          if (tasks.filter(t => activeFilter === 'all' ? true : (t.completed === (activeFilter === 'true'))).length === 0) {
            renderTasks()
          }
        }
      })
      listEl.appendChild(card)
    })
  }

  // ----------------------------------------------------------
  // updateCounts() — Update sidebar badge counts and header
  // ----------------------------------------------------------
  function updateCounts() {
    const total = tasks.length
    const done = tasks.filter(t => t.completed).length
    const pending = total - done

    page.querySelector('#count-all').textContent = total
    page.querySelector('#count-pending').textContent = pending
    page.querySelector('#count-done').textContent = done

    page.querySelector('#page-sub').textContent =
      `${total} task${total !== 1 ? 's' : ''} · ${done} completed · ${pending} pending`

    // Stats row
    const pct = total === 0 ? 0 : Math.round((done / total) * 100)
    page.querySelector('#stats-row').innerHTML = `
      <div class="stat-pill">
        <span class="stat-pill__val">${pct}%</span>
        <span class="stat-pill__label">Done</span>
      </div>
      <div class="progress-bar">
        <div class="progress-bar__fill" style="width: ${pct}%"></div>
      </div>
    `
  }

  // ----------------------------------------------------------
  // loadTasks() — Fetch from GET /tasks/
  // ----------------------------------------------------------
  async function loadTasks() {
    const listEl = page.querySelector('#task-list')
    listEl.innerHTML = ''
    listEl.appendChild(spinner())

    try {
      // Fetch all tasks (limit 100 for now)
      tasks = await tasksAPI.getAll({ limit: 100 })
      updateCounts()
      renderTasks()
    } catch (err) {
      showToast(err.message, 'error')
      listEl.innerHTML = `<p class="error-msg">Failed to load tasks: ${err.message}</p>`
    }
  }

  // Load tasks on mount
  loadTasks()

  return page
}
