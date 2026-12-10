/** Adds messages to a list without duplicates (realtime and reloads can overlap), oldest first. */
export function mergeMessages(prev, incoming) {
  const byId = new Map(prev.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.id - b.id);
}

export function formatTime(iso) {
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return sameDay ? time : `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })} ${time}`;
}

export function isUnread(chat) {
  return chat.last_sender === 'visitor'
    && (!chat.staff_last_read_at || new Date(chat.last_message_at) > new Date(chat.staff_last_read_at));
}

const OPEN_EVENT = 'gz:open-chat';
/** Opens the chat panel from anywhere on the page (e.g. a "Chat with us" button). */
export function openChat() { window.dispatchEvent(new Event(OPEN_EVENT)); }
export function onOpenChat(handler) {
  window.addEventListener(OPEN_EVENT, handler);
  return () => window.removeEventListener(OPEN_EVENT, handler);
}
