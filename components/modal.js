// modal.js — Alarm Detail Modal
// Opens on equipment node click, shows full alarm stats, remediation steps, and hold-to-confirm actions

const MODAL = (() => {
  let currentAlarmId = null;

  function getLiveAlarm(alarmId) {
    // Prefer live state from APP if available, fall back to static data
    if (typeof APP !== 'undefined' && APP._alarms) {
      const live = APP._alarms.find(a => a.id === alarmId);
      if (live) return live;
    }
    return ALARMS.find(a => a.id === alarmId);
  }

  function open(alarmId) {
    const alarm = getLiveAlarm(alarmId);
    if (!alarm) return;
    currentAlarmId = alarmId;

    const overlay = document.getElementById('modal-overlay');
    const titleEl = document.getElementById('modal-title');
    const bodyEl  = document.getElementById('modal-body');
    const noteEl  = document.getElementById('modal-note');

    // Header
    titleEl.textContent = alarm.title;
    titleEl.style.color = alarm.severity === 'critical' ? 'var(--red)' : 'var(--yellow)';
    overlay.querySelector('.modal').style.borderColor =
      alarm.severity === 'critical' ? 'rgba(255,59,59,0.35)' : 'rgba(255,179,0,0.3)';

    // Subheader: ID + time
    let html = `
      <div class="modal-subhdr">
        <span class="modal-alarm-id">ID: ${alarm.id}</span>
        <span class="modal-alarm-state ${alarm.state}">${alarm.state.replace('unacknowledged', 'UNACKNOWLEDGED').toUpperCase()}</span>
      </div>
      <div class="modal-zone">📍 ${alarm.location}</div>`;

    // Stats grid
    html += `<div class="modal-stats-grid">`;
    alarm.stats.forEach(s => {
      html += `
        <div class="stat-block">
          <div class="stat-label">${s.label}</div>
          <div class="stat-val">${s.value}</div>
        </div>`;
    });
    html += `</div>`;

    // Remediation steps
    html += `<div class="modal-steps-title">CORRECTIVE ACTIONS</div>`;
    html += `<ol class="modal-steps">`;
    alarm.remediation_steps.forEach(step => {
      html += `<li>${step}</li>`;
    });
    html += `</ol>`;

    bodyEl.innerHTML = html;

    // Action buttons
    const actionsEl = document.getElementById('modal-actions');
    actionsEl.innerHTML = '';
    if (alarm.actions) {
      alarm.actions.forEach((action, idx) => {
        const btn = document.createElement('button');
        btn.className = `ma-btn ${action.type === 'escalate' ? 'ma-esc' : 'ma-primary'}`;
        btn.id = `modal-action-${idx}`;
        btn.innerHTML = `<div class="hold-bar"></div>${action.label}`;
        ALARM_CARDS.attachHoldConfirm(btn, () => {
          if (action.type === 'escalate') {
            APP.escalateAlarm(alarm.id);
          } else {
            APP.executeAction(alarm.id, idx);
          }
          close();
        });
        actionsEl.appendChild(btn);
      });
    }

    // Shelve button inside modal footer
    if (!alarm.shelve_active) {
      const shelveBtn = document.createElement('button');
      shelveBtn.className = 'ma-btn ma-shelve';
      shelveBtn.id = 'modal-shelve-btn';
      shelveBtn.innerHTML = '⏸ Shelve Alarm';
      shelveBtn.addEventListener('click', () => {
        close();
        APP.promptShelve(alarm.id);
      });
      actionsEl.appendChild(shelveBtn);
    }

    // Camera link
    if (alarm.camera_id) {
      const camBtn = document.createElement('button');
      camBtn.className = 'ma-btn ma-cam';
      camBtn.innerHTML = `📷 ${alarm.camera_id}`;
      camBtn.addEventListener('click', () => {
        OVERLAY.open(alarm.camera_id, alarm.location);
      });
      actionsEl.appendChild(camBtn);
    }

    noteEl.textContent = '⟵ Hold button 2 seconds to confirm action';

    overlay.classList.add('open');
  }

  function close() {
    const overlay = document.getElementById('modal-overlay');
    overlay.classList.remove('open');
    currentAlarmId = null;
  }

  function init() {
    const overlay = document.getElementById('modal-overlay');
    const closeBtn = document.getElementById('modal-close');

    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', e => {
      if (e.target === overlay) close();
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
    });
  }

  return { open, close, init };
})();
