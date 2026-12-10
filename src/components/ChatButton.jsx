import { openChat } from '../lib/chat';

/** "Chat with us" button that opens the chat panel. `variant`: 'solid' (pink) or 'dark' (for pink backgrounds). */
export default function ChatButton({ label = 'Chat with us', variant = 'solid', className = '' }) {
  return (
    <button type="button" className={`cta-chat is-${variant} ${className}`} onClick={openChat}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
        <path d="M4 5h16v11H9l-5 4z" />
      </svg>
      {label}
    </button>
  );
}
