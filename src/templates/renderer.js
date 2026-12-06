  const { escapeHtml, getCurrentChatMeta } = Memo.env;
  const { renderEntryParagraphsHtml, applyMaskingToText, collectMaskTerms } = Memo.typography;
  const { getTemplateById } = Memo.templates;
  const { resolveFontStack } = Memo.fonts;
  const { generatePaperTile } = Memo.papers;

  const CN_NUMS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  const MONTHS_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const WEEKDAYS_CN = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  function toChineseNum(n) {
    if (n <= 10) return CN_NUMS[n] || String(n);
    if (n < 20) return '十' + (n % 10 ? CN_NUMS[n % 10] : '');
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    return (CN_NUMS[tens] || tens) + '十' + (ones ? CN_NUMS[ones] : '');
  }

  function parseCalendarInfo(dateStr) {
    let d = new Date();
    const m = /(\d{4})[./-](\d{1,2})[./-](\d{1,2})/.exec(String(dateStr || ''));
    if (m) d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return {
      day: String(d.getDate()).padStart(2, '0'),
      monYr: `${MONTHS_EN[d.getMonth()]} · ${d.getFullYear()}`,
      week: WEEKDAYS_CN[d.getDay()]
    };
  }

  function paginateEntries(entries, settings) {
    if (settings.pageMode !== 'paged' || entries.length === 0) return [entries];
    const usableW = Math.max(200, (settings.cardWidth || 380) - 68);
    const fontSize = Math.max(12, settings.fontSize || 18);
    const charsPerLine = Math.max(10, Math.floor(usableW / (fontSize * (1 + (settings.letterSpacing || 0.04)))));
    const linePx = fontSize * (settings.lineHeight || 1.9);
    const usableH = Math.max(220, (settings.pageHeight || 540) - 180);
    const linesPerPage = Math.max(5, Math.floor(usableH / linePx));
    const budget = Math.max(60, Math.floor(charsPerLine * linesPerPage * 0.88));

    const pages = [];
    let current = [];
    let used = 0;

    for (const ent of entries) {
      const paras = String(ent.text || '').split(/\r?\n/);
      const entCost = paras.reduce((s, p) => s + Math.max(charsPerLine, p.length + charsPerLine * 0.4), 0);
      if (current.length > 0 && used + entCost > budget) {
        pages.push(current);
        current = [];
        used = 0;
      }
      current.push(ent);
      used += entCost;
    }
    if (current.length) pages.push(current);
    return pages.length ? pages : [entries];
  }

  function buildCardInlineVars(settings, tpl) {
    const bodyFont = resolveFontStack(settings.fontBody, settings.fontLatin);
    const vars = [
      `--memo-font-body:${bodyFont}`,
      `--memo-font-size:${settings.fontSize || 18}px`,
      `--memo-line-height:${settings.lineHeight || 1.9}`,
      `--memo-letter-spacing:${settings.letterSpacing ?? 0.04}em`,
      `--memo-card-width:${settings.cardWidth || 380}px`,
      `--memo-paper-opacity:${((settings.paperStrength ?? 22) / 100).toFixed(2)}`
    ];

    if (settings.blindBoxActive && settings.blindBoxMood) {
      const mood = Memo.templates.BLINDBOX_MOODS.find((m) => m.id === settings.blindBoxMood) || Memo.templates.BLINDBOX_MOODS[0];
      vars.push(`--memo-bg:${mood.bg}`, `--memo-fg:${mood.fg}`, `--memo-sub:${mood.sub}`, `--memo-accent:${mood.accent}`);
    } else if (!tpl.lockColors) {
      const pal = Memo.store.resolvePalette(settings);
      vars.push(`--memo-bg:${pal.bg}`, `--memo-fg:${pal.fg}`, `--memo-sub:${pal.sub}`, `--memo-accent:${pal.accent}`);
    }

    if (settings.pageMode === 'paged') {
      vars.push(`min-height:${settings.pageHeight || 540}px`);
    }
    return vars.join(';');
  }

  function renderCardsHtml(settings, draft) {
    const tpl = getTemplateById(settings.templateId);
    const pages = paginateEntries(draft.entries || [], settings);
    const total = pages.length;
    const terms = collectMaskTerms(settings, draft);
    const chatMeta = getCurrentChatMeta();

    const paperTileUrl = tpl.lockColors ? '' : generatePaperTile(settings.paperTexture);
    const paperStyle = paperTileUrl ? ` style="background-image:url('${paperTileUrl}')"` : '';

    const isBlind = Boolean(settings.blindBoxActive);
    const bbLayout = settings.blindBoxLayout || 'stagger';
    const bbMood = settings.blindBoxMood || 'cyanotype';
    const bbLayoutObj = Memo.templates.BLINDBOX_LAYOUTS.find((l) => l.id === bbLayout);
    const bbMoodObj = Memo.templates.BLINDBOX_MOODS.find((m) => m.id === bbMood);

    const cardClasses = [
      'memo-card',
      isBlind ? `memo-blindbox memo-bb-${bbLayout} memo-mood-${bbMood}` : `memo-tpl-${tpl.id}`,
      settings.transparentBg ? 'memo-transparent' : ''
    ].filter(Boolean).join(' ');

    const cardStyle = buildCardInlineVars(settings, tpl);

    const charAv = settings.showAvatar && settings.avatarSource !== 'none'
      ? (settings.avatarSource === 'user' ? chatMeta.userAvatar : chatMeta.charAvatar)
      : '';

    const authorHtml = draft.author?.trim() ? applyMaskingToText(draft.author.trim(), terms, settings) : '未命名角色';
    const userHtml = draft.userName?.trim() ? applyMaskingToText(draft.userName.trim(), terms, settings) : '我';
    const bookRaw = draft.bookName?.trim() || draft.title?.trim() || '';
    const bookHtml = bookRaw ? escapeHtml(bookRaw) : '';
    const chapterHtml = draft.chapter?.trim() ? escapeHtml(draft.chapter.trim()) : '';
    const dateHtml = settings.showDate && draft.date?.trim() ? escapeHtml(draft.date.trim()) : '';
    const watermarkHtml = settings.showWatermark && settings.watermarkText?.trim()
      ? escapeHtml(settings.watermarkText.trim())
      : '';
    const cal = parseCalendarInfo(draft.date);
    const filmHoles = Array.from({ length: 12 }, () => '<span class="memo-film-hole"></span>').join('');
    const totalChars = (draft.entries || []).reduce((acc, e) => acc + (e.text?.length || 0), 0);

    return pages.map((pageEntries, idx) => {
      const bodyHtml = pageEntries.length
        ? pageEntries.map((ent, eIdx) => {
            const divider = eIdx > 0 && ent.join === 'divider'
              ? '<div class="memo-entry-divider"><span>✦</span></div>'
              : '';
            return `${divider}<div class="memo-entry" data-entry-id="${escapeHtml(ent.id)}">${renderEntryParagraphsHtml(ent, settings, draft)}</div>`;
          }).join('')
        : '<div class="memo-entry"><p class="memo-p" style="opacity:0.45">在聊天里划选任意文字，点「书摘」即可生成卡片。</p></div>';

      const pageNumHtml = total > 1 ? `<div class="memo-page-num">${toChineseNum(idx + 1)} / ${toChineseNum(total)}</div>` : '';

      return `<article class="${cardClasses}" data-template="${escapeHtml(isBlind ? 'blindbox' : tpl.id)}" data-page-index="${idx}" style="${cardStyle}">
  <div class="memo-paper-layer"${paperStyle}></div>
  <div class="memo-fx-layer"></div>
  <div class="memo-inner">
    <div class="memo-film-bar">${filmHoles}</div>

    <!-- App Topbar (Jinjiang / Kindle / AO3) -->
    <div class="memo-app-topbar">
      <span>${tpl.id === 'ao3' ? 'Archive of Our Own' : (bookHtml || authorHtml)}</span>
      <span>${chapterHtml || dateHtml || (tpl.id === 'ao3' ? 'Works' : '正文')}</span>
    </div>

    <!-- AO3 Work Meta Box -->
    <div class="memo-ao3-meta">
      <div><strong>Author:</strong> ${authorHtml} · <strong>Fandom:</strong> ${bookHtml || 'Original Work'}</div>
      <div><strong>Words:</strong> ${totalChars} · <strong>Published:</strong> ${dateHtml || '2026'}</div>
    </div>

    <!-- Book / Mail Header -->
    <div class="memo-book-header">
      <span>${bookHtml || authorHtml}</span>
      <span>${chapterHtml || dateHtml}</span>
    </div>

    <!-- Blind Box Badge -->
    <div class="memo-blind-badge">${escapeHtml((bbLayoutObj?.name || '') + ' · ' + (bbMoodObj?.name || ''))}</div>

    <!-- QQ Music Header -->
    <div class="memo-music-head">
      ${charAv ? `<img class="memo-music-cover" src="${escapeHtml(charAv)}" crossorigin="anonymous" alt="" />` : ''}
      <div>
        <div class="memo-music-title">${bookHtml || '此刻独白'}</div>
        <div class="memo-music-artist">${authorHtml}</div>
      </div>
    </div>

    <!-- Social Header (XHS / Moments / Weibo / X) -->
    <div class="memo-social-head">
      <div class="memo-social-user">
        ${charAv ? `<img class="memo-avatar-img" src="${escapeHtml(charAv)}" crossorigin="anonymous" alt="" />` : ''}
        <div>
          <div class="memo-social-name">${authorHtml}</div>
          <div class="memo-social-sub">${dateHtml || '刚刚'}</div>
        </div>
      </div>
      <span class="memo-social-follow">${tpl.id === 'xpost' ? 'Follow' : '+ 关注'}</span>
    </div>

    <!-- Classic Head -->
    <div class="memo-classic-head">
      ${charAv ? `<img class="memo-avatar-img" src="${escapeHtml(charAv)}" crossorigin="anonymous" alt="" />` : ''}
      <div>
        <div class="memo-classic-name">${authorHtml}</div>
        ${dateHtml ? `<div class="memo-classic-date">${dateHtml}</div>` : ''}
      </div>
    </div>

    <!-- Portrait Head -->
    <div class="memo-portrait-head">
      ${charAv ? `<img class="memo-portrait-avatar" src="${escapeHtml(charAv)}" crossorigin="anonymous" alt="" />` : ''}
      <div class="memo-portrait-name">${authorHtml}</div>
      ${dateHtml ? `<div class="memo-portrait-date">${dateHtml}</div>` : ''}
      <div class="memo-portrait-line"></div>
    </div>

    <!-- Calendar Head -->
    <div class="memo-cal-block">
      <div class="memo-cal-day">${cal.day}</div>
      <div class="memo-cal-monyr">${cal.monYr}</div>
      <div class="memo-cal-week">${cal.week}</div>
      <div class="memo-cal-line"></div>
    </div>

    <!-- Main Body -->
    <div class="memo-main-layout">
      <main class="memo-body">${bodyHtml}</main>
    </div>

    <!-- Social Tags & Actions -->
    <div class="memo-social-tags">
      <span>#${bookHtml || authorHtml}</span>
      <span>#书摘记录</span>
    </div>
    <div class="memo-social-actions">
      <span>♡ 284</span>
      <span>☆ 96</span>
      <span>💬 42</span>
    </div>

    <!-- Moments Comments -->
    <div class="memo-moments-comments">
      <div class="memo-moments-like">♡ ${userHtml}，${authorHtml}</div>
    </div>

    <!-- QQ Music Progress Bar -->
    <div class="memo-music-bar">
      <span>02:14</span>
      <div class="memo-music-track"><div class="memo-music-fill"></div></div>
      <span>04:08</span>
    </div>

    <!-- Source / Attribution Block -->
    <div class="memo-source-block">
      ${(bookHtml || chapterHtml) ? `<div class="memo-source-title">${bookHtml}${chapterHtml ? ' · ' + chapterHtml : ''}</div>` : ''}
      <div class="memo-source-author">${authorHtml}${dateHtml ? ' · ' + dateHtml : ''}</div>
    </div>

    <!-- App Bottom Bar (Jinjiang / Kindle) -->
    <div class="memo-app-bottombar">
      <span>${tpl.id === 'kindle' ? '本章剩余 3 分钟' : '已读 68%'}</span>
      <span>${dateHtml || '68%'}</span>
    </div>

    ${pageNumHtml}
    ${watermarkHtml ? `<div class="memo-watermark">${watermarkHtml}</div>` : ''}
    <div class="memo-film-bar">${filmHoles}</div>
  </div>
</article>`;
    });
  }

  Memo.renderer = {
    renderCardsHtml,
    paginateEntries
  };
