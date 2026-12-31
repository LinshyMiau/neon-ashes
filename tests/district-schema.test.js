const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DISTRICT_SCHEMA_VERSION,
  defineDistrictDescriptor,
  validateDistrictDescriptor
} = require('../js/district-schema.js');

function descriptor(overrides = {}) {
  return {
    id: 'test-district',
    name: 'Test District',
    chapter: 1,
    schemaVersion: DISTRICT_SCHEMA_VERSION,
    world: {
      cols: 12,
      rows: 12,
      movementBounds: { x: 1, y: 1, width: 10, height: 10 }
    },
    entry: { x: 3, y: 3 },
    map: { title: 'TEST DISTRICT // MAP', roads: [] },
    buildings: [{
      id: 'station',
      x: 2, y: 2, w: 2, h: 2,
      door: {
        threshold: { x: 2, y: 4 },
        outsideSpawn: { x: 2, y: 5 },
        insideSpawn: { x: 10, y: 10 },
        insideExit: { x: 10, y: 11 }
      },
      room: {}
    }],
    props: [{ x: 5, y: 5, kind: 'crate' }],
    relays: [{ id: 'civic', x: 6, y: 6, name: 'Civic relay' }],
    hostiles: [{ id: 'patrol-a', x: 7, y: 7, enemy: 'scout' }],
    exits: [{
      id: 'east-gate',
      position: { x: 10, y: 10 },
      trigger: { area: { x: 9, y: 10, w: 2, h: 1 } }
    }],
    milestones: [{ id: 'relay-restored', event: 'relayActivated' }],
    ...overrides
  };
}

test('descriptor definition supplies consistent optional fields and preserves caller data', () => {
  const source = descriptor({
    header: undefined,
    map: undefined,
    rendering: undefined,
    buildings: undefined,
    props: undefined,
    relays: undefined,
    hostiles: undefined,
    exits: undefined,
    milestones: undefined
  });
  const defined = defineDistrictDescriptor(source);

  assert.equal(defined.schemaVersion, DISTRICT_SCHEMA_VERSION);
  assert.equal(defined.header, 'TEST DISTRICT');
  assert.deepEqual(defined.map, { title: 'TEST DISTRICT // MAP', roads: [] });
  assert.deepEqual(defined.rendering, {});
  for (const key of ['buildings','props','relays','hostiles','exits','milestones']) {
    assert.deepEqual(defined[key], [], key + ' defaults to an empty array');
    assert.ok(Array.isArray(defined[key]));
  }
  assert.equal(source.world.movementBounds.width, 10, 'the source descriptor is not modified');
  assert.equal(validateDistrictDescriptor(defined), true);
});

test('complete descriptor validates world content, room entrances and decoration points', () => {
  const defined = defineDistrictDescriptor(descriptor());
  assert.equal(validateDistrictDescriptor(defined), true);
  assert.equal(defined.buildings[0].id, 'station');
  assert.equal(defined.props[0].kind, 'crate');
});

test('descriptor rejects missing identity, unsupported schema versions and malformed collections', () => {
  assert.throws(() => defineDistrictDescriptor(descriptor({ id: '  ' })), /district.id/);
  assert.throws(() => defineDistrictDescriptor(descriptor({ schemaVersion: 2 })), /schemaVersion/);
  assert.throws(() => defineDistrictDescriptor(descriptor({ relays: {} })), /district.relays must be an array/);
});

test('descriptor rejects invalid world bounds and an entry outside movement bounds', () => {
  assert.throws(() => defineDistrictDescriptor(descriptor({
    world: { cols: 12, rows: 12, movementBounds: { x: 8, y: 1, width: 5, height: 10 } }
  })), /movementBounds must fit inside the world/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    entry: { x: 0, y: 0 }
  })), /district.entry must be inside district movementBounds/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    world: { cols: 12, rows: 12 }
  })), /district.world.movementBounds/);
});

test('descriptor rejects out-of-world roads, buildings, decorations, relays, hostiles and exits', () => {
  assert.throws(() => defineDistrictDescriptor(descriptor({
    map: { title: 'MAP', roads: [{ x: 11, y: 0, w: 2, h: 1 }] }
  })), /roads\[0\].*fit inside the world/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    buildings: [{ ...descriptor().buildings[0], x: 11 }]
  })), /buildings\[0\].*fit inside the world/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    props: [{ x: 12, y: 2, kind: 'crate' }]
  })), /props\[0\].*inside the 12×12 world/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    relays: [{ id: 'bad-relay', x: 2, y: 12, name: 'Bad relay' }]
  })), /relays\[0\].*inside the 12×12 world/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    hostiles: [{ id: 'bad-hostile', x: -1, y: 2, enemy: 'scout' }]
  })), /hostiles\[0\]\.x/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    exits: [{ id: 'bad-exit', position: { x: 10, y: 10 }, trigger: { area: { x: 11, y: 10, w: 2, h: 1 } } }]
  })), /exits\[0\].trigger.area.*fit inside the world/);
});

test('entry points, exterior door spawns, relays, hostiles and exits must be reachable within movement bounds', () => {
  assert.throws(() => defineDistrictDescriptor(descriptor({
    entry: { x: 0, y: 0 }
  })), /district.entry must be inside district movementBounds/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    buildings: [{
      ...descriptor().buildings[0],
      door: { threshold: { x: 2, y: 4 }, outsideSpawn: { x: 0, y: 5 }, insideSpawn: { x: 10, y: 10 }, insideExit: { x: 10, y: 11 } }
    }]
  })), /door.outsideSpawn must be inside district movementBounds/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    relays: [{ id: 'far-relay', x: 0, y: 2, name: 'Far relay' }]
  })), /relays\[0\] must be inside district movementBounds/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    exits: [{
      id: 'far-exit',
      position: { x: 10, y: 10 },
      trigger: { area: { x: 9, y: 10, w: 2, h: 1 } }
    }],
    world: { cols: 12, rows: 12, movementBounds: { x: 1, y: 1, width: 8, height: 10 } }
  })), /exits\[0\].position must be inside district movementBounds/);
});

test('loot records are viewport-local but their persisted IDs must be unique', () => {
  const source = descriptor();
  source.buildings.push({
    ...descriptor().buildings[0],
    id: 'clinic',
    x: 7,
    room: { loot: { id: 'supply-crate', x: 3, y: 4 } }
  });
  source.buildings[0].room.loot = { id: 'supply-crate', x: 3, y: 4 };
  assert.throws(() => defineDistrictDescriptor(source), /duplicate loot ID/);
});

test('save-addressed content collections reject duplicate IDs but decorative props need none', () => {
  assert.throws(() => defineDistrictDescriptor(descriptor({
    relays: [
      { id: 'civic', x: 6, y: 6, name: 'Civic relay' },
      { id: 'civic', x: 7, y: 6, name: 'Duplicate relay' }
    ]
  })), /district.relays contains duplicate ID/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    buildings: [
      descriptor().buildings[0],
      { ...descriptor().buildings[0], x: 7, id: 'station' }
    ]
  })), /district.buildings contains duplicate ID/);
  assert.equal(defineDistrictDescriptor(descriptor({
    props: [{ x: 4, y: 4, kind: 'crate' }, { x: 5, y: 4, kind: 'crate' }]
  })).props.length, 2);
});


test('road material metadata accepts valid profiles and rejects invalid response values', () => {
  const valid = defineDistrictDescriptor(descriptor({
    map: { title: 'TEST DISTRICT // MAP', roads: [{
      x: 1, y: 1, w: 3, h: 1,
      material: 'asphalt', wetness: 0, textureOpacity: 0.82,
      lightResponse: 0.7, seed: 904
    }] }
  }));
  assert.equal(valid.map.roads[0].material,'asphalt');
  assert.equal(valid.map.roads[0].wetness,0);

  for (const invalid of [
    { wetness: 1.01 },
    { wetness: -0.01 },
    { textureOpacity: -0.1 },
    { lightResponse: 2 },
    { seed: 'not-a-number' }
  ]) {
    assert.throws(() => defineDistrictDescriptor(descriptor({
      map: { title: 'TEST DISTRICT // MAP', roads: [{
        x: 1, y: 1, w: 3, h: 1, ...invalid
      }] }
    })));
  }
});


test('street furniture has stable IDs and must stay inside the world', () => {
  const streetScene = {
    manholes: [{ id: 'west-manhole', x: 4, y: 5 }, { id: 'east-manhole', x: 7, y: 5 }],
    hydrants: [{ id: 'east-hydrant', x: 9, y: 5 }],
    utilityPoles: [{ id: 'west-pole', x: 2, y: 8 }, { id: 'east-pole', x: 9, y: 8 }],
    utilityWires: [{ id: 'upper-wire', from: 'west-pole', to: 'east-pole', slot: 0, sag: 12 }],
    hazardStripes: [{ id: 'west-hazard', x: 2, y: 9, w: 2, h: 1 }]
  };
  const defined = defineDistrictDescriptor(descriptor({ streetScene }));
  assert.deepEqual(defined.streetScene, streetScene);

  assert.throws(() => defineDistrictDescriptor(descriptor({
    streetScene: { manholes: [
      { id: 'duplicate', x: 4, y: 5 },
      { id: 'duplicate', x: 7, y: 5 }
    ] }
  })), /district.streetScene.manholes contains duplicate ID/);

  assert.throws(() => defineDistrictDescriptor(descriptor({
    streetScene: { hydrants: [{ id: 'outside-hydrant', x: 12, y: 5 }] }
  })), /district.streetScene.hydrants\[0\].*inside the 12×12 world/);

  assert.throws(() => defineDistrictDescriptor(descriptor({
    streetScene: { manholes: [{ id: 'fractional-manhole', x: 4.5, y: 5 }] }
  })), /streetScene.manholes\[0\]\.x must be an integer/);

  assert.throws(() => defineDistrictDescriptor(descriptor({
    streetScene: { utilityWires: [{ id: 'dangling-wire', from: 'missing-pole', to: 'other-pole', slot: 0, sag: 8 }] }
  })), /utilityWires\[0\]\.from must reference a declared utility pole/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    streetScene: {
      utilityPoles: [{ id: 'same-pole', x: 2, y: 8 }],
      utilityWires: [{ id: 'self-wire', from: 'same-pole', to: 'same-pole', slot: 0, sag: 8 }]
    }
  })), /must connect two different utility poles/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    streetScene: { utilityPoles: [{ id: 'fractional-pole', x: 2.5, y: 8 }] }
  })), /utilityPoles\[0\]\.x must be an integer/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    streetScene: {
      utilityPoles: [{ id: 'west-pole', x: 2, y: 8 }, { id: 'east-pole', x: 9, y: 8 }],
      utilityWires: [{ id: 'too-deep', from: 'west-pole', to: 'east-pole', slot: 2, sag: 8 }]
    }
  })), /slot must be 0 or 1/);
  assert.throws(() => defineDistrictDescriptor(descriptor({
    streetScene: { hazardStripes: [
      { id: 'duplicate-hazard', x: 2, y: 9, w: 2, h: 1 },
      { id: 'duplicate-hazard', x: 6, y: 9, w: 2, h: 1 }
    ] }
  })), /hazardStripes contains duplicate ID/);
});


test('street-scene facades must copy a building instead of defining a standalone shell',()=>{
  assert.throws(()=>defineDistrictDescriptor(descriptor({
    streetScene:{facades:[{id:'legacy-facade',x:1,y:1,w:5,h:4,style:'residential'}]}
  })),/copyOf.*integer/);
  assert.throws(()=>defineDistrictDescriptor(descriptor({
    streetScene:{facades:[{id:'negative-copy',x:1,y:1,w:5,h:4,copyOf:-1}]}
  })),/copyOf.*greater than or equal to 0/);
  assert.throws(()=>defineDistrictDescriptor(descriptor({
    streetScene:{facades:[{id:'missing-copy',x:1,y:1,w:5,h:4,copyOf:99}]}
  })),/copyOf must reference a building in the same district/);
  const district=defineDistrictDescriptor(descriptor({
    buildings:[{id:2,x:2,y:3,w:5,h:4,door:{threshold:{x:4,y:7},outsideSpawn:{x:4,y:8}}}],
    streetScene:{facades:[{id:'twin',x:1,y:1,w:5,h:4,copyOf:2}]}
  }));
  assert.deepEqual(district.streetScene.facades,[{id:'twin',x:1,y:1,w:5,h:4,copyOf:2}]);
});
