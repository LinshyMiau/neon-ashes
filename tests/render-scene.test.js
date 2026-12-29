const test = require('node:test');
const assert = require('node:assert/strict');

test('scene layers execute in the canonical render order regardless of declaration order', async () => {
  const { SCENE_LAYER_ORDER, orderSceneLayers, renderSceneLayers } = await import('../js/render-scene.js');
  const order = ['actors','background','lighting','environment','atmosphere','buildings','reflections','props','interactables'];
  const layers = order.map(id => ({id,space:id==='actors'?'world':'screen',draw() {}}));
  assert.deepEqual(orderSceneLayers(layers).map(layer=>layer.id), SCENE_LAYER_ORDER);

  const trace = [];
  const rendered = renderSceneLayers(layers, layer => trace.push(layer.id));
  assert.deepEqual(trace, SCENE_LAYER_ORDER);
  assert.deepEqual(rendered, SCENE_LAYER_ORDER);
});

test('scene layers reject duplicate, unknown and malformed passes', async () => {
  const { orderSceneLayers, renderSceneLayers } = await import('../js/render-scene.js');
  const draw = () => {};
  assert.throws(() => orderSceneLayers([{id:'actors',draw},{id:'actors',draw}]), /Duplicate/);
  assert.throws(() => orderSceneLayers([{id:'particles',draw}]), /Unknown/);
  assert.throws(() => orderSceneLayers([{id:'actors',draw:3}]), /draw function/);
  assert.throws(() => orderSceneLayers([{id:'actors',space:'camera',draw}]), /space/);
  assert.throws(() => renderSceneLayers([{id:'actors',draw}], null), /callback/);
});

test('scene pass failures propagate so broken layers are not silently hidden', async () => {
  const { renderSceneLayers } = await import('../js/render-scene.js');
  assert.throws(() => renderSceneLayers([{id:'background',draw(){throw new Error('paint failed')}}], layer=>layer.draw()), /paint failed/);
});
