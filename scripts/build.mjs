import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MODULE_ORDER = [
  'src/core/env.js',
  'src/core/store.js',
  'src/core/fonts.js',
  'src/core/typography.js',
  'src/core/papers.js',
  'src/templates/base-css.js',
  'src/templates/builtin-templates.js',
  'src/templates/renderer.js',
  'src/export/exporter.js',
  'src/selection/picker.js',
  'src/ui/editor-css.js',
  'src/ui/editor.js',
  'src/main.js'
];

function buildBundle() {
  const parts = [];
  for (const rel of MODULE_ORDER) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) {
      throw new Error(`Missing module: ${rel}`);
    }
    const content = fs.readFileSync(abs, 'utf8');
    parts.push(`\n  /* ===== ${rel} ===== */\n  {\n${content}\n  }`);
  }

  const rawBody = parts.join('\n');
  const buildHash = crypto.createHash('sha256').update(rawBody).digest('hex').slice(0, 12);
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

  const bundle = `/*!
 * Memo 书摘 v${pkg.version} (${buildHash})
 * Repo: https://github.com/cone97218-alt/memo
 * Unified HTML+CSS Architecture · Mobile-First · SillyTavern Tavern Helper
 */
(function () {
  'use strict';
  const BUILD_VERSION = ${JSON.stringify(pkg.version)};
  const BUILD_HASH = ${JSON.stringify(buildHash)};
  const Memo = Object.create(null);
  Memo.VERSION = BUILD_VERSION;
  Memo.BUILD_HASH = BUILD_HASH;
${rawBody}
})();
`;

  // Syntax verification
  new Function(bundle);

  const distDir = path.join(ROOT, 'dist');
  fs.mkdirSync(distDir, { recursive: true });
  const outPath = path.join(distDir, 'memo.bundle.js');
  fs.writeFileSync(outPath, bundle, 'utf8');

  // Generate stale-proof Tavern Helper remote hot-reload loader JSON
  const loaderCode = generateLoaderScript();
  new Function(loaderCode);

  const loaderJson = {
    type: 'script',
    enabled: true,
    name: 'Memo 书摘（远程热更新）',
    id: 'memo-excerpt-remote-loader-v1',
    content: loaderCode,
    info: `Memo 书摘远程热更新引导脚本（仓库 cone97218-alt/memo）。启动时 0ms 秒启本地缓存，后台通过 GitHub Commits API 解析精确 SHA 并发拉取新版，彻底防 jsDelivr 旧缓存。当前构建: v${pkg.version} (${buildHash})`,
    button: {
      enabled: false,
      buttons: []
    },
    data: {}
  };

  fs.writeFileSync(
    path.join(ROOT, 'memo-helper-loader.json'),
    JSON.stringify(loaderJson, null, 2),
    'utf8'
  );

  console.log(`[Memo Build] OK -> dist/memo.bundle.js (${(bundle.length / 1024).toFixed(1)} KB), hash=${buildHash}`);
  console.log(`[Memo Build] OK -> memo-helper-loader.json`);
}

function generateLoaderScript() {
  return `(() => {
  'use strict';
  const REPO = 'cone97218-alt/memo';
  const BRANCH = 'main';
  const FILE_PATH = 'dist/memo.bundle.js';
  const CACHE_CODE_KEY = 'memo_excerpt_bundle_code_v1';
  const CACHE_HASH_KEY = 'memo_excerpt_bundle_hash_v1';
  const RUNTIME_SYM = Symbol.for('memo-excerpt-runtime');
  const LOADER_SYM = Symbol.for('memo-excerpt-loader');

  const host = (window.parent && window.parent !== window) ? window.parent : window;
  if (host[LOADER_SYM]?.abort) {
    try { host[LOADER_SYM].abort(); } catch (_) {}
  }
  const loaderAbort = new AbortController();
  host[LOADER_SYM] = { abort: () => loaderAbort.abort() };

  function notify(msg, type = 'info') {
    try {
      if (host.toastr && typeof host.toastr[type] === 'function') {
        host.toastr[type](msg, 'Memo 书摘');
      }
    } catch (_) {}
  }

  function fetchWithTimeout(url, ms = 7000, headers = {}) {
    const ctrl = new AbortController();
    const onLoaderAbort = () => ctrl.abort();
    loaderAbort.signal.addEventListener('abort', onLoaderAbort, { once: true });
    const timer = setTimeout(() => ctrl.abort(), ms);
    return host.fetch(url, { cache: 'no-store', signal: ctrl.signal, headers })
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .finally(() => {
        clearTimeout(timer);
        loaderAbort.signal.removeEventListener('abort', onLoaderAbort);
      });
  }

  function extractBuildHash(code) {
    const m = /const BUILD_HASH = "([a-f0-9]+)"/.exec(code);
    return m ? m[1] : '';
  }

  function validateBundle(code) {
    return typeof code === 'string' && code.length > 2000 && code.includes('memo-excerpt-runtime');
  }

  function mountBundle(code) {
    const prev = host[RUNTIME_SYM];
    if (prev && typeof prev.cleanup === 'function') {
      try { prev.cleanup(); } catch (e) { console.warn('[Memo] cleanup error:', e); }
    }
    const fn = new Function(code);
    fn();
  }

  async function resolveLatestSha() {
    try {
      const text = await fetchWithTimeout(
        'https://api.github.com/repos/' + REPO + '/commits/' + BRANCH,
        4500,
        { Accept: 'application/vnd.github.v3+json' }
      );
      const data = JSON.parse(text);
      return typeof data?.sha === 'string' && data.sha.length >= 7 ? data.sha : '';
    } catch (_) {
      return '';
    }
  }

  async function downloadLatestBundle() {
    const sha = await resolveLatestSha();
    if (sha) {
      const urls = [
        'https://cdn.jsdelivr.net/gh/' + REPO + '@' + sha + '/' + FILE_PATH,
        'https://fastly.jsdelivr.net/gh/' + REPO + '@' + sha + '/' + FILE_PATH,
        'https://raw.githubusercontent.com/' + REPO + '/' + sha + '/' + FILE_PATH
      ];
      return await Promise.any(urls.map((u) => fetchWithTimeout(u, 8000).then((code) => {
        if (!validateBundle(code)) throw new Error('invalid bundle');
        return code;
      })));
    }
    // Fallback without SHA: direct raw first, then purge jsDelivr, then jsDelivr
    try {
      const raw = await fetchWithTimeout(
        'https://raw.githubusercontent.com/' + REPO + '/' + BRANCH + '/' + FILE_PATH + '?t=' + Date.now(),
        8000
      );
      if (validateBundle(raw)) return raw;
    } catch (_) {}

    try {
      await fetchWithTimeout('https://purge.jsdelivr.net/gh/' + REPO + '@' + BRANCH + '/' + FILE_PATH, 4000);
    } catch (_) {}

    const cdn = await fetchWithTimeout(
      'https://cdn.jsdelivr.net/gh/' + REPO + '@' + BRANCH + '/' + FILE_PATH + '?t=' + Date.now(),
      8000
    );
    if (!validateBundle(cdn)) throw new Error('invalid fallback bundle');
    return cdn;
  }

  // 1. Instant 0ms boot from localStorage cache
  let bootedHash = '';
  try {
    const cachedCode = host.localStorage.getItem(CACHE_CODE_KEY);
    if (validateBundle(cachedCode)) {
      bootedHash = host.localStorage.getItem(CACHE_HASH_KEY) || extractBuildHash(cachedCode);
      mountBundle(cachedCode);
    }
  } catch (e) {
    console.warn('[Memo] cache boot failed:', e);
  }

  // 2. Background remote update check
  (async () => {
    try {
      const freshCode = await downloadLatestBundle();
      if (loaderAbort.signal.aborted) return;
      const freshHash = extractBuildHash(freshCode);
      if (!bootedHash || (freshHash && freshHash !== bootedHash)) {
        try {
          host.localStorage.setItem(CACHE_CODE_KEY, freshCode);
          host.localStorage.setItem(CACHE_HASH_KEY, freshHash);
        } catch (_) {}
        mountBundle(freshCode);
        if (bootedHash && freshHash && freshHash !== bootedHash) {
          notify('已热更新至新版 (' + freshHash.slice(0, 7) + ')', 'success');
        }
      }
    } catch (e) {
      if (!bootedHash) {
        notify('首次拉取书摘脚本失败，请检查网络：' + (e?.message || e), 'error');
      }
    }
  })();

  window.addEventListener('unload', () => {
    loaderAbort.abort();
    const rt = host[RUNTIME_SYM];
    if (rt && typeof rt.cleanup === 'function') {
      try { rt.cleanup(); } catch (_) {}
    }
  }, { once: true });
})();
`;
}

buildBundle();
