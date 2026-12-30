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
    relays: undefined¶»§q«^