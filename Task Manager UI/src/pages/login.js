// ============================================================
// src/pages/login.js — Login Page
// ============================================================
// Renders the login form and handles form submission.
// On success → stores token → navigates to dashboard.
// ============================================================

import { authAPI } from '../services/api.js'
import { login } from '../context/auth.js'
import { navigate } from '../utils/router.js'
import { el, showToast } from '../components/ui/elements.js'

export function LoginPage() {
  // Track which tab is active: 'login' or 'register'
  let activeTab = 'login'

  // ----------------------------------------------------------
  // Root container
  // ----------------------------------------------------------
  const page = el('div', { class: 'auth-page' })

  page.innerHTML = `
    <div class="auth-card">
      <div class="auth-card__brand">
        <div class="brand-mark">✦</div>
        <h1 class="brand-title">TaskFlow</h1>
        <p class="brand-sub">Your tasks, perfectly managed</p>
      </div>

      <div class="auth-tabs">
        <button class="auth-tab auth-tab--active" data-tab="login">Sign In</button>
        <button class="auth-tab" data-tab="register">Register</button>
      </div>

      <!-- LOGIN FORM -->
      <form class="auth-form" id="login-form">
        <div class="form-group">
          <label class="form-label">Username</label>
          <input class="form-input" type="text" id="login-username" placeholder="your_username" required autocomplete="username" />
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input class="form-input" type="password" id="login-password" placeholder="••••••••" required autocomplete="current-password" />
        </div>
        <button class="btn btn--primary btn--full" type="submit" id="login-btn">
          <span>Sign In</span>
        </button>
        <p class="auth-hint">Don't have an account? <a href="#" data-tab="register">Register →</a></p>
      </form>

      <!-- REGISTER FORM (hidden initially) -->
      <form class="auth-form auth-form--hidden" id="register-form">
        <div class="form-group">
          <label class="form-label">Username</label>
          <input class="form-input" type="text" id="reg-username" placeholder="your_username" required autocomplete="username" />
        </div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input class="form-input" type="email" id="reg-email" placeholder="you@example.com" required autocomplete="email" />
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input class="form-input" type="password" id="reg-password" placeholder="••••••••" required autocomplete="new-password" />
        </div>
        <button class="btn btn--primary btn--full" type="submit" id="register-btn">
          <span>Create Account</span>
        </button>
        <p class="auth-hint">Already have an account? <a href="#" data-tab="login">Sign In →</a></p>
      </form>
    </div>
  `

  // ----------------------------------------------------------
  // Tab switching logic
  // ----------------------------------------------------------
  function switchTab(tab) {
    activeTab = tab

    page.querySelectorAll('.auth-tab').forEach(btn => {
      btn.classList.toggle('auth-tab--active', btn.dataset.tab === tab)
    })
    page.querySelector('#login-form').classList.toggle('auth-form--hidden', tab !== 'login')
    page.querySelector('#register-form').classList.toggle('auth-form--hidden', tab !== 'register')
  }

  // Tab button clicks
  page.querySelectorAll('.auth-tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab))
  })

  // "Register →" and "Sign In →" inline links
  page.querySelectorAll('[data-tab]').forEach(link => {
    if (link.tagName === 'A') {
      link.addEventListener('click', (e) => {
        e.preventDefault()
        switchTab(link.dataset.tab)
      })
    }
  })

  // ----------------------------------------------------------
  // Handle Login Submit
  // ----------------------------------------------------------
  page.querySelector('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault()
    const btn = page.querySelector('#login-btn')
    const username = page.querySelector('#login-username').value.trim()
    const password = page.querySelector('#login-password').value

    btn.disabled = true
    btn.innerHTML = '<span class="spinner-inline"></span> Signing in...'

    try {
      // Call POST /auth/login → get token
      const data = await authAPI.login(username, password)

      // Store token and fetch user profile
      await login(data.access_token)

      showToast(`Welcome back, ${username}! 👋`, 'success')
      navigate('#/dashboard')
    } catch (err) {
      showToast(err.message, 'error')
      btn.disabled = false
      btn.innerHTML = '<span>Sign In</span>'
    }
  })

  // ----------------------------------------------------------
  // Handle Register Submit
  // ----------------------------------------------------------
  page.querySelector('#register-form').addEventListener('submit', async (e) => {
    e.preventDefault()
    const btn = page.querySelector('#register-btn')
    const username = page.querySelector('#reg-username').value.trim()
    const email = page.querySelector('#reg-email').value.trim()
    const password = page.querySelector('#reg-password').value

    btn.disabled = true
    btn.innerHTML = '<span class="spinner-inline"></span> Creating account...'

    try {
      // Call POST /auth/register
      await authAPI.register(username, email, password)
      showToast('Account created! Please sign in.', 'success')
      switchTab('login')
      page.querySelector('#login-username').value = username
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      btn.disabled = false
      btn.innerHTML = '<span>Create Account</span>'
    }
  })

  return page
}
