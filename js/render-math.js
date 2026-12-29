// Small deterministic helpers shared by procedural rendering code.
// These functions are pure so visuals remain reproducible across reloads/devices.

export function clamp(value, min = 0, max = 1) {
  const number = Number(value);
  const lower = Number(min);
  const upper = Number(max);
  if (![number, lower, upper].every(Number.isFinite)) {
    throw new TypeError('clamp expects finite numeric arguments.');
  }
  if (lower > upper) throw new RangeError('clamp minimum cannot exceed maximum.');
  return Math.max(lower, Math.min(upper, number));
}

export function lerp(start, end, amount) {
  const a = Number(start), b = Number(end), t = Number(amount);
  if (![a, b, t].every(Number.isFinite)) {
    throw new TypeError('lerp expects finite numeric arguments.');
  }
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, value) {
  const low = Number(edge0), high = Number(edge1), input = Number(value);
  if (![low, high, input].every(Number.isFinite)) {
    throw new TypeError('smoothstep expects finite numeric arguments.');
  }
  if (low === high) return input < low ? 0 : 1;
  const t = clamp((input - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
}

// Stable integer hash in [0, 1). Negative coordinates and seeds are supported.
export function hash2D(x, y, seed = 0) {
  const values = [Number(x), Number(y), Number(seed)];
  if (!values.every(Number.isFinite)) {
    throw new TypeError('hash2D expects finite numeric coordinates and seed.');
  }

  let hash = Math.imul(Math.floor(values[0]) | 0, 0x45d9f3b);
  hash ^= Math.imul(Math.floor(values[1]) | 0, 0x27d4eb2d);
  hash ^= Math.imul(Math.floor(values[2]) | 0, 0x165667b1);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
  hash ^= hash >>> 16;
  return (hash >>> 0) / 4294967296;
}

// Smooth value noise for soft variation between integer grid coordinates.
export function valueNoise2D(x, y, seed = 0) {
  const px = Number(x), py = Number(y);
  if (![px, py, Number(seed)].every(Number.isFinite)) {
    throw new TypeError('valueNoise2D expects finite numeric coordinates and seed.');
  }

  const x0 = Math.floor(px), y0 = Math.floor(py);
  const tx = smoothstep(0, 1, px - x0);
  const ty = smoothstep(0, 1, py - y0);
  const top = lerp(hash2D(x0, y0, seed), hash2D(x0 + 1, y0, seed), tx);
  const bottom = lerp(hash2D(x0, y0 + 1, seed), hash2D(x0 + 1, y0 + 1, seed), tx);
  return lerp(top, bottom, ty);
}
