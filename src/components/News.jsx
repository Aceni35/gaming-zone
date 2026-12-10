import { useEffect, useRef, useState } from 'react';
import { COLORS } from '../lib/stations';
import { newsImageUrl, newsImages } from '../lib/supabase';
import { useAnimatedPresence } from '../lib/motion';
import '../styles/news.css';

const ACCENTS = [COLORS.pink, COLORS.cyan, COLORS.amber];

export function formatNewsDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * A photo in a fixed frame: the whole photo is shown (never cropped), and any space
 * around it is filled with a blurred copy of the same photo, whatever its size or shape.
 */
export function Photo({ src, alt = '', className = '', eager = false }) {
  return (
    <span className={`gzphoto ${className}`}>
      <img className="gzphoto-bg" src={src} alt="" aria-hidden="true" loading={eager ? 'eager' : 'lazy'} decoding="async" />
      <img className="gzphoto-fg" src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
    </span>
  );
}

/** Home page: the 3 latest posts and a link to /news for the rest. */
export default function News({ posts, hasMore }) {
  if (!posts.length) return null;
  return (
    <section id="news" className="gznews">
      <div className="gznews-top">
        <div>
          <div className="gznews-kicker"><span className="gznews-kicker-dot" />Latest news</div>
          <h2 className="gznews-h2">News from the <span className="gznews-outline">zone</span></h2>
        </div>
        {hasMore && <SeeAll className="is-top" />}
      </div>
      <NewsGrid posts={posts} />
      {hasMore && <div className="gznews-bottom"><SeeAll /></div>}
    </section>
  );
}

function SeeAll({ className = '' }) {
  return (
    <a href="/news" className={`gznews-all ${className}`}>
      See all news <span className="gznews-arrow">→</span>
    </a>
  );
}

/** Cards in a grid; clicking one opens the full post. */
export function NewsGrid({ posts }) {
  const [openId, setOpenId] = useState(null);
  const [lastOpen, setLastOpen] = useState(null);
  const modal = useAnimatedPresence(openId != null, 260);
  const shownPost = posts.find((p) => p.id === (openId ?? lastOpen));
  const open = (id) => { setOpenId(id); setLastOpen(id); };

  return (
    <>
      <div className="gznews-grid">
        {posts.map((p, i) => (
          <NewsCard key={p.id} post={p} accent={ACCENTS[i % ACCENTS.length]} index={i % 6} onOpen={open} />
        ))}
      </div>
      {modal.mounted && shownPost && <NewsModal key={shownPost.id} post={shownPost} shown={modal.shown} onClose={() => setOpenId(null)} />}
    </>
  );
}

function NewsCard({ post, accent, index, onOpen }) {
  const images = newsImages(post);
  return (
    <button type="button" className="gznews-card" style={{ '--accent': accent, animationDelay: `${index * 70}ms` }} onClick={() => onOpen(post.id)}>
      <span className="gznews-img">
        {images.length
          ? <Photo src={newsImageUrl(images[0])} alt={post.title} />
          : <span className="gznews-img-blank" aria-hidden="true">GZ</span>}
        {images.length > 1 && (
          <span className="gznews-count-badge" aria-label={`${images.length} photos`}>
            <CameraIcon /> {images.length}
          </span>
        )}
      </span>
      <span className="gznews-body">
        <time className="gznews-meta" dateTime={post.published_at}>{formatNewsDate(post.published_at)}</time>
        <span className="gznews-title">{post.title}</span>
        <span className="gznews-preview">{post.body}</span>
        <span className="gznews-more">Read more <span className="gznews-arrow">→</span></span>
      </span>
    </button>
  );
}

function Gallery({ images, title = '' }) {
  const [index, setIndex] = useState(0);
  const touch = useRef(null);
  const thumbs = useRef(null);
  const count = images.length;
  const go = (i) => setIndex((i + count) % count);

  useEffect(() => {
    if (count < 2) return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + count) % count);
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % count);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [count]);

  useEffect(() => {
    thumbs.current?.children[index]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [index]);

  if (!count) return null;
  return (
    <div className="gzgallery">
      <div
        className="gzgallery-stage"
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touch.current == null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        }}
      >
        <div className="gzgallery-track" style={{ transform: `translateX(${-index * 100}%)` }}>
          {images.map((path, i) => (
            <div key={path} className="gzgallery-slide" aria-hidden={i !== index}>
              <Photo src={newsImageUrl(path)} alt={count > 1 ? `${title}, photo ${i + 1}` : title} eager={Math.abs(i - index) <= 1} />
            </div>
          ))}
        </div>
        {count > 1 && (
          <>
            <button type="button" className="gzgallery-nav is-prev" onClick={() => go(index - 1)} aria-label="Previous photo">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
            </button>
            <button type="button" className="gzgallery-nav is-next" onClick={() => go(index + 1)} aria-label="Next photo">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
            </button>
            <div className="gzgallery-counter">{index + 1} / {count}</div>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="gzgallery-thumbs" ref={thumbs}>
          {images.map((path, i) => (
            <button key={path} type="button" className={`gzgallery-thumb${i === index ? ' is-active' : ''}`} onClick={() => setIndex(i)} aria-label={`Photo ${i + 1}`}>
              <img src={newsImageUrl(path)} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function NewsModal({ post, shown, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    const prevFocus = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  const images = newsImages(post);
  return (
    <div className={`gznews-overlay${shown ? ' is-open' : ''}`} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <article className={`gznews-modal${images.length ? '' : ' no-photos'}`} role="dialog" aria-modal="true" aria-labelledby="gznews-modal-title">
        {images.length > 0 && <Gallery images={images} title={post.title} />}
        <div className="gznews-modal-side">
          <div className="gznews-modal-head">
            <time className="gznews-date" dateTime={post.published_at}>{formatNewsDate(post.published_at)}</time>
            <button ref={closeRef} type="button" className="gznews-close" onClick={onClose} aria-label="Close">
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" /></svg>
            </button>
          </div>
          {/* Only this part scrolls, so long posts never make the modal taller. */}
          <div className="gznews-modal-scroll" tabIndex={0}>
            <h3 id="gznews-modal-title" className="gznews-modal-title">{post.title}</h3>
            <div className="gznews-text">{post.body}</div>
          </div>
        </div>
      </article>
    </div>
  );
}
function CameraIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M4 7h3l2-3h6l2 3h3v13H4z" /><circle cx="12" cy="13" r="4" />
    </svg>
  );
}
