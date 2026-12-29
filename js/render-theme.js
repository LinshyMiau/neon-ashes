// Shared visual language for the code-drawn renderer.
// Keep this module pure: no DOM, canvas, window or gameplay-state access.

const freeze = value => Object.freeze(value);

export const PALETTE = freeze({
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
  mutedText: '#91a9b6'
});

export const MATERIALS = freeze({
  asphalt: freeze({
    base: PALETTE.asphalt,
    shadow: PALETTE.asphaltShadow,
    highlight: PALETTE.asphaltHighlight,
    grit: PALETTE.asphaltGrit
  }),
  pavement: freeze({
    base: PALETTE.pavement,
    highlight: PALETTE.pavementHighlight,
    shadow: PALETTE.shadow
  }),
  facade: freeze({
    base: PALETTE.facade,
    shadow: PALETTE.facadeShadow,
    highlight: PALETTE.facadeHighlight,
    trim: PALETTE.metal
  }),
  glass: freeze({
    base: PALETTE.glass,
    reflection: PALETTE.glassReflection,
    coolLight: PALETTE.windowCool,
    warmLight: PALETTE.windowWarm
  })
});

export const LIGHTING = freeze({
  ambientOpacity: 0.22,
  accentOpacity: 0.9,
  glowRadius: freeze({
    tight: 2,
    local: 5,
    broad: 10
  })
});

export const RENDER_THEME = freeze({
  id: 'neon-noir',
  palette: PALETTE,
  materials: MATERIALS,
  lighting: LIGHTING
});

// Convert a 3- or 6-digit hex colour into a clamped CSS rgba() value.
export function rgba(hex, alpha = 1) {
  if (typeof hex !== 'string') {
    throw new TypeError('Colour must be a hex string.');
  }
  let digits = hex.trim().replace(/^#/, '');
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(digits)) {
    throw new TypeError('Expected a 3- or 6-digit hex colour.');
  }
  if (digits.length === 3) {
    digits = digits.split('').map(channel => channel + channel).join('');
  }

  const opacity = Number(alpha);
  if (!Number.isFinite(opacity)) {
    throw new TypeError('Alpha must be a finite number.');
  }

  const channels = [0, 2, 4].map(index => parseInt(digits.slice(index, index + 2), 16));
  const clampedAlpha = Math.round(Math.max(0, Math.min(1, opacity)) * 1000) / 1000;
  return 'rgba(' + channels.join(', ') + ', ' + clampedAlpha + ')';
}
