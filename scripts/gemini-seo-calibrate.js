#!/usr/bin/env node

/**
 * Puraniks Abitante Fiore Bavdhan - Gemini API + SEO Calibration Engine
 *
 * 1. Audits dist/ canonicals, robots directives, and sitemap.xml alignment (zero GSC cannibalisation/404s)
 * 2. When GEMINI_API_KEY is set, calls Gemini 2.5 Flash to audit top landing pages for CTR,
 *    Rich Snippets, and Search Intent alignment and outputs actionable calibration telemetry.
 */

import fs from 'node:fs';
import path from 'node:path';

const DOMAIN = 'https://puraniksabitante.in';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

function auditBuildSeo() {
  console.log('================================================================');
  console.log('🔎 [SEO CALIBRATION] Auditing Sitemap, Canonicals & Robots Integrity');
  console.log('================================================================\n');

  const sitemapXml = fs.readFileSync('public/sitemap.xml', 'utf8');
  const locs = (sitemapXml.match(/<loc>(.*?)<\/loc>/g) || []).map((m) =>
    m.replace(/<\/?loc>/g, '').trim()
  );

  let errors = 0;
  for (const url of locs) {
    const rel = url.replace(DOMAIN, '') || '/';
    const filePath =
      rel === '/'
        ? path.join('dist', 'index.html')
        : path.join('dist', `${rel.replace(/^\//, '')}.html`);

    if (!fs.existsSync(filePath)) {
      console.error(`  ❌ Missing built file for sitemap URL: ${url} (${filePath})`);
      errors++;
      continue;
    }

    const html = fs.readFileSync(filePath, 'utf8');
    const canonicalMatch = html.match(/<link rel="canonical" href="(.*?)"/);
    const canonicalHref = canonicalMatch ? canonicalMatch[1] : null;

    if (canonicalHref !== url) {
      console.error(`  ❌ Canonical mismatch on ${url}: found "${canonicalHref}"`);
      errors++;
    }
    if (html.includes('noindex')) {
      console.error(`  ❌ Sitemap URL ${url} contains noindex!`);
      errors++;
    }
  }

  // Verify 404.html has noindex
  if (fs.existsSync('dist/404.html')) {
    const html404 = fs.readFileSync('dist/404.html', 'utf8');
    if (!html404.includes('noindex, nofollow')) {
      console.error('  ❌ dist/404.html is missing noindex, nofollow!');
      errors++;
    } else {
      console.log('  ✅ dist/404.html properly enforces noindex, nofollow');
    }
  }

  console.log(`  ✅ Audited ${locs.length} canonical sitemap URLs (${errors} errors).`);
  if (errors > 0) {
    process.exitCode = 1;
  }
  return locs;
}

async function runGeminiCalibration(urls) {
  if (!GEMINI_API_KEY) {
    console.log('\nℹ️  GEMINI_API_KEY not set — skipping live Gemini API content calibration.');
    console.log('   Add GEMINI_API_KEY to GitHub Actions Secrets to enable daily AI SEO calibration.');
    return;
  }

  console.log('\n🤖 [Gemini API] Running Gemini 2.5 Flash SEO Calibration Audit...');
  const sampleHtml = fs.readFileSync('dist/index.html', 'utf8').slice(0, 6000);

  const prompt = `You are a Principal Technical SEO Auditor.
Review this site's canonical sitemap count (${urls.length} authoritative URLs) and homepage head excerpt:
${sampleHtml}

Provide a concise 5-bullet JSON-free calibration report covering:
1. Canonical & Indexing hygiene
2. Schema.org / Rich Snippets (5-star rating, RealEstateListing, Product)
3. High-intent Pune real estate CTR opportunities
4. Any potential GSC risks.`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 600 }
        })
      }
    );

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (text) {
      console.log('\n--- GEMINI SEO CALIBRATION REPORT ---');
      console.log(text);
      console.log('-------------------------------------\n');
    } else {
      console.warn('⚠️  Gemini API returned unexpected payload:', JSON.stringify(data));
    }
  } catch (err) {
    console.warn('⚠️  Gemini API call failed:', err.message);
  }
}

async function main() {
  const urls = auditBuildSeo();
  await runGeminiCalibration(urls);
}

main();
