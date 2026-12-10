import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mergeMessages, formatTime, isUnread } from '../lib/chat';
import { formatPhone } from '../components/Sidebar';
import { beep, notify } from './alerts';
import { initials } from '../lib/motion';

const FILTERS = [['open', 'Open'], ['closed', 'Closed'], ['all', 'All']];

function upsertChat(list, row) {
  const next = list.some((c) => c.id === row.id) ? list.map((c) => (c.id === row.id ? row : c)) : [row, ...list];
  return next.sort((a, b) => new Date(b.last_message_at) - new Date(a.last_message_at));
}

export default function ChatsTab({ sb, staffName, onUnreadChange }) {
  const [chats, setChats] = useState([]);
  const [filter, setFilter] = useState('open');
  const [selectedId, setSelectedId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [connected, setConnected] = useState(false);
  const selectedRef = useRef(null);
  const chatsRef = useRef(chats);
  selectedRef.current = selectedId;
  chatsRef.current = chats;

  const markRead = useCallback((chatId) => { sb.rpc('mark_chat_read', { p_chat: chatId }); }, [sb]);

  const loadChats = useCallback(async () => {
    const { data, error } = await sb.from('chats').select('*').order('last_message_at', { ascending: false }).limit(300);
    if (error) console.error('[admin] chats load failed', error);
    if (data) setChats(data);
  }, [sb]);

  // One realtime connection for the whole inbox.
  useEffect(() => {
    const channel = sb.channel('admin-inbox')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chats' }, ({ eventType, new: row, old }) => {
        setChats((prev) => (eventType === 'DELETE' ? prev.filter((c) => c.id !== old.id) : upsertChat(prev, row)));
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, ({ new: m }) => {
        const viewing = m.chat_id === selectedRef.current && !document.hidden;
        if (m.chat_id === selectedRef.current) setMessages((prev) => mergeMessages(prev, [m]));
        if (m.sender !== 'visitor') return;
        beep();
        if (viewing) markRead(m.chat_id);
        else {
          const who = chatsRef.current.find((c) => c.id === m.chat_id)?.name || 'a visitor';
          notify(`New message from ${who}`, m.body, m.chat_id);
        }
      })
      // The database feed starts a few seconds after the socket connects: catch up once it's ready.
      .on('system', {}, (p) => { if (p?.extension === 'postgres_changes' && p?.status === 'ok') loadChats(); })
      .subscribe((status) => {
        setConnected(status === 'SUBSCRIBED');
        if (status === 'SUBSCRIBED') loadChats(); // also catches up after a reconnect
      });
    return () => { sb.removeChannel(channel); };
  }, [sb, loadChats, markRead]);

  // Messages of the open chat.
  useEffect(() => {
    setMessages([]);
    if (!selectedId) return undefined;
    let cancelled = false;
    sb.from('messages').select('id,sender,body,author_name,created_at').eq('chat_id', selectedId).order('id', { ascending: true }).limit(500)
      .then(({ data }) => { if (!cancelled && data) setMessages((prev) => mergeMessages(prev, data)); });
    markRead(selectedId);
    return () => { cancelled = true; };
  }, [sb, selectedId, markRead]);

  // Coming back to the tab marks the open chat as read.
  useEffect(() => {
    const onVisible = () => {
      const c = chatsRef.current.find((x) => x.id === selectedRef.current);
      if (!document.hidden && c && isUnread(c)) markRead(c.id);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [markRead]);

  const unreadCount = useMemo(() => chats.filter(isUnread).length, [chats]);
  useEffect(() => { onUnreadChange(unreadCount); }, [unreadCount, onUnreadChange]);

  const shown = chats.filter((c) => filter === 'all' || c.status === filter);
  const selected = chats.find((c) => c.id === selectedId);

  return (
    <div className={`gza-chats${selected ? ' has-selection' : ''}`}>
      <aside className="gza-inbox">
        <div className="gza-filters">
          {FILTERS.map(([key, label]) => (
            <button key={key} type="button" className={filter === key ? 'is-active' : ''} onClick={() => setFilter(key)}>{label}</button>
          ))}
        </div>
        {!connected && <div className="gza-warn">Reconnecting…</div>}
        <ul className="gza-inbox-list">
          {shown.length === 0 && <li className="gza-note">No {filter === 'all' ? '' : filter} chats.</li>}
          {shown.map((c) => (
            <li key={c.id}>
              <button type="button" className={`gza-inbox-item${c.id === selectedId ? ' is-active' : ''}${isUnread(c) ? ' is-unread' : ''}`} onClick={() => setSelectedId(c.id)}>
                <span className="gza-avatar is-visitor">{initials(c.name)}</span>
                <span className="gza-inbox-main">
                  <span className="gza-inbox-row">
                    <span className="gza-inbox-name">{c.name}</span>
                    <time>{formatTime(c.last_message_at)}</time>
                  </span>
                  <span className="gza-inbox-preview">
                    {c.last_sender === 'staff' && 'Staff: '}{c.last_message || 'No messages yet'}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
      {selected ? (
        <Conversation key={selected.id} sb={sb} staffName={staffName} chat={selected} messages={messages} setMessages={setMessages} onBack={() => setSelectedId(null)} />
      ) : (
        <div className="gza-empty">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9.5h8M8 12.5h5" /></svg>
          <div>Pick a chat to start replying</div>
        </div>
      )}
    </div>
  );
}

function Conversation({ sb, staffName, chat, messages, setMessages, onBack }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const send = async (e) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setError('');
    const { data, error: sendError } = await sb.from('messages')
      .insert({ chat_id: chat.id, sender: 'staff', body: body.slice(0, 1000), author_name: staffName })
      .select('id,sender,body,author_name,created_at').single();
    setBusy(false);
    if (sendError) {
      console.error('[admin] send failed', sendError);
      return setError('Message not sent. Please try again.');
    }
    setMessages((prev) => mergeMessages(prev, [data]));
    setText('');
    inputRef.current?.focus();
  };

  const setStatus = (status) => sb.from('chats').update({ status }).eq('id', chat.id)
    .then(({ error: err }) => err && setError('Could not update the chat.'));

  const remove = async () => {
    const { error: err } = await sb.from('chats').delete().eq('id', chat.id);
    if (err) setError('Could not delete the chat.');
    else onBack();
  };

  return (
    <section className="gza-convo">
      <header className="gza-convo-head">
        <button type="button" className="gza-back" onClick={onBack} aria-label="Back to inbox">←</button>
        <span className="gza-avatar is-visitor is-large">{initials(chat.name)}</span>
        <div className="gza-convo-who">
          <div className="gza-convo-name">{chat.name}</div>
          <a href={`tel:${chat.phone}`} className="gza-convo-phone">{formatPhone(chat.phone)}</a>
          <span className="gza-convo-meta">Started {formatTime(chat.created_at)} · {chat.status}</span>
        </div>
        <div className="gza-convo-actions">
          {chat.status === 'open'
            ? <button type="button" className="gza-btn gza-btn-small" onClick={() => setStatus('closed')}>Close chat</button>
            : <button type="button" className="gza-btn gza-btn-small" onClick={() => setStatus('open')}>Reopen</button>}
          <button type="button" className="gza-btn gza-btn-small gza-btn-danger" onClick={remove}>Delete</button>
        </div>
      </header>
      <div className="gza-msgs" ref={listRef}>
        {messages.length === 0 && <div className="gza-note">No messages yet. The visitor left their number but hasn't written.</div>}
        {messages.map((m, i) => (
          <div key={m.id} className={`gza-msg is-${m.sender}`}>
            {m.sender === 'staff' && m.author_name && messages[i - 1]?.author_name !== m.author_name && <div className="gza-msg-author">{m.author_name}</div>}
            <div>{m.body}</div>
            <time dateTime={m.created_at}>{formatTime(m.created_at)}</time>
          </div>
        ))}
      </div>
      {error && <div className="gza-error" role="alert">{error}</div>}
      <form className="gza-compose" onSubmit={send}>
        <textarea
          ref={inputRef}
          rows={2}
          value={text}
          maxLength={1000}
          placeholder={`Reply to ${chat.name}…`}
          aria-label="Reply"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e); }}
        />
        <button type="submit" className="gza-btn gza-btn-primary gza-send" disabled={busy || !text.trim()}>Send <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg></button>
      </form>
    </section>
  );
}
