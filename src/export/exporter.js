  const { host, doc, toast } = Memo.env;

  const MAX_CANVAS_SIDE = 14000;
  const MAX_CANVAS_AREA = 14000000;

  const H2C_URLS = [
    'https://cdn.staticfile.net/html2canvas/1.4.1/html2canvas.min.js',
    'https://cdn.bootcdn.net/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
    'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
    'https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js'
  ];

  let h2cPromise = null;

  function loadScriptWithTimeout(url, ms = 7000) {
    return new Promise((resolve, reject) => {
      const s = doc.createElement('script');
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        s.remove();
        reject(new Error('timeout: ' + url));
      }, ms);
      s.src = url;
      s.async = true;
      s.onload = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (typeof host.html2canvas === 'function') resolve(host.html2canvas);
        else reject(new Error('html2canvas missing after load'));
      };
      s.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        s.remove();
        reject(new Error('load error: ' + url));
      };
      doc.head.appendChild(s);
    });
  }

  function ensureHtml2Canvas() {
    if (typeof host.html2canvas === 'function') return Promise.resolve(host.html2canvas);
    if (h2cPromise) return h2cPromise;
    h2cPromise = Promise.any(H2C_URLS.map((u) => loadScriptWithTimeout(u, 7500))).catch((err) => {
      h2cPromise = null;
      throw new Error('截图引擎加载失败，请检查网络：' + (err?.message || err));
    });
    return h2cPromise;
  }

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
      return '';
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
      scale: Math.max(1, s),
      reduced: s < req - 0.01
    };
  }

  async function renderCardElementToBlob(cardEl, options = {}) {
    const html2canvas = await ensureHtml2Canvas();

    if (doc.fonts && doc.fonts.ready) {
      try { await doc.fonts.ready; } catch (_) {}
    }

    // Mount an unscaled offscreen clone so preview transform scaling never distorts export
    const sandbox = doc.createElement('div');
    sandbox.style.cssText = 'position:fixed;left:-99999px;top:0;z-index:-1;pointer-events:none;opacity:1;';
    const clone = cardEl.cloneNode(true);
    clone.style.margin = '0';
    clone.style.boxShadow = 'none';
    sandbox.appendChild(clone);
    doc.body.appendChild(sandbox);

    try {
      // Inline all <img> to dataURL to prevent CORS tainting
      const imgs = Array.from(clone.querySelectorAll('img'));
      await Promise.all(imgs.map(async (img) => {
        const src = img.getAttribute('src');
        if (!src || src.startsWith('data:')) return;
        const dataUrl = await imageUrlToDataUrl(src);
        if (dataUrl) img.setAttribute('src', dataUrl);
        else img.remove();
      }));

      // Freeze computed pixel letter-spacing & line-height on body so html2canvas matches preview 1:1
      const bodyEl = clone.querySelector('.memo-body');
      if (bodyEl) {
        const cs = host.getComputedStyle(bodyEl);
        bodyEl.style.fontSize = cs.fontSize;
        bodyEl.style.lineHeight = cs.lineHeight;
        bodyEl.style.letterSpacing = cs.letterSpacing;
      }

      const width = Math.max(1, Math.ceil(clone.offsetWidth));
      const height = Math.max(1, Math.ceil(clone.offsetHeight));
      const { scale, reduced } = computeSafeScale(width, height, options.quality || 2);
      const isTransparent = clone.classList.contains('memo-transparent');

      const canvas = await html2canvas(clone, {
        backgroundColor: isTransparent ? null : undefined,
        scale,
        useCORS: true,
        allowTaint: false,
        logging: false,
        width,
        height,
        windowWidth: Math.max(width + 40, 800)
      });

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
    } finally {
      sandbox.remove();
    }
  }

  function triggerAnchorDownload(blobUrl, filename) {
    const a = doc.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    doc.body.appendChild(a);
    try { a.click(); } finally { a.remove(); }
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
