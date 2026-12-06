  const { escapeHtml } = Memo.env;

  // Cute inline pixel-art SVG badges for privacy name replacement
  const PIXEL_ICONS = {
    cat: {
      label: '像素小猫',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#4a3f35" d="M2 1h1v2H2zm7 0h1v2H9zM1 3h10v6H1zm1 6h8v1H2z"/><path fill="#f7e8d8" d="M2 3h8v5H2z"/><path fill="#3a2f2a" d="M4 5h1v1H4zm3 0h1v1H7z"/><path fill="#e79aa6" d="M5 6h2v1H5z"/></svg>`
    },
    dog: {
      label: '像素小狗',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#6d4c3d" d="M1 3h2v4H1zm8 0h2v4H9zM3 2h6v8H3z"/><path fill="#f3d9b1" d="M3 3h6v6H3z"/><path fill="#2d241f" d="M4 5h1v1H4zm3 0h1v1H7zm1 2H4v1h4z"/></svg>`
    },
    bunny: {
      label: '像素小兔',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#7c6d74" d="M3 0h2v4H3zm4 0h2v4H7zM2 4h8v6H2z"/><path fill="#fff8f5" d="M3 5h6v4H3zM4 1h1v3H4zm3 0h1v3H7z"/><path fill="#d97b93" d="M5 7h2v1H5z"/><path fill="#3d3439" d="M4 6h1v1H4zm3 0h1v1H7z"/></svg>`
    },
    seal: {
      label: '糯米海豹',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#5c6b73" d="M2 4h8v5H2zM3 3h6v1H3zM1 7h10v2H1z"/><path fill="#f2f6f8" d="M3 4h6v4H3z"/><path fill="#253237" d="M4 5h1v1H4zm3 0h1v1H7zm1 1.5H4v1h4z"/></svg>`
    },
    bear: {
      label: '焦糖小熊',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#6b4423" d="M1 2h2v2H1zm8 0h2v2H9zM2 3h8v7H2z"/><path fill="#c68b59" d="M3 4h6v5H3z"/><path fill="#f0d2b6" d="M4 6h4v2H4z"/><path fill="#2d1e12" d="M4 5h1v1H4zm3 0h1v1H7zM5 6h2v1H5z"/></svg>`
    },
    star: {
      label: '像素星星',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#8c6d1f" d="M5 1h2v3H5zM1 4h10v2H1zM3 6h6v2H3zM2 8h3v3H2zm5 0h3v3H7z"/><path fill="#f6d55c" d="M5 2h2v3H5zM2 5h8v1H2zM4 6h4v2H4zM3 8h2v2H3zm4 0h2v2H7z"/></svg>`
    },
    flower: {
      label: '像素小花',
      svg: `<svg class="memo-pixel-icon" viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg"><path fill="#d87093" d="M4 1h4v3H4zM4 8h4v3H4zM1 4h3v4H1zM8 4h3v4H8z"/><path fill="#f7d154" d="M4 4h4v4H4z"/></svg>`
    }
  };

  function collectMaskTerms(settings, draft) {
    const terms = [];
    if (settings.maskChar && draft.author?.trim()) terms.push(draft.author.trim());
    if (settings.maskUser && draft.userName?.trim()) terms.push(draft.userName.trim());
    if (settings.maskExtraWords?.trim()) {
      const extras = settings.maskExtraWords.split(/[\n,，、]+/).map((s) => s.trim()).filter(Boolean);
      terms.push(...extras);
    }
    // Sort longest first so compound names match before substrings
    return [...new Set(terms)].sort((a, b) => b.length - a.length);
  }

  function renderMaskReplacement(matchedText, settings) {
    const style = settings.maskStyle || 'black';
    if (style === 'black') {
      return `<span class="memo-mask memo-mask-black" aria-label="已打码">${escapeHtml(matchedText)}</span>`;
    }
    if (style === 'symbol') {
      const len = Math.max(2, Math.min(6, Array.from(matchedText).length));
      return `<span class="memo-mask memo-mask-symbol">${'█'.repeat(len)}</span>`;
    }
    if (style === 'custom') {
      const rep = settings.maskCustomText?.trim() || '某人';
      return `<span class="memo-mask memo-mask-custom">${escapeHtml(rep)}</span>`;
    }
    if (style === 'pixel') {
      const icon = PIXEL_ICONS[settings.maskPixelKind] || PIXEL_ICONS.cat;
      return `<span class="memo-mask memo-mask-pixel" title="${icon.label}">${icon.svg}</span>`;
    }
    return escapeHtml(matchedText);
  }

  function applyMaskingToText(plainText, terms, settings) {
    if (!terms.length || !plainText) return escapeHtml(plainText);
    const escapedTerms = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const re = new RegExp(`(${escapedTerms.join('|')})`, 'g');
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(plainText)) !== null) {
      if (m.index > last) out += escapeHtml(plainText.slice(last, m.index));
      out += renderMaskReplacement(m[1], settings);
      last = m.index + m[1].length;
    }
    if (last < plainText.length) out += escapeHtml(plainText.slice(last));
    return out;
  }

  // Transform inline markdown (*italic*, ~~strike~~) and quotes (「…」『…』“…”"…") on plain text segment
  function formatInlineSegment(raw, terms, settings) {
    // Tokenize in order: strike -> italic -> quotes -> plain text with masking
    const tokens = [];
    const patterns = [];
    if (settings.keepStrike) patterns.push({ type: 'strike', re: /~~([^~\n]+?)~~/ });
    if (settings.keepItalic) patterns.push({ type: 'italic', re: /(?<!\*)\*([^*\n]+?)\*(?!\*)/ });
    if (settings.quoteHighlight) patterns.push({ type: 'quote', re: /(「[^」\n]*」|『[^』\n]*』|“[^”\n]*”|"[^"\n]*")/ });

    if (!patterns.length) {
      return applyMaskingToText(raw, terms, settings);
    }

    const combined = new RegExp(patterns.map((p) => `(${p.re.source})`).join('|'), 'g');
    let out = '';
    let last = 0;
    let m;
    while ((m = combined.exec(raw)) !== null) {
      if (m.index > last) {
        out += applyMaskingToText(raw.slice(last, m.index), terms, settings);
      }
      const full = m[0];
      if (settings.keepStrike && full.startsWith('~~') && full.endsWith('~~')) {
        out += `<del class="memo-strike">${applyMaskingToText(full.slice(2, -2), terms, settings)}</del>`;
      } else if (settings.keepItalic && full.startsWith('*') && full.endsWith('*')) {
        out += `<em class="memo-italic">${applyMaskingToText(full.slice(1, -1), terms, settings)}</em>`;
      } else if (settings.quoteHighlight) {
        out += `<span class="memo-quote">${applyMaskingToText(full, terms, settings)}</span>`;
      } else {
        out += applyMaskingToText(full, terms, settings);
      }
      last = m.index + full.length;
    }
    if (last < raw.length) {
      out += applyMaskingToText(raw.slice(last), terms, settings);
    }
    return out;
  }

  // Render an entry's text with user secondary marks (highlight/underline/circle/accent) + inline formatting + masking
  function renderEntryParagraphsHtml(entry, settings, draft) {
    const text = String(entry.text || '');
    const terms = collectMaskTerms(settings, draft);
    const marks = (entry.marks || []).slice().sort((a, b) => a.start - b.start);

    // Split text into slices by mark boundaries first, then split by newlines into paragraphs
    const slices = [];
    let pos = 0;
    for (const mk of marks) {
      const s = Math.max(pos, Math.min(text.length, mk.start));
      const e = Math.max(s, Math.min(text.length, mk.end));
      if (s > pos) slices.push({ text: text.slice(pos, s), mark: null });
      if (e > s) slices.push({ text: text.slice(s, e), mark: mk });
      pos = e;
    }
    if (pos < text.length) slices.push({ text: text.slice(pos), mark: null });

    // Rebuild into paragraph HTML arrays
    const paragraphs = [[]];
    for (const sl of slices) {
      const parts = sl.text.split(/\r?\n/);
      parts.forEach((part, idx) => {
        if (idx > 0) paragraphs.push([]);
        if (!part) return;
        const inner = formatInlineSegment(part, terms, settings);
        if (sl.mark) {
          const styleAttr = sl.mark.color ? ` style="--memo-mark-color:${escapeHtml(sl.mark.color)}"` : '';
          paragraphs[paragraphs.length - 1].push(
            `<span class="memo-mark memo-mark-${escapeHtml(sl.mark.kind)}" data-mark-id="${escapeHtml(sl.mark.id)}"${styleAttr}>${inner}</span>`
          );
        } else {
          paragraphs[paragraphs.length - 1].push(inner);
        }
      });
    }

    return paragraphs
      .filter((p) => p.length > 0)
      .map((p) => `<p class="memo-p">${p.join('')}</p>`)
      .join('');
  }

  // Split text into sentences for the `read` plugin tap-sentence selector
  function splitIntoSentences(text) {
    const clean = String(text || '').replace(/\r\n/g, '\n');
    const paragraphs = clean.split(/\n+/).map((p) => p.trim()).filter(Boolean);
    const sentences = [];
    let idx = 0;
    for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
      const p = paragraphs[pIdx];
      // Split by Chinese/English sentence endings while keeping closing quotes/brackets attached
      const regex = /[^。！？!?…\n]+(?:[。！？!?…]+[」』”"’）)]*|$)/g;
      let m;
      let matchedAny = false;
      while ((m = regex.exec(p)) !== null) {
        const seg = m[0].trim();
        if (seg) {
          matchedAny = true;
          sentences.push({ index: idx++, pIdx, text: seg });
        }
      }
      if (!matchedAny && p) {
        sentences.push({ index: idx++, pIdx, text: p });
      }
    }
    return sentences;
  }

  Memo.typography = {
    PIXEL_ICONS,
    collectMaskTerms,
    applyMaskingToText,
    renderEntryParagraphsHtml,
    splitIntoSentences
  };
