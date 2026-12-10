import { createClient } from '@supabase/supabase-js';

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(URL && KEY);
if (!supabaseConfigured) console.warn('[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set: chat and news are hidden');

// Visitors and the employee keep their sessions under different keys, so opening the
// public site in the same browser as /admin doesn't turn the employee into a chat visitor.
let client = null;
export function getSupabase(role = 'visitor') {
  if (!supabaseConfigured) return null;
  if (!client) {
    client = createClient(URL, KEY, {
      auth: { storageKey: role === 'admin' ? 'gz-admin-auth' : 'gz-visitor-auth', persistSession: true, autoRefreshToken: true },
    });
  }
  return client;
}

export const NEWS_BUCKET = 'news-images';
export const STAFF_PRESENCE_CHANNEL = 'gz-staff-presence';

export function newsImageUrl(path) {
  if (!path) return null;
  return getSupabase().storage.from(NEWS_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** All photo paths of a news post, cover first (older posts only have image_path). */
export function newsImages(post) {
  if (post?.images?.length) return post.images;
  return post?.image_path ? [post.image_path] : [];
}

export const MAX_NEWS_IMAGES = 10;

export function isRateLimit(error) {
  return /rate_limit|rate limit|too many/i.test(error?.message || '');
}
