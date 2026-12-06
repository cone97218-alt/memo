  // Mobile-first, SmartTheme-adaptive Studio UI & Sentence Picker CSS
  const EDITOR_UI_CSS = `
/* ===== Fullscreen Studio Modal ===== */
#memo-studio-overlay {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100dvh !important;
  z-index: 2147483640 !important;
  display: flex;
  flex-direction: column;
  background: #17191e;
  background: rgb(from var(--SmartThemeChatTintColor, #17191e) r g b / 0.97);
  color: var(--SmartThemeBodyColor, #eceae4);
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
  opacity: 0;
  transition: opacity 0.16s ease;
  box-sizing: border-box;
  overflow: hidden;
  padding-top: env(safe-area-inset-top, 0px);
  padding-bottom: env(safe-area-inset-bottom, 0px);
}

#memo-studio-overlay.is-open {
  opacity: 1;
}

#memo-studio-overlay *, #memo-studio-overlay *::before, #memo-studio-overlay *::after {
  box-sizing: border-box;
}

/* Top bar - strict single-row no-wrap */
.memo-studio-top {
  flex: 0 0 auto;
  height: 50px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: nowrap;
  border-bottom: 1px solid rgba(128, 128, 128, 0.22);
  background: rgba(0, 0, 0, 0.14);
}

.memo-studio-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 0;
}

.memo-studio-brand-title {
  font-size: 15px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.memo-badge-pill {
  flex: 0 0 auto;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(212, 169, 106, 0.18);
  color: #e4ba7a;
  border: 1px solid rgba(212, 169, 106, 0.32);
  white-space: nowrap;
}

.memo-studio-top-actions {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
}

.memo-icon-btn,
.memo-btn-ghost,
.memo-btn-secondary,
.memo-btn-primary {
  appearance: none;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  white-space: nowrap;
  transition: opacity 0.15s, background 0.15s, transform 0.1s;
}

.memo-icon-btn {
  width: 34px;
  height: 34px;
  background: rgba(128, 128, 128, 0.14);
  color: inherit;
}

.memo-btn-ghost {
  padding: 6px 10px;
  background: transparent;
  color: inherit;
  opacity: 0.82;
}

.memo-btn-secondary {
  padding: 7px 12px;
  background: rgba(128, 128, 128, 0.2);
  color: inherit;
}

.memo-btn-primary {
  padding: 7px 14px;
  background: #c89152;
  color: #16120e;
  font-weight: 600;
}

.memo-btn-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* Main workspace: Mobile vertical split, Desktop horizontal split */
.memo-studio-main {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.memo-stage {
  flex: 1 1 52%;
  min-height: 0;
  overflow: auto;
  padding: 18px 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  background:
    radial-gradient(circle at 50% 0%, rgba(200, 145, 82, 0.08), transparent 60%),
    rgba(0, 0, 0, 0.18);
  -webkit-overflow-scrolling: touch;
}

.memo-stage-scale-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  transform-origin: top center;
}

.memo-card-shell {
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.32);
  border-radius: 6px;
}

/* Inline secondary mark bar (appears when user selects text inside preview card) */
.memo-mark-bar {
  position: sticky;
  bottom: 8px;
  z-index: 10;
  display: none;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(24, 26, 31, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
}

.memo-mark-bar.is-visible {
  display: inline-flex;
}

.memo-mark-bar button {
  appearance: none;
  border: 0;
  background: rgba(255, 255, 255, 0.1);
  color: #f3f1eb;
  font-size: 12px;
  padding: 4px 9px;
  border-radius: 999px;
  cursor: pointer;
}

/* Control drawer */
.memo-panel {
  flex: 0 0 46%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border-top: 1px solid rgba(128, 128, 128, 0.24);
  background: rgba(0, 0, 0, 0.12);
}

.memo-tabs {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 6px 8px;
  border-bottom: 1px solid rgba(128, 128, 128, 0.18);
  overflow-x: auto;
  scrollbar-width: none;
}

.memo-tabs::-webkit-scrollbar { display: none; }

.memo-tab-btn {
  flex: 1 0 auto;
  appearance: none;
  border: 0;
  background: transparent;
  color: inherit;
  opacity: 0.65;
  font-size: 13px;
  font-weight: 500;
  padding: 6px 10px;
  border-radius: 8px;
  cursor: pointer;
  white-space: nowrap;
}

.memo-tab-btn.is-active {
  opacity: 1;
  background: rgba(200, 145, 82, 0.2);
  color: #ecc488;
}

.memo-tab-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 12px 14px 20px;
  -webkit-overflow-scrolling: touch;
}

.memo-section-title {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.72;
  margin: 12px 0 8px;
  letter-spacing: 0.04em;
}

.memo-section-title:first-child {
  margin-top: 0;
}

/* Template Grid */
.memo-cat-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

.memo-chip {
  appearance: none;
  border: 1px solid rgba(128, 128, 128, 0.26);
  background: rgba(128, 128, 128, 0.08);
  color: inherit;
  font-size: 12px;
  padding: 5px 11px;
  border-radius: 999px;
  cursor: pointer;
}

.memo-chip.is-active {
  border-color: #c89152;
  background: rgba(200, 145, 82, 0.22);
  color: #f0ca8e;
}

.memo-tpl-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: 8px;
}

.memo-tpl-item {
  appearance: none;
  border: 1.5px solid rgba(128, 128, 128, 0.22);
  border-radius: 10px;
  padding: 8px 6px;
  background: rgba(128, 128, 128, 0.08);
  color: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  text-align: center;
}

.memo-tpl-item.is-active {
  border-color: #c89152;
  background: rgba(200, 145, 82, 0.16);
}

.memo-tpl-swatch {
  width: 100%;
  height: 36px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: 1px solid rgba(128, 128, 128, 0.22);
}

.memo-tpl-swatch i {
  display: block;
  width: 14px;
  height: 3px;
  border-radius: 2px;
}

/* Form controls */
.memo-field-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
  font-size: 13px;
}

.memo-field-row label {
  flex: 0 0 auto;
  opacity: 0.85;
}

.memo-input,
.memo-select,
.memo-textarea {
  width: 100%;
  background: rgba(128, 128, 128, 0.14);
  color: inherit;
  border: 1px solid rgba(128, 128, 128, 0.28);
  border-radius: 8px;
  padding: 7px 10px;
  font-size: 13px;
  font-family: inherit;
}

.memo-textarea {
  min-height: 74px;
  resize: vertical;
  line-height: 1.55;
}

.memo-range-wrap {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  gap: 8px;
}

.memo-range-wrap input[type="range"] {
  flex: 1 1 auto;
  accent-color: #c89152;
}

.memo-range-val {
  min-width: 42px;
  text-align: right;
  font-size: 12px;
  opacity: 0.78;
}

.memo-entry-card {
  border: 1px solid rgba(128, 128, 128, 0.22);
  border-radius: 10px;
  padding: 9px;
  margin-bottom: 10px;
  background: rgba(128, 128, 128, 0.06);
}

.memo-entry-card-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 6px;
  font-size: 12px;
  opacity: 0.8;
}

.memo-entry-card-actions {
  display: flex;
  gap: 4px;
}

.memo-mini-btn {
  appearance: none;
  border: 1px solid rgba(128, 128, 128, 0.26);
  background: rgba(128, 128, 128, 0.12);
  color: inherit;
  font-size: 11px;
  padding: 3px 7px;
  border-radius: 6px;
  cursor: pointer;
}

.memo-export-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 10px;
}

.memo-export-list {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.memo-export-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(128, 128, 128, 0.12);
  font-size: 12px;
}

/* Desktop side-by-side */
@media (min-width: 860px) {
  .memo-studio-main {
    flex-direction: row;
  }
  .memo-stage {
    flex: 1 1 auto;
    padding: 28px 24px;
  }
  .memo-panel {
    flex: 0 0 380px;
    border-top: 0;
    border-left: 1px solid rgba(128, 128, 128, 0.24);
  }
}

/* ===== Tap-Sentence Picker Modal (Reading Mode) ===== */
.memo-picker-overlay {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100dvh !important;
  z-index: 2147483644 !important;
  background: rgba(10, 12, 16, 0.72);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.16s ease;
  padding: env(safe-area-inset-top, 0px) 0 env(safe-area-inset-bottom, 0px);
  box-sizing: border-box;
}

.memo-picker-overlay.is-open {
  opacity: 1;
}

.memo-picker-sheet {
  width: min(100vw, 680px);
  max-height: 84dvh;
  display: flex;
  flex-direction: column;
  border-radius: 16px 16px 0 0;
  background: #1b1e24;
  background: rgb(from var(--SmartThemeChatTintColor, #1b1e24) r g b / 0.98);
  color: var(--SmartThemeBodyColor, #eceae4);
  border: 1px solid rgba(128, 128, 128, 0.24);
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
}

@media (min-width: 720px) {
  .memo-picker-overlay {
    align-items: center;
    padding: 20px;
  }
  .memo-picker-sheet {
    border-radius: 16px;
    max-height: 80dvh;
  }
}

.memo-picker-head {
  flex: 0 0 auto;
  padding: 12px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  border-bottom: 1px solid rgba(128, 128, 128, 0.2);
}

.memo-picker-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.memo-picker-title {
  font-size: 15px;
  font-weight: 700;
}

.memo-picker-hint {
  font-size: 12px;
  opacity: 0.72;
}

.memo-picker-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 16px;
  line-height: 1.9;
  font-size: 15px;
  -webkit-overflow-scrolling: touch;
}

.memo-picker-para {
  margin-bottom: 14px;
}

.memo-sent-chip {
  display: inline;
  padding: 2px 4px;
  margin: 0 1px;
  border-radius: 5px;
  cursor: pointer;
  transition: background 0.12s, color 0.12s;
  -webkit-tap-highlight-color: transparent;
}

.memo-sent-chip:hover {
  background: rgba(200, 145, 82, 0.14);
}

.memo-sent-chip.is-selected {
  background: rgba(200, 145, 82, 0.32);
  color: #fff6e5;
  box-shadow: inset 0 -1.5px 0 rgba(200, 145, 82, 0.7);
}

.memo-sent-chip.is-anchor {
  background: rgba(200, 145, 82, 0.52);
  outline: 1.5px solid #e4ba7a;
}

.memo-picker-foot {
  flex: 0 0 auto;
  padding: 10px 14px;
  border-top: 1px solid rgba(128, 128, 128, 0.2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.memo-picker-foot-left,
.memo-picker-foot-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.memo-picker-count {
  font-size: 12px;
  opacity: 0.76;
}
`;

  Memo.editorCss = EDITOR_UI_CSS;
