import { useCallback, useEffect, useState } from 'react';
import { getSupabase, supabaseConfigured } from '../lib/supabase';

const FIELDS = 'id,title,body,image_path,images,link_url,link_label,published_at';

async function fetchPage(from, size) {
  // Ask for one extra row to know whether there are more.
  const { data, error } = await getSupabase().from('news')
    .select(FIELDS)
    .eq('published', true)
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false })
    .range(from, from + size);
  if (error) throw error;
  return { rows: data.slice(0, size), more: data.length > size };
}

/**
 * Published news, newest first, `pageSize` at a time.
 * `posts` is [] when there are none or Supabase isn't set up; `loadMore()` fetches the next page.
 */
export function useNews(pageSize = 3) {
  const [posts, setPosts] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loaded, setLoaded] = useState(!supabaseConfigured);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (!supabaseConfigured) return undefined;
    let cancelled = false;
    fetchPage(0, pageSize)
      .then(({ rows, more }) => { if (!cancelled) { setPosts(rows); setHasMore(more); } })
      .catch((e) => console.error('[news] load failed', e))
      .finally(() => { if (!cancelled) setLoaded(true); });
    return () => { cancelled = true; };
  }, [pageSize]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const { rows, more } = await fetchPage(posts.length, pageSize);
      setPosts((prev) => [...prev, ...rows.filter((r) => !prev.some((p) => p.id === r.id))]);
      setHasMore(more);
    } catch (e) {
      console.error('[news] load more failed', e);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, posts.length, pageSize]);

  return { posts, hasMore, loaded, loadMore, loadingMore };
}
