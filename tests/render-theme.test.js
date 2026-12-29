const test = require('node:test');
const assert = require('node:assert/strict');

test('neon-noir render theme exposes immutable palette, materials and lighting tokens', async () => {
  const { PALETTE, MATERIALS, LIGHTING, RENDER_THEME } = await import('../js/render-theme.js');

  for (const key of ['void', 'night', 'asphalt', 'facade', 'glass',
    'neonCyan', 'neonMagenta', 'neonViolet', 'amber', 'text']) {
    assert.match(PALETTE[key], /^#[0-9a-f]{6}$/i, key + ' should be a six-digit hex token');
  }

  assert.ok(Object.isFrozen(PALETTE));
  assert.ok(Object.isFrozen(MATERIALS));
  assert.ok(Object.isFrozen(MATERIALS.asphalt));
  assert.ok(Object.isFrozen(LIGHTING));
  assert.ok(Object.isFrozen(LIGHTING.glowRadius));
  assert.equal(RENDER_THEME.id, 'neon-noir');
  assert.equal(MATERIALS.asphalt.base, PALETTE.asphalt);
  assert.equal(MATERIALS.glass.coolLight, PALETTE.windowCool);
});

test('hex colour helper supports short hex and clamps alpha', async () => {
  const { rgba } = await import('../js/render-theme.js');

  assert.equal(rgba('#abc', 0.4), 'rgba(170, 187, 204, 0.4)');
  assert.equal(rgba('#5de8e4', 2), 'rgba(93, 232, 228, 1)');
  assert.equal(rgba('#070b14', -1), 'rgba(7, 11, 20, 0)');
  assert.throws(() => rgba('red'), /hex colour/);
  assert.throws(() => rgba('#ffffff', Number.NaN), /finite number/);
});
