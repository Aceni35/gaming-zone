export const COLORS = {
  cyan: '#3fd0ff',
  pink: '#ff3d9a',
  amber: '#ffa53a',
  red: '#ec3013',
};

// Setup of each kind of station. PC-11..15 on the top row have the new 320Hz panels.
export const SPECS = {
  pc: ['360Hz monitor', 'Logitech G Pro X Superlight 1', 'HyperX Cloud 3'],
  pcTop: ['320Hz new panel', 'Logitech G Pro X Superlight 1', 'HyperX Cloud 3'],
  premium: ['500Hz Alienware monitor', 'Logitech G Pro X Superlight 1', 'Hall Effect GamaKay keyboard'],
  ps5: ['PS5 · big screen', '2 or 4 controllers', 'FIFA, UFC & more'],
};

export const TYPE_INFO = {
  pc: { name: 'PC', one: 'PC', color: COLORS.cyan, specs: SPECS.pc.join(' · ') },
  premium: { name: 'VIP', one: 'VIP PC', color: COLORS.amber, specs: SPECS.premium.join(' · ') },
  ps5: { name: 'PS5', one: 'PlayStation 5', color: COLORS.pink, specs: SPECS.ps5.join(' · ') },
};
const TOP_ROW_SPECS = SPECS.pcTop.join(' · ');

const COL_TOPS = [26.4, 37, 47.6, 58.2, 68.8];
// PS-1..3 spots on the floor plan, in PS_ORDER: PS-1 on the right wall, PS-2 bottom right, PS-3 far left.
const PS_SPOTS = [[85, 52], [72, 84], [3.6, 82]];
const PS_ORDER = ['PS PIKADO', 'PS XHAMI', 'PS3'];

/** Position of a station on the floor plan, as [left%, top%]. */
function stationPos(type, n) {
  if (type === 'premium') return [4.6, COL_TOPS[5 - n] - 3.2]; // VIP-1..5: left wall, from the bottom
  if (n <= 5) return [50.1, COL_TOPS[5 - n] + 0.6];               // PC-1..5: middle right, from the bottom
  if (n <= 10) return [32.6, COL_TOPS[10 - n]];                  // PC-6..10: middle left, from the bottom
  return [[11.7, 4], [23.2, 4], [33.9, 4], [45.2, 4], [57.4, 4]][n - 11]; // PC-11..15: top row, from the left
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

/** Finds the terminals array in the Redis payload (a bare array, or an object holding one). */
function terminalList(data) {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') return data.terminals || data.stations || Object.values(data).find(Array.isArray) || [];
  return [];
}

/**
 * Turns terminals like { name: 'PC-04', isItActive: true, activeSessionTime: 25 } into map stations.
 * `activeSessionTime` is in minutes, counted back from `receivedAt` so the timers keep ticking.
 * Terminals that aren't on the floor (ADMIN, RESERVE) are dropped.
 */
export function parseTerminals(data, receivedAt) {
  const stations = [];
  for (const t of terminalList(data)) {
    const name = String(t?.name || '').trim().toUpperCase();
    const m = /^(PC|VIP)-?0*(\d+)$/.exec(name);
    let station;
    if (m) {
      const n = Number(m[2]);
      const type = m[1] === 'PC' ? 'pc' : 'premium';
      const pos = type === 'premium' ? n <= 5 && stationPos(type, n) : n <= 15 && stationPos(type, n);
      if (!pos) continue;
      station = { id: name, label: `${m[1]}-${n}`, type, order: n, pos, specs: type === 'pc' && n > 10 ? TOP_ROW_SPECS : TYPE_INFO[type].specs };
    } else if (name.startsWith('PS')) {
      station = { id: name, label: name, type: 'ps5', order: PS_ORDER.indexOf(name) >>> 0, specs: TYPE_INFO.ps5.specs };
    } else {
      continue;
    }
    const occupied = !!t.isItActive;
    const minutes = Number(t.activeSessionTime) || 0;
    stations.push({ ...station, occupied, since: occupied ? new Date(receivedAt - minutes * 60000).toISOString() : null });
  }
  const rank = { pc: 0, premium: 1, ps5: 2 };
  stations.sort((a, b) => rank[a.type] - rank[b.type] || a.order - b.order || a.id.localeCompare(b.id));
  stations.filter((s) => s.type === 'ps5').forEach((s, i) => { s.pos = PS_SPOTS[i]; s.label = `PS-${i + 1}`; });
  return stations.filter((s) => s.pos);
}

/** Every station on the floor, all free — shown (as offline) when Redis has no terminals. */
export const FLOOR_STATIONS = parseTerminals([
  ...Array.from({ length: 15 }, (_, i) => ({ name: `PC-${i + 1}` })),
  ...Array.from({ length: 5 }, (_, i) => ({ name: `VIP-${i + 1}` })),
  ...PS_ORDER.map((name) => ({ name })),
], 0);
