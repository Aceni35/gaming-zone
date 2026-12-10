import { useEffect, useRef } from 'react';
import { useAnimatedPresence } from '../lib/motion';

/** On/off switch used across the admin page. */
export function Switch({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={`gza-switch${checked ? ' is-on' : ''}`} onClick={() => onChange(!checked)}>
      <span className="gza-switch-track"><span className="gza-switch-thumb" /></span>
      <span className="gza-switch-label">{label}</span>
    </button>
  );
}

/**
 * Small confirmation dialog. `open` shows it; Esc, the backdrop or Cancel call onCancel.
 * Focus starts on Cancel so Enter never deletes by accident.
 */
export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', busy = false, onConfirm, onCancel }) {
  const { mounted, shown } = useAnimatedPresence(open, 200);
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    cancelRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); prev?.focus?.({ preventScroll: true }); };
  }, [open, busy, onCancel]);

  if (!mounted) return null;
  return (
    <div className={`gza-confirm${shown ? ' is-open' : ''}`} onClick={(e) => { if (e.target === e.currentTarget && !busy) onCancel(); }}>
      <div className="gza-confirm-box" role="alertdialog" aria-modal="true" aria-labelledby="gza-confirm-title" aria-describedby="gza-confirm-msg">
        <div className="gza-confirm-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
        </div>
        <h3 id="gza-confirm-title" className="gza-confirm-title">{title}</h3>
        <p id="gza-confirm-msg" className="gza-confirm-msg">{message}</p>
        <div className="gza-confirm-actions">
          <button ref={cancelRef} type="button" className="gza-btn" onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className="gza-btn gza-btn-danger-solid" onClick={onConfirm} disabled={busy}>
            {busy ? <span className="gza-spinner is-small" /> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
