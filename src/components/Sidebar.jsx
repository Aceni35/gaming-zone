import { COLORS, TYPE_INFO, elapsed, formatDuration } from '../lib/stations';
import ChatButton from './ChatButton';
import { supabaseConfigured } from '../lib/supabase';

const RULE = '2px solid rgba(243,242,242,.22)';
const label = { fontSize: 12, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(243,242,242,.6)', marginBottom: 6 };

export function StationDetail({ station, now, compact, longMs, error, offline }) {
  let body;
  if (offline) {
    body = (
      <div style={{ padding: 20 }}>
        <div style={{ ...label, color: COLORS.red, marginBottom: 10 }}>Closed</div>
        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 36, lineHeight: 1, color: COLORS.red, marginBottom: 10 }}>Offline</div>
        <div style={{ fontSize: 15, lineHeight: 1.5, color: 'rgba(243,242,242,.8)' }}>
          The live map isn't receiving data right now, so we're probably closed. Check our Instagram for opening times.
        </div>
      </div>
    );
  } else if (station) {
    const ti = TYPE_INFO[station.type] || TYPE_INFO.pc;
    const el = elapsed(station, now);
    const statusColor = station.occupied ? (el >= longMs ? COLORS.red : COLORS.pink) : COLORS.cyan;
    body = (
      <>
        <div style={{ padding: 20, borderBottom: RULE }}>
          <div style={{ ...label, color: ti.color }}>{ti.one}</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 48, lineHeight: 1, letterSpacing: '-.02em' }}>{station.label}</div>
        </div>
        <div style={{ padding: 20, borderBottom: RULE }}>
          <div style={label}>{station.occupied ? 'In use for' : 'Status'}</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 36, lineHeight: 1, color: statusColor }}>
            {station.occupied ? formatDuration(el, compact) : 'Free now'}
          </div>
          <div style={{ fontSize: 14, color: 'rgba(243,242,242,.7)', marginTop: 8 }}>
            {station.occupied && station.since
              ? 'Started at ' + new Date(station.since).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : 'Walk in and take it.'}
          </div>
        </div>
        <div style={{ padding: 20 }}>
          <div style={label}>Setup</div>
          <div style={{ fontSize: 15, lineHeight: 1.5 }}>{station.specs}</div>
        </div>
      </>
    );
  } else {
    body = (
      <div style={{ padding: 20 }}>
        <div style={{ ...label, marginBottom: 10 }}>Station detail</div>
        <div style={{ fontSize: 15, lineHeight: 1.5, color: 'rgba(243,242,242,.8)' }}>Tap any station on the map to see how long it's been in use.</div>
      </div>
    );
  }

  return (
    <aside style={{ border: RULE, background: '#0f0e14' }}>
      {body}
      {error && (
        <div style={{ padding: '14px 20px', borderTop: RULE, fontSize: 13, color: COLORS.amber }}>
          Can't reach live data — showing last known state.
        </div>
      )}
    </aside>
  );
}

/** +38269454055 → +382 69 454 055 */
export function formatPhone(phone) {
  return phone.replace(/^(\+382)(\d{2})(\d{3})(\d+)$/, '$1 $2 $3 $4');
}

const PRICES = [
  { name: 'PC', sub: '15 stations', price: '2,5€', color: COLORS.cyan },
  { name: 'VIP', sub: '5 stations', price: '3€', color: COLORS.amber },
  { name: 'PS5 · 2 players', sub: 'FIFA · UFC · more', price: '3€', color: COLORS.pink },
  { name: 'PS5 · 4 players', sub: 'FIFA · UFC · more', price: '5€', color: COLORS.pink },
];

export function Pricing() {
  const row = { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 88px', alignItems: 'center' };
  return (
    <div id="pricing" style={{ border: RULE, background: '#0f0e14' }}>
      <div style={{ ...row, alignItems: 'end', padding: '16px 0 10px' }}>
        <div style={{ padding: '0 16px', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 22, letterSpacing: '-.01em' }}>Pricing</div>
        <div style={{ padding: '0 8px', fontSize: 11, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(243,242,242,.6)' }}>Per hour</div>
      </div>
      {PRICES.map((p) => (
        <div key={p.name} className="price-row" style={{ ...row, borderTop: RULE, '--hover-bg': `${p.color}14` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', minWidth: 0 }}>
            <span style={{ flex: 'none', width: 4, alignSelf: 'stretch', background: p.color, boxShadow: `0 0 10px ${p.color}` }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 16, lineHeight: 1.1 }}>{p.name}</div>
              <div style={{ fontSize: 12, color: 'rgba(243,242,242,.6)' }}>{p.sub}</div>
            </div>
          </div>
          <div style={{ padding: '14px 8px', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 22, lineHeight: 1, color: p.color }}>{p.price}</div>
        </div>
      ))}
      <div className="price-cta-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '12px 16px', background: COLORS.pink, color: '#0b0a0f', fontSize: 11, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase' }}>
        <span style={{ whiteSpace: 'nowrap' }}>Pay at the front desk</span>
        {supabaseConfigured
          ? <ChatButton label="Chat or call to reserve" variant="dark" />
          : <span style={{ whiteSpace: 'nowrap' }}>Call to reserve</span>}
      </div>
    </div>
  );
}
