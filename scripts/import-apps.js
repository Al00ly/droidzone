#!/usr/bin/env node
/**
 * DroidZone — Automated App & Game Importer
 * ------------------------------------------------------------
 * Sources (in priority order):
 *   1. F-Droid official repository (index-v2.json) — PRIMARY
 *   2. GitHub official REST API (repos + latest Release) — SECONDARY
 *   3. Official developer websites / authorized feeds — TERTIARY (disabled by default)
 *
 * Google Play is used only as a destination link when a source provides it.
 * We never scrape APKMirror/APKPure and we never mirror APKs.
 * downloadUrl is always null (see DOWNLOAD POLICY in README.md).
 *
 * Usage:
 *   node scripts/import-apps.js
 *   node scripts/import-apps.js --limit 50
 *   node scripts/import-apps.js --dry-run
 *   node scripts/import-apps.js --config scripts/sources.json --data-dir src/data
 *
 * No external dependencies. Requires Node.js >= 18 (global fetch).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ---------------------------------------------------------------------------
// CLI args
// ---------------------------------------------------------------------------
function parseArgs(argv) {
  const args = {
    limit: null,
    dryRun: false,
    config: path.join(__dirname, 'sources.json'),
    dataDir: path.join(__dirname, '..', 'src', 'data'),
    help: false,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--dry-run') args.dryRun = true;
    else if (a === '--limit') args.limit = Number(argv[++i]);
    else if (a.startsWith('--limit=')) args.limit = Number(a.split('=')[1]);
    else if (a === '--config') args.config = argv[++i];
    else if (a.startsWith('--config=')) args.config = a.split('=')[1];
    else if (a === '--data-dir') args.dataDir = argv[++i];
    else if (a.startsWith('--data-dir=')) args.dataDir = a.split('=')[1];
    else if (a === '--status-file') args.statusFile = argv[++i];
    else if (a.startsWith('--status-file=')) args.statusFile = a.split('=')[1];
  }
  if (args.limit !== null && (!Number.isFinite(args.limit) || args.limit < 0)) {
    throw new Error('--limit must be a non-negative number');
  }
  return args;
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
function slugify(text, fallback = 'item') {
  const s = String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80);
  return s || fallback;
}

function shortHash(text) {
  return crypto.createHash('sha1').update(String(text)).digest('hex').slice(0, 8);
}

function isValidUrl(u) {
  if (!u || typeof u !== 'string') return false;
  try {
    const url = new URL(u);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function pickLocale(obj, preferred) {
  if (!obj || typeof obj !== 'object') return '';
  for (const loc of preferred) {
    if (typeof obj[loc] === 'string' && obj[loc].trim()) return obj[loc].trim();
  }
  // fallback: first string value
  for (const v of Object.values(obj)) {
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

function stripHtml(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function humanSize(bytes) {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(n >= 100 || i === 0 ? 0 : 1)} ${units[i]}`;
}

const MIN_SDK_TO_ANDROID = {
  16: 'Android 4.1', 17: 'Android 4.2', 18: 'Android 4.3', 19: 'Android 4.4',
  21: 'Android 5.0', 22: 'Android 5.1', 23: 'Android 6.0', 24: 'Android 7.0',
  25: 'Android 7.1', 26: 'Android 8.0', 27: 'Android 8.1', 28: 'Android 9',
  29: 'Android 10', 30: 'Android 11', 31: 'Android 12', 32: 'Android 12L',
  33: 'Android 13', 34: 'Android 14', 35: 'Android 15', 36: 'Android 16',
};

function minSdkLabel(minSdk) {
  if (!minSdk || !Number.isFinite(minSdk)) return '';
  const name = MIN_SDK_TO_ANDROID[minSdk];
  return name ? `${name} (API ${minSdk})` : `API ${minSdk}`;
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

// ---------------------------------------------------------------------------
// Fetch with retry + timeout (handles temporary failures & rate limits)
// ---------------------------------------------------------------------------
async function fetchWithRetry(url, options = {}, cfg = {}) {
  const maxRetries = cfg.maxRetries ?? 3;
  const timeoutMs = cfg.requestTimeoutMs ?? 60000;
  const headers = {
    'User-Agent': cfg.userAgent || 'DroidZone-Importer/1.0',
    Accept: 'application/json, application/xml, text/xml, */*',
    ...(options.headers || {}),
  };
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, headers, signal: controller.signal });
      clearTimeout(timer);
      if (res.status === 429 || res.status === 503) {
        const retryAfter = Number(res.headers.get('retry-after') || 0);
        const waitMs = retryAfter > 0 ? retryAfter * 1000 : 2000 * (attempt + 1);
        lastError = new Error(`HTTP ${res.status} for ${url}`);
        // Fail fast on long waits so one rate-limited source never hangs the run.
        if (waitMs > 15000) throw lastError;
        if (attempt < maxRetries) { await sleep(waitMs); continue; }
        throw lastError;
      }
      if (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0') {
        const reset = Number(res.headers.get('x-ratelimit-reset') || 0);
        const waitMs = reset > 0 ? Math.max(0, reset * 1000 - Date.now()) : 5000;
        lastError = new Error(`GitHub rate limit for ${url} (resets in ${Math.ceil(waitMs / 1000)}s)`);
        // Fail fast: in GitHub Actions a token gives 5000 req/hr so this is rare;
        // locally (60 req/hr) waiting minutes would hang the importer.
        if (waitMs > 15000) throw lastError;
        if (attempt < maxRetries) { await sleep(waitMs); continue; }
        throw lastError;
      }
      if (!res.ok) {
        // 404 etc. are not retryable
        if (res.status >= 400 && res.status < 500) {
          throw new Error(`HTTP ${res.status} for ${url}`);
        }
        lastError = new Error(`HTTP ${res.status} for ${url}`);
        if (attempt < maxRetries) { await sleep(1000 * (attempt + 1)); continue; }
        throw lastError;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      const isAbort = err && err.name === 'AbortError';
      const msg = isAbort ? `Timeout after ${timeoutMs}ms for ${url}` : err.message;
      lastError = new Error(msg);
      if (attempt < maxRetries) {
        // don't retry 4xx (except 429 handled above)
        if (/HTTP 4\d\d/.test(msg) && !/HTTP 429/.test(msg)) throw lastError;
        await sleep(1000 * (attempt + 1));
      }
    }
  }
  throw lastError || new Error(`Failed to fetch ${url}`);
}

// ---------------------------------------------------------------------------
// Classification (F-Droid categories -> DroidZone categories)
// ---------------------------------------------------------------------------
// Apps: Tools, Productivity, Education, Communication, Photography,
//       Multimedia, Security, Lifestyle, Personalization
// Games: Action, Adventure, Arcade, Puzzle, Racing, Strategy, Simulation, Casual
const APP_CATEGORY_MAP = [
  // Order matters: most specific first, Tools last as fallback
  [/security|vpn|proxy|password|2fa|encryption|vault|firewall|antivirus|privacy.*browser|guard|authenticator/i, 'Security'],
  [/camera|photo|gallery|graphics|image|draw|art|paint|filter/i, 'Photography'],
  [/multimedia|media player|player.*video|music|video|podcast|radio|recorder|download.*manager|audiobook|ambient sound|lyrics|volume|cast|equalizer/i, 'Multimedia'],
  [/messag|phone|sms|social|chat|email|mail|contact|dialer|voip|sip|matrix|telegram|whatsapp|signal|element|discord|meet|video.*call/i, 'Communication'],
  [/internet|browser|web.*browser|crawler|search.*engine|cloud|file transfer|bookmark|forum|rss|news.*reader/i, 'Communication'],
  [/science|education|dictionary|translation|language|learn|school|university|quiz|flashcard|anki|math|physics|chemistry|biology/i, 'Education'],
  [/note|task|todo|calendar|agenda|writing|reading|ebook|reader|timer|clock|alarm|schedule|planner|reminder|calculator|finance|wallet|budget|expense|shopping list|habit tracker|text editor|text to speech|ocr|office|document/i, 'Productivity'],
  [/wallpaper|keyboard|ime|launcher|theme|widget|notification|personal|icon pack|live.*wallpaper|font/i, 'Personalization'],
  [/sport|health|workout|fitness|weather|religion|quran|prayer|news|lifestyle|map|navigation|location|travel|meditation|yoga|diet|medication|medical|cooking|food/i, 'Lifestyle'],
  [/system|connectivity|development|file|manager|utility|tool\b|app.*manager|remote|network.*analyzer|dns.*hosts|battery|flashlight|emulator|digital.*wellbeing|inventory|speech.*recognizer|emergency.*action|dice|automation|backup|sync/i, 'Tools'],
];

const GAME_CATEGORY_MAP = [
  [/action/i, 'Action'],
  [/adventure|rpg|role/i, 'Adventure'],
  [/arcade/i, 'Arcade'],
  [/puzzle|word|board|educational/i, 'Puzzle'],
  [/racing|race|car/i, 'Racing'],
  [/strategy|board/i, 'Strategy'],
  [/simulation|sim/i, 'Simulation'],
  [/casual/i, 'Casual'],
];

function isGameCategory(cat) {
  const c = String(cat || '').toLowerCase();
  if (c.includes('game helper')) return false; // helper apps are not games
  return c.includes('game');
}

function classifyFromCategories(categories) {
  const cats = Array.isArray(categories) ? categories : [];
  const isGame = cats.some(isGameCategory);
  if (isGame) {
    for (const [re, mapped] of GAME_CATEGORY_MAP) {
      if (cats.some((c) => re.test(c))) return { contentType: 'game', category: mapped };
    }
    return { contentType: 'game', category: 'Casual' };
  }
  for (const [re, mapped] of APP_CATEGORY_MAP) {
    if (cats.some((c) => re.test(c))) return { contentType: 'app', category: mapped };
  }
  return { contentType: 'app', category: 'Tools' };
}

// ---------------------------------------------------------------------------
// Record validation
// ---------------------------------------------------------------------------
function validateRecord(rec) {
  if (!rec || typeof rec !== 'object') return { ok: false, reason: 'not an object' };
  if (!rec.id || typeof rec.id !== 'string') return { ok: false, reason: 'missing id' };
  if (!rec.name || typeof rec.name !== 'string' || !rec.name.trim()) return { ok: false, reason: 'missing name' };
  if (!['app', 'game'].includes(rec.contentType)) return { ok: false, reason: 'invalid contentType' };
  if (!rec.category || typeof rec.category !== 'string' || !rec.category.trim()) return { ok: false, reason: 'missing category' };
  if (rec.sourceUrl && !isValidUrl(rec.sourceUrl)) return { ok: false, reason: 'invalid sourceUrl' };
  if (rec.storeUrl && !isValidUrl(rec.storeUrl)) return { ok: false, reason: 'invalid storeUrl' };
  if (rec.icon && !isValidUrl(rec.icon)) return { ok: false, reason: 'invalid icon URL' };
  if (!Array.isArray(rec.screenshots)) return { ok: false, reason: 'screenshots must be array' };
  for (const s of rec.screenshots) {
    if (!isValidUrl(s)) return { ok: false, reason: 'invalid screenshot URL' };
  }
  return { ok: true };
}

// Fields that manual edits should survive importer updates.
// - featured: manual flag, never overwritten
// - descriptionAr / nameAr: once set (imported or manually edited), never
//   overwritten by later imports. This protects manual Arabic edits.
//   To refresh Arabic from the source, delete the field and re-run.
// - category: preserved when existing record has manualCategory === true
// - screenshots: preserved when new record has none but old has some
// - developer / icon: preserved only when the new value is empty
const PRESERVE_ALWAYS = ['featured'];
const PRESERVE_ARABIC = ['descriptionAr', 'nameAr'];
const PRESERVE_IF_NEW_EMPTY = ['developer', 'icon'];

function mergeRecord(existing, incoming) {
  if (!existing) return { record: incoming, changed: true };
  const merged = { ...incoming };
  for (const f of PRESERVE_ALWAYS) {
    if (existing[f] !== undefined) merged[f] = existing[f];
  }
  for (const f of PRESERVE_ARABIC) {
    // Keep existing Arabic text if present; only fill from source when empty.
    if (existing[f]) merged[f] = existing[f];
  }
  for (const f of PRESERVE_IF_NEW_EMPTY) {
    const nv = merged[f];
    const ov = existing[f];
    if ((nv === '' || nv === null || nv === undefined) && ov) merged[f] = ov;
  }
  if (existing.manualCategory === true && existing.category) {
    merged.category = existing.category;
    merged.manualCategory = true;
  }
  if ((!merged.screenshots || merged.screenshots.length === 0) && existing.screenshots?.length) {
    merged.screenshots = existing.screenshots;
  }
  // Keep manual flags if present
  if (existing.manualCategory === true) merged.manualCategory = true;
  const changed = JSON.stringify(merged) !== JSON.stringify(existing);
  return { record: merged, changed };
}

// ---------------------------------------------------------------------------
// SOURCE 1: F-Droid
// ---------------------------------------------------------------------------
function latestVersion(versions) {
  if (!versions || typeof versions !== 'object') return null;
  let best = null;
  let bestAdded = -1;
  for (const v of Object.values(versions)) {
    const added = Number(v?.added || 0);
    if (added > bestAdded) { bestAdded = added; best = v; }
  }
  return best;
}

function fdroidIconUrl(metadata, repoBaseUrl) {
  const icon = metadata?.icon;
  if (!icon || typeof icon !== 'object') return '';
  const entry = icon['en-US'] || Object.values(icon)[0];
  const name = entry?.name;
  if (!name || typeof name !== 'string') return '';
  const url = `${repoBaseUrl.replace(/\/$/, '')}${name.startsWith('/') ? '' : '/'}${name}`;
  return isValidUrl(url) ? url : '';
}

function fdroidScreenshots(metadata, repoBaseUrl, max) {
  const shots = metadata?.screenshots;
  if (!shots || typeof shots !== 'object') return [];
  const out = [];
  // Prefer phone/en-US, then any phone, then any device
  const tryLocale = (deviceObj) => {
    if (!deviceObj || typeof deviceObj !== 'object') return;
    const list = deviceObj['en-US'] || Object.values(deviceObj)[0];
    if (!Array.isArray(list)) return;
    for (const item of list) {
      const name = item?.name;
      if (!name) continue;
      const url = `${repoBaseUrl.replace(/\/$/, '')}${name.startsWith('/') ? '' : '/'}${name}`;
      if (isValidUrl(url) && !out.includes(url)) out.push(url);
      if (out.length >= max) return;
    }
  };
  tryLocale(shots.phone);
  if (out.length < max) {
    for (const device of Object.values(shots)) {
      tryLocale(device);
      if (out.length >= max) break;
    }
  }
  return out.slice(0, max);
}

function normalizeFdroidEntry(packageName, pkg, cfg, maxScreenshots = 6) {
  const metadata = pkg?.metadata || {};
  const nameEn = pickLocale(metadata.name, ['en-US', 'en', 'en-GB']);
  const nameAr = pickLocale(metadata.name, ['ar']);
  const descEnRaw = pickLocale(metadata.description, ['en-US', 'en', 'en-GB']);
  const descArRaw = pickLocale(metadata.description, ['ar']);
  const summaryEn = pickLocale(metadata.summary, ['en-US', 'en', 'en-GB']);
  // Prefer full description, fall back to summary
  const description = stripHtml(descEnRaw || summaryEn || '');
  const descriptionAr = stripHtml(descArRaw || '');
  const developer = String(metadata.authorName || metadata.authorEmail || '').trim();
  const categories = Array.isArray(metadata.categories) ? metadata.categories : [];
  const { contentType, category } = classifyFromCategories(categories);
  const ver = latestVersion(pkg?.versions);
  const version = String(ver?.manifest?.versionName || '').trim();
  const fileSize = humanSize(ver?.file?.size);
  const minSdk = ver?.manifest?.usesSdk?.minSdkVersion;
  const minimumAndroid = minSdkLabel(minSdk);
  const updatedMs = Number(metadata.lastUpdated || ver?.added || 0);
  const updatedAt = updatedMs > 0 ? new Date(updatedMs).toISOString() : '';
  const pageUrl = (cfg.pageUrlTemplate || 'https://f-droid.org/packages/{package}/').replace('{package}', encodeURIComponent(packageName));
  const apkFileName = String(ver?.file?.name || '').trim();
  const directApkUrl = (apkFileName && cfg.repoBaseUrl)
    ? `${cfg.repoBaseUrl.replace(/\/$/, '')}/${apkFileName.replace(/^\//, '')}`
    : null;
  const repoMirrors = Array.isArray(cfg._mirrors) ? cfg._mirrors : [];
  const mirrorUrls = [];
  if (apkFileName) {
    for (const m of repoMirrors) {
      const mu = `${m.replace(/\/$/, '')}/${apkFileName.replace(/^\//, '')}`;
      if (isValidUrl(mu) && mu !== directApkUrl) mirrorUrls.push(mu);
      if (mirrorUrls.length >= 4) break;
    }
  }
  const allUrls = [directApkUrl, ...mirrorUrls].filter(u => u && isValidUrl(u)).slice(0, 5);
  const record = {
    id: slugify(packageName, `fdroid-${shortHash(packageName)}`),
    packageName,
    name: nameEn || packageName,
    nameAr,
    developer,
    description,
    descriptionAr,
    icon: fdroidIconUrl(metadata, cfg.repoBaseUrl),
    screenshots: fdroidScreenshots(metadata, cfg.repoBaseUrl, maxScreenshots),
    category,
    version,
    fileSize,
    minimumAndroid,
    updatedAt,
    sourceName: cfg.name || 'F-Droid',
    sourceUrl: pageUrl,
    storeUrl: pageUrl,
    downloadUrl: allUrls[0] || null,
    alternativeDownloadUrl: allUrls[1] || null,
    downloadUrls: allUrls,
    downloadPermission: 'unknown',
    contentType,
    featured: false,
    importedAutomatically: true,
  };
  return record;
}

async function fetchFdroid(cfg, settings, limit) {
  const res = await fetchWithRetry(cfg.indexUrl, {}, settings);
  const data = await res.json();
  // Extract official https mirrors for 5-source redundancy (primary + up to 4 mirrors)
  const rawMirrors = Array.isArray(data?.repo?.mirrors) ? data.repo.mirrors : [];
  const httpsMirrors = rawMirrors.map(m => m?.url).filter(u => typeof u === 'string' && u.startsWith('https://')).slice(0, 4);
  cfg = { ...cfg, _mirrors: httpsMirrors };
  const packages = data?.packages;
  if (!packages || typeof packages !== 'object') {
    throw new Error('F-Droid index-v2.json has no packages object');
  }
  let entries = Object.entries(packages);
  // For --limit / maxPackages: keep most recently updated first (representative sample)
  const max = limit ?? (settings.maxPackagesPerSource > 0 ? settings.maxPackagesPerSource : null);
  if (max && max > 0 && entries.length > max) {
    entries.sort((a, b) => Number(b[1]?.metadata?.lastUpdated || 0) - Number(a[1]?.metadata?.lastUpdated || 0));
    entries = entries.slice(0, max);
  }
  const records = [];
  for (const [packageName, pkg] of entries) {
    try {
      records.push(normalizeFdroidEntry(packageName, pkg, cfg, settings.maxScreenshots));
    } catch {
      // skip malformed single package, don't fail whole source
    }
  }
  return records;
}

// ---------------------------------------------------------------------------
// SOURCE 2: GitHub REST API
// ---------------------------------------------------------------------------
async function githubFetchJson(url, settings) {
  const headers = { Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetchWithRetry(url, { headers }, settings);
  return res.json();
}

function normalizeGithubEntry(repo, release, hint) {
  const owner = repo?.owner?.login || '';
  const repoName = repo?.name || '';
  const fullName = repo?.full_name || `${owner}/${repoName}`;
  const topics = Array.isArray(repo?.topics) ? repo.topics : [];
  let contentType = hint?.contentTypeHint;
  if (!['app', 'game'].includes(contentType)) {
    contentType = topics.some((t) => /game/i.test(t)) ? 'game' : 'app';
  }
  let category = hint?.categoryHint || '';
  if (!category) {
    if (contentType === 'game') {
      const t = topics.find((x) => /action|adventure|arcade|puzzle|racing|strategy|simulation|casual/i.test(x));
      category = t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : 'Casual';
      // normalize to allowed list
      const allowed = ['Action', 'Adventure', 'Arcade', 'Puzzle', 'Racing', 'Strategy', 'Simulation', 'Casual'];
      if (!allowed.includes(category)) category = 'Casual';
    } else {
      const t = topics.find((x) => /tool|productivity|education|communication|photography|multimedia|security|lifestyle|personalization/i.test(x));
      category = t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : 'Tools';
      const allowed = ['Tools', 'Productivity', 'Education', 'Communication', 'Photography', 'Multimedia', 'Security', 'Lifestyle', 'Personalization'];
      if (!allowed.includes(category)) category = 'Tools';
    }
  }
  const version = String(release?.tag_name || '').replace(/^v/, '').trim();
  const assets = Array.isArray(release?.assets) ? release.assets : [];
  const apkAsset = assets.find((a) => /\.apk$/i.test((a && (a.name || a.browser_download_url)) || ''));
  const fileSize = apkAsset?.size ? humanSize(apkAsset.size) : '';
  const updatedAt = release?.published_at || repo?.updated_at || '';
  const record = {
    id: slugify(`github-${fullName}`, `github-${shortHash(fullName)}`),
    packageName: '',
    name: repoName || fullName,
    nameAr: '',
    developer: owner,
    description: stripHtml(repo?.description || ''),
    descriptionAr: '',
    icon: isValidUrl(repo?.owner?.avatar_url) ? repo.owner.avatar_url : (isValidUrl(repo?.avatar_url) ? repo.avatar_url : ''),
    screenshots: [],
    category,
    version,
    fileSize,
    minimumAndroid: '',
    updatedAt: updatedAt ? new Date(updatedAt).toISOString() : '',
    sourceName: 'GitHub',
    sourceUrl: repo?.html_url || '',
    storeUrl: repo?.html_url || '',
    downloadUrl: (apkAsset?.browser_download_url && isValidUrl(apkAsset.browser_download_url)) ? apkAsset.browser_download_url : null,
    alternativeDownloadUrl: null,
    downloadUrls: [],
    downloadPermission: 'unknown',
    contentType,
    featured: false,
    importedAutomatically: true,
  };
  return record;
}

async function fetchGithub(cfg, settings) {
  const repos = Array.isArray(cfg.repositories) ? cfg.repositories : [];
  const records = [];
  const errors = [];
  for (const hint of repos) {
    const repoFull = hint?.repo;
    if (!repoFull || !/^[^/]+\/[^/]+$/.test(repoFull)) {
      errors.push(`Invalid repo entry: ${JSON.stringify(hint)}`);
      continue;
    }
    try {
      const repo = await githubFetchJson(`${cfg.apiBaseUrl.replace(/\/$/, '')}/repos/${repoFull}`, settings);
      let release = null;
      try {
        release = await githubFetchJson(`${cfg.apiBaseUrl.replace(/\/$/, '')}/repos/${repoFull}/releases/latest`, settings);
      } catch {
        release = null; // no releases is fine
      }
      records.push(normalizeGithubEntry(repo, release, hint));
    } catch (err) {
      errors.push(`${repoFull}: ${err.message}`);
    }
  }
  if (errors.length && records.length === 0 && repos.length > 0) {
    throw new Error(`GitHub source failed for all repos: ${errors.join('; ')}`);
  }
  return { records, errors };
}

// ---------------------------------------------------------------------------
// SOURCE 3: Official developer feeds (RSS / JSON) — disabled by default
// ---------------------------------------------------------------------------
function parseRssItems(xml) {
  const items = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = itemRe.exec(xml)) !== null) {
    const block = m[1];
    const get = (tag) => {
      const re = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'i');
      const mm = block.match(re);
      return mm ? mm[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : '';
    };
    const title = stripHtml(get('title'));
    const link = get('link');
    const desc = stripHtml(get('description') || get('content:encoded') || '');
    const pubDate = get('pubDate') || get('dc:date') || '';
    if (title && link) items.push({ title, link, description: desc, pubDate });
  }
  return items;
}

async function fetchOfficialFeeds(cfg, settings) {
  const feeds = Array.isArray(cfg.feeds) ? cfg.feeds : [];
  const records = [];
  const errors = [];
  for (const feed of feeds) {
    if (!isValidUrl(feed?.url)) { errors.push(`Invalid feed URL: ${JSON.stringify(feed)}`); continue; }
    try {
      const res = await fetchWithRetry(feed.url, {}, settings);
      const text = await res.text();
      let items = [];
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
        const json = JSON.parse(text);
        const arr = Array.isArray(json) ? json : (json.items || json.apps || json.data || []);
        items = arr.map((it) => ({
          title: it.name || it.title || '',
          link: it.url || it.link || feed.websiteUrl || '',
          description: stripHtml(it.description || it.summary || ''),
          pubDate: it.updatedAt || it.publishedAt || '',
        })).filter((x) => x.title && x.link);
      } else {
        items = parseRssItems(text);
      }
      for (const it of items) {
        const contentType = ['app', 'game'].includes(feed.contentTypeHint) ? feed.contentTypeHint : 'app';
        const category = feed.categoryHint || (contentType === 'game' ? 'Casual' : 'Tools');
        records.push({
          id: slugify(`${feed.name || 'feed'}-${it.title}`, `feed-${shortHash(it.link)}`),
          packageName: '',
          name: it.title,
          nameAr: '',
          developer: feed.name || '',
          description: it.description || '',
          descriptionAr: '',
          icon: '',
          screenshots: [],
          category,
          version: '',
          fileSize: '',
          minimumAndroid: '',
          updatedAt: it.pubDate ? new Date(it.pubDate).toISOString() : '',
          sourceName: feed.name || 'Official feed',
          sourceUrl: it.link,
          storeUrl: it.link,
          downloadUrl: null,
          alternativeDownloadUrl: null,
          downloadUrls: [],
          downloadPermission: 'unknown',
          contentType,
          featured: false,
          importedAutomatically: true,
        });
      }
    } catch (err) {
      errors.push(`${feed.url}: ${err.message}`);
    }
  }
  return { records, errors };
}

// ---------------------------------------------------------------------------
// File IO
// ---------------------------------------------------------------------------
function readJsonIfExists(file) {
  try {
    if (!fs.existsSync(file)) return [];
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readStatusIfExists(file) {
  try {
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function writeJsonAtomic(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, file);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  const args = parseArgs(process.argv);
  if (args.help) {
    console.log('Usage: node scripts/import-apps.js [--limit N] [--dry-run] [--config PATH] [--data-dir DIR]');
    return;
  }
  const configPath = path.resolve(args.config);
  const dataDir = path.resolve(args.dataDir);
  const statusFile = args.statusFile ? path.resolve(args.statusFile) : path.join(dataDir, 'import-status.json');
  const appsFile = path.join(dataDir, 'apps.json');
  const gamesFile = path.join(dataDir, 'games.json');

  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const settings = {
    maxPackagesPerSource: config.settings?.maxPackagesPerSource ?? 0,
    maxScreenshots: config.settings?.maxScreenshots ?? 6,
    requestTimeoutMs: config.settings?.requestTimeoutMs ?? 60000,
    maxRetries: config.settings?.maxRetries ?? 3,
    userAgent: config.settings?.userAgent || 'DroidZone-Importer/1.0',
  };
  const sources = config.sources || {};

  const summary = {
    startedAt: new Date().toISOString(),
    added: 0,
    updated: 0,
    skipped: 0,
    errors: 0,
    sources: [],
  };

  // Load existing
  const existingApps = readJsonIfExists(appsFile);
  const existingGames = readJsonIfExists(gamesFile);
  const existingAll = [...existingApps, ...existingGames];
  const existingById = new Map(existingAll.map((r) => [r.id, r]));
  const existingByPackage = new Map(existingAll.filter((r) => r.packageName).map((r) => [r.packageName, r]));
  const previousStatus = readStatusIfExists(statusFile);

  // Collect incoming per source, with failure isolation
  const incomingBySource = new Map(); // sourceName -> {records, ok, error}
  const seenPackages = new Set();
  const seenIds = new Set();

  async function runSource(key, label, fn) {
    const cfg = sources[key];
    if (!cfg?.enabled) {
      summary.sources.push({ name: label, status: 'disabled', count: 0, message: 'Disabled in sources.json' });
      return;
    }
    try {
      const result = await fn(cfg);
      const records = Array.isArray(result) ? result : result.records;
      const subErrors = Array.isArray(result) ? [] : (result.errors || []);
      // Validate + dedupe
      const valid = [];
      for (const rec of records) {
        const v = validateRecord(rec);
        if (!v.ok) { summary.skipped++; continue; }
        if (rec.packageName) {
          if (seenPackages.has(rec.packageName)) { summary.skipped++; continue; }
          seenPackages.add(rec.packageName);
        }
        if (seenIds.has(rec.id)) { summary.skipped++; continue; }
        seenIds.add(rec.id);
        valid.push(rec);
      }
      incomingBySource.set(label, { records: valid, ok: true, error: null });
      const okMsg = subErrors.length ? subErrors.join('; ').slice(0, 500) : '';
      summary.sources.push({ name: label, status: 'ok', count: valid.length, message: okMsg });
      summary.errors += subErrors.length;
    } catch (err) {
      incomingBySource.set(label, { records: [], ok: false, error: err.message });
      summary.sources.push({ name: label, status: 'error', count: 0, message: String(err.message).slice(0, 500) });
      summary.errors += 1;
      console.error(`[import] Source "${label}" failed: ${err.message} (continuing with other sources)`);
    }
  }

  await runSource('fdroid', 'F-Droid', (cfg) => fetchFdroid(cfg, settings, args.limit));
  await runSource('izzyondroid', 'IzzyOnDroid', (cfg) => fetchFdroid(cfg, settings, args.limit));
  await runSource('github', 'GitHub', (cfg) => fetchGithub(cfg, settings));
  await runSource('fdroidArchive', 'F-Droid Archive', (cfg) => fetchFdroid(cfg, settings, args.limit));
  await runSource('officialFeeds', 'Official developer feeds', (cfg) => fetchOfficialFeeds(cfg, settings));

  // Build 5-source redundancy: keep per-package mirrors (primary + up to 4 https mirrors) and merge GitHub URLs only where app names match (avoid cross-contamination of different packages with similar names)
  // Per-package mirrors are already built in fetchFdroid via downloadUrls (primary + mirrors). Here we only merge GitHub <-> F-Droid/Izzy where slug matches.
  const nameSlugToFdroidUrls = new Map(); // slug(name) -> Set of F-Droid/Izzy urls
  for (const [sourceName, data] of incomingBySource.entries()) {
    if (!data.ok) continue;
    if (sourceName !== 'F-Droid' && sourceName !== 'IzzyOnDroid' && sourceName !== 'F-Droid Archive') continue;
    for (const rec of data.records) {
      const slug = slugify(rec.name);
      if (!nameSlugToFdroidUrls.has(slug)) nameSlugToFdroidUrls.set(slug, new Set());
      const set = nameSlugToFdroidUrls.get(slug);
      for (const u of (rec.downloadUrls || [])) if (u && isValidUrl(u)) set.add(u);
      if (rec.downloadUrl) set.add(rec.downloadUrl);
    }
  }
  const nameSlugToGithubUrls = new Map();
  for (const [sourceName, data] of incomingBySource.entries()) {
    if (!data.ok || sourceName !== 'GitHub') continue;
    for (const rec of data.records) {
      const slug = slugify(rec.name);
      if (!nameSlugToGithubUrls.has(slug)) nameSlugToGithubUrls.set(slug, new Set());
      const set = nameSlugToGithubUrls.get(slug);
      for (const u of (rec.downloadUrls || [])) if (u && isValidUrl(u)) set.add(u);
      if (rec.downloadUrl) set.add(rec.downloadUrl);
    }
  }
  // Merge GitHub urls into matching F-Droid/Izzy records and vice versa (cap 5)
  for (const [sourceName, data] of incomingBySource.entries()) {
    if (!data.ok) continue;
    for (const rec of data.records) {
      const slug = slugify(rec.name);
      let extra = new Set();
      if ((sourceName === 'F-Droid' || sourceName === 'IzzyOnDroid' || sourceName === 'F-Droid Archive') && nameSlugToGithubUrls.has(slug)) {
        extra = nameSlugToGithubUrls.get(slug);
      } else if (sourceName === 'GitHub' && nameSlugToFdroidUrls.has(slug)) {
        extra = nameSlugToFdroidUrls.get(slug);
      }
      if (extra.size) {
        const merged = [...new Set([...(rec.downloadUrls || []), ...extra])].slice(0, 5);
        // keep its own primary first
        const ordered = [];
        if (rec.downloadUrl && merged.includes(rec.downloadUrl)) ordered.push(rec.downloadUrl);
        for (const u of merged) if (!ordered.includes(u)) ordered.push(u);
        rec.downloadUrls = ordered.slice(0, 5);
        rec.downloadUrl = rec.downloadUrls[0] || null;
        rec.alternativeDownloadUrl = rec.downloadUrls[1] || null;
      } else {
        // ensure cap 5 even if no merge (mirrors already capped)
        if (rec.downloadUrls) rec.downloadUrls = rec.downloadUrls.slice(0, 5);
      }
    }
  }

  // Merge: if a source succeeded, replace its records; if it failed/disabled, keep existing.
  const succeededSources = new Set(
    [...incomingBySource.entries()].filter(([, v]) => v.ok).map(([k]) => k)
  );
  const keptExisting = existingAll.filter((r) => {
    // Keep manual records and records from failed/disabled sources
    if (!r.sourceName) return true;
    if (succeededSources.has(r.sourceName)) return false; // will be replaced by fresh data
    return true;
  });

  // GitHub duplicate guard: skip GitHub records that duplicate an F-Droid app
  // (same normalized name) to avoid double-listing the same app.
  const fdroidNames = new Set(
    (incomingBySource.get('F-Droid')?.records || []).map((r) => slugify(r.name))
  );
  // Also consider kept F-Droid records if F-Droid failed
  for (const r of keptExisting) {
    if (r.sourceName === 'F-Droid') fdroidNames.add(slugify(r.name));
  }

  const mergedById = new Map();
  // First add kept existing (manual / failed-source records)
  for (const r of keptExisting) mergedById.set(r.id, r);

  for (const [sourceName, { records, ok }] of incomingBySource.entries()) {
    if (!ok) continue;
    for (const rec of records) {
      if (sourceName === 'GitHub' && fdroidNames.has(slugify(rec.name))) {
        summary.skipped++;
        continue;
      }
      const existing = existingById.get(rec.id) || (rec.packageName ? existingByPackage.get(rec.packageName) : null);
      const { record, changed } = mergeRecord(existing, rec);
      if (!existing) summary.added++;
      else if (changed) summary.updated++;
      else summary.skipped++;
      mergedById.set(record.id, record);
    }
  }

  const allMerged = [...mergedById.values()].sort((a, b) => a.name.localeCompare(b.name));
  const newApps = allMerged.filter((r) => r.contentType === 'app');
  const newGames = allMerged.filter((r) => r.contentType === 'game');

  const anySourceOk = [...incomingBySource.values()].some((v) => v.ok);
  const lastSuccessfulImport = anySourceOk
    ? new Date().toISOString()
    : (previousStatus?.lastSuccessfulImport || '');

  const status = {
    lastSuccessfulImport,
    totalApps: newApps.length,
    totalGames: newGames.length,
    added: summary.added,
    updated: summary.updated,
    skipped: summary.skipped,
    errors: summary.errors,
    sources: summary.sources,
    generatedAt: new Date().toISOString(),
  };

  // Print simple summary
  console.log('--- DroidZone import summary ---');
  console.log(`Apps: ${newApps.length} | Games: ${newGames.length}`);
  console.log(`Added: ${summary.added} | Updated: ${summary.updated} | Skipped: ${summary.skipped} | Errors: ${summary.errors}`);
  for (const s of summary.sources) {
    console.log(`  - ${s.name}: ${s.status}${s.count ? ` (${s.count})` : ''}${s.message ? ` — ${s.message}` : ''}`);
  }
  console.log(`Last successful import: ${lastSuccessfulImport || '(none yet)'}`);

  if (args.dryRun) {
    console.log('[dry-run] No files written.');
    return;
  }

  // Failure protection: if ALL sources failed, do not overwrite data files.
  if (!anySourceOk) {
    console.error('[import] All sources failed — keeping previous JSON data unchanged.');
    // Still write status so the site shows the failure, but keep data files.
    writeJsonAtomic(statusFile, status);
    process.exitCode = 1;
    return;
  }

  writeJsonAtomic(appsFile, newApps);
  writeJsonAtomic(gamesFile, newGames);
  writeJsonAtomic(statusFile, status);

  // Validate written JSON
  JSON.parse(fs.readFileSync(appsFile, 'utf8'));
  JSON.parse(fs.readFileSync(gamesFile, 'utf8'));
  JSON.parse(fs.readFileSync(statusFile, 'utf8'));
  console.log(`[import] Wrote ${appsFile}, ${gamesFile}, ${statusFile}`);
}

main().catch((err) => {
  console.error(`[import] Fatal error: ${err.message}`);
  process.exit(1);
});
