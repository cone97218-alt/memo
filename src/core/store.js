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
