// Non-blocking client loader for live MDC Kendall events, The Reporter RSS,
// and MDC Sharks Athletics schedules served by Cloudflare Worker (/api/kendall-live.json)
// with graceful static fallback for local Vite development or offline play.

async function fetchJsonWithTimeout(url, ms = 6000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('json')) throw new Error('Not JSON');
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLiveKendallFeed() {
  const candidates = ['/api/kendall-live.json', '/data/kendall-live-fallback.json'];
  for (const url of candidates) {
    try {
      const data = await fetchJsonWithTimeout(url, 6000);
      if (data && (Array.isArray(data.events) || Array.isArray(data.reporter))) {
        const bulletin = Array.isArray(data.bulletin) ? data.bulletin : [];
        const events = [...bulletin, ...(data.events || [])];
        return {
          ...data,
          events,
          reporter: data.reporter || [],
          athletics: data.athletics || [],
          isLiveApi: url.startsWith('/api/'),
        };
      }
    } catch {
      // Fall through cleanly to fallback snapshot
    }
  }
  return null;
}
