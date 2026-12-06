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
        <button type="button" class="memo-pill-btn" data-dr="style">模板</button>
        <button type="button" class="memo-pill-btn" id="memo-btn-blindbox">拆盲盒</button>
        <button type="button" class="memo-pill-btn" data-dr="typo">排版</button>
        <button type="button" class="memo-pill-btn" data-dr="edit">编辑</button>
        <button type="button" class="memo-pill-btn is-primary" id="memo-btn-save">保存</button>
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
    overlayEl.querySelector('#memo-btn-blindbox').onclick = () => {
      const s = Memo.store.getSettings();
      const prevKey = s.blindBoxActive ? `${s.blindBoxLayout}:${s.blindBoxMood}` : '';
      const rolled = Memo.templates.rollBlindBox(prevKey);
      Memo.store.updateSettings({
        blindBoxActive: true,
        blindBoxLayout: rolled.layout.id,
        blindBoxMood: rolled.mood.id
      });
      toast(`盲盒：${rolled.layout.name} × ${rolled.mood.name}`, 'info');
      if (activeDrawer === 'style') renderDrawerContent();
    };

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

  /* ===== Drawer 1: Categorized Templates + 17 Colors + Fonts ===== */
  let activeTplCat = 'app';
  function renderStyleDrawer(box) {
    const s = Memo.store.getSettings();
    const fonts = Memo.fonts.getAllBodyFonts();
    const tpls = Memo.templates.BUILTIN_TEMPLATES.filter((t) => t.category === activeTplCat);

    box.innerHTML = `
      <div class="memo-drawer-sec">
        <div class="memo-hrow" style="margin-bottom:10px;">
          ${Memo.templates.TEMPLATE_CATEGORIES.map((c) =>
            `<button type="button" class="memo-dchip${c.id === activeTplCat ? ' is-active' : ''}" data-tcat="${c.id}" style="padding:6px 13px;font-size:12px;">${escapeHtml(c.label)}</button>`
          ).join('')}
        </div>
        <div class="memo-hrow">
          ${tpls.map((t) =>
            `<button type="button" class="memo-dchip${!s.blindBoxActive && t.id === s.templateId ? ' is-active' : ''}" data-tpl="${t.id}">${escapeHtml(t.name)}</button>`
          ).join('')}
        </div>
      </div>

      <div class="memo-drawer-sec">
        <h4>配色（纸页 / 书摘卡生效）</h4>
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

    box.querySelectorAll('[data-tcat]').forEach((b) => {
      b.onclick = () => { activeTplCat = b.dataset.tcat; renderStyleDrawer(box); };
    });
    box.querySelectorAll('[data-tpl]').forEach((b) => {
      b.onclick = () => {
        Memo.store.updateSettings({ templateId: b.dataset.tpl, blindBoxActive: false });
        renderStyleDrawer(box);
      };
    });
    box.querySelectorAll('[data-cid]').forEach((b) => {
      b.onclick = () => {
        Memo.store.updateSettings({ colorId: b.dataset.cid, blindBoxActive: false });
        renderStyleDrawer(box);
      };
    });
    box.querySelector('#memo-color-custom').onclick = () => {
      Memo.store.updateSettings({ colorId: 'custom', blindBoxActive: false });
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
