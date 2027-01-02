// Cloudflare Worker for MDC Kendall 3D ("Vice Kendall: Between Classes")
// Serves static assets via env.ASSETS and powers GET /api/kendall-live.json
// with 6-hour Cloudflare edge caching of official MDC Kendall calendars,
// The Reporter RSS, and MDC Sharks Athletics schedules!
import { buildKendallLivePayload } from './kendallFeed.js';
import { handleCorkboardsGet, handleCorkboardsPost } from './corkboards.js';

const CACHE_TTL_SEC = 21600; // 6 hours — refreshes automatically multiple times daily!

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/api/corkboards' || url.pathname === '/api/corkboards.json') {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
          },
        });
      }
      if (request.method === 'POST') return handleCorkboardsPost(request, env);
      return handleCorkboardsGet(request, env);
    }

    if (url.pathname === '/api/kendall-live.json') {
      const bypassCache = url.searchParams.get('refresh') === '1';
      const cache = caches.default;
      const cacheKey = new Request(`${url.origin}/api/kendall-live.json`, { method: 'GET' });

      if (!bypassCache) {
        const hit = await cache.match(cacheKey);
        if (hit) return hit;
      }

      try {
        const payload = await buildKendallLivePayload();
        // Merge optional manual Campus Bulletin overrides if present in static assets
        try {
          const bulRes = await env.ASSETS.fetch(new Request(`${url.origin}/data/campus-bulletin.json`));
          if (bulRes.ok) {
            const bul = await bulRes.json();
            if (Array.isArray(bul?.events) && bul.events.length) {
              payload.bulletin = bul.events;
            }
          }
        } catch {}

        const body = JSON.stringify(payload);
        const response = new Response(body, {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': `public, max-age=1800, s-maxage=${CACHE_TTL_SEC}`,
            'Access-Control-Allow-Origin': '*',
          },
        });
        ctx.waitUntil(cache.put(cacheKey, response.clone()));
        return response;
      } catch (err) {
        return new Response(
          JSON.stringify({
            fetchedAt: new Date().toISOString(),
            error: String(err?.message || err),
            events: [],
            reporter: [],
            athletics: [],
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'public, max-age=120',
            },
          }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};
