  // WeRead / book-excerpt inspired minimalist dark frosted modal & slide-up bottom drawers
  const EDITOR_UI_CSS = `
#memo-studio-overlay {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100dvh !important;
  z-index: 2147483640 !important;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(10, 10, 14, 0.78);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  color: #f2f0ec;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif;
  opacity: 0;
  transition: opacity 0.18s ease;
  overflow: hidden;
  padding: max(16px, env(safe-area-inset-top)) 14px max(16px, env(safe-area-inset-bottom)) 14px;
  box-sizing: border-box;
}

#memo-studio-overlay.is-open {
  opacity: 1;
}

#memo-studio-overlay *, #memo-studio-overlay *::before, #memo-studio-overlay *::after {
  box-sizing: border-box;
}

/* Center floating card stage */
.memo-stage {
  flex: 1 1 auto;
  width: 100%;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 0 18px;
  -webkit-overflow-scrolling: touch;
}

.memo-stage-cards {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  transform-origin: top center;
}

.memo-card-shell {
  box-shadow: 0 20px 56px rgba(0, 0, 0, 0.48);
  border-radius: 10px;
}

/* Inline secondary mark bar */
.memo-mark-bar {
  position: sticky;
  bottom: 8px;
  z-index: 12;
  display: none;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(24, 24, 28, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
}
.memo-mark-bar.is-visible { display: inline-flex; }
.memo-mark-bar button {
  appearance: none; border: 0; background: rgba(255,255,255,0.12); color: #fff;
  font-size: 12px; padding: 4px 10px; border-radius: 999px; cursor: pointer;
}

/* Clean bottom action pill bar */
.memo-action-bar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 8px;
  z-index: 10;
}

.memo-pill-btn {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.12);
  color: #f5f3ee;
  padding: 9px 16px;
  font-size: 13px;
  font-weight: 500;
  border-radius: 999px;
  cursor: pointer;
  letter-spacing: 0.04em;
  white-space: nowrap;
  -webkit-tap-highlight-color: transparent;
  transition: background 0.15s ease, transform 0.1s ease, border-color 0.15s ease;
}

.memo-pill-btn:hover { background: rgba(255, 255, 255, 0.22); }
.memo-pill-btn:active { transform: scale(0.96); }
.memo-pill-btn.is-active {
  background: #e6c286;
  color: #181510;
  border-color: #e6c286;
}
.memo-pill-btn.is-primary {
  background: #e6c286;
  color: #181510;
  border-color: #e6c286;
  font-weight: 600;
  padding: 9px 20px;
}
.memo-pill-btn.is-primary:hover { filter: brightness(1.06); }

/* Slide-up WeRead Bottom Drawer */
.memo-drawer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  max-height: 76dvh;
  display: none;
  flex-direction: column;
  background: rgba(26, 26, 30, 0.97);
  color: #f0eee9;
  border-top-left-radius: 18px;
  border-top-right-radius: 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 -12px 36px rgba(0, 0, 0, 0.55);
  transform: translateY(100%);
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  padding: 10px 18px max(16px, env(safe-area-inset-bottom));
}

.memo-drawer.is-shown { display: flex; }
.memo-drawer.is-in { transform: translateY(0); }

.memo-drawer-handle {
  width: 38px;
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
  margin: 0 auto 14px;
  flex: 0 0 auto;
}

.memo-drawer-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.memo-drawer-sec {
  margin-bottom: 16px;
}

.memo-drawer-sec h4 {
  margin: 0 0 9px;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.2em;
  color: rgba(255, 255, 255, 0.55);
  text-transform: uppercase;
}

/* Horizontal scrolling chip rows (Templates / Colors / Fonts) */
.memo-hrow {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.memo-hrow::-webkit-scrollbar { display: none; }

.memo-dchip {
  flex: 0 0 auto;
  appearance: none;
  padding: 9px 17px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.08);
  color: #f0eee9;
  font-size: 13px;
  cursor: pointer;
  border: 1.5px solid transparent;
  letter-spacing: 0.05em;
  white-space: nowrap;
  transition: border-color 0.15s, background 0.15s, color 0.15s;
}

.memo-dchip.is-active {
  border-color: #e6c286;
  background: rgba(230, 194, 134, 0.16);
  color: #f2cf8d;
}

/* Color swatch circles */
.memo-color-dot {
  flex: 0 0 auto;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.18);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
  transition: transform 0.12s, border-color 0.15s;
}

.memo-color-dot.is-active {
  border-color: #e6c286;
  box-shadow: 0 0 0 2px rgba(230, 194, 134, 0.45);
  transform: scale(1.08);
}

/* Clean slider rows */
.memo-slider-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 7px 0;
  font-size: 13px;
}
.memo-slider-lbl {
  flex: 0 0 42px;
  color: rgba(255, 255, 255, 0.68);
  font-size: 12px;
}
.memo-slider-row input[type="range"] {
  flex: 1 1 auto;
  min-width: 0;
  accent-color: #e6c286;
}
.memo-slider-val {
  flex: 0 0 46px;
  text-align: right;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.56);
}

/* Edit sheet sub-tabs & inputs */
.memo-subtabs {
  display: flex;
  gap: 6px;
  margin-bottom: 14px;
}

.memo-input,
.memo-textarea {
  width: 100%;
  background: rgba(255, 255, 255, 0.08);
  color: #f5f3ee;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 13px;
  font-family: inherit;
  outline: none;
}
.memo-input:focus, .memo-textarea:focus {
  border-color: rgba(230, 194, 134, 0.6);
}
.memo-textarea {
  min-height: 82px;
  resize: vertical;
  line-height: 1.6;
}

.memo-form-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
  font-size: 13px;
}
.memo-form-row label {
  flex: 0 0 64px;
  color: rgba(255, 255, 255, 0.68);
  font-size: 12px;
}

.memo-entry-box {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  border-radius: 12px;
  padding: 10px;
  margin-bottom: 10px;
}
.memo-entry-box-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.65);
}

.memo-mini-btn {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #f0eee9;
  font-size: 11px;
  padding: 4px 8px;
  border-radius: 7px;
  cursor: pointer;
}

.memo-drawer-done {
  flex: 0 0 auto;
  margin-top: 12px;
  width: 100%;
  padding: 11px;
  border: 0;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background: transparent;
  color: #e6c286;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

@media (min-width: 720px) {
  .memo-drawer {
    left: 50%;
    right: auto;
    width: min(560px, 92vw);
    transform: translate(-50%, 100%);
  }
  .memo-drawer.is-in {
    transform: translate(-50%, 0);
  }
}
`;

  Memo.editorCss = EDITOR_UI_CSS;
