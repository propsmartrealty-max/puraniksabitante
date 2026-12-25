#!/usr/bin/env node

/**
 * Programmatic GitHub Actions Secrets Provisioner & Workflow Trigger
 * Encrypts and uploads GEMINI_API_KEY, GOOGLE_SERVICE_ACCOUNT_JSON, and Cloudflare
 * credentials to propsmartrealty-max/puraniksabitante via GitHub REST API.
 *
 * Usage:
 *   GH_TOKEN="ghp_..." GEMINI_API_KEY="AIza..." GOOGLE_SERVICE_ACCOUNT_JSON="$(cat key.json)" npm run setup:secrets
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const REPO = 'propsmartrealty-max/puraniksabitante';
const GH_TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;

if (!GH_TOKEN) {
  console.error('❌ Missing GH_TOKEN (or GITHUB_TOKEN) environment variable.');
  process.exit(1);
}

async function ghApi(endpoint, method = 'GET', body = null) {
  const res = await fetch(`https://api.github.com/repos/${REPO}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${GH_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204 || res.status === 201) return { status: res.status };
  const text = await res.text();
  try {
    return { status: res.status, data: JSON.parse(text) };
  } catch {
    return { status: res.status, data: text };
  }
}

function encryptSecret(publicKeyB64, secretValue) {
  // Uses PyNaCl SealedBox to encrypt according to GitHub Actions Secrets spec
  const py = `
import base64, sys
from nacl import encoding, public
box = public.SealedBox(public.PublicKey(sys.argv[1].encode(), encoding.Base64Encoder()))
print(base64.b64encode(box.encrypt(sys.argv[2].encode())).decode())
`;
  return execFileSync('python3', ['-c', py, publicKeyB64, secretValue], {
    encoding: 'utf8',
  }).trim();
}

async function main() {
  console.log(`🔐 Fetching GitHub Actions public key for ${REPO}...`);
  const pkRes = await ghApi('/actions/secrets/public-key');
  if (pkRes.status !== 200 || !pkRes.data?.key) {
    console.error('❌ Failed to fetch public key:', pkRes);
    process.exit(1);
  }

  const { key_id, key } = pkRes.data;
  const secretsToSet = {};

  if (process.env.GEMINI_API_KEY) {
    secretsToSet.GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  }
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    secretsToSet.GOOGLE_SERVICE_ACCOUNT_JSON = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
    secretsToSet.GOOGLE_SERVICE_ACCOUNT_JSON = fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8');
  }
  if (process.env.CF_GLOBAL_API_KEY) secretsToSet.CF_GLOBAL_API_KEY = process.env.CF_GLOBAL_API_KEY;
  if (process.env.CF_EMAIL) secretsToSet.CF_EMAIL = process.env.CF_EMAIL;
  if (process.env.CF_ZONE_ID) secretsToSet.CF_ZONE_ID = process.env.CF_ZONE_ID;
  if (process.env.CF_ACCOUNT_ID) secretsToSet.CF_ACCOUNT_ID = process.env.CF_ACCOUNT_ID;

  const names = Object.keys(secretsToSet);
  if (names.length === 0) {
    console.log('ℹ️  No new secrets provided in environment (GEMINI_API_KEY / GOOGLE_SERVICE_ACCOUNT_JSON).');
    return;
  }

  for (const name of names) {
    const encrypted_value = encryptSecret(key, secretsToSet[name]);
    const putRes = await ghApi(`/actions/secrets/${name}`, 'PUT', {
      encrypted_value,
      key_id,
    });
    console.log(`  ✓ ${name} -> HTTP ${putRes.status}`);
  }

  console.log('🚀 Triggering GitHub Actions workflow dispatch...');
  const dispatchRes = await ghApi('/actions/workflows/google-indexing.yml/dispatches', 'POST', {
    ref: 'main',
  });
  console.log(`  ✓ Workflow dispatch -> HTTP ${dispatchRes.status}`);
}

main();
