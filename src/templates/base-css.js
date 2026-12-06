  // Unified base CSS shared by ALL built-in & imported .memo-card templates
  const CARD_BASE_CSS = `
.memo-card {
  --memo-bg: #faf4e6;
  --memo-ink: #2b2621;
  --memo-muted: #786f64;
  --memo-accent: #8c5a3c;
  --memo-quote: #9e4f2e;
  --memo-rule: rgba(43, 38, 33, 0.16);
  --memo-font-body: "Noto Serif SC", "Songti SC", serif;
  --memo-font-title: var(--memo-font-body);
  --memo-font-size: 18px;
  --memo-line-height: 1.85;
  --memo-letter-spacing: 0.04em;
  --memo-pad-x: 36px;
  --memo-pad-y: 42px;
  --memo-radius: 6px;
  --memo-paper-opacity: 0.28;
  --memo-card-width: 420px;

  position: relative;
  box-sizing: border-box;
  width: var(--memo-card-width);
  max-width: 100%;
  background-color: var(--memo-bg);
  color: var(--memo-ink);
  font-family: var(--memo-font-body);
  font-size: var(--memo-font-size);
  line-height: var(--memo-line-height);
  letter-spacing: var(--memo-letter-spacing);
  border-radius: var(--memo-radius);
  overflow: hidden;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  line-break: strict;
  word-break: normal;
  overflow-wrap: break-word;
  hanging-punctuation: first allow-end last;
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

.memo-fx-layer,
.memo-deco-layer,
.memo-sticker-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.memo-fx-layer { z-index: 1; }
.memo-deco-layer { z-index: 2; }
.memo-sticker-layer { z-index: 5; }

.memo-inner {
  position: relative;
  z-index: 3;
  padding: var(--memo-pad-y) var(--memo-pad-x);
  display: flex;
  flex-direction: column;
  min-height: inherit;
}

/* Header */
.memo-header {
  margin-bottom: 22px;
}

.memo-header:empty,
.memo-header.is-empty {
  display: none;
}

.memo-eyebrow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.68em;
  color: var(--memo-muted);
  letter-spacing: 0.12em;
  margin-bottom: 10px;
}

.memo-eyebrow:empty {
  display: none;
}

.memo-title {
  margin: 0;
  font-family: var(--memo-font-title);
  font-size: 1.38em;
  font-weight: 700;
  line-height: 1.4;
  color: var(--memo-ink);
  letter-spacing: 0.06em;
}

/* Optional slots (used by Phase 2 social/app templates) */
.memo-media-slot:empty,
.memo-social-slot:empty {
  display: none;
}

/* Body */
.memo-body {
  flex: 1 1 auto;
}

.memo-entry + .memo-entry {
  margin-top: 1.1em;
}

.memo-p {
  margin: 0 0 0.85em 0;
  text-align: justify;
  text-justify: inter-ideograph;
}

.memo-p:last-child {
  margin-bottom: 0;
}

.memo-entry-divider {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin: 1.15em 0;
  color: var(--memo-muted);
  font-size: 0.72em;
  opacity: 0.65;
}

.memo-entry-divider::before,
.memo-entry-divider::after {
  content: "";
  flex: 0 1 42px;
  height: 1px;
  background: var(--memo-rule);
}

/* Inline typography */
.memo-italic {
  font-style: italic;
  opacity: 0.92;
}

.memo-strike {
  text-decoration: line-through;
  text-decoration-thickness: 1.5px;
  opacity: 0.68;
}

.memo-quote {
  color: var(--memo-quote);
}

/* Privacy masking */
.memo-mask-black {
  display: inline-block;
  background: currentColor;
  color: transparent !important;
  border-radius: 3px;
  padding: 0 0.18em;
  line-height: 1.15;
  vertical-align: baseline;
  user-select: none;
}

.memo-mask-symbol {
  letter-spacing: -0.05em;
  opacity: 0.88;
}

.memo-mask-custom {
  color: var(--memo-accent);
  font-weight: 600;
}

.memo-mask-pixel {
  display: inline-flex;
  align-items: center;
  vertical-align: -0.18em;
  margin: 0 0.08em;
}

.memo-pixel-icon {
  width: 1.15em;
  height: 1.15em;
  image-rendering: pixelated;
  display: inline-block;
}

/* Secondary inline marks */
.memo-mark {
  border-radius: 2px;
  padding: 0 0.08em;
}

.memo-mark-highlight {
  background: var(--memo-mark-color, rgba(244, 206, 98, 0.42));
}

.memo-mark-underline {
  text-decoration: underline;
  text-decoration-color: var(--memo-mark-color, var(--memo-accent));
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
}

.memo-mark-circle {
  border: 1.5px solid var(--memo-mark-color, var(--memo-accent));
  border-radius: 999px;
  padding: 0.02em 0.35em;
  margin: 0 0.06em;
}

.memo-mark-accent {
  color: var(--memo-mark-color, var(--memo-accent));
  font-weight: 600;
}

/* Footer */
.memo-footer {
  margin-top: 28px;
  padding-top: 14px;
  border-top: 1px solid var(--memo-rule);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.72em;
  color: var(--memo-muted);
}

.memo-footer.is-empty {
  display: none;
}

.memo-author-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.memo-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  object-fit: cover;
  flex: 0 0 auto;
  border: 1px solid var(--memo-rule);
}

.memo-author-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.memo-author {
  font-weight: 600;
  color: var(--memo-ink);
  opacity: 0.88;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.memo-date {
  font-size: 0.88em;
  opacity: 0.78;
}

.memo-page-num {
  font-size: 0.9em;
  letter-spacing: 0.14em;
  opacity: 0.75;
  flex: 0 0 auto;
}

.memo-watermark {
  font-size: 0.78em;
  letter-spacing: 0.16em;
  opacity: 0.45;
  text-transform: uppercase;
  flex: 0 0 auto;
}

/* Vertical writing mode */
.memo-card.memo-vertical {
  width: auto;
  min-width: 360px;
  max-width: 960px;
}

.memo-card.memo-vertical .memo-inner {
  writing-mode: vertical-rl;
  text-orientation: mixed;
  min-height: 460px;
  max-height: 620px;
  gap: 20px;
}

.memo-card.memo-vertical .memo-header {
  margin-bottom: 0;
  margin-left: 16px;
}

.memo-card.memo-vertical .memo-p {
  margin: 0 0 0 0.85em;
}

.memo-card.memo-vertical .memo-footer {
  margin-top: 0;
  padding-top: 0;
  padding-right: 14px;
  border-top: 0;
  border-right: 1px solid var(--memo-rule);
}
`;

  Memo.baseCss = CARD_BASE_CSS;
