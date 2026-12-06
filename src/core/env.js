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
