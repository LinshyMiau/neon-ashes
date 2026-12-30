// Single source of truth for the game's code-drawn visual language.
// Keep this module pure: no DOM, canvas, window or gameplay-state access.
const freeze = value => {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.values(value).forEach(freeze);
  return Object.freeze(value);
};

export const PALETTE = freeze({
  // Shared foundation colours used by primitives, materials and effects.
  void: '#070b14',
  night: '#0c1422',
  nightRaised: '#142234',
  shadow: '#060b12',
  asphalt: '#101923',
  asphaltShadow: '#0a111b',
  asphaltHighlight: '#263440',
  asphaltGrit: '#35414b',
  pavement: '#25323d',
  pavementHighlight: '#46545d',
  facade: '#27303d',
  facadeShadow: '#151e2a',
  facadeHighlight: '#53606b',
  metal: '#63727d',
  glass: '#0d1b29',
  glassReflection: '#2a5260',
  windowCool: '#73dfe3',
  windowWarm: '#efbb78',
  neonCyan: '#5de8e4',
  neonMagenta: '#f06aac',
  neonViolet: '#a07af5',
  amber: '#f3bf72',
  danger: '#f16f78',
  rain: '#5f879b',
  text: '#d8e8e8',
  mutedText: '#91a9b6',

  // Shared application-shell CSS tokens are applied through render-theme-dom.js.
  chrome: {
    bg: '#08121b',
    panel: '#101f2b',
    panelRaised: '#172a38',
    line: '#355263',
    muted: '#8aa2ad',
    ink: '#e1edf0',
    cyan: '#76d9d5',
    gold: '#f2c978',
    red: '#df7779'
  },

  exterior: {
    background: '#081323',
    rain: '#355366',
    weather: {
      haze: '#30465e',
      rainFar: '#294454',
      rainMid: '#52798b¶»§q«^