import { useCallback, useEffect, useRef, useState } from 'react';
import { getSupabase, isRateLimit, STAFF_PRESENCE_CHANNEL } from '../lib/supabase';
import { mergeMessages, formatTime, onOpenChat } from '../lib/chat';
import { useAnimatedPresence, initials } from '../lib/motion';
import { openAtLabel } from '../lib/hours';
import '../styles/chat.css';

const DEFAULT_COUNTRY = '+382';
const TEASER_KEY = 'gz-chat-teaser-dismissed';

/** "069 454 055" → "+38269454055"; returns null when it can't be a phone number. */
export function normalizePhone(raw) {
  let p = String(raw || '').replace(/[\s().\-/]/g, '');
  if (p.startsWith('00')) p = '+' + p.slice(2);
  else if (p.startsWith('0')) p = DEFAULT_COUNTRY + p.slice(1);
  else if (!p.startsWith('+')) p = DEFAULT_COUNTRY + p;
  return /^\+[0-9]{7,15}$/.test(p) ? p : null;
}

/** Names of the staff who have /admin open and are set to Online. null while connecting. */
function useOnlineStaff() {
  const [staff, setStaff] = useState(null);
  useEffect(() => {
    const sb = getSupabase();
    const channel = sb.channel(STAFF_PRESENCE_CHANNEL);
    channel
      .on('presence', { event: 'sync' }, () => {
        const names = Object.values(channel.presenceState())
          .map((metas) => metas[0]?.name).filter(Boolean);
        setStaff([...new Set(names)]);
      })
      .subscribe((status) => { if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setStaff([]); });
    return () => { sb.removeChannel(channel); };
  }, []);
  return staff;
}

function staffLabel(staff, night) {
  if (staff == null) return 'Connecting…';
  if (!staff.length) return 'Offline';
  const names = staff.length > 2 ? `${staff.slice(0, 2).join(', ')} +${staff.length - 2}` : staff.join(' & ');
  return `${names} ${staff.length > 1 ? 'are' : 'is'} online`;
}

export default function ChatWidget({ night = false }) {
  const sb = getSupabase();
  const [open, setOpen] = useState(false);
  const [chat, setChat] = useState(null); // { id, name }
  const [checked, setChecked] = useState(false);
  const [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState(0);
  const [teaser, setTeaser] = useState(false);
  const openRef = useRef(open);
  openRef.current = open;
  const staff = useOnlineStaff();
  const online = staff ? staff.length > 0 : null;
  const panel = useAnimatedPresence(open, 260);
  const panelRef = useRef(null);

  // iPhone keyboard: Safari slides the page up instead of shrinking it, which pushed the
  // chat header and messages off screen. Pin the full-screen chat to the part of the
  // screen that is actually visible above the keyboard.
  useEffect(() => {
    const vv = window.visualViewport;
    const el = panelRef.current;
    if (!panel.mounted || !vv || !el) return undefined;
    const phone = window.matchMedia('(max-width: 560px)');
    // Applied immediately (not on the next frame) so the panel moves together with Safari.
    const update = () => {
      if (!phone.matches) { el.style.removeProperty('--vvh'); el.style.removeProperty('--vvtop'); return; }
      el.style.setProperty('--vvh', `${Math.round(vv.height)}px`);
      el.style.setProperty('--vvtop', `${Math.round(vv.offsetTop)}px`);
    };
    // While a field is focused Safari animates the keyboard; follow it frame by frame.
    let frame = 0;
    const follow = (until) => {
      cancelAnimationFrame(frame);
      const tick = () => { update(); if (performance.now() < until) frame = requestAnimationFrame(tick); };
      tick();
    };
    const onFocus = () => follow(performance.now() + 700);
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    el.addEventListener('focusin', onFocus);
    el.addEventListener('focusout', onFocus);
    return () => {
      cancelAnimationFrame(frame);
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
      el.removeEventListener('focusin', onFocus);
      el.removeEventListener('focusout', onFocus);
    };
  }, [panel.mounted]);

  // A returning visitor keeps their anonymous session, so pick up their latest chat.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: { session } } = await sb.auth.getSession();
      if (session) {
        const { data } = await sb.from('chats').select('id,name').order('created_at', { ascending: false }).limit(1).maybeSingle();
        if (!cancelled && data) setChat(data);
      }
      if (!cancelled) setChecked(true);
    })();
    return () => { cancelled = true; };
  }, [sb]);

  // A small "ask us" bubble a few seconds after arriving, once per visit.
  useEffect(() => {
    if (sessionStorage.getItem(TEASER_KEY)) return undefined;
    const t = setTimeout(() => setTeaser(true), 5000);
    return () => clearTimeout(t);
  }, []);
  const dismissTeaser = () => { setTeaser(false); sessionStorage.setItem(TEASER_KEY, '1'); };

  // Load the history, then receive new messages as they are written (no polling).
  useEffect(() => {
    if (!chat) return undefined;
    let cancelled = false;
    const load = async () => {
      const { data } = await sb.from('messages').select('id,sender,body,author_name,created_at')
        .eq('chat_id', chat.id).order('id', { ascending: false }).limit(200);
      if (!cancelled && data) setMessages((prev) => mergeMessages(prev, data));
    };
    const channel = sb.channel(`chat-${chat.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${chat.id}` }, ({ new: m }) => {
        setMessages((prev) => mergeMessages(prev, [m]));
        if (m.sender === 'staff' && !openRef.current) setUnread((n) => n + 1);
      })
      // The database feed starts a few seconds after the socket connects: reload once it's
      // ready (and after every reconnect), so nothing sent in between is missed.
      .on('system', {}, (p) => { if (p?.extension === 'postgres_changes' && p?.status === 'ok') load(); })
      .subscribe((status) => { if (status === 'SUBSCRIBED') load(); });
    return () => { cancelled = true; sb.removeChannel(channel); };
  }, [sb, chat]);

  useEffect(() => { if (open) { setUnread(0); dismissTeaser(); } }, [open]);
  // "Chat with us" buttons elsewhere on the page open this panel.
  useEffect(() => onOpenChat(() => setOpen(true)), []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    // On phones the chat fills the screen: stop the page behind it from scrolling.
    const phone = window.matchMedia('(max-width: 560px)').matches;
    const overflow = document.body.style.overflow;
    if (phone) document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      if (phone) document.body.style.overflow = overflow;
    };
  }, [open]);

  const resetChat = useCallback(() => { setChat(null); setMessages([]); }, []);

  return (
    <div className={`gzchat${online ? ' is-online' : ''}`}>
      {/* Phones: solid backdrop behind the full-screen chat, so the page never shows
          through Safari's see-through keyboard bars */}
      {panel.mounted && <div className={`gzchat-backdrop${panel.shown ? ' is-open' : ''}`} aria-hidden="true" />}
      {panel.mounted && (
        <div ref={panelRef} className={`gzchat-panel${panel.shown ? ' is-open' : ''}${chat ? '' : ' is-compact'}`} role="dialog" aria-label="Chat with Gaming Zone">
          <div className="gzchat-head">
            <div className="gzchat-avatars" aria-hidden="true">
              {(staff?.length ? staff.slice(0, 2) : ['GZ']).map((n) => <span key={n} className="gzchat-avatar">{n === 'GZ' ? n : initials(n)}</span>)}
              <span className={`gzchat-dot${online ? ' is-on' : ''}`} />
            </div>
            <div className="gzchat-head-text">
              <div className="gzchat-title">Gaming Zone</div>
              <div className="gzchat-status">{staffLabel(staff, night)}</div>
            </div>
            <button type="button" className="gzchat-x" onClick={() => setOpen(false)} aria-label="Close chat">
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" /></svg>
            </button>
          </div>
          {!checked ? (
            <div className="gzchat-empty"><span className="gzchat-spinner" /></div>
          ) : chat ? (
            <Conversation chat={chat} messages={messages} setMessages={setMessages} online={online} onGone={resetChat} />
          ) : (
            <IntroForm onStarted={setChat} staff={staff} night={night} />
          )}
        </div>
      )}

      {teaser && !open && (
        <div className="gzchat-teaser" role="status">
          <button type="button" className="gzchat-teaser-body" onClick={() => setOpen(true)}>
            <strong>Got a question?</strong>
            <span>{online ? `${staff[0]} is online. Ask us anything.` : night ? `We're closed until ${openAtLabel}. Leave a message for the morning.` : 'Booking, prices, tournaments. Ask us here.'}</span>
          </button>
          <button type="button" className="gzchat-teaser-x" onClick={dismissTeaser} aria-label="Dismiss">×</button>
        </div>
      )}

      {/* Hidden while the chat is open: the panel has its own close button. */}
      <button
        type="button"
        className={`gzchat-launch${open ? ' is-hidden' : ''}`}
        onClick={() => setOpen(true)}
        aria-label="Chat with us"
        aria-hidden={open}
        tabIndex={open ? -1 : 0}
      >
        <span className="gzchat-launch-icon">
          <ChatIcon />
          {online && <span className="gzchat-launch-dot" />}
        </span>
        <span className="gzchat-launch-text">
          <span className="gzchat-launch-title">Chat with us</span>
          <span className="gzchat-launch-sub">{staffLabel(staff)}</span>
        </span>
        {unread > 0 && <span className="gzchat-badge" aria-label={`${unread} new`}>{unread}</span>}
      </button>
    </div>
  );
}

function IntroForm({ onStarted, staff, night }) {
  const sb = getSupabase();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState(''); // honeypot: hidden from people, bots fill it in
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (website) return;
    const cleanName = name.trim();
    const cleanPhone = normalizePhone(phone);
    if (!cleanName) return setError('Please enter your name.');
    if (!cleanPhone) return setError('Please enter a valid phone number.');
    setBusy(true);
    setError('');
    try {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) {
        const { error: authError } = await sb.auth.signInAnonymously();
        if (authError) throw authError;
      }
      const { data, error: insertError } = await sb.from('chats')
        .insert({ name: cleanName.slice(0, 60), phone: cleanPhone }).select('id,name').single();
      if (insertError) throw insertError;
      onStarted(data);
    } catch (err) {
      console.error('[chat] start failed', err);
      setError(isRateLimit(err) ? "You've started a few chats already today. Please call us instead." : 'Could not start the chat. Please try again.');
      setBusy(false);
    }
  };

  return (
    <form className="gzchat-form" onSubmit={submit} noValidate>
      <div className="gzchat-hello">
        <div className="gzchat-hello-title">Hey there 👋</div>
        <p>{staff?.length ? `${staff[0]} is at the desk.` : night ? `We're closed until ${openAtLabel}, but leave a message and we'll get back to you in the morning.` : 'Leave a message and we\'ll get back to you.'} Tell us who you are and we'll pick it up from there.</p>
      </div>
      <label className="gzchat-field">
        <span>Your name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" required placeholder="Marko" />
      </label>
      <label className="gzchat-field">
        <span>Phone</span>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" maxLength={20} autoComplete="tel" placeholder="069 123 456" required />
      </label>
      <label className="gzchat-hp" aria-hidden="true">
        Website <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </label>
      {error && <div className="gzchat-error" role="alert">{error}</div>}
      <button type="submit" className="gzchat-primary" disabled={busy}>
        {busy ? <span className="gzchat-spinner is-small" /> : 'Start chat'}
      </button>
    </form>
  );
}

function Conversation({ chat, messages, setMessages, online, onGone }) {
  const sb = getSupabase();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  // Focus the message box on computers only: on phones it would pop the keyboard straight away.
  useEffect(() => { if (window.matchMedia('(hover: hover)').matches) inputRef.current?.focus(); }, []);
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);
  // When the keyboard opens or closes, keep the newest messages in view.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const keepBottom = () => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; };
    vv.addEventListener('resize', keepBottom);
    return () => vv.removeEventListener('resize', keepBottom);
  }, []);

  const send = async (e) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setError('');
    const { data, error: sendError } = await sb.from('messages')
      .insert({ chat_id: chat.id, sender: 'visitor', body: body.slice(0, 1000) })
      .select('id,sender,body,author_name,created_at').single();
    setBusy(false);
    if (sendError) {
      console.error('[chat] send failed', sendError);
      // The chat was deleted (30-day cleanup or by staff): start again.
      if (sendError.code === '23503' || sendError.code === '42501') return onGone();
      return setError(isRateLimit(sendError) ? "You're sending messages very fast. Please wait a moment and try again." : 'Message not sent. Please try again.');
    }
    setMessages((prev) => mergeMessages(prev, [data]));
    setText('');
    inputRef.current?.focus();
  };

  return (
    <>
      <div className="gzchat-list" ref={listRef} aria-live="polite">
        <div className="gzchat-msg is-staff is-note">
          Hi {chat.name}! What can we help you with?
          {online === false && ' Nobody is at the desk right now. Leave a message and we\'ll get back to you.'}
        </div>
        {messages.map((m, i) => {
          const showName = m.sender === 'staff' && m.author_name && messages[i - 1]?.author_name !== m.author_name;
          return (
            <div key={m.id} className={`gzchat-msg is-${m.sender}`}>
              {showName && <div className="gzchat-author">{m.author_name}</div>}
              <div>{m.body}</div>
              <time dateTime={m.created_at}>{formatTime(m.created_at)}</time>
            </div>
          );
        })}
      </div>
      {error && <div className="gzchat-error gzchat-error-inline" role="alert">{error}</div>}
      <form className="gzchat-compose" onSubmit={send}>
        <textarea
          ref={inputRef}
          rows={1}
          value={text}
          maxLength={1000}
          placeholder="Hello, is it possible to…"
          aria-label="Message"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e); }}
        />
        <button type="submit" className="gzchat-send" disabled={busy || !text.trim()} aria-label="Send">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
        </button>
      </form>
    </>
  );
}

function ChatIcon() {
  return (
    <svg className="gzchat-icon-chat" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M4 5h16v11H9l-5 4z" />
      <path d="M8 9.5h8M8 12.5h5" />
    </svg>
  );
}
