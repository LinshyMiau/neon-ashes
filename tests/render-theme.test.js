const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('neon-noir theme exposes an immutable, grouped colour palette and material tokens', async () => {
  const { PALETTE, MATERIALS, LIGHTING, RENDER_THEME } = await import('../js/render-theme.js');
  for (const key of ['void', 'night', 'asphalt', 'facade', 'glass','neonCyan', 'neonMagenta', 'neonViolet', 'amber', 'text']) {
    assert.match(PALETTE[key], /^#[0-9a-f]{6}$/i, key + ' should be a six-digit hex token');
  }
  assert.match(PALETTE.exterior.ground.base, /^#[0-9a-f]{6}$/i);
  assert.equal(Object.keys(PALETTE.exterior.buildings.styles).length, 4);
  assert.equal(PALETTE.exterior.buildings.styles.station.wall, '#43545c');
  assert.deepEqual(Object.keys(PALETTE.interiors.styles), ['stationOffice','clinicWard','residentialFlat','recordsArchive']);
  for (const style of Object.values(PALETTE.interiors.styles)) {
    assert.ok(Object.isFrozen(style), 'room palette style records should be immutable');
  }
  assert.equal(PALETTE.actors.kira.coat, '#293a4b');
  assert.equal(PALETTE.actors.kira.scarf, '#a44f68');
  assert.equal(PALETTE.actors.kira.hairAccent, '#63ded7');
  assert.equal(PALETTE.actors.kira.boots, '#111d29');
  assert.equal(PALETTE.chrome.bg, '#08121b');
  assert.ok(Object.isFrozen(PALETTE.chrome));
  assert.ok(Object.isFrozen(PALETTE));
  assert.ok(Object.isFrozen(PALETTE.exterior));
  assert.ok(Object.isFrozen(PALETTE.exterior.ground.tileShades));
  assert.ok(Object.isFrozen(PALETTE.exterior.streetscape.houseRoof));
  for (const colour of Object.values(PALETTE.exterior.streetscape.houseRoof)) {
    assert.match(colour, /^#[0-9a-f]{6}$/i);
  }
  assert.ok(Object.isFrozen(PALETTE.actors.kira));
  assert.ok(Object.isFrozen(MATERIALS));
  for (const id of ['asphalt','pavement','concrete','facade','glass','metal','polishedConcrete','interiorTile','timber']) {
    const material=MATERIALS[id];
    assert.ok(Object.isFrozen(material),id+' profile should be immutable');
    assert.ok(Object.isFrozen(material.grainColors),id+' grain colours should be immutable');
    assert.ok(material.grainColors.length>0);
    assert.ok(material.grainSpacing>=1);
    assert.ok(material.grainDensity>=0&&material.grainDensity<=1);
    assert.ok(material.grainOpacity>=0&&material.grainOpacity<=1);
    assert.ok(material.sheenOpacity>=0&&material.sheenOpacity<=1);
    assert.ok(material.reflectivity>=0&&material.reflectivity<=1);
    assert.ok(material.roughness>=0&&material.roughness<=1);
    assert.equal(typeof material.sheenColor,'string');
  }
  assert.equal(RENDER_THEME.materials,MATERIALS);
  assert.equal(MATERIALS.asphalt.base,PALETTE.asphalt);
  assert.equal(MATERIALS.timber.base,PALETTE.interiors.desk);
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

test('renderer modules consume the shared palette instead of embedding hex literals', () => {
  const root = path.resolve(__dirname, '..', 'js');
  const renderers = [
    'draw-primitives.js','draw-environment.js','draw-actors.js','draw-interiors.js',
    'draw-world.js','draw-map.js','draw-crew.js','draw-journal.js','draw-combat.js','draw-event.js',
    'draw-lighting.js','draw-textures.js','draw-screens.js'
  ];
  for (const file of renderers) {
    const source = fs.readFileSync(path.join(root,file),'utf8');
    assert.doesNotMatch(source, /#[0-9a-f]{3,8}\b/i, file + ' should use palette tokens');
  }
});

test('the app-shell CSS consumes shared palette variables with safe fallbacks', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '..', 'styles.css'), 'utf8');
  for (const property of ['bg','panel','panel2','line','muted','ink','cyan','gold','red']) {
    assert.match(css, new RegExp('--' + property + ':var\\(--chrome-[a-z-]+,#[0-9a-f]{6}\\)', 'i'));
  }
});

test('semantic palette paths resolve without accepting unknown colour names', async () => {
  const { PALETTE, paletteColor } = await import('../js/render-theme.js');
  assert.equal(paletteColor('neonCyan'), PALETTE.neonCyan);
  assert.equal(paletteColor('exterior.rain'), PALETTE.exterior.rain);
  assert.equal(paletteColor('exterior.buildings.styles.archive.wall'), PALETTE.exterior.buildings.styles.archive.wall);
  assert.equal(paletteColor('exterior.missing'), null);
  assert.equal(paletteColor('exterior.missing', PALETTE.void), PALETTE.void);
  assert.equal(paletteColor('', PALETTE.void), PALETTE.void);
});
