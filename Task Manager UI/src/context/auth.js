// ============================================================
// src/context/auth.js — Auth State Manager
// ============================================================
// This module manages authentication state across the whole app.
// It's a simple pub/sub (publish/subscribe) pattern:
//   - Components "subscribe" to auth changes
//   - When auth changes, all subscribers are notified
//
// Concept: This is a manual alternative to React Context or Redux.
// ============================================================

import { authAPI } from '../services/api.js'

// Internal state — not exported directly
const state = {
  user: null,
  token: localStorage.getItem('access_token') || null,
  listeners: [],  // Components that want to know when auth changes
}

// ----------------------------------------------------------
// subscribe(fn) — Register a listener to be called on changes
// Returns an unsubscribe function (cleanup)
// ----------------------------------------------------------
export function subscribe(fn) {
  state.listeners.push(fn)
  return () => {
    state.listeners = state.listeners.filter(l => l !== fn)
  }
}

// Notify all subscribers of the current state
function notify() {
  state.listeners.forEach(fn => fn({ user: state.user, token: state.token }))
}

// ----------------------------------------------------------
// isLoggedIn() — Check if user has a token
// ----------------------------------------------------------
export function isLoggedIn() {
  return !!state.token
}

// ----------------------------------------------------------
// login() — Store token, fetch user profile, notify
// ----------------------------------------------------------
export async function login(token) {
  state.token = token
  localStorage.setItem('access_token', token)   // Persist across refresh

  // Fetch the user profile now that we have a token
  state.user = await authAPI.getMe()
  notify()
}

// ----------------------------------------------------------
// logout() — Clear everything
// ----------------------------------------------------------
export function logout() {
  state.token = null
  state.user = null
  localStorage.removeItem('access_token')
  notify()
}

// ----------------------------------------------------------
// getUser() — Get current user object
// ----------------------------------------------------------
export function getUser() {
  return state.user
}

// ----------------------------------------------------------
// initAuth() — Called on app startup
// If we have a stored token, re-fetch the user profile
// ----------------------------------------------------------
export async function initAuth() {
  if (state.token) {
    try {
      state.user = await authAPI.getMe()
    } catch {
      // Token expired or invalid — log out
      logout()
    }
  }
  notify()
}
