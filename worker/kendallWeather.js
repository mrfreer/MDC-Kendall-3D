// Live real-time Miami weather for MDC Kendall Campus (11011 SW 104th St, Miami, FL 33176)
// Powered by Open-Meteo (free, no API key) and cached for 15 minutes at the Cloudflare edge.

const KENDALL_LAT = 25.6766;
const KENDALL_LON = -80.3718;

const WMO_LABELS = {
  0: 'Clear Miami Sky',
  1: 'Mostly Clear',
  2: 'Partly Cloudy',
  3: 'Overcast Skies',
  45: 'Morning Mist',
  48: 'Coastal Fog',
  51: 'Light Drizzle',
  53: 'Warm Drizzle',
  55: 'Heavy Drizzle',
  61: 'Light Miami Shower',
  63: 'Miami Sunshower',
  65: 'Tropical Downpour',
  80: 'Passing Shower',
  81: 'Miami Sunshower',
  82: 'Heavy Tropical Rain',
  95: 'Miami Thunderstorm',
  96: 'Thunderstorm',
  99: 'Severe Thunderstorm',
};

function getMiamiLocalTime(now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    }).formatToParts(now);
    const hRaw = Number(parts.find((p) => p.type === 'hour')?.value ?? 14);
    const mRaw = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
    const h = hRaw === 24 ? 0 : hRaw;
    const hours = h + mRaw / 60;
    const label = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(now);
    return { hours: Number(hours.toFixed(2)), label };
  } catch {
    return { hours: 14.0, label: '2:00 PM' };
  }
}

export async function fetchKendallLiveWeather() {
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${KENDALL_LAT}&longitude=${KENDALL_LON}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,cloud_cover,is_day` +
    `&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FNew_York`;

  const res = await fetch(url, {
    headers: { 'User-Agent': 'MDC-Kendall-3D-Simulator/1.0' },
  });
  if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
  const data = await res.json();
  const cur = data?.current || {};

  const tempF = Math.round(Number(cur.temperature_2m ?? 82));
  const humidity = Math.round(Number(cur.relative_humidity_2m ?? 72));
  const heatIndexF = Math.round(Number(cur.apparent_temperature ?? tempF));
  const windMph = Math.round(Number(cur.wind_speed_10m ?? 8));
  const cloudCover = Math.round(Number(cur.cloud_cover ?? 30));
  const wmoCode = Number(cur.weather_code ?? 1);
  const isRain = wmoCode >= 51;
  const condition = WMO_LABELS[wmoCode] || (isRain ? 'Miami Sunshower' : cloudCover > 65 ? 'Mostly Cloudy' : 'Partly Cloudy');
  const overlay = isRain ? 'sunshower' : tempF <= 62 ? 'cold_front' : 'clear';
  const miamiClock = getMiamiLocalTime();

  return {
    fetchedAt: new Date().toISOString(),
    location: 'MDC Kendall Campus · 11011 SW 104th St',
    tempF,
    humidity,
    heatIndexF,
    windMph,
    cloudCover,
    wmoCode,
    condition,
    overlay,
    isDay: cur.is_day === 1,
    miamiHour: miamiClock.hours,
    miamiTimeLabel: miamiClock.label,
    source: 'Open-Meteo',
  };
}
