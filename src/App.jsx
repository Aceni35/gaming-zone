import { useState } from 'react';
import { config } from './config';
import { useNow } from './hooks/useNow';
import { useViewport } from './hooks/useViewport';
import { useTerminals } from './hooks/useTerminals';
import { FLOOR_STATIONS } from './lib/stations';
import Header from './components/Header';
import FloorMap, { Legend, Zones } from './components/FloorMap';
import { Pricing, StationDetail, formatPhone } from './components/Sidebar';
import { Footer, Gallery, Owners, StationTypes } from './components/Sections';
import News from './components/News';
import ChatWidget from './components/ChatWidget';
import ChatButton from './components/ChatButton';
import { useNews } from './hooks/useNews';
import { supabaseConfigured } from './lib/supabase';
import { Reveal } from './lib/motion';
import { isClosedHours, openAtLabel } from './lib/hours';

const RULE = '2px solid rgba(243,242,242,.22)';
const FILTERS = [['all', 'All'], ['free', 'Free now'], ['pc', 'PC'], ['premium', 'VIP'], ['ps5', 'PS5']];

function agoLabel(ms) {
  const s = Math.floor(ms / 1000);
  if (s < 3) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h ago` : `${Math.floor(h / 24)}d ago`;
}

function updatedLabel(updatedAt, now) {
  return updatedAt == null ? 'connecting…' : `updated ${agoLabel(now - updatedAt)}`;
}

function ClosedBanner({ lastReceivedAt, now, night }) {
  return (
    <div role="status" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px 24px', flexWrap: 'wrap', padding: '14px 20px', marginBottom: 24, background: 'rgba(236,48,19,.14)', border: '2px solid #ec3013', boxShadow: '0 0 22px rgba(236,48,19,.35)' }}>
      <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 'clamp(20px,2.4vw,28px)', letterSpacing: '-.01em', textTransform: 'uppercase', color: '#ec3013' }}>
        We're closed right now
      </span>
      <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(243,242,242,.75)' }}>
        {night ? `Open again at ${openAtLabel}` : <>Live map offline · {lastReceivedAt ? `last update ${agoLabel(now - lastReceivedAt)}` : 'no data received'}</>}
      </span>
    </div>
  );
}

export default function App() {
  // Read the terminals from Upstash Redis on load, then every config.pollSeconds (60s by default).
  const { stations: liveStations, lastReceivedAt, checked, error } = useTerminals(config.pollSeconds * 1000);
  const now = useNow(1000);
  // Offline when nothing has arrived for longer than config.offlineAfterMinutes (or nothing ever).
  // Closed every night from 01:00 to 08:00 Podgorica time, whatever the live data says.
  const night = isClosedHours(now);
  const offline = night || (checked && (lastReceivedAt == null || now - lastReceivedAt > config.offlineAfterMinutes * 60000));
  // With no terminals from Redis, keep the full floor on screen with every station marked offline.
  const stations = liveStations ?? (offline ? FLOOR_STATIONS : null);
  const { narrow, compact } = useViewport();
  const { posts: news, hasMore: moreNews } = useNews(3);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  const longMs = config.longSessionHours * 3600000;
  const instaHandle = '@' + config.instagram;
  const instaUrl = 'https://instagram.com/' + config.instagram;
  const ps = config.pollSeconds;
  const pollLabel = ps >= 60 ? `${Math.round(ps / 60)} min` : `${ps}s`;
  const selectedStation = (stations || []).find((s) => s.id === selected);

  return (
    <div style={{ minHeight: '100vh', background: '#0b0a0f', color: '#f3f2f2', fontFamily: 'var(--font-body)' }}>
      <Header instaHandle={instaHandle} instaUrl={instaUrl} hasNews={news.length > 0} />

      <section id="map" style={{ padding: '24px clamp(16px,4vw,32px) 32px', borderBottom: RULE }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, flexWrap: 'wrap', marginBottom: 28 }}>
          <div style={{ maxWidth: 720 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: offline ? '#ec3013' : '#ff3d9a', marginBottom: 14 }}>
              <span className={`live-dot${offline ? ' is-offline' : ''}`} />
              <span>{night ? `Closed · open at ${openAtLabel}` : offline ? 'Offline · closed' : `Live floor · ${updatedLabel(lastReceivedAt, now)}`}</span>
            </div>
            <h1 style={{ fontSize: 'clamp(34px,4.5vw,60px)', lineHeight: 0.95, letterSpacing: '-.03em', margin: 0, textWrap: 'balance' }}>
              Check the floor before you walk in.
            </h1>
            <div className="reserve">
              {supabaseConfigured && <ChatButton label="Chat to reserve" className="reserve-chat" />}
              <div className="reserve-call">
                <span className="reserve-label">{supabaseConfigured ? 'or call' : 'Call to reserve'}</span>
                {config.phones.map((phone) => (
                  <a key={phone} href={`tel:${phone}`} className="reserve-phone">{formatPhone(phone)}</a>
                ))}
              </div>
            </div>
          </div>
          <div className="filter-bar">
            {FILTERS.map(([key, label]) => (
              <button
                key={key}
                className={`filter-btn${filter === key ? ' is-active' : ''}`}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {offline && <ClosedBanner lastReceivedAt={lastReceivedAt} now={now} night={night} />}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
          <div style={{ flex: '1 1 480px', minWidth: 0, maxWidth: 'calc((100vh - 120px) * 1.2 + 32px)' }}>
            <Zones stations={stations} offline={offline} />
            <FloorMap
              offline={offline}
              stations={stations}
              now={now}
              filter={filter}
              selected={selected}
              onSelect={setSelected}
              narrow={narrow}
              compact={compact}
              longMs={longMs}
              glow={config.neonGlow}
            />
            <Legend longLabel={`${config.longSessionHours}h`} />
          </div>

          <div style={{ flex: '1 1 300px', minWidth: 260, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <StationDetail offline={offline} station={selectedStation} now={now} compact={compact} longMs={longMs} error={error} />
            <Pricing />
          </div>
        </div>
      </section>

      {news.length > 0 && <Reveal><News posts={news} hasMore={moreNews} /></Reveal>}
      <Reveal><StationTypes /></Reveal>
      <Reveal><Gallery narrow={narrow} instaHandle={instaHandle} instaUrl={instaUrl} /></Reveal>
      <Reveal><Owners /></Reveal>
      <Footer instaHandle={instaHandle} instaUrl={instaUrl} pollLabel={pollLabel} phones={config.phones} chat={supabaseConfigured} />
      {supabaseConfigured && <ChatWidget night={night} />}
    </div>
  );
}
