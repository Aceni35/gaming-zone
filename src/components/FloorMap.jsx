import { useEffect, useRef } from 'react';
import { COLORS, TYPE_INFO, elapsed, formatDuration, stationPos } from '../lib/stations';

const { cyan: CY, pink: PK, amber: AM, red: RD } = COLORS;
const RULE = '2px solid rgba(243,242,242,.22)';

/** Slowly pans the map back and forth on narrow screens until the user touches it. */
function useAutoPan(ref, enabled) {
  useEffect(() => {
    if (!enabled) return undefined;
    let lastTouch = 0;
    let dir = 1;
    let pos = null;
    let raf;
    const mark = (e) => { if (ref.current?.contains(e.target)) lastTouch = Date.now(); };
    const events = ['touchstart', 'pointerdown', 'wheel'];
    events.forEach((ev) => window.addEventListener(ev, mark, { passive: true }));
    const step = () => {
      const el = ref.current;
      if (el && Date.now() - lastTouch > 3000) {
        const max = el.scrollWidth - el.clientWidth;
        if (max > 0) {
          pos = Math.min(max, Math.max(0, (pos ?? el.scrollLeft) + dir * 0.4));
          if (Math.abs(pos - el.scrollLeft) > 2) pos = el.scrollLeft;
          el.scrollLeft = pos;
          if (pos >= max) dir = -1; else if (pos <= 0) dir = 1;
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      events.forEach((ev) => window.removeEventListener(ev, mark));
    };
  }, [ref, enabled]);
}

export function Zones({ stations, offline }) {
  const all = stations || [];
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2, background: 'rgba(243,242,242,.22)', border: RULE, marginBottom: 16 }}>
      {['pc', 'premium', 'ps5'].map((type) => {
        const free = all.filter((s) => s.type === type && !s.occupied).length;
        const info = TYPE_INFO[type];
        return (
          <div key={type} style={{ flex: '1 1 160px', background: '#0f0e14', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 10, height: 10, background: info.color, boxShadow: `0 0 10px ${info.color}` }} />
              <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 14, letterSpacing: '.08em', textTransform: 'uppercase' }}>{info.name}</span>
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: offline ? RD : CY }}>
              {offline ? 'Closed' : stations ? (free ? `${free} free` : 'Full') : ''}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function FloorMap({ stations, now, filter, selected, onSelect, narrow, compact, longMs, glow, offline }) {
  const mapRef = useRef(null);
  useAutoPan(mapRef, narrow);

  const matches = (s) => filter === 'all' || (filter === 'free' ? !s.occupied : s.type === filter);

  return (
    <>
      {narrow && (
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(243,242,242,.6)', marginBottom: 8 }}>
          Auto-panning · swipe to explore →
        </div>
      )}
      <div ref={mapRef} style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', background: '#0f0e14', border: RULE, padding: 'clamp(8px,2vw,14px)' }}>
        <div style={{ position: 'relative', minWidth: narrow ? 560 : 0, width: '100%', maxWidth: 'calc((100vh - 120px) * 1.2)', aspectRatio: '768/640', containerType: 'inline-size', borderTop: '3px solid rgba(243,242,242,.55)', borderLeft: '3px solid rgba(243,242,242,.55)', borderRight: '3px solid rgba(243,242,242,.55)' }}>
          <div style={{ position: 'absolute', left: '44.9%', top: '21.6%', width: 3, height: '57.6%', background: 'rgba(243,242,242,.55)' }} />
          <div style={{ position: 'absolute', left: '4.6%', top: '18%', fontSize: 'clamp(9px,1.3cqw,12px)', fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: AM }}>Premium</div>

          {(stations || []).map((s) => {
            const el = elapsed(s, now);
            const long = s.occupied && el >= longMs;
            const ps = s.type === 'ps5';
            const [l, t] = stationPos(s.id) || [0, 0];
            const accent = offline ? RD : s.occupied ? (long ? RD : PK) : CY;
            return (
              <button
                key={s.id}
                className="station-btn"
                onClick={() => onSelect(selected === s.id ? null : s.id)}
                aria-label={`${s.id} ${offline ? 'closed' : s.occupied ? 'in use' : 'free'}`}
                style={{
                  position: 'absolute', left: `${l}%`, top: `${t}%`,
                  width: ps ? '11%' : '9%', height: ps ? '13.2%' : '8.2%',
                  borderRadius: ps ? '50%' : 0,
                  display: 'flex', flexDirection: 'column',
                  justifyContent: ps ? 'center' : 'space-between', alignItems: ps ? 'center' : 'flex-start',
                  gap: 2, padding: 4, cursor: 'pointer', fontFamily: 'var(--font-body)', color: '#f3f2f2',
                  background: offline ? 'rgba(236,48,19,.1)' : s.occupied ? (long ? 'rgba(236,48,19,.14)' : 'rgba(255,61,154,.12)') : 'rgba(63,208,255,.06)',
                  border: `2px solid ${accent}`,
                  boxShadow: !offline && !s.occupied && glow ? '0 0 14px rgba(63,208,255,.45), inset 0 0 10px rgba(63,208,255,.15)' : 'none',
                  opacity: offline ? 0.6 : matches(s) ? 1 : 0.18,
                  outline: selected === s.id ? '2px solid #f3f2f2' : 'none', outlineOffset: 3,
                  transition: 'opacity .2s',
                }}
              >
                <span style={{ fontSize: 'clamp(10px,1.25cqw,11px)', fontWeight: 600, letterSpacing: '.1em', color: s.type === 'premium' ? AM : 'rgba(243,242,242,.7)' }}>{s.id}</span>
                <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 'clamp(10px,1.8cqw,16px)', lineHeight: 1, whiteSpace: 'nowrap', color: accent }}>
                  {offline ? 'OFF' : s.occupied ? formatDuration(el, compact) : 'FREE'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

export function Legend({ longLabel }) {
  const item = { display: 'flex', alignItems: 'center', gap: 8 };
  const sw = { width: 14, height: 14 };
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, marginTop: 16, fontSize: 12, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'rgba(243,242,242,.7)' }}>
      <div style={item}><span style={{ ...sw, border: `2px solid ${CY}`, boxShadow: `0 0 8px ${CY}` }} />Free</div>
      <div style={item}><span style={{ ...sw, background: 'rgba(255,61,154,.18)', border: `2px solid ${PK}` }} />In use · time played</div>
      <div style={item}><span style={{ ...sw, background: 'rgba(236,48,19,.18)', border: `2px solid ${RD}` }} />In use {longLabel}+</div>
      <div style={item}><span style={{ ...sw, border: '2px solid rgba(243,242,242,.55)', borderRadius: '50%' }} />PS5</div>
    </div>
  );
}
