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
