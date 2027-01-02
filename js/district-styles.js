// Shared visual language for procedural buildings and their surrounding districts.
// This module is pure data: renderers and development tools consume the same profiles.

import { PALETTE } from './render-theme.js';

const base = PALETTE.exterior.buildingKits;
const commonDetails = PALETTE.exterior.streetscape.houseDetails;

function freeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.values(value).forEach(freeze);
  return Object.freeze(value);
}

function palette(id, label, baseId, streetscape, houseDetails, environment) {
  return freeze({
    id,
    label,
    material: {
      streetscape: { ...base[baseId], ...streetscape },
      houseDetails: { ...commonDetails, ...houseDetails }
    },
    environment
  });
}

export const BUILDING_PALETTES = freeze({
  'ember-brick': palette('ember-brick', 'Ember brick', 'residential', {
    roof: '#382c32', roofLine: '#211a22', roofEdge: '#76565b',
    siding: '#62484b', sidingLine: '#3b2b32', sidingHighlight: '#927071',
    trim: '#a08170', brick: '#75454a', brickLine: '#482e35',
    glassDark: '#17202b', curtainDark: '#45353c', frame: '#2a2931',
    door: '#4b3439', doorPanel: '#68494b', doorMat: '#78604d',
    brass: '#d2a66c', metal: '#98827b', step: '#756064',
    stepEdge: '#49383f', unit: '#7f7772', unitDark: '#3c343a'
  }, {
    roofShadow: '#21171f', roofSeam: '#2a2028', roofHighlight: '#79565b',
    windowSill: '#b79b81', metalHighlight: '#d1b6a0', doorHighlight: '#d5ad81'
  }, {
    ground: '#202a32', groundAlt: '#2b353b', groundMark: '#4a4d4a',
    road: '#131c25', roadEdge: '#39434a', roadMark: '#b18b64',
    pavement: '#4b4546', pavementLine: '#2b2e35', curb: '#8b7770',
    soil: '#37302f', green: '#435347', greenDark: '#293b35',
    planter: '#72544b', metal: '#8d7970', light: '#d7ad78',
    hazard: '#d2a66c', debris: '#8b7566'
  }),
  'harbor-teal': palette('harbor-teal', 'Harbor teal', 'substation', {
    roof: '#18363c', roofLine: '#0d242b', roofEdge: '#477077',
    siding: '#31575a', sidingLine: '#1e3c41', sidingHighlight: '#648985',
    trim: '#789b91', brick: '#594944', brickLine: '#3b302f',
    glassDark: '#0f252c', curtainDark: '#29464a', frame: '#1e393e',
    door: '#234448', doorPanel: '#37615e', doorMat: '#53645a',
    brass: '#c5a574', metal: '#78918c', step: '#506c68',
    stepEdge: '#2d4948', unit: '#8aa09a', unitDark: '#344a49'
  }, {
    roofShadow: '#0d2429', roofSeam: '#18383c', roofHighlight: '#558078',
    windowSill: '#a1b9ab', metalHighlight: '#b9cbc0', doorHighlight: '#c3b08a'
  }, {
    ground: '#182c30', groundAlt: '#21383a', groundMark: '#35504b',
    road: '#101d25', roadEdge: '#355253', roadMark: '#8aa99c',
    pavement: '#304b4a', pavementLine: '#1b3032', curb: '#7f9990',
    soil: '#303d36', green: '#557365', greenDark: '#2f5045',
    planter: '#3c5d56', metal: '#6c9690', light: '#a7c4b4',
    hazard: '#c3a26c', debris: '#55746b'
  }),
  'limestone': palette('limestone', 'Pale limestone', 'station', {
    roof: '#303847', roofLine: '#1a2430', roofEdge: '#697789',
    siding: '#65666a', sidingLine: '#41464d', sidingHighlight: '#a09a8e',
    trim: '#c0b39a', brick: '#77645b', brickLine: '#4d4542',
    glassDark: '#172632', curtainDark: '#55504b', frame: '#303a42',
    door: '#374653', doorPanel: '#586773', doorMat: '#756957',
    brass: '#c6a875', metal: '#9da4a2', step: '#77756e',
    stepEdge: '#4c5053', unit: '#8e9693', unitDark: '#424c50'
  }, {
    roofShadow: '#252c36', roofSeam: '#424d59', roofHighlight: '#8e928f',
    windowSill: '#d0c5ad', metalHighlight: '#e0d9c9', doorHighlight: '#cbb78f'
  }, {
    ground: '#343b42', groundAlt: '#41474c', groundMark: '#596068',
    road: '#17212a', roadEdge: '#53606b', roadMark: '#c6b38c',
    pavement: '#77766e', pavementLine: '#4c5155', curb: '#b4aa93',
    soil: '#47433b', green: '#53685b', greenDark: '#34483f',
    planter: '#777265', metal: '#8e9b9d', light: '#e3c68d',
    hazard: '#c5a26e', debris: '#928b7c'
  }),
  'oxide-steel': palette('oxide-steel', 'Oxide steel', 'workshop', {
    roof: '#20353a', roofLine: '#101f25', roofEdge: '#55746f',
    siding: '#405951', sidingLine: '#263b37', sidingHighlight: '#718a79',
    trim: '#829080', brick: '#654a3c', brickLine: '#44332e',
    glassDark: '#10242a', curtainDark: '#30443f', frame: '#233a3b',
    door: '#263e3b', doorPanel: '#3e5d50', doorMat: '#5c5544',
    brass: '#cb945d', metal: '#839087', step: '#5e7067',
    stepEdge: '#34463f', unit: '#81938a', unitDark: '#354741'
  }, {
    roofShadow: '#111f25', roofSeam: '#253b3c', roofHighlight: '#5e7e73',
    windowSill: '#9eaa9b', metalHighlight: '#c1c2a8', doorHighlight: '#d3a06d'
  }, {
    ground: '#283332', groundAlt: '#343e38', groundMark: '#59614f',
    road: '#121d23', roadEdge: '#4a5b53', roadMark: '#c18c59',
    pavement: '#4d5950', pavementLine: '#293a37', curb: '#9a9079',
    soil: '#4b4032', green: '#596b4d', greenDark: '#344a3c',
    planter: '#5c5140', metal: '#83928b', light: '#d1a06c',
    hazard: '#d99c50', debris: '#87735c'
  }),
  'plum-neon': palette('plum-neon', 'Plum neon', 'market', {
    roof: '#2a2738', roofLine: '#161622', roofEdge: '#62516d',
    siding: '#504455', sidingLine: '#302b3b', sidingHighlight: '#806a82',
    trim: '#9b8296', brick: '#684454', brickLine: '#412d3b',
    glassDark: '#1a1b2a', curtainDark: '#493747', frame: '#2e2b3a',
    door: '#3d3046', doorPanel: '#60475f', doorMat: '#6b4d54',
    brass: '#dfa46d', metal: '#938095', step: '#70596b',
    stepEdge: '#433548', unit: '#8e7890', unitDark: '#403344'
  }, {
    roofShadow: '#171723', roofSeam: '#342c40', roofHighlight: '#79617b',
    windowSill: '#b69cae', metalHighlight: '#d4b5c6', doorHighlight: '#edb47f'
  }, {
    ground: '#262936', groundAlt: '#333240', groundMark: '#554354',
    road: '#151923', roadEdge: '#554556', roadMark: '#d0a079',
    pavement: '#51485a', pavementLine: '#302a3d', curb: '#9e8797',
    soil: '#3e303b', green: '#4e5a50', greenDark: '#303e38',
    planter: '#655061', metal: '#968093', light: '#e9b477',
    hazard: '#d78d80', debris: '#8f7182'
  })
});

export const DISTRICT_ZONES = freeze({
  'old-quarter': {
    id: 'old-quarter', label: 'Old Quarter', surface: 'cobble',
    textureScale: 14, seamStyle: 'irregular-grid', debrisDensity: 0.09,
    vegetationDensity: 0.1, propSet: 'residential', roadMarking: 'quiet'
  },
  'civic-spine': {
    id: 'civic-spine', label: 'Civic Spine', surface: 'stone-slab',
    textureScale: 28, seamStyle: 'formal-grid', debrisDensity: 0.025,
    vegetationDensity: 0.025, propSet: 'civic', roadMarking: 'formal'
  },
  'industrial-basin': {
    id: 'industrial-basin', label: 'Industrial Basin', surface: 'yard-concrete',
    textureScale: 22, seamStyle: 'service-grid', debrisDensity: 0.16,
    vegetationDensity: 0.015, propSet: 'industrial', roadMarking: 'hazard'
  },
  'night-market': {
    id: 'night-market', label: 'Night Market', surface: 'shop-paving',
    textureScale: 12, seamStyle: 'offset-grid', debrisDensity: 0.12,
    vegetationDensity: 0.07, propSet: 'market', roadMarking: 'crosswalk'
  },
  'transit-edge': {
    id: 'transit-edge', label: 'Transit Edge', surface: 'platform-concrete',
    textureScale: 32, seamStyle: 'long-bands', debrisDensity: 0.04,
    vegetationDensity: 0.01, propSet: 'transit', roadMarking: 'platform'
  }
});

export const DISTRICT_STYLE_PRESETS = freeze({
  'old-quarter': {
    id: 'old-quarter', label: 'Old Quarter',
    description: 'Weathered brick, deep slate roofs and warm domestic light.',
    architectureId: 'residential', paletteId: 'ember-brick', zoneId: 'old-quarter'
  },
  'civic-spine': {
    id: 'civic-spine', label: 'Civic Spine',
    description: 'Pale cut stone, strong cornices and restrained brass detail.',
    architectureId: 'civic', paletteId: 'limestone', zoneId: 'civic-spine'
  },
  'industrial-basin': {
    id: 'industrial-basin', label: 'Industrial Basin',
    description: 'Oxidised steel, ribbed cladding and working-yard concrete.',
    architectureId: 'industrial', paletteId: 'oxide-steel', zoneId: 'industrial-basin'
  },
  'night-market': {
    id: 'night-market', label: 'Night Market',
    description: 'Plum enamel, warm signage and tiled pedestrian paving.',
    architectureId: 'commercial', paletteId: 'plum-neon', zoneId: 'night-market'
  },
  'transit-edge': {
    id: 'transit-edge', label: 'Transit Edge',
    description: 'Harbour teal, panelled metal and clean platform geometry.',
    architectureId: 'transit', paletteId: 'harbor-teal', zoneId: 'transit-edge'
  }
});

export function resolveDistrictStyle(selection = 'old-quarter') {
  const request = typeof selection === 'string' ? { presetId: selection } : (selection || {});
  const presetId = request.presetId || 'old-quarter';
  const preset = DISTRICT_STYLE_PRESETS[presetId];
  if (!preset) throw new RangeError('Unknown district style preset: ' + presetId);
  const architectureId = request.architectureId || preset.architectureId;
  const paletteId = request.paletteId || preset.paletteId;
  const zoneId = request.zoneId || preset.zoneId;
  const paletteValue = BUILDING_PALETTES[paletteId];
  const zone = DISTRICT_ZONES[zoneId];
  if (!paletteValue) throw new RangeError('Unknown building palette: ' + paletteId);
  if (!zone) throw new RangeError('Unknown district zone: ' + zoneId);
  return freeze({
    presetId, label: preset.label, description: preset.description,
    architectureId, paletteId, zoneId,
    palette: paletteValue,
    zone
  });
}
