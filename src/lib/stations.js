export const COLORS = {
  cyan: '#3fd0ff',
  pink: '#ff3d9a',
  amber: '#ffa53a',
  red: '#ec3013',
};

export const TYPE_INFO = {
  pc: { name: 'Standard', one: 'Standard PC', color: COLORS.cyan, specs: 'Gaming PC · 144Hz monitor · headset' },
  premium: { name: 'Premium', one: 'Premium PC', color: COLORS.amber, specs: 'High-end rig · 240Hz monitor · pro peripherals' },
  ps5: { name: 'PS5', one: 'PlayStation 5', color: COLORS.pink, specs: 'PS5 · big screen · 2 controllers · FIFA, UFC & more' },
};

/** Position of a station on the floor plan, as [left%, top%]. */
export function stationPos(id) {
  const colTops = [26.4, 37, 47.6, 58.2, 68.8];
  const n = parseInt(id.replace(/\D/g, ''), 10);
  if (id.startsWith('PS')) return [[85, 52], [3.6, 82], [72, 84]][n - 1];
  if (id.startsWith('P')) return [4.6, colTops[n - 1] - 3.2];
  if (n <= 5) return [[11.7, 4], [23.2, 4], [33.9, 4], [45.2, 4], [57.4, 4]][n - 1];
  if (n <= 10) return [32.6, colTops[n - 6]];
  return [50.1, colTops[n - 11] + 0.6];
}

export function formatDuration(ms, compact) {
  const m = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, '0');
  return h ? (compact ? `${h}h${mm}` : `${h}h ${mm}m`) : `${m}m`;
}

export function elapsed(station, now) {
  return station.occupied && station.since ? now - new Date(station.since).getTime() : 0;
}

export function normalizeStations(json) {
  return (json.stations || json).map((s) => ({
    id: s.id,
    type: s.type,
    occupied: !!s.occupied,
    since: s.since,
  }));
}

// Mock data used when no API URL is configured. Each call flips one random station.
let mockData = null;
export function mockStations() {
  const now = Date.now();
  const min = 60000;
  if (!mockData) {
    const seed = [95, 0, 42, 130, 18, 0, 64, 210, 0, 33, 77, 0, 150, 12, 55, 88, 0, 190, 26, 0, 45, 0, 120];
    const ids = [...Array(15)].map((_, i) => ['S' + String(i + 1).padStart(2, '0'), 'pc'])
      .concat([...Array(5)].map((_, i) => ['P' + String(i + 1).padStart(2, '0'), 'premium']))
      .concat([...Array(3)].map((_, i) => ['PS' + (i + 1), 'ps5']));
    mockData = ids.map(([id, type], i) => ({
      id,
      type,
      occupied: seed[i] > 0,
      since: seed[i] > 0 ? new Date(now - seed[i] * min).toISOString() : null,
    }));
  } else {
    const s = mockData[Math.floor(Math.random() * mockData.length)];
    s.occupied = !s.occupied;
    s.since = s.occupied ? new Date(now).toISOString() : null;
  }
  return mockData.map((s) => ({ ...s }));
}
