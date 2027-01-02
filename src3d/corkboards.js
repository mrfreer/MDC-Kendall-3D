// Interactive Alumni & Student Sticky-Note Corkboards ("Vice Kendall: Between Classes")
// Syncs live visitor notes with Cloudflare Workers KV (/api/corkboards) and repaints
// physical 3D corkboards mounted in Buildings 2, 6, and 8 in real time!
import './corkboards.css';

const LOCAL_CACHE_KEY = 'mdc.kendall.corkboards.local.v1';
const LAST_AUTHOR_KEY = 'mdc.kendall.corkboards.author.v1';

const SWATCHES = [
  { id: 'yellow', label: 'Yellow', bg: '#fef08a', pin: '#dc2626' },
  { id: 'pink', label: 'Pink', bg: '#fbcfe8', pin: '#2563eb' },
  { id: 'mint', label: 'Mint', bg: '#bbf7d0', pin: '#d97706' },
  { id: 'sky', label: 'Sky', bg: '#bae6fd', pin: '#dc2626' },
  { id: 'peach', label: 'Peach', bg: '#fed7aa', pin: '#1d4ed8' },
  { id: 'cream', label: 'Cream', bg: '#f8f5eb', pin: '#059669' },
];

const FALLBACK_SEEDS = {
  library: [
    { id: 'seed-lib-1', author: 'Camila R.', tag: "Class of '19", color: 'yellow', message: 'Spent half my sophomore year at these Building 2 desks surviving Calc II. Still miss the quiet rain outside those windows.' },
    { id: 'seed-lib-2', author: 'Marcus D.', tag: 'Current Student', color: 'mint', message: 'Pro tip: the back oak stacks by the east windows always have the best AC when it is 95°F on Fred Shaw Plaza.' },
    { id: 'seed-lib-3', author: 'Elena V.', tag: 'MDC Alumni', color: 'sky', message: 'Started here at Kendall Learning Commons before transferring — forever grateful to the tutors who helped me pass ENC 1101!' },
    { id: 'seed-lib-4', author: 'Diego M.', tag: 'Study Group', color: 'peach', message: 'Anyone studying for BSC 2010? Check the shelf by the white wave display — best review guides on campus.' },
  ],
  lab: [
    { id: 'seed-lab-1', author: 'Prof. Freer', tag: 'Faculty · Bldg 6', color: 'yellow', message: 'Welcome to the Kendall JavaScript & Java Lab! Remember: console.log is your best friend, and off-by-one errors build character.' },
    { id: 'seed-lab-2', author: 'Kevin T.', tag: "COP 2800 '23", color: 'mint', message: "Prof. Freer's programming class in Building 6 literally got me my first software engineering internship in Brickell. Go Sharks!" },
    { id: 'seed-lab-3', author: 'Sofia G.', tag: 'ENTEC Club', color: 'sky', message: 'If your loop is infinite, grab a cafecito at La Cantina, walk past the Building 9 fountain, and come back with fresh eyes.' },
    { id: 'seed-lab-4', author: 'Javi P.', tag: 'CS Major', color: 'cream', message: 'Still remember debugging Java arrays at 7 PM in Building 6 while a Miami thunderstorm shook the courtyard outside.' },
  ],
  bookstore: [
    { id: 'seed-bs-1', author: 'Andrea L.', tag: "Class of '16", color: 'peach', message: 'Survived four semesters fueled by La Cantina pastelitos and used textbooks from right here in Building 8!' },
    { id: 'seed-bs-2', author: 'Carlos H.', tag: 'Kendall Shark', color: 'yellow', message: 'Still circling Lot 10 looking for a shaded parking spot since 2018. Worth it every single time.' },
    { id: 'seed-bs-3', author: 'Maya S.', tag: 'Visitor', color: 'pink', message: 'Showed my parents my old campus in 3D from out of state — we recognized Building 2 and the Bookstore doors immediately!' },
    { id: 'seed-bs-4', author: 'Dani', tag: 'Bookstore Desk', color: 'sky', message: 'Drop your backpack at Bag Drop before browsing — and check out the yellow USED stickers to save some cash!' },
  ],
};

function swatchOf(colorId) {
  return SWATCHES.find((s) => s.id === colorId) || SWATCHES[0];
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export class CampusCorkboards {
  constructor(game) {
    this.game = game;
    this.boards = {
      library: [...FALLBACK_SEEDS.library],
      lab: [...FALLBACK_SEEDS.lab],
      bookstore: [...FALLBACK_SEEDS.bookstore],
    };
    this.persisted = false;
    this.loadedFromApi = false;
    this._paintedSuites = new WeakSet();
    this._loadLocalFallback();
    this.refreshAll();
  }

  _loadLocalFallback() {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_CACHE_KEY) || '{}');
      for (const id of Object.keys(this.boards)) {
        if (Array.isArray(saved[id]) && saved[id].length) {
          this.boards[id] = [...saved[id], ...FALLBACK_SEEDS[id]];
        }
      }
    } catch {}
  }

  _saveLocalFallback(boardId, note) {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_CACHE_KEY) || '{}');
      const prev = Array.isArray(saved[boardId]) ? saved[boardId] : [];
      saved[boardId] = [note, ...prev].slice(0, 25);
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(saved));
    } catch {}
  }

  async refreshAll() {
    try {
      const res = await fetch('/api/corkboards.json', { cache: 'no-store' });
      if (!res.ok) return false;
      const data = await res.json();
      if (data?.boards) {
        for (const [id, list] of Object.entries(data.boards)) {
          if (Array.isArray(list)) this.boards[id] = list;
        }
        this.persisted = Boolean(data.persisted);
        this.loadedFromApi = true;
        this.repaintAllMounted();
        return true;
      }
    } catch {}
    return false;
  }

  async refreshBoard(boardId) {
    try {
      const res = await fetch(`/api/corkboards.json?board=${encodeURIComponent(boardId)}`, { cache: 'no-store' });
      if (!res.ok) return this.boards[boardId] || [];
      const data = await res.json();
      if (Array.isArray(data?.notes)) {
        this.boards[boardId] = data.notes;
        this.persisted = Boolean(data.persisted);
        this.loadedFromApi = true;
        this.repaintAllMounted();
      }
    } catch {}
    return this.boards[boardId] || [];
  }

  repaintSuite(suite) {
    if (!suite?.corkboards?.length) return;
    for (const cb of suite.corkboards) {
      cb.repaint(this.boards[cb.id] || []);
    }
    this._paintedSuites.add(suite);
  }

  repaintAllMounted() {
    const interiors = this.game?.player?.interiors;
    if (!interiors?.suites) return;
    for (const suite of interiors.suites.values()) {
      this.repaintSuite(suite);
    }
  }

  offer(targets) {
    const p = this.game.player;
    const suite = p.interiors?.active;
    if (!suite?.corkboards?.length) return;
    if (!this._paintedSuites.has(suite)) {
      this.repaintSuite(suite);
    }
    const localPos = p.interiors.local(p.pos);
    for (const board of suite.corkboards) {
      const dx = localPos.x - board.x;
      const dz = localPos.z - board.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 3.1) continue;
      // Ensure player is on the front side of the mounted corkboard
      const nx = Math.sin(board.yaw), nz = Math.cos(board.yaw);
      if (dx * nx + dz * nz < 0.05) continue;
      targets.push({
        id: `corkboard_${board.id}`,
        kind: 'corkboard',
        label: 'Read & pin sticky notes',
        mobileLabel: 'Notes',
        data: { board, suite },
        priority: 42,
      });
    }
    targets.sort((a, b) => b.priority - a.priority);
  }

  open({ board, suite }) {
    const game = this.game;
    const ui = game.m1Ui;
    const p = game.player;
    const panel = ui.panelEl;
    if (!suite || !board) return;

    game._clearAllInputs();
    ui.activeOverlay = 'classmate';
    game.root.classList.add('vk-in-chat');
    game._renderContextPrompt();
    panel.classList.add('open', 'vk-chat', 'mdc-cork');
    panel.setAttribute('aria-label', board.title);

    // Smoothly frame the physical 3D corkboard on the wall right beside the panel!
    const camera = p.camera;
    const fov = camera.fov;
    const nx = Math.sin(board.yaw), nz = Math.cos(board.yaw);
    const boardWorld = suite.group.localToWorld(p.pos.clone().set(board.x, board.y, board.z));
    const camWorld = suite.group.localToWorld(
      p.pos.clone().set(board.x + nx * 2.15, board.y + 0.04, board.z + nz * 2.15)
    );
    ui.restoreChatCamera = () => {
      panel.classList.remove('mdc-cork');
      p.avatar.visible = p.cameraMode !== 'first';
      camera.clearViewOffset();
      camera.fov = fov;
      camera.updateProjectionMatrix();
    };
    ui.frameStudent = () => {
      p.avatar.visible = false;
      const w = game.root.clientWidth, h = game.root.clientHeight;
      const wide = w >= 680 && w >= h;
      camera.position.copy(camWorld);
      camera.lookAt(boardWorld.x, boardWorld.y - 0.02, boardWorld.z);
      camera.fov = wide ? 44 : 58;
      camera.setViewOffset(w, h, wide ? Math.min(0.24 * w, 250) : 0, wide ? 0 : h * 0.22, w, h);
    };

    let selectedColor = 'yellow';
    let lastPinnedId = null;
    let savedAuthor = '';
    let savedTag = '';
    try {
      const prev = JSON.parse(localStorage.getItem(LAST_AUTHOR_KEY) || '{}');
      savedAuthor = prev.author || '';
      savedTag = prev.tag || '';
    } catch {}

    const close = () => ui.closeActiveOverlay();

    panel.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'cb-head';
    head.innerHTML = `
      <div>
        <span class="cb-kicker">MDC KENDALL · LIVE CAMPUS CORKBOARD</span>
        <h2></h2>
        <p class="cb-sub"></p>
      </div>
      <button type="button" class="cb-close" aria-label="Close corkboard">Close</button>
    `;
    head.querySelector('h2').textContent = board.title;
    head.querySelector('.cb-sub').textContent = board.subtitle;
    head.querySelector('.cb-close').onclick = close;
    panel.append(head);

    // Sticky-note composer form
    const form = document.createElement('form');
    form.className = 'cb-form';
    form.innerHTML = `
      <div class="cb-form-top">
        <span class="cb-form-label">Pin a sticky note to this wall</span>
        <div class="cb-swatches" role="radiogroup" aria-label="Sticky note color"></div>
      </div>
      <textarea id="cb-message" name="message" maxlength="160" placeholder="Leave a Kendall memory, study tip, or shoutout for future Sharks..." aria-label="Sticky note message"></textarea>
      <div class="cb-row">
        <input id="cb-author" type="text" maxlength="28" name="author" placeholder="Your name (optional)" aria-label="Your name" />
        <input id="cb-tag" type="text" maxlength="22" name="tag" placeholder="Class of '24 · Alumni" aria-label="Class year or role" />
      </div>
      <div class="cb-actions">
        <span class="cb-count">0 / 160</span>
        <button type="submit" class="cb-submit">Pin Note</button>
      </div>
      <div class="cb-status" aria-live="polite"></div>
    `;
    const swatchBox = form.querySelector('.cb-swatches');
    for (const sw of SWATCHES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cb-swatch' + (sw.id === selectedColor ? ' active' : '');
      btn.style.background = sw.bg;
      btn.title = sw.label;
      btn.setAttribute('aria-label', sw.label);
      btn.onclick = () => {
        selectedColor = sw.id;
        swatchBox.querySelectorAll('.cb-swatch').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      };
      swatchBox.append(btn);
    }

    const msgInput = form.querySelector('textarea');
    const authorInput = form.querySelector('input[name="author"]');
    const tagInput = form.querySelector('input[name="tag"]');
    const countEl = form.querySelector('.cb-count');
    const submitBtn = form.querySelector('.cb-submit');
    const statusEl = form.querySelector('.cb-status');

    authorInput.value = savedAuthor;
    tagInput.value = savedTag;
    msgInput.addEventListener('input', () => {
      countEl.textContent = `${msgInput.value.length} / 160`;
      if (statusEl.classList.contains('err')) statusEl.textContent = '';
    });

    const metaRow = document.createElement('div');
    metaRow.className = 'cb-board-meta';
    const grid = document.createElement('div');
    grid.className = 'cb-grid';

    const renderNotes = () => {
      const list = this.boards[board.id] || [];
      const visitorCount = list.filter((n) => !n.seed).length;
      metaRow.innerHTML = `<span>${list.length} notes pinned${visitorCount ? ` · ${visitorCount} from visitors` : ''}</span><span>Shared across all players</span>`;
      grid.innerHTML = '';
      list.forEach((n, idx) => {
        const sw = swatchOf(n.color);
        const card = document.createElement('article');
        card.className = 'cb-note' + (n.id === lastPinnedId ? ' is-new' : '');
        card.style.background = sw.bg;
        const deg = (((idx * 29 + (n.author?.length || 4) * 7) % 7) - 3) * 0.55;
        card.style.setProperty('--cb-rot', `${deg.toFixed(2)}deg`);

        const pin = document.createElement('span');
        pin.className = 'cb-pin';
        pin.style.background = sw.pin;
        const msg = document.createElement('p');
        msg.className = 'cb-msg';
        msg.textContent = n.message;

        const foot = document.createElement('div');
        foot.className = 'cb-foot';
        const auth = document.createElement('span');
        auth.className = 'cb-author';
        auth.textContent = `— ${n.author || 'Kendall Shark'}`;
        const tag = document.createElement('span');
        tag.className = 'cb-tag';
        const dateStr = !n.seed ? formatDate(n.createdAt) : '';
        tag.textContent = [n.tag, dateStr].filter(Boolean).join(' · ');
        foot.append(auth, tag);

        card.append(pin, msg, foot);
        grid.append(card);
      });
      board.repaint(list);
    };

    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const message = msgInput.value.trim();
      const author = authorInput.value.trim() || 'Kendall Shark';
      const tag = tagInput.value.trim();
      if (message.length < 3) {
        statusEl.className = 'cb-status err';
        statusEl.textContent = 'Write at least a few words before pinning!';
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = 'Pinning…';
      statusEl.className = 'cb-status';
      statusEl.textContent = '';

      try {
        localStorage.setItem(LAST_AUTHOR_KEY, JSON.stringify({ author: authorInput.value.trim(), tag }));
      } catch {}

      try {
        const res = await fetch('/api/corkboards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ board: board.id, author, tag, message, color: selectedColor }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) {
          statusEl.className = 'cb-status err';
          statusEl.textContent = data?.error || 'Could not pin note right now — try again in a moment.';
          submitBtn.disabled = false;
          submitBtn.textContent = 'Pin Note';
          return;
        }
        if (Array.isArray(data.notes)) {
          this.boards[board.id] = data.notes;
        }
        lastPinnedId = data.note?.id || null;
        msgInput.value = '';
        countEl.textContent = '0 / 160';
        statusEl.className = 'cb-status';
        statusEl.textContent = 'Pinned to the live campus corkboard!';
        this.repaintAllMounted();
        renderNotes();
      } catch {
        // Offline / pure static fallback so pinning still feels great locally
        const localNote = {
          id: `local-${Date.now()}`,
          board: board.id,
          author,
          tag,
          message,
          color: selectedColor,
          createdAt: new Date().toISOString(),
        };
        this._saveLocalFallback(board.id, localNote);
        this.boards[board.id] = [localNote, ...(this.boards[board.id] || [])];
        lastPinnedId = localNote.id;
        msgInput.value = '';
        countEl.textContent = '0 / 160';
        statusEl.className = 'cb-status';
        statusEl.textContent = 'Pinned locally (offline preview mode).';
        this.repaintAllMounted();
        renderNotes();
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Pin Note';
      }
    };

    panel.append(form, metaRow, grid);
    panel.scrollTop = 0;
    renderNotes();
    // Pull fresh notes from Cloudflare KV in the background so the board stays up to the second!
    this.refreshBoard(board.id).then(() => {
      if (panel.classList.contains('mdc-cork')) renderNotes();
    });
  }
}
