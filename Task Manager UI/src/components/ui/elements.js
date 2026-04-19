// ============================================================
// src/components/ui/elements.js — Reusable UI Building Blocks
// ============================================================
// These are small helper functions that create HTML elements.
// Keeps code DRY (Don't Repeat Yourself) — instead of writing
// the same element boilerplate over and over, call a function.
// ============================================================

// ----------------------------------------------------------
// el(tag, props, ...children) — Generic element factory
// Like React.createElement but for vanilla JS
// ----------------------------------------------------------
export function el(tag, props = {}, ...children) {
  const element = document.createElement(tag)

  for (const [key, val] of Object.entries(props)) {
    if (key === 'class') element.className = val
    else if (key === 'html') element.innerHTML = val
    else if (key.startsWith('on')) element.addEventListener(key.slice(2).toLowerCase(), val)
    else element.setAttribute(key, val)
  }

  children.flat().forEach(child => {
    if (typeof child === 'string') element.appendChild(document.createTextNode(child))
    else if (child instanceof Node) element.appendChild(child)
  })

  return element
}

// ----------------------------------------------------------
// showToast(message, type) — Temporary notification
// Types: 'success' | 'error' | 'info'
// ----------------------------------------------------------
export function showToast(message, type = 'success') {
  const existing = document.querySelector('.toast')
  if (existing) existing.remove()

  const toast = el('div', { class: `toast toast--${type}` }, message)
  document.body.appendChild(toast)

  // Trigger animation
  requestAnimationFrame(() => toast.classList.add('toast--visible'))

  setTimeout(() => {
    toast.classList.remove('toast--visible')
    setTimeout(() => toast.remove(), 300)
  }, 3000)
}

// ----------------------------------------------------------
// spinner() — Loading indicator
// ----------------------------------------------------------
export function spinner() {
  return el('div', { class: 'spinner' })
}

// ----------------------------------------------------------
// emptyState(message) — Shown when a list is empty
// ----------------------------------------------------------
export function emptyState(message, icon = '📭') {
  const wrapper = el('div', { class: 'empty-state' })
  wrapper.innerHTML = `<span class="empty-state__icon">${icon}</span><p>${message}</p>`
  return wrapper
}

// ----------------------------------------------------------
// badge(text, variant) — Colored label
// Variants: 'low' | 'medium' | 'high' | 'done' | 'pending'
// ----------------------------------------------------------
export function badge(text, variant) {
  return el('span', { class: `badge badge--${variant}` }, text)
}

// ----------------------------------------------------------
// confirm(message) — Async confirmation dialog
// Returns a promise resolving to true/false
// ----------------------------------------------------------
export function confirm(message) {
  return new Promise(resolve => {
    const overlay = el('div', { class: 'modal-overlay' })
    const box = el('div', { class: 'confirm-box' })
    box.innerHTML = `
      <p class="confirm-box__msg">${message}</p>
      <div class="confirm-box__actions">
        <button class="btn btn--ghost" id="cancel-btn">Cancel</button>
        <button class="btn btn--danger" id="ok-btn">Delete</button>
      </div>
    `
    overlay.appendChild(box)
    document.body.appendChild(overlay)

    box.querySelector('#ok-btn').onclick = () => { overlay.remove(); resolve(true) }
    box.querySelector('#cancel-btn').onclick = () => { overlay.remove(); resolve(false) }
    overlay.onclick = (e) => { if (e.target === overlay) { overlay.remove(); resolve(false) } }
  })
}
