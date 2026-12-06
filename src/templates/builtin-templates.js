  // 16 Phase-1 Built-in Unified CSS Templates (Paper & Books + Minimalist Cards)
  const BUILTIN_TEMPLATES = [
    /* ================= 纸页与书籍 (9) ================= */
    {
      id: 'print-novel',
      name: '小说章页',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'cream',
      previewColors: ['#faf3e4', '#28251f', '#8a6d4b'],
      css: `
.memo-card.memo-tpl-print-novel {
  --memo-bg: #faf3e4;
  --memo-ink: #28251f;
  --memo-muted: #7c7160;
  --memo-accent: #8a6d4b;
  --memo-quote: #7d4e2d;
  --memo-rule: rgba(40, 37, 31, 0.16);
  --memo-pad-x: 38px;
  --memo-pad-y: 44px;
}
.memo-card.memo-tpl-print-novel .memo-eyebrow {
  padding-bottom: 8px;
  border-bottom: 1px solid var(--memo-rule);
  margin-bottom: 18px;
}
.memo-card.memo-tpl-print-novel .memo-title {
  text-align: center;
  margin-bottom: 8px;
  font-size: 1.32em;
}
.memo-card.memo-tpl-print-novel .memo-p {
  text-indent: 2em;
}
`
    },
    {
      id: 'print-essay',
      name: '散文内页',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'xuan',
      previewColors: ['#faf7ef', '#2d2a24', '#6d665a'],
      css: `
.memo-card.memo-tpl-print-essay {
  --memo-bg: #faf7ef;
  --memo-ink: #2d2a24;
  --memo-muted: #82796c;
  --memo-accent: #6d665a;
  --memo-quote: #8b5a3c;
  --memo-pad-x: 44px;
  --memo-pad-y: 52px;
}
.memo-card.memo-tpl-print-essay .memo-header {
  text-align: left;
  margin-bottom: 26px;
}
.memo-card.memo-tpl-print-essay .memo-title {
  font-weight: 600;
  font-size: 1.25em;
  letter-spacing: 0.1em;
}
.memo-card.memo-tpl-print-essay .memo-footer {
  border-top: 0;
  justify-content: flex-end;
  padding-top: 8px;
}
.memo-card.memo-tpl-print-essay .memo-avatar { display: none; }
`
    },
    {
      id: 'print-classics',
      name: '译著书页',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'cream',
      previewColors: ['#f8f3e9', '#2b2723', '#60594d'],
      css: `
.memo-card.memo-tpl-print-classics {
  --memo-bg: #f8f3e9;
  --memo-ink: #2b2723;
  --memo-muted: #70685b;
  --memo-accent: #60594d;
  --memo-quote: #734c33;
  --memo-rule: rgba(43, 39, 35, 0.22);
  --memo-pad-x: 40px;
  --memo-pad-y: 46px;
}
.memo-card.memo-tpl-print-classics .memo-inner::before {
  content: "";
  display: block;
  height: 3px;
  border-top: 1px solid var(--memo-rule);
  border-bottom: 1px solid var(--memo-rule);
  margin-bottom: 22px;
}
.memo-card.memo-tpl-print-classics .memo-title {
  text-align: center;
  font-size: 1.28em;
  letter-spacing: 0.14em;
}
.memo-card.memo-tpl-print-classics .memo-footer {
  border-top: 3px double var(--memo-rule);
}
`
    },
    {
      id: 'fold-mail',
      name: '折痕来信',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'xuan',
      previewColors: ['#faf7f4', '#24211e', '#8e7f75'],
      css: `
.memo-card.memo-tpl-fold-mail {
  --memo-bg: #faf7f4;
  --memo-ink: #24211e;
  --memo-muted: #7c716a;
  --memo-accent: #8e7f75;
  --memo-quote: #7c4d3a;
  --memo-pad-x: 40px;
  --memo-pad-y: 46px;
}
.memo-card.memo-tpl-fold-mail .memo-fx-layer {
  background:
    linear-gradient(180deg, transparent 32.5%, rgba(0,0,0,0.045) 33.2%, rgba(255,255,255,0.45) 33.8%, transparent 35%),
    linear-gradient(180deg, transparent 66%, rgba(0,0,0,0.045) 66.7%, rgba(255,255,255,0.45) 67.3%, transparent 68.5%);
}
.memo-card.memo-tpl-fold-mail .memo-eyebrow {
  justify-content: flex-end;
  font-style: italic;
}
.memo-card.memo-tpl-fold-mail .memo-footer {
  border-top: 1px dashed var(--memo-rule);
}
`
    },
    {
      id: 'mountain-mail',
      name: '山印信笺',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'xuan',
      previewColors: ['#faf9f6', '#211f1e', '#b24a3e'],
      css: `
.memo-card.memo-tpl-mountain-mail {
  --memo-bg: #faf9f6;
  --memo-ink: #211f1e;
  --memo-muted: #7a746e;
  --memo-accent: #b24a3e;
  --memo-quote: #9c4237;
  --memo-pad-x: 40px;
  --memo-pad-y: 48px;
}
.memo-card.memo-tpl-mountain-mail .memo-deco-layer {
  background: radial-gradient(ellipse 90% 35% at 50% 105%, rgba(120, 134, 140, 0.14), transparent 72%);
}
.memo-card.memo-tpl-mountain-mail .memo-inner::after {
  content: "拾";
  position: absolute;
  top: 22px;
  right: 24px;
  width: 24px;
  height: 24px;
  border: 1.5px solid var(--memo-accent);
  color: var(--memo-accent);
  font-size: 12px;
  line-height: 21px;
  text-align: center;
  border-radius: 3px;
  opacity: 0.72;
}
.memo-card.memo-tpl-mountain-mail .memo-footer {
  border-top: 0;
}
`
    },
    {
      id: 'blue-chapter',
      name: '湖蓝章页',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'watercolor',
      previewColors: ['#f8fafb', '#1c242b', '#5d8299'],
      css: `
.memo-card.memo-tpl-blue-chapter {
  --memo-bg: #f8fafb;
  --memo-ink: #1c242b;
  --memo-muted: #6c808f;
  --memo-accent: #5d8299;
  --memo-quote: #396885;
  --memo-rule: rgba(93, 130, 153, 0.25);
  --memo-pad-x: 38px;
  --memo-pad-y: 44px;
}
.memo-card.memo-tpl-blue-chapter .memo-deco-layer {
  border-top: 5px solid var(--memo-accent);
}
.memo-card.memo-tpl-blue-chapter .memo-title {
  color: var(--memo-accent);
  border-left: 3px solid var(--memo-accent);
  padding-left: 12px;
  font-size: 1.24em;
}
`
    },
    {
      id: 'letter-lined',
      name: '横线手札',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'cream',
      previewColors: ['#faf5e9', '#40382f', '#a65a4c'],
      css: `
.memo-card.memo-tpl-letter-lined {
  --memo-bg: #faf5e9;
  --memo-ink: #40382f;
  --memo-muted: #8a7c6d;
  --memo-accent: #a65a4c;
  --memo-quote: #9c4d3f;
  --memo-pad-x: 44px;
  --memo-pad-y: 42px;
}
.memo-card.memo-tpl-letter-lined .memo-deco-layer {
  border-left: 1.5px solid rgba(166, 90, 76, 0.28);
  left: 28px;
}
.memo-card.memo-tpl-letter-lined .memo-body {
  background-image: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent calc(1.85em - 1px),
    rgba(64, 56, 47, 0.11) calc(1.85em - 1px),
    rgba(64, 56, 47, 0.11) 1.85em
  );
  background-position: 0 0.25em;
}
`
    },
    {
      id: 'folio-side',
      name: '侧题书页',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'linen',
      previewColors: ['#f9f6ee', '#35312c', '#88735b'],
      css: `
.memo-card.memo-tpl-folio-side {
  --memo-bg: #f9f6ee;
  --memo-ink: #35312c;
  --memo-muted: #88735b;
  --memo-accent: #88735b;
  --memo-quote: #7d5336;
  --memo-pad-x: 34px;
  --memo-pad-y: 40px;
}
.memo-card.memo-tpl-folio-side:not(.memo-vertical) .memo-inner {
  display: grid;
  grid-template-columns: 54px 1fr;
  grid-template-rows: auto 1fr auto;
  column-gap: 20px;
}
.memo-card.memo-tpl-folio-side:not(.memo-vertical) .memo-header {
  grid-column: 1;
  grid-row: 1 / 4;
  writing-mode: vertical-rl;
  border-right: 1px solid var(--memo-rule);
  padding-right: 12px;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.memo-card.memo-tpl-folio-side:not(.memo-vertical) .memo-body {
  grid-column: 2;
  grid-row: 1 / 3;
}
.memo-card.memo-tpl-folio-side:not(.memo-vertical) .memo-footer {
  grid-column: 2;
  grid-row: 3;
}
`
    },
    {
      id: 'slant-chapter',
      name: '斜章扉页',
      category: 'paper',
      categoryLabel: '纸页与书籍',
      defaultPaper: 'cream',
      previewColors: ['#fbf5ec', '#241f1a', '#7c6f60'],
      css: `
.memo-card.memo-tpl-slant-chapter {
  --memo-bg: #fbf5ec;
  --memo-ink: #241f1a;
  --memo-muted: #7c6f60;
  --memo-accent: #60584e;
  --memo-quote: #8f4f32;
  --memo-pad-x: 40px;
  --memo-pad-y: 50px;
}
.memo-card.memo-tpl-slant-chapter .memo-deco-layer::before {
  content: "";
  position: absolute;
  top: -20px;
  right: 26px;
  width: 1px;
  height: 110px;
  background: var(--memo-rule);
  transform: rotate(22deg);
}
.memo-card.memo-tpl-slant-chapter .memo-title {
  font-size: 1.45em;
  font-style: italic;
  letter-spacing: 0.08em;
}
`
    },

    /* ================= 简约书摘卡 (7) ================= */
    {
      id: 'classic-card',
      name: '经典留白',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'none',
      previewColors: ['#ffffff', '#222222', '#c07a56'],
      css: `
.memo-card.memo-tpl-classic-card {
  --memo-bg: #ffffff;
  --memo-ink: #222222;
  --memo-muted: #8a8a8a;
  --memo-accent: #c07a56;
  --memo-quote: #b05c38;
  --memo-rule: rgba(0, 0, 0, 0.08);
  --memo-radius: 16px;
  --memo-pad-x: 34px;
  --memo-pad-y: 38px;
}
.memo-card.memo-tpl-classic-card .memo-body::before {
  content: "“";
  display: block;
  font-family: Georgia, serif;
  font-size: 3.4em;
  line-height: 0.6;
  color: var(--memo-accent);
  opacity: 0.35;
  margin-bottom: 10px;
}
`
    },
    {
      id: 'cinema-frame',
      name: '影帧字幕',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'dark',
      previewColors: ['#111214', '#ece8df', '#d9b574'],
      css: `
.memo-card.memo-tpl-cinema-frame {
  --memo-bg: #111214;
  --memo-ink: #ece8df;
  --memo-muted: #938e84;
  --memo-accent: #d9b574;
  --memo-quote: #f2cf8d;
  --memo-rule: rgba(236, 232, 223, 0.14);
  --memo-radius: 4px;
  --memo-pad-x: 36px;
  --memo-pad-y: 52px;
}
.memo-card.memo-tpl-cinema-frame .memo-deco-layer {
  border-top: 22px solid #050506;
  border-bottom: 22px solid #050506;
}
.memo-card.memo-tpl-cinema-frame .memo-p {
  text-align: center;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.65);
}
.memo-card.memo-tpl-cinema-frame .memo-title {
  text-align: center;
  color: var(--memo-accent);
  font-size: 1.12em;
  letter-spacing: 0.2em;
}
.memo-card.memo-tpl-cinema-frame .memo-footer {
  border-top: 0;
  justify-content: center;
}
`
    },
    {
      id: 'vintage-tape',
      name: '复古磁带',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'kraft',
      previewColors: ['#f3ead8', '#2a241f', '#d95d39'],
      css: `
.memo-card.memo-tpl-vintage-tape {
  --memo-bg: #f3ead8;
  --memo-ink: #2a241f;
  --memo-muted: #766a5e;
  --memo-accent: #d95d39;
  --memo-quote: #c24b29;
  --memo-rule: rgba(42, 36, 31, 0.18);
  --memo-radius: 14px;
  --memo-pad-x: 32px;
  --memo-pad-y: 36px;
}
.memo-card.memo-tpl-vintage-tape .memo-deco-layer {
  border: 10px solid #2c2a29;
  border-radius: 14px;
}
.memo-card.memo-tpl-vintage-tape .memo-inner::before {
  content: "SIDE A · 90 MIN";
  display: block;
  background: var(--memo-accent);
  color: #fff8ef;
  font-family: "JetBrains Mono", monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  padding: 5px 12px;
  border-radius: 4px;
  margin-bottom: 18px;
}
`
    },
    {
      id: 'daily-calendar',
      name: '单页日历',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'cream',
      previewColors: ['#fcfaf5', '#22201e', '#c94038'],
      css: `
.memo-card.memo-tpl-daily-calendar {
  --memo-bg: #fcfaf5;
  --memo-ink: #22201e;
  --memo-muted: #7f776e;
  --memo-accent: #c94038;
  --memo-quote: #b83830;
  --memo-rule: rgba(34, 32, 30, 0.14);
  --memo-radius: 10px;
  --memo-pad-x: 34px;
  --memo-pad-y: 38px;
}
.memo-card.memo-tpl-daily-calendar .memo-deco-layer {
  border-top: 12px solid var(--memo-accent);
}
.memo-card.memo-tpl-daily-calendar .memo-eyebrow {
  color: var(--memo-accent);
  font-weight: 700;
  border-bottom: 1.5px solid var(--memo-accent);
  padding-bottom: 8px;
  margin-bottom: 16px;
}
`
    },
    {
      id: 'poem-vertical',
      name: '诗笺乌丝栏',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'xuan',
      defaultOrientation: 'vertical',
      previewColors: ['#f7f1e3', '#27221d', '#a83e36'],
      css: `
.memo-card.memo-tpl-poem-vertical {
  --memo-bg: #f7f1e3;
  --memo-ink: #27221d;
  --memo-muted: #7d6f5e;
  --memo-accent: #a83e36;
  --memo-quote: #9a372f;
  --memo-rule: rgba(168, 62, 54, 0.34);
  --memo-pad-x: 36px;
  --memo-pad-y: 38px;
}
.memo-card.memo-tpl-poem-vertical .memo-deco-layer {
  inset: 14px;
  border: 2px solid var(--memo-rule);
  outline: 1px solid var(--memo-rule);
  outline-offset: 4px;
}
`
    },
    {
      id: 'tide-silhouette',
      name: '潮汐剪影',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'dark',
      previewColors: ['#1b2224', '#e0e0d6', '#8cdecd'],
      css: `
.memo-card.memo-tpl-tide-silhouette {
  --memo-bg: #1b2224;
  --memo-ink: #e0e0d6;
  --memo-muted: #8ea0a3;
  --memo-accent: #8cdecd;
  --memo-quote: #9cead9;
  --memo-rule: rgba(140, 222, 205, 0.22);
  --memo-radius: 12px;
  --memo-pad-x: 38px;
  --memo-pad-y: 44px;
}
.memo-card.memo-tpl-tide-silhouette .memo-deco-layer {
  background:
    radial-gradient(circle at 85% 15%, rgba(140, 222, 205, 0.16), transparent 48%),
    radial-gradient(circle at 12% 92%, rgba(84, 152, 168, 0.18), transparent 52%);
}
.memo-card.memo-tpl-tide-silhouette .memo-title {
  color: var(--memo-accent);
}
`
    },
    {
      id: 'minimal-polaroid',
      name: '拍立得相纸',
      category: 'card',
      categoryLabel: '简约书摘卡',
      defaultPaper: 'none',
      previewColors: ['#fefefe', '#2e2e2e', '#6f7d8c'],
      css: `
.memo-card.memo-tpl-minimal-polaroid {
  --memo-bg: #fefefe;
  --memo-ink: #2e2e2e;
  --memo-muted: #868e96;
  --memo-accent: #6f7d8c;
  --memo-quote: #526478;
  --memo-rule: rgba(0, 0, 0, 0.08);
  --memo-radius: 4px;
  --memo-pad-x: 24px;
  --memo-pad-y: 24px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.14);
}
.memo-card.memo-tpl-minimal-polaroid .memo-body {
  background: #f5f3ef;
  padding: 28px 24px;
  border-radius: 2px;
  box-shadow: inset 0 1px 4px rgba(0, 0, 0, 0.06);
}
.memo-card.memo-tpl-minimal-polaroid .memo-footer {
  border-top: 0;
  padding-top: 22px;
  padding-bottom: 10px;
}
`
    }
  ];

  const TEMPLATE_CATEGORIES = [
    { id: 'paper', label: '纸页与书籍' },
    { id: 'card', label: '简约书摘卡' }
  ];

  function getTemplateById(id) {
    return BUILTIN_TEMPLATES.find((t) => t.id === id) || BUILTIN_TEMPLATES[0];
  }

  function getAllTemplatesCss() {
    return BUILTIN_TEMPLATES.map((t) => t.css).join('\n');
  }

  Memo.templates = {
    BUILTIN_TEMPLATES,
    TEMPLATE_CATEGORIES,
    getTemplateById,
    getAllTemplatesCss
  };
