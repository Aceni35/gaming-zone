import { useEffect } from 'react';
import { NewsGrid } from '../components/News';
import ChatWidget from '../components/ChatWidget';
import { useNews } from '../hooks/useNews';
import { useNow } from '../hooks/useNow';
import { supabaseConfigured } from '../lib/supabase';
import { isClosedHours } from '../lib/hours';
import { setMeta, setCanonical } from '../lib/meta';
import '../styles/news.css';

/** /news: every published post, 12 at a time. */
export default function NewsPage() {
  const { posts, hasMore, loaded, loadMore, loadingMore } = useNews(12);
  const night = isClosedHours(useNow(60000));

  useEffect(() => {
    document.title = 'News · Gaming Zone';
    setMeta('name', 'description', 'Tournaments, events and announcements from Gaming Zone.');
    setMeta('property', 'og:title', 'News · Gaming Zone');
    setCanonical('/news');
  }, []);

  return (
    <div className="gznews-page">
      <header className="gznews-page-bar">
        <a href="/" className="gznews-page-brand">
          <img src="/uploads/molo.jpg" alt="" />
          <span>Gaming Zone</span>
        </a>
        <a href="/" className="gznews-back"><span className="gznews-arrow is-back">←</span> Back to site</a>
      </header>

      <main className="gznews gznews-page-main">
        <div className="gznews-top">
          <div>
            <div className="gznews-kicker"><span className="gznews-kicker-dot" />All news</div>
            <h1 className="gznews-h2">News from the <span className="gznews-outline">zone</span></h1>
          </div>
        </div>

        {!loaded ? (
          <div className="gznews-grid" aria-busy="true">
            {[0, 1, 2].map((i) => <div key={i} className="gznews-skeleton" />)}
          </div>
        ) : posts.length ? (
          <NewsGrid posts={posts} />
        ) : (
          <p className="gznews-none">No news yet. Check back soon.</p>
        )}

        {hasMore && (
          <div className="gznews-bottom">
            <button type="button" className="gznews-all" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? 'Loading…' : 'Load older news'}
            </button>
          </div>
        )}
      </main>

      {supabaseConfigured && <ChatWidget night={night} />}
    </div>
  );
}
