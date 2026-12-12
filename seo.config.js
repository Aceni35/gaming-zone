// SEO details used at build time (vite.config.js): page metadata, link previews,
// Google structured data, robots.txt and sitemap.xml. Nothing here changes what visitors see.
export const seo = {
  // The live site. VITE_SITE_URL (Vercel / .env) overrides it, e.g. for a preview domain.
  siteUrl: 'https://www.molotovgaming.com',
  name: 'Gaming Zone',
  // Other names people search for (domain and Instagram say Molotov).
  alternateName: ['Molotov Gaming', 'Molotov Gaming Zone'],
  title: 'Gaming Zone · Live floor map, PCs, VIP & PS5',
  description:
    'See which PCs, VIP rigs and PS5 stations are free right now at Gaming Zone in Ulcinj. Check the live floor before you walk in, see prices and chat or call to reserve.',
  // Shown when a link to the site is shared (WhatsApp, Instagram, Facebook…). Path under public/.
  image: '/uploads/gallery-01.jpg',
  logo: '/uploads/molo.jpg',
  instagram: 'https://instagram.com/molotov.gamingzone',
  phones: ['+38269454055', '+38269633263'],
  address: { street: 'Vllezerit Frasheri', city: 'Ulcinj', postalCode: '85360', country: 'ME' },
  // Open 10:00–01:00 every day (matches closedFromHour / openAtHour in src/config.js).
  opens: '10:00',
  closes: '01:00',
  // Public pages for the sitemap. /admin is kept out of search engines.
  pages: ['/', '/news'],
};
