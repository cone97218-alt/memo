  // Unified high-craft base CSS shared by ALL built-in & future imported .memo-card templates
  const CARD_BASE_CSS = `
.memo-card {
  --memo-bg: #f4efe6;
  --memo-fg: #33302b;
  --memo-sub: #8c8478;
  --memo-accent: #9e5d3b;
  --memo-font-body: "Noto Serif SC", "Songti SC", serif;
  --memo-font-size: 18px;
  --memo-line-height: 1.95;
  --memo-letter-spacing: 0.04em;
  --memo-card-width: 380px;
  --memo-paper-opacity: 0.22;

  position: relative;
  box-sizing: border-box;
  width: var(--memo-card-width);
  max-width: 100%;
  min-height: 400px;
  background-color: var(--memo-bg);
  color: var(--memo-fg);
  font-family: var(--memo-font-body);
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  text-spacing-trim: space-all;
  line-break: strict;
  word-break: break-word;
}

.memo-card *, .memo-card *::before, .memo-card *::after {
  box-sizing: border-box;
}

.memo-card.memo-transparent {
  background-color: transparent !important;
}

.memo-card.memo-transparent .memo-paper-layer {
  opacity: 0 !important;
}

.memo-paper-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-repeat: repeat;
  background-size: 256px 256px;
  opacity: var(--memo-paper-opacity);
  z-index: 0;
}

.memo-inner {
  position: relative;
  z-index: 2;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  padding: 36px 32px 28px;
}

/* Shared body typography */
.memo-body {
  font-size: var(--memo-font-size);
  line-height: var(--memo-line-height);
  letter-spacing: var(--memo-letter-spacing);
  flex: 1 1 auto;
}

.memo-entry + .memo-entry {
  margin-top: 1em;
}

.memo-p {
  margin: 0 0 0.65em 0;
  text-indent: 2em;
}

.memo-p:last-child {
  margin-bottom: 0;
}

.memo-entry-divider {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin: 1.1em 0;
  color: var(--memo-sub);
  font-size: 0.7em;
  opacity: 0.65;
}

.memo-entry-divider::before,
.memo-entry-divider::after {
  content: "";
  flex: 0 1 36px;
  height: 1px;
  background: currentColor;
  opacity: 0.35;
}

/* Inline formats & masking */
.memo-italic { font-style: italic; opacity: 0.92; }
.memo-strike { text-decoration: line-through; opacity: 0.68; }
.memo-quote { color: var(--memo-accent); }

.memo-mask-black {
  display: inline-block;
  background: var(--memo-fg);
  color: transparent !important;
  border-radius: 3px;
  padding: 0 0.16em;
  line-height: 1.15;
  vertical-align: baseline;
}

.memo-mask-symbol { letter-spacing: -0.04em; opacity: 0.85; }
.memo-mask-custom { color: var(--memo-accent); font-weight: 600; }
.memo-mask-pixel { display: inline-flex; align-items: center; vertical-align: -0.18em; margin: 0 0.06em; }
.memo-pixel-icon { width: 1.15em; height: 1.15em; image-rendering: pixelated; display: inline-block; }

/* Secondary inline marks */
.memo-mark { border-radius: 2px; padding: 0 0.08em; }
.memo-mark-highlight { background: var(--memo-mark-color, rgba(244, 206, 98, 0.42)); }
.memo-mark-underline {
  text-decoration: underline;
  text-decoration-color: var(--memo-mark-color, var(--memo-accent));
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
}
.memo-mark-circle {
  border: 1.5px solid var(--memo-mark-color, var(--memo-accent));
  border-radius: 999px;
  padding: 0.02em 0.32em;
}
.memo-mark-accent { color: var(--memo-mark-color, var(--memo-accent)); font-weight: 600; }

/* Shared reusable elements */
.memo-avatar-img {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  object-fit: cover;
  display: block;
  flex: 0 0 auto;
  background: rgba(127, 127, 127, 0.16);
}

.memo-watermark {
  font-size: 11px;
  color: var(--memo-sub);
  opacity: 0.58;
  letter-spacing: 0.14em;
  margin-top: 22px;
}

.memo-page-num {
  font-size: 11px;
  color: var(--memo-sub);
  opacity: 0.72;
  letter-spacing: 0.18em;
  margin-top: 10px;
}

/* Hide optional structural slots by default; templates turn on what they need */
.memo-film-bar,
.memo-tape-strip,
.memo-cal-block,
.memo-dual-avatars,
.memo-portrait-head,
.memo-jinshu-head,
.memo-mixtape-side,
.memo-verse-side,
.memo-classic-head,
.memo-source-block {
  display: none;
}
`;

  Memo.baseCss = CARD_BASE_CSS;
