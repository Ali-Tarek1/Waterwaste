// app.js — WasteWater SCADA v2 Application Logic
// Handles: clock, shift countdown, tabs, alarm lifecycle, simulation, WQ rendering, history strip

const APP = (() => {

  // ── State ──────────────────────────────────────────────────────────
  let activeTab = 'overview';
  let alarms = JSON.parse(JSON.stringify(ALARMS)); // deep clone
  let wqParams = JSON.parse(JSON.stringify(WATER_QUALITY));
  let historyItems = [
    { name: 'Blower Overload',       zone: 'Z-03 · Aeration Tank 1', op: 'OA', action: 'ACK', time: '14:22' },
    { name: 'Low Pressure — Line 3', zone: 'Z-01 · Intake Zone',      op: 'SR', action: 'ACK', time: '15:07' },
    { name: 'Level Sensor Drift',    zone: 'Z-02 · Primary Clarifier', op: 'OA', action: 'SHV', time: '16:14' }
  ];
  const SHIFT_DURATION_S = 8 * 3600;
  const shiftStart = Date.now() - (4 * 3600 + 53 * 60) * 1000; // 4h53m into shift
  let shelveTarget = null;
  let filterState = 'all';

  // ── Clock & Shift ───────────────────────────────────────────────────
  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2,'0');
    const mm = String(now.getMinutes()).padStart(2,'0');
    const ss = String(now.getSeconds()).padStart(2,'0');
    const ltEl = document.getElementById('lt');
    if (ltEl) ltEl.textContent = `${hh}:${mm}:${ss}`;

    const ldEl = document.getElementById('ld');
    if (ldEl) {
      const opts = { weekday:'long', day:'numeric', month:'short', year:'numeric' };
      ldEl.textContent = now.toLocaleDateString('en-GB', opts);
    }

    // Shift countdown
    const elapsed = (Date.now() - shiftStart) / 1000;
    const remaining = Math.max(0, Math.floor(SHIFT_DURATION_S - elapsed));
    const rh = Math.floor(remaining / 3600);
    const rm = Math.floor((remaining % 3600) / 60);
    const shiftEl = document.getElementById('shift-rem');
    if (shiftEl) {
      shiftEl.textContent = `Shift ends in ${rh}h ${String(rm).padStart(2,'0')}m`;
      if (remaining <= 1800) shiftEl.classList.add('amber');
      else shiftEl.classList.remove('amber');
    }

    // Shelve countdowns
    alarms.forEach(a => {
      if (a.state === 'shelved' && a.shelve_expiry) {
        const rem = Math.max(0, Math.floor((new Date(a.shelve_expiry) - Date.now()) / 1000));
        if (rem === 0) {
          a.state = 'unacknowledged';
          delete a.shelve_expiry;
          renderAlarms();
          updateCritBadge();
        }
        const el = document.querySelector(`.shelve-countdown[data-alarm="${a.id}"]`);
        if (el) {
          const hh2 = Math.floor(rem / 3600), mm2 = Math.floor((rem % 3600) / 60), ss2 = rem % 60;
          el.textContent = `Shelved: ${hh2}h ${String(mm2).padStart(2,'0')}m ${String(ss2).padStart(2,'0')}s`;
        }
      }
    });

    // Elapsed seconds
    alarms.forEach(a => {
      if (a.state !== 'shelved') {
        a.elapsed_seconds = Math.floor((Date.now() - new Date(a.timestamp).getTime()) / 1000);
      }
    });
  }

  // ── Tab Switching ───────────────────────────────────────────────────
  function initTabs() {
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        switchTab(tab.getAttribute('data-tab'));
      });
    });
  }

  function switchTab(tabId) {
    if (!tabId || tabId === activeTab) return;
    activeTab = tabId;

    // Update tab active states
    document.querySelectorAll('.tab').forEach(t => {
      t.classList.toggle('act', t.getAttribute('data-tab') === tabId);
    });

    // Show/hide panels
    const overview = document.getElementById('panel-overview');
    const alarmsP  = document.getElementById('panel-alarms');
    const processP = document.getElementById('panel-process');
    const lp = document.getElementById('lp');
    const rp = document.getElementById('rp');
    const bm = document.getElementById('bm');
    const hs = document.getElementById('hist-strip');

    if (tabId === 'overview') {
      overview.classList.remove('hidden');
      alarmsP.classList.remove('active');
      processP.classList.remove('active');
      [lp,rp,bm,hs].forEach(el => { if(el) el.style.display = ''; });
    } else if (tabId === 'alarms') {
      overview.classList.add('hidden');
      alarmsP.classList.add('active');
      processP.classList.remove('active');
      [lp,rp].forEach(el => { if(el) el.style.display = 'none'; });
      if(bm) bm.style.display = 'none';
      if(hs) hs.style.display = 'none';
      renderAlarmCenter();
    } else if (tabId === 'process') {
      overview.classList.add('hidden');
      alarmsP.classList.remove('active');
      processP.classList.add('active');
      [lp,rp].forEach(el => { if(el) el.style.display = 'none'; });
      if(bm) bm.style.display = 'none';
      if(hs) hs.style.display = 'none';
      renderProcessDetail();
    }
  }

  // ── Critical Badge ──────────────────────────────────────────────────
  function updateCritBadge() {
    const critCount = alarms.filter(a => a.severity === 'critical' && a.state === 'unacknowledged').length;
    const badge = document.getElementById('hdr-crit');
    const tabBadge = document.getElementById('alarm-tab-badge');

    if (badge) {
      badge.querySelector('span:last-child').textContent = ` ${critCount} Critical`;
      if (critCount > 0) {
        badge.classList.remove('zero-crit');
        badge.classList.add('blink');
      } else {
        badge.classList.add('zero-crit');
        badge.classList.remove('blink');
      }
    }
    if (tabBadge) {
      const total = alarms.filter(a => a.state === 'unacknowledged').length;
      tabBadge.textContent = total > 0 ? total : '';
      tabBadge.style.display = total > 0 ? '' : 'none';
    }
  }

  // ── Alarm Callbacks ─────────────────────────────────────────────────
  const alarmCallbacks = {
    onAck:      (id) => ackAlarm(id),
    onShelve:   (id) => promptShelve(id),
    onAction:   (id, idx) => executeAction(id, idx),
    onEscalate: (id) => escalateAlarm(id),
    onCamera:   (camId, loc) => OVERLAY.open(camId, loc)
  };

  function ackAlarm(id) {
    const alarm = alarms.find(a => a.id === id);
    if (!alarm || alarm.state !== 'unacknowledged') return;
    alarm.state = 'acknowledged';
    alarm.ack_log.push({ op: 'OA', timestamp: new Date().toISOString() });

    // Add to history
    addHistory(alarm.title, alarm.location.split(' · ')[0], 'OA', 'ACK');

    renderAlarms();
    updateCritBadge();

    // Dismiss after 3s
    setTimeout(() => {
      alarm.state = 'resolved';
      renderAlarms();
      updateCritBadge();
    }, 3000);
  }

  function promptShelve(id) {
    shelveTarget = id;
    const alarm = alarms.find(a => a.id === id);
    if (!alarm) return;
    const dialog = document.getElementById('shelve-dialog');
    if (!dialog) return;
    dialog.querySelector('.shelve-alarm-title').textContent = alarm.title;
    dialog.querySelector('#shelve-reason').value = '';
    dialog.querySelector('#shelve-duration').value = '1';
    dialog.classList.add('open');
  }

  function confirmShelve() {
    if (!shelveTarget) return;
    const dialog = document.getElementById('shelve-dialog');
    const reason = dialog.querySelector('#shelve-reason').value.trim();
    const duration = parseInt(dialog.querySelector('#shelve-duration').value) || 1;

    if (!reason) {
      dialog.querySelector('#shelve-reason').focus();
      dialog.querySelector('#shelve-reason').style.borderColor = 'rgba(255,59,59,.5)';
      return;
    }

    const alarm = alarms.find(a => a.id === shelveTarget);
    if (alarm) {
      alarm.state = 'shelved';
      alarm.shelve_reason = reason;
      alarm.shelve_expiry = new Date(Date.now() + duration * 3600000).toISOString();
      addHistory(alarm.title, alarm.location.split(' · ')[0], 'OA', 'SHV');
    }
    dialog.classList.remove('open');
    shelveTarget = null;
    renderAlarms();
    updateCritBadge();
  }

  function executeAction(id, actionIdx) {
    const alarm = alarms.find(a => a.id === id);
    if (!alarm) return;
    const action = alarm.actions && alarm.actions[actionIdx];
    addHistory(alarm.title, alarm.location.split(' · ')[0], 'OA', action ? action.label.split(' ')[0] : 'ACT');
    alarm.state = 'resolved';
    renderAlarms();
    updateCritBadge();
  }

  function escalateAlarm(id) {
    const alarm = alarms.find(a => a.id === id);
    if (!alarm) return;
    addHistory(alarm.title, alarm.location.split(' · ')[0], 'OA', 'ESC');
    alarm.state = 'acknowledged';
    renderAlarms();
    updateCritBadge();
  }

  // ── Render Alarms (Overview right panel) ───────────────────────────
  function renderAlarms() {
    const visible = alarms.filter(a => a.state !== 'resolved');
    ALARM_CARDS.renderList('alm-list-main', visible, alarmCallbacks);

    // Update count badges in header
    const crit = visible.filter(a => a.severity === 'critical').length;
    const warn = visible.filter(a => a.severity === 'warning').length;
    const countCrit = document.getElementById('alm-count-crit');
    const countWarn = document.getElementById('alm-count-warn');
    if (countCrit) countCrit.textContent = `● Crit ${crit}`;
    if (countWarn) countWarn.textContent = `● Warn ${warn}`;

    // Re-render alarm center if active
    if (activeTab === 'alarms') renderAlarmCenter();
  }

  // ── Render Alarm Center (60/40 split) ──────────────────────────────
  function renderAlarmCenter() {
    let visible = alarms.filter(a => a.state !== 'resolved');

    if (filterState !== 'all') {
      if (filterState === 'critical') visible = visible.filter(a => a.severity === 'critical');
      else if (filterState === 'warning') visible = visible.filter(a => a.severity === 'warning');
      else if (filterState === 'unack') visible = visible.filter(a => a.state === 'unacknowledged');
      else if (filterState === 'shelved') visible = visible.filter(a => a.state === 'shelved');
    }

    ALARM_CARDS.renderList('alm-list-full', visible, alarmCallbacks);

    // Analytics
    const total  = alarms.filter(a => a.state !== 'resolved').length;
    const crits  = alarms.filter(a => a.severity === 'critical' && a.state !== 'resolved').length;
    const shelved= alarms.filter(a => a.state === 'shelved').length;
    const acked  = alarms.filter(a => a.state === 'acknowledged').length;

    const el = (id) => document.getElementById(id);
    if (el('aa-total'))   el('aa-total').textContent   = total;
    if (el('aa-crit'))    el('aa-crit').textContent    = crits;
    if (el('aa-ack'))     el('aa-ack').textContent     = acked;
    if (el('aa-shelved')) el('aa-shelved').textContent = shelved;

    // Render read-only schematic in 40% panel
    SCHEMATIC.render('asp-schematic', true);
  }

  // ── Render Process Detail ───────────────────────────────────────────
  function renderProcessDetail() {
    SCHEMATIC.render('pd-schematic-inner', true);
  }

  // ── Water Quality ───────────────────────────────────────────────────
  function getWQStatus(param) {
    const v = param.value;
    const pl = param.permit_limit;
    const range = param.operational_range;
    const warningPct = param.warning_threshold_pct / 100;

    if (pl.type === 'maximum') {
      const warn = pl.value * (1 - warningPct);
      if (v >= pl.value) return 'crit';
      if (v >= warn)     return 'warn';
    } else if (pl.type === 'minimum') {
      const warn = pl.value * (1 + warningPct);
      if (v <= pl.value) return 'crit';
      if (v <= warn)     return 'warn';
    } else if (pl.type === 'range') {
      const lo = pl.min, hi = pl.max;
      const loWarn = lo + (lo === 0 ? 0.3 : lo * warningPct);
      const hiWarn = hi - hi * warningPct;
      if (v < lo || v > hi) return 'crit';
      if (v < loWarn || v > hiWarn) return 'warn';
    }
    return 'ok';
  }

  function getPermitProximityPct(param) {
    const v = param.value, pl = param.permit_limit, opr = param.operational_range;
    if (pl.type === 'maximum') {
      return Math.min(100, Math.max(0, (v / pl.value) * 100));
    } else if (pl.type === 'minimum') {
      const ref = opr.max || 12;
      return Math.min(100, Math.max(0, ((ref - v) / ref) * 100));
    } else if (pl.type === 'range') {
      const mid = (pl.min + pl.max) / 2;
      return Math.min(100, Math.max(0, (v / mid) * 50));
    }
    return 50;
  }

  function renderWaterQuality() {
    const container = document.getElementById('wq-grid');
    if (!container) return;
    container.innerHTML = '';

    wqParams.forEach(param => {
      const status = getWQStatus(param);
      const pct    = getPermitProximityPct(param);

      const div = document.createElement('div');
      div.className = `wq-c${status === 'warn' ? ' wq-warn' : status === 'crit' ? ' wq-crit' : ''}`;

      const stLabel = status === 'ok' ? '● Normal' : status === 'warn' ? '▲ Warning' : '⚠ Exceeded';
      const stCls   = status === 'ok' ? 'ok' : status === 'warn' ? 'warn' : 'crit';

      div.innerHTML = `
        <div class="wq-v">${param.value}<span class="wq-unit">${param.unit}</span></div>
        <div class="wq-l">${param.parameter}</div>
        <div class="wq-st ${stCls}">${stLabel}</div>
        <div class="wq-permit-bar"><div class="wq-permit-fill ${stCls}" style="width:${pct}%"></div></div>
        <div class="wq-tip">${param.tooltip}</div>`;
      container.appendChild(div);
    });
  }

  // ── History Strip ───────────────────────────────────────────────────
  function addHistory(name, zone, op, action) {
    const now = new Date();
    const t = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    historyItems.unshift({ name, zone, op, action, time: t });
    renderHistory();
  }

  function renderHistory() {
    const scroll = document.getElementById('hb-scroll');
    if (!scroll) return;
    scroll.innerHTML = '';
    historyItems.slice(0, 12).forEach((item, i) => {
      const div = document.createElement('div');
      div.className = 'hb-item' + (i === 0 ? ' hb-item-new' : '');
      div.innerHTML = `
        <div class="hb-dot"></div>
        <span class="hb-name">${item.name}</span>
        <span class="hb-loc">· ${item.zone}</span>
        <span class="hb-by">by ${item.op}</span>
        <span class="hb-t">${item.time}</span>`;
      scroll.appendChild(div);
    });
  }

  // ── Zone Strip ──────────────────────────────────────────────────────
  function renderZoneStrip() {
    const strip = document.getElementById('zone-strip-main');
    if (!strip) return;
    strip.innerHTML = '';
    ZONES.forEach(z => {
      const div = document.createElement('div');
      const cls = z.status === 'alert' ? 'zerr' : z.status === 'warning' ? 'zwrn' : z.status === 'nominal' ? 'zok' : '';
      const color = z.status === 'alert' ? 'var(--red)' : z.status === 'warning' ? 'var(--yellow)' : z.status === 'nominal' ? 'var(--c)' : 'var(--tm)';
      div.className = `zt ${cls}`;
      div.innerHTML = `<span class="zd" style="background:${color}"></span>${z.short}`;
      strip.appendChild(div);
    });
  }

  // ── Bottom Bar ──────────────────────────────────────────────────────
  function renderBottomBar() {
    // Zone health mini strip
    const bmZone = document.getElementById('bm-zone-row');
    if (bmZone) {
      bmZone.innerHTML = '';
      ZONES.forEach(z => {
        const col = z.status === 'alert' ? 'var(--red)' : z.status === 'warning' ? 'var(--yellow)' : 'var(--c)';
        const div = document.createElement('div');
        div.className = 'bm-zt';
        div.innerHTML = `<span class="zd" style="background:${col}"></span>${z.zone_id.replace('Z-0','Z')}`;
        bmZone.appendChild(div);
      });
    }
  }

  // ── KPI Simulation ──────────────────────────────────────────────────
  let inflowRate = 3840, outflowRate = 3610;
  let treatEff = 88, sysLoad = 71, energyKW = 2400;
  function simTick() {
    inflowRate  += (Math.random() - 0.48) * 15;
    outflowRate += (Math.random() - 0.50) * 12;
    treatEff    += (Math.random() - 0.50) * 0.2;
    sysLoad     += (Math.random() - 0.50) * 0.3;
    energyKW    += (Math.random() - 0.50) * 10;

    inflowRate  = Math.max(3200, Math.min(5000, inflowRate));
    outflowRate = Math.max(3000, Math.min(4800, outflowRate));
    treatEff    = Math.max(78, Math.min(96, treatEff));
    sysLoad     = Math.max(55, Math.min(85, sysLoad));
    energyKW    = Math.max(2100, Math.min(2800, energyKW));

    // WQ drift
    wqParams[1].value += (Math.random() - 0.52) * 0.05; // DO slowly falling
    wqParams[1].value = Math.max(2.5, Math.min(8.0, wqParams[1].value));
    wqParams[2].value += (Math.random() - 0.45) * 0.08; // Turbidity rising
    wqParams[2].value = Math.max(1.0, Math.min(14.0, wqParams[2].value));
    wqParams[6].value += (Math.random() - 0.48) * 0.04; // NH3
    wqParams[6].value = Math.max(2.0, Math.min(5.5, wqParams[6].value));

    updateKPIDisplay();
    renderWaterQuality();
  }

  function updateKPIDisplay() {
    const kpiMap = {
      'kpi-inflow':  `${Math.round(inflowRate).toLocaleString()} m³/h`,
      'kpi-outflow': `${Math.round(outflowRate).toLocaleString()} m³/h`,
      'kpi-eff':     `${treatEff.toFixed(1)}%`,
      'kpi-load':    `${sysLoad.toFixed(0)}%`,
      'kpi-energy':  `${(energyKW/1000).toFixed(1)} MW`
    };
    Object.entries(kpiMap).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    });

    const barMap = {
      'kpi-bar-inflow':  { pct: (inflowRate/5000)*100,   st: 'ok' },
      'kpi-bar-outflow': { pct: (outflowRate/5000)*100,  st: 'ok' },
      'kpi-bar-eff':     { pct: treatEff,                 st: treatEff < 82 ? 'err' : treatEff < 88 ? 'warn' : 'ok' },
      'kpi-bar-load':    { pct: sysLoad,                  st: sysLoad > 80 ? 'warn' : 'ok' },
      'kpi-bar-energy':  { pct: (energyKW/2800)*100,      st: 'warn' }
    };
    Object.entries(barMap).forEach(([id, {pct, st}]) => {
      const el = document.getElementById(id);
      if (el) { el.style.width = Math.min(100,pct).toFixed(1) + '%'; el.className = `bar-f ${st}`; }
    });
  }

  // ── Crit badge click → alarms tab ──────────────────────────────────
  function initCritBadgeNav() {
    const badge = document.getElementById('hdr-crit');
    if (badge) badge.addEventListener('click', () => switchTab('alarms'));
  }

  // ── Shelve dialog ───────────────────────────────────────────────────
  function initShelveDialog() {
    const dialog = document.getElementById('shelve-dialog');
    if (!dialog) return;
    dialog.querySelector('.shelve-confirm').addEventListener('click', confirmShelve);
    dialog.querySelector('.shelve-cancel').addEventListener('click', () => {
      dialog.classList.remove('open');
      shelveTarget = null;
    });
  }

  // ── Handover dialog ─────────────────────────────────────────────────
  function initHandover() {
    const btn = document.getElementById('handover-btn');
    if (btn) btn.addEventListener('click', openHandover);
    const closeBtn = document.getElementById('handover-close');
    if (closeBtn) closeBtn.addEventListener('click', () => {
      document.getElementById('handover-dialog').classList.remove('open');
    });
  }

  function openHandover() {
    const active = alarms.filter(a => a.state !== 'resolved');
    const shelved = alarms.filter(a => a.state === 'shelved');
    const recent = historyItems.slice(0, 6);

    let text = `SHIFT HANDOVER SUMMARY\n`;
    text += `Generated: ${new Date().toLocaleString('en-GB')}\n`;
    text += `Operator: Omar Al-Amin (OA)\n\n`;

    text += `━━ ACTIVE ALARMS (${active.length}) ━━━━━━━━━━━━━━━━━\n`;
    active.forEach(a => {
      text += `[${a.severity.toUpperCase()}] ${a.title}\n   Zone: ${a.zone} | State: ${a.state.toUpperCase()}\n`;
    });
    if (!active.length) text += '  None\n';

    text += `\n━━ SHELVED ALARMS (${shelved.length}) ━━━━━━━━━━━━━━━\n`;
    shelved.forEach(a => {
      const rem = a.shelve_expiry ? Math.max(0, Math.floor((new Date(a.shelve_expiry)-Date.now())/60000)) : 0;
      text += `  ${a.title} — expires in ${rem}m | Reason: ${a.shelve_reason || 'N/A'}\n`;
    });
    if (!shelved.length) text += '  None\n';

    text += `\n━━ RECENT ACTIVITY ━━━━━━━━━━━━━━━━━━━━━\n`;
    recent.forEach(h => {
      text += `  [${h.time}] ${h.action} — ${h.name} (${h.op})\n`;
    });

    text += `\n━━ WATER QUALITY FLAGS ━━━━━━━━━━━━━━━━━\n`;
    wqParams.forEach(p => {
      const s = getWQStatus(p);
      if (s !== 'ok') text += `  ⚠ ${p.parameter}: ${p.value} ${p.unit} — ${s.toUpperCase()}\n`;
    });

    document.getElementById('handover-text').textContent = text;
    document.getElementById('handover-dialog').classList.add('open');
  }

  // ── Alarm Filters ───────────────────────────────────────────────────
  function initAlarmFilters() {
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        filterState = btn.getAttribute('data-filter') || 'all';
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderAlarmCenter();
      });
    });
  }

  // ── Init ─────────────────────────────────────────────────────────────
  function init() {
    MODAL.init();
    OVERLAY.init();

    initTabs();
    initCritBadgeNav();
    initShelveDialog();
    initHandover();
    initAlarmFilters();

    renderAlarms();
    renderWaterQuality();
    renderZoneStrip();
    renderBottomBar();
    renderHistory();
    updateCritBadge();
    SCHEMATIC.render('schematic-container', false);

    updateClock();
    setInterval(updateClock, 1000);
    setInterval(simTick, 4000);
    simTick();
  }

  return { init, ackAlarm, promptShelve, executeAction, escalateAlarm, switchTab, getWQStatus, get _alarms() { return alarms; } };
})();

// ── Boot ───────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => APP.init());
