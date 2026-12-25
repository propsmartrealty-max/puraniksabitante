import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ARTICLES_DATA } from '../src/data/articlesData.js';
import { CANONICAL_HUBS } from '../src/data/siloResolver.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, '../public');

console.log('⚡ [Feeds & Sitemaps Generator] Synchronizing Google 10,000 Impressions/Day Engine...');

// --------------------------------------------------------------------------
// 1. GENERATE public/rss.xml (Google News, Discover & RSS Readers)
// --------------------------------------------------------------------------
const rssItems = ARTICLES_DATA.map((art) => {
  const pubDate = new Date(art.isoDate).toUTCString();
  const heroImage = art.heroImage || 'https://puraniksabitante.in/images/slider/pweb.webp';
  return `    <item>
      <title>${art.title.replace(/&/g, '&amp;')}</title>
      <link>https://puraniksabitante.in/articles/${art.slug}</link>
      <guid isPermaLink="true">https://puraniksabitante.in/articles/${art.slug}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${art.category}</category>
      <description>${art.metaDescription.replace(/&/g, '&amp;')}</description>
      <media:content url="${heroImage}" medium="image" type="image/webp" />
      <enclosure url="${heroImage}" length="150000" type="image/webp" />
    </item>`;
}).join('\n\n');

const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Puraniks Abitante Fiore Bavdhan Pune | Official Research &amp; Market Intelligence Hub</title>
    <link>https://puraniksabitante.in/articles</link>
    <description>Authoritative Pune real estate market intelligence, MahaRERA legal audits, Bavdhan vs Hinjewadi vs Baner comparisons, and NRI property guides.</description>
    <language>en-in</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="https://puraniksabitante.in/rss.xml" rel="self" type="application/rss+xml" />

    <item>
      <title>Puraniks Abitante Phase 2A Receives Occupancy Certificate (OC)</title>
      <link>https://puraniksabitante.in/puraniks-abitante-rera-phase-2a</link>
      <guid isPermaLink="true">https://puraniksabitante.in/puraniks-abitante-rera-phase-2a</guid>
      <pubDate>Mon, 12 Oct 2026 12:00:00 GMT</pubDate>
      <category>Legal &amp; RERA</category>
      <description>Phase 2A (MahaRERA: P52100020202) achieves ready possession milestone with completed OC, vitrified flooring, and functional Club Azzurro amenities in Bavdhan Budruk, Pune.</description>
      <media:content url="https://puraniksabitante.in/images/slider/pweb.webp" medium="image" type="image/webp" />
      <enclosure url="https://puraniksabitante.in/images/slider/pweb.webp" length="124500" type="image/webp" />
    </item>

    <item>
      <title>Official 2026 Cost Sheet &amp; Price List Released for Abitante Fiore</title>
      <link>https://puraniksabitante.in/puraniks-abitante-fiore-price</link>
      <guid isPermaLink="true">https://puraniksabitante.in/puraniks-abitante-fiore-price</guid>
      <pubDate>Thu, 15 Oct 2026 00:00:00 GMT</pubDate>
      <category>Market Intelligence</category>
      <description>Transparent all-inclusive pricing schedule released: 1 BHK from ₹59 Lakhs*, 2 BHK from ₹72.99 Lakhs*, and 3 BHK from ₹1.10 Crore* with Zero Stamp Duty limited festival privilege.</description>
      <media:content url="https://puraniksabitante.in/images/gallery/floor/2.webp" medium="image" type="image/webp" />
      <enclosure url="https://puraniksabitante.in/images/gallery/floor/2.webp" length="130000" type="image/webp" />
    </item>

${rssItems}
  </channel>
</rss>`;

fs.writeFileSync(path.join(publicDir, 'rss.xml'), rssXml, 'utf-8');
console.log('✓ public/rss.xml generated with 15+ articles & media enclosures');

// --------------------------------------------------------------------------
// 2. GENERATE public/feed.xml (Atom Standard Feed)
// --------------------------------------------------------------------------
const atomEntries = ARTICLES_DATA.map((art) => {
  return `  <entry>
    <title>${art.title.replace(/&/g, '&amp;')}</title>
    <link href="https://puraniksabitante.in/articles/${art.slug}" />
    <id>https://puraniksabitante.in/articles/${art.slug}</id>
    <updated>${art.isoDate}</updated>
    <category term="${art.category}" />
    <summary>${art.metaDescription.replace(/&/g, '&amp;')}</summary>
  </entry>`;
}).join('\n\n');

const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Puraniks Abitante Fiore Bavdhan Official Atom Feed</title>
  <subtitle>Official research articles, market guides, and milestone updates for Puraniks Abitante Fiore, Bavdhan Budruk, Pune.</subtitle>
  <link href="https://puraniksabitante.in/feed.xml" rel="self" />
  <link href="https://puraniksabitante.in/" />
  <id>https://puraniksabitante.in/</id>
  <updated>${new Date().toISOString()}</updated>

  <entry>
    <title>Puraniks Abitante Phase 2A Receives Occupancy Certificate (OC)</title>
    <link href="https://puraniksabitante.in/puraniks-abitante-rera-phase-2a" />
    <id>https://puraniksabitante.in/puraniks-abitante-rera-phase-2a</id>
    <updated>2026-10-12T12:00:00+05:30</updated>
    <summary>Phase 2A (MahaRERA: P52100020202) ready possession milestone with completed OC in Bavdhan Budruk, Pune.</summary>
  </entry>

${atomEntries}
</feed>`;

fs.writeFileSync(path.join(publicDir, 'feed.xml'), atomXml, 'utf-8');
console.log('✓ public/feed.xml generated with Atom RFC standards');

// --------------------------------------------------------------------------
// 3. GENERATE CLEAN CANONICAL public/sitemap.xml (Zero Cannibalisation / Zero Duplicate Canonicals)
// --------------------------------------------------------------------------
const sitemapPath = path.join(publicDir, 'sitemap.xml');
const nowIso = new Date().toISOString().split('T')[0];

const hubUrls = CANONICAL_HUBS.map((hub) => `  <url>
    <loc>https://puraniksabitante.in/${hub.slug}</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>${hub.changefreq}</changefreq>
    <priority>${hub.priority}</priority>
    <image:image>
      <image:loc>https://puraniksabitante.in${hub.image}</image:loc>
      <image:title>${hub.imageTitle}</image:title>
    </image:image>
  </url>`).join('\n');

const articleSitemapUrls = ARTICLES_DATA.map((art) => {
  const heroImage = art.heroImage || 'https://puraniksabitante.in/images/slider/pweb.webp';
  return `  <url>
    <loc>https://puraniksabitante.in/articles/${art.slug}</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
    <image:image>
      <image:loc>${heroImage}</image:loc>
      <image:title>${art.title.replace(/&/g, '&amp;')}</image:title>
      <image:caption>${art.metaDescription.replace(/&/g, '&amp;')}</image:caption>
    </image:image>
  </url>`;
}).join('\n');

const cleanSitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">

  <!-- Primary Home Portal -->
  <url>
    <loc>https://puraniksabitante.in/</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>https://puraniksabitante.in/images/slider/pweb.webp</image:loc>
      <image:title>Puraniks Abitante Fiore Bavdhan Pune</image:title>
      <image:caption>45-Acre Hillside Italian Township in Bavdhan Budruk Pune</image:caption>
    </image:image>
  </url>

  <!-- HTML Master Directory & Research Hub -->
  <url>
    <loc>https://puraniksabitante.in/sitemap</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://puraniksabitante.in/articles</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>

  <!-- 20 Authoritative Canonical Topic Hubs (Zero Keyword Cannibalisation) -->
${hubUrls}

  <!-- High-Impression Editorial & Market Intelligence Articles -->
${articleSitemapUrls}
</urlset>`;

fs.writeFileSync(sitemapPath, cleanSitemapXml, 'utf-8');
const totalUrls = 3 + CANONICAL_HUBS.length + ARTICLES_DATA.length;
console.log(`✓ public/sitemap.xml regenerated with ${totalUrls} clean self-canonical URLs!`);

// Sync sitemap-index.xml & sitemap_index.xml timestamps
const indexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>https://puraniksabitante.in/sitemap.xml</loc>
    <lastmod>${nowIso}T00:00:00+05:30</lastmod>
  </sitemap>
  <sitemap>
    <loc>https://puraniksabitante.in/image-sitemap.xml</loc>
    <lastmod>${nowIso}T00:00:00+05:30</lastmod>
  </sitemap>
  <sitemap>
    <loc>https://puraniksabitante.in/video-sitemap.xml</loc>
    <lastmod>${nowIso}T00:00:00+05:30</lastmod>
  </sitemap>
</sitemapindex>\n`;
fs.writeFileSync(path.join(publicDir, 'sitemap-index.xml'), indexXml, 'utf-8');
fs.writeFileSync(path.join(publicDir, 'sitemap_index.xml'), indexXml, 'utf-8');
console.log('✓ sitemap-index.xml & sitemap_index.xml synchronized.');

console.log('🎉 Google 10,000 Impressions/Day Feeds & Sitemaps fully synchronized!');
