/* ============================================================
   ODIN — App.js
   Complete application logic: navigation, CRUD, localStorage,
   timer, calendar, dashboard
   ============================================================ */

(function () {
  'use strict';

  // =========================================================
  // STORAGE LAYER
  // =========================================================
  const Store = {
    _get(key) {
      try { return JSON.parse(localStorage.getItem('odin_' + key)) || []; }
      catch { return []; }
    },
    _set(key, data) { localStorage.setItem('odin_' + key, JSON.stringify(data)); },
    _getSingle(key) {
      try { return JSON.parse(localStorage.getItem('odin_' + key)); }
      catch { return null; }
    },
    _setSingle(key, val) { localStorage.setItem('odin_' + key, JSON.stringify(val)); },

    // Tasks
    getTasks() { return this._get('tasks'); },
    saveTasks(t) { this._set('tasks', t); },

    // Calendar Events
    getEvents() { return this._get('events'); },
    saveEvents(e) { this._set('events', e); },

    // Goals
    getGoals() { return this._get('goals'); },
    saveGoals(g) { this._set('goals', g); },

    // Notes (Personal Vault)
    getNotes() { return this._get('notes'); },
    saveNotes(n) { this._set('notes', n); },

    // Robotics
    getRoboticsProjects() { return this._get('robotics'); },
    saveRoboticsProjects(r) { this._set('robotics', r); },
    getRoboticsNotes() { return this._getSingle('robotics_notes') || ''; },
    saveRoboticsNotes(n) { this._setSingle('robotics_notes', n); },

    // Finance URL
    getFinanceUrl() { return this._getSingle('finance_url') || ''; },
    saveFinanceUrl(u) { this._setSingle('finance_url', u); },
  };

  // =========================================================
  // UTILITY HELPERS
  // =========================================================
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const escHtml = (s) => {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  };

  const formatDate = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatTimestamp = (ts) => {
    const d = new Date(ts);
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const todayISO = () => new Date().toISOString().slice(0, 10);

  // =========================================================
  // DOM HELPERS
  // =========================================================
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // =========================================================
  // NAVIGATION
  // =========================================================
  function initNav() {
    const sidebar = $('#sidebar');
    const toggle = $('#sidebarToggle');
    const pages = $$('.page');
    const navLinks = $$('.nav-link');
    const mobileLinks = $$('.mobile-nav-link');

    toggle.addEventListener('click', () => sidebar.classList.toggle('collapsed'));

    function navigateTo(pageId) {
      pages.forEach(p => p.classList.remove('active'));
      navLinks.forEach(l => l.classList.remove('active'));
      mobileLinks.forEach(l => l.classList.remove('active'));

      const target = $(`#page-${pageId}`);
      if (target) target.classList.add('active');

      navLinks.forEach(l => { if (l.dataset.page === pageId) l.classList.add('active'); });
      mobileLinks.forEach(l => { if (l.dataset.page === pageId) l.classList.add('active'); });
    }

    // Expose navigateTo globally for dashboard cards
    window._navigateTo = navigateTo;

    navLinks.forEach(l => l.addEventListener('click', e => { e.preventDefault(); navigateTo(l.dataset.page); }));
    mobileLinks.forEach(l => l.addEventListener('click', e => { e.preventDefault(); navigateTo(l.dataset.page); }));
  }

  // =========================================================
  // MODAL
  // =========================================================
  const Modal = {
    overlay: null,
    init() {
      this.overlay = $('#modalOverlay');
      $('#modalClose').addEventListener('click', () => this.close());
      this.overlay.addEventListener('click', e => { if (e.target === this.overlay) this.close(); });
      // Escape key closes modal
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && this.overlay.classList.contains('active')) {
          e.preventDefault();
          this.close();
        }
      });
    },
    open(title, bodyHTML) {
      $('#modalTitle').textContent = title;
      $('#modalBody').innerHTML = bodyHTML;
      this.overlay.classList.add('active');
      // Auto-focus first input
      requestAnimationFrame(() => {
        const firstInput = this.overlay.querySelector('input[type="text"], input:not([type="checkbox"]):not([type="date"]), textarea');
        if (firstInput) firstInput.focus();
      });
    },
    close() {
      this.overlay.classList.remove('active');
    }
  };

  // =========================================================
  // KEYBOARD: Enter submits forms in modals
  // =========================================================
  function setupModalFormKeyboard() {
    const modalBody = $('#modalBody');
    if (!modalBody) return;
    // Enter on inputs (not textareas) triggers save button
    modalBody.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        const saveBtn = modalBody.querySelector('.btn-primary');
        if (saveBtn) saveBtn.click();
      }
    });
  }

  // =========================================================
  // PROGRESS RING HELPER
  // =========================================================
  function progressRingHTML(percent, size = 64, strokeWidth = 5) {
    const r = (size / 2) - strokeWidth;
    const circ = 2 * Math.PI * r;
    const offset = circ - (percent / 100) * circ;
    return `
      <div class="progress-ring-wrapper" style="width:${size}px;height:${size}px">
        <svg class="progress-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
          <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="progress-ring-bg" stroke-width="${strokeWidth}" />
          <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="progress-ring-fill" stroke-width="${strokeWidth}"
            stroke-dasharray="${circ}" stroke-dashoffset="${offset}" />
        </svg>
        <span class="progress-ring-text">${Math.round(percent)}%</span>
      </div>`;
  }

  // =========================================================
  // ICON HELPERS (inline SVG)
  // =========================================================
  const ICONS = {
    edit: `<svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    trash: `<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>`,
    plus: `<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    check: `<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>`,
    inbox: `<svg viewBox="0 0 24 24"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"/></svg>`,
  };

  // =========================================================
  // HOME — COMMAND CENTER
  // =========================================================
  function renderHome() {
    const tasks = Store.getTasks();
    const events = Store.getEvents();
    const goals = Store.getGoals();
    const today = todayISO();

    // Today's tasks
    const todayTasks = tasks.filter(t => !t.completed && t.dueDate === today);
    const activeTasks = tasks.filter(t => !t.completed);

    // Upcoming event
    const upcomingEvents = events
      .filter(e => e.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date));
    const nextEvent = upcomingEvents[0];

    // Goal progress
    const activeGoals = goals.filter(g => !g.completed);
    const avgProgress = activeGoals.length > 0
      ? Math.round(activeGoals.reduce((s, g) => s + (g.progress || 0), 0) / activeGoals.length)
      : 0;

    let html = '';

    // Tasks widget — click to navigate to Tasks page
    html += `
      <div class="card" style="cursor:pointer" onclick="window._navigateTo('tasks')">
        <div class="card-header">
          <span class="card-title">Today's Tasks</span>
          <svg class="card-icon" viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
        </div>
        <div class="card-value">${todayTasks.length}</div>
        <div class="card-subtitle">${activeTasks.length} total active tasks</div>
        ${todayTasks.length > 0 ? `<div style="margin-top:12px">${todayTasks.slice(0, 3).map(t =>
      `<div style="padding:6px 0;font-size:0.8rem;color:var(--nt);border-bottom:1px solid var(--nd)">${escHtml(t.title)}</div>`
    ).join('')}</div>` : '<div style="margin-top:12px;font-size:0.75rem;color:var(--nm)">No tasks due today</div>'}
      </div>`;

    // Calendar widget — click to navigate to Calendar page
    html += `
      <div class="card" style="cursor:pointer" onclick="window._navigateTo('calendar')">
        <div class="card-header">
          <span class="card-title">Upcoming Event</span>
          <svg class="card-icon" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        </div>
        ${nextEvent
        ? `<div class="card-value" style="font-size:1.1rem">${escHtml(nextEvent.title)}</div>
           <div class="card-subtitle">${formatDate(nextEvent.date)} · ${escHtml(nextEvent.type || '')}</div>`
        : `<div class="card-value" style="font-size:1.1rem;color:var(--nm)">—</div>
           <div class="card-subtitle">No upcoming events</div>`}
      </div>`;

    // Goals widget — click to navigate to Goals page
    html += `
      <div class="card" style="cursor:pointer" onclick="window._navigateTo('goals')">
        <div class="card-header">
          <span class="card-title">Goal Progress</span>
          <svg class="card-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
        </div>
        <div style="display:flex;align-items:center;gap:16px">
          ${progressRingHTML(avgProgress, 56, 4)}
          <div>
            <div class="card-value">${activeGoals.length}</div>
            <div class="card-subtitle">Active goals</div>
          </div>
        </div>
      </div>`;

    // Quick timer widget
    html += `
      <div class="card" style="cursor:pointer" onclick="document.querySelector('[data-page=focus]').click()">
        <div class="card-header">
          <span class="card-title">Quick Focus</span>
          <svg class="card-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        </div>
        <div class="card-value">25:00</div>
        <div class="card-subtitle">Start a Pomodoro session →</div>
      </div>`;

    $('#homeDashboard').innerHTML = html;
  }

  // =========================================================
  // TASKS
  // =========================================================
  function renderTasks() {
    const tasks = Store.getTasks();
    const active = tasks.filter(t => !t.completed);
    const completed = tasks.filter(t => t.completed);

    function taskItemHTML(t) {
      return `
        <div class="task-item" data-id="${t.id}">
          <div class="task-checkbox ${t.completed ? 'checked' : ''}" data-action="toggle" data-id="${t.id}"></div>
          <div class="task-info">
            <div class="task-title ${t.completed ? 'completed' : ''}">${escHtml(t.title)}</div>
            <div class="task-meta">
              <span class="priority-badge priority-${t.priority}">${t.priority}</span>
              ${t.dueDate ? `<span>${formatDate(t.dueDate)}</span>` : ''}
              ${t.description ? `<span>${escHtml(t.description).slice(0, 40)}</span>` : ''}
            </div>
          </div>
          <div class="task-actions">
            <button class="task-action-btn" data-action="edit" data-id="${t.id}" title="Edit">${ICONS.edit}</button>
            <button class="task-action-btn" data-action="delete" data-id="${t.id}" title="Delete">${ICONS.trash}</button>
          </div>
        </div>`;
    }

    const activeHTML = active.length > 0
      ? active.map(taskItemHTML).join('')
      : `<div class="empty-state">${ICONS.inbox}<h3>No active tasks</h3><p>Create a new task to get started</p></div>`;

    const completedHTML = completed.length > 0
      ? completed.map(taskItemHTML).join('')
      : `<div class="empty-state">${ICONS.check}<h3>No completed tasks yet</h3><p>Complete tasks to see them here</p></div>`;

    $('#activeTasksList').innerHTML = activeHTML;
    $('#completedTasksList').innerHTML = completedHTML;
  }

  function taskFormHTML(task = {}) {
    return `
      <div class="form-group">
        <label class="form-label">Title</label>
        <input type="text" class="form-input" id="taskTitle" value="${escHtml(task.title || '')}" placeholder="Task title" />
      </div>
      <div class="form-group">
        <label class="form-label">Description</label>
        <textarea class="form-textarea" id="taskDesc" placeholder="Optional description">${escHtml(task.description || '')}</textarea>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div class="form-group">
          <label class="form-label">Priority</label>
          <select class="form-select" id="taskPriority">
            <option value="high" ${task.priority === 'high' ? 'selected' : ''}>High</option>
            <option value="medium" ${task.priority === 'medium' || !task.priority ? 'selected' : ''}>Medium</option>
            <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Low</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Due Date</label>
          <input type="date" class="form-input" id="taskDueDate" value="${task.dueDate || ''}" />
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-secondary" onclick="document.getElementById('modalOverlay').classList.remove('active')">Cancel</button>
        <button class="btn btn-primary" id="saveTaskBtn">${task.id ? 'Update' : 'Create'} Task</button>
      </div>`;
  }

  function openTaskModal(taskId = null) {
    const tasks = Store.getTasks();
    const task = taskId ? tasks.find(t => t.id === taskId) : {};
    Modal.open(taskId ? 'Edit Task' : 'New Task', taskFormHTML(task));
    setupModalFormKeyboard();

    $('#saveTaskBtn').addEventListener('click', () => {
      const title = $('#taskTitle').value.trim();
      if (!title) { $('#taskTitle').style.borderColor = 'var(--accent)'; $('#taskTitle').focus(); return; }

      const data = {
        id: taskId || uid(),
        title,
        description: $('#taskDesc').value.trim(),
        priority: $('#taskPriority').value,
        dueDate: $('#taskDueDate').value,
        completed: task.completed || false,
        createdAt: task.createdAt || Date.now(),
      };

      let all = Store.getTasks();
      if (taskId) {
        all = all.map(t => t.id === taskId ? data : t);
      } else {
        all.unshift(data);
      }
      Store.saveTasks(all);
      Modal.close();
      renderTasks();
      renderHome();
    });
  }

  // Track selected task for keyboard navigation
  let selectedTaskIndex = -1;

  function highlightTask(index) {
    const items = $$('#activeTasksList .task-item, #completedTasksList .task-item');
    items.forEach(i => i.style.outline = 'none');
    if (index >= 0 && index < items.length) {
      selectedTaskIndex = index;
      items[index].style.outline = '1px solid var(--accent)';
      items[index].scrollIntoView({ block: 'nearest' });
    }
  }

  function initTasks() {
    $('#addTaskBtn').addEventListener('click', () => openTaskModal());

    // Quick task input
    const quickInput = $('#quickTaskInput');
    if (quickInput) {
      quickInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          const title = quickInput.value.trim();
          if (!title) return;
          const data = {
            id: uid(),
            title,
            description: '',
            priority: 'medium',
            dueDate: todayISO(),
            completed: false,
            createdAt: Date.now(),
          };
          let all = Store.getTasks();
          all.unshift(data);
          Store.saveTasks(all);
          quickInput.value = '';
          renderTasks();
          renderHome();
          // Flash the new task
          requestAnimationFrame(() => {
            const firstItem = $('#activeTasksList .task-item');
            if (firstItem) {
              firstItem.style.animation = 'none';
              firstItem.offsetHeight; // reflow
              firstItem.style.animation = 'fadeIn .35s ease';
            }
          });
        }
        if (e.key === 'Escape') {
          quickInput.value = '';
          quickInput.blur();
        }
      });
    }

    // Tab switching
    $('#taskTabs').addEventListener('click', e => {
      const tab = e.target.closest('.tab');
      if (!tab) return;
      $$('#taskTabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const isCompleted = tab.dataset.tab === 'completed';
      $('#activeTasksList').style.display = isCompleted ? 'none' : 'block';
      $('#completedTasksList').style.display = isCompleted ? 'block' : 'none';
      selectedTaskIndex = -1;
    });

    // Delegate clicks on task items
    document.addEventListener('click', e => {
      const toggler = e.target.closest('[data-action="toggle"]');
      if (toggler) {
        const tasks = Store.getTasks();
        const t = tasks.find(x => x.id === toggler.dataset.id);
        if (t) {
          t.completed = !t.completed;
          Store.saveTasks(tasks);
          // Animate the completion
          const taskEl = toggler.closest('.task-item');
          if (taskEl && t.completed) {
            taskEl.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
            taskEl.style.opacity = '0.4';
            taskEl.style.transform = 'translateX(20px)';
            setTimeout(() => { renderTasks(); renderHome(); }, 400);
          } else {
            renderTasks();
            renderHome();
          }
        }
        return;
      }

      const editBtn = e.target.closest('[data-action="edit"]');
      if (editBtn && editBtn.closest('#page-tasks,.task-item')) {
        openTaskModal(editBtn.dataset.id);
        return;
      }

      const deleteBtn = e.target.closest('[data-action="delete"]');
      if (deleteBtn && deleteBtn.closest('#page-tasks,.task-item')) {
        if (confirm('Delete this task?')) {
          const taskEl = deleteBtn.closest('.task-item');
          if (taskEl) {
            taskEl.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
            taskEl.style.opacity = '0';
            taskEl.style.transform = 'translateX(-20px)';
            setTimeout(() => {
              let tasks = Store.getTasks().filter(t => t.id !== deleteBtn.dataset.id);
              Store.saveTasks(tasks);
              renderTasks();
              renderHome();
            }, 300);
          }
        }
      }
    });

    // Keyboard navigation for tasks
    document.addEventListener('keydown', e => {
      // Only when Tasks page is active and no modal is open
      const tasksPage = $('#page-tasks');
      if (!tasksPage || !tasksPage.classList.contains('active')) return;
      if ($('#modalOverlay').classList.contains('active')) return;
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA' || document.activeElement.tagName === 'SELECT')) return;

      const items = $$('#activeTasksList .task-item, #completedTasksList .task-item');
      if (items.length === 0) return;

      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        selectedTaskIndex = Math.min(selectedTaskIndex + 1, items.length - 1);
        highlightTask(selectedTaskIndex);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        selectedTaskIndex = Math.max(selectedTaskIndex - 1, 0);
        highlightTask(selectedTaskIndex);
      } else if (e.key === 'Enter' && selectedTaskIndex >= 0 && selectedTaskIndex < items.length) {
        e.preventDefault();
        const id = items[selectedTaskIndex].dataset.id;
        if (id) openTaskModal(id);
      } else if (e.key === 'Delete' && selectedTaskIndex >= 0 && selectedTaskIndex < items.length) {
        e.preventDefault();
        const id = items[selectedTaskIndex].dataset.id;
        if (id && confirm('Delete this task?')) {
          let tasks = Store.getTasks().filter(t => t.id !== id);
          Store.saveTasks(tasks);
          selectedTaskIndex = Math.max(0, selectedTaskIndex - 1);
          renderTasks();
          renderHome();
          requestAnimationFrame(() => highlightTask(selectedTaskIndex));
        }
      } else if (e.key === ' ' && selectedTaskIndex >= 0 && selectedTaskIndex < items.length) {
        e.preventDefault();
        const id = items[selectedTaskIndex].dataset.id;
        const tasks = Store.getTasks();
        const t = tasks.find(x => x.id === id);
        if (t) { t.completed = !t.completed; Store.saveTasks(tasks); renderTasks(); renderHome(); requestAnimationFrame(() => highlightTask(selectedTaskIndex)); }
      }
    });

    renderTasks();
  }

  // =========================================================
  // CALENDAR
  // =========================================================
  let calYear, calMonth;

  function initCalendar() {
    const now = new Date();
    calYear = now.getFullYear();
    calMonth = now.getMonth();

    $('#calPrev').addEventListener('click', () => { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderCalendar(); });
    $('#calNext').addEventListener('click', () => { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderCalendar(); });

    renderCalendar();
  }

  function renderCalendar() {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    $('#calMonthLabel').textContent = `${months[calMonth]} ${calYear}`;

    const events = Store.getEvents();
    const today = todayISO();
    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const daysInPrev = new Date(calYear, calMonth, 0).getDate();

    let html = '';
    // Day labels
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(d => {
      html += `<div class="calendar-day-label">${d}</div>`;
    });

    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
      html += `<div class="calendar-day other-month">${daysInPrev - i}</div>`;
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isToday = dateStr === today;
      const dayEvents = events.filter(e => e.date === dateStr);

      let dots = '';
      if (dayEvents.length > 0) {
        dots = `<div class="event-dots">${dayEvents.slice(0, 3).map(ev =>
          `<div class="event-dot ${ev.type || ''}"></div>`).join('')}</div>`;
      }

      html += `<div class="calendar-day ${isToday ? 'today' : ''}" data-date="${dateStr}">${d}${dots}</div>`;
    }

    // Next month days
    const totalCells = firstDay + daysInMonth;
    const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let d = 1; d <= remaining; d++) {
      html += `<div class="calendar-day other-month">${d}</div>`;
    }

    $('#calendarGrid').innerHTML = html;

    // Click on day to add/view events
    $$('.calendar-day:not(.other-month)').forEach(el => {
      el.addEventListener('click', () => {
        const date = el.dataset.date;
        openEventModal(date);
      });
    });
  }

  function eventFormHTML(date, event = {}) {
    const events = Store.getEvents().filter(e => e.date === date);
    let existingHTML = '';

    if (events.length > 0) {
      existingHTML = `<div style="margin-bottom:20px">
        <div class="form-label" style="margin-bottom:8px">Events on this date</div>
        ${events.map(ev => `
          <div class="task-item" style="margin-bottom:4px">
            <div class="task-info">
              <div class="task-title">${escHtml(ev.title)}</div>
              <div class="task-meta">
                <span class="priority-badge priority-${ev.type === 'deadline' ? 'high' : 'medium'}">${ev.type || 'event'}</span>
                ${ev.description ? `<span>${escHtml(ev.description).slice(0, 30)}</span>` : ''}
              </div>
            </div>
            <div class="task-actions" style="opacity:1">
              <button class="task-action-btn" onclick="window._editEvent('${ev.id}')" title="Edit">${ICONS.edit}</button>
              <button class="task-action-btn" onclick="window._deleteEvent('${ev.id}','${date}')" title="Delete">${ICONS.trash}</button>
            </div>
          </div>`).join('')}
      </div>
      <hr style="border:none;border-top:1px solid var(--neutral-border);margin-bottom:16px">
      <div class="form-label" style="margin-bottom:12px">Add New Event</div>`;
    }

    return `
      ${existingHTML}
      <div class="form-group">
        <label class="form-label">Title</label>
        <input type="text" class="form-input" id="eventTitle" value="${escHtml(event.title || '')}" placeholder="Event title" />
      </div>
      <div class="form-group">
        <label class="form-label">Type</label>
        <select class="form-select" id="eventType">
          <option value="meeting" ${event.type === 'meeting' ? 'selected' : ''}>Meeting</option>
          <option value="deadline" ${event.type === 'deadline' ? 'selected' : ''}>Deadline</option>
          <option value="birthday" ${event.type === 'birthday' ? 'selected' : ''}>Birthday</option>
          <option value="reminder" ${event.type === 'reminder' || !event.type ? 'selected' : ''}>Reminder</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Description</label>
        <textarea class="form-textarea" id="eventDesc" placeholder="Optional description">${escHtml(event.description || '')}</textarea>
      </div>
      <div class="modal-actions">
        <button class="btn btn-secondary" onclick="document.getElementById('modalOverlay').classList.remove('active')">Cancel</button>
        <button class="btn btn-primary" id="saveEventBtn">${event.id ? 'Update' : 'Add'} Event</button>
      </div>`;
  }

  function openEventModal(date, eventId = null) {
    const events = Store.getEvents();
    const event = eventId ? events.find(e => e.id === eventId) : {};
    const d = date || event.date;
    Modal.open(formatDate(d), eventFormHTML(d, event));
    setupModalFormKeyboard();

    $('#saveEventBtn').addEventListener('click', () => {
      const title = $('#eventTitle').value.trim();
      if (!title) { $('#eventTitle').style.borderColor = 'var(--accent)'; $('#eventTitle').focus(); return; }

      const data = {
        id: eventId || uid(),
        title,
        date: d,
        type: $('#eventType').value,
        description: $('#eventDesc').value.trim(),
      };

      let all = Store.getEvents();
      if (eventId) {
        all = all.map(e => e.id === eventId ? data : e);
      } else {
        all.push(data);
      }
      Store.saveEvents(all);
      Modal.close();
      renderCalendar();
      renderHome();
    });
  }

  // Global helpers for inline handlers
  window._editEvent = function (id) {
    const ev = Store.getEvents().find(e => e.id === id);
    if (ev) openEventModal(ev.date, id);
  };

  window._deleteEvent = function (id, date) {
    if (confirm('Delete this event?')) {
      Store.saveEvents(Store.getEvents().filter(e => e.id !== id));
      Modal.close();
      renderCalendar();
      renderHome();
      // Re-open to show updated list
      openEventModal(date);
    }
  };

  // =========================================================
  // GOALS
  // =========================================================
  function renderGoals() {
    const goals = Store.getGoals();

    if (goals.length === 0) {
      $('#goalsList').innerHTML = `<div class="empty-state" style="grid-column:1/-1">${ICONS.inbox}<h3>No goals yet</h3><p>Set your first goal to start tracking progress</p></div>`;
      return;
    }

    $('#goalsList').innerHTML = goals.map(g => {
      const milestones = g.milestones || [];
      const completedMs = milestones.filter(m => m.done).length;
      const progress = milestones.length > 0 ? Math.round((completedMs / milestones.length) * 100) : (g.progress || 0);

      return `
        <div class="goal-card" data-id="${g.id}">
          <div class="goal-header">
            <div>
              <div class="goal-title">${escHtml(g.title)}</div>
              ${g.description ? `<div class="goal-desc">${escHtml(g.description)}</div>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              ${progressRingHTML(progress, 48, 4)}
              <div class="task-actions" style="opacity:1;flex-direction:column">
                <button class="task-action-btn" onclick="window._editGoal('${g.id}')" title="Edit">${ICONS.edit}</button>
                <button class="task-action-btn" onclick="window._deleteGoal('${g.id}')" title="Delete">${ICONS.trash}</button>
              </div>
            </div>
          </div>
          ${milestones.length > 0 ? `
            <div class="milestone-list">
              ${milestones.map((m, i) => `
                <div class="milestone-item">
                  <div class="milestone-checkbox ${m.done ? 'checked' : ''}" onclick="window._toggleMilestone('${g.id}', ${i})"></div>
                  <span class="milestone-text ${m.done ? 'completed' : ''}">${escHtml(m.text)}</span>
                </div>`).join('')}
            </div>` : ''}
          ${g.completed ? '<div style="margin-top:12px;font-size:0.7rem;color:var(--accent);font-weight:600;letter-spacing:1px">✓ COMPLETED</div>' : ''}
        </div>`;
    }).join('');
  }

  function goalFormHTML(goal = {}) {
    const milestones = goal.milestones || [];
    return `
      <div class="form-group">
        <label class="form-label">Title</label>
        <input type="text" class="form-input" id="goalTitle" value="${escHtml(goal.title || '')}" placeholder="Goal title" />
      </div>
      <div class="form-group">
        <label class="form-label">Description</label>
        <textarea class="form-textarea" id="goalDesc" placeholder="Optional description">${escHtml(goal.description || '')}</textarea>
      </div>
      <div class="form-group">
        <label class="form-label">Milestones</label>
        <div id="milestonesContainer">
          ${milestones.map((m, i) => `
            <div style="display:flex;gap:8px;margin-bottom:6px;align-items:center">
              <input type="text" class="form-input milestone-input" value="${escHtml(m.text)}" placeholder="Milestone ${i + 1}" />
              <button class="btn btn-ghost btn-sm" onclick="this.parentElement.remove()" style="padding:4px;color:var(--accent)">✕</button>
            </div>`).join('')}
        </div>
        <button class="btn btn-ghost btn-sm" id="addMilestoneBtn" style="margin-top:4px">+ Add Milestone</button>
      </div>
      <div class="form-group">
        <label class="form-label">
          <input type="checkbox" id="goalCompleted" ${goal.completed ? 'checked' : ''} style="margin-right:6px" />
          Mark as completed
        </label>
      </div>
      <div class="modal-actions">
        <button class="btn btn-secondary" onclick="document.getElementById('modalOverlay').classList.remove('active')">Cancel</button>
        <button class="btn btn-primary" id="saveGoalBtn">${goal.id ? 'Update' : 'Create'} Goal</button>
      </div>`;
  }

  function saveGoal(goal, goalId = null) {
    const milestones = (goal.milestones || []).filter(m => m.text);
    const completedMs = milestones.filter(m => m.done).length;
    const data = {
      id: goalId || uid(),
      title: goal.title,
      description: goal.description || '',
      milestones,
      progress: milestones.length > 0 ? Math.round((completedMs / milestones.length) * 100) : 0,
      completed: goal.completed || false,
      createdAt: goal.createdAt || Date.now(),
    };

    let all = Store.getGoals();
    if (goalId) {
      all = all.map(g => g.id === goalId ? data : g);
    } else {
      all.unshift(data);
    }
    Store.saveGoals(all);
    renderGoals();
    renderHome();
  }

  function openGoalModal(goalId = null) {
    const goals = Store.getGoals();
    const goal = goalId ? goals.find(g => g.id === goalId) : {};
    Modal.open(goalId ? 'Edit Goal' : 'New Goal', goalFormHTML(goal));
    setupModalFormKeyboard();

    $('#addMilestoneBtn').addEventListener('click', () => {
      const div = document.createElement('div');
      div.style.cssText = 'display:flex;gap:8px;margin-bottom:6px;align-items:center';
      div.innerHTML = `
        <input type="text" class="form-input milestone-input" placeholder="New milestone" />
        <button class="btn btn-ghost btn-sm" onclick="this.parentElement.remove()" style="padding:4px;color:var(--accent)">✕</button>`;
      $('#milestonesContainer').appendChild(div);
    });

    $('#saveGoalBtn').addEventListener('click', () => {
      const title = $('#goalTitle').value.trim();
      if (!title) { $('#goalTitle').style.borderColor = 'var(--accent)'; return; }

      const milestoneInputs = $$('.milestone-input');
      const milestones = [];
      const oldMilestones = goal.milestones || [];
      milestoneInputs.forEach((inp, i) => {
        const text = inp.value.trim();
        if (text) {
          milestones.push({
            text,
            done: oldMilestones[i] ? oldMilestones[i].done : false,
          });
        }
      });

      saveGoal({
        title,
        description: $('#goalDesc').value.trim(),
        milestones,
        completed: $('#goalCompleted').checked,
        createdAt: goal.createdAt || Date.now(),
      }, goalId);
      Modal.close();
    });
  }

  function parseGoalMarkdown(markdown, fileName) {
    const lines = markdown.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
    const titleMatch = lines.find(line => /^#(?!#)\s+\S/.test(line));
    const title = titleMatch ? titleMatch.replace(/^#\s+/, '').trim() : fileName.replace(/\.md$/i, '').trim();
    const checklistItems = lines
      .map(line => line.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.+?)\s*$/))
      .filter(Boolean)
      .map(match => ({ text: match[2].trim(), done: match[1].toLowerCase() === 'x' }));
    const milestones = checklistItems.length > 0
      ? checklistItems
      : lines
        .map(line => line.match(/^##(?!#)\s+(.+?)\s*$/))
        .filter(Boolean)
        .map(match => ({ text: match[1].trim(), done: false }));

    if (!title || milestones.length === 0) return null;
    return { title, milestones };
  }

  function importGoalMarkdown(file) {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      const goal = parseGoalMarkdown(String(reader.result || ''), file.name);
      if (!goal) {
        alert('Unable to import this file. Add a # goal title and either Markdown checkboxes or ## milestones.');
        return;
      }
      saveGoal(goal);
    });
    reader.addEventListener('error', () => alert('Unable to read the selected Markdown file.'));
    reader.readAsText(file);
  }

  window._editGoal = (id) => openGoalModal(id);
  window._deleteGoal = (id) => {
    if (confirm('Delete this goal?')) {
      Store.saveGoals(Store.getGoals().filter(g => g.id !== id));
      renderGoals();
      renderHome();
    }
  };
  window._toggleMilestone = (goalId, index) => {
    const goals = Store.getGoals();
    const g = goals.find(x => x.id === goalId);
    if (g && g.milestones && g.milestones[index] !== undefined) {
      g.milestones[index].done = !g.milestones[index].done;
      const completedMs = g.milestones.filter(m => m.done).length;
      g.progress = Math.round((completedMs / g.milestones.length) * 100);
      Store.saveGoals(goals);
      renderGoals();
      renderHome();
    }
  };

  function initGoals() {
    $('#addGoalBtn').addEventListener('click', () => openGoalModal());
    const markdownInput = $('#goalsMarkdownInput');
    $('#importGoalsBtn').addEventListener('click', () => markdownInput.click());
    markdownInput.addEventListener('change', () => {
      const [file] = markdownInput.files;
      if (file) importGoalMarkdown(file);
      markdownInput.value = '';
    });
    renderGoals();
  }

  // =========================================================
  // FOCUS TIMER
  // =========================================================
  let timerInterval = null;
  let timerSeconds = 25 * 60;
  let timerTotalSeconds = 25 * 60;
  let timerRunning = false;
  let timerMode = 'pomodoro'; // 'pomodoro' | 'custom'
  let pomodoroPhase = 'focus'; // 'focus' | 'break'

  function initTimer() {
    const circumference = 2 * Math.PI * 130;
    const ringFill = $('#timerRingFill');
    ringFill.style.strokeDasharray = circumference;
    ringFill.style.strokeDashoffset = '0';

    updateTimerDisplay();

    // Mode tabs
    $('#timerModeTabs').addEventListener('click', e => {
      const tab = e.target.closest('.timer-mode-tab');
      if (!tab) return;
      $$('.timer-mode-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      timerMode = tab.dataset.mode;
      resetTimer();

      $('#customDurationWrap').style.display = timerMode === 'custom' ? 'flex' : 'none';

      if (timerMode === 'pomodoro') {
        pomodoroPhase = 'focus';
        timerSeconds = 25 * 60;
        timerTotalSeconds = 25 * 60;
        $('#timerLabel').textContent = 'Focus';
      } else {
        timerSeconds = 30 * 60;
        timerTotalSeconds = 30 * 60;
        $('#timerLabel').textContent = 'Custom';
      }
      updateTimerDisplay();
    });

    // Custom set
    $('#setCustomBtn').addEventListener('click', () => {
      const mins = parseInt($('#customMinutes').value) || 30;
      timerSeconds = mins * 60;
      timerTotalSeconds = mins * 60;
      updateTimerDisplay();
    });

    // Controls
    $('#timerStartBtn').addEventListener('click', startTimer);
    $('#timerPauseBtn').addEventListener('click', pauseTimer);
    $('#timerResetBtn').addEventListener('click', resetTimer);
  }

  function updateTimerDisplay() {
    const mins = Math.floor(timerSeconds / 60);
    const secs = timerSeconds % 60;
    $('#timerTime').textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const circumference = 2 * Math.PI * 130;
    const progress = timerTotalSeconds > 0 ? timerSeconds / timerTotalSeconds : 1;
    const offset = circumference * (1 - progress);
    $('#timerRingFill').style.strokeDashoffset = offset;
  }

  function startTimer() {
    if (timerRunning) return;
    timerRunning = true;
    $('#timerStartBtn').disabled = true;
    $('#timerPauseBtn').disabled = false;

    timerInterval = setInterval(() => {
      timerSeconds--;
      updateTimerDisplay();
      if (timerSeconds <= 0) {
        clearInterval(timerInterval);
        timerRunning = false;
        onTimerFinish();
      }
    }, 1000);
  }

  function pauseTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    $('#timerStartBtn').disabled = false;
    $('#timerPauseBtn').disabled = true;
  }

  function resetTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    $('#timerStartBtn').disabled = false;
    $('#timerPauseBtn').disabled = true;

    if (timerMode === 'pomodoro') {
      pomodoroPhase = 'focus';
      timerSeconds = 25 * 60;
      timerTotalSeconds = 25 * 60;
      $('#timerLabel').textContent = 'Focus';
    } else {
      const mins = parseInt($('#customMinutes').value) || 30;
      timerSeconds = mins * 60;
      timerTotalSeconds = mins * 60;
    }
    updateTimerDisplay();
  }

  function onTimerFinish() {
    // Play sound
    playNotificationSound();

    // Browser notification
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('ODIN Timer', { body: timerMode === 'pomodoro' ? `${pomodoroPhase === 'focus' ? 'Focus' : 'Break'} session complete!` : 'Timer complete!' });
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission();
      }
    }

    // Pomodoro auto-switch
    if (timerMode === 'pomodoro') {
      if (pomodoroPhase === 'focus') {
        pomodoroPhase = 'break';
        timerSeconds = 5 * 60;
        timerTotalSeconds = 5 * 60;
        $('#timerLabel').textContent = 'Break';
      } else {
        pomodoroPhase = 'focus';
        timerSeconds = 25 * 60;
        timerTotalSeconds = 25 * 60;
        $('#timerLabel').textContent = 'Focus';
      }
      updateTimerDisplay();
    }

    $('#timerStartBtn').disabled = false;
    $('#timerPauseBtn').disabled = true;
  }

  function playNotificationSound() {
    // Generate a beep using Web Audio API
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.8);

      // Second beep
      setTimeout(() => {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.frequency.value = 1100;
        osc2.type = 'sine';
        gain2.gain.setValueAtTime(0.3, ctx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        osc2.start(ctx.currentTime);
        osc2.stop(ctx.currentTime + 0.6);
      }, 300);
    } catch (e) {
      // Fallback: try the audio element
      const audio = $('#notifSound');
      if (audio) audio.play().catch(() => { });
    }
  }

  // =========================================================
  // FINANCE
  // =========================================================
  function initFinance() {
    const savedUrl = Store.getFinanceUrl();
    if (savedUrl) {
      loadFintrack(savedUrl);
      $('#fintractkUrl').value = savedUrl;
    }

    $('#loadFintrackBtn').addEventListener('click', () => {
      const url = $('#fintractkUrl').value.trim();
      if (url) {
        Store.saveFinanceUrl(url);
        loadFintrack(url);
      }
    });
  }

  function loadFintrack(url) {
    $('#financePlaceholder').style.display = 'none';
    $('#financeEmbed').style.display = 'block';
    $('#financeIframe').src = url;
  }

  // =========================================================
  // ROBOTICS
  // =========================================================
  function renderRobotics() {
    const projects = Store.getRoboticsProjects();

    if (projects.length === 0) {
      $('#roboticsList').innerHTML = `
        <div class="robotics-card" style="border-style:dashed;opacity:0.6">
          <div class="robotics-card-title">Future Feature</div>
          <div class="robotics-card-desc">Project tracking and experiment logs — coming soon</div>
        </div>
        <div class="robotics-card" style="border-style:dashed;opacity:0.6">
          <div class="robotics-card-title">Hardware Inventory</div>
          <div class="robotics-card-desc">Component lists and hardware management — coming soon</div>
        </div>`;
      return;
    }

    $('#roboticsList').innerHTML = projects.map(p => `
      <div class="robotics-card" data-id="${p.id}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start">
          <div>
            <div class="robotics-card-title">${escHtml(p.title)}</div>
            <div class="robotics-card-desc">${escHtml(p.description || 'No description')}</div>
          </div>
          <div class="task-actions" style="opacity:1">
            <button class="task-action-btn" onclick="window._editRobotics('${p.id}')" title="Edit">${ICONS.edit}</button>
            <button class="task-action-btn" onclick="window._deleteRobotics('${p.id}')" title="Delete">${ICONS.trash}</button>
          </div>
        </div>
      </div>`).join('');
  }

  function roboticsFormHTML(project = {}) {
    return `
      <div class="form-group">
        <label class="form-label">Project Title</label>
        <input type="text" class="form-input" id="roboticsTitle" value="${escHtml(project.title || '')}" placeholder="Project title" />
      </div>
      <div class="form-group">
        <label class="form-label">Description</label>
        <textarea class="form-textarea" id="roboticsDesc" placeholder="Project description">${escHtml(project.description || '')}</textarea>
      </div>
      <div class="modal-actions">
        <button class="btn btn-secondary" onclick="document.getElementById('modalOverlay').classList.remove('active')">Cancel</button>
        <button class="btn btn-primary" id="saveRoboticsBtn">${project.id ? 'Update' : 'Create'} Project</button>
      </div>`;
  }

  function openRoboticsModal(projectId = null) {
    const projects = Store.getRoboticsProjects();
    const project = projectId ? projects.find(p => p.id === projectId) : {};
    Modal.open(projectId ? 'Edit Project' : 'New Robotics Project', roboticsFormHTML(project));

    $('#saveRoboticsBtn').addEventListener('click', () => {
      const title = $('#roboticsTitle').value.trim();
      if (!title) { $('#roboticsTitle').style.borderColor = 'var(--accent)'; return; }

      const data = {
        id: projectId || uid(),
        title,
        description: $('#roboticsDesc').value.trim(),
        createdAt: project.createdAt || Date.now(),
      };

      let all = Store.getRoboticsProjects();
      if (projectId) {
        all = all.map(p => p.id === projectId ? data : p);
      } else {
        all.unshift(data);
      }
      Store.saveRoboticsProjects(all);
      Modal.close();
      renderRobotics();
    });
  }

  window._editRobotics = (id) => openRoboticsModal(id);
  window._deleteRobotics = (id) => {
    if (confirm('Delete this project?')) {
      Store.saveRoboticsProjects(Store.getRoboticsProjects().filter(p => p.id !== id));
      renderRobotics();
    }
  };

  function initRobotics() {
    $('#addRoboticsBtn').addEventListener('click', () => openRoboticsModal());

    // Load saved notes
    $('#roboticsNotes').value = Store.getRoboticsNotes();
    $('#saveRoboticsNotesBtn').addEventListener('click', () => {
      Store.saveRoboticsNotes($('#roboticsNotes').value);
      const btn = $('#saveRoboticsNotesBtn');
      btn.textContent = '✓ Saved';
      setTimeout(() => btn.textContent = 'Save Notes', 1500);
    });

    renderRobotics();
  }

  // =========================================================
  // PERSONAL VAULT (NOTES)
  // =========================================================
  function renderNotes() {
    const notes = Store.getNotes();

    if (notes.length === 0) {
      $('#notesList').innerHTML = `<div class="empty-state" style="grid-column:1/-1">${ICONS.inbox}<h3>Your vault is empty</h3><p>Create a note to get started</p></div>`;
      return;
    }

    $('#notesList').innerHTML = notes.map(n => `
      <div class="note-card" data-id="${n.id}" onclick="window._openNote('${n.id}')">
        <div style="display:flex;justify-content:space-between;align-items:flex-start">
          <div class="note-title">${escHtml(n.title)}</div>
          <div class="task-actions" style="opacity:1">
            <button class="task-action-btn" onclick="event.stopPropagation();window._editNote('${n.id}')" title="Edit">${ICONS.edit}</button>
            <button class="task-action-btn" onclick="event.stopPropagation();window._deleteNote('${n.id}')" title="Delete">${ICONS.trash}</button>
          </div>
        </div>
        <div class="note-preview">${escHtml(n.content)}</div>
        <div class="note-timestamp">${formatTimestamp(n.updatedAt || n.createdAt)}</div>
      </div>`).join('');
  }

  function noteFormHTML(note = {}) {
    return `
      <div class="form-group">
        <label class="form-label">Title</label>
        <input type="text" class="form-input" id="noteTitle" value="${escHtml(note.title || '')}" placeholder="Note title" />
      </div>
      <div class="form-group">
        <label class="form-label">Content</label>
        <textarea class="form-textarea" id="noteContent" style="min-height:160px" placeholder="Write your note...">${escHtml(note.content || '')}</textarea>
      </div>
      <div class="modal-actions">
        <button class="btn btn-secondary" onclick="document.getElementById('modalOverlay').classList.remove('active')">Cancel</button>
        <button class="btn btn-primary" id="saveNoteBtn">${note.id ? 'Update' : 'Create'} Note</button>
      </div>`;
  }

  function openNoteModal(noteId = null) {
    const notes = Store.getNotes();
    const note = noteId ? notes.find(n => n.id === noteId) : {};
    Modal.open(noteId ? 'Edit Note' : 'New Note', noteFormHTML(note));

    $('#saveNoteBtn').addEventListener('click', () => {
      const title = $('#noteTitle').value.trim();
      if (!title) { $('#noteTitle').style.borderColor = 'var(--accent)'; return; }

      const data = {
        id: noteId || uid(),
        title,
        content: $('#noteContent').value.trim(),
        createdAt: note.createdAt || Date.now(),
        updatedAt: Date.now(),
      };

      let all = Store.getNotes();
      if (noteId) {
        all = all.map(n => n.id === noteId ? data : n);
      } else {
        all.unshift(data);
      }
      Store.saveNotes(all);
      Modal.close();
      renderNotes();
    });
  }

  window._editNote = (id) => openNoteModal(id);
  window._openNote = (id) => {
    const note = Store.getNotes().find(n => n.id === id);
    if (!note) return;
    Modal.open(escHtml(note.title), `
      <div style="font-size:0.85rem;color:var(--neutral-text);line-height:1.8;white-space:pre-wrap">${escHtml(note.content)}</div>
      <div style="margin-top:16px;font-size:0.7rem;color:var(--neutral-muted)">${formatTimestamp(note.updatedAt || note.createdAt)}</div>
      <div class="modal-actions">
        <button class="btn btn-secondary" onclick="document.getElementById('modalOverlay').classList.remove('active')">Close</button>
        <button class="btn btn-primary" onclick="window._editNote('${id}')">Edit</button>
      </div>`);
  };
  window._deleteNote = (id) => {
    if (confirm('Delete this note?')) {
      Store.saveNotes(Store.getNotes().filter(n => n.id !== id));
      renderNotes();
    }
  };

  function initNotes() {
    $('#addNoteBtn').addEventListener('click', () => openNoteModal());
    renderNotes();
  }

  // =========================================================
  // REQUEST NOTIFICATION PERMISSION
  // =========================================================
  function requestNotifPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      // Will be requested when timer finishes
    }
  }

  // =========================================================
  // GLOBAL KEYBOARD SHORTCUTS
  // =========================================================
  function initGlobalShortcuts() {
    document.addEventListener('keydown', e => {
      // Ignore if modal is open or user is typing in an input
      if ($('#modalOverlay').classList.contains('active')) return;
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA' || document.activeElement.tagName === 'SELECT')) return;

      // Backslash '\' — open create modal for current page
      if (e.key === '\\') {
        e.preventDefault();
        if ($('#page-tasks').classList.contains('active')) {
          openTaskModal();
        } else if ($('#page-goals').classList.contains('active')) {
          openGoalModal();
        } else if ($('#page-personal').classList.contains('active')) {
          openNoteModal();
        } else if ($('#page-calendar').classList.contains('active')) {
          openEventModal(todayISO());
        }
      }
    });
  }

  // =========================================================
  // INIT
  // =========================================================
  function init() {
    Modal.init();
    initNav();
    renderHome();
    initTasks();
    initCalendar();
    initGoals();
    initTimer();
    initFinance();
    initRobotics();
    initNotes();
    initGlobalShortcuts();
    requestNotifPermission();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
