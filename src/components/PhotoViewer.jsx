import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import '../styles/viewer.css';

const Arrow = ({ d }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d={d} /></svg>
);

/**
 * Full-screen photo viewer. `photos` is [{ src, label, color }], `start` the photo to open on.
 * Swipe or drag on touch screens; arrow keys, buttons or thumbnails on desktop; Esc closes.
 */
export default function PhotoViewer({ photos, start = 0, onClose }) {
  const count = photos.length;
  const [index, setIndex] = useState(start);
  const [drag, setDrag] = useState(0);
  const [closing, setClosing] = useState(false);
  const touch = useRef(null);
  const thumbs = useRef(null);
  const closeBtn = useRef(null);
  const go = (i) => setIndex((i + count) % count);

  const close = () => {
    setClosing(true);
    setTimeout(onClose, 200);
  };

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement;
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + count) % count);
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % count);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  useEffect(() => {
    thumbs.current?.children[index]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [index]);

  const onTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, axis: null };
  };
  const onTouchMove = (e) => {
    const t = touch.current;
    if (!t) return;
    const dx = e.touches[0].clientX - t.x;
    const dy = e.touches[0].clientY - t.y;
    if (!t.axis && Math.hypot(dx, dy) > 8) t.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (t.axis === 'x') setDrag(dx);
    if (t.axis === 'y') setDrag(0);
    t.dy = dy;
  };
  const onTouchEnd = () => {
    const t = touch.current;
    touch.current = null;
    if (!t) return;
    const width = window.innerWidth;
    if (t.axis === 'x' && Math.abs(drag) > Math.min(80, width * 0.18)) go(index + (drag < 0 ? 1 : -1));
    if (t.axis === 'y' && t.dy > 120) close(); // swipe down to close
    setDrag(0);
  };

  const photo = photos[index];
  return createPortal(
    <div className={`gzviewer${closing ? ' is-closing' : ''}`} role="dialog" aria-modal="true" aria-label="Photo gallery">
      <div className="gzviewer-bar">
        <div className="gzviewer-caption">
          <span style={{ color: photo.color }}>{String(index + 1).padStart(2, '0')}</span>
          <span>{photo.label}</span>
          <span className="gzviewer-count">{index + 1} / {count}</span>
        </div>
        <button type="button" ref={closeBtn} className="gzviewer-close" onClick={close} aria-label="Close gallery">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>

      <div className="gzviewer-stage" onClick={(e) => { if (e.target === e.currentTarget || e.target.classList.contains('gzviewer-slide')) close(); }}
        onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd}>
        <div className={`gzviewer-track${drag ? ' is-dragging' : ''}`} style={{ transform: `translateX(calc(${-index * 100}% + ${drag}px))` }}>
          {photos.map((p, i) => (
            <div key={p.src} className="gzviewer-slide" aria-hidden={i !== index}>
              {Math.abs(i - index) <= 1 || (index === 0 && i === count - 1) || (index === count - 1 && i === 0)
                ? <img src={p.src} alt={p.label} draggable={false} />
                : null}
            </div>
          ))}
        </div>
        {count > 1 && (
          <>
            <button type="button" className="gzviewer-nav is-prev" onClick={() => go(index - 1)} aria-label="Previous photo"><Arrow d="M15 5l-7 7 7 7" /></button>
            <button type="button" className="gzviewer-nav is-next" onClick={() => go(index + 1)} aria-label="Next photo"><Arrow d="M9 5l7 7-7 7" /></button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="gzviewer-thumbs" ref={thumbs}>
          {photos.map((p, i) => (
            <button key={p.src} type="button" className={`gzviewer-thumb${i === index ? ' is-active' : ''}`} style={{ '--tc': p.color }}
              onClick={() => setIndex(i)} aria-label={`Photo ${i + 1}: ${p.label}`} aria-current={i === index}>
              <img src={p.src} alt="" loading="lazy" draggable={false} />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}
