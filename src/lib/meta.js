/** Sets a <meta> tag in <head> (adding it if missing), e.g. per-page description or robots. */
export function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** Points the canonical link (and og:url) at this page, when the site URL is known. */
export function setCanonical(path) {
  const link = document.head.querySelector('link[rel="canonical"]');
  if (!link) return;
  const url = new URL(path, link.href).href;
  link.href = url;
  setMeta('property', 'og:url', url);
}
