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
    templateId: 'jinjiang',
    blindBoxActive: false,
    blindBoxLayout: 'stagger',
    blindBoxMood: 'cyanotype',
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
