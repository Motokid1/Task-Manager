// ============================================================
// src/main.js — App Entry Point
// ============================================================
// This is the first JS file that runs.
// It sets up routing and initializes auth state.
// ============================================================

import { register, start, navigate } from './utils/router.js'
import { initAuth, isLoggedIn, subscribe } from './context/auth.js'
import { LoginPage } from './pages/login.js'
import { DashboardPage } from './pages/dashboard.js'

const appEl = document.querySelector('#app')

// ----------------------------------------------------------
// Register routes
// Each route = a hash path + a function that returns an element
// ----------------------------------------------------------
register('#/login', () => {
  // If already logged in, redirect to dashboard
  if (isLoggedIn()) { navigate('#/dashboard'); return document.createElement('div') }
  return LoginPage()
})

register('#/dashboard', () => {
  // If NOT logged in, redirect to login
  if (!isLoggedIn()) { navigate('#/login'); return document.createElement('div') }
  return DashboardPage()
})

// ----------------------------------------------------------
// Re-render on auth state change (login / logout)
// ----------------------------------------------------------
subscribe(() => {
  // The router will re-check on hash change.
  // For login/logout we manually trigger navigation.
})

// ----------------------------------------------------------
// Initialize: restore auth from localStorage, then start routing
// ----------------------------------------------------------
initAuth().then(() => {
  // Default route: if no hash, go to login
  if (!window.location.hash) {
    window.location.hash = isLoggedIn() ? '#/dashboard' : '#/login'
  }
  start(appEl, '#/login')
})
