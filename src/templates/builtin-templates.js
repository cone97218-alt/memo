  // 16 Distinctive Templates across 3 Categories + Dynamic Blind Box Engine (all unified on .memo-card)
  const TEMPLATE_CATEGORIES = [
    { id: 'app', label: '拟真阅读与社区' },
    { id: 'paper', label: '纸页与手账' },
    { id: 'card', label: '经典书摘卡' }
  ];

  const BUILTIN_TEMPLATES = [
    /* ================= 1. 拟真阅读与社区 (8) ================= */
    {
      id: 'jinjiang',
      name: '晋江阅读',
      category: 'app',
      lockColors: true,
      css: `
.memo-card.memo-tpl-jinjiang {
  --memo-bg: #e7f4ec;
  --memo-fg: #1b2620;
  --memo-sub: #5c7a6b;
  --memo-accent: #188a68;
  border-radius: 14px;
}
.memo-card.memo-tpl-jinjiang .memo-inner { padding: 0; }
.memo-card.memo-tpl-jinjiang .memo-app-topbar {
  display: flex; align-items: center; justify-content: space-between;
  padding: 13px 20px; font-size: 12px; color: #3f6b56;
  border-bottom: 1px solid rgba(24, 138, 104, 0.14);
  background: rgba(24, 138, 104, 0.05);
}
.memo-card.memo-tpl-jinjiang .memo-main-layout { padding: 24px 24px 20px; }
.memo-card.memo-tpl-jinjiang .memo-p { text-indent: 2em; }
.memo-card.memo-tpl-jinjiang .memo-app-bottombar {
  display: flex; align-items: center; justify-content: space-between;
  padding: 11px 20px; font-size: 11px; color: #5c7a6b;
  border-top: 1px solid rgba(24, 138, 104, 0.12);
}
.memo-card.memo-tpl-jinjiang .memo-watermark { display: none; }
`
    },
    {
      id: 'kindle',
      name: 'Kindle',
      category: 'app',
      lockColors: true,
      css: `
.memo-card.memo-tpl-kindle {
  --memo-bg: #ebe7df;
  --memo-fg: #181816;
  --memo-sub: #615e57;
  --memo-accent: #2c2b28;
  border-radius: 18px;
  border: 10px solid #1d1d1f;
}
.memo-card.memo-tpl-kindle .memo-inner { padding: 20px 26px 18px; }
.memo-card.memo-tpl-kindle .memo-app-topbar {
  display: flex; justify-content: space-between; font-size: 11px;
  color: #615e57; letter-spacing: 0.06em; margin-bottom: 18px;
  padding-bottom: 8px; border-bottom: 1px solid rgba(0,0,0,0.08);
}
.memo-card.memo-tpl-kindle .memo-app-bottombar {
  display: flex; justify-content: space-between; font-size: 11px;
  color: #615e57; margin-top: 22px; padding-top: 10px;
  border-top: 1px solid rgba(0,0,0,0.08);
}
.memo-card.memo-tpl-kindle .memo-watermark { display: none; }
`
    },
    {
      id: 'ao3',
      name: 'AO3 网页',
      category: 'app',
      lockColors: true,
      css: `
.memo-card.memo-tpl-ao3 {
  --memo-bg: #ffffff;
  --memo-fg: #2a2a2a;
  --memo-sub: #666666;
  --memo-accent: #990000;
  border-radius: 8px;
}
.memo-card.memo-tpl-ao3 .memo-inner { padding: 0; }
.memo-card.memo-tpl-ao3 .memo-app-topbar {
  display: flex; align-items: center; justify-content: space-between;
  background: #990000; color: #fff; padding: 11px 18px;
  font-family: Georgia, serif !important; font-size: 14px; font-weight: 700;
}
.memo-card.memo-tpl-ao3 .memo-ao3-meta {
  display: block; margin: 14px 18px 4px; padding: 10px 12px;
  background: #f5f5f5; border: 1px solid #dddddd; border-radius: 3px;
  font-size: 11.5px; color: #444; line-height: 1.65;
}
.memo-card.memo-tpl-ao3 .memo-main-layout { padding: 16px 22px 24px; }
.memo-card.memo-tpl-ao3 .memo-p { text-indent: 0; margin-bottom: 0.9em; }
.memo-card.memo-tpl-ao3 .memo-watermark { padding: 0 22px 16px; margin-top: 0; text-align: right; }
`
    },
    {
      id: 'qqmusic',
      name: 'QQ 音乐',
      category: 'app',
      lockColors: true,
      css: `
.memo-card.memo-tpl-qqmusic {
  --memo-bg: #102520;
  --memo-fg: #e6f2ec;
  --memo-sub: #8db3a4;
  --memo-accent: #4fe49c;
  background: linear-gradient(160deg, #17382f 0%, #0d1d1a 55%, #091211 100%) !important;
  border-radius: 18px;
}
.memo-card.memo-tpl-qqmusic .memo-inner { padding: 26px 26px 22px; }
.memo-card.memo-tpl-qqmusic .memo-music-head {
  display: flex; align-items: center; gap: 14px; margin-bottom: 24px;
}
.memo-card.memo-tpl-qqmusic .memo-music-cover {
  width: 56px; height: 56px; border-radius: 10px; object-fit: cover;
  box-shadow: 0 6px 18px rgba(0,0,0,0.45); flex: 0 0 auto;
}
.memo-card.memo-tpl-qqmusic .memo-music-title {
  font-size: 16px; font-weight: 700; color: #fff;
}
.memo-card.memo-tpl-qqmusic .memo-music-artist {
  font-size: 12px; color: #8db3a4; margin-top: 3px;
}
.memo-card.memo-tpl-qqmusic .memo-p {
  text-indent: 0; color: rgba(230, 242, 236, 0.88);
}
.memo-card.memo-tpl-qqmusic .memo-p:first-child {
  color: #5bf0a8; font-weight: 600;
}
.memo-card.memo-tpl-qqmusic .memo-music-bar {
  display: flex; align-items: center; gap: 10px; margin-top: 26px;
  font-size: 11px; color: #8db3a4;
}
.memo-card.memo-tpl-qqmusic .memo-music-track {
  flex: 1; height: 3px; background: rgba(255,255,255,0.18); border-radius: 99px; overflow: hidden;
}
.memo-card.memo-tpl-qqmusic .memo-music-fill {
  width: 62%; height: 100%; background: #4fe49c;
}
.memo-card.memo-tpl-qqmusic .memo-watermark { text-align: right; color: #6f9486; }
`
    },
    {
      id: 'xiaohongshu',
      name: '小红书',
      category: 'app',
      lockColors: true,
      css: `
.memo-card.memo-tpl-xiaohongshu {
  --memo-bg: #ffffff;
  --memo-fg: #262626;
  --memo-sub: #8c8c8c;
  --memo-accent: #ff2442;
  border-radius: 16px;
}
.memo-card.memo-tpl-xiaohongshu .memo-inner { padding: 22px 22px 18px; }
.memo-card.memo-tpl-xiaohongshu .memo-social-head {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 16px;
}
.memo-card.memo-tpl-xiaohongshu .memo-social-user {
  display: flex; align-items: center; gap: 10px;
}
.memo-card.memo-tpl-xiaohongshu .memo-social-name {
  font-size: 14px; font-weight: 600; color: #222;
}
.memo-card.memo-tpl-xiaohongshu .memo-social-sub {
  font-size: 11px; color: #999;
}
.memo-card.memo-tpl-xiaohongshu .memo-social-follow {
  font-size: 11px; font-weight: 600; color: #ff2442;
  border: 1px solid #ff2442; padding: 3px 11px; border-radius: 999px;
}
.memo-card.memo-tpl-xiaohongshu .memo-p { text-indent: 0; }
.memo-card.memo-tpl-xiaohongshu .memo-social-tags {
  display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px;
  font-size: 12.5px; color: #31506a;
}
.memo-card.memo-tpl-xiaohongshu .memo-social-actions {
  display: flex; align-items: center; justify-content: space-between;
  margin-top: 18px; padding-top: 12px; border-top: 1px solid #f0f0f0;
  font-size: 12px; color: #666;
}
.memo-card.memo-tpl-xiaohongshu .memo-watermark { display: none; }
`
    },
    {
      id: 'moments',
      name: '朋友圈',
      category: 'app',
      lockColors: true,
      css: `
.memo-card.memo-tpl-moments {
  --memo-bg: #ffffff;
  --memo-fg: #191919;
  --memo-sub: #888888;
  --memo-accent: #576b95;
  border-radius: 12px;
}
.memo-card.memo-tpl-moments .memo-inner { padding: 24px 22px 20px; }
.memo-card.memo-tpl-moments .memo-social-head {
  display: flex; align-items: center; gap: 11px; margin-bottom: 12px;
}
.memo-card.memo-tpl-moments .memo-avatar-img { border-radius: 6px; width: 40px; height: 40px; }
.memo-card.memo-tpl-moments .memo-social-name { font-size: 15px; font-weight: 600; color: #576b95; }
.memo-card.memo-tpl-moments .memo-social-sub { font-size: 11px; color: #999; margin-top: 2px; }
.memo-card.memo-tpl-moments .memo-social-follow { display: none; }
.memo-card.memo-tpl-moments .memo-p { text-indent: 0; }
.memo-card.memo-tpl-moments .memo-moments-comments {
  display: block; margin-top: 16px; padding: 10px 12px;
  background: #f7f7f7; border-radius: 6px; font-size: 12.5px; color: #333; line-height: 1.7;
}
.memo-card.memo-tpl-moments .memo-moments-like {
  color: #576b95; font-weight: 500;
}
.memo-card.memo-tpl-moments .memo-watermark { display: none; }
`
    },
    {
      id: 'weibo',
      name: '微博',
      category: 'app',
      lockColors: true,
      css: `
.memo-card.memo-tpl-weibo {
  --memo-bg: #ffffff;
  --memo-fg: #242424;
  --memo-sub: #939393;
  --memo-accent: #ff8200;
  border-radius: 14px;
}
.memo-card.memo-tpl-weibo .memo-inner { padding: 22px 22px 16px; }
.memo-card.memo-tpl-weibo .memo-social-head {
  display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;
}
.memo-card.memo-tpl-weibo .memo-social-user { display: flex; align-items: center; gap: 10px; }
.memo-card.memo-tpl-weibo .memo-social-name { font-size: 15px; font-weight: 600; color: #ff8200; }
.memo-card.memo-tpl-weibo .memo-social-sub { font-size: 11px; color: #939393; margin-top: 2px; }
.memo-card.memo-tpl-weibo .memo-social-follow {
  font-size: 11px; color: #ff8200; border: 1px solid #ff8200;
  padding: 3px 10px; border-radius: 999px;
}
.memo-card.memo-tpl-weibo .memo-p { text-indent: 0; }
.memo-card.memo-tpl-weibo .memo-social-actions {
  display: flex; align-items: center; justify-content: space-around;
  margin-top: 18px; padding-top: 12px; border-top: 1px solid #f2f2f2;
  font-size: 12px; color: #666;
}
.memo-card.memo-tpl-weibo .memo-watermark { display: none; }
`
    },
    {
      id: 'xpost',
      name: 'X · 纯黑',
      category: 'app',
      lockColors: true,
      css: `
.memo-card.memo-tpl-xpost {
  --memo-bg: #000000;
  --memo-fg: #f1f3f5;
  --memo-sub: #71767b;
  --memo-accent: #1d9bf0;
  border-radius: 16px;
  border: 1px solid #2f3336;
}
.memo-card.memo-tpl-xpost .memo-inner { padding: 22px 22px 18px; }
.memo-card.memo-tpl-xpost .memo-social-head {
  display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;
}
.memo-card.memo-tpl-xpost .memo-social-user { display: flex; align-items: center; gap: 10px; }
.memo-card.memo-tpl-xpost .memo-social-name { font-size: 15px; font-weight: 700; color: #e7e9ea; }
.memo-card.memo-tpl-xpost .memo-social-sub { font-size: 12px; color: #71767b; }
.memo-card.memo-tpl-xpost .memo-social-follow {
  font-size: 12px; font-weight: 700; background: #eff3f4; color: #0f1419;
  padding: 4px 13px; border-radius: 999px;
}
.memo-card.memo-tpl-xpost .memo-p { text-indent: 0; color: #e7e9ea; }
.memo-card.memo-tpl-xpost .memo-social-actions {
  display: flex; align-items: center; justify-content: space-between;
  margin-top: 18px; padding-top: 12px; border-top: 1px solid #2f3336;
  font-size: 12px; color: #71767b;
}
.memo-card.memo-tpl-xpost .memo-watermark { display: none; }
`
    },

    /* ================= 2. 纸页与手账 (4) ================= */
    {
      id: 'fold-mail',
      name: '折痕来信',
      category: 'paper',
      css: `
.memo-card.memo-tpl-fold-mail .memo-inner { padding: 40px 34px 32px; }
.memo-card.memo-tpl-fold-mail .memo-fx-layer {
  background:
    linear-gradient(180deg, transparent 32.5%, rgba(0,0,0,0.055) 33.2%, rgba(255,255,255,0.45) 33.9%, transparent 35.5%),
    linear-gradient(180deg, transparent 66%, rgba(0,0,0,0.055) 66.7%, rgba(255,255,255,0.45) 67.4%, transparent 69%);
}
.memo-card.memo-tpl-fold-mail .memo-book-header {
  display: flex; justify-content: flex-end; font-size: 12px; font-style: italic;
  color: var(--memo-sub); margin-bottom: 20px;
}
.memo-card.memo-tpl-fold-mail .memo-source-block {
  display: block; margin-top: 26px; padding-top: 14px;
  border-top: 1px dashed rgba(127,127,127,0.32); text-align: right;
  font-size: 13px; color: var(--memo-sub);
}
`
    },
    {
      id: 'mountain-mail',
      name: '山印信笺',
      category: 'paper',
      css: `
.memo-card.memo-tpl-mountain-mail .memo-inner { padding: 44px 36px 34px; }
.memo-card.memo-tpl-mountain-mail .memo-fx-layer {
  background: radial-gradient(ellipse 95% 36% at 50% 106%, rgba(110, 128, 134, 0.18), transparent 72%);
}
.memo-card.memo-tpl-mountain-mail .memo-inner::after {
  content: "拾";
  position: absolute; top: 22px; right: 24px;
  width: 24px; height: 24px; line-height: 21px; text-align: center;
  border: 1.5px solid #b5453a; color: #b5453a; font-size: 12px; border-radius: 3px; opacity: 0.78;
}
.memo-card.memo-tpl-mountain-mail .memo-source-block {
  display: block; margin-top: 28px; font-size: 13px; color: var(--memo-sub); text-align: right;
}
`
    },
    {
      id: 'letter-lined',
      name: '横线手札',
      category: 'paper',
      css: `
.memo-card.memo-tpl-letter-lined .memo-inner { padding: 36px 30px 28px 44px; }
.memo-card.memo-tpl-letter-lined .memo-fx-layer {
  border-left: 1.5px solid rgba(176, 86, 72, 0.34);
  left: 26px;
}
.memo-card.memo-tpl-letter-lined .memo-body {
  background-image: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent calc(1.9em - 1px),
    rgba(127, 127, 127, 0.16) calc(1.9em - 1px),
    rgba(127, 127, 127, 0.16) 1.9em
  );
  background-position: 0 0.25em;
}
.memo-card.memo-tpl-letter-lined .memo-source-block {
  display: block; margin-top: 24px; font-size: 12.5px; color: var(--memo-sub); text-align: right;
}
`
    },
    {
      id: 'book-page',
      name: '出版书页',
      category: 'paper',
      css: `
.memo-card.memo-tpl-book-page .memo-fx-layer {
  background: linear-gradient(90deg, rgba(0,0,0,0.09) 0%, rgba(0,0,0,0.02) 5%, transparent 12%);
}
.memo-card.memo-tpl-book-page .memo-inner { padding: 32px 34px 28px 42px; }
.memo-card.memo-tpl-book-page .memo-book-header {
  display: flex; justify-content: space-between; font-size: 11px;
  color: var(--memo-sub); letter-spacing: 0.12em;
  padding-bottom: 8px; margin-bottom: 22px;
  border-bottom: 1px solid rgba(127,127,127,0.24);
}
.memo-card.memo-tpl-book-page .memo-source-block {
  display: block; margin-top: 26px; text-align: center; font-size: 12px; color: var(--memo-sub);
}
.memo-card.memo-tpl-book-page .memo-watermark { text-align: center; }
`
    },

    /* ================= 3. 经典书摘卡 (4) ================= */
    {
      id: 'classic',
      name: '经典',
      category: 'card',
      css: `
.memo-card.memo-tpl-classic .memo-classic-head {
  display: flex; align-items: center; gap: 12px; margin-bottom: 24px;
}
.memo-card.memo-tpl-classic .memo-classic-name { font-size: 16px; font-weight: 600; }
.memo-card.memo-tpl-classic .memo-classic-date { font-size: 12px; color: var(--memo-sub); margin-top: 3px; }
.memo-card.memo-tpl-classic .memo-source-block {
  display: block; margin-top: 24px; font-size: 13px; color: var(--memo-sub); line-height: 1.8;
}
.memo-card.memo-tpl-classic .memo-source-title::before { content: "／ "; }
`
    },
    {
      id: 'portrait',
      name: '人像',
      category: 'card',
      css: `
.memo-card.memo-tpl-portrait .memo-inner { padding: 36px 28px 26px; text-align: center; }
.memo-card.memo-tpl-portrait .memo-portrait-head { display: flex; flex-direction: column; align-items: center; }
.memo-card.memo-tpl-portrait .memo-portrait-avatar {
  width: 80px; height: 80px; border-radius: 50%; object-fit: cover;
  margin-bottom: 12px; box-shadow: 0 0 0 4px rgba(127,127,127,0.14);
}
.memo-card.memo-tpl-portrait .memo-portrait-name { font-size: 19px; font-weight: 600; }
.memo-card.memo-tpl-portrait .memo-portrait-date { font-size: 12px; color: var(--memo-sub); margin-top: 4px; }
.memo-card.memo-tpl-portrait .memo-portrait-line {
  width: 34px; height: 1px; background: currentColor; opacity: 0.35; margin: 16px auto 20px;
}
.memo-card.memo-tpl-portrait .memo-body { text-align: left; }
.memo-card.memo-tpl-portrait .memo-source-block {
  display: block; margin-top: 24px; font-size: 13px; color: var(--memo-sub); text-align: center;
}
.memo-card.memo-tpl-portrait .memo-watermark { text-align: center; }
`
    },
    {
      id: 'filmframe',
      name: '影帧胶片',
      category: 'card',
      css: `
.memo-card.memo-tpl-filmframe { min-height: 420px; }
.memo-card.memo-tpl-filmframe .memo-inner { padding: 0; }
.memo-card.memo-tpl-filmframe .memo-film-bar {
  display: flex; height: 24px; background: #0d0d0e;
  align-items: center; justify-content: space-around; padding: 0 10px;
}
.memo-card.memo-tpl-filmframe .memo-film-hole {
  width: 12px; height: 8px; background: var(--memo-bg); border-radius: 1.5px;
}
.memo-card.memo-tpl-filmframe .memo-main-layout {
  padding: 36px 28px 22px; flex: 1; display: flex; flex-direction: column; justify-content: center;
}
.memo-card.memo-tpl-filmframe .memo-body { text-align: center; font-style: italic; }
.memo-card.memo-tpl-filmframe .memo-p { text-indent: 0; }
.memo-card.memo-tpl-filmframe .memo-source-block {
  display: block; padding: 0 28px 16px; text-align: center; font-size: 12px; color: var(--memo-sub); letter-spacing: 0.14em;
}
.memo-card.memo-tpl-filmframe .memo-watermark {
  margin-top: 0; background: #0d0d0e; color: rgba(255,255,255,0.82); opacity: 1;
  font-size: 10px; padding: 8px 16px; letter-spacing: 0.2em; text-align: right;
}
`
    },
    {
      id: 'calendar',
      name: '单页日历',
      category: 'card',
      css: `
.memo-card.memo-tpl-calendar .memo-cal-block {
  display: flex; flex-direction: column; align-items: center; text-align: center; margin-bottom: 22px;
}
.memo-card.memo-tpl-calendar .memo-cal-day {
  font-size: 60px; font-weight: 700; line-height: 1;
  font-family: -apple-system, "Helvetica Neue", Arial, sans-serif !important;
}
.memo-card.memo-tpl-calendar .memo-cal-monyr {
  font-size: 14px; font-weight: 600; letter-spacing: 0.22em; margin-top: 8px;
}
.memo-card.memo-tpl-calendar .memo-cal-week { font-size: 12px; color: var(--memo-sub); margin-top: 4px; }
.memo-card.memo-tpl-calendar .memo-cal-line { width: 32px; height: 1px; background: currentColor; opacity: 0.35; margin-top: 14px; }
.memo-card.memo-tpl-calendar .memo-source-block {
  display: block; margin-top: 22px; text-align: center; font-size: 13px; color: var(--memo-sub);
}
.memo-card.memo-tpl-calendar .memo-watermark { text-align: center; }
`
    }
  ];

  /* ================= 4. 拾句风格「艺术版式盲盒」(CSS 驱动!) ================= */
  const BLINDBOX_LAYOUTS = [
    { id: 'stagger', name: '错落呼吸' },
    { id: 'dropcap', name: '杂志首字' },
    { id: 'dict', name: '词典词条' },
    { id: 'postcard', name: '邮戳明信片' },
    { id: 'vertical', name: '散书竖排' }
  ];

  const BLINDBOX_MOODS = [
    { id: 'cyanotype', name: '蓝晒', bg: '#163554', fg: '#eef5fb', sub: '#9ec0dd', accent: '#c9e4fb' },
    { id: 'darkroom',  name: '暗房光晕', bg: '#141315', fg: '#ede8df', sub: '#928b82', accent: '#e3b878' },
    { id: 'emboss',    name: '纸上压印', bg: '#efece6', fg: '#78726a', sub: '#9e978e', accent: '#5a544c' },
    { id: 'ukiyo',     name: '浮世绘横带', bg: '#f6f1e6', fg: '#26231f', sub: '#7a7064', accent: '#b84b39' },
    { id: 'sunfade',   name: '晒褪信笺', bg: '#f4ead7', fg: '#3b2e23', sub: '#8c7662', accent: '#a85a3a' }
  ];

  const BLINDBOX_CSS = `
.memo-card.memo-blindbox .memo-blind-badge {
  display: inline-block; align-self: flex-start;
  font-size: 10px; letter-spacing: 0.2em; opacity: 0.6;
  border: 1px solid currentColor; padding: 2px 8px; border-radius: 999px;
  margin-bottom: 18px;
}
.memo-card.memo-blindbox .memo-p { text-indent: 0; }
.memo-card.memo-blindbox .memo-source-block {
  display: block; margin-top: 26px; font-size: 12px; color: var(--memo-sub); letter-spacing: 0.14em;
}

/* Blindbox Layouts */
.memo-card.memo-bb-stagger .memo-p:nth-child(odd) { padding-right: 16%; }
.memo-card.memo-bb-stagger .memo-p:nth-child(even) { padding-left: 16%; text-align: right; opacity: 0.86; }
.memo-card.memo-bb-stagger .memo-p:first-child { font-size: 1.18em; font-weight: 600; }

.memo-card.memo-bb-dropcap .memo-p:first-child::first-letter {
  float: left; font-size: 3.1em; line-height: 0.88; padding-right: 10px; padding-top: 4px;
  font-weight: 700; color: var(--memo-accent);
}

.memo-card.memo-bb-dict .memo-p:first-child::before {
  content: "① "; color: var(--memo-accent); font-weight: 700;
}
.memo-card.memo-bb-dict .memo-inner { border-left: 4px solid var(--memo-accent); }

.memo-card.memo-bb-postcard .memo-inner::after {
  content: "POST"; position: absolute; top: 24px; right: 24px;
  width: 44px; height: 54px; border: 1.5px dashed currentColor; opacity: 0.4;
  display: flex; align-items: center; justify-content: center; font-size: 10px; letter-spacing: 0.15em;
}
.memo-card.memo-bb-postcard .memo-body { padding-top: 18px; padding-right: 48px; }

.memo-card.memo-bb-vertical .memo-body {
  writing-mode: vertical-rl; text-orientation: upright; max-height: 420px; align-self: center;
  letter-spacing: 0.16em;
}
.memo-card.memo-bb-vertical .memo-p { margin: 0 0 0 14px; }

/* Blindbox Moods */
.memo-card.memo-mood-cyanotype .memo-fx-layer {
  box-shadow: inset 0 0 32px rgba(255, 255, 255, 0.18);
  border: 10px solid rgba(255, 255, 255, 0.08);
}
.memo-card.memo-mood-darkroom .memo-fx-layer {
  background: radial-gradient(circle at 25% 20%, rgba(227, 184, 120, 0.2), transparent 55%),
              radial-gradient(circle at 80% 85%, rgba(160, 110, 80, 0.18), transparent 50%);
}
.memo-card.memo-mood-emboss .memo-body {
  text-shadow: 1px 1px 0 rgba(255,255,255,0.85), -0.6px -0.6px 0 rgba(0,0,0,0.16);
}
.memo-card.memo-mood-ukiyo .memo-fx-layer {
  background: linear-gradient(180deg, rgba(184, 75, 57, 0.24) 0%, rgba(184, 75, 57, 0.06) 18%, transparent 32%);
}
.memo-card.memo-mood-sunfade .memo-fx-layer {
  background: linear-gradient(115deg, rgba(255, 245, 220, 0.45) 0%, transparent 45%, rgba(140, 100, 60, 0.12) 100%);
}
`;

  function getTemplateById(id) {
    return BUILTIN_TEMPLATES.find((t) => t.id === id) || BUILTIN_TEMPLATES[0];
  }

  function getAllTemplatesCss() {
    return BUILTIN_TEMPLATES.map((t) => t.css).join('\n') + '\n' + BLINDBOX_CSS;
  }

  function rollBlindBox(prevKey = '') {
    let layout, mood, key;
    for (let i = 0; i < 6; i++) {
      layout = BLINDBOX_LAYOUTS[Math.floor(Math.random() * BLINDBOX_LAYOUTS.length)];
      mood = BLINDBOX_MOODS[Math.floor(Math.random() * BLINDBOX_MOODS.length)];
      key = `${layout.id}:${mood.id}`;
      if (key !== prevKey) break;
    }
    return { layout, mood, key };
  }

  Memo.templates = {
    TEMPLATE_CATEGORIES,
    BUILTIN_TEMPLATES,
    BLINDBOX_LAYOUTS,
    BLINDBOX_MOODS,
    getTemplateById,
    getAllTemplatesCss,
    rollBlindBox
  };
