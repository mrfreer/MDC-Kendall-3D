// Clean external module entrypoint for 2D Classic <-> 3D Vice City switching
// Auto-launches 3D mode when visited at mdc3d.freerschool.com or with ?mode=3d / #3d.

const modeBtn = document.getElementById('btn-mode-3d');
let game3D = null;
let loading3D = false;

async function switchTo3D() {
  if (loading3D) return;
  loading3D = true;
  if (modeBtn) modeBtn.textContent = '🌴 Loading 3D Vice City…';
  try {
    if (window.__mdc2dBridge) window.__mdc2dBridge.enter3D();
    if (game3D) {
      game3D.resume();
    } else {
      const { mountMDC3D } = await import('./game3d.js');
      game3D = mountMDC3D({
        onSwitchTo2D: () => {
          if (game3D) game3D.pause();
          if (window.__mdc2dBridge) window.__mdc2dBridge.exit3D();
          const u = new URL(window.location.href);
          u.searchParams.delete('mode');
          if (u.hash === '#3d') u.hash = '';
          history.replaceState(null, '', u.toString());
        },
      });
    }
  } catch (err) {
    console.error('Failed to load MDC Kendall 3D:', err);
    if (window.__mdc2dBridge) window.__mdc2dBridge.exit3D();
    alert('Could not load 3D WebGL engine: ' + err.message);
  } finally {
    if (modeBtn) modeBtn.textContent = '🌴 Launch 3D Vice City';
    loading3D = false;
  }
}

if (modeBtn) {
  modeBtn.addEventListener('click', switchTo3D);
}

// Auto-launch straight into 3D when visited on mdc3d.freerschool.com or ?mode=3d / #3d
const host = window.location.hostname.toLowerCase();
const params = new URLSearchParams(window.location.search);
if (host.startsWith('mdc3d.') || params.get('mode') === '3d' || params.has('refView') || params.get('spatialDebug') === '1' || window.location.hash === '#3d') {
  switchTo3D();
}
