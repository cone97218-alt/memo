/*!
 * Memo 书摘 v0.2.0 (f1f95e73e6bc)
 * Repo: https://github.com/cone97218-alt/memo
 * Unified HTML+CSS Architecture · Mobile-First · SillyTavern Tavern Helper
 */
(function () {
  'use strict';
  const BUILD_VERSION = "0.2.0";
  const BUILD_HASH = "f1f95e73e6bc";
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

  const LS_SETTINGS_KEY = 'memo_excerpt_settings_v2';
  const LS_DRAFT_KEY = 'memo_excerpt_draft_v1';
  const LS_CHAR_META_KEY = 'memo_excerpt_char_meta_v1';

  // 17 curated high-taste color palettes (decoupled from templates!)
  const COLOR_PRESETS = [
    { id: 'paper-warm',  name: '米白', bg: '#f4efe6', fg: '#33302b', sub: '#8c8478', accent: '#9e5d3b' },
    { id: 'pure-white',  name: '纯白', bg: '#ffffff', fg: '#222222', sub: '#8e8e8e', accent: '#b86b4b' },
    { id: 'classic',     name: '黑金', bg: '#262523', fg: '#e8d9b8', sub: '#928878', accent: '#d8b26e' },
    { id: 'ink-black',   name: '墨黑', bg: '#1a1b1e', fg: '#d8d8d8', sub: '#7e8188', accent: '#c9a66b' },
    { id: 'blue-white',  name: '蓝白', bg: '#ffffff', fg: '#275c96', sub: '#799ec7', accent: '#2a6cb0' },
    { id: 'mist-green',  name: '青白', bg: '#c8d6cd', fg: '#2f4036', sub: '#697c71', accent: '#3d6b56' },
    { id: 'pine',        name: '松绿', bg: '#355e4b', fg: '#f4f7f5', sub: '#a9c2b6', accent: '#d9c598' },
    { id: 'wine',        name: '酒红', bg: '#631b26', fg: '#f0dfd0', sub: '#be8a88', accent: '#e5b887' },
    { id: 'deep-purple', name: '夜紫', bg: '#242336', fg: '#e6e4f2', sub: '#9490b2', accent: '#c7a4d8' },
    { id: 'navy',        name: '深蓝', bg: '#15254d', fg: '#d6d2e8', sub: '#7d8ab0', accent: '#9ec2e6' },
    { id: 'cobalt',      name: '钴蓝', bg: '#0e468f', fg: '#ffffff', sub: '#b2c5df', accent: '#ffd285' },
    { id: 'plum',        name: '紫雾', bg: '#56476e', fg: '#efe2f0', sub: '#a896bf', accent: '#e6bfd8' },
    { id: 'blush',       name: '胭脂', bg: '#ebd0d2', fg: '#3b242c', sub: '#8c616a', accent: '#a84b5c' },
    { id: 'apricot',     name: '杏橙', bg: '#e8b37b', fg: '#3b2510', sub: '#875c34', accent: '#8f3f1d' },
    { id: 'fog',         name: '雾灰', bg: '#e0e0de', fg: '#323232', sub: '#7c7c7a', accent: '#5a6b78' },
    { id: 'silver',      name: '银灰', bg: '#bdbdbd', fg: '#262626', sub: '#5e5e5e', accent: '#424242' },
    { id: 'mid-gray',    name: '烟灰', bg: '#8f9296', fg: '#ffffff', sub: '#e2e4e8', accent: '#f5dca8' }
  ];

  const DEFAULT_SETTINGS = {
    templateId: 'classic',
    colorId: 'paper-warm',
    customBg: '#f4efe6',
    customFg: '#33302b',
    paperTexture: 'xuan',      // none | xuan | cream | kraft | linen | watercolor | dark
    paperStrength: 22,

    fontBody: 'songti',
    fontLatin: 'none',
    fontSize: 18,
    lineHeight: 1.95,
    letterSpacing: 0.04,
    cardWidth: 380,
    pageMode: 'long',          // long | paged
    pageHeight: 540,

    quoteHighlight: false,
    keepItalic: true,
    keepStrike: true,

    showAvatar: true,
    avatarSource: 'char',      // char | user | none
    showDate: true,
    showWatermark: true,
    watermarkText: 'SillyTavern',

    maskChar: false,
    maskUser: false,
    maskStyle: 'black',        // black | symbol | custom | pixel
    maskCustomText: '某人',
    maskPixelKind: 'cat',
    maskExtraWords: '',

    exportQuality: 3,          // 2 | 3
    transparentBg: false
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
      entries: []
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
    }, 160);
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
    if (force || !draft.author) draft.author = saved?.author || meta.charName;
    if (force || !draft.userName) draft.userName = saved?.userName || meta.userName;
    if (force && saved) {
      if (saved.bookName) draft.bookName = saved.bookName;
      if (saved.chapter) draft.chapter = saved.chapter;
    }
    if (!draft.date) draft.date = meta.dateStr;
  }

  function resolvePalette(s = settings) {
    if (s.colorId === 'custom') {
      return {
        id: 'custom',
        name: '自定义',
        bg: s.customBg || '#f4efe6',
        fg: s.customFg || '#33302b',
        sub: s.customFg || '#33302b',
        accent: s.customFg || '#33302b'
      };
    }
    return COLOR_PRESETS.find((c) => c.id === s.colorId) || COLOR_PRESETS[0];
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
    if (!draft.entries.length) syncMetaFromCurrentChat(true);
    draft.entries.push(entry);
    emit('entries');
    return entry;
  }

  function setSingleEntry(text, extra = {}) {
    const clean = String(text || '').trim();
    if (!clean) return null;
    const meta = getCurrentChatMeta();
    syncMetaFromCurrentChat(true);
    draft.entries = [{
      id: uid('ent'),
      text: clean,
      sourceChar: extra.sourceChar || meta.charName,
      mesId: extra.mesId ?? null,
      join: 'paragraph',
      marks: []
    }];
    emit('entries');
    return draft.entries[0];
  }

  function updateEntryText(id, newText) {
    const ent = draft.entries.find((e) => e.id === id);
    if (!ent) return;
    ent.text = String(newText ?? '');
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
    COLOR_PRESETS,
    DEFAULT_SETTINGS,
    getSettings: () => settings,
    getDraft: () => draft,
    resolvePalette,
    subscribe,
    updateSettings,
    updateDraft,
    syncMetaFromCurrentChat,
    addEntry,
    setSingleEntry,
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
      id: 'songti',
      name: '思源宋体',
      stack: '"Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", serif',
      url: 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;600&display=swap'
    },
    {
      id: 'kinghwa',
      name: '京华老宋体',
      stack: '"KingHwaOldSong", "Noto Serif SC", "Songti SC", serif',
      url: 'https://fontsapi.zeoseven.com/309/main/result.css'
    },
    {
      id: 'wenkai',
      name: '霞鹜文楷',
      stack: '"LXGW WenKai", "Kaiti SC", "STKaiti", serif',
      url: 'https://fontsapi.zeoseven.com/292/main/result.css'
    },
    {
      id: 'cangerjinkai',
      name: '仓耳今楷',
      stack: '"TsangerJinKai05", "Kaiti SC", "STKaiti", serif',
      url: 'https://fontsapi.zeoseven.com/14/main/result.css'
    },
    {
      id: 'pingfang_shaohua',
      name: '平方韶华',
      stack: '"PING FANG SHAO HUA", "Kaiti SC", "STKaiti", serif',
      url: 'https://fontsapi.zeoseven.com/157/main/result.css'
    },
    {
      id: 'sans',
      name: '思源黑体',
      stack: '"Noto Sans SC", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      url: ''
    },
    {
      id: 'follow_theme',
      name: '跟随酒馆',
      stack: 'var(--mainFontFamily, "Noto Serif SC", "PingFang SC", serif)',
      url: ''
    }
  ];

  const LATIN_FONTS = [
    { id: 'none', name: '默认', stack: '' },
    { id: 'georgia', name: 'Georgia', stack: 'Georgia, "Times New Roman"' },
    { id: 'mono', name: '等宽', stack: '"JetBrains Mono", "SFMono-Regular", Consolas, monospace' }
  ];

  const loadedLinks = new Set();
  const injectedFontNodes = [];
  const customFonts = loadCustomFontMeta();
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
        name: f.name,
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
    const body = all.find((f) => f.id === bodyId) || BUILTIN_FONTS[0];
    const latin = LATIN_FONTS.find((f) => f.id === latinId);
    if (latin && latin.stack) {
      return `${latin.stack}, ${body.stack}`;
    }
    return body.stack;
  }

  async function addFontFromUrl(rawInput, customName) {
    const trimmed = String(rawInput || '').trim();
    if (!trimmed) throw new Error('请输入字体链接或 @import 代码');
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
      customFonts.push({ id, name: customName?.trim() || family, type: 'url', url: '', family });
    } else {
      ensureStylesheet(url);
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
  // Unified high-craft base CSS shared by ALL built-in & future imported .memo-card templates
  const CARD_BASE_CSS = `
.memo-card {
  --memo-bg: #f4efe6;
  --memo-fg: #33302b;
  --memo-sub: #8c8478;
  --memo-accent: #9e5d3b;
  --memo-font-body: "Noto Serif SC", "Songti SC", serif;
  --memo-font-size: 18px;
  --memo-line-height: 1.95;
  --memo-letter-spacing: 0.04em;
  --memo-card-width: 380px;
  --memo-paper-opacity: 0.22;

  position: relative;
  box-sizing: border-box;
  width: var(--memo-card-width);
  max-width: 100%;
  min-height: 400px;
  background-color: var(--memo-bg);
  color: var(--memo-fg);
  font-family: var(--memo-font-body);
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  text-spacing-trim: space-all;
  line-break: strict;
  word-break: break-word;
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

.memo-inner {
  position: relative;
  z-index: 2;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  padding: 36px 32px 28px;
}

/* Shared body typography */
.memo-body {
  font-size: var(--memo-font-size);
  line-height: var(--memo-line-height);
  letter-spacing: var(--memo-letter-spacing);
  flex: 1 1 auto;
}

.memo-entry + .memo-entry {
  margin-top: 1em;
}

.memo-p {
  margin: 0 0 0.65em 0;
  text-indent: 2em;
}

.memo-p:last-child {
  margin-bottom: 0;
}

.memo-entry-divider {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin: 1.1em 0;
  color: var(--memo-sub);
  font-size: 0.7em;
  opacity: 0.65;
}

.memo-entry-divider::before,
.memo-entry-divider::after {
  content: "";
  flex: 0 1 36px;
  height: 1px;
  background: currentColor;
  opacity: 0.35;
}

/* Inline formats & masking */
.memo-italic { font-style: italic; opacity: 0.92; }
.memo-strike { text-decoration: line-through; opacity: 0.68; }
.memo-quote { color: var(--memo-accent); }

.memo-mask-black {
  display: inline-block;
  background: var(--memo-fg);
  color: transparent !important;
  border-radius: 3px;
  padding: 0 0.16em;
  line-height: 1.15;
  vertical-align: baseline;
}

.memo-mask-symbol { letter-spacing: -0.04em; opacity: 0.85; }
.memo-mask-custom { color: var(--memo-accent); font-weight: 600; }
.memo-mask-pixel { display: inline-flex; align-items: center; vertical-align: -0.18em; margin: 0 0.06em; }
.memo-pixel-icon { width: 1.15em; height: 1.15em; image-rendering: pixelated; display: inline-block; }

/* Secondary inline marks */
.memo-mark { border-radius: 2px; padding: 0 0.08em; }
.memo-mark-highlight { background: var(--memo-mark-color, rgba(244, 206, 98, 0.42)); }
.memo-mark-underline {
  text-decoration: underline;
  text-decoration-color: var(--memo-mark-color, var(--memo-accent));
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
}
.memo-mark-circle {
  border: 1.5px solid var(--memo-mark-color, var(--memo-accent));
  border-radius: 999px;
  padding: 0.02em 0.32em;
}
.memo-mark-accent { color: var(--memo-mark-color, var(--memo-accent)); font-weight: 600; }

/* Shared reusable elements */
.memo-avatar-img {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  object-fit: cover;
  display: block;
  flex: 0 0 auto;
  background: rgba(127, 127, 127, 0.16);
}

.memo-watermark {
  font-size: 11px;
  color: var(--memo-sub);
  opacity: 0.58;
  letter-spacing: 0.14em;
  margin-top: 22px;
}

.memo-page-num {
  font-size: 11px;
  color: var(--memo-sub);
  opacity: 0.72;
  letter-spacing: 0.18em;
  margin-top: 10px;
}

/* Hide optional structural slots by default; templates turn on what they need */
.memo-film-bar,
.memo-tape-strip,
.memo-cal-block,
.memo-dual-avatars,
.memo-portrait-head,
.memo-jinshu-head,
.memo-mixtape-side,
.memo-verse-side,
.memo-classic-head,
.memo-source-block {
  display: none;
}
`;

  Memo.baseCss = CARD_BASE_CSS;

  }

  /* ===== src/templates/builtin-templates.js ===== */
  {
  // 8 truly distinct, museum-grade architectural templates on unified .memo-card CSS
  const BUILTIN_TEMPLATES = [
    /* 1. 经典 (Classic) */
    {
      id: 'classic',
      name: '经典',
      css: `
.memo-card.memo-tpl-classic .memo-classic-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 26px;
}
.memo-card.memo-tpl-classic .memo-classic-name {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.05em;
  line-height: 1.3;
}
.memo-card.memo-tpl-classic .memo-classic-date {
  font-size: 12px;
  color: var(--memo-sub);
  margin-top: 3px;
  letter-spacing: 0.05em;
}
.memo-card.memo-tpl-classic .memo-body {
  margin-bottom: 26px;
}
.memo-card.memo-tpl-classic .memo-source-block {
  display: block;
  font-size: 13px;
  color: var(--memo-sub);
  line-height: 1.8;
  letter-spacing: 0.08em;
}
.memo-card.memo-tpl-classic .memo-source-title::before { content: "／ "; }
.memo-card.memo-tpl-classic .memo-source-author { padding-left: 1.3em; margin-top: 2px; }
`
    },

    /* 2. 人像 (Portrait) */
    {
      id: 'portrait',
      name: '人像',
      css: `
.memo-card.memo-tpl-portrait .memo-inner {
  padding: 38px 30px 28px;
  text-align: center;
}
.memo-card.memo-tpl-portrait .memo-portrait-head {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.memo-card.memo-tpl-portrait .memo-portrait-avatar {
  width: 82px;
  height: 82px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 14px;
  box-shadow: 0 0 0 4px rgba(127, 127, 127, 0.14);
}
.memo-card.memo-tpl-portrait .memo-portrait-name {
  font-size: 20px;
  font-weight: 600;
  letter-spacing: 0.06em;
}
.memo-card.memo-tpl-portrait .memo-portrait-date {
  font-size: 12px;
  color: var(--memo-sub);
  margin-top: 4px;
  letter-spacing: 0.06em;
}
.memo-card.memo-tpl-portrait .memo-portrait-line {
  width: 36px;
  height: 1px;
  background: currentColor;
  opacity: 0.35;
  margin: 18px auto 22px;
}
.memo-card.memo-tpl-portrait .memo-body {
  text-align: left;
}
.memo-card.memo-tpl-portrait .memo-source-block {
  display: block;
  margin-top: 26px;
  font-size: 13px;
  color: var(--memo-sub);
  letter-spacing: 0.08em;
  text-align: center;
}
.memo-card.memo-tpl-portrait .memo-source-title::before { content: "／ "; }
.memo-card.memo-tpl-portrait .memo-watermark { text-align: center; }
`
    },

    /* 3. 双人横幅 (Landscape Dual-Avatar) */
    {
      id: 'landscape',
      name: '双人',
      css: `
.memo-card.memo-tpl-landscape .memo-inner {
  padding: 34px 28px 26px;
  text-align: center;
}
.memo-card.memo-tpl-landscape .memo-dual-avatars {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.memo-card.memo-tpl-landscape .memo-dual-imgs {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-bottom: 14px;
}
.memo-card.memo-tpl-landscape .memo-dual-img {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  object-fit: cover;
  box-shadow: 0 0 0 3px rgba(127, 127, 127, 0.14);
}
.memo-card.memo-tpl-landscape .memo-dual-names {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.06em;
}
.memo-card.memo-tpl-landscape .memo-dual-x {
  opacity: 0.42;
  margin: 0 9px;
  font-weight: 400;
}
.memo-card.memo-tpl-landscape .memo-dual-date {
  font-size: 12px;
  color: var(--memo-sub);
  margin-top: 4px;
}
.memo-card.memo-tpl-landscape .memo-dual-line {
  width: 36px;
  height: 1px;
  background: currentColor;
  opacity: 0.35;
  margin: 16px auto 22px;
}
.memo-card.memo-tpl-landscape .memo-body {
  text-align: left;
}
.memo-card.memo-tpl-landscape .memo-source-block {
  display: block;
  margin-top: 24px;
  font-size: 13px;
  color: var(--memo-sub);
  text-align: center;
}
.memo-card.memo-tpl-landscape .memo-source-title::before { content: "／ "; }
.memo-card.memo-tpl-landscape .memo-watermark { text-align: center; }
`
    },

    /* 4. 磁带 (Mixtape) */
    {
      id: 'mixtape',
      name: '磁带',
      css: `
.memo-card.memo-tpl-mixtape .memo-inner {
  padding: 26px 26px 22px;
}
.memo-card.memo-tpl-mixtape .memo-tape-strip {
  display: block;
  height: 11px;
  background: repeating-linear-gradient(90deg, currentColor 0 8px, transparent 8px 14px);
  opacity: 0.34;
  margin: 0 -8px 20px;
}
.memo-card.memo-tpl-mixtape .memo-tape-strip.is-bottom {
  margin: 22px -8px 12px;
}
.memo-card.memo-tpl-mixtape .memo-main-layout {
  display: grid;
  grid-template-columns: 98px 1fr;
  gap: 16px;
  flex: 1 1 auto;
}
.memo-card.memo-tpl-mixtape .memo-mixtape-side {
  display: flex;
  flex-direction: column;
  font-family: "JetBrains Mono", "SF Mono", ui-monospace, Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.1em;
  line-height: 1.8;
  color: var(--memo-sub);
}
.memo-card.memo-tpl-mixtape .memo-mt-track {
  font-size: 15px;
  font-weight: 700;
  color: var(--memo-fg);
  letter-spacing: 0.2em;
  margin-bottom: 2px;
}
.memo-card.memo-tpl-mixtape .memo-mt-side {
  font-size: 9px;
  letter-spacing: 0.22em;
  opacity: 0.72;
  margin-bottom: 12px;
}
.memo-card.memo-tpl-mixtape .memo-body {
  padding-left: 15px;
  border-left: 3px solid currentColor;
}
.memo-card.memo-tpl-mixtape .memo-p {
  text-indent: 0;
}
.memo-card.memo-tpl-mixtape .memo-watermark {
  font-family: "JetBrains Mono", ui-monospace, monospace;
  font-size: 9px;
  letter-spacing: 0.22em;
  margin-top: 6px;
}
`
    },

    /* 5. 影帧 (Filmframe) */
    {
      id: 'filmframe',
      name: '影帧',
      css: `
.memo-card.memo-tpl-filmframe {
  min-height: 440px;
}
.memo-card.memo-tpl-filmframe .memo-inner {
  padding: 0;
}
.memo-card.memo-tpl-filmframe .memo-film-bar {
  display: flex;
  height: 24px;
  background: #0d0d0e;
  align-items: center;
  justify-content: space-around;
  padding: 0 10px;
  flex: 0 0 auto;
}
.memo-card.memo-tpl-filmframe .memo-film-hole {
  width: 12px;
  height: 8px;
  background: var(--memo-bg);
  border-radius: 1.5px;
}
.memo-card.memo-tpl-filmframe .memo-main-layout {
  padding: 38px 30px 24px;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.memo-card.memo-tpl-filmframe .memo-body {
  text-align: center;
  font-style: italic;
}
.memo-card.memo-tpl-filmframe .memo-p {
  text-indent: 0;
}
.memo-card.memo-tpl-filmframe .memo-source-block {
  display: block;
  padding: 0 30px 18px;
  text-align: center;
  font-size: 12px;
  color: var(--memo-sub);
  letter-spacing: 0.16em;
  line-height: 1.85;
}
.memo-card.memo-tpl-filmframe .memo-source-author {
  font-size: 14px;
  font-weight: 600;
  color: var(--memo-fg);
  margin-bottom: 2px;
}
.memo-card.memo-tpl-filmframe .memo-watermark {
  margin-top: 0;
  background: #0d0d0e;
  color: rgba(255, 255, 255, 0.82);
  opacity: 1;
  font-size: 10px;
  padding: 8px 18px;
  letter-spacing: 0.22em;
  text-align: right;
}
`
    },

    /* 6. 诗笺 (Verse - Vertical Writing) */
    {
      id: 'verse',
      name: '诗笺',
      css: `
.memo-card.memo-tpl-verse .memo-inner {
  padding: 32px 26px 22px;
}
.memo-card.memo-tpl-verse .memo-main-layout {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 16px;
  align-items: start;
  flex: 1 1 auto;
}
.memo-card.memo-tpl-verse .memo-body {
  writing-mode: vertical-rl;
  text-orientation: upright;
  letter-spacing: 0.16em;
  max-height: 400px;
  justify-self: end;
}
.memo-card.memo-tpl-verse .memo-p {
  text-indent: 2em;
  margin: 0 0 0 12px;
}
.memo-card.memo-tpl-verse .memo-verse-side {
  display: flex;
  flex-direction: column;
  gap: 14px;
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 12px;
  letter-spacing: 0.3em;
  color: var(--memo-sub);
  border-left: 1px solid currentColor;
  padding: 6px 6px 6px 14px;
}
.memo-card.memo-tpl-verse .memo-verse-author {
  font-size: 15px;
  color: var(--memo-fg);
  font-weight: 600;
}
.memo-card.memo-tpl-verse .memo-watermark {
  margin-top: 22px;
  border-top: 1px solid rgba(127, 127, 127, 0.28);
  padding-top: 10px;
}
`
    },

    /* 7. 锦书 (Jinshu) */
    {
      id: 'jinshu',
      name: '锦书',
      css: `
.memo-card.memo-tpl-jinshu .memo-inner {
  padding: 32px 30px 24px;
}
.memo-card.memo-tpl-jinshu .memo-jinshu-head {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  margin-bottom: 26px;
}
.memo-card.memo-tpl-jinshu .memo-jinshu-vtitle {
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 26px;
  letter-spacing: 0.36em;
  line-height: 1.08;
  font-weight: 600;
}
.memo-card.memo-tpl-jinshu .memo-jinshu-vauthor {
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 12px;
  letter-spacing: 0.28em;
  color: var(--memo-sub);
  padding-top: 4px;
}
.memo-card.memo-tpl-jinshu .memo-body {
  margin-bottom: 18px;
}
.memo-card.memo-tpl-jinshu .memo-source-block {
  display: block;
  border-top: 1px solid rgba(127, 127, 127, 0.22);
  padding-top: 12px;
  font-size: 12px;
  color: var(--memo-sub);
  letter-spacing: 0.08em;
}
.memo-card.memo-tpl-jinshu .memo-source-title::before { content: "／ "; }
`
    },

    /* 8. 日历 (Calendar) */
    {
      id: 'calendar',
      name: '日历',
      css: `
.memo-card.memo-tpl-calendar .memo-inner {
  padding: 34px 30px 26px;
}
.memo-card.memo-tpl-calendar .memo-cal-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 24px;
}
.memo-card.memo-tpl-calendar .memo-cal-day {
  font-size: 62px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.02em;
  font-family: -apple-system, "Helvetica Neue", Arial, sans-serif;
}
.memo-card.memo-tpl-calendar .memo-cal-monyr {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.22em;
  margin-top: 8px;
  font-family: -apple-system, "Helvetica Neue", Arial, sans-serif;
}
.memo-card.memo-tpl-calendar .memo-cal-week {
  font-size: 12px;
  color: var(--memo-sub);
  letter-spacing: 0.16em;
  margin-top: 5px;
}
.memo-card.memo-tpl-calendar .memo-cal-line {
  width: 34px;
  height: 1px;
  background: currentColor;
  opacity: 0.35;
  margin-top: 14px;
}
.memo-card.memo-tpl-calendar .memo-body {
  margin-bottom: 24px;
}
.memo-card.memo-tpl-calendar .memo-source-block {
  display: block;
  text-align: center;
  font-size: 13px;
  color: var(--memo-sub);
  letter-spacing: 0.08em;
  line-height: 1.85;
}
.memo-card.memo-tpl-calendar .memo-watermark {
  text-align: center;
}
`
    }
  ];

  function getTemplateById(id) {
    return BUILTIN_TEMPLATES.find((t) => t.id === id) || BUILTIN_TEMPLATES[0];
  }

  function getAllTemplatesCss() {
    return BUILTIN_TEMPLATES.map((t) => t.css).join('\n');
  }

  Memo.templates = {
    BUILTIN_TEMPLATES,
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
  const MONTHS_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const WEEKDAYS_CN = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  function toChineseNum(n) {
    if (n <= 10) return CN_NUMS[n] || String(n);
    if (n < 20) return '十' + (n % 10 ? CN_NUMS[n % 10] : '');
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    return (CN_NUMS[tens] || tens) + '十' + (ones ? CN_NUMS[ones] : '');
  }

  function parseCalendarInfo(dateStr) {
    let d = new Date();
    const m = /(\d{4})[./-](\d{1,2})[./-](\d{1,2})/.exec(String(dateStr || ''));
    if (m) d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return {
      day: String(d.getDate()).padStart(2, '0'),
      monYr: `${MONTHS_EN[d.getMonth()]} · ${d.getFullYear()}`,
      week: WEEKDAYS_CN[d.getDay()]
    };
  }

  function paginateEntries(entries, settings) {
    if (settings.pageMode !== 'paged' || entries.length === 0) return [entries];
    const usableW = Math.max(200, (settings.cardWidth || 380) - 68);
    const fontSize = Math.max(12, settings.fontSize || 18);
    const charsPerLine = Math.max(10, Math.floor(usableW / (fontSize * (1 + (settings.letterSpacing || 0.04)))));
    const linePx = fontSize * (settings.lineHeight || 1.95);
    const usableH = Math.max(220, (settings.pageHeight || 540) - 180);
    const linesPerPage = Math.max(5, Math.floor(usableH / linePx));
    const budget = Math.max(60, Math.floor(charsPerLine * linesPerPage * 0.88));

    const pages = [];
    let current = [];
    let used = 0;

    for (const ent of entries) {
      const paras = String(ent.text || '').split(/\r?\n/);
      const entCost = paras.reduce((s, p) => s + Math.max(charsPerLine, p.length + charsPerLine * 0.4), 0);
      if (current.length > 0 && used + entCost > budget) {
        pages.push(current);
        current = [];
        used = 0;
      }
      current.push(ent);
      used += entCost;
    }
    if (current.length) pages.push(current);
    return pages.length ? pages : [entries];
  }

  function buildCardInlineVars(settings) {
    const pal = Memo.store.resolvePalette(settings);
    const bodyFont = resolveFontStack(settings.fontBody, settings.fontLatin);
    const vars = [
      `--memo-bg:${pal.bg}`,
      `--memo-fg:${pal.fg}`,
      `--memo-sub:${pal.sub}`,
      `--memo-accent:${pal.accent}`,
      `--memo-font-body:${bodyFont}`,
      `--memo-font-size:${settings.fontSize || 18}px`,
      `--memo-line-height:${settings.lineHeight || 1.95}`,
      `--memo-letter-spacing:${settings.letterSpacing ?? 0.04}em`,
      `--memo-card-width:${settings.cardWidth || 380}px`,
      `--memo-paper-opacity:${((settings.paperStrength ?? 22) / 100).toFixed(2)}`
    ];
    if (settings.pageMode === 'paged') {
      vars.push(`min-height:${settings.pageHeight || 540}px`);
    }
    return vars.join(';');
  }

  function renderCardsHtml(settings, draft) {
    const tpl = getTemplateById(settings.templateId);
    const pages = paginateEntries(draft.entries || [], settings);
    const total = pages.length;
    const terms = collectMaskTerms(settings, draft);
    const chatMeta = getCurrentChatMeta();

    const paperTileUrl = generatePaperTile(settings.paperTexture);
    const paperStyle = paperTileUrl ? ` style="background-image:url('${paperTileUrl}')"` : '';

    const cardClasses = [
      'memo-card',
      `memo-tpl-${tpl.id}`,
      settings.transparentBg ? 'memo-transparent' : ''
    ].filter(Boolean).join(' ');

    const cardStyle = buildCardInlineVars(settings);

    const charAv = settings.showAvatar && settings.avatarSource !== 'none'
      ? (settings.avatarSource === 'user' ? chatMeta.userAvatar : chatMeta.charAvatar)
      : '';
    const userAv = settings.showAvatar ? chatMeta.userAvatar : '';

    const authorHtml = draft.author?.trim() ? applyMaskingToText(draft.author.trim(), terms, settings) : '未命名角色';
    const userHtml = draft.userName?.trim() ? applyMaskingToText(draft.userName.trim(), terms, settings) : '我';
    const bookRaw = draft.bookName?.trim() || draft.title?.trim() || '';
    const bookHtml = bookRaw ? escapeHtml(bookRaw) : '';
    const chapterHtml = draft.chapter?.trim() ? escapeHtml(draft.chapter.trim()) : '';
    const dateHtml = settings.showDate && draft.date?.trim() ? escapeHtml(draft.date.trim()) : '';
    const watermarkHtml = settings.showWatermark && settings.watermarkText?.trim()
      ? escapeHtml(settings.watermarkText.trim())
      : '';
    const cal = parseCalendarInfo(draft.date);
    const filmHoles = Array.from({ length: 12 }, () => '<span class="memo-film-hole"></span>').join('');

    return pages.map((pageEntries, idx) => {
      const bodyHtml = pageEntries.length
        ? pageEntries.map((ent, eIdx) => {
            const divider = eIdx > 0 && ent.join === 'divider'
              ? '<div class="memo-entry-divider"><span>✦</span></div>'
              : '';
            return `${divider}<div class="memo-entry" data-entry-id="${escapeHtml(ent.id)}">${renderEntryParagraphsHtml(ent, settings, draft)}</div>`;
          }).join('')
        : '<div class="memo-entry"><p class="memo-p" style="opacity:0.45">在聊天里划选任意文字，点击「书摘」即可立即生成卡片。</p></div>';

      const pageNumHtml = total > 1 ? `<div class="memo-page-num">${toChineseNum(idx + 1)} / ${toChineseNum(total)}</div>` : '';

      return `<article class="${cardClasses}" data-template="${escapeHtml(tpl.id)}" data-page-index="${idx}" style="${cardStyle}">
  <div class="memo-paper-layer"${paperStyle}></div>
  <div class="memo-inner">
    <div class="memo-film-bar">${filmHoles}</div>
    <div class="memo-tape-strip"></div>

    <!-- Classic Head -->
    <div class="memo-classic-head">
      ${charAv ? `<img class="memo-avatar-img" src="${escapeHtml(charAv)}" crossorigin="anonymous" alt="" />` : ''}
      <div>
        <div class="memo-classic-name">${authorHtml}</div>
        ${dateHtml ? `<div class="memo-classic-date">${dateHtml}</div>` : ''}
      </div>
    </div>

    <!-- Portrait Head -->
    <div class="memo-portrait-head">
      ${charAv ? `<img class="memo-portrait-avatar" src="${escapeHtml(charAv)}" crossorigin="anonymous" alt="" />` : ''}
      <div class="memo-portrait-name">${authorHtml}</div>
      ${dateHtml ? `<div class="memo-portrait-date">${dateHtml}</div>` : ''}
      <div class="memo-portrait-line"></div>
    </div>

    <!-- Landscape Dual-Avatar Head -->
    <div class="memo-dual-avatars">
      <div class="memo-dual-imgs">
        ${charAv ? `<img class="memo-dual-img" src="${escapeHtml(charAv)}" crossorigin="anonymous" alt="" />` : ''}
        ${userAv ? `<img class="memo-dual-img" src="${escapeHtml(userAv)}" crossorigin="anonymous" alt="" />` : ''}
      </div>
      <div class="memo-dual-names">${authorHtml}<span class="memo-dual-x">×</span>${userHtml}</div>
      ${dateHtml ? `<div class="memo-dual-date">${dateHtml}</div>` : ''}
      <div class="memo-dual-line"></div>
    </div>

    <!-- Jinshu Head -->
    <div class="memo-jinshu-head">
      <div class="memo-jinshu-vtitle">${bookHtml || authorHtml}</div>
      <div class="memo-jinshu-vauthor">${bookHtml ? authorHtml : (dateHtml || '书摘')}</div>
    </div>

    <!-- Calendar Head -->
    <div class="memo-cal-block">
      <div class="memo-cal-day">${cal.day}</div>
      <div class="memo-cal-monyr">${cal.monYr}</div>
      <div class="memo-cal-week">${cal.week}</div>
      <div class="memo-cal-line"></div>
    </div>

    <!-- Main Layout (handles Mixtape left rail & Verse vertical rail cleanly) -->
    <div class="memo-main-layout">
      <div class="memo-mixtape-side">
        <div class="memo-mt-track">NO.${String(idx + 1).padStart(2, '0')}</div>
        <div class="memo-mt-side">SIDE A · 90M</div>
        <div>${authorHtml}</div>
        ${bookHtml ? `<div>${bookHtml}</div>` : ''}
        ${dateHtml ? `<div>${dateHtml}</div>` : ''}
      </div>

      <main class="memo-body">${bodyHtml}</main>

      <div class="memo-verse-side">
        <span class="memo-verse-author">${authorHtml}</span>
        ${bookHtml ? `<span>${bookHtml}</span>` : ''}
        ${dateHtml ? `<span>${dateHtml}</span>` : ''}
      </div>
    </div>

    <!-- Source / Attribution Block -->
    <div class="memo-source-block">
      ${(bookHtml || chapterHtml) ? `<div class="memo-source-title">${bookHtml}${chapterHtml ? ' · ' + chapterHtml : ''}</div>` : ''}
      <div class="memo-source-author">${authorHtml}${dateHtml ? ' · ' + dateHtml : ''}</div>
    </div>

    <div class="memo-tape-strip is-bottom"></div>
    ${pageNumHtml}
    ${watermarkHtml ? `<div class="memo-watermark">${watermarkHtml}</div>` : ''}
    <div class="memo-film-bar">${filmHoles}</div>
  </div>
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
  const { host, doc, listen, onCleanup, toast } = Memo.env;

  let bubbleHost = null;
  let bubbleShadow = null;
  let anchorBanner = null;
  let basketPill = null;

  let selectionTimer = null;
  let isTouchPointer = false;
  let currentSelectionText = '';
  let currentRange = null;
  let currentSourceMes = null;

  // Two-point selection anchor (like book-excerpt's 「两点选线」)
  let startAnchor = null; // { node, offset, mesEl }

  /* =========================================================
   * 1. Prose Extractor (preserves *italic* and ~~strike~~)
   * ========================================================= */
  function extractProseWithMarkdown(rootEl) {
    const parts = [];
    const OMIT = 'script,style,noscript,template,button,input,textarea,select,svg,.mes_buttons,.mes_edit_buttons,.mes_reasoning,.mes_reasoning_details,.mes_edit_area,[hidden],[aria-hidden="true"]';
    const BLOCK = /^(p|div|li|blockquote|h[1-6]|section|article|tr)$/i;

    function pushNewline() {
      if (parts.length && !parts[parts.length - 1].endsWith('\n')) parts.push('\n');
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
      if (tag === 'br') { parts.push('\n'); return; }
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
    return parts.join('').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function extractFormattedRangeText(range) {
    try {
      const frag = range.cloneContents();
      const div = doc.createElement('div');
      div.appendChild(frag);
      return extractProseWithMarkdown(div);
    } catch (_) {
      return range.toString().trim();
    }
  }

  /* =========================================================
   * 2. Compact WeRead-Style Floating Selection Bar
   * ========================================================= */
  function ensureBubble() {
    if (bubbleHost && bubbleHost.isConnected) return;
    bubbleHost = doc.createElement('div');
    bubbleHost.id = 'memo-selection-bubble-host';
    bubbleHost.style.cssText = 'position:fixed;z-index:2147483645;display:none;pointer-events:auto;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation;';
    bubbleShadow = bubbleHost.attachShadow({ mode: 'open' });
    bubbleShadow.innerHTML = `
      <style>
        :host { all: initial; }
        .bar {
          display: flex;
          align-items: center;
          gap: 2px;
          padding: 4px;
          border-radius: 999px;
          background: rgba(24, 24, 27, 0.94);
          border: 1px solid rgba(255, 255, 255, 0.14);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.36);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
        }
        button {
          appearance: none;
          border: 0;
          background: transparent;
          color: #f3f1ec;
          font-size: 13px;
          font-weight: 500;
          padding: 6px 12px;
          border-radius: 999px;
          cursor: pointer;
          white-space: nowrap;
          line-height: 1.2;
          transition: background 0.14s;
        }
        button:hover, button:active {
          background: rgba(255, 255, 255, 0.14);
        }
        #btn-card {
          color: #f2cf8d;
          font-weight: 600;
        }
        .sep {
          width: 1px;
          height: 13px;
          background: rgba(255, 255, 255, 0.16);
        }
      </style>
      <div class="bar">
        <button id="btn-card" type="button">书摘</button>
        <span class="sep"></span>
        <button id="btn-collect" type="button">+ 收集</button>
        <span class="sep"></span>
        <button id="btn-anchor" type="button">设为开头</button>
      </div>
    `;

    const stop = (e) => {
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
    };
    bubbleShadow.addEventListener('mousedown', stop);
    bubbleShadow.addEventListener('pointerdown', (e) => e.stopPropagation());
    bubbleShadow.addEventListener('contextmenu', (e) => e.preventDefault());

    // Direct open card with this selection
    bubbleShadow.getElementById('btn-card').addEventListener('click', (e) => {
      e.stopPropagation();
      if (!currentSelectionText) { hideBubble(); return; }
      const sourceChar = currentSourceMes?.querySelector('.name_text')?.textContent?.trim() || '';
      const mesId = currentSourceMes?.getAttribute('mesid') || null;
      // If basket already has items, append; otherwise set as clean single excerpt
      if (Memo.store.getDraft().entries.length > 0) {
        Memo.store.addEntry(currentSelectionText, { sourceChar, mesId });
      } else {
        Memo.store.setSingleEntry(currentSelectionText, { sourceChar, mesId });
      }
      clearStartAnchor();
      try { doc.getSelection()?.removeAllRanges(); } catch (_) {}
      hideBubble();
      Memo.editor.open();
    });

    // Add to multi-excerpt basket without leaving reading
    bubbleShadow.getElementById('btn-collect').addEventListener('click', (e) => {
      e.stopPropagation();
      if (!currentSelectionText) { hideBubble(); return; }
      const sourceChar = currentSourceMes?.querySelector('.name_text')?.textContent?.trim() || '';
      const mesId = currentSourceMes?.getAttribute('mesid') || null;
      Memo.store.addEntry(currentSelectionText, { sourceChar, mesId });
      clearStartAnchor();
      try { doc.getSelection()?.removeAllRanges(); } catch (_) {}
      hideBubble();
      syncBasketPill();
      toast(`已收集第 ${Memo.store.getDraft().entries.length} 段，可继续选字或点右下角「书摘篮」出图`, 'success');
    });

    // Two-point range selection: 设为开头 / 设为结尾
    bubbleShadow.getElementById('btn-anchor').addEventListener('click', (e) => {
      e.stopPropagation();
      if (!currentRange) { hideBubble(); return; }

      if (!startAnchor) {
        startAnchor = {
          node: currentRange.startContainer,
          offset: currentRange.startOffset,
          mesEl: currentSourceMes
        };
        try { doc.getSelection()?.removeAllRanges(); } catch (_) {}
        hideBubble();
        showAnchorBanner();
        return;
      }

      // Complete two-point range!
      try {
        const merged = doc.createRange();
        const cmp = startAnchor.node.compareDocumentPosition(currentRange.endContainer);
        if (cmp & Node.DOCUMENT_POSITION_PRECEDING) {
          // User selected end before start -> swap gracefully
          merged.setStart(currentRange.startContainer, currentRange.startOffset);
          merged.setEnd(startAnchor.node, startAnchor.offset);
        } else {
          merged.setStart(startAnchor.node, startAnchor.offset);
          merged.setEnd(currentRange.endContainer, currentRange.endOffset);
        }
        const sel = doc.getSelection();
        sel.removeAllRanges();
        sel.addRange(merged);
        clearStartAnchor();
        checkSelection();
      } catch (_) {
        clearStartAnchor();
        toast('起止点不在同一对话区域，请重新设置开头', 'warning');
      }
    });

    doc.body.appendChild(bubbleHost);
  }

  function showAnchorBanner() {
    if (!anchorBanner || !anchorBanner.isConnected) {
      anchorBanner = doc.createElement('div');
      anchorBanner.id = 'memo-anchor-banner';
      anchorBanner.style.cssText = [
        'position:fixed', 'left:50%', 'bottom:max(20px, env(safe-area-inset-bottom))',
        'transform:translateX(-50%)', 'z-index:2147483644',
        'display:flex', 'align-items:center', 'gap:10px',
        'padding:8px 14px', 'border-radius:999px',
        'background:rgba(24,24,27,0.94)', 'color:#f3f1ec',
        'border:1px solid rgba(242,207,141,0.45)',
        'box-shadow:0 8px 24px rgba(0,0,0,0.35)',
        'font-size:12px', 'font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif',
        'white-space:nowrap'
      ].join(';');
      anchorBanner.innerHTML = `<span style="color:#f2cf8d;">已设开头</span><span>请选中结尾几个字，点「设为结尾」</span>`;
      const cancel = doc.createElement('button');
      cancel.type = 'button';
      cancel.textContent = '取消';
      cancel.style.cssText = 'border:0;background:rgba(255,255,255,0.14);color:#fff;border-radius:999px;padding:3px 10px;font-size:12px;cursor:pointer;';
      cancel.onclick = clearStartAnchor;
      anchorBanner.appendChild(cancel);
      doc.body.appendChild(anchorBanner);
    }
    anchorBanner.style.display = 'flex';
  }

  function clearStartAnchor() {
    startAnchor = null;
    if (anchorBanner) anchorBanner.style.display = 'none';
  }

  function syncBasketPill() {
    const count = Memo.store.getDraft().entries.length;
    if (count <= 0) {
      if (basketPill) basketPill.style.display = 'none';
      return;
    }
    if (!basketPill || !basketPill.isConnected) {
      basketPill = doc.createElement('button');
      basketPill.id = 'memo-basket-pill';
      basketPill.type = 'button';
      basketPill.style.cssText = [
        'position:fixed', 'right:16px', 'bottom:max(72px, calc(env(safe-area-inset-bottom) + 56px))',
        'z-index:2147483630', 'border:1px solid rgba(242,207,141,0.45)',
        'background:rgba(24,24,27,0.92)', 'color:#f2cf8d',
        'border-radius:999px', 'padding:8px 14px', 'font-size:13px', 'font-weight:600',
        'box-shadow:0 6px 20px rgba(0,0,0,0.32)', 'backdrop-filter:blur(10px)',
        'cursor:pointer', 'font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif'
      ].join(';');
      basketPill.onclick = () => Memo.editor.open();
      doc.body.appendChild(basketPill);
    }
    basketPill.textContent = `书摘篮 (${count})`;
    basketPill.style.display = Memo.editor.isOpen() ? 'none' : 'inline-flex';
  }

  function hideBubble() {
    currentSelectionText = '';
    currentRange = null;
    currentSourceMes = null;
    if (bubbleHost) bubbleHost.style.display = 'none';
  }

  function checkSelection() {
    if (Memo.env.isDisposed() || Memo.editor.isOpen()) return;
    const sel = doc.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) {
      hideBubble();
      return;
    }
    const range = sel.getRangeAt(0);
    const toEl = (n) => (n && n.nodeType === 1 ? n : n?.parentElement);
    const startMes = toEl(range.startContainer)?.closest?.('#chat .mes');
    const endMes = toEl(range.endContainer)?.closest?.('#chat .mes');
    if (!startMes || !endMes) {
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
    currentSelectionText = text;
    currentRange = range.cloneRange();
    currentSourceMes = startMes;

    bubbleShadow.getElementById('btn-anchor').textContent = startAnchor ? '设为结尾' : '设为开头';
    bubbleHost.style.display = 'block';

    const box = bubbleHost.getBoundingClientRect();
    const vv = host.visualViewport;
    const vx = vv?.offsetLeft || 0;
    const vy = vv?.offsetTop || 0;
    const vw = vv?.width || host.innerWidth;
    const vh = vv?.height || host.innerHeight;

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
    selectionTimer = setTimeout(checkSelection, isTouchPointer ? 85 : 45);
  }

  function initPicker() {
    // Crucial: When cone97218-alt/read enters excerpt mode (body.twt-excerpt-active),
    // automatically restore direct text selection right on the current reading page!
    const unlockStyle = doc.createElement('style');
    unlockStyle.id = 'memo-read-unlock-style';
    unlockStyle.textContent = `
      body.twt-excerpt-active #chat,
      body.twt-excerpt-active #chat .mes_text,
      body.twt-excerpt-active #chat .mes_text * {
        -webkit-user-select: text !important;
        user-select: text !important;
        -webkit-touch-callout: default !important;
      }
    `;
    doc.head.appendChild(unlockStyle);
    onCleanup(() => unlockStyle.remove());

    listen(doc, 'pointerdown', (e) => {
      if (e.pointerType) isTouchPointer = e.pointerType !== 'mouse';
    }, { capture: true, passive: true });

    listen(doc, 'selectionchange', queueCheckSelection);
    listen(doc, 'pointerup', queueCheckSelection, { passive: true });
    if (host.visualViewport) {
      listen(host.visualViewport, 'resize', queueCheckSelection);
      listen(host.visualViewport, 'scroll', queueCheckSelection);
    }

    Memo.store.subscribe(syncBasketPill);
    syncBasketPill();

    onCleanup(() => {
      clearTimeout(selectionTimer);
      hideBubble();
      clearStartAnchor();
      if (bubbleHost) bubbleHost.remove();
      if (anchorBanner) anchorBanner.remove();
      if (basketPill) basketPill.remove();
    });
  }

  Memo.picker = {
    init: initPicker,
    hideBubble,
    syncBasketPill,
    clearStartAnchor
  };

  }

  /* ===== src/ui/editor-css.js ===== */
  {
  // WeRead / book-excerpt inspired minimalist dark frosted modal & slide-up bottom drawers
  const EDITOR_UI_CSS = `
#memo-studio-overlay {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100dvh !important;
  z-index: 2147483640 !important;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(10, 10, 14, 0.78);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  color: #f2f0ec;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif;
  opacity: 0;
  transition: opacity 0.18s ease;
  overflow: hidden;
  padding: max(16px, env(safe-area-inset-top)) 14px max(16px, env(safe-area-inset-bottom)) 14px;
  box-sizing: border-box;
}

#memo-studio-overlay.is-open {
  opacity: 1;
}

#memo-studio-overlay *, #memo-studio-overlay *::before, #memo-studio-overlay *::after {
  box-sizing: border-box;
}

/* Center floating card stage */
.memo-stage {
  flex: 1 1 auto;
  width: 100%;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 0 18px;
  -webkit-overflow-scrolling: touch;
}

.memo-stage-cards {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  transform-origin: top center;
}

.memo-card-shell {
  box-shadow: 0 20px 56px rgba(0, 0, 0, 0.48);
  border-radius: 10px;
}

/* Inline secondary mark bar */
.memo-mark-bar {
  position: sticky;
  bottom: 8px;
  z-index: 12;
  display: none;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(24, 24, 28, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
}
.memo-mark-bar.is-visible { display: inline-flex; }
.memo-mark-bar button {
  appearance: none; border: 0; background: rgba(255,255,255,0.12); color: #fff;
  font-size: 12px; padding: 4px 10px; border-radius: 999px; cursor: pointer;
}

/* Clean bottom action pill bar */
.memo-action-bar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 8px;
  z-index: 10;
}

.memo-pill-btn {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.12);
  color: #f5f3ee;
  padding: 9px 16px;
  font-size: 13px;
  font-weight: 500;
  border-radius: 999px;
  cursor: pointer;
  letter-spacing: 0.04em;
  white-space: nowrap;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s ease, transform 0.1s ease, border-color 0.15s ease;
}

.memo-pill-btn:hover { background: rgba(255, 255, 255, 0.22); }
.memo-pill-btn:active { transform: scale(0.96); }
.memo-pill-btn.is-active {
  background: #e6c286;
  color: #181510;
  border-color: #e6c286;
}
.memo-pill-btn.is-primary {
  background: #e6c286;
  color: #181510;
  border-color: #e6c286;
  font-weight: 600;
  padding: 9px 20px;
}
.memo-pill-btn.is-primary:hover { filter: brightness(1.06); }

/* Slide-up WeRead Bottom Drawer */
.memo-drawer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  max-height: 76dvh;
  display: none;
  flex-direction: column;
  background: rgba(26, 26, 30, 0.97);
  color: #f0eee9;
  border-top-left-radius: 18px;
  border-top-right-radius: 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 -12px 36px rgba(0, 0, 0, 0.55);
  transform: translateY(100%);
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  padding: 10px 18px max(16px, env(safe-area-inset-bottom));
}

.memo-drawer.is-shown { display: flex; }
.memo-drawer.is-in { transform: translateY(0); }

.memo-drawer-handle {
  width: 38px;
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
  margin: 0 auto 14px;
  flex: 0 0 auto;
}

.memo-drawer-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.memo-drawer-sec {
  margin-bottom: 16px;
}

.memo-drawer-sec h4 {
  margin: 0 0 9px;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.2em;
  color: rgba(255, 255, 255, 0.55);
  text-transform: uppercase;
}

/* Horizontal scrolling chip rows (Templates / Colors / Fonts) */
.memo-hrow {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.memo-hrow::-webkit-scrollbar { display: none; }

.memo-dchip {
  flex: 0 0 auto;
  appearance: none;
  padding: 9px 17px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.08);
  color: #f0eee9;
  font-size: 13px;
  cursor: pointer;
  border: 1.5px solid transparent;
  letter-spacing: 0.05em;
  white-space: nowrap;
  transition: border-color 0.15s, background 0.15s, color 0.15s;
}

.memo-dchip.is-active {
  border-color: #e6c286;
  background: rgba(230, 194, 134, 0.16);
  color: #f2cf8d;
}

/* Color swatch circles */
.memo-color-dot {
  flex: 0 0 auto;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.18);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
  transition: transform 0.12s, border-color 0.15s;
}

.memo-color-dot.is-active {
  border-color: #e6c286;
  box-shadow: 0 0 0 2px rgba(230, 194, 134, 0.45);
  transform: scale(1.08);
}

/* Clean slider rows */
.memo-slider-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 7px 0;
  font-size: 13px;
}
.memo-slider-lbl {
  flex: 0 0 42px;
  color: rgba(255, 255, 255, 0.68);
  font-size: 12px;
}
.memo-slider-row input[type="range"] {
  flex: 1 1 auto;
  min-width: 0;
  accent-color: #e6c286;
}
.memo-slider-val {
  flex: 0 0 46px;
  text-align: right;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.56);
}

/* Edit sheet sub-tabs & inputs */
.memo-subtabs {
  display: flex;
  gap: 6px;
  margin-bottom: 14px;
}

.memo-input,
.memo-textarea {
  width: 100%;
  background: rgba(255, 255, 255, 0.08);
  color: #f5f3ee;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 13px;
  font-family: inherit;
  outline: none;
}
.memo-input:focus, .memo-textarea:focus {
  border-color: rgba(230, 194, 134, 0.6);
}
.memo-textarea {
  min-height: 82px;
  resize: vertical;
  line-height: 1.6;
}

.memo-form-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
  font-size: 13px;
}
.memo-form-row label {
  flex: 0 0 64px;
  color: rgba(255, 255, 255, 0.68);
  font-size: 12px;
}

.memo-entry-box {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  border-radius: 12px;
  padding: 10px;
  margin-bottom: 10px;
}
.memo-entry-box-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.65);
}

.memo-mini-btn {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #f0eee9;
  font-size: 11px;
  padding: 4px 8px;
  border-radius: 7px;
  cursor: pointer;
}

.memo-drawer-done {
  flex: 0 0 auto;
  margin-top: 12px;
  width: 100%;
  padding: 11px;
  border: 0;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background: transparent;
  color: #e6c286;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

@media (min-width: 720px) {
  .memo-drawer {
    left: 50%;
    right: auto;
    width: min(560px, 92vw);
    transform: translate(-50%, 100%);
  }
  .memo-drawer.is-in {
    transform: translate(-50%, 0);
  }
}
`;

  Memo.editorCss = EDITOR_UI_CSS;

  }

  /* ===== src/ui/editor.js ===== */
  {
  const { host, doc, onCleanup, toast, escapeHtml } = Memo.env;

  let overlayEl = null;
  let activeDrawer = ''; // '' | 'style' | 'typo' | 'edit' | 'save'
  let activeEditSub = 'text'; // 'text' | 'meta' | 'mask'
  let exportedFiles = [];
  let isExporting = false;
  let pendingMarkRange = null;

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
    activeDrawer = '';
    if (overlayEl) {
      overlayEl.remove();
      overlayEl = null;
    }
    if (Memo.picker?.syncBasketPill) Memo.picker.syncBasketPill();
  }

  function open() {
    Memo.store.syncMetaFromCurrentChat(false);
    if (isOpen()) {
      renderPreview();
      return;
    }

    const s = Memo.store.getSettings();
    Memo.fonts.ensureFontLoaded(s.fontBody);

    overlayEl = doc.createElement('div');
    overlayEl.id = 'memo-studio-overlay';
    overlayEl.innerHTML = `
      <div class="memo-stage" id="memo-stage">
        <div class="memo-stage-cards" id="memo-stage-cards"></div>
        <div class="memo-mark-bar" id="memo-mark-bar">
          <button type="button" data-mk="highlight">荧光笔</button>
          <button type="button" data-mk="underline">下划线</button>
          <button type="button" data-mk="circle">圈画</button>
          <button type="button" data-mk="accent">强调色</button>
        </div>
      </div>

      <div class="memo-action-bar" id="memo-action-bar">
        <button type="button" class="memo-pill-btn" data-dr="style">样式</button>
        <button type="button" class="memo-pill-btn" data-dr="typo">排版</button>
        <button type="button" class="memo-pill-btn" data-dr="edit">编辑</button>
        <button type="button" class="memo-pill-btn is-primary" id="memo-btn-save">保存图片</button>
        <button type="button" class="memo-pill-btn" id="memo-btn-close">关闭</button>
      </div>

      <div class="memo-drawer" id="memo-drawer">
        <div class="memo-drawer-handle"></div>
        <div class="memo-drawer-scroll" id="memo-drawer-scroll"></div>
        <button type="button" class="memo-drawer-done" id="memo-drawer-done">完成</button>
      </div>
    `;

    // Backdrop click: close drawer first, or close modal
    overlayEl.querySelector('#memo-stage').addEventListener('click', (e) => {
      if (e.target.closest('.memo-card-shell') || e.target.closest('.memo-mark-bar')) return;
      if (activeDrawer) closeDrawer();
      else close();
    });

    overlayEl.querySelector('#memo-btn-close').onclick = close;
    overlayEl.querySelector('#memo-drawer-done').onclick = closeDrawer;
    overlayEl.querySelector('#memo-btn-save').onclick = () => openDrawer('save');

    overlayEl.querySelectorAll('[data-dr]').forEach((btn) => {
      btn.onclick = () => {
        const target = btn.dataset.dr;
        if (activeDrawer === target) closeDrawer();
        else openDrawer(target);
      };
    });

    // Inline secondary marking inside preview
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
    void overlayEl.offsetWidth;
    overlayEl.classList.add('is-open');
    if (Memo.picker?.syncBasketPill) Memo.picker.syncBasketPill();

    renderPreview();
  }

  function openDrawer(name) {
    if (!isOpen()) return;
    activeDrawer = name;
    overlayEl.querySelectorAll('[data-dr]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.dr === name);
    });
    const drawer = overlayEl.querySelector('#memo-drawer');
    renderDrawerContent();
    drawer.classList.add('is-shown');
    void drawer.offsetWidth;
    drawer.classList.add('is-in');
  }

  function closeDrawer() {
    if (!isOpen()) return;
    activeDrawer = '';
    overlayEl.querySelectorAll('[data-dr]').forEach((b) => b.classList.remove('is-active'));
    const drawer = overlayEl.querySelector('#memo-drawer');
    drawer.classList.remove('is-in');
    setTimeout(() => {
      if (!activeDrawer && drawer) drawer.classList.remove('is-shown');
    }, 220);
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

    const cardsHtml = Memo.renderer.renderCardsHtml(s, d);
    wrap.innerHTML = cardsHtml.map((html) => `<div class="memo-card-shell">${html}</div>`).join('');

    const firstCard = wrap.querySelector('.memo-card');
    if (firstCard && stage) {
      const availW = Math.max(260, stage.clientWidth - 20);
      const cardW = firstCard.offsetWidth || s.cardWidth || 380;
      const scale = cardW > availW ? availW / cardW : 1;
      wrap.style.transform = scale < 0.99 ? `scale(${scale.toFixed(3)})` : '';
    }
  }

  function renderDrawerContent() {
    if (!isOpen() || !activeDrawer) return;
    const box = overlayEl.querySelector('#memo-drawer-scroll');
    if (activeDrawer === 'style') renderStyleDrawer(box);
    else if (activeDrawer === 'typo') renderTypoDrawer(box);
    else if (activeDrawer === 'edit') renderEditDrawer(box);
    else if (activeDrawer === 'save') renderSaveDrawer(box);
  }

  /* ===== Drawer 1: WeRead Style Drawer (Templates / 17 Colors / Fonts) ===== */
  function renderStyleDrawer(box) {
    const s = Memo.store.getSettings();
    const fonts = Memo.fonts.getAllBodyFonts();

    box.innerHTML = `
      <div class="memo-drawer-sec">
        <h4>版式</h4>
        <div class="memo-hrow">
          ${Memo.templates.BUILTIN_TEMPLATES.map((t) =>
            `<button type="button" class="memo-dchip${t.id === s.templateId ? ' is-active' : ''}" data-tpl="${t.id}">${escapeHtml(t.name)}</button>`
          ).join('')}
        </div>
      </div>

      <div class="memo-drawer-sec">
        <h4>配色</h4>
        <div class="memo-hrow" style="align-items:center;padding:4px 2px;">
          <button type="button" class="memo-color-dot${s.colorId === 'custom' ? ' is-active' : ''}" id="memo-color-custom" style="background:conic-gradient(#e8b37b,#ebd0d2,#c8d6cd,#799ec7,#e8b37b);color:#111;" title="自定义">自</button>
          ${Memo.store.COLOR_PRESETS.map((c) =>
            `<button type="button" class="memo-color-dot${c.id === s.colorId ? ' is-active' : ''}" data-cid="${c.id}" style="background:${c.bg};color:${c.fg};" title="${escapeHtml(c.name)}">${escapeHtml(c.name.slice(0, 1))}</button>`
          ).join('')}
        </div>
        ${s.colorId === 'custom' ? `
          <div style="display:flex;gap:14px;align-items:center;margin-top:10px;font-size:12px;">
            <label style="display:flex;align-items:center;gap:6px;">背景 <input type="color" id="memo-cbg" value="${s.customBg}" /></label>
            <label style="display:flex;align-items:center;gap:6px;">文字 <input type="color" id="memo-cfg" value="${s.customFg}" /></label>
          </div>
        ` : ''}
      </div>

      <div class="memo-drawer-sec">
        <h4>字体</h4>
        <div class="memo-hrow">
          ${fonts.map((f) =>
            `<button type="button" class="memo-dchip${f.id === s.fontBody ? ' is-active' : ''}" data-fid="${f.id}" style="font-family:${escapeHtml(f.stack)};">${escapeHtml(f.name)}</button>`
          ).join('')}
        </div>
      </div>
    `;

    box.querySelectorAll('[data-tpl]').forEach((b) => {
      b.onclick = () => {
        Memo.store.updateSettings({ templateId: b.dataset.tpl });
        renderStyleDrawer(box);
      };
    });
    box.querySelectorAll('[data-cid]').forEach((b) => {
      b.onclick = () => {
        Memo.store.updateSettings({ colorId: b.dataset.cid });
        renderStyleDrawer(box);
      };
    });
    box.querySelector('#memo-color-custom').onclick = () => {
      Memo.store.updateSettings({ colorId: 'custom' });
      renderStyleDrawer(box);
    };
    const cbg = box.querySelector('#memo-cbg');
    if (cbg) cbg.oninput = () => Memo.store.updateSettings({ customBg: cbg.value });
    const cfg = box.querySelector('#memo-cfg');
    if (cfg) cfg.oninput = () => Memo.store.updateSettings({ customFg: cfg.value });

    box.querySelectorAll('[data-fid]').forEach((b) => {
      b.onclick = async () => {
        const fid = b.dataset.fid;
        await Memo.fonts.ensureFontLoaded(fid);
        Memo.store.updateSettings({ fontBody: fid });
        renderStyleDrawer(box);
      };
    });
  }

  /* ===== Drawer 2: Typography & Paper Texture ===== */
  function renderTypoDrawer(box) {
    const s = Memo.store.getSettings();
    box.innerHTML = `
      <div class="memo-drawer-sec">
        <h4>字号 · 行距 · 字距 · 宽度</h4>
        <div class="memo-slider-row">
          <span class="memo-slider-lbl">字号</span>
          <input type="range" id="t-fs" min="13" max="28" step="1" value="${s.fontSize}" />
          <span class="memo-slider-val" id="t-fs-v">${s.fontSize}px</span>
        </div>
        <div class="memo-slider-row">
          <span class="memo-slider-lbl">行距</span>
          <input type="range" id="t-lh" min="1.4" max="2.6" step="0.05" value="${s.lineHeight}" />
          <span class="memo-slider-val" id="t-lh-v">${s.lineHeight}</span>
        </div>
        <div class="memo-slider-row">
          <span class="memo-slider-lbl">字距</span>
          <input type="range" id="t-ls" min="0" max="0.2" step="0.01" value="${s.letterSpacing}" />
          <span class="memo-slider-val" id="t-ls-v">${s.letterSpacing}em</span>
        </div>
        <div class="memo-slider-row">
          <span class="memo-slider-lbl">宽度</span>
          <input type="range" id="t-cw" min="320" max="540" step="10" value="${s.cardWidth}" />
          <span class="memo-slider-val" id="t-cw-v">${s.cardWidth}px</span>
        </div>
      </div>

      <div class="memo-drawer-sec">
        <h4>纸纹质感</h4>
        <div class="memo-hrow">
          ${Memo.papers.PAPER_PRESETS.filter((p) => p.id !== 'auto').map((p) =>
            `<button type="button" class="memo-dchip${p.id === s.paperTexture ? ' is-active' : ''}" data-paper="${p.id}">${escapeHtml(p.name)}</button>`
          ).join('')}
        </div>
      </div>

      <div class="memo-drawer-sec">
        <h4>细节选项</h4>
        <div class="memo-hrow">
          <button type="button" class="memo-dchip${s.pageMode === 'long' ? ' is-active' : ''}" id="t-pm">${s.pageMode === 'long' ? '完整长图' : '自动分页'}</button>
          <button type="button" class="memo-dchip${s.quoteHighlight ? ' is-active' : ''}" id="t-qh">引号变色</button>
          <button type="button" class="memo-dchip${s.keepItalic ? ' is-active' : ''}" id="t-it">保留斜体</button>
          <button type="button" class="memo-dchip${s.keepStrike ? ' is-active' : ''}" id="t-st">保留删除线</button>
        </div>
      </div>

      <div class="memo-drawer-sec">
        <h4>安装自定义字体</h4>
        <div style="display:flex;gap:8px;margin-bottom:8px;">
          <input class="memo-input" id="t-furl" placeholder="粘贴字体 CSS / @import / ttf 链接" />
          <button type="button" class="memo-dchip" id="t-furl-go">安装</button>
        </div>
        <input type="file" id="t-ffile" accept=".ttf,.otf,.woff,.woff2" style="display:none;" />
        <button type="button" class="memo-dchip" id="t-ffile-btn">从本地导入字体文件</button>
      </div>
    `;

    const bindR = (id, key, suf, fn = Number) => {
      const inp = box.querySelector('#' + id);
      const val = box.querySelector('#' + id + '-v');
      inp.oninput = () => {
        const v = fn(inp.value);
        val.textContent = v + suf;
        Memo.store.updateSettings({ [key]: v });
      };
    };
    bindR('t-fs', 'fontSize', 'px', Number);
    bindR('t-lh', 'lineHeight', '', parseFloat);
    bindR('t-ls', 'letterSpacing', 'em', parseFloat);
    bindR('t-cw', 'cardWidth', 'px', Number);

    box.querySelectorAll('[data-paper]').forEach((b) => {
      b.onclick = () => { Memo.store.updateSettings({ paperTexture: b.dataset.paper }); renderTypoDrawer(box); };
    });
    box.querySelector('#t-pm').onclick = () => { Memo.store.updateSettings({ pageMode: s.pageMode === 'long' ? 'paged' : 'long' }); renderTypoDrawer(box); };
    box.querySelector('#t-qh').onclick = () => { Memo.store.updateSettings({ quoteHighlight: !s.quoteHighlight }); renderTypoDrawer(box); };
    box.querySelector('#t-it').onclick = () => { Memo.store.updateSettings({ keepItalic: !s.keepItalic }); renderTypoDrawer(box); };
    box.querySelector('#t-st').onclick = () => { Memo.store.updateSettings({ keepStrike: !s.keepStrike }); renderTypoDrawer(box); };

    box.querySelector('#t-furl-go').onclick = async () => {
      try {
        const id = await Memo.fonts.addFontFromUrl(box.querySelector('#t-furl').value);
        Memo.store.updateSettings({ fontBody: id });
        toast('字体已安装', 'success');
      } catch (e) { toast(e.message, 'error'); }
    };
    const ff = box.querySelector('#t-ffile');
    box.querySelector('#t-ffile-btn').onclick = () => ff.click();
    ff.onchange = async () => {
      if (!ff.files?.[0]) return;
      try {
        const id = await Memo.fonts.addFontFromFile(ff.files[0]);
        Memo.store.updateSettings({ fontBody: id });
        toast('本地字体已安装', 'success');
      } catch (e) { toast(e.message, 'error'); }
    };
  }

  /* ===== Drawer 3: Edit Text / Attribution / Privacy Masking ===== */
  function renderEditDrawer(box) {
    const s = Memo.store.getSettings();
    const d = Memo.store.getDraft();

    let inner = '';
    if (activeEditSub === 'text') {
      inner = `
        <div style="display:flex;gap:8px;margin-bottom:10px;">
          <button type="button" class="memo-mini-btn" id="e-add">+ 新增段落</button>
          ${d.entries.length ? '<button type="button" class="memo-mini-btn" id="e-clr" style="color:#f0948c;margin-left:auto;">清空草稿</button>' : ''}
        </div>
        ${d.entries.map((e, i) => `
          <div class="memo-entry-box" data-eid="${e.id}">
            <div class="memo-entry-box-head">
              <span>第 ${i + 1} 段</span>
              <div style="display:flex;gap:5px;">
                ${i > 0 ? `<button type="button" class="memo-mini-btn" data-act="join">${e.join === 'divider' ? '✦ 分隔' : '衔接'}</button>` : ''}
                ${i > 0 ? '<button type="button" class="memo-mini-btn" data-act="up">↑</button>' : ''}
                ${i < d.entries.length - 1 ? '<button type="button" class="memo-mini-btn" data-act="down">↓</button>' : ''}
                <button type="button" class="memo-mini-btn" data-act="del" style="color:#f0948c;">删</button>
              </div>
            </div>
            <textarea class="memo-textarea" data-act="edit">${escapeHtml(e.text)}</textarea>
          </div>
        `).join('')}
      `;
    } else if (activeEditSub === 'meta') {
      inner = `
        <div class="memo-form-row"><label>书名</label><input class="memo-input" id="m-book" value="${escapeHtml(d.bookName)}" placeholder="书名或标题" /></div>
        <div class="memo-form-row"><label>章名</label><input class="memo-input" id="m-chap" value="${escapeHtml(d.chapter)}" placeholder="可选章节名" /></div>
        <div class="memo-form-row"><label>角色/作者</label><input class="memo-input" id="m-author" value="${escapeHtml(d.author)}" /></div>
        <div class="memo-form-row"><label>日期</label><input class="memo-input" id="m-date" value="${escapeHtml(d.date)}" /></div>
        <div class="memo-hrow" style="margin:10px 0;">
          ${[['char', '角色头像'], ['user', '用户头像'], ['none', '无头像']].map(([k, lb]) =>
            `<button type="button" class="memo-dchip${s.avatarSource === k ? ' is-active' : ''}" data-av="${k}">${lb}</button>`
          ).join('')}
          <button type="button" class="memo-dchip${s.showWatermark ? ' is-active' : ''}" id="m-wm-tog">水印</button>
        </div>
        ${s.showWatermark ? `<div class="memo-form-row"><label>水印文字</label><input class="memo-input" id="m-wm" value="${escapeHtml(s.watermarkText)}" /></div>` : ''}
      `;
    } else {
      inner = `
        <div class="memo-hrow" style="margin-bottom:12px;">
          <button type="button" class="memo-dchip${s.maskChar ? ' is-active' : ''}" id="mk-c">打码角色名</button>
          <button type="button" class="memo-dchip${s.maskUser ? ' is-active' : ''}" id="mk-u">打码用户名</button>
        </div>
        <div class="memo-hrow" style="margin-bottom:12px;">
          ${[['black', '涂黑块'], ['symbol', '██符号'], ['custom', '自定义词'], ['pixel', '像素小动物']].map(([k, lb]) =>
            `<button type="button" class="memo-dchip${s.maskStyle === k ? ' is-active' : ''}" data-ms="${k}">${lb}</button>`
          ).join('')}
        </div>
        ${s.maskStyle === 'custom' ? `<div class="memo-form-row"><label>替换词</label><input class="memo-input" id="mk-cu" value="${escapeHtml(s.maskCustomText)}" /></div>` : ''}
        ${s.maskStyle === 'pixel' ? `
          <div class="memo-hrow" style="margin-bottom:10px;">
            ${Object.entries(Memo.typography.PIXEL_ICONS).map(([k, v]) =>
              `<button type="button" class="memo-dchip${s.maskPixelKind === k ? ' is-active' : ''}" data-px="${k}" style="display:inline-flex;align-items:center;gap:5px;">${v.svg}${v.label}</button>`
            ).join('')}
          </div>
        ` : ''}
        <textarea class="memo-textarea" id="mk-ex" placeholder="额外打码词（逗号或换行分隔）">${escapeHtml(s.maskExtraWords)}</textarea>
      `;
    }

    box.innerHTML = `
      <div class="memo-subtabs">
        ${[['text', '正文草稿'], ['meta', '出处信息'], ['mask', '隐私打码']].map(([k, lb]) =>
          `<button type="button" class="memo-dchip${activeEditSub === k ? ' is-active' : ''}" data-sub="${k}" style="padding:6px 14px;font-size:12px;">${lb}</button>`
        ).join('')}
      </div>
      ${inner}
    `;

    box.querySelectorAll('[data-sub]').forEach((b) => {
      b.onclick = () => { activeEditSub = b.dataset.sub; renderEditDrawer(box); };
    });

    if (activeEditSub === 'text') {
      box.querySelector('#e-add').onclick = () => { Memo.store.addEntry('在这里输入文字…'); renderEditDrawer(box); };
      const clr = box.querySelector('#e-clr');
      if (clr) clr.onclick = () => { Memo.store.clearEntries(); renderEditDrawer(box); };
      box.querySelectorAll('.memo-entry-box').forEach((eb) => {
        const id = eb.dataset.eid;
        eb.querySelector('textarea').oninput = (ev) => Memo.store.updateEntryText(id, ev.target.value);
        eb.querySelectorAll('button[data-act]').forEach((btn) => {
          btn.onclick = () => {
            const a = btn.dataset.act;
            if (a === 'del') Memo.store.removeEntry(id);
            else if (a === 'up') Memo.store.moveEntry(id, -1);
            else if (a === 'down') Memo.store.moveEntry(id, 1);
            else if (a === 'join') Memo.store.toggleEntryJoin(id);
            renderEditDrawer(box);
          };
        });
      });
    } else if (activeEditSub === 'meta') {
      box.querySelector('#m-book').oninput = (e) => Memo.store.updateDraft({ bookName: e.target.value });
      box.querySelector('#m-chap').oninput = (e) => Memo.store.updateDraft({ chapter: e.target.value });
      box.querySelector('#m-author').oninput = (e) => Memo.store.updateDraft({ author: e.target.value });
      box.querySelector('#m-date').oninput = (e) => Memo.store.updateDraft({ date: e.target.value });
      box.querySelectorAll('[data-av]').forEach((b) => {
        b.onclick = () => { Memo.store.updateSettings({ avatarSource: b.dataset.av, showAvatar: b.dataset.av !== 'none' }); renderEditDrawer(box); };
      });
      box.querySelector('#m-wm-tog').onclick = () => { Memo.store.updateSettings({ showWatermark: !s.showWatermark }); renderEditDrawer(box); };
      const wm = box.querySelector('#m-wm');
      if (wm) wm.oninput = (e) => Memo.store.updateSettings({ watermarkText: e.target.value });
    } else {
      box.querySelector('#mk-c').onclick = () => { Memo.store.updateSettings({ maskChar: !s.maskChar }); renderEditDrawer(box); };
      box.querySelector('#mk-u').onclick = () => { Memo.store.updateSettings({ maskUser: !s.maskUser }); renderEditDrawer(box); };
      box.querySelectorAll('[data-ms]').forEach((b) => { b.onclick = () => { Memo.store.updateSettings({ maskStyle: b.dataset.ms }); renderEditDrawer(box); }; });
      box.querySelectorAll('[data-px]').forEach((b) => { b.onclick = () => { Memo.store.updateSettings({ maskPixelKind: b.dataset.px }); renderEditDrawer(box); }; });
      const cu = box.querySelector('#mk-cu');
      if (cu) cu.oninput = (e) => Memo.store.updateSettings({ maskCustomText: e.target.value });
      box.querySelector('#mk-ex').oninput = (e) => Memo.store.updateSettings({ maskExtraWords: e.target.value });
    }
  }

  /* ===== Drawer 4: Export / Save ===== */
  function renderSaveDrawer(box) {
    const s = Memo.store.getSettings();
    box.innerHTML = `
      <div class="memo-drawer-sec">
        <h4>清晰度与透明底</h4>
        <div class="memo-hrow">
          <button type="button" class="memo-dchip${s.exportQuality === 2 ? ' is-active' : ''}" data-q="2">高清 2x</button>
          <button type="button" class="memo-dchip${s.exportQuality === 3 ? ' is-active' : ''}" data-q="3">超清 3x</button>
          <button type="button" class="memo-dchip${s.transparentBg ? ' is-active' : ''}" id="sv-trans">透明底 PNG</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
        <button type="button" class="memo-pill-btn is-primary" id="sv-vault" style="grid-column:1 / -1;">存入酒馆匣（角色卡直推即将接入）</button>
        <button type="button" class="memo-pill-btn" id="sv-dl">下载到本地</button>
        <button type="button" class="memo-pill-btn" id="sv-pop">弹图长按保存</button>
        <button type="button" class="memo-pill-btn" id="sv-cp" style="grid-column:1 / -1;">复制到剪贴板</button>
      </div>
    `;
    box.querySelectorAll('[data-q]').forEach((b) => {
      b.onclick = () => { Memo.store.updateSettings({ exportQuality: Number(b.dataset.q) }); renderSaveDrawer(box); };
    });
    box.querySelector('#sv-trans').onclick = () => {
      Memo.store.updateSettings({ transparentBg: !s.transparentBg });
      renderSaveDrawer(box);
    };
    box.querySelector('#sv-vault').onclick = () => runExport('vault');
    box.querySelector('#sv-dl').onclick = () => runExport('download');
    box.querySelector('#sv-pop').onclick = () => runExport('popup');
    box.querySelector('#sv-cp').onclick = () => runExport('copy');
  }

  async function runExport(mode) {
    if (isExporting || !isOpen()) return;
    const cardEls = Array.from(overlayEl.querySelectorAll('#memo-stage-cards .memo-card'));
    if (!cardEls.length) return;
    isExporting = true;
    const s = Memo.store.getSettings();
    const d = Memo.store.getDraft();
    const baseName = Memo.exporter.sanitizeFilename(d.bookName || d.title || d.author || 'Memo书摘');

    try {
      toast('正在生成高清图片…', 'info');
      revokeExports();
      for (let i = 0; i < cardEls.length; i++) {
        const res = await Memo.exporter.renderCardElementToBlob(cardEls[i], { quality: s.exportQuality });
        const suffix = cardEls.length > 1 ? `-${String(i + 1).padStart(2, '0')}` : '';
        const name = `${baseName}${suffix}.png`;
        const url = host.URL.createObjectURL(res.blob);
        exportedFiles.push({ name, url, blob: res.blob });
      }
      if (mode === 'vault') {
        await Memo.exporter.pushBlobToSTVault(exportedFiles[0].blob, { charName: d.author, filename: exportedFiles[0].name });
        Memo.exporter.openLongPressViewer(exportedFiles[0].url, exportedFiles[0].name);
      } else if (mode === 'popup') {
        Memo.exporter.openLongPressViewer(exportedFiles[0].url, exportedFiles[0].name);
      } else if (mode === 'copy') {
        await Memo.exporter.copyBlobToClipboard(exportedFiles[0].blob);
        toast('已复制到剪贴板', 'success');
      } else {
        for (let i = 0; i < exportedFiles.length; i++) {
          Memo.exporter.triggerAnchorDownload(exportedFiles[i].url, exportedFiles[i].name);
          if (i + 1 < exportedFiles.length) await new Promise((r) => host.setTimeout(r, 250));
        }
        toast(`已保存 ${exportedFiles.length} 张 PNG`, 'success');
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

  Memo.editor = { open, close, isOpen };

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
    const onChatChanged = () => Memo.store.syncMetaFromCurrentChat(false);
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
      open: () => Memo.editor.open(),
      close: () => Memo.editor.close(),
      addExcerpt: (text, meta) => Memo.store.addEntry(text, meta),
      getDraft: () => Memo.store.getDraft(),
      getTemplates: () => Memo.templates.BUILTIN_TEMPLATES.map((t) => ({ id: t.id, name: t.name }))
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
