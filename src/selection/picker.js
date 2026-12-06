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
