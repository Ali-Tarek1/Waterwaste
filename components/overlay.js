// overlay.js — CCTV Camera Overlay
// Floating panel — contextual per alarm, does not replace the main dashboard

const OVERLAY = (() => {

  function open(cameraId, location) {
    const overlay = document.getElementById('cctv-overlay');
    if (!overlay) return;

    overlay.querySelector('#cctv-cam-name').textContent = cameraId;
    overlay.querySelector('#cctv-cam-zone').textContent = location;

    const ts = new Date().toLocaleTimeString('en-GB', { hour12: false });
    overlay.querySelector('#cctv-timestamp').textContent = ts;

    overlay.classList.add('open');
  }

  function close() {
    const overlay = document.getElementById('cctv-overlay');
    if (overlay) overlay.classList.remove('open');
  }

  function init() {
    const closeBtn = document.getElementById('cctv-close');
    if (closeBtn) closeBtn.addEventListener('click', close);
  }

  return { open, close, init };
})();
