  const { escapeHtml, getCurrentChatMeta } = Memo.env;
  const { renderEntryParagraphsHtml, applyMaskingToText, collectMaskTerms } = Memo.typography;
  const { getTemplateById } = Memo.templates;
  const { resolveFontStack } = Memo.fonts;
  const { generatePaperTile } = Memo.papers;

  const CN_NUMS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  function toChineseNum(n) {
    if (n <= 10) return CN_NUMS[n] || String(n);
    if (n < 20) return '十' + (n % 10 ? CN_NUMS[n % 10] : '');
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    return (CN_NUMS[tens] || tens) + '十' + (ones ? CN_NUMS[ones] : '');
  }

  function resolveAvatarUrl(settings) {
    if (!settings.showAvatar || settings.avatarSource === 'none') return '';
    if (settings.avatarSource === 'custom' && settings.customAvatarData) {
      return settings.customAvatarData;
    }
    const meta = getCurrentChatMeta();
    return settings.avatarSource === 'user' ? meta.userAvatar : meta.charAvatar;
  }

  // Split entries into pages for paged mode (approximate char budget per page based on fontSize & pageHeight)
  function paginateEntries(entries, settings) {
    if (settings.pageMode !== 'paged' || entries.length === 0) {
      return [entries];
    }
    const usableW = Math.max(200, (settings.cardWidth || 420) - 80);
    const fontSize = Math.max(12, settings.fontSize || 18);
    const charsPerLine = Math.max(10, Math.floor(usableW / (fontSize * (1 + (settings.letterSpacing || 0.04)))));
    const linePx = fontSize * (settings.lineHeight || 1.85);
    const usableH = Math.max(240, (settings.pageHeight || 560) - 170);
    const linesPerPage = Math.max(5, Math.floor(usableH / linePx));
    const budget = Math.max(60, Math.floor(charsPerLine * linesPerPage * 0.88));

    const pages = [];
    let current = [];
    let used = 0;

    for (const ent of entries) {
      const paras = String(ent.text || '').split(/\r?\n/);
      // If a single entry fits, push it; otherwise split by paragraphs
      const entCost = paras.reduce((s, p) => s + Math.max(charsPerLine, p.length + charsPerLine * 0.4), 0);
      if (current.length > 0 && used + entCost > budget) {
        pages.push(current);
        current = [];
        used = 0;
      }
      if (entCost <= budget) {
        current.push(ent);
        used += entCost;
      } else {
        // Split large entry by paragraph chunks
        let buf = [];
        let bufCost = 0;
        for (const p of paras) {
          const c = Math.max(charsPerLine, p.length + charsPerLine * 0.4);
          if (buf.length > 0 && used + bufCost + c > budget) {
            current.push({ ...ent, text: buf.join('\n'), marks: [] });
            pages.push(current);
            current = [];
            used = 0;
            buf = [p];
            bufCost = c;
          } else {
            buf.push(p);
            bufCost += c;
          }
        }
        if (buf.length) {
          current.push({ ...ent, text: buf.join('\n'), marks: [] });
          used += bufCost;
        }
      }
    }
    if (current.length) pages.push(current);
    return pages.length ? pages : [entries];
  }

  function buildCardInlineVars(settings, tpl) {
    const vars = [];
    const bodyFont = resolveFontStack(settings.fontBody, settings.fontLatin);
    vars.push(`--memo-font-body:${bodyFont}`);
    if (settings.fontTitle && settings.fontTitle !== 'inherit') {
      vars.push(`--memo-font-title:${resolveFontStack(settings.fontTitle, settings.fontLatin)}`);
    }
    vars.push(`--memo-font-size:${settings.fontSize || 18}px`);
    vars.push(`--memo-line-height:${settings.lineHeight || 1.85}`);
    vars.push(`--memo-letter-spacing:${settings.letterSpacing ?? 0.04}em`);
    vars.push(`--memo-card-width:${settings.cardWidth || 420}px`);
    vars.push(`--memo-paper-opacity:${((settings.paperStrength ?? 28) / 100).toFixed(2)}`);

    if (settings.paperTint === 'custom' && settings.paperCustomColor) {
      vars.push(`--memo-bg:${settings.paperCustomColor}`);
    }
    if (settings.inkColor && settings.inkColor !== 'auto') {
      vars.push(`--memo-ink:${settings.inkColor}`);
    }
    if (settings.accentColor && settings.accentColor !== 'auto') {
      vars.push(`--memo-accent:${settings.accentColor}`);
    }
    if (settings.quoteColor && settings.quoteColor !== 'auto') {
      vars.push(`--memo-quote:${settings.quoteColor}`);
    }
    if (settings.pageMode === 'paged') {
      vars.push(`min-height:${settings.pageHeight || 560}px`);
    }
    return vars.join(';');
  }

  function renderCardsHtml(settings, draft) {
    const tpl = getTemplateById(settings.templateId);
    const pages = paginateEntries(draft.entries || [], settings);
    const total = pages.length;
    const terms = collectMaskTerms(settings, draft);

    const paperKind = settings.paperTexture === 'auto'
      ? (tpl.defaultPaper || 'none')
      : settings.paperTexture;
    const paperTileUrl = generatePaperTile(paperKind);
    const paperStyle = paperTileUrl ? ` style="background-image:url('${paperTileUrl}')"` : '';

    const isVertical = settings.orientation === 'vertical';
    const cardClasses = [
      'memo-card',
      `memo-tpl-${tpl.id}`,
      isVertical ? 'memo-vertical' : '',
      settings.transparentBg ? 'memo-transparent' : ''
    ].filter(Boolean).join(' ');

    const cardStyle = buildCardInlineVars(settings, tpl);
    const avatarUrl = resolveAvatarUrl(settings);

    const bookText = draft.bookName?.trim() ? `《${escapeHtml(draft.bookName.trim())}》` : '';
    const chapterText = draft.chapter?.trim() ? escapeHtml(draft.chapter.trim()) : '';
    const titleText = (settings.showTitle && draft.title?.trim()) ? escapeHtml(draft.title.trim()) : '';
    const hasHeader = Boolean(bookText || chapterText || titleText);

    const authorHtml = draft.author?.trim()
      ? applyMaskingToText(draft.author.trim(), terms, settings)
      : '';
    const dateHtml = (settings.showDate && draft.date?.trim()) ? escapeHtml(draft.date.trim()) : '';
    const watermarkHtml = (settings.showWatermark && settings.watermarkText?.trim())
      ? escapeHtml(settings.watermarkText.trim())
      : '';

    return pages.map((pageEntries, idx) => {
      const isLast = idx === total - 1;
      const bodyHtml = pageEntries.length
        ? pageEntries.map((ent, eIdx) => {
            const divider = eIdx > 0 && ent.join === 'divider'
              ? '<div class="memo-entry-divider"><span>✦</span></div>'
              : '';
            return `${divider}<div class="memo-entry" data-entry-id="${escapeHtml(ent.id)}">${renderEntryParagraphsHtml(ent, settings, draft)}</div>`;
          }).join('')
        : '<div class="memo-entry"><p class="memo-p" style="opacity:0.45">暂无摘录文字。可在聊天中划选文字、使用翻页阅读「点句连选」，或在下方直接输入。</p></div>';

      const showMetaThisPage = settings.showMeta && isLast;
      const pageNumHtml = total > 1 ? `<div class="memo-page-num">${toChineseNum(idx + 1)} / ${toChineseNum(total)}</div>` : '';
      const hasFooter = Boolean((showMetaThisPage && (authorHtml || dateHtml || avatarUrl)) || pageNumHtml || watermarkHtml);

      return `<article class="${cardClasses}" data-template="${escapeHtml(tpl.id)}" data-page-index="${idx}" style="${cardStyle}">
  <div class="memo-paper-layer"${paperStyle}></div>
  <div class="memo-fx-layer"></div>
  <div class="memo-deco-layer"></div>
  <div class="memo-inner">
    <header class="memo-header${hasHeader ? '' : ' is-empty'}">
      ${(bookText || chapterText) ? `<div class="memo-eyebrow"><span class="memo-book">${bookText}</span><span class="memo-chapter">${chapterText}</span></div>` : ''}
      ${titleText ? `<h1 class="memo-title">${titleText}</h1>` : ''}
    </header>
    <div class="memo-media-slot"></div>
    <main class="memo-body">${bodyHtml}</main>
    <div class="memo-social-slot"></div>
    <footer class="memo-footer${hasFooter ? '' : ' is-empty'}">
      ${showMetaThisPage && (authorHtml || dateHtml || avatarUrl) ? `<div class="memo-author-wrap">
        ${avatarUrl ? `<img class="memo-avatar" src="${escapeHtml(avatarUrl)}" crossorigin="anonymous" alt="" />` : ''}
        <div class="memo-author-text">
          ${authorHtml ? `<span class="memo-author">${authorHtml}</span>` : ''}
          ${dateHtml ? `<span class="memo-date">${dateHtml}</span>` : ''}
        </div>
      </div>` : '<div></div>'}
      ${pageNumHtml}
      ${watermarkHtml ? `<div class="memo-watermark">${watermarkHtml}</div>` : ''}
    </footer>
  </div>
  <div class="memo-sticker-layer"></div>
</article>`;
    });
  }

  Memo.renderer = {
    renderCardsHtml,
    paginateEntries
  };
