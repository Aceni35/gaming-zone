import { useEffect, useRef, useState } from 'react';
import { getSupabase, supabaseConfigured, STAFF_PRESENCE_CHANNEL } from '../lib/supabase';
import { initials } from '../lib/motion';
import { setMeta } from '../lib/meta';
import { config } from '../config';
import { enableAlerts, alertsEnabled } from './alerts';
import { Switch } from './ui';
import ChatsTab from './ChatsTab';
import NewsTab from './NewsTab';
import '../styles/admin.css';

// Created first on this page, so the admin session is kept apart from visitor chat sessions.
const sb = supabaseConfigured ? getSupabase('admin') : null;
const STAFF_KEY = 'gz-admin-staff';

export default function AdminApp() {
  const [session, setSession] = useState(undefined);
  const [isStaff, setIsStaff] = useState(null);

  useEffect(() => {
    document.title = 'Gaming Zone · Admin';
    setMeta('name', 'robots', 'noindex, nofollow');
    if (!sb) return undefined;
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = sb.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setIsStaff(null);
    if (!session) return;
    sb.rpc('is_staff').then(({ data, error }) => {
      if (error) console.error('[admin] staff check failed', error);
      setIsStaff(Boolean(data));
    });
  }, [session?.user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!sb) return <Shell><p className="gza-note">Supabase isn't configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.</p></Shell>;
  if (session === undefined || (session && isStaff === null)) return <Shell><div className="gza-loading"><span className="gza-spinner" /></div></Shell>;
  if (!session) return <Shell subtitle="Sign in to answer chats and post news."><Login /></Shell>;
  if (!isStaff) {
    return (
      <Shell>
        <p className="gza-note">This account ({session.user.email}) isn't marked as staff. Add it to the <code>staff</code> table in Supabase.</p>
        <button type="button" className="gza-btn" onClick={() => sb.auth.signOut()}>Sign out</button>
      </Shell>
    );
  }
  return <Dashboard user={session.user} />;
}

function Shell({ children, subtitle }) {
  return (
    <div className="gza gza-center">
      <div className="gza-glow" aria-hidden="true" />
      <div className="gza-card">
        <div className="gza-card-head">
          <img src="/uploads/molo.jpg" alt="" className="gza-logo" />
          <div>
            <div className="gza-brand">Gaming Zone <span>Admin</span></div>
            {subtitle && <div className="gza-sub">{subtitle}</div>}
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error: authError } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (authError) setError('Wrong email or password.');
    else enableAlerts();
    setBusy(false);
  };

  return (
    <form className="gza-form" onSubmit={submit}>
      <label className="gza-field"><span>Email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus /></label>
      <label className="gza-field"><span>Password</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
      {error && <div className="gza-error" role="alert">{error}</div>}
      <button type="submit" className="gza-btn gza-btn-primary gza-btn-block" disabled={busy}>{busy ? <span className="gza-spinner is-small" /> : 'Sign in'}</button>
    </form>
  );
}

/** Tells visitors who is at the desk while this page is open and set to Online. */
function useStaffPresence(online, userId, name) {
  useEffect(() => {
    if (!online || !name) return undefined;
    // One presence entry per device, so two people on the same login both show up.
    const key = `${userId}:${name}`;
    const channel = sb.channel(STAFF_PRESENCE_CHANNEL, { config: { presence: { key } } });
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') channel.track({ name, since: new Date().toISOString() });
    });
    return () => { sb.removeChannel(channel); };
  }, [online, userId, name]);
}

/** Full-screen "Who's working?" picker, shown until someone is chosen on this device. */
function WhoIsWorking({ onPick }) {
  return (
    <div className="gza-who" role="dialog" aria-modal="true" aria-labelledby="gza-who-title">
      <div className="gza-who-card">
        <div className="gza-who-kicker">Starting a shift</div>
        <h2 id="gza-who-title" className="gza-who-title">Who's working?</h2>
        <p className="gza-note">Visitors will see this name in the chat.</p>
        <div className="gza-who-list">
          {config.staff.map((n, i) => (
            <button key={n} type="button" className="gza-who-btn" style={{ animationDelay: `${i * 60}ms` }} onClick={() => onPick(n)}>
              <span className="gza-avatar is-large">{initials(n)}</span>
              <span>{n}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function StaffMenu({ user, name, onPick }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div className="gza-profile" ref={ref}>
      <button type="button" className="gza-profile-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="gza-avatar">{initials(name)}</span>
        <span className="gza-profile-name">{name}</span>
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className="gza-chev"><path d="M1 3l4 4 4-4" stroke="currentColor" strokeWidth="1.6" fill="none" /></svg>
      </button>
      <div className={`gza-menu${open ? ' is-open' : ''}`} role="menu">
        <div className="gza-menu-label">Who's working?</div>
        {config.staff.map((n) => (
          <button key={n} type="button" role="menuitemradio" aria-checked={n === name} className={`gza-menu-person${n === name ? ' is-active' : ''}`} onClick={() => { onPick(n); setOpen(false); }}>
            <span className="gza-avatar">{initials(n)}</span>
            <span>{n}</span>
            {n === name && <span className="gza-menu-check">✓</span>}
          </button>
        ))}
        <div className="gza-menu-email">{user.email}</div>
        <button type="button" className="gza-menu-item" onClick={() => sb.auth.signOut()}>Sign out</button>
      </div>
    </div>
  );
}

function Dashboard({ user }) {
  const [tab, setTab] = useState('chats');
  const [unread, setUnread] = useState(0);
  const [online, setOnline] = useState(() => localStorage.getItem('gz-admin-online') !== 'off');
  const [alertsOn, setAlertsOn] = useState(alertsEnabled());
  const [name, setName] = useState(() => {
    const saved = localStorage.getItem(STAFF_KEY);
    return config.staff.includes(saved) ? saved : null;
  });
  useStaffPresence(online, user.id, name);

  const pick = (n) => { setName(n); localStorage.setItem(STAFF_KEY, n); };

  useEffect(() => { localStorage.setItem('gz-admin-online', online ? 'on' : 'off'); }, [online]);
  useEffect(() => { document.title = unread ? `(${unread}) Gaming Zone · Admin` : 'Gaming Zone · Admin'; }, [unread]);

  return (
    <div className="gza">
      {!name && <WhoIsWorking onPick={pick} />}
      <header className="gza-top">
        <div className="gza-top-brand">
          <img src="/uploads/molo.jpg" alt="" className="gza-logo is-small" />
          <div className="gza-brand">Gaming Zone <span>Admin</span></div>
        </div>
        <nav className="gza-tabs" style={{ '--tab': tab === 'chats' ? 0 : 1 }}>
          <span className="gza-tabs-ink" aria-hidden="true" />
          <button type="button" className={tab === 'chats' ? 'is-active' : ''} onClick={() => setTab('chats')}>
            Chats {unread > 0 && <span className="gza-count">{unread}</span>}
          </button>
          <button type="button" className={tab === 'news' ? 'is-active' : ''} onClick={() => setTab('news')}>News</button>
        </nav>
        <div className="gza-top-actions">
          <Switch checked={online} onChange={setOnline} label={online ? 'Online' : 'Away'} />
          {!alertsOn && (
            <button type="button" className="gza-btn gza-btn-small gza-btn-ghost" onClick={async () => { await enableAlerts(); setAlertsOn(alertsEnabled()); }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0" /></svg>
              Enable alerts
            </button>
          )}
          {name && <StaffMenu user={user} name={name} onPick={pick} />}
        </div>
      </header>
      {/* Chats stays mounted on the News tab, so new messages still alert. */}
      <div hidden={tab !== 'chats'} className="gza-pane"><ChatsTab sb={sb} staffName={name} onUnreadChange={setUnread} /></div>
      {tab === 'news' && <div className="gza-pane gza-pane-anim"><NewsTab sb={sb} /></div>}
    </div>
  );
}
