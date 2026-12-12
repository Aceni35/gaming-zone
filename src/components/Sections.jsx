import { useState } from 'react';
import { COLORS, SPECS } from '../lib/stations';
import { formatPhone } from './Sidebar';
import ImageSlot from './ImageSlot';
import ChatButton from './ChatButton';
import PhotoViewer from './PhotoViewer';

const RULE = '2px solid rgba(243,242,242,.22)';
const GRID_BG = 'rgba(243,242,242,.22)';
const kicker = (color) => ({ fontSize: 12, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color });
const h2 = { fontSize: 'clamp(32px,4.5vw,56px)', lineHeight: 0.95, letterSpacing: '-.03em', margin: 0 };

const TYPES = [
  { count: '15 stations', name: 'PC', text: 'The main floor. Grab a seat with your squad and queue up.', color: COLORS.cyan,
    specs: [{ label: 'PC-1 – PC-10', items: SPECS.pc }, { label: 'PC-11 – PC-15', items: SPECS.pcTop }] },
  { count: '5 stations', name: 'VIP', text: 'Top-tier rigs along the left wall for ranked nights.', color: COLORS.amber,
    specs: [{ label: 'VIP-1 – VIP-5', items: SPECS.premium }] },
  { count: '3 consoles', name: 'PlayStation 5', text: 'FIFA, UFC and more, played from the couch.', color: COLORS.pink,
    specs: [{ label: 'PS-1 – PS-3', items: SPECS.ps5 }] },
];

export function StationTypes() {
  return (
    <section id="stations" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 2, background: GRID_BG, borderBottom: RULE }}>
      {TYPES.map((t) => (
        <div key={t.name} style={{ background: '#0b0a0f', padding: 'clamp(16px,4vw,32px)' }}>
          <div style={{ ...kicker(t.color), marginBottom: 18 }}>{t.count}</div>
          <h3 style={{ fontSize: 28, margin: '0 0 10px' }}>{t.name}</h3>
          <p style={{ margin: 0, color: 'rgba(243,242,242,.75)' }}>{t.text}</p>
          {t.specs.map((g) => (
            <div key={g.label} style={{ marginTop: 20, paddingTop: 14, borderTop: RULE }}>
              <div style={{ ...kicker(t.color), marginBottom: 10 }}>{g.label}</div>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 6 }}>
                {g.items.map((item) => (
                  <li key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600, fontSize: 15 }}>
                    <span style={{ flex: 'none', width: 6, height: 6, background: t.color, boxShadow: `0 0 8px ${t.color}` }} />{item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}

const PHOTOS = [
  // `position` picks which part of the photo stays visible when it's cropped to fit.
  { id: 'photo-1', src: '/uploads/gallery-01.jpg', position: '50% 58%', n: '01', label: 'Main floor', placeholder: 'Drop a wide shot of the room', color: COLORS.cyan },
  { id: 'photo-2', src: '/uploads/gallery-02.jpg', position: '50% 50%', n: '02', label: 'PC-11 – PC-15', placeholder: 'Drop a photo', color: COLORS.amber },
  { id: 'photo-3', src: '/uploads/gallery-03.jpg', position: '50% 62%', n: '03', label: 'Setup', placeholder: 'Drop a tall photo', color: COLORS.cyan },
];

// Only in the full-screen viewer ("View more"); the 3 above are shown on the page.
const MORE_PHOTOS = [
  { src: '/uploads/gallery-04.jpg', label: 'The arena', color: COLORS.pink },
  { src: '/uploads/gallery-05.jpg', label: 'PS corner', color: COLORS.cyan },
  { src: '/uploads/gallery-06.jpg', label: 'PC rows', color: COLORS.amber },
  { src: '/uploads/gallery-07.jpg', label: 'Main floor', color: COLORS.pink },
  { src: '/uploads/gallery-08.jpg', label: 'Night shift', color: COLORS.cyan },
  { src: '/uploads/gallery-09.jpg', label: 'Front desk', color: COLORS.amber },
];

const ALL_PHOTOS = [...PHOTOS, ...MORE_PHOTOS];

function PhotoLabel({ n, label, color }) {
  return (
    <div style={{ position: 'absolute', left: 0, bottom: 0, display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: '#0b0a0f', pointerEvents: 'none', fontSize: 11, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', zIndex: 1 }}>
      <span style={{ color }}>{n}</span><span>{label}</span>
    </div>
  );
}

export function Gallery({ narrow, instaHandle, instaUrl }) {
  const [viewer, setViewer] = useState(null); // index of the photo open in the viewer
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
          <button key={p.id} type="button" className="photo-cell" onClick={() => setViewer(i)} aria-label={`Open photo: ${p.label}`} style={{ padding: 0, border: 0, cursor: 'zoom-in', font: 'inherit', color: 'inherit', textAlign: 'left', position: 'relative', gridArea: pg.areas[i], background: '#0f0e14', outline: '2px solid transparent', outlineOffset: -2, '--hover-color': p.color, '--hover-glow': `${p.color}66` }}>
            <img src={p.src} alt={p.label} loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: p.position }} />
            <PhotoLabel n={p.n} label={p.label} color={p.color} />
          </button>
        ))}
        <a href={instaUrl} target="_blank" rel="noopener noreferrer" className="insta-cta" style={{ gridArea: pg.cta, minWidth: 0, display: 'flex', flexWrap: 'wrap', gap: '6px 16px', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', background: COLORS.pink, color: '#0b0a0f' }}>
          <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase' }}>Tag us — get on the wall</span>
          <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 12px', minWidth: 0, overflowWrap: 'anywhere', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 'clamp(18px,2.4vw,28px)', lineHeight: 1, letterSpacing: '-.02em' }}>
            {instaHandle} <span>→</span>
          </span>
        </a>
      </div>
      <button type="button" className="more-photos-btn" onClick={() => setViewer(PHOTOS.length)} aria-haspopup="dialog"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, width: '100%', marginTop: -2, padding: '14px 20px', background: '#0b0a0f', border: RULE, color: '#f3f2f2', font: 'inherit', fontSize: 12, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', cursor: 'pointer' }}>
        <span>View more photos · +{MORE_PHOTOS.length}</span>
        <span className="more-photos-stack" aria-hidden="true">
          {MORE_PHOTOS.slice(0, 3).map((p) => <img key={p.src} src={p.src} alt="" loading="lazy" />)}
          <span style={{ color: COLORS.cyan, fontSize: 16, marginLeft: 8 }}>→</span>
        </span>
      </button>
      {viewer != null && <PhotoViewer photos={ALL_PHOTOS} start={viewer} onClose={() => setViewer(null)} />}
    </section>
  );
}

// `hours` is thousands of hours in the main game. `circuits` is the competitive record,
// grouped by circuit; `result` picks the chip style in RESULTS.
const OWNERS = [
  {
    id: 'owner-1', photo: '/uploads/owner-1.jpg', player: 'Player 01', name: 'Ildiar Demiri', tag: 'ScorpiioooN', game: 'CS2', hours: 13, color: COLORS.cyan,
    circuits: [
      { name: 'IESF', sub: 'International', events: [
        { event: 'World Championship', meta: 'Indonesia · 2022', result: 'intl' },
        { event: 'European Championship', meta: 'Romania · 2022', result: 'intl' },
      ] },
      { name: 'RaiGamers', sub: 'Kosovo league', events: [
        { event: 'Season 1', meta: 'Kosovo', result: 'top2' },
        { event: 'Season 2', meta: 'Kosovo', result: 'top8' },
      ] },
      { name: 'Phygital', sub: 'Games of the Future', events: [
        { event: 'Montenegro Qualifiers', meta: 'Montenegro', result: 'champion' },
        { event: 'Abu Dhabi', meta: 'United Arab Emirates', result: 'top4' },
        { event: 'Montenegro Qualifiers 2026', meta: 'Road to Kazakhstan', result: 'champion' },
      ] },
      { name: 'Escape Gaming', sub: 'Tournaments', events: [
        { event: 'Summer Tournament', meta: 'Escape Gaming', result: 'champion' },
        { event: 'Winter Tournament', meta: 'Escape Gaming', result: 'champion' },
        { event: 'Winter MVP', meta: 'Escape Gaming', result: 'mvp' },
      ] },
    ],
  },
  {
    id: 'owner-2', photo: '/uploads/owner-2.jpg', player: 'Player 02', name: 'Aco Nilovic', tag: 'S1LeX', game: 'CS2', hours: 8, color: COLORS.pink,
    circuits: [
      { name: 'Phygital', sub: 'Games of the Future', events: [
        { event: 'Montenegro Qualifiers', meta: 'Montenegro', result: 'champion' },
        { event: 'Abu Dhabi Qualifiers', meta: 'Road to Abu Dhabi', result: 'champion' },
        { event: 'Abu Dhabi', meta: 'United Arab Emirates', result: 'top4' },
      ] },
      { name: 'Escape Gaming', sub: 'Tournaments', events: [
        { event: 'Summer Tournament', meta: 'Escape Gaming', result: 'champion' },
        { event: 'Winter Tournament', meta: 'Escape Gaming', result: 'champion' },
      ] },
    ],
  },
];

function OwnerCard({ o, mobileOrder }) {
  const stat = { fontSize: 10, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(243,242,242,.55)' };
  return (
    <div className="owner-slot" style={{ flex: '1 1 360px', minWidth: 0, '--m-order': mobileOrder }}>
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
            <div style={{ padding: '10px 16px' }}><div style={stat}>Hours in {o.game}</div><div style={{ fontWeight: 800, fontSize: 15, color: o.color }}>{o.hours}K+</div></div>
          </div>
        </div>
      </div>
    </div>
  );
}

const CIRCUITS = [
  { name: 'IESF', sub: 'International', events: [
    { event: 'World Championship', meta: 'Indonesia · 2022', result: 'intl' },
    { event: 'European Championship', meta: 'Romania · 2022', result: 'intl' },
  ] },
  { name: 'RaiGamers', sub: 'Kosovo league', events: [
    { event: 'Season 1', meta: 'Kosovo', result: 'top2' },
    { event: 'Season 2', meta: 'Kosovo', result: 'top8' },
  ] },
  { name: 'Phygital', sub: 'Games of the Future', events: [
    { event: 'Montenegro Qualifiers', meta: 'Montenegro', result: 'champion' },
    { event: 'Abu Dhabi', meta: 'United Arab Emirates', result: 'top4' },
    { event: 'Montenegro Qualifiers 2026', meta: 'Road to Kazakhstan', result: 'champion' },
  ] },
];

const RESULTS = {
  champion: { label: 'Champion', style: { background: COLORS.amber, color: '#0b0a0f', borderColor: COLORS.amber, boxShadow: `0 0 14px ${COLORS.amber}80` } },
  mvp: { label: 'MVP', style: { color: COLORS.amber, borderColor: COLORS.amber, boxShadow: `0 0 14px ${COLORS.amber}50` } },
  top2: { label: 'Top 2', style: { color: COLORS.cyan, borderColor: COLORS.cyan } },
  top4: { label: 'Top 4', style: { color: COLORS.cyan, borderColor: `${COLORS.cyan}80` } },
  top8: { label: 'Top 8', style: { color: 'rgba(243,242,242,.75)', borderColor: 'rgba(243,242,242,.35)' } },
  intl: { label: 'Competed', style: { color: COLORS.pink, borderColor: COLORS.pink } },
};

function TrophyCase({ o, mobileOrder }) {
  const events = o.circuits.flatMap((c) => c.events);
  const titles = events.filter((e) => e.result === 'champion').length;
  return (
    <div className={`owner-slot trophy-case${o.circuits.length === 1 ? ' is-single' : ''}`} style={{ '--tc': o.color, '--m-order': mobileOrder, '--circuits': o.circuits.length }}>
      <div className="trophy-bar" style={{ background: o.color }}>
        <span>{o.player} · Trophy case</span><span>{o.name}</span>
      </div>
      <div className="trophy-hours">
        <div style={kicker('rgba(243,242,242,.6)')}>Hours in {o.game}</div>
        <div className="trophy-hours-num">{o.hours}<span style={{ color: o.color }}>K+</span></div>
        <div style={{ ...kicker('rgba(243,242,242,.75)'), display: 'flex', gap: 14 }}>
          <span><span style={{ color: COLORS.amber }}>{titles}×</span> champion</span>
          <span>{events.length} events</span>
        </div>
      </div>
      <div className="trophy-circuits">
        {o.circuits.map((c) => (
          <div key={c.name} className="trophy-circuit">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginBottom: 6 }}>
              <h3 style={{ fontSize: 22, lineHeight: 1, margin: 0 }}>{c.name}</h3>
              <span style={kicker('rgba(243,242,242,.55)')}>{c.sub}</span>
            </div>
            <ul className="trophy-list">
              {c.events.map((e) => {
                const r = RESULTS[e.result];
                return (
                  <li key={e.event} className="trophy-row">
                    <span className="trophy-chip" style={r.style}>{r.label}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.2 }}>{e.event}</div>
                      <div style={{ fontSize: 12, color: 'rgba(243,242,242,.6)' }}>{e.meta}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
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
        <OwnerCard o={OWNERS[0]} mobileOrder={0} />
        <div className="owner-slot" style={{ '--m-order': 2, flex: '0 0 auto', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 'clamp(28px,3vw,40px)', fontStyle: 'italic', color: 'transparent', WebkitTextStroke: `1.5px ${COLORS.amber}`, textShadow: '0 0 16px rgba(255,165,58,.6)' }}>VS</div>
        <OwnerCard o={OWNERS[1]} mobileOrder={3} />
        <TrophyCase o={OWNERS[0]} mobileOrder={1} />
        <TrophyCase o={OWNERS[1]} mobileOrder={4} />
      </div>
    </section>
  );
}

export function Footer({ instaHandle, instaUrl, pollLabel, phones, chat = false }) {
  return (
    <footer style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', padding: '20px clamp(16px,4vw,32px)', fontSize: 12, fontWeight: 600, letterSpacing: '.12em', textTransform: 'uppercase', color: 'rgba(243,242,242,.55)' }}>
      <span>Gaming Zone</span>
      <a href={instaUrl} target="_blank" rel="noopener noreferrer">Instagram {instaHandle}</a>
      <span style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        {chat && <ChatButton label="Chat with us" className="is-small" />}
        {phones.map((phone) => <a key={phone} href={`tel:${phone}`}>{formatPhone(phone)}</a>)}
      </span>
      <span>Map refreshes every {pollLabel}</span>
    </footer>
  );
}
