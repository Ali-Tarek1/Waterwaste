// schematic.js — P&ID SVG Schematic Renderer
// Generates the process flow schematic for the center panel and read-only Alarms Tab view

const SCHEMATIC = (() => {
  // Flow connections between zones [fromZone, toZone, label, path type]
  const FLOWS = [
    { from: 'Z-01', to: 'Z-02', label: '3,840 m³/h', type: 'main' },
    { from: 'Z-02', to: 'Z-03', label: '3,720 m³/h', type: 'main' },
    { from: 'Z-03', to: 'Z-04', label: '3,580 m³/h', type: 'main' },
    { from: 'Z-04', to: 'Z-05', label: '3,540 m³/h', type: 'main' },
    { from: 'Z-05', to: 'Z-07', label: '3,520 m³/h', type: 'main' },
    { from: 'Z-04', to: 'Z-06', label: '240 m³/h',   type: 'sludge' },
    { from: 'Z-02', to: 'Z-06', label: '180 m³/h',   type: 'sludge' },
    { from: 'Z-06', to: 'Z-03', label: 'RAS Return',  type: 'return' }
  ];

  const STATUS_COLOR = {
    nominal: '#00c8e0',
    alert:   '#ff3b3b',
    warning: '#ffb300',
    offline: '#3e6880'
  };

  const STATUS_LABEL = {
    nominal: 'NOMINAL',
    alert:   'ALERT',
    warning: 'WARNING',
    offline: 'OFFLINE'
  };

  // Zone box positions in SVG coordinate space
  // SVG viewBox: 0 0 1060 480
  const ZONE_BOXES = {
    'Z-01': { x: 20,  y: 170, w: 120, h: 76, label: 'Intake\n& Screening' },
    'Z-02': { x: 190, y: 170, w: 120, h: 76, label: 'Primary\nClarification' },
    'Z-03': { x: 380, y: 100, w: 150, h: 110, label: 'Biological\nTreatment' },
    'Z-04': { x: 585, y: 170, w: 120, h: 76, label: 'Secondary\nClarification' },
    'Z-05': { x: 760, y: 170, w: 120, h: 76, label: 'Tertiary\nTreatment' },
    'Z-06': { x: 380, y: 320, w: 150, h: 72, label: 'Sludge\nHandling' },
    'Z-07': { x: 920, y: 170, w: 120, h: 76, label: 'Final\nDischarge' }
  };

  function getZoneCenter(zid) {
    const b = ZONE_BOXES[zid];
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  }

  function buildFlowPath(from, to, type) {
    const a = getZoneCenter(from);
    const b = getZoneCenter(to);
    const zf = ZONE_BOXES[from];
    const zt = ZONE_BOXES[to];

    if (type === 'sludge') {
      // Sludge flows drop down then horizontal
      const startX = zf.x + zf.w / 2;
      const startY = zf.y + zf.h;
      const endX   = zt.x + zt.w / 2;
      const endY   = zt.y;
      return `M ${startX} ${startY} L ${startX} ${(startY + endY) / 2} L ${endX} ${(startY + endY) / 2} L ${endX} ${endY}`;
    }
    if (type === 'return') {
      // Return sludge from Z-06 back to Z-03 — goes left then up
      const startX = zt.x;
      const startY = zt.y + zt.h / 2;
      const endX   = zf.x + zf.w;
      const endY   = zf.y + zf.h / 2;
      return `M ${startX} ${startY} L ${startX - 30} ${startY} L ${startX - 30} ${endY} L ${endX} ${endY}`;
    }
    // main horizontal flow
    const startX = zf.x + zf.w;
    const startY = zf.y + zf.h / 2;
    const endX   = zt.x;
    const endY   = zt.y + zt.h / 2;
    // Route around Z-03 if jumping over it
    if ((from === 'Z-02' && to === 'Z-03') || (from === 'Z-03' && to === 'Z-04')) {
      return `M ${startX} ${startY} C ${startX + 40} ${startY} ${endX - 40} ${endY} ${endX} ${endY}`;
    }
    return `M ${startX} ${startY} C ${startX + 30} ${startY} ${endX - 30} ${endY} ${endX} ${endY}`;
  }

  function render(containerId, readonly = false) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const W = 1060, H = 480;
    const ns = 'http://www.w3.org/2000/svg';

    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('class', 'pid-svg');
    svg.style.display = 'block';

    // === DEFS ===
    const defs = document.createElementNS(ns, 'defs');

    // Arrow markers
    const mkMain = document.createElementNS(ns, 'marker');
    mkMain.setAttribute('id', 'arr-main'); mkMain.setAttribute('markerWidth', '8'); mkMain.setAttribute('markerHeight', '6');
    mkMain.setAttribute('refX', '7'); mkMain.setAttribute('refY', '3'); mkMain.setAttribute('orient', 'auto');
    const polyMain = document.createElementNS(ns, 'polygon');
    polyMain.setAttribute('points', '0 0, 8 3, 0 6'); polyMain.setAttribute('fill', 'rgba(0,200,224,0.7)');
    mkMain.appendChild(polyMain); defs.appendChild(mkMain);

    const mkSludge = document.createElementNS(ns, 'marker');
    mkSludge.setAttribute('id', 'arr-sludge'); mkSludge.setAttribute('markerWidth', '8'); mkSludge.setAttribute('markerHeight', '6');
    mkSludge.setAttribute('refX', '7'); mkSludge.setAttribute('refY', '3'); mkSludge.setAttribute('orient', 'auto');
    const polySludge = document.createElementNS(ns, 'polygon');
    polySludge.setAttribute('points', '0 0, 8 3, 0 6'); polySludge.setAttribute('fill', 'rgba(255,179,0,0.7)');
    mkSludge.appendChild(polySludge); defs.appendChild(mkSludge);

    const mkReturn = document.createElementNS(ns, 'marker');
    mkReturn.setAttribute('id', 'arr-return'); mkReturn.setAttribute('markerWidth', '8'); mkReturn.setAttribute('markerHeight', '6');
    mkReturn.setAttribute('refX', '7'); mkReturn.setAttribute('refY', '3'); mkReturn.setAttribute('orient', 'auto');
    const polyReturn = document.createElementNS(ns, 'polygon');
    polyReturn.setAttribute('points', '0 0, 8 3, 0 6'); polyReturn.setAttribute('fill', 'rgba(0,229,204,0.6)');
    mkReturn.appendChild(polyReturn); defs.appendChild(mkReturn);

    svg.appendChild(defs);

    // === FLOW LINES ===
    FLOWS.forEach(f => {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', buildFlowPath(f.from, f.to, f.type));
      path.setAttribute('fill', 'none');

      if (f.type === 'main') {
        path.setAttribute('stroke', 'rgba(0,200,224,0.45)');
        path.setAttribute('stroke-width', '2.5');
        path.setAttribute('stroke-dasharray', '8 4');
        path.setAttribute('marker-end', 'url(#arr-main)');
      } else if (f.type === 'sludge') {
        path.setAttribute('stroke', 'rgba(255,179,0,0.45)');
        path.setAttribute('stroke-width', '2');
        path.setAttribute('stroke-dasharray', '5 3');
        path.setAttribute('marker-end', 'url(#arr-sludge)');
      } else {
        path.setAttribute('stroke', 'rgba(0,229,204,0.4)');
        path.setAttribute('stroke-width', '2');
        path.setAttribute('stroke-dasharray', '4 3');
        path.setAttribute('marker-end', 'url(#arr-return)');
      }
      svg.appendChild(path);

      // Flow rate label
      const fc = (() => {
        const zf = ZONE_BOXES[f.from], zt = ZONE_BOXES[f.to];
        if (f.type === 'sludge') {
          return { x: zf.x + zf.w / 2 + 8, y: (zf.y + zf.h + zt.y) / 2 };
        }
        if (f.type === 'return') {
          return { x: zt.x - 38, y: zf.y + zf.h / 2 - 8 };
        }
        const startX = zf.x + zf.w;
        const startY = zf.y + zf.h / 2;
        const endX = zt.x;
        const endY = zt.y + zt.h / 2;
        return { x: (startX + endX) / 2, y: (startY + endY) / 2 - 10 };
      })();

      const flbg = document.createElementNS(ns, 'rect');
      flbg.setAttribute('x', fc.x - 24); flbg.setAttribute('y', fc.y - 8);
      flbg.setAttribute('width', '64'); flbg.setAttribute('height', '14');
      flbg.setAttribute('rx', '3'); flbg.setAttribute('fill', 'rgba(1,8,16,0.75)');
      svg.appendChild(flbg);

      const flt = document.createElementNS(ns, 'text');
      flt.setAttribute('x', fc.x + 8); flt.setAttribute('y', fc.y + 2);
      flt.setAttribute('text-anchor', 'middle');
      flt.setAttribute('font-family', 'Inter, sans-serif');
      flt.setAttribute('font-size', '9');
      flt.setAttribute('fill', f.type === 'main' ? 'rgba(0,200,224,0.85)' : f.type === 'sludge' ? 'rgba(255,179,0,0.85)' : 'rgba(0,229,204,0.8)');
      flt.textContent = f.label;
      svg.appendChild(flt);
    });

    // === ZONE BOXES ===
    ZONES.forEach(zone => {
      const b = ZONE_BOXES[zone.zone_id];
      if (!b) return;
      const color = STATUS_COLOR[zone.status] || '#3e6880';
      const g = document.createElementNS(ns, 'g');
      g.setAttribute('class', 'pid-zone');
      g.setAttribute('data-zone', zone.zone_id);

      // Box background
      const rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('x', b.x); rect.setAttribute('y', b.y);
      rect.setAttribute('width', b.w); rect.setAttribute('height', b.h);
      rect.setAttribute('rx', '8');
      rect.setAttribute('fill', `rgba(4,22,44,0.92)`);
      rect.setAttribute('stroke', color);
      rect.setAttribute('stroke-width', zone.status === 'alert' ? '2' : '1.2');
      if (zone.status === 'alert') {
        rect.setAttribute('class', 'zone-alert-rect');
        rect.setAttribute('filter', `drop-shadow(0 0 6px ${color}44)`);
      }
      g.appendChild(rect);

      // Zone ID
      const idTxt = document.createElementNS(ns, 'text');
      idTxt.setAttribute('x', b.x + 8); idTxt.setAttribute('y', b.y + 13);
      idTxt.setAttribute('font-family', 'Inter, sans-serif');
      idTxt.setAttribute('font-size', '8');
      idTxt.setAttribute('font-weight', '600');
      idTxt.setAttribute('fill', 'rgba(0,200,224,0.5)');
      idTxt.textContent = zone.zone_id;
      g.appendChild(idTxt);

      // Zone name (wrapped)
      const lines = b.label.split('\n');
      lines.forEach((line, i) => {
        const t = document.createElementNS(ns, 'text');
        t.setAttribute('x', b.x + b.w / 2);
        t.setAttribute('y', b.y + (b.h / 2) - (lines.length - 1) * 7 + i * 14);
        t.setAttribute('text-anchor', 'middle');
        t.setAttribute('font-family', 'Inter, sans-serif');
        t.setAttribute('font-size', '11');
        t.setAttribute('font-weight', '600');
        t.setAttribute('fill', '#c8e8f8');
        t.textContent = line;
        g.appendChild(t);
      });

      // Status badge
      const sbW = 62, sbH = 14;
      const sbX = b.x + (b.w - sbW) / 2;
      const sbY = b.y + b.h - 20;
      const sbRect = document.createElementNS(ns, 'rect');
      sbRect.setAttribute('x', sbX); sbRect.setAttribute('y', sbY);
      sbRect.setAttribute('width', sbW); sbRect.setAttribute('height', sbH);
      sbRect.setAttribute('rx', '7');
      sbRect.setAttribute('fill', `${color}1a`);
      sbRect.setAttribute('stroke', `${color}55`);
      g.appendChild(sbRect);

      const sbTxt = document.createElementNS(ns, 'text');
      sbTxt.setAttribute('x', sbX + sbW / 2); sbTxt.setAttribute('y', sbY + 9.5);
      sbTxt.setAttribute('text-anchor', 'middle');
      sbTxt.setAttribute('font-family', 'Inter, sans-serif');
      sbTxt.setAttribute('font-size', '7.5');
      sbTxt.setAttribute('font-weight', '700');
      sbTxt.setAttribute('letter-spacing', '0.06em');
      sbTxt.setAttribute('fill', color);
      sbTxt.textContent = STATUS_LABEL[zone.status] || zone.status.toUpperCase();
      g.appendChild(sbTxt);

      // Alert pulse dot
      if (zone.status === 'alert' || zone.status === 'warning') {
        const pulse = document.createElementNS(ns, 'circle');
        pulse.setAttribute('cx', b.x + b.w - 8); pulse.setAttribute('cy', b.y + 8);
        pulse.setAttribute('r', '4');
        pulse.setAttribute('fill', color);
        pulse.setAttribute('class', zone.status === 'alert' ? 'pid-pulse-crit' : 'pid-pulse-warn');
        g.appendChild(pulse);
      }

      svg.appendChild(g);
    });

    // === EQUIPMENT NODES (small icons) ===
    EQUIPMENT.forEach(eq => {
      if (!eq.active_alarm_id && eq.status === 'active') return; // Only show fault/offline/maint in compact mode
      const px = eq.sx * W;
      const py = eq.sy * H;

      const eg = document.createElementNS(ns, 'g');
      eg.setAttribute('class', 'pid-equip');
      eg.setAttribute('data-equip', eq.equipment_id);
      eg.setAttribute('data-alarm', eq.active_alarm_id || '');
      if (!readonly && eq.active_alarm_id) eg.style.cursor = 'pointer';

      const ecolor = eq.status === 'fault' ? '#ff3b3b' : eq.status === 'offline' ? '#ff3b3b' : eq.status === 'warning' ? '#ffb300' : '#ffb300';

      const eDot = document.createElementNS(ns, 'circle');
      eDot.setAttribute('cx', px); eDot.setAttribute('cy', py); eDot.setAttribute('r', '6');
      eDot.setAttribute('fill', `${ecolor}25`);
      eDot.setAttribute('stroke', ecolor);
      eDot.setAttribute('stroke-width', '1.5');
      if (eq.status === 'fault') eDot.setAttribute('class', 'pid-equip-pulse');
      eg.appendChild(eDot);

      const eLbl = document.createElementNS(ns, 'text');
      eLbl.setAttribute('x', px + 9); eLbl.setAttribute('y', py + 4);
      eLbl.setAttribute('font-family', 'Inter, sans-serif');
      eLbl.setAttribute('font-size', '7.5');
      eLbl.setAttribute('font-weight', '700');
      eLbl.setAttribute('fill', ecolor);
      eLbl.textContent = eq.equipment_id;
      eg.appendChild(eLbl);

      if (!readonly && eq.active_alarm_id) {
        eg.addEventListener('click', () => {
          if (typeof MODAL !== 'undefined') MODAL.open(eq.active_alarm_id);
        });
      }

      svg.appendChild(eg);
    });

    // === LEGEND ===
    const legItems = [
      { color: 'rgba(0,200,224,0.6)',  label: 'Main Flow', dash: '8 4' },
      { color: 'rgba(255,179,0,0.6)',   label: 'Sludge',   dash: '5 3' },
      { color: 'rgba(0,229,204,0.6)',   label: 'Return',   dash: '4 3' }
    ];
    let legX = 20;
    legItems.forEach(li => {
      const legLine = document.createElementNS(ns, 'line');
      legLine.setAttribute('x1', legX); legLine.setAttribute('y1', H - 12);
      legLine.setAttribute('x2', legX + 20); legLine.setAttribute('y2', H - 12);
      legLine.setAttribute('stroke', li.color); legLine.setAttribute('stroke-width', '2');
      legLine.setAttribute('stroke-dasharray', li.dash);
      svg.appendChild(legLine);

      const legT = document.createElementNS(ns, 'text');
      legT.setAttribute('x', legX + 24); legT.setAttribute('y', H - 8);
      legT.setAttribute('font-family', 'Inter, sans-serif');
      legT.setAttribute('font-size', '9');
      legT.setAttribute('fill', 'rgba(127,184,212,0.7)');
      legT.textContent = li.label;
      svg.appendChild(legT);
      legX += 75;
    });

    container.innerHTML = '';
    container.appendChild(svg);
  }

  return { render };
})();
