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
