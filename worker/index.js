// Cloudflare Worker for MDC Kendall 3D ("Vice Kendall: Between Classes")
// Serves static assets via env.ASSETS and powers GET /api/kendall-live.json
// with 6-hour Cloudflare edge caching of official MDC Kendall calendars,
// The Reporter RSS, and MDC Sharks Athletics schedules!
import { buildKendallLivePayload } from './kendallFeed.js';
import { handleCorkboardsGet, handleCorkboardsPost } from './corkboards.js';
import { fetchKendallLiveWeather } from './kendallWeather.js';

const CACHE_TTL_SEC = 21600; // 6 hours — refreshes automatically multiple times daily!
const WEATHER_TTL_SEC = 900; // 15 minutes — live Miami weather at 11011 SW 104th St!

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

    if (url.pathname === '/api/kendall-weather.json') {
      const bypassCache = url.searchParams.get('refresh') === '1';
      const cache = caches.default;
      const cacheKey = new Request(`${url.origin}/api/kendall-weather.json`, { method: 'GET' });
      if (!bypassCache) {
        const hit = await cache.match(cacheKey);
        if (hit) return hit;
      }
      try {
        const payload = await fetchKendallLiveWeather();
        const response = new Response(JSON.stringify(payload), {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': `public, max-age=300, s-maxage=${WEATHER_TTL_SEC}`,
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
            tempF: 84,
            humidity: 74,
            heatIndexF: 89,
            windMph: 9,
            cloudCover: 35,
            condition: 'Partly Cloudy',
            overlay: 'clear',
            miamiHour: 14.5,
            miamiTimeLabel: '2:30 PM',
            source: 'fallback',
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'public, max-age=60',
              'Access-Control-Allow-Origin': '*',
            },
          }
        );
      }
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
