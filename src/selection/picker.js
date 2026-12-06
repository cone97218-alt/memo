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
