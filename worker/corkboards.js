// Cloudflare Workers KV backend for MDC Kendall 3D ("Vice Kendall")
// Alumni & Student Sticky-Note Corkboards across Buildings 2, 6, and 8.

export const CORKBOARD_META = {
  library: {
    id: 'library',
    building: 'Building 2',
    room: 'Learning Commons',
    title: 'Learning Commons Corkboard',
    subtitle: 'Notes from Kendall students, alumni & late-night studiers',
  },
  lab: {
    id: 'lab',
    building: 'Building 6',
    room: 'JavaScript Lab',
    title: "Prof. Freer's Lab Corkboard",
    subtitle: 'Coding tips, COP 2800 memories & ENTEC shoutouts',
  },
  bookstore: {
    id: 'bookstore',
    building: 'Building 8',
    room: 'Bookstore',
    title: 'Kendall Campus Guestbook',
    subtitle: 'Sign in from anywhere — alumni, current Sharks & visitors',
  },
};

export const ALLOWED_COLORS = ['yellow', 'pink', 'mint', 'sky', 'peach', 'cream'];

// Warm, authentic MDC Kendall starter notes so each corkboard feels inhabited from Day 1.
export const SEED_NOTES = {
  library: [
    {
      id: 'seed-lib-1',
      board: 'library',
      author: 'Camila R.',
      tag: "Class of '19",
      message: 'Spent half my sophomore year at these Building 2 desks surviving Calc II. Still miss the quiet rain outside those windows.',
      color: 'yellow',
      createdAt: '2026-08-24T15:10:00.000Z',
      seed: true,
    },
    {
      id: 'seed-lib-2',
      board: 'library',
      author: 'Marcus D.',
      tag: 'Current Student',
      message: 'Pro tip: the back oak stacks by the east windows always have the best AC when it is 95°F on Fred Shaw Plaza.',
      color: 'mint',
      createdAt: '2026-09-12T18:40:00.000Z',
      seed: true,
    },
    {
      id: 'seed-lib-3',
      board: 'library',
      author: 'Elena V.',
      tag: 'MDC Alumni',
      message: 'Started here at Kendall Learning Commons before transferring — forever grateful to the tutors who helped me pass ENC 1101!',
      color: 'sky',
      createdAt: '2026-10-03T14:22:00.000Z',
      seed: true,
    },
    {
      id: 'seed-lib-4',
      board: 'library',
      author: 'Diego M.',
      tag: 'Study Group',
      message: 'Anyone studying for BSC 2010? Check the shelf by the white wave display — best review guides on campus.',
      color: 'peach',
      createdAt: '2026-11-18T19:05:00.000Z',
      seed: true,
    },
  ],
  lab: [
    {
      id: 'seed-lab-1',
      board: 'lab',
      author: 'Prof. Freer',
      tag: 'Faculty · Bldg 6',
      message: 'Welcome to the Kendall JavaScript & Java Lab! Remember: console.log is your best friend, and off-by-one errors build character.',
      color: 'yellow',
      createdAt: '2026-08-20T13:00:00.000Z',
      seed: true,
    },
    {
      id: 'seed-lab-2',
      board: 'lab',
      author: 'Kevin T.',
      tag: "COP 2800 '23",
      message: "Prof. Freer's programming class in Building 6 literally got me my first software engineering internship in Brickell. Go Sharks!",
      color: 'mint',
      createdAt: '2026-09-29T16:15:00.000Z',
      seed: true,
    },
    {
      id: 'seed-lab-3',
      board: 'lab',
      author: 'Sofia G.',
      tag: 'ENTEC Club',
      message: 'If your loop is infinite, grab a cafecito at La Cantina, walk past the Building 9 fountain, and come back with fresh eyes.',
      color: 'sky',
      createdAt: '2026-10-21T20:10:00.000Z',
      seed: true,
    },
    {
      id: 'seed-lab-4',
      board: 'lab',
      author: 'Javi P.',
      tag: 'CS Major',
      message: 'Still remember debugging Java arrays at 7 PM in Building 6 while a Miami thunderstorm shook the courtyard outside.',
      color: 'cream',
      createdAt: '2026-11-09T22:30:00.000Z',
      seed: true,
    },
  ],
  bookstore: [
    {
      id: 'seed-bs-1',
      board: 'bookstore',
      author: 'Andrea L.',
      tag: "Class of '16",
      message: 'Survived four semesters fueled by La Cantina pastelitos and used textbooks from right here in Building 8!',
      color: 'peach',
      createdAt: '2026-08-28T16:05:00.000Z',
      seed: true,
    },
    {
      id: 'seed-bs-2',
      board: 'bookstore',
      author: 'Carlos H.',
      tag: 'Kendall Shark',
      message: 'Still circling Lot 10 looking for a shaded parking spot since 2018. Worth it every single time.',
      color: 'yellow',
      createdAt: '2026-09-17T14:50:00.000Z',
      seed: true,
    },
    {
      id: 'seed-bs-3',
      board: 'bookstore',
      author: 'Maya S.',
      tag: 'Visitor',
      message: 'Showed my parents my old campus in 3D from out of state — we recognized Building 2 and the Bookstore doors immediately!',
      color: 'pink',
      createdAt: '2026-10-14T19:45:00.000Z',
      seed: true,
    },
    {
      id: 'seed-bs-4',
      board: 'bookstore',
      author: 'Dani',
      tag: 'Bookstore Desk',
      message: 'Drop your backpack at Bag Drop before browsing — and check out the yellow USED stickers to save some cash!',
      color: 'sky',
      createdAt: '2026-11-22T15:30:00.000Z',
      seed: true,
    },
  ],
};

const MAX_STORED_PER_BOARD = 40;
const RATE_LIMIT_SECONDS = 20;

// Compact, case-insensitive moderation list (common profanity, slurs & link spam)
const BLOCKED_RE = /\b(fuck\w*|shit\w*|bitch\w*|asshole\w*|cunt\w*|dick\w*|cock\w*|pussy\w*|whore\w*|slut\w*|bastard\w*|nigg\w*|fagg\w*|retard\w*|kike\w*|spic\w*|chink\w*|porn\w*|viagra|casino|crypto\s*airdrop)\b/i;
const URL_RE = /(https?:\/\/|www\.|\.(com|net|org|io|xyz|ru|cn|gg|ly|me)\/)/i;

function cleanText(raw, maxLen) {
  return String(raw || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>&]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function isCleanContent(str) {
  if (!str) return true;
  if (BLOCKED_RE.test(str)) return false;
  if (URL_RE.test(str)) return false;
  return true;
}

async function hashIp(ip) {
  const data = new TextEncoder().encode(`mdc-kendall-cb:${ip || 'anon'}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest).slice(0, 8))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function readBoardNotes(kv, boardId) {
  const seeds = SEED_NOTES[boardId] || [];
  if (!kv) return seeds;
  try {
    const raw = await kv.get(`board:${boardId}`, 'json');
    const live = Array.isArray(raw) ? raw : [];
    return [...live, ...seeds];
  } catch {
    return seeds;
  }
}

export async function handleCorkboardsGet(request, env) {
  const url = new URL(request.url);
  const boardParam = (url.searchParams.get('board') || '').toLowerCase();
  const kv = env?.CORKBOARDS || null;

  if (boardParam && CORKBOARD_META[boardParam]) {
    const notes = await readBoardNotes(kv, boardParam);
    return new Response(
      JSON.stringify({
        board: CORKBOARD_META[boardParam],
        notes,
        persisted: Boolean(kv),
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }

  const ids = Object.keys(CORKBOARD_META);
  const entries = await Promise.all(ids.map(async (id) => [id, await readBoardNotes(kv, id)]));
  const boards = Object.fromEntries(entries);
  return new Response(
    JSON.stringify({
      meta: CORKBOARD_META,
      boards,
      persisted: Boolean(kv),
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      },
    }
  );
}

export async function handleCorkboardsPost(request, env) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
  };

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON request.' }), { status: 400, headers });
  }

  const boardId = String(body?.board || '').toLowerCase();
  if (!CORKBOARD_META[boardId]) {
    return new Response(JSON.stringify({ ok: false, error: 'Unknown corkboard.' }), { status: 400, headers });
  }

  const author = cleanText(body?.author, 28) || 'Kendall Shark';
  const tag = cleanText(body?.tag, 22);
  const message = cleanText(body?.message, 160);
  const color = ALLOWED_COLORS.includes(body?.color) ? body.color : 'yellow';

  if (message.length < 3) {
    return new Response(JSON.stringify({ ok: false, error: 'Please write at least 3 characters for your sticky note.' }), { status: 400, headers });
  }
  if (!isCleanContent(message) || !isCleanContent(author) || !isCleanContent(tag)) {
    return new Response(
      JSON.stringify({ ok: false, error: 'Keep campus corkboards friendly and link-free — please edit your note.' }),
      { status: 400, headers }
    );
  }

  const kv = env?.CORKBOARDS || null;
  if (kv) {
    const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'local';
    const rlKey = `rl:${await hashIp(ip)}`;
    try {
      const recent = await kv.get(rlKey);
      if (recent && Date.now() - Number(recent) < RATE_LIMIT_SECONDS * 1000) {
        return new Response(
          JSON.stringify({ ok: false, error: 'Take a quick breath — you can pin another note in about 20 seconds!' }),
          { status: 429, headers }
        );
      }
    } catch {}
  }

  const note = {
    id: `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    board: boardId,
    author,
    tag,
    message,
    color,
    createdAt: new Date().toISOString(),
  };

  let notes = [note, ...(SEED_NOTES[boardId] || [])];
  if (kv) {
    try {
      const existing = await kv.get(`board:${boardId}`, 'json');
      const live = Array.isArray(existing) ? existing : [];
      const updated = [note, ...live].slice(0, MAX_STORED_PER_BOARD);
      await kv.put(`board:${boardId}`, JSON.stringify(updated));
      const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'local';
      await kv.put(`rl:${await hashIp(ip)}`, String(Date.now()), { expirationTtl: 60 });
      notes = [...updated, ...(SEED_NOTES[boardId] || [])];
    } catch (err) {
      return new Response(JSON.stringify({ ok: false, error: `Could not save note: ${err?.message || err}` }), { status: 500, headers });
    }
  }

  return new Response(JSON.stringify({ ok: true, note, notes }), { status: 201, headers });
}
