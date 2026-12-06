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
