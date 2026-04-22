// alarm-card.js — Alarm Card Renderer
// Manages the full ISA-18.2 alarm lifecycle: unacknowledged → acknowledged → shelved → resolved

const ALARM_CARDS = (() => {

  function formatElapsed(seconds) {
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m ago`;
  }

  function getStateClass(alarm) {
    if (alarm.state === 'shelved') return 'shelved';
    if (alarm.state === 'acknowledged') return 'acked';
    return alarm.severity === 'critical' ? 'crit' : 'warn';
  }

  function buildCard(alarm, onAck, onShelve, onAction, onEscalate, onCamera) {
    const div = document.createElement('div');
    div.className = `ai ${getStateClass(alarm)}`;
    div.id = `alarm-card-${alarm.id}`;
    div.setAttribute('data-alarm-id', alarm.id);

    const isCrit = alarm.severity === 'critical';
    const isUnack = alarm.state === 'unacknowledged';
    const isAcked = alarm.state === 'acknowledged';
    const isShelved = alarm.state === 'shelved';

    // State badge
    let stateBadge = '';
    if (isAcked)   stateBadge = '<span class="alarm-state-badge acked-badge">✓ ACK</span>';
    if (isShelved) stateBadge = '<span class="alarm-state-badge shelved-badge">⏸ SHELVED</span>';

    // Shelve countdown
    let shelveTimer = '';
    if (isShelved && alarm.shelve_expiry) {
      const rem = Math.max(0, Math.floor((new Date(alarm.shelve_expiry) - Date.now()) / 1000));
      const hh = Math.floor(rem / 3600), mm = Math.floor((rem % 3600) / 60), ss = rem % 60;
      shelveTimer = `<span class="shelve-countdown" data-alarm="${alarm.id}">Shelved: ${hh}h ${String(mm).padStart(2,'0')}m ${String(ss).padStart(2,'0')}s</span>`;
    }

    // Camera button
    const camBtn = alarm.camera_id
      ? `<button class="cam-btn" data-alarm="${alarm.id}" title="View Camera ${alarm.camera_id}">📷</button>`
      : '';

    // ACK button
    const ackBtn = isUnack
      ? `<button class="ack-btn" data-alarm="${alarm.id}">ACK</button>`
      : '';

    // Hint (only for unack critical)
    const hint = (isCrit && isUnack)
      ? `<div class="ai-hint cr">${alarm.hint}</div>`
      : (alarm.severity === 'warning' && isUnack)
        ? `<div class="ai-hint wr">${alarm.hint}</div>`
        : '';

    // Quick actions (only for critical unack)
    let qaButtons = '';
    if (isCrit && isUnack && alarm.actions) {
      const [primary, esc] = alarm.actions;
      qaButtons = `
        <div class="ai-qa">
          <button class="qa-btn qa-primary" data-alarm="${alarm.id}" data-action="0" title="Hold 2s to confirm">
            <div class="hold-bar"></div>${primary ? primary.label : 'Activate Backup'}
          </button>
          <button class="qa-btn qa-esc" data-alarm="${alarm.id}" data-action="1" title="Hold 2s to escalate">
            <div class="hold-bar"></div>${esc ? esc.label : 'Escalate'}
          </button>
        </div>`;
    }

    // Shelve button (all un-resolved)
    const shelveBtn = !isShelved
      ? `<button class="shelve-btn" data-alarm="${alarm.id}" title="Shelve alarm">⏸ Shelve</button>`
      : '';

    div.innerHTML = `
      <div class="ai-top">
        <div class="sdot ${isCrit ? 'cr' : 'wr'}"></div>
        <div class="ai-name ${isCrit ? 'cr' : ''}">${alarm.title}</div>
        ${stateBadge}
        <div class="ai-actions-right">
          ${camBtn}
          ${ackBtn}
        </div>
      </div>
      <div class="ai-meta">
        <span class="ai-loc">📍 ${alarm.location}</span>
        <span class="ai-time">${formatElapsed(alarm.elapsed_seconds)}</span>
      </div>
      ${shelveTimer}
      ${hint}
      ${qaButtons}
      <div class="ai-footer">
        ${shelveBtn}
        ${!isUnack ? `<button class="open-modal-btn" data-alarm="${alarm.id}">View Detail →</button>` : ''}
      </div>
    `;

    // === Event Bindings ===
    // ACK
    const ackEl = div.querySelector('.ack-btn');
    if (ackEl) ackEl.addEventListener('click', () => onAck && onAck(alarm.id));

    // Shelve
    const shelveEl = div.querySelector('.shelve-btn');
    if (shelveEl) shelveEl.addEventListener('click', () => onShelve && onShelve(alarm.id));

    // Hold-to-confirm actions
    div.querySelectorAll('.qa-btn').forEach(btn => {
      attachHoldConfirm(btn, () => {
        const idx = parseInt(btn.getAttribute('data-action') || '0');
        const action = alarm.actions && alarm.actions[idx];
        if (action && action.type === 'escalate') onEscalate && onEscalate(alarm.id);
        else onAction && onAction(alarm.id, idx);
      });
    });

    // Camera
    const camEl = div.querySelector('.cam-btn');
    if (camEl) camEl.addEventListener('click', () => onCamera && onCamera(alarm.camera_id, alarm.location));

    // Open modal
    const modalEl = div.querySelector('.open-modal-btn');
    if (modalEl) modalEl.addEventListener('click', () => {
      if (typeof MODAL !== 'undefined') MODAL.open(alarm.id);
    });

    return div;
  }

  function attachHoldConfirm(btn, onConfirm) {
    let raf = null, startTime = null;
    const bar = btn.querySelector('.hold-bar');

    function onDown(e) {
      e.preventDefault();
      startTime = performance.now();
      function frame(now) {
        const elapsed = now - startTime;
        const pct = Math.min(elapsed / 2000, 1);
        if (bar) bar.style.width = (pct * 100) + '%';
        if (pct < 1) {
          raf = requestAnimationFrame(frame);
        } else {
          onConfirm();
          reset();
        }
      }
      raf = requestAnimationFrame(frame);
    }

    function reset() {
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      startTime = null;
      if (bar) { bar.style.transition = 'width 0.2s ease'; bar.style.width = '0'; }
      setTimeout(() => { if (bar) bar.style.transition = 'none'; }, 220);
    }

    btn.addEventListener('mousedown', onDown);
    btn.addEventListener('touchstart', onDown, { passive: false });
    btn.addEventListener('mouseup', reset);
    btn.addEventListener('mouseleave', reset);
    btn.addEventListener('touchend', reset);
  }

  function renderList(containerId, alarms, callbacks) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    // Sort: unacknowledged critical first, then by severity, then by elapsed desc
    const sorted = [...alarms].sort((a, b) => {
      const stateOrder = { unacknowledged: 0, acknowledged: 1, shelved: 2 };
      const sevOrder   = { critical: 0, warning: 1 };
      if (stateOrder[a.state] !== stateOrder[b.state]) return stateOrder[a.state] - stateOrder[b.state];
      if (sevOrder[a.severity] !== sevOrder[b.severity]) return sevOrder[a.severity] - sevOrder[b.severity];
      return b.elapsed_seconds - a.elapsed_seconds;
    });

    sorted.forEach(alarm => {
      const card = buildCard(alarm, callbacks.onAck, callbacks.onShelve, callbacks.onAction, callbacks.onEscalate, callbacks.onCamera);
      container.appendChild(card);
    });
  }

  function dismissCard(alarmId) {
    const card = document.getElementById(`alarm-card-${alarmId}`);
    if (card) {
      card.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
      card.style.opacity = '0';
      card.style.transform = 'translateX(30px)';
      setTimeout(() => card.remove(), 520);
    }
  }

  function updateCard(alarm, callbacks) {
    const existing = document.getElementById(`alarm-card-${alarm.id}`);
    if (!existing) return;
    const newCard = buildCard(alarm, callbacks.onAck, callbacks.onShelve, callbacks.onAction, callbacks.onEscalate, callbacks.onCamera);
    existing.replaceWith(newCard);
  }

  return { renderList, updateCard, dismissCard, attachHoldConfirm };
})();
