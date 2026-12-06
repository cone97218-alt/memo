/*!
 * Memo 书摘 v0.1.0 (67c5e1bcd326)
 * Repo: https://github.com/cone97218-alt/memo
 * Unified HTML+CSS Architecture · Mobile-First · SillyTavern Tavern Helper
 */
(function () {
  'use strict';
  const BUILD_VERSION = "0.1.0";
  const BUILD_HASH = "67c5e1bcd326";
  const Memo = Object.create(null);
  Memo.VERSION = BUILD_VERSION;
  Memo.BUILD_HASH = BUILD_HASH;

  /* ===== src/core/env.js ===== */
  {
  const RUNTIME_SYM = Symbol.for('memo-excerpt-runtime');
  const host = (window.parent && window.parent !== window) ? window.parent : window;
  const doc = host.document;

  // Idempotent cleanup of any previous instance before mounting
  const prevRuntime = host[RUNTIME_SYM];
  if (prevRuntime && typeof prevRuntime.cleanup === 'function') {
    try { prevRuntime.cleanup(); } catch (e) { console.warn('[Memo] prev cleanup:', e); }
  }

  const abortCtrl = new AbortController();
  const cleanupTasks = [];
  let isDisposed = false;

  function onCleanup(fn) {
    if (typeof fn === 'function') cleanupTasks.push(fn);
  }

  function cleanup() {
    if (isDisposed) return;
    isDisposed = true;
    try { abortCtrl.abort(); } catch (_) {}
    while (cleanupTasks.length) {
      const fn = cleanupTasks.pop();
      try { fn(); } catch (e) { console.warn('[Memo] cleanup task err:', e); }
    }
    if (host[RUNTIME_SYM]?.cleanup === cleanup) {
      delete host[RUNTIME_SYM];
    }
  }

  host[RUNTIME_SYM] = {
    cleanup,
    version: BUILD_VERSION,
    buildHash: BUILD_HASH
  };

  function listen(target, type, handler, opts) {
    if (!target || !target.addEventListener) return;
    const options = typeof opts === 'boolean'
      ? { capture: opts, signal: abortCtrl.signal }
      : { ...(opts || {}), signal: abortCtrl.signal };
    target.addEventListener(type, handler, options);
  }

  function uid(prefix = 'm') {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function toast(msg, type = 'info') {
    try {
      if (host.toastr && typeof host.toastr[type] === 'function') {
        host.toastr[type](String(msg), 'Memo 书摘');
        return;
      }
    } catch (_) {}
    console.log(`[Memo:${type}]`, msg);
  }

  function getSTContext() {
    try {
      if (host.SillyTavern && typeof host.SillyTavern.getContext === 'function') {
        return host.SillyTavern.getContext();
      }
    } catch (_) {}
    return null;
  }

  function getCurrentChatMeta() {
    const ctx = getSTContext();
    let charName = '';
    let userName = 'User';
    let charAvatar = '';
    let userAvatar = '';
    let chatId = '';

    try {
      if (ctx) {
        if (ctx.name1) userName = String(ctx.name1);
        if (ctx.name2) charName = String(ctx.name2);
        if (ctx.chatId) chatId = String(ctx.chatId);
        const ch = ctx.characters?.[ctx.characterId];
        if (ch) {
          if (!charName && ch.name) charName = String(ch.name);
          if (ch.avatar) charAvatar = '/characters/' + encodeURIComponent(ch.avatar);
        }
        if (typeof ctx.getThumbnailUrl === 'function' && ch?.avatar) {
          try { charAvatar = ctx.getThumbnailUrl('avatar', ch.avatar); } catch (_) {}
        }
      }
      // DOM fallbacks for avatar & names
      if (!charAvatar) {
        const img = doc.querySelector('#chat .mes[is_user="false"] .avatar img');
        if (img && img.src) charAvatar = img.src;
      }
      if (!userAvatar) {
        const uimg = doc.querySelector('#chat .mes[is_user="true"] .avatar img, #user_avatar_block .avatar.selected img');
        if (uimg && uimg.src) userAvatar = uimg.src;
      }
      if (!charName) {
        const nm = doc.querySelector('#chat .mes[is_user="false"] .name_text');
        if (nm) charName = nm.textContent.trim();
      }
    } catch (_) {}

    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;

    return {
      charName: charName || '未命名角色',
      userName: userName || '我',
      charAvatar,
      userAvatar,
      chatId,
      dateStr
    };
  }

  function isReadPluginActive() {
    return Boolean(
      doc.body?.classList.contains('twt-reading-mode') ||
      doc.documentElement?.classList.contains('twt-reading-mode')
    );
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  Memo.env = {
    RUNTIME_SYM,
    host,
    doc,
    abortCtrl,
    onCleanup,
    cleanup,
    isDisposed: () => isDisposed,
    listen,
    uid,
    toast,
    getSTContext,
    getCurrentChatMeta,
    isReadPluginActive,
    escapeHtml
  };

  }

  /* ===== src/core/store.js ===== */
  {
  const { host, uid, getCurrentChatMeta } = Memo.env;

  const LS_SETTINGS_KEY = 'memo_excerpt_settings_v1';
  const LS_DRAFT_KEY = 'memo_excerpt_draft_v1';
  const LS_CHAR_META_KEY = 'memo_excerpt_char_meta_v1';

  const DEFAULT_SETTINGS = {
    templateId: 'print-novel',
    paperTexture: 'auto',      // auto | none | xuan | cream | kraft | linen | watercolor | dark
    paperTint: 'auto',         // auto | custom hex
    paperCustomColor: '#faf4e8',
    paperStrength: 28,         // 0-100
    inkColor: 'auto',          // auto | hex
    accentColor: 'auto',       // auto | hex

    fontBody: 'noto-serif',
    fontTitle: 'inherit',
    fontLatin: 'none',
    fontSize: 18,
    lineHeight: 1.85,
    letterSpacing: 0.04,       // em
    cardWidth: 420,            // px logical width
    orientation: 'horizontal', // horizontal | vertical
    pageMode: 'long',          // long | paged
    pageHeight: 560,           // px per page in paged mode

    quoteHighlight: true,
    quoteColor: 'auto',        // auto | hex
    keepItalic: true,
    keepStrike: true,

    showTitle: true,
    showMeta: true,
    showAvatar: true,
    avatarSource: 'char',      // char | user | custom | none
    customAvatarData: '',
    showDate: true,
    showWatermark: true,
    watermarkText: 'MEMO EXCERPT',

    maskChar: false,
    maskUser: false,
    maskStyle: 'black',        // black | symbol | custom | pixel
    maskCustomText: '某人',
    maskPixelKind: 'cat',      // cat | dog | bunny | seal | bear | star | flower
    maskExtraWords: '',        // comma/newline separated

    exportQuality: 2,          // 1 | 2 | 3
    transparentBg: false,
    saveTarget: 'local'        // 'stvault' (Phase 5) | 'local'
  };

  function createEmptyDraft() {
    const meta = getCurrentChatMeta();
    return {
      title: '',
      bookName: '',
      chapter: '',
      author: meta.charName,
      userName: meta.userName,
      date: meta.dateStr,
      entries: [] // { id, text, sourceChar, mesId, join: 'paragraph'|'divider', marks: [] }
    };
  }

  let settings = loadSettings();
  let draft = loadDraft();
  let charMetaMap = loadCharMetaMap();
  const subscribers = new Set();

  function loadSettings() {
    try {
      const raw = host.localStorage.getItem(LS_SETTINGS_KEY);
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch (_) {}
    return { ...DEFAULT_SETTINGS };
  }

  function loadDraft() {
    try {
      const raw = host.localStorage.getItem(LS_DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.entries)) {
          return { ...createEmptyDraft(), ...parsed };
        }
      }
    } catch (_) {}
    return createEmptyDraft();
  }

  function loadCharMetaMap() {
    try {
      const raw = host.localStorage.getItem(LS_CHAR_META_KEY);
      if (raw) return JSON.parse(raw) || {};
    } catch (_) {}
    return {};
  }

  let saveTimer = null;
  function persistSoon() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      try { host.localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings)); } catch (_) {}
      try { host.localStorage.setItem(LS_DRAFT_KEY, JSON.stringify(draft)); } catch (_) {}
      try { host.localStorage.setItem(LS_CHAR_META_KEY, JSON.stringify(charMetaMap)); } catch (_) {}
    }, 180);
  }

  function emit(reason = 'change') {
    persistSoon();
    for (const fn of subscribers) {
      try { fn(reason); } catch (e) { console.error('[Memo] subscriber error:', e); }
    }
  }

  function subscribe(fn) {
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  }

  function updateSettings(patch) {
    Object.assign(settings, patch);
    emit('settings');
  }

  function updateDraft(patch) {
    Object.assign(draft, patch);
    // Remember per-character book/author/chapter metadata
    const meta = getCurrentChatMeta();
    const key = meta.charName;
    if (key && (patch.bookName !== undefined || patch.author !== undefined || patch.chapter !== undefined || patch.userName !== undefined)) {
      charMetaMap[key] = {
        bookName: draft.bookName,
        author: draft.author,
        chapter: draft.chapter,
        userName: draft.userName
      };
    }
    emit('draft');
  }

  function syncMetaFromCurrentChat(force = false) {
    const meta = getCurrentChatMeta();
    const saved = charMetaMap[meta.charName];
    if (force || !draft.author) {
      draft.author = saved?.author || meta.charName;
    }
    if (force || !draft.userName) {
      draft.userName = saved?.userName || meta.userName;
    }
    if (force && saved) {
      if (saved.bookName) draft.bookName = saved.bookName;
      if (saved.chapter) draft.chapter = saved.chapter;
    }
    if (!draft.date) draft.date = meta.dateStr;
  }

  function addEntry(text, extra = {}) {
    const clean = String(text || '').trim();
    if (!clean) return null;
    const meta = getCurrentChatMeta();
    const entry = {
      id: uid('ent'),
      text: clean,
      sourceChar: extra.sourceChar || meta.charName,
      mesId: extra.mesId ?? null,
      join: extra.join || 'paragraph',
      marks: Array.isArray(extra.marks) ? extra.marks : []
    };
    if (!draft.entries.length) {
      syncMetaFromCurrentChat(true);
    }
    draft.entries.push(entry);
    emit('entries');
    return entry;
  }

  function updateEntryText(id, newText) {
    const ent = draft.entries.find((e) => e.id === id);
    if (!ent) return;
    ent.text = String(newText ?? '');
    // Prune out-of-range marks
    const len = ent.text.length;
    ent.marks = (ent.marks || []).filter((m) => m.start >= 0 && m.end <= len && m.end > m.start);
    emit('entries');
  }

  function addMarkToEntry(entryId, start, end, kind = 'highlight', color = '') {
    const ent = draft.entries.find((e) => e.id === entryId);
    if (!ent || end <= start) return;
    ent.marks = (ent.marks || []).filter((m) => m.end <= start || m.start >= end);
    ent.marks.push({ id: uid('mk'), start, end, kind, color });
    ent.marks.sort((a, b) => a.start - b.start);
    emit('entries');
  }

  function removeMarkFromEntry(entryId, markId) {
    const ent = draft.entries.find((e) => e.id === entryId);
    if (!ent) return;
    ent.marks = (ent.marks || []).filter((m) => m.id !== markId);
    emit('entries');
  }

  function toggleEntryJoin(id) {
    const ent = draft.entries.find((e) => e.id === id);
    if (!ent) return;
    ent.join = ent.join === 'divider' ? 'paragraph' : 'divider';
    emit('entries');
  }

  function moveEntry(id, delta) {
    const idx = draft.entries.findIndex((e) => e.id === id);
    const next = idx + delta;
    if (idx < 0 || next < 0 || next >= draft.entries.length) return;
    const [item] = draft.entries.splice(idx, 1);
    draft.entries.splice(next, 0, item);
    emit('entries');
  }

  function removeEntry(id) {
    const before = draft.entries.length;
    draft.entries = draft.entries.filter((e) => e.id !== id);
    if (draft.entries.length !== before) emit('entries');
  }

  function clearEntries() {
    draft.entries = [];
    emit('entries');
  }

  Memo.store = {
    DEFAULT_SETTINGS,
    getSettings: () => settings,
    getDraft: () => draft,
    subscribe,
    updateSettings,
    updateDraft,
    syncMetaFromCurrentChat,
    addEntry,
    updateEntryText,
    addMarkToEntry,
    removeMarkFromEntry,
    toggleEntryJoin,
    moveEntry,
    removeEntry,
    clearEntries
  };

  }

  /* ===== src/core/fonts.js ===== */
  {
  const { host, doc, onCleanup } = Memo.env;

  const LS_CUSTOM_FONTS_KEY = 'memo_excerpt_custom_fonts_v1';
  const IDB_NAME = 'memo-excerpt-fonts-db';
  const IDB_STORE = 'fonts';

  const BUILTIN_FONTS = [
    {
      id: 'st-inherit',
      name: '跟随酒馆字体',
      stack: 'var(--mainFontFamily, "Noto Serif SC", "PingFang SC", serif)',
      url: ''
    },
    {
      id: 'noto-serif',
      name: '思源宋体',
      stack: '"Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", serif',
      url: 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;600;700&display=swap'
    },
    {
      id: 'lxgw-wenkai',
      name: '霞鹜文楷',
      stack: '"LXGW WenKai", "Kaiti SC", "STKaiti", serif',
      url: 'https://cdn.jsdelivr.net/npm/lxgw-wenkai-webfont@1.7.0/style.css'
    },
    {
      id: 'noto-sans',
      name: '思源黑体',
      stack: '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
      url: 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&display=swap'
    },
    {
      id: 'system-modern',
      name: '现代系统黑体',
      stack: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
      url: ''
    },
    {
      id: 'system-kaiti',
      name: '传统楷体',
      stack: '"Kaiti SC", "STKaiti", "KaiTi", "BiauKai", serif',
      url: ''
    },
    {
      id: 'system-fangsong',
      name: '传统仿宋',
      stack: '"FangSong", "STFangsong", "仿宋", serif',
      url: ''
    }
  ];

  const LATIN_FONTS = [
    { id: 'none', name: '不单独指定', stack: '' },
    { id: 'georgia', name: 'Georgia 衬线', stack: 'Georgia, "Times New Roman"' },
    { id: 'garamond', name: 'EB Garamond', stack: '"EB Garamond", Garamond, Georgia', url: 'https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,600;1,400&display=swap' },
    { id: 'inter', name: 'Inter 无衬线', stack: '"Inter", -apple-system, sans-serif', url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap' },
    { id: 'mono', name: '打字机等宽', stack: '"JetBrains Mono", "SFMono-Regular", Consolas, monospace' }
  ];

  const loadedLinks = new Set();
  const injectedFontNodes = [];
  const customFonts = loadCustomFontMeta(); // [{ id, name, type: 'url'|'file', url?, family }]
  const fileFontDataUrlCache = new Map();

  function loadCustomFontMeta() {
    try {
      const raw = host.localStorage.getItem(LS_CUSTOM_FONTS_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (_) {}
    return [];
  }

  function saveCustomFontMeta() {
    try { host.localStorage.setItem(LS_CUSTOM_FONTS_KEY, JSON.stringify(customFonts)); } catch (_) {}
  }

  function openFontDB() {
    return new Promise((resolve, reject) => {
      try {
        const req = host.indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      } catch (e) {
        reject(e);
      }
    });
  }

  async function saveFontBinary(id, dataUrl) {
    const db = await openFontDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dataUrl, id);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }

  async function loadFontBinary(id) {
    if (fileFontDataUrlCache.has(id)) return fileFontDataUrlCache.get(id);
    const db = await openFontDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => {
        db.close();
        const val = req.result || '';
        if (val) fileFontDataUrlCache.set(id, val);
        resolve(val);
      };
      req.onerror = () => { db.close(); reject(req.error); };
    });
  }

  async function deleteFontBinary(id) {
    fileFontDataUrlCache.delete(id);
    try {
      const db = await openFontDB();
      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(id);
        tx.oncomplete = tx.onerror = () => { db.close(); resolve(); };
      });
    } catch (_) {}
  }

  function ensureStylesheet(url) {
    if (!url || loadedLinks.has(url)) return;
    loadedLinks.add(url);
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    link.setAttribute('data-memo-font', '1');
    doc.head.appendChild(link);
    injectedFontNodes.push(link);
  }

  function ensureFontFaceStyle(family, dataUrl) {
    const key = 'face:' + family;
    if (loadedLinks.has(key) || !dataUrl) return;
    loadedLinks.add(key);
    const style = doc.createElement('style');
    style.setAttribute('data-memo-font', family);
    style.textContent = `@font-face { font-family: ${JSON.stringify(family)}; src: url("${dataUrl}"); font-display: swap; }`;
    doc.head.appendChild(style);
    injectedFontNodes.push(style);
  }

  function getAllBodyFonts() {
    return [
      ...BUILTIN_FONTS,
      ...customFonts.map((f) => ({
        id: f.id,
        name: f.name + ' (自装)',
        stack: `${JSON.stringify(f.family)}, serif`,
        url: f.url || '',
        isCustom: true,
        type: f.type
      }))
    ];
  }

  async function ensureFontLoaded(fontId) {
    const all = [...getAllBodyFonts(), ...LATIN_FONTS];
    const item = all.find((f) => f.id === fontId);
    if (!item) return;
    if (item.url) {
      ensureStylesheet(item.url);
    } else if (item.isCustom && item.type === 'file') {
      const cf = customFonts.find((c) => c.id === fontId);
      if (cf) {
        const dataUrl = await loadFontBinary(cf.id).catch(() => '');
        if (dataUrl) ensureFontFaceStyle(cf.family, dataUrl);
      }
    }
  }

  function resolveFontStack(bodyId, latinId) {
    const all = getAllBodyFonts();
    const body = all.find((f) => f.id === bodyId) || BUILTIN_FONTS[1];
    const latin = LATIN_FONTS.find((f) => f.id === latinId);
    if (latin && latin.stack) {
      return `${latin.stack}, ${body.stack}`;
    }
    return body.stack;
  }

  async function addFontFromUrl(rawInput, customName) {
    const trimmed = String(rawInput || '').trim();
    if (!trimmed) throw new Error('请输入字体链接或 @import 代码');
    // Extract URL from @import url('...') or <link href="...">
    let url = trimmed;
    const mUrl = /url\(["']?([^"')]+)["']?\)/i.exec(trimmed) || /href=["']([^"']+)["']/i.exec(trimmed);
    if (mUrl) url = mUrl[1];
    if (!/^https?:\/\//i.test(url)) throw new Error('链接必须以 http:// 或 https:// 开头');

    const isDirectFont = /\.(ttf|otf|woff2?|eot)(\?.*)?$/i.test(url);
    const id = 'cf_' + Date.now().toString(36);
    let family = customName?.trim() || '';

    if (isDirectFont) {
      if (!family) family = 'MemoFont_' + id;
      const style = doc.createElement('style');
      style.setAttribute('data-memo-font', family);
      style.textContent = `@font-face { font-family: ${JSON.stringify(family)}; src: url(${JSON.stringify(url)}); font-display: swap; }`;
      doc.head.appendChild(style);
      injectedFontNodes.push(style);
      customFonts.push({ id, name: customName?.trim() || family, type: 'url', url: '', family, directUrl: url });
    } else {
      ensureStylesheet(url);
      // Guess family name from Google Fonts ?family=Name
      const fm = /[?&]family=([^:&]+)/i.exec(url);
      if (!family) family = fm ? decodeURIComponent(fm[1].replace(/\+/g, ' ')) : 'CustomFont';
      customFonts.push({ id, name: customName?.trim() || family, type: 'url', url, family });
    }
    saveCustomFontMeta();
    return id;
  }

  async function addFontFromFile(file) {
    if (!file) throw new Error('未选择字体文件');
    const name = file.name.replace(/\.(ttf|otf|woff2?|eot)$/i, '');
    const id = 'cf_' + Date.now().toString(36);
    const family = 'MemoLocal_' + id;
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new host.FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('读取字体文件失败'));
      reader.readAsDataURL(file);
    });
    await saveFontBinary(id, dataUrl);
    fileFontDataUrlCache.set(id, dataUrl);
    ensureFontFaceStyle(family, dataUrl);
    customFonts.push({ id, name, type: 'file', family });
    saveCustomFontMeta();
    return id;
  }

  async function removeCustomFont(id) {
    const idx = customFonts.findIndex((f) => f.id === id);
    if (idx < 0) return;
    const [removed] = customFonts.splice(idx, 1);
    saveCustomFontMeta();
    if (removed.type === 'file') {
      await deleteFontBinary(id);
    }
  }

  async function getInlineFontCssForExport() {
    const rules = [];
    for (const cf of customFonts) {
      if (cf.type === 'file') {
        const dataUrl = await loadFontBinary(cf.id).catch(() => '');
        if (dataUrl) {
          rules.push(`@font-face{font-family:${JSON.stringify(cf.family)};src:url("${dataUrl}");}`);
        }
      }
    }
    return rules.join('\n');
  }

  onCleanup(() => {
    while (injectedFontNodes.length) {
      const n = injectedFontNodes.pop();
      try { n.remove(); } catch (_) {}
    }
    loadedLinks.clear();
  });

  Memo.fonts = {
    BUILTIN_FONTS,
    LATIN_FONTS,
    getAllBodyFonts,
    ensureFontLoaded,
    resolveFontStack,
    addFontFromUrl,
    addFontFromFile,
    removeCustomFont,
    getInlineFontCssForExport
  };

  }

  /* ===== src/core/typography.js ===== */
  {
  const { escapeHtml } = Memo.env;

  // Cute inline pixel-art SVG badges for privacy name replacement
  const PIXEL_ICONS = {
    cat: {
      label: '像素小猫',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#4a3f35" d="M2 1h1v2H2zm7 0h1v2H9zM1 3h10v6H1zm1 6h8v1H2z"/><path fill="#f7e8d8" d="M2 3h8v5H2z"/><path fill="#3a2f2a" d="M4 5h1v1H4zm3 0h1v1H7z"/><path fill="#e79aa6" d="M5 6h2v1H5z"/></svg>`
    },
    dog: {
      label: '像素小狗',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#6d4c3d" d="M1 3h2v4H1zm8 0h2v4H9zM3 2h6v8H3z"/><path fill="#f3d9b1" d="M3 3h6v6H3z"/><path fill="#2d241f" d="M4 5h1v1H4zm3 0h1v1H7zm1 2H4v1h4z"/></svg>`
    },
    bunny: {
      label: '像素小兔',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#7c6d74" d="M3 0h2v4H3zm4 0h2v4H7zM2 4h8v6H2z"/><path fill="#fff8f5" d="M3 5h6v4H3zM4 1h1v3H4zm3 0h1v3H7z"/><path fill="#d97b93" d="M5 7h2v1H5z"/><path fill="#3d3439" d="M4 6h1v1H4zm3 0h1v1H7z"/></svg>`
    },
    seal: {
      label: '糯米海豹',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#5c6b73" d="M2 4h8v5H2zM3 3h6v1H3zM1 7h10v2H1z"/><path fill="#f2f6f8" d="M3 4h6v4H3z"/><path fill="#253237" d="M4 5h1v1H4zm3 0h1v1H7zm1 1.5H4v1h4z"/></svg>`
    },
    bear: {
      label: '焦糖小熊',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#6b4423" d="M1 2h2v2H1zm8 0h2v2H9zM2 3h8v7H2z"/><path fill="#c68b59" d="M3 4h6v5H3z"/><path fill="#f0d2b6" d="M4 6h4v2H4z"/><path fill="#2d1e12" d="M4 5h1v1H4zm3 0h1v1H7zM5 6h2v1H5z"/></svg>`
    },
    star: {
      label: '像素星星',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#8c6d1f" d="M5 1h2v3H5zM1 4h10v2H1zM3 6h6v2H3zM2 8h3v3H2zm5 0h3v3H7z"/><path fill="#f6d55c" d="M5 2h2v3H5zM2 5h8v1H2zM4 6h4v2H4zM3 8h2v2H3zm4 0h2v2H7z"/></svg>`
    },
    flower: {
      label: '像素小花',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#d87093" d="M4 1h4v3H4zM4 8h4v3H4zM1 4h3v4H1zM8 4h3v4H8z"/><path fill="#f7d154" d="M4 4h4v4H4z"/></svg>`
    }
  };

  function collectMaskTerms(settings, draft) {
    const terms = [];
    if (settings.maskChar && draft.author?.trim()) terms.push(draft.author.trim());
    if (settings.maskUser && draft.userName?.trim()) terms.push(draft.userName.trim());
    if (settings.maskExtraWords?.trim()) {
      const extras = settings.maskExtraWords.split(/[\n,，、]+/).map((s) => s.trim()).filter(Boolean);
      terms.push(...extras);
    }
    // Sort longest first so compound names match before substrings
    return [...new Set(terms)].sort((a, b) => b.length - a.length);
  }

  function renderMaskReplacement(matchedText, settings) {
    const style = settings.maskStyle || 'black';
    if (style === 'black') {
      return `<span class="memo-mask memo-mask-black" aria-label="已打码">${escapeHtml(matchedText)}</span>`;
    }
    if (style === 'symbol') {
      const len = Math.max(2, Math.min(6, Array.from(matchedText).length));
      return `<span class="memo-mask memo-mask-symbol">${'█'.repeat(len)}</span>`;
    }
    if (style === 'custom') {
      const rep = settings.maskCustomText?.trim() || '某人';
      return `<span class="memo-mask memo-mask-custom">${escapeHtml(rep)}</span>`;
    }
    if (style === 'pixel') {
      const icon = PIXEL_ICONS[settings.maskPixelKind] || PIXEL_ICONS.cat;
      return `<span class="memo-mask memo-mask-pixel" title="${icon.label}">${icon.svg}</span>`;
    }
    return escapeHtml(matchedText);
  }

  function applyMaskingToText(plainText, terms, settings) {
    if (!terms.length || !plainText) return escapeHtml(plainText);
    const escapedTerms = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const re = new RegExp(`(${escapedTerms.join('|')})`, 'g');
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(plainText)) !== null) {
      if (m.index > last) out += escapeHtml(plainText.slice(last, m.index));
      out += renderMaskReplacement(m[1], settings);
      last = m.index + m[1].length;
    }
    if (last < plainText.length) out += escapeHtml(plainText.slice(last));
    return out;
  }

  // Transform inline markdown (*italic*, ~~strike~~) and quotes (「…」『…』“…”"…") on plain text segment
  function formatInlineSegment(raw, terms, settings) {
    // Tokenize in order: strike -> italic -> quotes -> plain text with masking
    const tokens = [];
    const patterns = [];
    if (settings.keepStrike) patterns.push({ type: 'strike', re: /~~([^~\n]+?)~~/ });
    if (settings.keepItalic) patterns.push({ type: 'italic', re: /(?<!\*)\*([^*\n]+?)\*(?!\*)/ });
    if (settings.quoteHighlight) patterns.push({ type: 'quote', re: /(「[^」\n]*」|『[^』\n]*』|“[^”\n]*”|"[^"\n]*")/ });

    if (!patterns.length) {
      return applyMaskingToText(raw, terms, settings);
    }

    const combined = new RegExp(patterns.map((p) => `(${p.re.source})`).join('|'), 'g');
    let out = '';
    let last = 0;
    let m;
    while ((m = combined.exec(raw)) !== null) {
      if (m.index > last) {
        out += applyMaskingToText(raw.slice(last, m.index), terms, settings);
      }
      const full = m[0];
      if (settings.keepStrike && full.startsWith('~~') && full.endsWith('~~')) {
        out += `<del class="memo-strike">${applyMaskingToText(full.slice(2, -2), terms, settings)}</del>`;
      } else if (settings.keepItalic && full.startsWith('*') && full.endsWith('*')) {
        out += `<em class="memo-italic">${applyMaskingToText(full.slice(1, -1), terms, settings)}</em>`;
      } else if (settings.quoteHighlight) {
        out += `<span class="memo-quote">${applyMaskingToText(full, terms, settings)}</span>`;
      } else {
        out += applyMaskingToText(full, terms, settings);
      }
      last = m.index + full.length;
    }
    if (last < raw.length) {
      out += applyMaskingToText(raw.slice(last), terms, settings);
    }
    return out;
  }

  // Render an entry's text with user secondary marks (highlight/underline/circle/accent) + inline formatting + masking
  function renderEntryParagraphsHtml(entry, settings, draft) {
    const text = String(entry.text || '');
    const terms = collectMaskTerms(settings, draft);
    const marks = (entry.marks || []).slice().sort((a, b) => a.start - b.start);

    // Split text into slices by mark boundaries first, then split by newlines into paragraphs
    const slices = [];
    let pos = 0;
    for (const mk of marks) {
      const s = Math.max(pos, Math.min(text.length, mk.start));
      const e = Math.max(s, Math.min(text.length, mk.end));
      if (s > pos) slices.push({ text: text.slice(pos, s), mark: null });
      if (e > s) slices.push({ text: text.slice(s, e), mark: mk });
      pos = e;
    }
    if (pos < text.length) slices.push({ text: text.slice(pos), mark: null });

    // Rebuild into paragraph HTML arrays
    const paragraphs = [[]];
    for (const sl of slices) {
      const parts = sl.text.split(/\r?\n/);
      parts.forEach((part, idx) => {
        if (idx > 0) paragraphs.push([]);
        if (!part) return;
        const inner = formatInlineSegment(part, terms, settings);
        if (sl.mark) {
          const styleAttr = sl.mark.color ? ` style="--memo-mark-color:${escapeHtml(sl.mark.color)}"` : '';
          paragraphs[paragraphs.length - 1].push(
            `<span class="memo-mark memo-mark-${escapeHtml(sl.mark.kind)}" data-mark-id="${escapeHtml(sl.mark.id)}"${styleAttr}>${inner}</span>`
          );
        } else {
          paragraphs[paragraphs.length - 1].push(inner);
        }
      });
    }

    return paragraphs
      .filter((p) => p.length > 0)
      .map((p) => `<p class="memo-p">${p.join('')}</p>`)
      .join('');
  }

  // Split text into sentences for the `read` plugin tap-sentence selector
  function splitIntoSentences(text) {
    const clean = String(text || '').replace(/\r\n/g, '\n');
    const paragraphs = clean.split(/\n+/).map((p) => p.trim()).filter(Boolean);
    const sentences = [];
    let idx = 0;
    for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
      const p = paragraphs[pIdx];
      // Split by Chinese/English sentence endings while keeping closing quotes/brackets attached
      const regex = /[^。！？!?…\n]+(?:[。！？!?…]+[」』”"’）)]*|$)/g;
      let m;
      let matchedAny = false;
      while ((m = regex.exec(p)) !== null) {
        const seg = m[0].trim();
        if (seg) {
          matchedAny = true;
          sentences.push({ index: idx++, pIdx, text: seg });
        }
      }
      if (!matchedAny && p) {
        sentences.push({ index: idx++, pIdx, text: p });
      }
    }
    return sentences;
  }

  Memo.typography = {
    PIXEL_ICONS,
    collectMaskTerms,
    applyMaskingToText,
    renderEntryParagraphsHtml,
    splitIntoSentences
  };

  }

  /* ===== src/core/papers.js ===== */
  {
  const { doc } = Memo.env;

  const PAPER_PRESETS = [
    { id: 'auto', name: '跟随模板', bg: null },
    { id: 'none', name: '纯净无纹', bg: null },
    { id: 'xuan', name: '宣纸云纤维', bg: '#f8f4ea' },
    { id: 'cream', name: '暖米细纹', bg: '#faf4e6' },
    { id: 'kraft', name: '牛皮纸', bg: '#e8d7bc' },
    { id: 'linen', name: '亚麻布纹', bg: '#f4efe6' },
    { id: 'watercolor', name: '水彩冷压', bg: '#f7f6f2' },
    { id: 'dark', name: '暗夜砂砾', bg: '#181a1c' }
  ];

  const tileCache = new Map();

  function seededRandom(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function generatePaperTile(kind) {
    if (!kind || kind === 'none' || kind === 'auto') return '';
    if (tileCache.has(kind)) return tileCache.get(kind);

    const size = 256;
    const c = doc.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const rand = seededRandom(
      kind.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17)
    );

    // 1. Subtle grain
    const img = g.createImageData(size, size);
    const data = img.data;
    const isDark = kind === 'dark';
    for (let i = 0; i < data.length; i += 4) {
      const n = (rand() - 0.5) * (kind === 'kraft' ? 46 : kind === 'watercolor' ? 38 : 26);
      const base = isDark ? 255 : 90;
      data[i] = base;
      data[i + 1] = isDark ? 255 : 78;
      data[i + 2] = isDark ? 255 : 64;
      data[i + 3] = Math.max(0, Math.min(48, Math.abs(n)));
    }
    g.putImageData(img, 0, 0);

    // 2. Kind-specific organic fibers or weave
    if (kind === 'xuan' || kind === 'kraft') {
      const fibers = kind === 'xuan' ? 55 : 80;
      for (let i = 0; i < fibers; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const len = 6 + rand() * 20;
        const ang = rand() * Math.PI * 2;
        g.strokeStyle = kind === 'xuan'
          ? `rgba(140, 125, 102, ${(0.06 + rand() * 0.1).toFixed(3)})`
          : `rgba(98, 68, 38, ${(0.08 + rand() * 0.12).toFixed(3)})`;
        g.lineWidth = 0.6 + rand() * 0.8;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(
          x + Math.cos(ang + 0.3) * len * 0.5,
          y + Math.sin(ang + 0.3) * len * 0.5,
          x + Math.cos(ang) * len,
          y + Math.sin(ang) * len
        );
        g.stroke();
      }
    } else if (kind === 'linen') {
      // Short broken weave strokes (prevents Moire patterns when scaled)
      g.strokeStyle = 'rgba(120, 108, 92, 0.08)';
      g.lineWidth = 1;
      for (let y = 0; y < size; y += 4) {
        for (let x = 0; x < size; x += 14) {
          const ox = (y % 8 === 0) ? 0 : 7;
          g.beginPath();
          g.moveTo(x + ox, y);
          g.lineTo(x + ox + 8, y);
          g.stroke();
        }
      }
      for (let x = 0; x < size; x += 4) {
        for (let y = 0; y < size; y += 14) {
          const oy = (x % 8 === 0) ? 0 : 7;
          g.beginPath();
          g.moveTo(x, y + oy);
          g.lineTo(x, y + oy + 8);
          g.stroke();
        }
      }
    } else if (kind === 'watercolor') {
      // Soft cloud mottling
      for (let i = 0; i < 24; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 18 + rand() * 44;
        const grad = g.createRadialGradient(x, y, 2, x, y, r);
        grad.addColorStop(0, 'rgba(130, 120, 108, 0.07)');
        grad.addColorStop(1, 'rgba(130, 120, 108, 0)');
        g.fillStyle = grad;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }

    const url = c.toDataURL('image/png');
    c.width = c.height = 1;
    tileCache.set(kind, url);
    return url;
  }

  Memo.papers = {
    PAPER_PRESETS,
    generatePaperTile
  };

  }

  /* ===== src/templates/base-css.js ===== */
  {
  // Unified base CSS shared by ALL built-in & imported .memo-card templates
  const CARD_BASE_CSS = `
.memo-card {
  --memo-bg: #faf4e6;
  --memo-ink: #2b2621;
  --memo-muted: #786f64;
  --memo-accent: #8c5a3c;
  --memo-quote: #9e4f2e;
  --memo-rule: rgba(43, 38, 33, 0.16);
  --memo-font-body: "Noto Serif SC", "Songti SC", serif;
  --memo-font-title: var(--memo-font-body);
  --memo-font-size: 18px;
  --memo-line-height: 1.85;
  --memo-letter-spacing: 0.04em;
  --memo-pad-x: 36px;
  --memo-pad-y: 42px;
  --memo-radius: 6px;
  --memo-paper-opacity: 0.28;
  --memo-card-width: 420px;

  position: relative;
  box-sizing: border-box;
  width: var(--memo-card-width);
  max-width: 100%;
  background-color: var(--memo-bg);
  color: var(--memo-ink);
  font-family: var(--memo-font-body);
  font-size: var(--memo-font-size);
  line-height: var(--memo-line-height);
  letter-spacing: var(--memo-letter-spacing);
  border-radius: var(--memo-radius);
  overflow: hidden;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  line-break: strict;
  word-break: normal;
  overflow-wrap: break-word;
  hanging-punctuation: first allow-end last;
}

.memo-card *, .memo-card *::before, .memo-card *::after {
  box-sizing: border-box;
}

.memo-card.memo-transparent {
  background-color: transparent !important;
}

.memo-card.memo-transparent .memo-paper-layer {
  opacity: 0 !important;
}

.memo-paper-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-repeat: repeat;
  background-size: 256px 256px;
  opacity: var(--memo-paper-opacity);
  z-index: 0;
}

.memo-fx-layer,
.memo-deco-layer,
.memo-sticker-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.memo-fx-layer { z-index: 1; }
.memo-deco-layer { z-index: 2; }
.memo-sticker-layer { z-index: 5; }

.memo-inner {
  position: relative;
  z-index: 3;
  padding: var(--memo-pad-y) var(--memo-pad-x);
  display: flex;
  flex-direction: column;
  min-height: inherit;
}

/* Header */
.memo-header {
  margin-bottom: 22px;
}

.memo-header:empty,
.memo-header.is-empty {
  display: none;
}

.memo-eyebrow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.68em;
  color: var(--memo-muted);
  letter-spacing: 0.12em;
  margin-bottom: 10px;
}

.memo-eyebrow:empty {
  display: none;
}

.memo-title {
  margin: 0;
  font-family: var(--memo-font-title);
  font-size: 1.38em;
  font-weight: 700;
  line-height: 1.4;
  color: var(--memo-ink);
  letter-spacing: 0.06em;
}

/* Optional slots (used by Phase 2 social/app templates) */
.memo-media-slot:empty,
.memo-social-slot:empty {
  display: none;
}

/* Body */
.memo-body {
  flex: 1 1 auto;
}

.memo-entry + .memo-entry {
  margin-top: 1.1em;
}

.memo-p {
  margin: 0 0 0.85em 0;
  text-align: justify;
  text-justify: inter-ideograph;
}

.memo-p:last-child {
  margin-bottom: 0;
}

.memo-entry-divider {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin: 1.15em 0;
  color: var(--memo-muted);
  font-size: 0.72em;
  opacity: 0.65;
}

.memo-entry-divider::before,
.memo-entry-divider::after {
  content: "";
  flex: 0 1 42px;
  height: 1px;
  background: var(--memo-rule);
}

/* Inline typography */
.memo-italic {
  font-style: italic;
  opacity: 0.92;
}

.memo-strike {
  text-decoration: line-through;
  text-decoration-thickness: 1.5px;
  opacity: 0.68;
}

.memo-quote {
  color: var(--memo-quote);
}

/* Privacy masking */
.memo-mask-black {
  display: inline-block;
  background: currentColor;
  color: transparent !important;
  border-radius: 3px;
  padding: 0 0.18em;
  line-height: 1.15;
  vertical-align: baseline;
  user-select: none;
}

.memo-mask-symbol {
  letter-spacing: -0.05em;
  opacity: 0.88;
}

.memo-mask-custom {
  color: var(--memo-accent);
  font-weight: 600;
}

.memo-mask-pixel {
  display: inline-flex;
  align-items: center;
  vertical-align: -0.18em;
  margin: 0 0.08em;
}

.memo-pixel-icon {
  width: 1.15em;
  height: 1.15em;
  image-rendering: pixelated;
  display: inline-block;
}

/* Secondary inline marks */
.memo-mark {
  border-radius: 2px;
  padding: 0 0.08em;
}

.memo-mark-highlight {
  background: var(--memo-mark-color, rgba(244, 206, 98, 0.42));
}

.memo-mark-underline {
  text-decoration: underline;
  text-decoration-color: var(--memo-mark-color, var(--memo-accent));
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
}

.memo-mark-circle {
  border: 1.5px solid var(--memo-mark-color, var(--memo-accent));
  border-radius: 999px;
  padding: 0.02em 0.35em;
  margin: 0 0.06em;
}

.memo-mark-accent {
  color: var(--memo-mark-color, var(--memo-accent));
  font-weight: 600;
}

/* Footer */
.memo-footer {
  margin-top: 28px;
  padding-top: 14px;
  border-top: 1px solid var(--memo-rule);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.72em;
  color: var(--memo-muted);
}

.memo-footer.is-empty {
  display: none;
}

.memo-author-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.memo-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  object-fit: cover;
  flex: 0 0 auto;
  border: 1px solid var(--memo-rule);
}

.memo-author-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.memo-author {
  font-weight: 600;
  color: var(--memo-ink);
  opacity: 0.88;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.memo-date {
  font-size: 0.88em;
  opacity: 0.78;
}

.memo-page-num {
  font-size: 0.9em;
  letter-spacing: 0.14em;
  opacity: 0.75;
  flex: 0 0 auto;
}

.memo-watermark {
  font-size: 0.78em;
  letter-spacing: 0.16em;
  opacity: 0.45;
  text-transform: uppercase;
  flex: 0 0 auto;
}

/* Vertical writing mode */
.memo-card.memo-vertical {
  width: auto;
  min-width: 360px;
  max-width: 960px;
}

.memo-card.memo-vertical .memo-inner {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  min-height: 460px;
  max-height: 620px;
  gap: 20px;
}

.memo-card.memo-vertical .memo-header {
  margin-bottom: 0;
  margin-left: 16px;
}

.memo-card.memo-vertical .memo-p {
  margin: 0 0 0 0.85em;
}

.memo-card.memo-vertical .memo-footer {
  margin-top: 0;
  padding-top: 0;
  padding-right: 14px;
  border-top: 0;
  border-right: 1px solid var(--memo-rule);
}
`;

  Memo.baseCss = CARD_BASE_CSS;

  }

  /* ===== src/templates/builtin-templates.js ===== */
  {
  // 16 Phase-1 Built-in Unified CSS Templates (Paper & Books + Minimalist Cards)
  const BUILTIN_TEMPLATES = [
    /* ================= 纸页与书籍 (9) ================= */
    {
      id: 'print-novel',
      name: '小说章页',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'cream',
      previewColors: ['#faf3e4', '#28251f', '#8a6d4b'],
      css: `
.memo-card.memo-tpl-print-novel {
  --memo-bg: #faf3e4;
  --memo-ink: #28251f;
  --memo-muted: #7c7160;
  --memo-accent: #8a6d4b;
  --memo-quote: #7d4e2d;
  --memo-rule: rgba(40, 37, 31, 0.16);
  --memo-pad-x: 38px;
  --memo-pad-y: 44px;
}
.memo-card.memo-tpl-print-novel .memo-eyebrow {
  padding-bottom: 8px;
  border-bottom: 1px solid var(--memo-rule);
  margin-bottom: 18px;
}
.memo-card.memo-tpl-print-novel .memo-title {
  text-align: center;
  margin-bottom: 8px;
  font-size: 1.32em;
}
.memo-card.memo-tpl-print-novel .memo-p {
  text-indent: 2em;
}
`
    },
    {
      id: 'print-essay',
      name: '散文内页',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'xuan',
      previewColors: ['#faf7ef', '#2d2a24', '#6d665a'],
      css: `
.memo-card.memo-tpl-print-essay {
  --memo-bg: #faf7ef;
  --memo-ink: #2d2a24;
  --memo-muted: #82796c;
  --memo-accent: #6d665a;
  --memo-quote: #8b5a3c;
  --memo-pad-x: 44px;
  --memo-pad-y: 52px;
}
.memo-card.memo-tpl-print-essay .memo-header {
  text-align: left;
  margin-bottom: 26px;
}
.memo-card.memo-tpl-print-essay .memo-title {
  font-weight: 600;
  font-size: 1.25em;
  letter-spacing: 0.1em;
}
.memo-card.memo-tpl-print-essay .memo-footer {
  border-top: 0;
  justify-content: flex-end;
  padding-top: 8px;
}
.memo-card.memo-tpl-print-essay .memo-avatar { display: none; }
`
    },
    {
      id: 'print-classics',
      name: '译著书页',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'cream',
      previewColors: ['#f8f3e9', '#2b2723', '#60594d'],
      css: `
.memo-card.memo-tpl-print-classics {
  --memo-bg: #f8f3e9;
  --memo-ink: #2b2723;
  --memo-muted: #70685b;
  --memo-accent: #60594d;
  --memo-quote: #734c33;
  --memo-rule: rgba(43, 39, 35, 0.22);
  --memo-pad-x: 40px;
  --memo-pad-y: 46px;
}
.memo-card.memo-tpl-print-classics .memo-inner::before {
  content: "";
  display: block;
  height: 3px;
  border-top: 1px solid var(--memo-rule);
  border-bottom: 1px solid var(--memo-rule);
  margin-bottom: 22px;
}
.memo-card.memo-tpl-print-classics .memo-title {
  text-align: center;
  font-size: 1.28em;
  letter-spacing: 0.14em;
}
.memo-card.memo-tpl-print-classics .memo-footer {
  border-top: 3px double var(--memo-rule);
}
`
    },
    {
      id: 'fold-mail',
      name: '折痕来信',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'xuan',
      previewColors: ['#faf7f4', '#24211e', '#8e7f75'],
      css: `
.memo-card.memo-tpl-fold-mail {
  --memo-bg: #faf7f4;
  --memo-ink: #24211e;
  --memo-muted: #7c716a;
  --memo-accent: #8e7f75;
  --memo-quote: #7c4d3a;
  --memo-pad-x: 40px;
  --memo-pad-y: 46px;
}
.memo-card.memo-tpl-fold-mail .memo-fx-layer {
  background:
    linear-gradient(180deg, transparent 32.5%, rgba(0,0,0,0.045) 33.2%, rgba(255,255,255,0.45) 33.8%, transparent 35%),
    linear-gradient(180deg, transparent 66%, rgba(0,0,0,0.045) 66.7%, rgba(255,255,255,0.45) 67.3%, transparent 68.5%);
}
.memo-card.memo-tpl-fold-mail .memo-eyebrow {
  justify-content: flex-end;
  font-style: italic;
}
.memo-card.memo-tpl-fold-mail .memo-footer {
  border-top: 1px dashed var(--memo-rule);
}
`
    },
    {
      id: 'mountain-mail',
      name: '山印信笺',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'xuan',
      previewColors: ['#faf9f6', '#211f1e', '#b24a3e'],
      css: `
.memo-card.memo-tpl-mountain-mail {
  --memo-bg: #faf9f6;
  --memo-ink: #211f1e;
  --memo-muted: #7a746e;
  --memo-accent: #b24a3e;
  --memo-quote: #9c4237;
  --memo-pad-x: 40px;
  --memo-pad-y: 48px;
}
.memo-card.memo-tpl-mountain-mail .memo-deco-layer {
  background: radial-gradient(ellipse 90% 35% at 50% 105%, rgba(120, 134, 140, 0.14), transparent 72%);
}
.memo-card.memo-tpl-mountain-mail .memo-inner::after {
  content: "拾";
  position: absolute;
  top: 22px;
  right: 24px;
  width: 24px;
  height: 24px;
  border: 1.5px solid var(--memo-accent);
  color: var(--memo-accent);
  font-size: 12px;
  line-height: 21px;
  text-align: center;
  border-radius: 3px;
  opacity: 0.72;
}
.memo-card.memo-tpl-mountain-mail .memo-footer {
  border-top: 0;
}
`
    },
    {
      id: 'blue-chapter',
      name: '湖蓝章页',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'watercolor',
      previewColors: ['#f8fafb', '#1c242b', '#5d8299'],
      css: `
.memo-card.memo-tpl-blue-chapter {
  --memo-bg: #f8fafb;
  --memo-ink: #1c242b;
  --memo-muted: #6c808f;
  --memo-accent: #5d8299;
  --memo-quote: #396885;
  --memo-rule: rgba(93, 130, 153, 0.25);
  --memo-pad-x: 38px;
  --memo-pad-y: 44px;
}
.memo-card.memo-tpl-blue-chapter .memo-deco-layer {
  border-top: 5px solid var(--memo-accent);
}
.memo-card.memo-tpl-blue-chapter .memo-title {
  color: var(--memo-accent);
  border-left: 3px solid var(--memo-accent);
  padding-left: 12px;
  font-size: 1.24em;
}
`
    },
    {
      id: 'letter-lined',
      name: '横线手札',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'cream',
      previewColors: ['#faf5e9', '#40382f', '#a65a4c'],
      css: `
.memo-card.memo-tpl-letter-lined {
  --memo-bg: #faf5e9;
  --memo-ink: #40382f;
  --memo-muted: #8a7c6d;
  --memo-accent: #a65a4c;
  --memo-quote: #9c4d3f;
  --memo-pad-x: 44px;
  --memo-pad-y: 42px;
}
.memo-card.memo-tpl-letter-lined .memo-deco-layer {
  border-left: 1.5px solid rgba(166, 90, 76, 0.28);
  left: 28px;
}
.memo-card.memo-tpl-letter-lined .memo-body {
  background-image: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent calc(1.85em - 1px),
    rgba(64, 56, 47, 0.11) calc(1.85em - 1px),
    rgba(64, 56, 47, 0.11) 1.85em
  );
  background-position: 0 0.25em;
}
`
    },
    {
      id: 'folio-side',
      name: '侧题书页',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'linen',
      previewColors: ['#f9f6ee', '#35312c', '#88735b'],
      css: `
.memo-card.memo-tpl-folio-side {
  --memo-bg: #f9f6ee;
  --memo-ink: #35312c;
  --memo-muted: #88735b;
  --memo-accent: #88735b;
  --memo-quote: #7d5336;
  --memo-pad-x: 34px;
  --memo-pad-y: 40px;
}
.memo-card.memo-tpl-folio-side:not(.memo-vertical) .memo-inner {
  display: grid;
  grid-template-columns: 54px 1fr;
  grid-template-rows: auto 1fr auto;
  column-gap: 20px;
}
.memo-card.memo-tpl-folio-side:not(.memo-vertical) .memo-header {
  grid-column: 1;
  grid-row: 1 / 4;
  writing-mode: vertical-rl;
  border-right: 1px solid var(--memo-rule);
  padding-right: 12px;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.memo-card.memo-tpl-folio-side:not(.memo-vertical) .memo-body {
  grid-column: 2;
  grid-row: 1 / 3;
}
.memo-card.memo-tpl-folio-side:not(.memo-vertical) .memo-footer {
  grid-column: 2;
  grid-row: 3;
}
`
    },
    {
      id: 'slant-chapter',
      name: '斜章扉页',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'cream',
      previewColors: ['#fbf5ec', '#241f1a', '#7c6f60'],
      css: `
.memo-card.memo-tpl-slant-chapter {
  --memo-bg: #fbf5ec;
  --memo-ink: #241f1a;
  --memo-muted: #7c6f60;
  --memo-accent: #60584e;
  --memo-quote: #8f4f32;
  --memo-pad-x: 40px;
  --memo-pad-y: 50px;
}
.memo-card.memo-tpl-slant-chapter .memo-deco-layer::before {
  content: "";
  position: absolute;
  top: -20px;
  right: 26px;
  width: 1px;
  height: 110px;
  background: var(--memo-rule);
  transform: rotate(22deg);
}
.memo-card.memo-tpl-slant-chapter .memo-title {
  font-size: 1.45em;
  font-style: italic;
  letter-spacing: 0.08em;
}
`
    },

    /* ================= 简约书摘卡 (7) ================= */
    {
      id: 'classic-card',
      name: '经典留白',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'none',
      previewColors: ['#ffffff', '#222222', '#c07a56'],
      css: `
.memo-card.memo-tpl-classic-card {
  --memo-bg: #ffffff;
  --memo-ink: #222222;
  --memo-muted: #8a8a8a;
  --memo-accent: #c07a56;
  --memo-quote: #b05c38;
  --memo-rule: rgba(0, 0, 0, 0.08);
  --memo-radius: 16px;
  --memo-pad-x: 34px;
  --memo-pad-y: 38px;
}
.memo-card.memo-tpl-classic-card .memo-body::before {
  content: "“";
  display: block;
  font-family: Georgia, serif;
  font-size: 3.4em;
  line-height: 0.6;
  color: var(--memo-accent);
  opacity: 0.35;
  margin-bottom: 10px;
}
`
    },
    {
      id: 'cinema-frame',
      name: '影帧字幕',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'dark',
      previewColors: ['#111214', '#ece8df', '#d9b574'],
      css: `
.memo-card.memo-tpl-cinema-frame {
  --memo-bg: #111214;
  --memo-ink: #ece8df;
  --memo-muted: #938e84;
  --memo-accent: #d9b574;
  --memo-quote: #f2cf8d;
  --memo-rule: rgba(236, 232, 223, 0.14);
  --memo-radius: 4px;
  --memo-pad-x: 36px;
  --memo-pad-y: 52px;
}
.memo-card.memo-tpl-cinema-frame .memo-deco-layer {
  border-top: 22px solid #050506;
  border-bottom: 22px solid #050506;
}
.memo-card.memo-tpl-cinema-frame .memo-p {
  text-align: center;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.65);
}
.memo-card.memo-tpl-cinema-frame .memo-title {
  text-align: center;
  color: var(--memo-accent);
  font-size: 1.12em;
  letter-spacing: 0.2em;
}
.memo-card.memo-tpl-cinema-frame .memo-footer {
  border-top: 0;
  justify-content: center;
}
`
    },
    {
      id: 'vintage-tape',
      name: '复古磁带',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'kraft',
      previewColors: ['#f3ead8', '#2a241f', '#d95d39'],
      css: `
.memo-card.memo-tpl-vintage-tape {
  --memo-bg: #f3ead8;
  --memo-ink: #2a241f;
  --memo-muted: #766a5e;
  --memo-accent: #d95d39;
  --memo-quote: #c24b29;
  --memo-rule: rgba(42, 36, 31, 0.18);
  --memo-radius: 14px;
  --memo-pad-x: 32px;
  --memo-pad-y: 36px;
}
.memo-card.memo-tpl-vintage-tape .memo-deco-layer {
  border: 10px solid #2c2a29;
  border-radius: 14px;
}
.memo-card.memo-tpl-vintage-tape .memo-inner::before {
  content: "SIDE A · 90 MIN";
  display: block;
  background: var(--memo-accent);
  color: #fff8ef;
  font-family: "JetBrains Mono", monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  padding: 5px 12px;
  border-radius: 4px;
  margin-bottom: 18px;
}
`
    },
    {
      id: 'daily-calendar',
      name: '单页日历',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'cream',
      previewColors: ['#fcfaf5', '#22201e', '#c94038'],
      css: `
.memo-card.memo-tpl-daily-calendar {
  --memo-bg: #fcfaf5;
  --memo-ink: #22201e;
  --memo-muted: #7f776e;
  --memo-accent: #c94038;
  --memo-quote: #b83830;
  --memo-rule: rgba(34, 32, 30, 0.14);
  --memo-radius: 10px;
  --memo-pad-x: 34px;
  --memo-pad-y: 38px;
}
.memo-card.memo-tpl-daily-calendar .memo-deco-layer {
  border-top: 12px solid var(--memo-accent);
}
.memo-card.memo-tpl-daily-calendar .memo-eyebrow {
  color: var(--memo-accent);
  font-weight: 700;
  border-bottom: 1.5px solid var(--memo-accent);
  padding-bottom: 8px;
  margin-bottom: 16px;
}
`
    },
    {
      id: 'poem-vertical',
      name: '诗笺乌丝栏',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'xuan',
      defaultOrientation: 'vertical',
      previewColors: ['#f7f1e3', '#27221d', '#a83e36'],
      css: `
.memo-card.memo-tpl-poem-vertical {
  --memo-bg: #f7f1e3;
  --memo-ink: #27221d;
  --memo-muted: #7d6f5e;
  --memo-accent: #a83e36;
  --memo-quote: #9a372f;
  --memo-rule: rgba(168, 62, 54, 0.34);
  --memo-pad-x: 36px;
  --memo-pad-y: 38px;
}
.memo-card.memo-tpl-poem-vertical .memo-deco-layer {
  inset: 14px;
  border: 2px solid var(--memo-rule);
  outline: 1px solid var(--memo-rule);
  outline-offset: 4px;
}
`
    },
    {
      id: 'tide-silhouette',
      name: '潮汐剪影',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'dark',
      previewColors: ['#1b2224', '#e0e0d6', '#8cdecd'],
      css: `
.memo-card.memo-tpl-tide-silhouette {
  --memo-bg: #1b2224;
  --memo-ink: #e0e0d6;
  --memo-muted: #8ea0a3;
  --memo-accent: #8cdecd;
  --memo-quote: #9cead9;
  --memo-rule: rgba(140, 222, 205, 0.22);
  --memo-radius: 12px;
  --memo-pad-x: 38px;
  --memo-pad-y: 44px;
}
.memo-card.memo-tpl-tide-silhouette .memo-deco-layer {
  background:
    radial-gradient(circle at 85% 15%, rgba(140, 222, 205, 0.16), transparent 48%),
    radial-gradient(circle at 12% 92%, rgba(84, 152, 168, 0.18), transparent 52%);
}
.memo-card.memo-tpl-tide-silhouette .memo-title {
  color: var(--memo-accent);
}
`
    },
    {
      id: 'minimal-polaroid',
      name: '拍立得相纸',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'none',
      previewColors: ['#fefefe', '#2e2e2e', '#6f7d8c'],
      css: `
.memo-card.memo-tpl-minimal-polaroid {
  --memo-bg: #fefefe;
  --memo-ink: #2e2e2e;
  --memo-muted: #868e96;
  --memo-accent: #6f7d8c;
  --memo-quote: #526478;
  --memo-rule: rgba(0, 0, 0, 0.08);
  --memo-radius: 4px;
  --memo-pad-x: 24px;
  --memo-pad-y: 24px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.14);
}
.memo-card.memo-tpl-minimal-polaroid .memo-body {
  background: #f5f3ef;
  padding: 28px 24px;
  border-radius: 2px;
  box-shadow: inset 0 1px 4px rgba(0, 0, 0, 0.06);
}
.memo-card.memo-tpl-minimal-polaroid .memo-footer {
  border-top: 0;
  padding-top: 22px;
  padding-bottom: 10px;
}
`
    }
  ];

  const TEMPLATE_CATEGORIES = [
    { id: 'paper', label: '纸页与书籍' },
    { id: 'card', label: '简约书摘卡' }
  ];

  function getTemplateById(id) {
    return BUILTIN_TEMPLATES.find((t) => t.id === id) || BUILTIN_TEMPLATES[0];
  }

  function getAllTemplatesCss() {
    return BUILTIN_TEMPLATES.map((t) => t.css).join('\n');
  }

  Memo.templates = {
    BUILTIN_TEMPLATES,
    TEMPLATE_CATEGORIES,
    getTemplateById,
    getAllTemplatesCss
  };

  }

  /* ===== src/templates/renderer.js ===== */
  {
  const { escapeHtml, getCurrentChatMeta } = Memo.env;
  const { renderEntryParagraphsHtml, applyMaskingToText, collectMaskTerms } = Memo.typography;
  const { getTemplateById } = Memo.templates;
  const { resolveFontStack } = Memo.fonts;
  const { generatePaperTile } = Memo.papers;

  const CN_NUMS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  function toChineseNum(n) {
    if (n <= 10) return CN_NUMS[n] || String(n);
    if (n < 20) return '十' + (n % 10 ? CN_NUMS[n % 10] : '');
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    return (CN_NUMS[tens] || tens) + '十' + (ones ? CN_NUMS[ones] : '');
  }

  function resolveAvatarUrl(settings) {
    if (!settings.showAvatar || settings.avatarSource === 'none') return '';
    if (settings.avatarSource === 'custom' && settings.customAvatarData) {
      return settings.customAvatarData;
    }
    const meta = getCurrentChatMeta();
    return settings.avatarSource === 'user' ? meta.userAvatar : meta.charAvatar;
  }

  // Split entries into pages for paged mode (approximate char budget per page based on fontSize & pageHeight)
  function paginateEntries(entries, settings) {
    if (settings.pageMode !== 'paged' || entries.length === 0) {
      return [entries];
    }
    const usableW = Math.max(200, (settings.cardWidth || 420) - 80);
    const fontSize = Math.max(12, settings.fontSize || 18);
    const charsPerLine = Math.max(10, Math.floor(usableW / (fontSize * (1 + (settings.letterSpacing || 0.04)))));
    const linePx = fontSize * (settings.lineHeight || 1.85);
    const usableH = Math.max(240, (settings.pageHeight || 560) - 170);
    const linesPerPage = Math.max(5, Math.floor(usableH / linePx));
    const budget = Math.max(60, Math.floor(charsPerLine * linesPerPage * 0.88));

    const pages = [];
    let current = [];
    let used = 0;

    for (const ent of entries) {
      const paras = String(ent.text || '').split(/\r?\n/);
      // If a single entry fits, push it; otherwise split by paragraphs
      const entCost = paras.reduce((s, p) => s + Math.max(charsPerLine, p.length + charsPerLine * 0.4), 0);
      if (current.length > 0 && used + entCost > budget) {
        pages.push(current);
        current = [];
        used = 0;
      }
      if (entCost <= budget) {
        current.push(ent);
        used += entCost;
      } else {
        // Split large entry by paragraph chunks
        let buf = [];
        let bufCost = 0;
        for (const p of paras) {
          const c = Math.max(charsPerLine, p.length + charsPerLine * 0.4);
          if (buf.length > 0 && used + bufCost + c > budget) {
            current.push({ ...ent, text: buf.join('\n'), marks: [] });
            pages.push(current);
            current = [];
            used = 0;
            buf = [p];
            bufCost = c;
          } else {
            buf.push(p);
            bufCost += c;
          }
        }
        if (buf.length) {
          current.push({ ...ent, text: buf.join('\n'), marks: [] });
          used += bufCost;
        }
      }
    }
    if (current.length) pages.push(current);
    return pages.length ? pages : [entries];
  }

  function buildCardInlineVars(settings, tpl) {
    const vars = [];
    const bodyFont = resolveFontStack(settings.fontBody, settings.fontLatin);
    vars.push(`--memo-font-body:${bodyFont}`);
    if (settings.fontTitle && settings.fontTitle !== 'inherit') {
      vars.push(`--memo-font-title:${resolveFontStack(settings.fontTitle, settings.fontLatin)}`);
    }
    vars.push(`--memo-font-size:${settings.fontSize || 18}px`);
    vars.push(`--memo-line-height:${settings.lineHeight || 1.85}`);
    vars.push(`--memo-letter-spacing:${settings.letterSpacing ?? 0.04}em`);
    vars.push(`--memo-card-width:${settings.cardWidth || 420}px`);
    vars.push(`--memo-paper-opacity:${((settings.paperStrength ?? 28) / 100).toFixed(2)}`);

    if (settings.paperTint === 'custom' && settings.paperCustomColor) {
      vars.push(`--memo-bg:${settings.paperCustomColor}`);
    }
    if (settings.inkColor && settings.inkColor !== 'auto') {
      vars.push(`--memo-ink:${settings.inkColor}`);
    }
    if (settings.accentColor && settings.accentColor !== 'auto') {
      vars.push(`--memo-accent:${settings.accentColor}`);
    }
    if (settings.quoteColor && settings.quoteColor !== 'auto') {
      vars.push(`--memo-quote:${settings.quoteColor}`);
    }
    if (settings.pageMode === 'paged') {
      vars.push(`min-height:${settings.pageHeight || 560}px`);
    }
    return vars.join(';');
  }

  function renderCardsHtml(settings, draft) {
    const tpl = getTemplateById(settings.templateId);
    const pages = paginateEntries(draft.entries || [], settings);
    const total = pages.length;
    const terms = collectMaskTerms(settings, draft);

    const paperKind = settings.paperTexture === 'auto'
      ? (tpl.defaultPaper || 'none')
      : settings.paperTexture;
    const paperTileUrl = generatePaperTile(paperKind);
    const paperStyle = paperTileUrl ? ` style="background-image:url('${paperTileUrl}')"` : '';

    const isVertical = settings.orientation === 'vertical';
    const cardClasses = [
      'memo-card',
      `memo-tpl-${tpl.id}`,
      isVertical ? 'memo-vertical' : '',
      settings.transparentBg ? 'memo-transparent' : ''
    ].filter(Boolean).join(' ');

    const cardStyle = buildCardInlineVars(settings, tpl);
    const avatarUrl = resolveAvatarUrl(settings);

    const bookText = draft.bookName?.trim() ? `《${escapeHtml(draft.bookName.trim())}》` : '';
    const chapterText = draft.chapter?.trim() ? escapeHtml(draft.chapter.trim()) : '';
    const titleText = (settings.showTitle && draft.title?.trim()) ? escapeHtml(draft.title.trim()) : '';
    const hasHeader = Boolean(bookText || chapterText || titleText);

    const authorHtml = draft.author?.trim()
      ? applyMaskingToText(draft.author.trim(), terms, settings)
      : '';
    const dateHtml = (settings.showDate && draft.date?.trim()) ? escapeHtml(draft.date.trim()) : '';
    const watermarkHtml = (settings.showWatermark && settings.watermarkText?.trim())
      ? escapeHtml(settings.watermarkText.trim())
      : '';

    return pages.map((pageEntries, idx) => {
      const isLast = idx === total - 1;
      const bodyHtml = pageEntries.length
        ? pageEntries.map((ent, eIdx) => {
            const divider = eIdx > 0 && ent.join === 'divider'
              ? '<div class="memo-entry-divider"><span>✦</span></div>'
              : '';
            return `${divider}<div class="memo-entry" data-entry-id="${escapeHtml(ent.id)}">${renderEntryParagraphsHtml(ent, settings, draft)}</div>`;
          }).join('')
        : '<div class="memo-entry"><p class="memo-p" style="opacity:0.45">暂无摘录文字。可在聊天中划选文字、使用翻页阅读「点句连选」，或在下方直接输入。</p></div>';

      const showMetaThisPage = settings.showMeta && isLast;
      const pageNumHtml = total > 1 ? `<div class="memo-page-num">${toChineseNum(idx + 1)} / ${toChineseNum(total)}</div>` : '';
      const hasFooter = Boolean((showMetaThisPage && (authorHtml || dateHtml || avatarUrl)) || pageNumHtml || watermarkHtml);

      return `<article class="${cardClasses}" data-template="${escapeHtml(tpl.id)}" data-page-index="${idx}" style="${cardStyle}">
  <div class="memo-paper-layer"${paperStyle}></div>
  <div class="memo-fx-layer"></div>
  <div class="memo-deco-layer"></div>
  <div class="memo-inner">
    <header class="memo-header${hasHeader ? '' : ' is-empty'}">
      ${(bookText || chapterText) ? `<div class="memo-eyebrow"><span class="memo-book">${bookText}</span><span class="memo-chapter">${chapterText}</span></div>` : ''}
      ${titleText ? `<h1 class="memo-title">${titleText}</h1>` : ''}
    </header>
    <div class="memo-media-slot"></div>
    <main class="memo-body">${bodyHtml}</main>
    <div class="memo-social-slot"></div>
    <footer class="memo-footer${hasFooter ? '' : ' is-empty'}">
      ${showMetaThisPage && (authorHtml || dateHtml || avatarUrl) ? `<div class="memo-author-wrap">
        ${avatarUrl ? `<img class="memo-avatar" src="${escapeHtml(avatarUrl)}" crossorigin="anonymous" alt="" />` : ''}
        <div class="memo-author-text">
          ${authorHtml ? `<span class="memo-author">${authorHtml}</span>` : ''}
          ${dateHtml ? `<span class="memo-date">${dateHtml}</span>` : ''}
        </div>
      </div>` : '<div></div>'}
      ${pageNumHtml}
      ${watermarkHtml ? `<div class="memo-watermark">${watermarkHtml}</div>` : ''}
    </footer>
  </div>
  <div class="memo-sticker-layer"></div>
</article>`;
    });
  }

  Memo.renderer = {
    renderCardsHtml,
    paginateEntries
  };

  }

  /* ===== src/export/exporter.js ===== */
  {
  const { host, doc, toast } = Memo.env;

  const MAX_CANVAS_SIDE = 15000;
  const MAX_CANVAS_AREA = 15000000;

  async function imageUrlToDataUrl(url) {
    if (!url || url.startsWith('data:')) return url;
    try {
      const res = await host.fetch(url, { credentials: 'same-origin' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const blob = await res.blob();
      return await new Promise((resolve, reject) => {
        const reader = new host.FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('readAsDataURL failed'));
        reader.readAsDataURL(blob);
      });
    } catch (_) {
      // Fallback via Image + Canvas
      return await new Promise((resolve) => {
        const img = new host.Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const c = doc.createElement('canvas');
            c.width = img.naturalWidth || 128;
            c.height = img.naturalHeight || 128;
            c.getContext('2d').drawImage(img, 0, 0);
            const data = c.toDataURL('image/png');
            c.width = c.height = 1;
            resolve(data);
          } catch (_) {
            resolve('');
          }
        };
        img.onerror = () => resolve('');
        img.src = url;
      });
    }
  }

  function computeSafeScale(w, h, requested) {
    const req = Math.max(1, Math.min(3, Number(requested) || 2));
    const s = Math.min(
      req,
      MAX_CANVAS_SIDE / Math.max(1, w),
      MAX_CANVAS_SIDE / Math.max(1, h),
      Math.sqrt(MAX_CANVAS_AREA / Math.max(1, w * h))
    );
    return {
      scale: Math.max(0.5, s),
      reduced: s < req - 0.01
    };
  }

  async function renderCardElementToBlob(cardEl, options = {}) {
    if (doc.fonts && doc.fonts.ready) {
      try { await doc.fonts.ready; } catch (_) {}
    }

    const rect = cardEl.getBoundingClientRect();
    const width = Math.max(1, Math.ceil(cardEl.offsetWidth || rect.width));
    const height = Math.max(1, Math.ceil(cardEl.offsetHeight || rect.height));
    const { scale, reduced } = computeSafeScale(width, height, options.quality || 2);

    const clone = cardEl.cloneNode(true);
    clone.style.margin = '0';
    clone.style.width = width + 'px';
    clone.style.minHeight = height + 'px';

    // Inline all <img> elements inside clone so SVG foreignObject is self-contained & untainted
    const imgs = Array.from(clone.querySelectorAll('img'));
    await Promise.all(imgs.map(async (img) => {
      const src = img.getAttribute('src');
      if (!src || src.startsWith('data:')) return;
      const dataUrl = await imageUrlToDataUrl(src);
      if (dataUrl) {
        img.setAttribute('src', dataUrl);
      } else {
        img.remove();
      }
    }));

    // Resolve inherited ST font family so foreignObject sees the exact font
    let rootFontVar = '';
    try {
      const mainFont = host.getComputedStyle(doc.documentElement).getPropertyValue('--mainFontFamily').trim();
      if (mainFont) rootFontVar = `:root{--mainFontFamily:${mainFont};}`;
    } catch (_) {}

    const localFontCss = await Memo.fonts.getInlineFontCssForExport().catch(() => '');
    const allCss = [
      rootFontVar,
      localFontCss,
      Memo.baseCss,
      Memo.templates.getAllTemplatesCss(),
      options.extraCss || ''
    ].join('\n');

    const wrapper = doc.createElementNS('http://www.w3.org/1999/xhtml', 'div');
    wrapper.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    wrapper.style.cssText = `margin:0;padding:0;width:${width}px;height:${height}px;overflow:hidden;background:transparent;`;

    const styleEl = doc.createElementNS('http://www.w3.org/1999/xhtml', 'style');
    styleEl.textContent = allCss;
    wrapper.appendChild(styleEl);
    wrapper.appendChild(clone);

    const xhtml = new host.XMLSerializer().serializeToString(wrapper);
    const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><foreignObject x="0" y="0" width="100%" height="100%">${xhtml}</foreignObject></svg>`;
    const svgDataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);

    const img = await new Promise((resolve, reject) => {
      const image = new host.Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('SVG 渲染失败，请检查是否有无法跨域的图片资源'));
      image.src = svgDataUrl;
    });

    const canvas = doc.createElement('canvas');
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

    let blob;
    try {
      blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('PNG 编码失败，请降低清晰度后重试'))),
          'image/png'
        );
      });
    } finally {
      canvas.width = canvas.height = 1;
    }

    return {
      blob,
      width: Math.ceil(width * scale),
      height: Math.ceil(height * scale),
      reduced
    };
  }

  function triggerAnchorDownload(blobUrl, filename) {
    // Must mount real <a> onto host document.body so TT Tavern capture listener sees it as event.target
    const a = doc.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    doc.body.appendChild(a);
    try {
      a.click();
    } finally {
      a.remove();
    }
  }

  function openLongPressViewer(blobUrl, filename) {
    const old = doc.getElementById('memo-image-viewer-modal');
    if (old) old.remove();

    const overlay = doc.createElement('div');
    overlay.id = 'memo-image-viewer-modal';
    overlay.style.cssText = [
      'position:fixed !important', 'inset:0 !important', 'width:100vw !important', 'height:100dvh !important',
      'z-index:2147483647', 'background:rgba(12,14,18,0.88)', 'backdrop-filter:blur(8px)',
      'display:flex', 'flex-direction:column', 'align-items:center', 'justify-content:center',
      'padding:max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom)) 16px',
      'box-sizing:border-box'
    ].join(';');

    const bar = doc.createElement('div');
    bar.style.cssText = 'width:min(92vw,520px);display:flex;align-items:center;justify-content:space-between;gap:12px;color:#fff;margin-bottom:10px;font-size:13px;';
    bar.innerHTML = `<span>长按下方图片即可保存 · ${Memo.env.escapeHtml(filename)}</span>`;

    const closeBtn = doc.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '关闭';
    closeBtn.style.cssText = 'background:rgba(255,255,255,0.16);color:#fff;border:0;border-radius:8px;padding:6px 14px;cursor:pointer;font-size:13px;';
    closeBtn.onclick = () => overlay.remove();
    bar.appendChild(closeBtn);

    const scroll = doc.createElement('div');
    scroll.style.cssText = 'width:min(92vw,520px);max-height:78dvh;overflow:auto;border-radius:10px;background:rgba(255,255,255,0.04);';

    const img = doc.createElement('img');
    img.src = blobUrl;
    img.alt = filename;
    img.style.cssText = 'display:block;width:100%;height:auto;-webkit-touch-callout:default !important;-webkit-user-select:auto !important;user-select:auto !important;';
    scroll.appendChild(img);

    overlay.appendChild(bar);
    overlay.appendChild(scroll);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });
    doc.body.appendChild(overlay);
  }

  async function copyBlobToClipboard(blob) {
    if (!host.navigator?.clipboard?.write || typeof host.ClipboardItem === 'undefined') {
      throw new Error('当前浏览器不支持直接复制图片，请使用下载或长按保存');
    }
    await host.navigator.clipboard.write([new host.ClipboardItem({ 'image/png': blob })]);
  }

  function sanitizeFilename(name) {
    const cleaned = String(name || '').replace(/[<>:"/\\|?*\x00-\x1F]/g, '_').trim().slice(0, 64);
    return cleaned || 'Memo书摘';
  }

  // Phase-5 hook placeholder for 酒馆匣 (cone97218-alt/pic) direct push
  async function pushBlobToSTVault(_blob, _meta) {
    toast('酒馆匣直推接口将在联动阶段接入，当前已先为您生成图片', 'info');
    return false;
  }

  Memo.exporter = {
    renderCardElementToBlob,
    triggerAnchorDownload,
    openLongPressViewer,
    copyBlobToClipboard,
    sanitizeFilename,
    pushBlobToSTVault
  };

  }

  /* ===== src/selection/picker.js ===== */
  {
  const { host, doc, listen, onCleanup, toast, escapeHtml, isReadPluginActive } = Memo.env;

  /* =========================================================
   * 1. Normal Chat Mode: Floating Selection Bubble (ShadowDOM)
   * ========================================================= */
  let bubbleHost = null;
  let bubbleShadow = null;
  let selectionTimer = null;
  let undoTimer = null;
  let currentSelectionText = '';
  let currentSourceMes = null;
  let lastAddedEntryId = '';
  let isTouchPointer = false;

  function ensureBubble() {
    if (bubbleHost && bubbleHost.isConnected) return;
    bubbleHost = doc.createElement('div');
    bubbleHost.id = 'memo-selection-bubble-host';
    bubbleHost.style.cssText = 'position:fixed;z-index:2147483645;display:none;pointer-events:auto;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation;';
    bubbleShadow = bubbleHost.attachShadow({ mode: 'open' });
    bubbleShadow.innerHTML = `
      <style>
        :host { all: initial; }
        .pill {
          display: flex;
          align-items: center;
          gap: 2px;
          padding: 3px;
          border-radius: 999px;
          background: rgba(24, 26, 31, 0.94);
          border: 1px solid rgba(255, 255, 255, 0.14);
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.34);
          backdrop-filter: blur(10px);
          font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
        }
        button {
          appearance: none;
          border: 0;
          background: transparent;
          color: #f4f1ea;
          font-size: 13px;
          font-weight: 500;
          padding: 6px 12px;
          border-radius: 999px;
          cursor: pointer;
          white-space: nowrap;
          line-height: 1.2;
        }
        button:hover, button:active {
          background: rgba(255, 255, 255, 0.14);
        }
        #btn-add {
          color: #f5d393;
        }
        .sep {
          width: 1px;
          height: 14px;
          background: rgba(255, 255, 255, 0.16);
        }
      </style>
      <div class="pill">
        <button id="btn-add" type="button">+ 摘录</button>
        <span class="sep"></span>
        <button id="btn-open" type="button">打开书摘</button>
      </div>
    `;

    const preventLose = (e) => {
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
    };
    bubbleShadow.addEventListener('mousedown', preventLose);
    bubbleShadow.addEventListener('pointerdown', (e) => e.stopPropagation());
    bubbleShadow.addEventListener('contextmenu', (e) => e.preventDefault());

    bubbleShadow.getElementById('btn-add').addEventListener('click', (e) => {
      e.stopPropagation();
      clearTimeout(undoTimer);
      if (lastAddedEntryId) {
        Memo.store.removeEntry(lastAddedEntryId);
        lastAddedEntryId = '';
        hideBubble();
        toast('已撤销该条摘录', 'info');
        return;
      }
      if (!currentSelectionText) {
        hideBubble();
        return;
      }
      const sourceChar = currentSourceMes?.querySelector('.name_text')?.textContent?.trim() || '';
      const mesId = currentSourceMes?.getAttribute('mesid') || null;
      const ent = Memo.store.addEntry(currentSelectionText, { sourceChar, mesId });
      if (ent) {
        lastAddedEntryId = ent.id;
        currentSelectionText = '';
        bubbleShadow.getElementById('btn-add').textContent = '已收录 · 撤销';
        try { doc.getSelection()?.removeAllRanges(); } catch (_) {}
        undoTimer = setTimeout(hideBubble, 2800);
      }
    });

    bubbleShadow.getElementById('btn-open').addEventListener('click', (e) => {
      e.stopPropagation();
      if (currentSelectionText && !lastAddedEntryId) {
        const sourceChar = currentSourceMes?.querySelector('.name_text')?.textContent?.trim() || '';
        const mesId = currentSourceMes?.getAttribute('mesid') || null;
        Memo.store.addEntry(currentSelectionText, { sourceChar, mesId });
        try { doc.getSelection()?.removeAllRanges(); } catch (_) {}
      }
      hideBubble();
      Memo.editor.open();
    });

    doc.body.appendChild(bubbleHost);
  }

  function hideBubble() {
    clearTimeout(undoTimer);
    lastAddedEntryId = '';
    currentSelectionText = '';
    currentSourceMes = null;
    if (bubbleHost) bubbleHost.style.display = 'none';
  }

  function extractFormattedRangeText(range) {
    const frag = range.cloneContents();
    const div = doc.createElement('div');
    div.appendChild(frag);
    return extractProseWithMarkdown(div);
  }

  function checkSelection() {
    if (Memo.env.isDisposed() || Memo.editor.isOpen() || isSentencePickerOpen()) return;
    const sel = doc.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) {
      if (!lastAddedEntryId) hideBubble();
      return;
    }
    const range = sel.getRangeAt(0);
    const toEl = (n) => (n && n.nodeType === 1 ? n : n?.parentElement);
    const startMesText = toEl(range.startContainer)?.closest?.('#chat .mes_text');
    const endMesText = toEl(range.endContainer)?.closest?.('#chat .mes_text');
    if (!startMesText || startMesText !== endMesText) {
      hideBubble();
      return;
    }

    const text = extractFormattedRangeText(range);
    if (!text.trim()) {
      hideBubble();
      return;
    }

    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    ensureBubble();
    clearTimeout(undoTimer);
    lastAddedEntryId = '';
    currentSelectionText = text;
    currentSourceMes = startMesText.closest('.mes');

    const count = Memo.store.getDraft().entries.length;
    bubbleShadow.getElementById('btn-add').textContent = `+ 摘录 (${count + 1})`;
    bubbleHost.style.display = 'block';

    const box = bubbleHost.getBoundingClientRect();
    const vv = host.visualViewport;
    const vx = vv?.offsetLeft || 0;
    const vy = vv?.offsetTop || 0;
    const vw = vv?.width || host.innerWidth;
    const vh = vv?.height || host.innerHeight;

    // On touch devices, place BELOW selection to avoid native iOS/Android copy/search bar above
    let targetX = rect.left + rect.width / 2 - box.width / 2;
    let targetY;
    if (isTouchPointer) {
      const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
      const lastRect = rects[rects.length - 1] || rect;
      targetX = lastRect.left + lastRect.width / 2 - box.width / 2;
      targetY = lastRect.bottom + 20;
      if (targetY + box.height > vy + vh - 10) {
        targetY = Math.max(vy + 10, rect.top - box.height - 16);
      }
    } else {
      targetY = rect.bottom + box.height + 12 < vy + vh
        ? rect.bottom + 8
        : rect.top - box.height - 8;
    }

    bubbleHost.style.left = Math.max(vx + 8, Math.min(vx + vw - box.width - 8, targetX)) + 'px';
    bubbleHost.style.top = Math.max(vy + 8, Math.min(vy + vh - box.height - 8, targetY)) + 'px';
  }

  function queueCheckSelection() {
    clearTimeout(selectionTimer);
    selectionTimer = setTimeout(checkSelection, isTouchPointer ? 90 : 50);
  }

  /* =========================================================
   * 2. Prose Extractor (preserves *italic* and ~~strike~~)
   * ========================================================= */
  function extractProseWithMarkdown(rootEl) {
    const parts = [];
    const OMIT = 'script,style,noscript,template,button,input,textarea,select,svg,.mes_buttons,.mes_edit_buttons,.mes_reasoning,.mes_reasoning_details,.mes_edit_area,[hidden],[aria-hidden="true"]';
    const BLOCK = /^(p|div|li|blockquote|h[1-6]|section|article|tr)$/i;

    function pushNewline() {
      if (parts.length && !parts[parts.length - 1].endsWith('\n')) {
        parts.push('\n');
      }
    }

    function walk(node) {
      if (!node) return;
      if (node.nodeType === 3) {
        if (node.data) parts.push(node.data);
        return;
      }
      if (node.nodeType !== 1) return;
      if (node.matches && node.matches(OMIT)) return;
      const tag = node.tagName.toLowerCase();
      if (tag === 'br') {
        parts.push('\n');
        return;
      }
      if (tag === 'em' || tag === 'i') {
        const inner = node.textContent.trim();
        if (inner) parts.push('*' + inner + '*');
        return;
      }
      if (tag === 'del' || tag === 's' || tag === 'strike') {
        const inner = node.textContent.trim();
        if (inner) parts.push('~~' + inner + '~~');
        return;
      }
      const isBlock = BLOCK.test(tag);
      if (isBlock) pushNewline();
      for (const child of node.childNodes) walk(child);
      if (isBlock) pushNewline();
    }

    walk(rootEl);
    return parts
      .join('')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /* =========================================================
   * 3. Reading-Mode Exclusive: Tap-Sentence Range Picker
   * ========================================================= */
  let pickerOverlay = null;

  function isSentencePickerOpen() {
    return Boolean(pickerOverlay && pickerOverlay.isConnected);
  }

  function findBestVisibleMessage() {
    const chat = doc.getElementById('chat');
    if (!chat) return null;
    const messages = Array.from(chat.querySelectorAll('.mes')).filter((m) => m.querySelector('.mes_text'));
    if (!messages.length) return null;

    const cx = host.innerWidth / 2;
    const cy = host.innerHeight / 2;

    // Prefer message currently overlapping viewport center (works for both vertical scroll & horizontal paginated `read`)
    let best = null;
    let bestDist = Infinity;
    for (const m of messages) {
      const r = m.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.left <= cx && r.right >= cx && r.top <= cy && r.bottom >= cy) {
        return m;
      }
      const mx = (r.left + r.right) / 2;
      const my = (r.top + r.bottom) / 2;
      const d = Math.hypot(mx - cx, my - cy);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }
    return best || messages[messages.length - 1];
  }

  function closeSentencePicker() {
    if (pickerOverlay) {
      pickerOverlay.remove();
      pickerOverlay = null;
    }
  }

  function openSentencePicker(targetMesEl) {
    hideBubble();
    closeSentencePicker();

    const mesEl = targetMesEl || findBestVisibleMessage();
    if (!mesEl) {
      toast('当前聊天中没有可摘录的正文消息', 'warning');
      return;
    }

    const mesText = mesEl.querySelector('.mes_text');
    const rawProse = mesText ? extractProseWithMarkdown(mesText) : '';
    const sentences = Memo.typography.splitIntoSentences(rawProse);

    if (!sentences.length) {
      toast('该条消息没有可拆分的正文句子', 'warning');
      return;
    }

    const sourceChar = mesEl.querySelector('.name_text')?.textContent?.trim() || '';
    const mesId = mesEl.getAttribute('mesid') || null;
    const selectedIndices = new Set();
    let anchorStart = null;

    const overlay = doc.createElement('div');
    overlay.id = 'memo-sentence-picker';
    overlay.className = 'memo-picker-overlay';
    overlay.innerHTML = `
      <div class="memo-picker-sheet">
        <div class="memo-picker-head">
          <div class="memo-picker-title-wrap">
            <span class="memo-picker-title">点句连选</span>
            <span class="memo-picker-hint" id="memo-picker-hint">点第 1 句设开头，点第 2 句自动连选中间</span>
          </div>
          <button type="button" class="memo-icon-btn" id="memo-picker-close" aria-label="关闭">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="memo-picker-body" id="memo-picker-body"></div>
        <div class="memo-picker-foot">
          <div class="memo-picker-foot-left">
            <button type="button" class="memo-btn-ghost" id="memo-picker-all">全选</button>
            <button type="button" class="memo-btn-ghost" id="memo-picker-clear">重置</button>
            <span class="memo-picker-count" id="memo-picker-count">已选 0 句</span>
          </div>
          <div class="memo-picker-foot-right">
            <button type="button" class="memo-btn-secondary" id="memo-picker-add">+ 收进草稿</button>
            <button type="button" class="memo-btn-primary" id="memo-picker-go">立即出图</button>
          </div>
        </div>
      </div>
    `;

    const bodyEl = overlay.querySelector('#memo-picker-body');
    const countEl = overlay.querySelector('#memo-picker-count');
    const hintEl = overlay.querySelector('#memo-picker-hint');

    // Render grouped by paragraph
    const paraMap = new Map();
    for (const s of sentences) {
      if (!paraMap.has(s.pIdx)) paraMap.set(s.pIdx, []);
      paraMap.get(s.pIdx).push(s);
    }

    const chipEls = new Map();
    for (const [, pSentences] of paraMap) {
      const pWrap = doc.createElement('div');
      pWrap.className = 'memo-picker-para';
      for (const s of pSentences) {
        const chip = doc.createElement('span');
        chip.className = 'memo-sent-chip';
        chip.dataset.idx = String(s.index);
        chip.textContent = s.text;
        chip.addEventListener('click', () => handleSentenceTap(s.index));
        pWrap.appendChild(chip);
        chipEls.set(s.index, chip);
      }
      bodyEl.appendChild(pWrap);
    }

    function syncVisuals() {
      let charCount = 0;
      for (const s of sentences) {
        const chip = chipEls.get(s.index);
        if (!chip) continue;
        const isSel = selectedIndices.has(s.index);
        const isAnchor = anchorStart === s.index;
        chip.classList.toggle('is-selected', isSel);
        chip.classList.toggle('is-anchor', isAnchor);
        if (isSel) charCount += s.text.length;
      }
      countEl.textContent = `已选 ${selectedIndices.size} 句 · ${charCount} 字`;
      if (anchorStart !== null && selectedIndices.size === 1) {
        hintEl.textContent = '再点另一句即可连选中间全部，或直接点右下角出图';
      } else if (selectedIndices.size > 1) {
        hintEl.textContent = '可继续点选增删单句，进面板后也能微调首尾字词';
      } else {
        hintEl.textContent = '点第 1 句设开头，点第 2 句自动连选中间';
      }
    }

    function handleSentenceTap(idx) {
      if (anchorStart === null) {
        if (selectedIndices.has(idx)) {
          selectedIndices.delete(idx);
        } else {
          selectedIndices.add(idx);
          anchorStart = idx;
        }
      } else if (anchorStart === idx) {
        selectedIndices.delete(idx);
        anchorStart = null;
      } else {
        const lo = Math.min(anchorStart, idx);
        const hi = Math.max(anchorStart, idx);
        for (let i = lo; i <= hi; i++) selectedIndices.add(i);
        anchorStart = null;
      }
      syncVisuals();
    }

    function collectSelectedText() {
      const sorted = Array.from(selectedIndices).sort((a, b) => a - b);
      if (!sorted.length) return '';
      const out = [];
      let prevP = -1;
      for (const idx of sorted) {
        const s = sentences[idx];
        if (!s) continue;
        if (prevP !== -1 && s.pIdx !== prevP) {
          out.push('\n');
        }
        out.push(s.text);
        prevP = s.pIdx;
      }
      return out.join('').trim();
    }

    overlay.querySelector('#memo-picker-close').onclick = closeSentencePicker;
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeSentencePicker();
    });
    overlay.querySelector('#memo-picker-all').onclick = () => {
      sentences.forEach((s) => selectedIndices.add(s.index));
      anchorStart = null;
      syncVisuals();
    };
    overlay.querySelector('#memo-picker-clear').onclick = () => {
      selectedIndices.clear();
      anchorStart = null;
      syncVisuals();
    };
    overlay.querySelector('#memo-picker-add').onclick = () => {
      const txt = collectSelectedText();
      if (!txt) {
        toast('请先点击选择至少一句话', 'warning');
        return;
      }
      Memo.store.addEntry(txt, { sourceChar, mesId });
      toast('已收入书摘草稿箱', 'success');
      closeSentencePicker();
    };
    overlay.querySelector('#memo-picker-go').onclick = () => {
      const txt = collectSelectedText();
      if (!txt) {
        toast('请先点击选择至少一句话', 'warning');
        return;
      }
      Memo.store.addEntry(txt, { sourceChar, mesId });
      closeSentencePicker();
      Memo.editor.open();
    };

    doc.body.appendChild(overlay);
    // Sync reflow for reliable mobile WebView transition (no cross-iframe rAF)
    void overlay.offsetWidth;
    overlay.classList.add('is-open');
    pickerOverlay = overlay;
    syncVisuals();
  }

  /* =========================================================
   * 4. Init listeners & seamless `read` plugin bridge
   * ========================================================= */
  function initPicker() {
    listen(doc, 'pointerdown', (e) => {
      if (e.pointerType) isTouchPointer = e.pointerType !== 'mouse';
      if (bubbleHost && e.composedPath().includes(bubbleHost)) return;
      if (lastAddedEntryId) hideBubble();
    }, { capture: true, passive: true });

    listen(doc, 'selectionchange', queueCheckSelection);
    listen(doc, 'pointerup', queueCheckSelection, { passive: true });
    if (host.visualViewport) {
      listen(host.visualViewport, 'resize', queueCheckSelection);
      listen(host.visualViewport, 'scroll', queueCheckSelection);
    }

    // Bridge with cone97218-alt/read's existing rect-selector hook so it works out of the box!
    const prevRectHook = host.twtOpenRectSelector;
    host.twtOpenRectSelector = () => openSentencePicker();
    onCleanup(() => {
      if (host.twtOpenRectSelector && prevRectHook) {
        host.twtOpenRectSelector = prevRectHook;
      } else if (host.twtOpenRectSelector) {
        delete host.twtOpenRectSelector;
      }
    });

    // Watch `body.twt-excerpt-active`: if read's excerpt bar appears, inject a direct "Memo 点句连选" button into it
    const obs = new host.MutationObserver(() => {
      const bar = doc.getElementById('twt-excerpt-float-bar');
      if (bar && !bar.querySelector('#memo-read-bar-btn')) {
        const btn = doc.createElement('button');
        btn.id = 'memo-read-bar-btn';
        btn.type = 'button';
        btn.className = 'twt-excerpt-nav-btn';
        btn.textContent = '点句书摘';
        btn.style.cssText = 'padding:3px 9px;font-size:12px;margin:0 6px;border-radius:6px;background:rgba(245,211,147,0.22);color:#f5d393;border:1px solid rgba(245,211,147,0.45);cursor:pointer;';
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          openSentencePicker();
        });
        bar.insertBefore(btn, bar.querySelector('.twt-excerpt-close-btn') || null);
      }
    });
    if (doc.body) {
      obs.observe(doc.body, { childList: true, attributes: true, attributeFilter: ['class'] });
    }

    onCleanup(() => {
      clearTimeout(selectionTimer);
      clearTimeout(undoTimer);
      obs.disconnect();
      hideBubble();
      if (bubbleHost) bubbleHost.remove();
      closeSentencePicker();
    });
  }

  Memo.picker = {
    init: initPicker,
    openSentencePicker,
    closeSentencePicker,
    isSentencePickerOpen,
    hideBubble,
    isReadPluginActive
  };

  }

  /* ===== src/ui/editor-css.js ===== */
  {
  // Mobile-first, SmartTheme-adaptive Studio UI & Sentence Picker CSS
  const EDITOR_UI_CSS = `
/* ===== Fullscreen Studio Modal ===== */
#memo-studio-overlay {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100dvh !important;
  z-index: 2147483640 !important;
  display: flex;
  flex-direction: column;
  background: #17191e;
  background: rgb(from var(--SmartThemeChatTintColor, #17191e) r g b / 0.97);
  color: var(--SmartThemeBodyColor, #eceae4);
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
  opacity: 0;
  transition: opacity 0.16s ease;
  box-sizing: border-box;
  overflow: hidden;
  padding-top: env(safe-area-inset-top, 0px);
  padding-bottom: env(safe-area-inset-bottom, 0px);
}

#memo-studio-overlay.is-open {
  opacity: 1;
}

#memo-studio-overlay *, #memo-studio-overlay *::before, #memo-studio-overlay *::after {
  box-sizing: border-box;
}

/* Top bar - strict single-row no-wrap */
.memo-studio-top {
  flex: 0 0 auto;
  height: 50px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: nowrap;
  border-bottom: 1px solid rgba(128, 128, 128, 0.22);
  background: rgba(0, 0, 0, 0.14);
}

.memo-studio-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 0;
}

.memo-studio-brand-title {
  font-size: 15px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.memo-badge-pill {
  flex: 0 0 auto;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(212, 169, 106, 0.18);
  color: #e4ba7a;
  border: 1px solid rgba(212, 169, 106, 0.32);
  white-space: nowrap;
}

.memo-studio-top-actions {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
}

.memo-icon-btn,
.memo-btn-ghost,
.memo-btn-secondary,
.memo-btn-primary {
  appearance: none;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  white-space: nowrap;
  transition: opacity 0.15s, background 0.15s, transform 0.1s;
}

.memo-icon-btn {
  width: 34px;
  height: 34px;
  background: rgba(128, 128, 128, 0.14);
  color: inherit;
}

.memo-btn-ghost {
  padding: 6px 10px;
  background: transparent;
  color: inherit;
  opacity: 0.82;
}

.memo-btn-secondary {
  padding: 7px 12px;
  background: rgba(128, 128, 128, 0.2);
  color: inherit;
}

.memo-btn-primary {
  padding: 7px 14px;
  background: #c89152;
  color: #16120e;
  font-weight: 600;
}

.memo-btn-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* Main workspace: Mobile vertical split, Desktop horizontal split */
.memo-studio-main {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.memo-stage {
  flex: 1 1 52%;
  min-height: 0;
  overflow: auto;
  padding: 18px 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  background:
    radial-gradient(circle at 50% 0%, rgba(200, 145, 82, 0.08), transparent 60%),
    rgba(0, 0, 0, 0.18);
  -webkit-overflow-scrolling: touch;
}

.memo-stage-scale-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  transform-origin: top center;
}

.memo-card-shell {
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.32);
  border-radius: 6px;
}

/* Inline secondary mark bar (appears when user selects text inside preview card) */
.memo-mark-bar {
  position: sticky;
  bottom: 8px;
  z-index: 10;
  display: none;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(24, 26, 31, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
}

.memo-mark-bar.is-visible {
  display: inline-flex;
}

.memo-mark-bar button {
  appearance: none;
  border: 0;
  background: rgba(255, 255, 255, 0.1);
  color: #f3f1eb;
  font-size: 12px;
  padding: 4px 9px;
  border-radius: 999px;
  cursor: pointer;
}

/* Control drawer */
.memo-panel {
  flex: 0 0 46%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border-top: 1px solid rgba(128, 128, 128, 0.24);
  background: rgba(0, 0, 0, 0.12);
}

.memo-tabs {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 6px 8px;
  border-bottom: 1px solid rgba(128, 128, 128, 0.18);
  overflow-x: auto;
  scrollbar-width: none;
}

.memo-tabs::-webkit-scrollbar { display: none; }

.memo-tab-btn {
  flex: 1 0 auto;
  appearance: none;
  border: 0;
  background: transparent;
  color: inherit;
  opacity: 0.65;
  font-size: 13px;
  font-weight: 500;
  padding: 6px 10px;
  border-radius: 8px;
  cursor: pointer;
  white-space: nowrap;
}

.memo-tab-btn.is-active {
  opacity: 1;
  background: rgba(200, 145, 82, 0.2);
  color: #ecc488;
}

.memo-tab-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 12px 14px 20px;
  -webkit-overflow-scrolling: touch;
}

.memo-section-title {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.72;
  margin: 12px 0 8px;
  letter-spacing: 0.04em;
}

.memo-section-title:first-child {
  margin-top: 0;
}

/* Template Grid */
.memo-cat-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

.memo-chip {
  appearance: none;
  border: 1px solid rgba(128, 128, 128, 0.26);
  background: rgba(128, 128, 128, 0.08);
  color: inherit;
  font-size: 12px;
  padding: 5px 11px;
  border-radius: 999px;
  cursor: pointer;
}

.memo-chip.is-active {
  border-color: #c89152;
  background: rgba(200, 145, 82, 0.22);
  color: #f0ca8e;
}

.memo-tpl-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: 8px;
}

.memo-tpl-item {
  appearance: none;
  border: 1.5px solid rgba(128, 128, 128, 0.22);
  border-radius: 10px;
  padding: 8px 6px;
  background: rgba(128, 128, 128, 0.08);
  color: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  text-align: center;
}

.memo-tpl-item.is-active {
  border-color: #c89152;
  background: rgba(200, 145, 82, 0.16);
}

.memo-tpl-swatch {
  width: 100%;
  height: 36px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: 1px solid rgba(128, 128, 128, 0.22);
}

.memo-tpl-swatch i {
  display: block;
  width: 14px;
  height: 3px;
  border-radius: 2px;
}

/* Form controls */
.memo-field-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
  font-size: 13px;
}

.memo-field-row label {
  flex: 0 0 auto;
  opacity: 0.85;
}

.memo-input,
.memo-select,
.memo-textarea {
  width: 100%;
  background: rgba(128, 128, 128, 0.14);
  color: inherit;
  border: 1px solid rgba(128, 128, 128, 0.28);
  border-radius: 8px;
  padding: 7px 10px;
  font-size: 13px;
  font-family: inherit;
}

.memo-textarea {
  min-height: 74px;
  resize: vertical;
  line-height: 1.55;
}

.memo-range-wrap {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  gap: 8px;
}

.memo-range-wrap input[type="range"] {
  flex: 1 1 auto;
  accent-color: #c89152;
}

.memo-range-val {
  min-width: 42px;
  text-align: right;
  font-size: 12px;
  opacity: 0.78;
}

.memo-entry-card {
  border: 1px solid rgba(128, 128, 128, 0.22);
  border-radius: 10px;
  padding: 9px;
  margin-bottom: 10px;
  background: rgba(128, 128, 128, 0.06);
}

.memo-entry-card-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 6px;
  font-size: 12px;
  opacity: 0.8;
}

.memo-entry-card-actions {
  display: flex;
  gap: 4px;
}

.memo-mini-btn {
  appearance: none;
  border: 1px solid rgba(128, 128, 128, 0.26);
  background: rgba(128, 128, 128, 0.12);
  color: inherit;
  font-size: 11px;
  padding: 3px 7px;
  border-radius: 6px;
  cursor: pointer;
}

.memo-export-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 10px;
}

.memo-export-list {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.memo-export-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(128, 128, 128, 0.12);
  font-size: 12px;
}

/* Desktop side-by-side */
@media (min-width: 860px) {
  .memo-studio-main {
    flex-direction: row;
  }
  .memo-stage {
    flex: 1 1 auto;
    padding: 28px 24px;
  }
  .memo-panel {
    flex: 0 0 380px;
    border-top: 0;
    border-left: 1px solid rgba(128, 128, 128, 0.24);
  }
}

/* ===== Tap-Sentence Picker Modal (Reading Mode) ===== */
.memo-picker-overlay {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100dvh !important;
  z-index: 2147483644 !important;
  background: rgba(10, 12, 16, 0.72);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.16s ease;
  padding: env(safe-area-inset-top, 0px) 0 env(safe-area-inset-bottom, 0px);
  box-sizing: border-box;
}

.memo-picker-overlay.is-open {
  opacity: 1;
}

.memo-picker-sheet {
  width: min(100vw, 680px);
  max-height: 84dvh;
  display: flex;
  flex-direction: column;
  border-radius: 16px 16px 0 0;
  background: #1b1e24;
  background: rgb(from var(--SmartThemeChatTintColor, #1b1e24) r g b / 0.98);
  color: var(--SmartThemeBodyColor, #eceae4);
  border: 1px solid rgba(128, 128, 128, 0.24);
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
}

@media (min-width: 720px) {
  .memo-picker-overlay {
    align-items: center;
    padding: 20px;
  }
  .memo-picker-sheet {
    border-radius: 16px;
    max-height: 80dvh;
  }
}

.memo-picker-head {
  flex: 0 0 auto;
  padding: 12px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  border-bottom: 1px solid rgba(128, 128, 128, 0.2);
}

.memo-picker-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.memo-picker-title {
  font-size: 15px;
  font-weight: 700;
}

.memo-picker-hint {
  font-size: 12px;
  opacity: 0.72;
}

.memo-picker-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 16px;
  line-height: 1.9;
  font-size: 15px;
  -webkit-overflow-scrolling: touch;
}

.memo-picker-para {
  margin-bottom: 14px;
}

.memo-sent-chip {
  display: inline;
  padding: 2px 4px;
  margin: 0 1px;
  border-radius: 5px;
  cursor: pointer;
  transition: background 0.12s, color 0.12s;
  -webkit-tap-highlight-color: transparent;
}

.memo-sent-chip:hover {
  background: rgba(200, 145, 82, 0.14);
}

.memo-sent-chip.is-selected {
  background: rgba(200, 145, 82, 0.32);
  color: #fff6e5;
  box-shadow: inset 0 -1.5px 0 rgba(200, 145, 82, 0.7);
}

.memo-sent-chip.is-anchor {
  background: rgba(200, 145, 82, 0.52);
  outline: 1.5px solid #e4ba7a;
}

.memo-picker-foot {
  flex: 0 0 auto;
  padding: 10px 14px;
  border-top: 1px solid rgba(128, 128, 128, 0.2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.memo-picker-foot-left,
.memo-picker-foot-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.memo-picker-count {
  font-size: 12px;
  opacity: 0.76;
}
`;

  Memo.editorCss = EDITOR_UI_CSS;

  }

  /* ===== src/ui/editor.js ===== */
  {
  const { host, doc, onCleanup, toast, escapeHtml } = Memo.env;

  let overlayEl = null;
  let activeTab = 'templates';
  let activeCategory = 'all';
  let exportedFiles = []; // [{ name, url, blob }]
  let isExporting = false;
  let pendingMarkRange = null; // { entryId, start, end }

  function revokeExports() {
    while (exportedFiles.length) {
      const f = exportedFiles.pop();
      try { host.URL.revokeObjectURL(f.url); } catch (_) {}
    }
  }

  function isOpen() {
    return Boolean(overlayEl && overlayEl.isConnected);
  }

  function close() {
    revokeExports();
    if (overlayEl) {
      overlayEl.remove();
      overlayEl = null;
    }
  }

  function open(initialTab) {
    if (initialTab) activeTab = initialTab;
    Memo.store.syncMetaFromCurrentChat(false);
    if (isOpen()) {
      renderAll();
      return;
    }

    const s = Memo.store.getSettings();
    Memo.fonts.ensureFontLoaded(s.fontBody);
    if (s.fontTitle && s.fontTitle !== 'inherit') Memo.fonts.ensureFontLoaded(s.fontTitle);
    if (s.fontLatin && s.fontLatin !== 'none') Memo.fonts.ensureFontLoaded(s.fontLatin);

    overlayEl = doc.createElement('div');
    overlayEl.id = 'memo-studio-overlay';
    overlayEl.innerHTML = `
      <header class="memo-studio-top">
        <div class="memo-studio-brand">
          <span class="memo-studio-brand-title">Memo 书摘</span>
          <span class="memo-badge-pill" id="memo-top-count">0 段</span>
        </div>
        <div class="memo-studio-top-actions">
          <button type="button" class="memo-btn-secondary" id="memo-top-pick">点句选字</button>
          <button type="button" class="memo-btn-primary" id="memo-top-export">保存图片</button>
          <button type="button" class="memo-icon-btn" id="memo-top-close" aria-label="关闭">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </header>
      <div class="memo-studio-main">
        <section class="memo-stage" id="memo-stage">
          <div class="memo-stage-scale-wrap" id="memo-stage-cards"></div>
          <div class="memo-mark-bar" id="memo-mark-bar">
            <button type="button" data-mk="highlight">荧光笔</button>
            <button type="button" data-mk="underline">下划线</button>
            <button type="button" data-mk="circle">圈画</button>
            <button type="button" data-mk="accent">强调色</button>
          </div>
        </section>
        <aside class="memo-panel">
          <nav class="memo-tabs" id="memo-tabs">
            <button type="button" class="memo-tab-btn" data-tab="templates">模板</button>
            <button type="button" class="memo-tab-btn" data-tab="entries">摘录</button>
            <button type="button" class="memo-tab-btn" data-tab="typo">排版</button>
            <button type="button" class="memo-tab-btn" data-tab="meta">出处</button>
            <button type="button" class="memo-tab-btn" data-tab="mask">隐私</button>
            <button type="button" class="memo-tab-btn" data-tab="export">导出</button>
          </nav>
          <div class="memo-tab-body" id="memo-tab-body"></div>
        </aside>
      </div>
    `;

    overlayEl.querySelector('#memo-top-close').onclick = close;
    overlayEl.querySelector('#memo-top-pick').onclick = () => {
      close();
      Memo.picker.openSentencePicker();
    };
    overlayEl.querySelector('#memo-top-export').onclick = () => {
      activeTab = 'export';
      renderTab();
      runExport('download');
    };

    overlayEl.querySelectorAll('.memo-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        renderTab();
      });
    });

    // Secondary inline marking inside preview stage
    const stageEl = overlayEl.querySelector('#memo-stage');
    const markBar = overlayEl.querySelector('#memo-mark-bar');
    stageEl.addEventListener('mouseup', () => detectPreviewMarkSelection(markBar));
    stageEl.addEventListener('touchend', () => setTimeout(() => detectPreviewMarkSelection(markBar), 120));
    markBar.querySelectorAll('button[data-mk]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!pendingMarkRange) return;
        Memo.store.addMarkToEntry(
          pendingMarkRange.entryId,
          pendingMarkRange.start,
          pendingMarkRange.end,
          btn.dataset.mk
        );
        pendingMarkRange = null;
        markBar.classList.remove('is-visible');
        try { doc.getSelection()?.removeAllRanges(); } catch (_) {}
      });
    });

    doc.body.appendChild(overlayEl);
    // Sync reflow (avoid cross-iframe rAF throttle on mobile WebView)
    void overlayEl.offsetWidth;
    overlayEl.classList.add('is-open');

    renderAll();
  }

  function detectPreviewMarkSelection(markBar) {
    const sel = doc.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) {
      pendingMarkRange = null;
      markBar.classList.remove('is-visible');
      return;
    }
    const text = sel.toString().trim();
    if (!text) return;
    const range = sel.getRangeAt(0);
    const node = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
    const entryEl = node?.closest?.('.memo-entry[data-entry-id]');
    if (!entryEl) return;

    const entryId = entryEl.dataset.entryId;
    const ent = Memo.store.getDraft().entries.find((e) => e.id === entryId);
    if (!ent) return;
    const idx = ent.text.indexOf(text);
    if (idx < 0) return;

    pendingMarkRange = { entryId, start: idx, end: idx + text.length };
    markBar.classList.add('is-visible');
  }

  function renderPreview() {
    if (!isOpen()) return;
    const s = Memo.store.getSettings();
    const d = Memo.store.getDraft();
    const wrap = overlayEl.querySelector('#memo-stage-cards');
    const stage = overlayEl.querySelector('#memo-stage');
    const countBadge = overlayEl.querySelector('#memo-top-count');
    if (countBadge) countBadge.textContent = `${d.entries.length} 段`;

    const cardsHtml = Memo.renderer.renderCardsHtml(s, d);
    wrap.innerHTML = cardsHtml.map((html) => `<div class="memo-card-shell">${html}</div>`).join('');

    // Auto-scale preview card if narrower mobile viewport than card width
    const firstCard = wrap.querySelector('.memo-card');
    if (firstCard && stage) {
      const availW = Math.max(240, stage.clientWidth - 28);
      const cardW = firstCard.offsetWidth || s.cardWidth || 420;
      const scale = cardW > availW ? availW / cardW : 1;
      wrap.style.transform = scale < 0.99 ? `scale(${scale.toFixed(3)})` : '';
    }
  }

  function renderAll() {
    renderPreview();
    renderTab();
  }

  function renderTab() {
    if (!isOpen()) return;
    overlayEl.querySelectorAll('.memo-tab-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === activeTab);
    });
    const body = overlayEl.querySelector('#memo-tab-body');
    if (!body) return;

    if (activeTab === 'templates') renderTemplatesTab(body);
    else if (activeTab === 'entries') renderEntriesTab(body);
    else if (activeTab === 'typo') renderTypoTab(body);
    else if (activeTab === 'meta') renderMetaTab(body);
    else if (activeTab === 'mask') renderMaskTab(body);
    else if (activeTab === 'export') renderExportTab(body);
  }

  /* ----- Tab 1: Templates & Paper Textures ----- */
  function renderTemplatesTab(container) {
    const s = Memo.store.getSettings();
    const cats = [{ id: 'all', label: '全部' }, ...Memo.templates.TEMPLATE_CATEGORIES];
    const tpls = Memo.templates.BUILTIN_TEMPLATES.filter(
      (t) => activeCategory === 'all' || t.category === activeCategory
    );

    container.innerHTML = `
      <div class="memo-cat-row" id="memo-cat-row">
        ${cats.map((c) => `<button type="button" class="memo-chip${c.id === activeCategory ? ' is-active' : ''}" data-cat="${c.id}">${escapeHtml(c.label)}</button>`).join('')}
      </div>
      <div class="memo-tpl-grid" id="memo-tpl-grid">
        ${tpls.map((t) => `
          <button type="button" class="memo-tpl-item${t.id === s.templateId ? ' is-active' : ''}" data-tpl="${t.id}">
            <div class="memo-tpl-swatch" style="background:${t.previewColors[0]}">
              <i style="background:${t.previewColors[1]}"></i>
              <i style="background:${t.previewColors[2]}"></i>
            </div>
            <span>${escapeHtml(t.name)}</span>
          </button>
        `).join('')}
      </div>

      <div class="memo-section-title">纸张纹理</div>
      <div class="memo-cat-row" id="memo-paper-row">
        ${Memo.papers.PAPER_PRESETS.map((p) => `<button type="button" class="memo-chip${p.id === s.paperTexture ? ' is-active' : ''}" data-paper="${p.id}">${escapeHtml(p.name)}</button>`).join('')}
      </div>

      <div class="memo-field-row">
        <label>纸纹浓度</label>
        <div class="memo-range-wrap">
          <input type="range" id="memo-paper-strength" min="0" max="100" value="${s.paperStrength}" />
          <span class="memo-range-val" id="memo-paper-strength-v">${s.paperStrength}%</span>
        </div>
      </div>

      <div class="memo-field-row">
        <label>自定义纸色</label>
        <div style="display:flex;align-items:center;gap:8px;">
          <input type="color" id="memo-paper-color" value="${s.paperCustomColor}" />
          <button type="button" class="memo-mini-btn" id="memo-paper-color-reset">${s.paperTint === 'custom' ? '恢复模板色' : '跟随模板'}</button>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.onclick = () => {
        activeCategory = btn.dataset.cat;
        renderTemplatesTab(container);
      };
    });
    container.querySelectorAll('[data-tpl]').forEach((btn) => {
      btn.onclick = () => {
        const tpl = Memo.templates.getTemplateById(btn.dataset.tpl);
        const patch = { templateId: tpl.id };
        if (tpl.defaultOrientation) patch.orientation = tpl.defaultOrientation;
        else if (s.orientation === 'vertical' && tpl.id !== 'poem-vertical') patch.orientation = 'horizontal';
        Memo.store.updateSettings(patch);
        renderTemplatesTab(container);
      };
    });
    container.querySelectorAll('[data-paper]').forEach((btn) => {
      btn.onclick = () => {
        Memo.store.updateSettings({ paperTexture: btn.dataset.paper });
        renderTemplatesTab(container);
      };
    });
    const strInput = container.querySelector('#memo-paper-strength');
    strInput.oninput = () => {
      const v = Number(strInput.value);
      container.querySelector('#memo-paper-strength-v').textContent = v + '%';
      Memo.store.updateSettings({ paperStrength: v });
    };
    const colorInput = container.querySelector('#memo-paper-color');
    colorInput.oninput = () => {
      Memo.store.updateSettings({ paperTint: 'custom', paperCustomColor: colorInput.value });
    };
    container.querySelector('#memo-paper-color-reset').onclick = () => {
      Memo.store.updateSettings({ paperTint: 'auto' });
      renderTemplatesTab(container);
    };
  }

  /* ----- Tab 2: Draft Basket / Entries ----- */
  function renderEntriesTab(container) {
    const d = Memo.store.getDraft();
    container.innerHTML = `
      <div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap;">
        <button type="button" class="memo-btn-secondary" id="memo-add-manual">+ 手动添加一段</button>
        <button type="button" class="memo-btn-secondary" id="memo-add-from-page">从当前页点句</button>
        ${d.entries.length ? '<button type="button" class="memo-btn-ghost" id="memo-clear-entries" style="color:#e0867e;margin-left:auto;">清空全部</button>' : ''}
      </div>
      <div id="memo-entries-list">
        ${d.entries.length === 0
          ? '<div style="opacity:0.6;font-size:13px;padding:12px 0;">草稿箱为空。点上方「从当前页点句」或在聊天中划词摘录。</div>'
          : d.entries.map((e, i) => `
            <div class="memo-entry-card" data-eid="${e.id}">
              <div class="memo-entry-card-bar">
                <span>第 ${i + 1} 段${e.sourceChar ? ' · ' + escapeHtml(e.sourceChar) : ''}</span>
                <div class="memo-entry-card-actions">
                  ${i > 0 ? `<button type="button" class="memo-mini-btn" data-act="join">${e.join === 'divider' ? '✦ 分隔' : '直接衔接'}</button>` : ''}
                  ${i > 0 ? '<button type="button" class="memo-mini-btn" data-act="up">↑</button>' : ''}
                  ${i < d.entries.length - 1 ? '<button type="button" class="memo-mini-btn" data-act="down">↓</button>' : ''}
                  <button type="button" class="memo-mini-btn" data-act="del" style="color:#e0867e;">删</button>
                </div>
              </div>
              <textarea class="memo-textarea" data-act="edit">${escapeHtml(e.text)}</textarea>
              ${(e.marks && e.marks.length) ? `
                <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;">
                  ${e.marks.map((m) => `<button type="button" class="memo-mini-btn" data-del-mark="${m.id}">× 标注「${escapeHtml(e.text.slice(m.start, m.end).slice(0, 8))}」</button>`).join('')}
                </div>
              ` : ''}
            </div>
          `).join('')}
      </div>
    `;

    container.querySelector('#memo-add-manual').onclick = () => {
      Memo.store.addEntry('在这里输入你想记录的一段文字……');
      renderEntriesTab(container);
    };
    container.querySelector('#memo-add-from-page').onclick = () => {
      close();
      Memo.picker.openSentencePicker();
    };
    const clr = container.querySelector('#memo-clear-entries');
    if (clr) {
      clr.onclick = () => {
        Memo.store.clearEntries();
        renderEntriesTab(container);
      };
    }

    container.querySelectorAll('.memo-entry-card').forEach((card) => {
      const id = card.dataset.eid;
      const ta = card.querySelector('textarea[data-act="edit"]');
      if (ta) {
        ta.addEventListener('input', () => Memo.store.updateEntryText(id, ta.value));
      }
      card.querySelectorAll('[data-act]').forEach((btn) => {
        if (btn.tagName === 'TEXTAREA') return;
        btn.onclick = () => {
          const act = btn.dataset.act;
          if (act === 'del') Memo.store.removeEntry(id);
          else if (act === 'up') Memo.store.moveEntry(id, -1);
          else if (act === 'down') Memo.store.moveEntry(id, 1);
          else if (act === 'join') Memo.store.toggleEntryJoin(id);
          renderEntriesTab(container);
        };
      });
      card.querySelectorAll('[data-del-mark]').forEach((btn) => {
        btn.onclick = () => {
          Memo.store.removeMarkFromEntry(id, btn.dataset.delMark);
          renderEntriesTab(container);
        };
      });
    });
  }

  /* ----- Tab 3: Typography & Fonts ----- */
  function renderTypoTab(container) {
    const s = Memo.store.getSettings();
    const fonts = Memo.fonts.getAllBodyFonts();

    container.innerHTML = `
      <div class="memo-field-row">
        <label>正文字体</label>
        <select class="memo-select" id="memo-font-body" style="max-width:210px;">
          ${fonts.map((f) => `<option value="${f.id}"${f.id === s.fontBody ? ' selected' : ''}>${escapeHtml(f.name)}</option>`).join('')}
        </select>
      </div>
      <div class="memo-field-row">
        <label>西文字体</label>
        <select class="memo-select" id="memo-font-latin" style="max-width:210px;">
          ${Memo.fonts.LATIN_FONTS.map((f) => `<option value="${f.id}"${f.id === s.fontLatin ? ' selected' : ''}>${escapeHtml(f.name)}</option>`).join('')}
        </select>
      </div>

      <div class="memo-field-row">
        <label>字号</label>
        <div class="memo-range-wrap">
          <input type="range" id="memo-fs" min="12" max="30" step="1" value="${s.fontSize}" />
          <span class="memo-range-val" id="memo-fs-v">${s.fontSize}px</span>
        </div>
      </div>
      <div class="memo-field-row">
        <label>行距</label>
        <div class="memo-range-wrap">
          <input type="range" id="memo-lh" min="1.3" max="2.6" step="0.05" value="${s.lineHeight}" />
          <span class="memo-range-val" id="memo-lh-v">${s.lineHeight}</span>
        </div>
      </div>
      <div class="memo-field-row">
        <label>字距</label>
        <div class="memo-range-wrap">
          <input type="range" id="memo-ls" min="0" max="0.2" step="0.01" value="${s.letterSpacing}" />
          <span class="memo-range-val" id="memo-ls-v">${s.letterSpacing}em</span>
        </div>
      </div>
      <div class="memo-field-row">
        <label>卡片宽度</label>
        <div class="memo-range-wrap">
          <input type="range" id="memo-cw" min="320" max="600" step="10" value="${s.cardWidth}" />
          <span class="memo-range-val" id="memo-cw-v">${s.cardWidth}px</span>
        </div>
      </div>

      <div class="memo-section-title">排向与分页</div>
      <div class="memo-cat-row">
        <button type="button" class="memo-chip${s.orientation === 'horizontal' ? ' is-active' : ''}" data-ori="horizontal">横排</button>
        <button type="button" class="memo-chip${s.orientation === 'vertical' ? ' is-active' : ''}" data-ori="vertical">竖排</button>
        <button type="button" class="memo-chip${s.pageMode === 'long' ? ' is-active' : ''}" data-pm="long">完整长图</button>
        <button type="button" class="memo-chip${s.pageMode === 'paged' ? ' is-active' : ''}" data-pm="paged">自动分页</button>
      </div>

      <div class="memo-section-title">正文细节</div>
      <div class="memo-cat-row">
        <button type="button" class="memo-chip${s.quoteHighlight ? ' is-active' : ''}" id="memo-tog-quote">引号变色</button>
        <button type="button" class="memo-chip${s.keepItalic ? ' is-active' : ''}" id="memo-tog-italic">保留斜体</button>
        <button type="button" class="memo-chip${s.keepStrike ? ' is-active' : ''}" id="memo-tog-strike">保留删除线</button>
      </div>

      <div class="memo-section-title">导入自定义字体</div>
      <div style="display:flex;gap:6px;margin-bottom:8px;">
        <input type="text" class="memo-input" id="memo-font-url" placeholder="粘贴 Google Fonts / @import / ttf 链接" />
        <button type="button" class="memo-btn-secondary" id="memo-font-url-add">安装</button>
      </div>
      <div style="display:flex;gap:6px;align-items:center;">
        <input type="file" id="memo-font-file" accept=".ttf,.otf,.woff,.woff2" style="display:none;" />
        <button type="button" class="memo-btn-secondary" id="memo-font-file-btn">从本地选字体文件</button>
      </div>
    `;

    container.querySelector('#memo-font-body').onchange = async (e) => {
      const id = e.target.value;
      await Memo.fonts.ensureFontLoaded(id);
      Memo.store.updateSettings({ fontBody: id });
    };
    container.querySelector('#memo-font-latin').onchange = async (e) => {
      const id = e.target.value;
      await Memo.fonts.ensureFontLoaded(id);
      Memo.store.updateSettings({ fontLatin: id });
    };

    const bindRange = (id, key, suffix, parse = Number) => {
      const el = container.querySelector('#' + id);
      const valEl = container.querySelector('#' + id + '-v');
      el.oninput = () => {
        const v = parse(el.value);
        valEl.textContent = v + suffix;
        Memo.store.updateSettings({ [key]: v });
      };
    };
    bindRange('memo-fs', 'fontSize', 'px', Number);
    bindRange('memo-lh', 'lineHeight', '', parseFloat);
    bindRange('memo-ls', 'letterSpacing', 'em', parseFloat);
    bindRange('memo-cw', 'cardWidth', 'px', Number);

    container.querySelectorAll('[data-ori]').forEach((b) => {
      b.onclick = () => { Memo.store.updateSettings({ orientation: b.dataset.ori }); renderTypoTab(container); };
    });
    container.querySelectorAll('[data-pm]').forEach((b) => {
      b.onclick = () => { Memo.store.updateSettings({ pageMode: b.dataset.pm }); renderTypoTab(container); };
    });
    container.querySelector('#memo-tog-quote').onclick = () => {
      Memo.store.updateSettings({ quoteHighlight: !s.quoteHighlight });
      renderTypoTab(container);
    };
    container.querySelector('#memo-tog-italic').onclick = () => {
      Memo.store.updateSettings({ keepItalic: !s.keepItalic });
      renderTypoTab(container);
    };
    container.querySelector('#memo-tog-strike').onclick = () => {
      Memo.store.updateSettings({ keepStrike: !s.keepStrike });
      renderTypoTab(container);
    };

    container.querySelector('#memo-font-url-add').onclick = async () => {
      const urlVal = container.querySelector('#memo-font-url').value;
      try {
        const id = await Memo.fonts.addFontFromUrl(urlVal);
        Memo.store.updateSettings({ fontBody: id });
        toast('字体链接已安装', 'success');
        renderTypoTab(container);
      } catch (err) {
        toast(err.message || '字体安装失败', 'error');
      }
    };
    const fileInput = container.querySelector('#memo-font-file');
    container.querySelector('#memo-font-file-btn').onclick = () => fileInput.click();
    fileInput.onchange = async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        const id = await Memo.fonts.addFontFromFile(file);
        Memo.store.updateSettings({ fontBody: id });
        toast('本地字体已安装：' + file.name, 'success');
        renderTypoTab(container);
      } catch (err) {
        toast(err.message || '字体读取失败', 'error');
      }
    };
  }

  /* ----- Tab 4: Metadata / Attribution ----- */
  function renderMetaTab(container) {
    const s = Memo.store.getSettings();
    const d = Memo.store.getDraft();
    container.innerHTML = `
      <div class="memo-field-row"><label>标题</label><input class="memo-input" id="m-title" value="${escapeHtml(d.title)}" placeholder="可选标题" /></div>
      <div class="memo-field-row"><label>书名</label><input class="memo-input" id="m-book" value="${escapeHtml(d.bookName)}" placeholder="如：长夜行" /></div>
      <div class="memo-field-row"><label>章名</label><input class="memo-input" id="m-chap" value="${escapeHtml(d.chapter)}" placeholder="如：第一章" /></div>
      <div class="memo-field-row"><label>作者/角色</label><input class="memo-input" id="m-author" value="${escapeHtml(d.author)}" /></div>
      <div class="memo-field-row"><label>日期</label><input class="memo-input" id="m-date" value="${escapeHtml(d.date)}" /></div>

      <div class="memo-section-title">头像与水印</div>
      <div class="memo-cat-row">
        ${[['char', '角色头像'], ['user', '用户头像'], ['none', '不显示头像']].map(([k, lb]) =>
          `<button type="button" class="memo-chip${s.avatarSource === k ? ' is-active' : ''}" data-av="${k}">${lb}</button>`
        ).join('')}
        <button type="button" class="memo-chip${s.showWatermark ? ' is-active' : ''}" id="m-wm-tog">显示水印</button>
      </div>
      ${s.showWatermark ? `<div class="memo-field-row"><label>水印文字</label><input class="memo-input" id="m-wm" value="${escapeHtml(s.watermarkText)}" /></div>` : ''}
    `;

    const bind = (id, key) => {
      container.querySelector('#' + id).oninput = (e) => Memo.store.updateDraft({ [key]: e.target.value });
    };
    bind('m-title', 'title');
    bind('m-book', 'bookName');
    bind('m-chap', 'chapter');
    bind('m-author', 'author');
    bind('m-date', 'date');

    container.querySelectorAll('[data-av]').forEach((b) => {
      b.onclick = () => {
        Memo.store.updateSettings({ avatarSource: b.dataset.av, showAvatar: b.dataset.av !== 'none' });
        renderMetaTab(container);
      };
    });
    container.querySelector('#m-wm-tog').onclick = () => {
      Memo.store.updateSettings({ showWatermark: !s.showWatermark });
      renderMetaTab(container);
    };
    const wmIn = container.querySelector('#m-wm');
    if (wmIn) wmIn.oninput = (e) => Memo.store.updateSettings({ watermarkText: e.target.value });
  }

  /* ----- Tab 5: Privacy Masking ----- */
  function renderMaskTab(container) {
    const s = Memo.store.getSettings();
    const d = Memo.store.getDraft();
    container.innerHTML = `
      <div class="memo-section-title">一键隐藏对象</div>
      <div class="memo-cat-row">
        <button type="button" class="memo-chip${s.maskChar ? ' is-active' : ''}" id="mk-char">打码角色名 (${escapeHtml(d.author || '无')})</button>
        <button type="button" class="memo-chip${s.maskUser ? ' is-active' : ''}" id="mk-user">打码用户名 (${escapeHtml(d.userName || '无')})</button>
      </div>

      <div class="memo-section-title">打码样式</div>
      <div class="memo-cat-row">
        ${[['black', '圆角涂黑'], ['symbol', '██ 符号'], ['custom', '自定义词'], ['pixel', '像素小动物']].map(([k, lb]) =>
          `<button type="button" class="memo-chip${s.maskStyle === k ? ' is-active' : ''}" data-ms="${k}">${lb}</button>`
        ).join('')}
      </div>

      ${s.maskStyle === 'custom' ? `<div class="memo-field-row"><label>替换文字</label><input class="memo-input" id="mk-custom" value="${escapeHtml(s.maskCustomText)}" /></div>` : ''}
      ${s.maskStyle === 'pixel' ? `
        <div class="memo-cat-row">
          ${Object.entries(Memo.typography.PIXEL_ICONS).map(([k, v]) =>
            `<button type="button" class="memo-chip${s.maskPixelKind === k ? ' is-active' : ''}" data-px="${k}" style="display:inline-flex;align-items:center;gap:4px;">${v.svg}${v.label}</button>`
          ).join('')}
        </div>
      ` : ''}

      <div class="memo-section-title">额外打码词（逗号或换行分隔）</div>
      <textarea class="memo-textarea" id="mk-extra" placeholder="输入想隐藏的敏感词、地名、昵称…">${escapeHtml(s.maskExtraWords)}</textarea>
    `;

    container.querySelector('#mk-char').onclick = () => { Memo.store.updateSettings({ maskChar: !s.maskChar }); renderMaskTab(container); };
    container.querySelector('#mk-user').onclick = () => { Memo.store.updateSettings({ maskUser: !s.maskUser }); renderMaskTab(container); };
    container.querySelectorAll('[data-ms]').forEach((b) => {
      b.onclick = () => { Memo.store.updateSettings({ maskStyle: b.dataset.ms }); renderMaskTab(container); };
    });
    container.querySelectorAll('[data-px]').forEach((b) => {
      b.onclick = () => { Memo.store.updateSettings({ maskPixelKind: b.dataset.px }); renderMaskTab(container); };
    });
    const cu = container.querySelector('#mk-custom');
    if (cu) cu.oninput = (e) => Memo.store.updateSettings({ maskCustomText: e.target.value });
    container.querySelector('#mk-extra').oninput = (e) => Memo.store.updateSettings({ maskExtraWords: e.target.value });
  }

  /* ----- Tab 6: Export ----- */
  function renderExportTab(container) {
    const s = Memo.store.getSettings();
    container.innerHTML = `
      <div class="memo-section-title">导出清晰度</div>
      <div class="memo-cat-row">
        ${[[1, '普通 1x'], [2, '高清 2x (推荐)'], [3, '超清 3x']].map(([q, lb]) =>
          `<button type="button" class="memo-chip${s.exportQuality === q ? ' is-active' : ''}" data-q="${q}">${lb}</button>`
        ).join('')}
        <button type="button" class="memo-chip${s.transparentBg ? ' is-active' : ''}" id="ex-trans">透明底 PNG</button>
      </div>

      <div class="memo-export-actions">
        <button type="button" class="memo-btn-primary" id="ex-vault" style="grid-column:1 / -1;">存入酒馆匣（即将对接角色卡直推）</button>
        <button type="button" class="memo-btn-secondary" id="ex-download">下载到本地 PNG</button>
        <button type="button" class="memo-btn-secondary" id="ex-popup">弹图长按保存</button>
        <button type="button" class="memo-btn-secondary" id="ex-copy" style="grid-column:1 / -1;">复制当前图到剪贴板</button>
      </div>

      <div class="memo-export-list" id="memo-export-list">
        ${exportedFiles.map((f, idx) => `
          <div class="memo-export-row">
            <span>${escapeHtml(f.name)}</span>
            <div style="display:flex;gap:6px;">
              <button type="button" class="memo-mini-btn" data-dl="${idx}">下载</button>
              <button type="button" class="memo-mini-btn" data-vw="${idx}">长按原图</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    container.querySelectorAll('[data-q]').forEach((b) => {
      b.onclick = () => { Memo.store.updateSettings({ exportQuality: Number(b.dataset.q) }); renderExportTab(container); };
    });
    container.querySelector('#ex-trans').onclick = () => {
      Memo.store.updateSettings({ transparentBg: !s.transparentBg });
      renderExportTab(container);
    };
    container.querySelector('#ex-vault').onclick = () => runExport('vault');
    container.querySelector('#ex-download').onclick = () => runExport('download');
    container.querySelector('#ex-popup').onclick = () => runExport('popup');
    container.querySelector('#ex-copy').onclick = () => runExport('copy');

    container.querySelectorAll('[data-dl]').forEach((b) => {
      b.onclick = () => {
        const f = exportedFiles[Number(b.dataset.dl)];
        if (f) Memo.exporter.triggerAnchorDownload(f.url, f.name);
      };
    });
    container.querySelectorAll('[data-vw]').forEach((b) => {
      b.onclick = () => {
        const f = exportedFiles[Number(b.dataset.vw)];
        if (f) Memo.exporter.openLongPressViewer(f.url, f.name);
      };
    });
  }

  async function runExport(mode) {
    if (isExporting || !isOpen()) return;
    const cardEls = Array.from(overlayEl.querySelectorAll('#memo-stage-cards .memo-card'));
    if (!cardEls.length) return;

    isExporting = true;
    const s = Memo.store.getSettings();
    const d = Memo.store.getDraft();
    const baseName = Memo.exporter.sanitizeFilename(d.title || d.bookName || d.author || 'Memo书摘');

    try {
      toast('正在生成高清书摘图…', 'info');
      revokeExports();
      let anyReduced = false;

      for (let i = 0; i < cardEls.length; i++) {
        const res = await Memo.exporter.renderCardElementToBlob(cardEls[i], { quality: s.exportQuality });
        if (res.reduced) anyReduced = true;
        const suffix = cardEls.length > 1 ? `-${String(i + 1).padStart(2, '0')}` : '';
        const name = `${baseName}${suffix}.png`;
        const url = host.URL.createObjectURL(res.blob);
        exportedFiles.push({ name, url, blob: res.blob });
      }

      if (activeTab === 'export') renderTab();

      if (mode === 'vault') {
        await Memo.exporter.pushBlobToSTVault(exportedFiles[0].blob, {
          charName: d.author,
          filename: exportedFiles[0].name
        });
        // Show long-press viewer as temporary preview until Phase 5 bridge lands
        Memo.exporter.openLongPressViewer(exportedFiles[0].url, exportedFiles[0].name);
      } else if (mode === 'popup') {
        Memo.exporter.openLongPressViewer(exportedFiles[0].url, exportedFiles[0].name);
      } else if (mode === 'copy') {
        await Memo.exporter.copyBlobToClipboard(exportedFiles[0].blob);
        toast('已复制到剪贴板', 'success');
      } else {
        for (let i = 0; i < exportedFiles.length; i++) {
          Memo.exporter.triggerAnchorDownload(exportedFiles[i].url, exportedFiles[i].name);
          if (i + 1 < exportedFiles.length) {
            await new Promise((r) => host.setTimeout(r, 250));
          }
        }
        toast(
          `已生成 ${exportedFiles.length} 张 PNG` + (anyReduced ? '（已自动适配手机画布上限防闪退）' : ''),
          'success'
        );
      }
    } catch (err) {
      toast('导出失败：' + (err?.message || err), 'error');
    } finally {
      isExporting = false;
    }
  }

  Memo.store.subscribe(() => {
    if (isOpen()) renderPreview();
  });

  onCleanup(close);

  Memo.editor = {
    open,
    close,
    isOpen
  };

  }

  /* ===== src/main.js ===== */
  {
  const { host, doc, onCleanup, getSTContext } = Memo.env;

  function injectStyles() {
    const styleId = 'memo-excerpt-master-style';
    const old = doc.getElementById(styleId);
    if (old) old.remove();

    const style = doc.createElement('style');
    style.id = styleId;
    style.textContent = [
      Memo.baseCss,
      Memo.templates.getAllTemplatesCss(),
      Memo.editorCss
    ].join('\n');
    doc.head.appendChild(style);
    onCleanup(() => style.remove());
  }

  function mountExtensionsMenuEntry() {
    const ENTRY_ID = 'memo-excerpt-ext-entry';
    const attach = () => {
      const menu = doc.getElementById('extensionsMenu');
      if (!menu || doc.getElementById(ENTRY_ID)) return;
      const item = doc.createElement('div');
      item.id = ENTRY_ID;
      item.className = 'list-group-item flex-container flexGap5';
      item.setAttribute('role', 'button');
      item.tabIndex = 0;
      item.innerHTML = `<i class="fa-fw fa-solid fa-bookmark extensionsMenuExtensionButton" aria-hidden="true"></i><span>Memo 书摘</span>`;
      item.onclick = () => Memo.editor.open();
      item.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          Memo.editor.open();
        }
      };
      menu.appendChild(item);
    };

    attach();
    const obs = new host.MutationObserver(attach);
    if (doc.body) obs.observe(doc.body, { childList: true, subtree: true });
    onCleanup(() => {
      obs.disconnect();
      const el = doc.getElementById(ENTRY_ID);
      if (el) el.remove();
    });
  }

  function bindSTEvents() {
    const ctx = getSTContext();
    if (!ctx || !ctx.eventSource || !ctx.eventTypes) return;
    const onChatChanged = () => {
      Memo.store.syncMetaFromCurrentChat(false);
    };
    const ev = ctx.eventTypes.CHAT_CHANGED;
    if (ev) {
      ctx.eventSource.on(ev, onChatChanged);
      onCleanup(() => {
        try { ctx.eventSource.off(ev, onChatChanged); } catch (_) {}
      });
    }
  }

  function exposePublicApi() {
    const api = {
      version: Memo.VERSION,
      buildHash: Memo.BUILD_HASH,
      open: (tab) => Memo.editor.open(tab),
      close: () => Memo.editor.close(),
      openSentencePicker: (mesEl) => Memo.picker.openSentencePicker(mesEl),
      addExcerpt: (text, meta) => Memo.store.addEntry(text, meta),
      getDraft: () => Memo.store.getDraft(),
      getTemplates: () => Memo.templates.BUILTIN_TEMPLATES.map((t) => ({ id: t.id, name: t.name, category: t.category }))
    };
    host.MemoExcerpt = api;
    onCleanup(() => {
      if (host.MemoExcerpt === api) delete host.MemoExcerpt;
    });
  }

  function boot() {
    injectStyles();
    Memo.picker.init();
    mountExtensionsMenuEntry();
    bindSTEvents();
    exposePublicApi();
    console.log(`[Memo 书摘] Mounted v${Memo.VERSION} (${Memo.BUILD_HASH})`);
  }

  boot();

  }
})();
