// DOM adapter for the otherwise-pure render theme.
// Call explicitly during application initialisation; importing this module is side-effect free.
import {PALETTE} from './render-theme.js';

const CSS_VARIABLES = Object.freeze({
  '--chrome-bg': PALETTE.chrome.bg,
  '--chrome-panel': PALETTE.chrome.panel,
  '--chrome-panel-raised': PALETTE.chrome.panelRaised,
  '--chrome-line': PALETTE.chrome.line,
  '--chrome-muted': PALETTE.chrome.muted,
  '--chrome-ink': PALETTE.chrome.ink,
  '--chrome-cyan': PALETTE.chrome.cyan,
  '--chrome-gold': PALETTE.chrome.gold,
  '--chrome-red': PALETTE.chrome.red
});

export function applyRenderTheme(root = null) {
  const target = root || (typeof document !== 'undefined' ? document.documentElement : null);
  if (!target?.style || typeof target.style.setProperty !== 'function') {
    throw new TypeError('A document root or compatible style target is required.');
  }
  for (const [property, value] of Object.entries(CSS_VARIABLES)) {
    target.style.setProperty(property, value);
  }
  return Object.keys(CSS_VARIABLES).length;
}
