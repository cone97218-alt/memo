  // 8 truly distinct, museum-grade architectural templates on unified .memo-card CSS
  const BUILTIN_TEMPLATES = [
    /* 1. 经典 (Classic) */
    {
      id: 'classic',
      name: '经典',
      css: `
.memo-card.memo-tpl-classic .memo-classic-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 26px;
}
.memo-card.memo-tpl-classic .memo-classic-name {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.05em;
  line-height: 1.3;
}
.memo-card.memo-tpl-classic .memo-classic-date {
  font-size: 12px;
  color: var(--memo-sub);
  margin-top: 3px;
  letter-spacing: 0.05em;
}
.memo-card.memo-tpl-classic .memo-body {
  margin-bottom: 26px;
}
.memo-card.memo-tpl-classic .memo-source-block {
  display: block;
  font-size: 13px;
  color: var(--memo-sub);
  line-height: 1.8;
  letter-spacing: 0.08em;
}
.memo-card.memo-tpl-classic .memo-source-title::before { content: "／ "; }
.memo-card.memo-tpl-classic .memo-source-author { padding-left: 1.3em; margin-top: 2px; }
`
    },

    /* 2. 人像 (Portrait) */
    {
      id: 'portrait',
      name: '人像',
      css: `
.memo-card.memo-tpl-portrait .memo-inner {
  padding: 38px 30px 28px;
  text-align: center;
}
.memo-card.memo-tpl-portrait .memo-portrait-head {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.memo-card.memo-tpl-portrait .memo-portrait-avatar {
  width: 82px;
  height: 82px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 14px;
  box-shadow: 0 0 0 4px rgba(127, 127, 127, 0.14);
}
.memo-card.memo-tpl-portrait .memo-portrait-name {
  font-size: 20px;
  font-weight: 600;
  letter-spacing: 0.06em;
}
.memo-card.memo-tpl-portrait .memo-portrait-date {
  font-size: 12px;
  color: var(--memo-sub);
  margin-top: 4px;
  letter-spacing: 0.06em;
}
.memo-card.memo-tpl-portrait .memo-portrait-line {
  width: 36px;
  height: 1px;
  background: currentColor;
  opacity: 0.35;
  margin: 18px auto 22px;
}
.memo-card.memo-tpl-portrait .memo-body {
  text-align: left;
}
.memo-card.memo-tpl-portrait .memo-source-block {
  display: block;
  margin-top: 26px;
  font-size: 13px;
  color: var(--memo-sub);
  letter-spacing: 0.08em;
  text-align: center;
}
.memo-card.memo-tpl-portrait .memo-source-title::before { content: "／ "; }
.memo-card.memo-tpl-portrait .memo-watermark { text-align: center; }
`
    },

    /* 3. 双人横幅 (Landscape Dual-Avatar) */
    {
      id: 'landscape',
      name: '双人',
      css: `
.memo-card.memo-tpl-landscape .memo-inner {
  padding: 34px 28px 26px;
  text-align: center;
}
.memo-card.memo-tpl-landscape .memo-dual-avatars {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.memo-card.memo-tpl-landscape .memo-dual-imgs {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-bottom: 14px;
}
.memo-card.memo-tpl-landscape .memo-dual-img {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  object-fit: cover;
  box-shadow: 0 0 0 3px rgba(127, 127, 127, 0.14);
}
.memo-card.memo-tpl-landscape .memo-dual-names {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.06em;
}
.memo-card.memo-tpl-landscape .memo-dual-x {
  opacity: 0.42;
  margin: 0 9px;
  font-weight: 400;
}
.memo-card.memo-tpl-landscape .memo-dual-date {
  font-size: 12px;
  color: var(--memo-sub);
  margin-top: 4px;
}
.memo-card.memo-tpl-landscape .memo-dual-line {
  width: 36px;
  height: 1px;
  background: currentColor;
  opacity: 0.35;
  margin: 16px auto 22px;
}
.memo-card.memo-tpl-landscape .memo-body {
  text-align: left;
}
.memo-card.memo-tpl-landscape .memo-source-block {
  display: block;
  margin-top: 24px;
  font-size: 13px;
  color: var(--memo-sub);
  text-align: center;
}
.memo-card.memo-tpl-landscape .memo-source-title::before { content: "／ "; }
.memo-card.memo-tpl-landscape .memo-watermark { text-align: center; }
`
    },

    /* 4. 磁带 (Mixtape) */
    {
      id: 'mixtape',
      name: '磁带',
      css: `
.memo-card.memo-tpl-mixtape .memo-inner {
  padding: 26px 26px 22px;
}
.memo-card.memo-tpl-mixtape .memo-tape-strip {
  display: block;
  height: 11px;
  background: repeating-linear-gradient(90deg, currentColor 0 8px, transparent 8px 14px);
  opacity: 0.34;
  margin: 0 -8px 20px;
}
.memo-card.memo-tpl-mixtape .memo-tape-strip.is-bottom {
  margin: 22px -8px 12px;
}
.memo-card.memo-tpl-mixtape .memo-main-layout {
  display: grid;
  grid-template-columns: 98px 1fr;
  gap: 16px;
  flex: 1 1 auto;
}
.memo-card.memo-tpl-mixtape .memo-mixtape-side {
  display: flex;
  flex-direction: column;
  font-family: "JetBrains Mono", "SF Mono", ui-monospace, Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.1em;
  line-height: 1.8;
  color: var(--memo-sub);
}
.memo-card.memo-tpl-mixtape .memo-mt-track {
  font-size: 15px;
  font-weight: 700;
  color: var(--memo-fg);
  letter-spacing: 0.2em;
  margin-bottom: 2px;
}
.memo-card.memo-tpl-mixtape .memo-mt-side {
  font-size: 9px;
  letter-spacing: 0.22em;
  opacity: 0.72;
  margin-bottom: 12px;
}
.memo-card.memo-tpl-mixtape .memo-body {
  padding-left: 15px;
  border-left: 3px solid currentColor;
}
.memo-card.memo-tpl-mixtape .memo-p {
  text-indent: 0;
}
.memo-card.memo-tpl-mixtape .memo-watermark {
  font-family: "JetBrains Mono", ui-monospace, monospace;
  font-size: 9px;
  letter-spacing: 0.22em;
  margin-top: 6px;
}
`
    },

    /* 5. 影帧 (Filmframe) */
    {
      id: 'filmframe',
      name: '影帧',
      css: `
.memo-card.memo-tpl-filmframe {
  min-height: 440px;
}
.memo-card.memo-tpl-filmframe .memo-inner {
  padding: 0;
}
.memo-card.memo-tpl-filmframe .memo-film-bar {
  display: flex;
  height: 24px;
  background: #0d0d0e;
  align-items: center;
  justify-content: space-around;
  padding: 0 10px;
  flex: 0 0 auto;
}
.memo-card.memo-tpl-filmframe .memo-film-hole {
  width: 12px;
  height: 8px;
  background: var(--memo-bg);
  border-radius: 1.5px;
}
.memo-card.memo-tpl-filmframe .memo-main-layout {
  padding: 38px 30px 24px;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.memo-card.memo-tpl-filmframe .memo-body {
  text-align: center;
  font-style: italic;
}
.memo-card.memo-tpl-filmframe .memo-p {
  text-indent: 0;
}
.memo-card.memo-tpl-filmframe .memo-source-block {
  display: block;
  padding: 0 30px 18px;
  text-align: center;
  font-size: 12px;
  color: var(--memo-sub);
  letter-spacing: 0.16em;
  line-height: 1.85;
}
.memo-card.memo-tpl-filmframe .memo-source-author {
  font-size: 14px;
  font-weight: 600;
  color: var(--memo-fg);
  margin-bottom: 2px;
}
.memo-card.memo-tpl-filmframe .memo-watermark {
  margin-top: 0;
  background: #0d0d0e;
  color: rgba(255, 255, 255, 0.82);
  opacity: 1;
  font-size: 10px;
  padding: 8px 18px;
  letter-spacing: 0.22em;
  text-align: right;
}
`
    },

    /* 6. 诗笺 (Verse - Vertical Writing) */
    {
      id: 'verse',
      name: '诗笺',
      css: `
.memo-card.memo-tpl-verse .memo-inner {
  padding: 32px 26px 22px;
}
.memo-card.memo-tpl-verse .memo-main-layout {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 16px;
  align-items: start;
  flex: 1 1 auto;
}
.memo-card.memo-tpl-verse .memo-body {
  writing-mode: vertical-rl;
  text-orientation: upright;
  letter-spacing: 0.16em;
  max-height: 400px;
  justify-self: end;
}
.memo-card.memo-tpl-verse .memo-p {
  text-indent: 2em;
  margin: 0 0 0 12px;
}
.memo-card.memo-tpl-verse .memo-verse-side {
  display: flex;
  flex-direction: column;
  gap: 14px;
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 12px;
  letter-spacing: 0.3em;
  color: var(--memo-sub);
  border-left: 1px solid currentColor;
  padding: 6px 6px 6px 14px;
}
.memo-card.memo-tpl-verse .memo-verse-author {
  font-size: 15px;
  color: var(--memo-fg);
  font-weight: 600;
}
.memo-card.memo-tpl-verse .memo-watermark {
  margin-top: 22px;
  border-top: 1px solid rgba(127, 127, 127, 0.28);
  padding-top: 10px;
}
`
    },

    /* 7. 锦书 (Jinshu) */
    {
      id: 'jinshu',
      name: '锦书',
      css: `
.memo-card.memo-tpl-jinshu .memo-inner {
  padding: 32px 30px 24px;
}
.memo-card.memo-tpl-jinshu .memo-jinshu-head {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  margin-bottom: 26px;
}
.memo-card.memo-tpl-jinshu .memo-jinshu-vtitle {
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 26px;
  letter-spacing: 0.36em;
  line-height: 1.08;
  font-weight: 600;
}
.memo-card.memo-tpl-jinshu .memo-jinshu-vauthor {
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 12px;
  letter-spacing: 0.28em;
  color: var(--memo-sub);
  padding-top: 4px;
}
.memo-card.memo-tpl-jinshu .memo-body {
  margin-bottom: 18px;
}
.memo-card.memo-tpl-jinshu .memo-source-block {
  display: block;
  border-top: 1px solid rgba(127, 127, 127, 0.22);
  padding-top: 12px;
  font-size: 12px;
  color: var(--memo-sub);
  letter-spacing: 0.08em;
}
.memo-card.memo-tpl-jinshu .memo-source-title::before { content: "／ "; }
`
    },

    /* 8. 日历 (Calendar) */
    {
      id: 'calendar',
      name: '日历',
      css: `
.memo-card.memo-tpl-calendar .memo-inner {
  padding: 34px 30px 26px;
}
.memo-card.memo-tpl-calendar .memo-cal-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 24px;
}
.memo-card.memo-tpl-calendar .memo-cal-day {
  font-size: 62px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.02em;
  font-family: -apple-system, "Helvetica Neue", Arial, sans-serif;
}
.memo-card.memo-tpl-calendar .memo-cal-monyr {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.22em;
  margin-top: 8px;
  font-family: -apple-system, "Helvetica Neue", Arial, sans-serif;
}
.memo-card.memo-tpl-calendar .memo-cal-week {
  font-size: 12px;
  color: var(--memo-sub);
  letter-spacing: 0.16em;
  margin-top: 5px;
}
.memo-card.memo-tpl-calendar .memo-cal-line {
  width: 34px;
  height: 1px;
  background: currentColor;
  opacity: 0.35;
  margin-top: 14px;
}
.memo-card.memo-tpl-calendar .memo-body {
  margin-bottom: 24px;
}
.memo-card.memo-tpl-calendar .memo-source-block {
  display: block;
  text-align: center;
  font-size: 13px;
  color: var(--memo-sub);
  letter-spacing: 0.08em;
  line-height: 1.85;
}
.memo-card.memo-tpl-calendar .memo-watermark {
  text-align: center;
}
`
    }
  ];

  function getTemplateById(id) {
    return BUILTIN_TEMPLATES.find((t) => t.id === id) || BUILTIN_TEMPLATES[0];
  }

  function getAllTemplatesCss() {
    return BUILTIN_TEMPLATES.map((t) => t.css).join('\n');
  }

  Memo.templates = {
    BUILTIN_TEMPLATES,
    getTemplateById,
    getAllTemplatesCss
  };
