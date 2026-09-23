import { COLORS } from '../lib/stations';
import ImageSlot from './ImageSlot';

const RULE = '2px solid rgba(243,242,242,.22)';
const GRID_BG = 'rgba(243,242,242,.22)';
const kicker = (color) => ({ fontSize: 12, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color });
const h2 = { fontSize: 'clamp(32px,4.5vw,56px)', lineHeight: 0.95, letterSpacing: '-.03em', margin: 0 };

const TYPES = [
  { count: '15 stations', name: 'Standard PC', text: 'The main floor. Grab a seat with your squad and queue up.', color: COLORS.cyan },
  { count: '5 stations', name: 'Premium PC', text: 'Top-tier rigs along the left wall for ranked nights.', color: COLORS.amber },
  { count: '3 consoles', name: 'PlayStation 5', text: 'FIFA, UFC and more, played from the couch.', color: COLORS.pink },
];

export function StationTypes() {
  return (
    <section id="stations" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 2, background: GRID_BG, borderBottom: RULE }}>
      {TYPES.map((t) => (
        <div key={t.name} style={{ background: '#0b0a0f', padding: 'clamp(16px,4vw,32px)' }}>
          <div style={{ ...kicker(t.color), marginBottom: 18 }}>{t.count}</div>
          <h3 style={{ fontSize: 28, margin: '0 0 10px' }}>{t.name}</h3>
          <p style={{ margin: 0, color: 'rgba(243,242,242,.75)' }}>{t.text}</p>
        </div>
      ))}
    </section>
  );
}

const PHOTOS = [
  // `position` picks which part of the photo stays visible when it's cropped to fit.
  { id: 'photo-1', src: '/uploads/interior-1.jpg', position: '50% 62%', n: '01', label: 'Main floor', placeholder: 'Drop a wide shot of the room', color: COLORS.cyan },
  { id: 'photo-2', src: '/uploads/interior-3.jpg', position: '60% 55%', n: '02', label: 'PC row', placeholder: 'Drop a photo', color: COLORS.amber },
  { id: 'photo-3', src: '/uploads/interior-2.jpg', position: '50% 45%', n: '03', label: 'Setup', placeholder: 'Drop a tall photo', color: COLORS.cyan },
];

export function Gallery({ narrow, instaHandle, instaUrl }) {
  const pg = narrow
    ? { cols: 'repeat(2,minmax(0,1fr))', rows: '180px 130px auto', areas: ['1 / 1 / 2 / 3', '2 / 1 / 3 / 2', '2 / 2 / 3 / 3'], cta: '3 / 1 / 4 / 3' }
    : { cols: 'repeat(4,minmax(0,1fr))', rows: 'clamp(150px,17vw,240px) auto', areas: ['1 / 1 / 2 / 3', '1 / 3 / 2 / 4', '1 / 4 / 2 / 5'], cta: '2 / 1 / 3 / 5' };

  return (
    <section id="photos" style={{ position: 'relative', overflow: 'hidden', padding: '40px clamp(16px,4vw,32px)', borderBottom: RULE }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ ...kicker(COLORS.cyan), marginBottom: 10 }}>Gallery</div>
        <h2 style={h2}>
          Inside the <span style={{ color: 'transparent', WebkitTextStroke: `1.5px ${COLORS.pink}`, textShadow: '0 0 18px rgba(255,61,154,.55)' }}>zone</span>
        </h2>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: pg.cols, gridTemplateRows: pg.rows, gap: 2, background: GRID_BG, border: RULE }}>
        {PHOTOS.map((p, i) => (
          <div key={p.id} className="photo-cell" style={{ position: 'relative', gridArea: pg.areas[i], background: '#0f0e14', outline: '2px solid transparent', outlineOffset: -2, '--hover-color': p.color, '--hover-glow': `${p.color}66` }}>
            {p.src
              ? <img src={p.src} alt={p.label} loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: p.position }} />
              : <ImageSlot id={p.id} placeholder={p.placeholder} />}
            <div style={{ position: 'absolute', left: 0, bottom: 0, display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: '#0b0a0f', pointerEvents: 'none', fontSize: 11, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', zIndex: 1 }}>
              <span style={{ color: p.color }}>{p.n}</span><span>{p.label}</span>
            </div>
          </div>
        ))}
        <a href={instaUrl} target="_blank" rel="noopener noreferrer" className="insta-cta" style={{ gridArea: pg.cta, minWidth: 0, display: 'flex', flexWrap: 'wrap', gap: '6px 16px', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', background: COLORS.pink, color: '#0b0a0f' }}>
          <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase' }}>Tag us — get on the wall</span>
          <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 12px', minWidth: 0, overflowWrap: 'anywhere', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 'clamp(18px,2.4vw,28px)', lineHeight: 1, letterSpacing: '-.02em' }}>
            {instaHandle} <span>→</span>
          </span>
        </a>
      </div>
    </section>
  );
}

const OWNERS = [
  { id: 'owner-1', photo: '/uploads/owner-1.jpg', player: 'Player 01', name: 'Ildiar Demiri', tag: '@scorpioon', game: 'CS2', seat: 'PS1', color: COLORS.cyan },
  { id: 'owner-2', photo: '/uploads/owner-2.jpg', player: 'Player 02', name: 'Aco Nilovic', tag: '@gamertag', game: 'CS2', seat: 'P01', color: COLORS.pink },
];

function OwnerCard({ o }) {
  const stat = { fontSize: 10, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(243,242,242,.55)' };
  return (
    <div style={{ flex: '1 1 360px', minWidth: 0 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'clamp(120px,14vw,170px) minmax(0,1fr)', background: '#0f0e14', border: `2px solid ${o.color}`, boxShadow: `0 0 22px ${o.color}40` }}>
        <div className="owner-photo" style={{ position: 'relative', borderRight: `2px solid ${o.color}` }}>
          {o.photo
            ? <img src={o.photo} alt={o.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 25%' }} />
            : <ImageSlot id={o.id} placeholder="Owner photo" />}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', background: o.color, color: '#0b0a0f', fontSize: 12, fontWeight: 800, letterSpacing: '.14em', textTransform: 'uppercase' }}>
            <span>{o.player}</span><span>Owner</span>
          </div>
          <div style={{ padding: '14px 16px 12px' }}>
            <h3 style={{ fontSize: 'clamp(22px,2.4vw,30px)', lineHeight: 1, margin: '0 0 4px' }}>{o.name}</h3>
            <div style={{ fontSize: 13, color: 'rgba(243,242,242,.65)' }}>{o.tag}</div>
          </div>
          <div style={{ marginTop: 'auto', display: 'grid', gridTemplateColumns: '1fr 1fr', borderTop: RULE }}>
            <div style={{ padding: '10px 16px', borderRight: RULE }}><div style={stat}>Main game</div><div style={{ fontWeight: 800, fontSize: 15 }}>{o.game}</div></div>
            <div style={{ padding: '10px 16px' }}><div style={stat}>Go-to seat</div><div style={{ fontWeight: 800, fontSize: 15 }}>{o.seat}</div></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Owners() {
  return (
    <section id="owners" style={{ padding: '40px clamp(16px,4vw,32px)', borderBottom: RULE }}>
      <div style={{ ...kicker(COLORS.amber), marginBottom: 10 }}>Player select</div>
      <h2 style={{ ...h2, marginBottom: 24 }}>Meet the owners</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
        <OwnerCard o={OWNERS[0]} />
        <div style={{ flex: '0 0 auto', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 'clamp(28px,3vw,40px)', fontStyle: 'italic', color: 'transparent', WebkitTextStroke: `1.5px ${COLORS.amber}`, textShadow: '0 0 16px rgba(255,165,58,.6)' }}>VS</div>
        <OwnerCard o={OWNERS[1]} />
      </div>
    </section>
  );
}

export function Footer({ instaHandle, instaUrl, pollLabel }) {
  return (
    <footer style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', padding: '20px clamp(16px,4vw,32px)', fontSize: 12, fontWeight: 600, letterSpacing: '.12em', textTransform: 'uppercase', color: 'rgba(243,242,242,.55)' }}>
      <span>Gaming Zone</span>
      <a href={instaUrl} target="_blank" rel="noopener noreferrer">Instagram {instaHandle}</a>
      <span>Map refreshes every {pollLabel}</span>
    </footer>
  );
}
