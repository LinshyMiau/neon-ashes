// Stable scene-layer contract shared by all world-scene renderers.
// A layer's drawing callback is independent; the caller owns its coordinate space
// and isolates the canvas state around each callback.
export const SCENE_LAYER_ORDER = Object.freeze([
  'background',
  'environment',
  'reflections',
  'buildings',
  'props',
  'interactables',
  'actors',
  'lighting',
  'atmosphere'
]);

const layerRanks = new Map(SCENE_LAYER_ORDER.map((id, index) => [id, index]));

export function orderSceneLayers(layers) {
  if (!Array.isArray(layers)) throw new TypeError('Scene layers must be an array.');
  const seen = new Set();
  return layers.map((layer, index) => {
    if (!layer || typeof layer !== 'object') throw new TypeError('Each scene layer must be an object.');
    const {id, draw} = layer;
    if (typeof id !== 'string' || !layerRanks.has(id)) {
      throw new RangeError('Unknown scene layer: ' + String(id));
    }
    if (seen.has(id)) throw new RangeError('Duplicate scene layer: ' + id);
    if (typeof draw !== 'function') throw new TypeError('Scene layer "' + id + '" requires a draw function.');
    const space = layer.space ?? 'screen';
    if (space !== 'screen' && space !== 'world') {
      throw new RangeError('Scene layer space must be "screen" or "world".');
    }
    seen.add(id);
    return {layer, index, rank: layerRanks.get(id)};
  }).sort((a, b) => a.rank - b.rank || a.index - b.index).map(entry => entry.layer);
}

export function renderSceneLayers(layers, renderLayer) {
  if (typeof renderLayer !== 'function') {
    throw new TypeError('A scene layer renderer callback is required.');
  }
  const ordered = orderSceneLayers(layers);
  for (const layer of ordered) renderLayer(layer);
  return ordered.map(layer => layer.id);
}
