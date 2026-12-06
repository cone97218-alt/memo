  const { host, doc, toast } = Memo.env;

  const MAX_CANVAS_SIDE = 15000;
  const MAX_CANVAS_AREA = 15000000;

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
      // Fallback via Image + Canvas
      return await new Promise((resolve) => {
        const img = new host.Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const c = doc.createElement('canvas');
            c.width = img.naturalWidth || 128;
            c.height = img.naturalHeight || 128;
            c.getContext('2d').drawImage(img, 0, 0);
            const data = c.toDataURL('image/png');
            c.width = c.height = 1;
            resolve(data);
          } catch (_) {
            resolve('');
          }
        };
        img.onerror = () => resolve('');
        img.src = url;
      });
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
      scale: Math.max(0.5, s),
      reduced: s < req - 0.01
    };
  }

  async function renderCardElementToBlob(cardEl, options = {}) {
    if (doc.fonts && doc.fonts.ready) {
      try { await doc.fonts.ready; } catch (_) {}
    }

    const rect = cardEl.getBoundingClientRect();
    const width = Math.max(1, Math.ceil(cardEl.offsetWidth || rect.width));
    const height = Math.max(1, Math.ceil(cardEl.offsetHeight || rect.height));
    const { scale, reduced } = computeSafeScale(width, height, options.quality || 2);

    const clone = cardEl.cloneNode(true);
    clone.style.margin = '0';
    clone.style.width = width + 'px';
    clone.style.minHeight = height + 'px';

    // Inline all <img> elements inside clone so SVG foreignObject is self-contained & untainted
    const imgs = Array.from(clone.querySelectorAll('img'));
    await Promise.all(imgs.map(async (img) => {
      const src = img.getAttribute('src');
      if (!src || src.startsWith('data:')) return;
      const dataUrl = await imageUrlToDataUrl(src);
      if (dataUrl) {
        img.setAttribute('src', dataUrl);
      } else {
        img.remove();
      }
    }));

    // Resolve inherited ST font family so foreignObject sees the exact font
    let rootFontVar = '';
    try {
      const mainFont = host.getComputedStyle(doc.documentElement).getPropertyValue('--mainFontFamily').trim();
      if (mainFont) rootFontVar = `:root{--mainFontFamily:${mainFont};}`;
    } catch (_) {}

    const localFontCss = await Memo.fonts.getInlineFontCssForExport().catch(() => '');
    const allCss = [
      rootFontVar,
      localFontCss,
      Memo.baseCss,
      Memo.templates.getAllTemplatesCss(),
      options.extraCss || ''
    ].join('\n');

    const wrapper = doc.createElementNS('http://www.w3.org/1999/xhtml', 'div');
    wrapper.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    wrapper.style.cssText = `margin:0;padding:0;width:${width}px;height:${height}px;overflow:hidden;background:transparent;`;

    const styleEl = doc.createElementNS('http://www.w3.org/1999/xhtml', 'style');
    styleEl.textContent = allCss;
    wrapper.appendChild(styleEl);
    wrapper.appendChild(clone);

    const xhtml = new host.XMLSerializer().serializeToString(wrapper);
    const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><foreignObject x="0" y="0" width="100%" height="100%">${xhtml}</foreignObject></svg>`;
    const svgDataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);

    const img = await new Promise((resolve, reject) => {
      const image = new host.Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('SVG 渲染失败，请检查是否有无法跨域的图片资源'));
      image.src = svgDataUrl;
    });

    const canvas = doc.createElement('canvas');
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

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
  }

  function triggerAnchorDownload(blobUrl, filename) {
    // Must mount real <a> onto host document.body so TT Tavern capture listener sees it as event.target
    const a = doc.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    doc.body.appendChild(a);
    try {
      a.click();
    } finally {
      a.remove();
    }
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

  // Phase-5 hook placeholder for 酒馆匣 (cone97218-alt/pic) direct push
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
