// ============================================================
// src/components/tasks/CreateTaskForm.js — New Task Form
// ============================================================

import { tasksAPI } from '../../services/api.js'
import { el, showToast } from '../ui/elements.js'

export function CreateTaskForm({ onCreate }) {
  const wrapper = el('div', { class: 'create-form-wrapper' })

  wrapper.innerHTML = `
    <form class="create-form" id="create-task-form">
      <div class="create-form__row">
        <input
          class="form-input create-form__title"
          type="text"
          id="new-title"
          placeholder="What needs to be done?"
          required
          maxlength="100"
        />
        <select class="form-input create-form__priority" id="new-priority">
          <option value="low">🟢 Low</option>
          <option value="medium" selected>🟡 Medium</option>
          <option value="high">🔴 High</option>
        </select>
        <button class="btn btn--primary create-form__btn" type="submit">+ Add Task</button>
      </div>
      <div class="create-form__expand">
        <textarea
          class="form-input form-textarea"
          id="new-desc"
          placeholder="Add a description (optional)..."
          rows="2"
        ></textarea>
      </div>
    </form>
  `

  // Show description field when title is focused
  const titleInput = wrapper.querySelector('#new-title')
  const expandArea = wrapper.querySelector('.create-form__expand')

  titleInput.addEventListener('focus', () => {
    expandArea.classList.add('create-form__expand--open')
  })

  wrapper.querySelector('#create-task-form').addEventListener('submit', async (e) => {
    e.preventDefault()
    const btn = wrapper.querySelector('.create-form__btn')
    const title = titleInput.value.trim()
    const description = wrapper.querySelector('#new-desc').value.trim() || null
    const priority = wrapper.querySelector('#new-priority').value

    if (!title) return

    btn.disabled = true
    btn.textContent = 'Adding...'

    try {
      // POST /tasks/
      const newTask = await tasksAPI.create({ title, description, priority })
      onCreate && onCreate(newTask)

      // Reset form
      wrapper.querySelector('#create-task-form').reset()
      expandArea.classList.remove('create-form__expand--open')
      showToast('Task created! ✅', 'success')
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      btn.disabled = false
      btn.textContent = '+ Add Task'
    }
  })

  return wrapper
}
