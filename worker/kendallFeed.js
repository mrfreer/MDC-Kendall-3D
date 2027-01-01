// Shared Live MDC Kendall Feed Aggregator (runs on Cloudflare Workers & Node!)
// Pulls strictly official public MDC feeds:
// 1. MDC Localist Calendar JSON API (filtered to Kendall Campus + building mapping)
// 2. The Reporter Student Newspaper WordPress RSS (mdcthereporter.com/feed/)
// 3. MDC Sharks Athletics Composite RSS (mdcathletics.com/composite?print=rss)

const CAL_URL = 'https://calendar.mdc.edu/api/2/events?days=30&pp=60';
const REPORTER_URL = 'https://mdcthereporter.com/feed/';
const ATHLETICS_URL = 'https://www.mdcathletics.com/composite?print=rss';
const UA = 'MDC-Kendall-3D-Campus-Sim/1.0 (+https://mdc3d.freerschool.com)';

function decodeEntities(str = '') {
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8212;|&mdash;/g, '—')
    .replace(/&#8216;|&#8217;|&rsquo;|&lsquo;/g, "'")
    .replace(/&#8220;|&#8221;|&rdquo;|&ldquo;/g, '"')
    .replace(/&#038;|&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

function getTag(xml, tag) {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = xml.match(re);
  return m ? decodeEntities(m[1]) : '';
}

export function inferKendallBuilding(title = '', room = '', location = '') {
  const hay = `${title} ${room} ${location}`.toLowerCase();
  if (/\bbldg\.?\s*r\b|\bbuilding\s*r\b|global business|admissions|r\s*40\d|r\s*1\d\d/.test(hay)) return 'R';
  if (/\bbldg\.?\s*m\b|\bbuilding\s*m\b|art gallery|black\s*box|reporter|theatre|music/.test(hay)) return 'M';
  if (/\bbldg\.?\s*g\b|\bbuilding\s*g\b|gibson|gym|fitness|sharkfit|pool|aquatic|basketball/.test(hay)) return 'G';
  if (/\bbldg\.?\s*8\b|\bbuilding\s*8\b|8000|hernandez|food court|bookstore|ai center/.test(hay)) return '8';
  if (/\bbldg\.?\s*6\b|\bbuilding\s*6\b|6000|mccarthy|6120|entec|talking place/.test(hay)) return '6';
  if (/\bbldg\.?\s*2\b|\bbuilding\s*2\b|2000|learning commons|library|breezeway/.test(hay)) return '2';
  if (/\bbldg\.?\s*3\b|\bbuilding\s*3\b|3000|science|math/.test(hay)) return '3';
  if (/\bbldg\.?\s*9\b|\bbuilding\s*9\b|9000|engineering/.test(hay)) return '9';
  if (/\bbldg\.?\s*k\b|\bbuilding\s*k\b|fascell|conference/.test(hay)) return 'K';
  if (/\bfred shaw\b|\bplaza\b/.test(hay)) return 'PLAZA';
  return 'PLAZA';
}

function formatMiamiDate(isoStr) {
  if (!isoStr) return { dateLabel: 'Upcoming', timeLabel: '', isToday: false, dayKey: '' };
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return { dateLabel: 'Upcoming', timeLabel: '', isToday: false, dayKey: '' };
  try {
    const nowDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
    const evDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(d);
    const dateLabel = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', month: 'short', day: 'numeric', weekday: 'short',
    }).format(d);
    const hasExplicitTime = !/T00:00:00/.test(isoStr);
    const timeLabel = hasExplicitTime
      ? new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit',
      }).format(d)
      : 'All Day';
    return { dateLabel, timeLabel, isToday: evDay === nowDay, dayKey: evDay };
  } catch {
    return { dateLabel: isoStr.slice(0, 10), timeLabel: '', isToday: false, dayKey: isoStr.slice(0, 10) };
  }
}

async function fetchWithTimeout(url, ms = 7500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchKendallCalendar() {
  const res = await fetchWithTimeout(CAL_URL);
  const data = await res.json();
  const seenTitles = new Set();
  const out = [];

  for (const wrap of data.events || []) {
    const e = wrap?.event;
    if (!e || !e.title) continue;
    const isKendall =
      /kendall/i.test(e.location_name || '') ||
      /kendall/i.test(e.address || '') ||
      /11011\s*SW\s*104/i.test(e.address || '') ||
      (e.filters?.event_campus || []).some((c) => /kendall/i.test(c?.name || ''));
    if (!isKendall) continue;

    const cleanTitle = decodeEntities(e.title);
    const normKey = cleanTitle.toLowerCase().replace(/\s+day\s*\d+$/i, '');
    // Keep distinct events (collapse identical daily recurring fitness repeats to next occurrence)
    if (seenTitles.has(normKey)) continue;
    seenTitles.add(normKey);

    const start = e.event_instances?.[0]?.event_instance?.start || '';
    const when = formatMiamiDate(start);
    const room = decodeEntities(e.room_number || '');
    const locName = decodeEntities(e.location_name || 'Kendall Campus');
    const desc = decodeEntities(e.description_text || e.description || '').slice(0, 220);

    out.push({
      id: `mdc_${e.id}`,
      title: cleanTitle,
      building: inferKendallBuilding(cleanTitle, room, locName),
      room: room || locName,
      start,
      dateLabel: when.dateLabel,
      timeLabel: when.timeLabel,
      isToday: when.isToday,
      description: desc || `${cleanTitle} at MDC Kendall Campus.`,
      url: e.localist_url || 'https://calendar.mdc.edu/',
    });
    if (out.length >= 10) break;
  }
  return out;
}

async function fetchReporterArticles() {
  const res = await fetchWithTimeout(REPORTER_URL);
  const xml = await res.text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)];
  const out = [];
  for (const m of items) {
    const block = m[1];
    const title = getTag(block, 'title');
    if (!title) continue;
    const link = getTag(block, 'link') || 'https://mdcthereporter.com/';
    const pubDate = getTag(block, 'pubDate');
    const desc = getTag(block, 'description').slice(0, 220);
    const d = pubDate ? new Date(pubDate) : null;
    const dateLabel = d && !Number.isNaN(d.getTime())
      ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(d)
      : '';
    out.push({ title, link, dateLabel, excerpt: desc });
    if (out.length >= 6) break;
  }
  return out;
}

async function fetchAthleticsSchedule() {
  const res = await fetchWithTimeout(ATHLETICS_URL);
  const xml = await res.text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)];
  const now = Date.now() - 6 * 3600 * 1000;
  const horizon = Date.now() + 45 * 86400 * 1000;
  const upcoming = [];

  for (const m of items) {
    const block = m[1];
    const pubDate = getTag(block, 'pubDate');
    const d = pubDate ? new Date(pubDate) : null;
    if (!d || Number.isNaN(d.getTime())) continue;
    const ts = d.getTime();
    if (ts < now || ts > horizon) continue;

    const desc = getTag(block, 'description');
    const oppRaw = getTag(block, 'ps:opponent') || getTag(block, 'title');
    const isAway = /^at\s+/i.test(oppRaw);
    const opponent = oppRaw.replace(/^(at|vs\.?)\s+/i, '').trim() || 'Visitors';
    const sportMatch = desc.match(/^([^:]+?)\s+on\s+/i);
    const sport = sportMatch ? sportMatch[1].trim() : 'MDC Sharks Athletics';
    const when = formatMiamiDate(d.toISOString());

    upcoming.push({
      sport,
      opponent,
      isHome: !isAway,
      isBasketball: /basketball/i.test(sport),
      dateLabel: when.dateLabel,
      timeLabel: when.timeLabel,
      isToday: when.isToday,
      start: d.toISOString(),
      url: getTag(block, 'link') || 'https://www.mdcathletics.com/',
    });
    if (upcoming.length >= 8) break;
  }
  return upcoming;
}

export async function buildKendallLivePayload() {
  const [calRes, repRes, athRes] = await Promise.allSettled([
    fetchKendallCalendar(),
    fetchReporterArticles(),
    fetchAthleticsSchedule(),
  ]);

  const events = calRes.status === 'fulfilled' ? calRes.value : [];
  const reporter = repRes.status === 'fulfilled' ? repRes.value : [];
  const athletics = athRes.status === 'fulfilled' ? athRes.value : [];

  return {
    fetchedAt: new Date().toISOString(),
    sources: {
      calendar: calRes.status === 'fulfilled' ? 'live' : 'unavailable',
      reporter: repRes.status === 'fulfilled' ? 'live' : 'unavailable',
      athletics: athRes.status === 'fulfilled' ? 'live' : 'unavailable',
    },
    events,
    reporter,
    athletics,
  };
}
