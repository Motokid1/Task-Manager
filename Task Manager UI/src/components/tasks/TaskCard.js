// ============================================================
// src/components/tasks/TaskCard.js — Single Task Card
// ============================================================
// Renders one task with actions: toggle complete, edit, delete.
// Emits events upward via callbacks (onUpdate, onDelete).
// ============================================================

import { tasksAPI } from '../../services/api.js'
import { el, badge, showToast, confirm } from '../ui/elements.js'

const PRIORITY_LABELS = { low: 'Low', medium: 'Medium', high: 'High' }

export function TaskCard({ task, onUpdate, onDelete }) {
  const card = el('div', { class: `task-card task-card--${task.priority} ${task.completed ? 'task-card--done' : ''}` })

  function render() {
    card.innerHTML = `
      <div class="task-card__header">
        <button class="task-check ${task.completed ? 'task-check--done' : ''}" title="Toggle complete">
          ${task.completed ? '✓' : ''}
        </button>
        <div class="task-card__meta">
          ${badge(PRIORITY_LABELS[task.priority], task.priority)}
          ${task.completed ? badge('Done', 'done') : badge('Pending', 'pending')}
        </div>
      </div>

      <div class="task-card__body">
        <h3 class="task-card__title ${task.completed ? 'task-card__title--done' : ''}">${escapeHtml(task.title)}</h3>
        ${task.description
          ? `<p class="task-card__desc">${escapeHtml(task.description)}</p>`
          : ''}
      </div>

      <div class="task-card__footer">
        <span class="task-card__id">#${task.id}</span>
        <div class="task-card__actions">
          <button class="icon-btn icon-btn--edit" title="Edit task">✎</button>
          <button class="icon-btn icon-btn--delete" title="Delete task">✕</button>
        </div>
      </div>
    `

    // Toggle complete
    card.querySelector('.task-check').addEventListener('click', async () => {
      try {
        const updated = await tasksAPI.update(task.id, { completed: !task.completed })
        task.completed = updated.completed
        card.classList.toggle('task-card--done', task.completed)
        card.querySelector('.task-check').classList.toggle('task-check--done', task.completed)
        card.querySelector('.task-check').textContent = task.completed ? '✓' : ''
        card.querySelector('.task-card__title').classList.toggle('task-card__title--done', task.completed)
        onUpdate && onUpdate(task)
        showToast(task.completed ? 'Task completed! 🎉' : 'Task reopened', 'success')
      } catch (err) {
        showToast(err.message, 'error')
      }
    })

    // Edit
    card.querySelector('.icon-btn--edit').addEventListener('click', () => {
      openEditModal(task, async (changes) => {
        try {
          const updated = await tasksAPI.update(task.id, changes)
          Object.assign(task, updated)
          render()
          onUpdate && onUpdate(task)
          showToast('Task updated!', 'success')
        } catch (err) {
          showToast(err.message, 'error')
        }
      })
    })

    // Delete
    card.querySelector('.icon-btn--delete').addEventListener('click', async () => {
      const yes = await confirm(`Delete "${task.title}"?`)
      if (!yes) return
      try {
        await tasksAPI.delete(task.id)
        card.classList.add('task-card--removing')
        setTimeout(() => { card.remove(); onDelete && onDelete(task.id) }, 300)
        showToast('Task deleted', 'success')
      } catch (err) {
        showToast(err.message, 'error')
      }
    })
  }

  render()
  return card
}

// ----------------------------------------------------------
// Edit Modal
// ----------------------------------------------------------
function openEditModal(task, onSave) {
  const overlay = el('div', { class: 'modal-overlay' })
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal__header">
        <h2 class="modal__title">Edit Task</h2>
        <button class="modal__close">✕</button>
      </div>
      <form class="modal__body" id="edit-form">
        <div class="form-group">
          <label class="form-label">Title</label>
          <input class="form-input" type="text" id="edit-title" value="${escapeHtml(task.title)}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Description</label>
          <textarea class="form-input form-textarea" id="edit-desc" rows="3">${escapeHtml(task.description || '')}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">Priority</label>
          <select class="form-input form-select" id="edit-priority">
            <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Low</option>
            <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>Medium</option>
            <option value="high" ${task.priority === 'high' ? 'selected' : ''}>High</option>
          </select>
        </div>
        <div class="modal__footer">
          <button type="button" class="btn btn--ghost" id="cancel-edit">Cancel</button>
          <button type="submit" class="btn btn--primary">Save Changes</button>
        </div>
      </form>
    </div>
  `

  document.body.appendChild(overlay)
  requestAnimationFrame(() => overlay.classList.add('modal-overlay--visible'))

  const close = () => {
    overlay.classList.remove('modal-overlay--visible')
    setTimeout(() => overlay.remove(), 200)
  }

  overlay.querySelector('.modal__close').addEventListener('click', close)
  overlay.querySelector('#cancel-edit').addEventListener('click', close)
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close() })

  overlay.querySelector('#edit-form').addEventListener('submit', (e) => {
    e.preventDefault()
    const changes = {
      title: overlay.querySelector('#edit-title').value.trim(),
      description: overlay.querySelector('#edit-desc').value.trim() || null,
      priority: overlay.querySelector('#edit-priority').value,
    }
    onSave(changes)
    close()
  })
}

function escapeHtml(str) {
  if (!str) return ''
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
