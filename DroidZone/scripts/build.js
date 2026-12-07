#!/usr/bin/env node
/**
 * DroidZone build — static site, no bundler.
 * Validates JSON, checks required HTML pages, and prepares build output.
 * Used by `npm run build` for CI checks and Netlify.
 */
'use strict';
const fs = require('fs');
const path = require('path');

function fail(msg) { console.error('[build] ' + msg); process.exit(1); }
function ok(msg) { console.log('[build] ' + msg); }

const root = path.join(__dirname, '..');
const requiredPages = [
  'index.html', 'apps.html', 'games.html', 'app.html',
  'about.html', 'contact.html', 'privacy.html', 'terms.html', 'disclaimer.html', 'dmca.html'
];
const requiredData = ['src/data/apps.json', 'src/data/games.json', 'src/data/import-status.json'];
const requiredAssets = ['assets/style.css', 'assets/app.js'];

for (const p of requiredPages) {
  if (!fs.existsSync(path.join(root, p))) fail(`Missing page: ${p}`);
}
ok(`Pages OK (${requiredPages.length})`);

for (const p of requiredAssets) {
  if (!fs.existsSync(path.join(root, p))) fail(`Missing asset: ${p}`);
}
ok(`Assets OK (${requiredAssets.length})`);

for (const p of requiredData) {
  const full = path.join(root, p);
  if (!fs.existsSync(full)) fail(`Missing data: ${p}`);
  try {
    const data = JSON.parse(fs.readFileSync(full, 'utf8'));
    if (p.endsWith('apps.json') || p.endsWith('games.json')) {
      if (!Array.isArray(data)) fail(`${p} must be an array`);
      // check required fields
      for (const r of data.slice(0, 5)) {
        if (!r.id || !r.name || !['app','game'].includes(r.contentType)) {
          fail(`Malformed record in ${p}: ${r.id}`);
        }
      }
      ok(`${p}: ${data.length} records`);
    } else {
      ok(`${p}: valid JSON`);
    }
  } catch (e) { fail(`Invalid JSON ${p}: ${e.message}`); }
}

// Check duplicates
try {
  const apps = JSON.parse(fs.readFileSync(path.join(root, 'src/data/apps.json'), 'utf8'));
  const games = JSON.parse(fs.readFileSync(path.join(root, 'src/data/games.json'), 'utf8'));
  const all = [...apps, ...games];
  const ids = all.map(x=>x.id);
  const pkgs = all.filter(x=>x.packageName).map(x=>x.packageName);
  if (new Set(ids).size !== ids.length) fail('Duplicate ids found');
  if (new Set(pkgs).size !== pkgs.length) fail('Duplicate packageNames found');
  ok(`No duplicates: ${all.length} total (${apps.length} apps, ${games.length} games)`);
} catch (e) { fail(e.message); }

// Netlify check
const netlifyToml = path.join(root, 'netlify.toml');
if (fs.existsSync(netlifyToml)) {
  const content = fs.readFileSync(netlifyToml, 'utf8');
  if (!content.includes('publish')) fail('netlify.toml missing publish');
  ok('netlify.toml OK');
} else {
  ok('netlify.toml not found (optional)');
}

// GitHub Actions check
const workflow = path.join(root, '.github/workflows/auto-import.yml');
if (fs.existsSync(workflow)) {
  const c = fs.readFileSync(workflow, 'utf8');
  if (!c.includes('cron:') || !c.includes('workflow_dispatch')) fail('Workflow missing schedule or workflow_dispatch');
  if (!c.includes('GITHUB_TOKEN')) fail('Workflow missing GITHUB_TOKEN');
  ok('Workflow OK (schedule + workflow_dispatch + GITHUB_TOKEN)');
} else {
  fail('Missing .github/workflows/auto-import.yml');
}

ok('Build passed — static site ready for Netlify (publish = ".", no build command needed).');
