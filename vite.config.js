import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { seo } from './seo.config.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * Adds search-engine and link-preview tags to index.html and writes robots.txt + sitemap.xml.
 * Tags that need full URLs (canonical, preview image, sitemap) are added only when
 * VITE_SITE_URL is set, e.g. VITE_SITE_URL=https://gamingzone.me
 */
function seoPlugin(siteUrl) {
  const site = (siteUrl || '').replace(/\/+$/, '');
  const abs = (p) => site + p;

  return {
    name: 'gz-seo',
    transformIndexHtml() {
      const tags = [
        { tag: 'meta', attrs: { name: 'description', content: seo.description } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#0b0a0f' } },
        { tag: 'meta', attrs: { property: 'og:type', content: 'website' } },
        { tag: 'meta', attrs: { property: 'og:site_name', content: seo.name } },
        { tag: 'meta', attrs: { property: 'og:title', content: seo.title } },
        { tag: 'meta', attrs: { property: 'og:description', content: seo.description } },
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
        { tag: 'meta', attrs: { name: 'twitter:title', content: seo.title } },
        { tag: 'meta', attrs: { name: 'twitter:description', content: seo.description } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: seo.logo } },
      ];
      if (site) {
        tags.push(
          { tag: 'link', attrs: { rel: 'canonical', href: abs('/') } },
          { tag: 'meta', attrs: { property: 'og:url', content: abs('/') } },
          { tag: 'meta', attrs: { property: 'og:image', content: abs(seo.image) } },
          { tag: 'meta', attrs: { name: 'twitter:image', content: abs(seo.image) } },
          {
            tag: 'script',
            attrs: { type: 'application/ld+json' },
            children: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'InternetCafe',
              name: seo.name,
              alternateName: seo.alternateName,
              description: seo.description,
              url: abs('/'),
              image: abs(seo.image),
              logo: abs(seo.logo),
              telephone: seo.phones[0],
              contactPoint: seo.phones.map((telephone) => ({ '@type': 'ContactPoint', telephone, contactType: 'reservations' })),
              address: {
                '@type': 'PostalAddress',
                streetAddress: seo.address.street,
                addressLocality: seo.address.city,
                postalCode: seo.address.postalCode,
                addressCountry: seo.address.country,
              },
              sameAs: [seo.instagram],
              openingHoursSpecification: [{
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
                opens: seo.opens,
                closes: seo.closes,
              }],
            }).replace(/</g, '\\u003c'),
            injectTo: 'head',
          },
        );
      }
      return tags.map((t) => ({ injectTo: 'head', ...t }));
    },
    generateBundle() {
      const robots = ['User-agent: *', 'Allow: /', 'Disallow: /admin', site && `Sitemap: ${abs('/sitemap.xml')}`].filter(Boolean).join('\n');
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots + '\n' });
      if (site) {
        const today = new Date().toISOString().slice(0, 10);
        const urls = seo.pages.map((p) => `  <url><loc>${esc(abs(p))}</loc><lastmod>${today}</lastmod></url>`).join('\n');
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
        });
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const siteUrl = env.VITE_SITE_URL || process.env.VITE_SITE_URL || seo.siteUrl;
  if (mode === 'production' && !siteUrl) {
    console.warn('[seo] VITE_SITE_URL not set: canonical URL, preview image, structured data and sitemap are skipped');
  }
  return { plugins: [react(), seoPlugin(siteUrl)] };
});
