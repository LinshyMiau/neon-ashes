import {T,W,cols,portraitLayout,rows,WORLD_COLS,WORLD_ROWS,WORLD_OFFSET_X,WORLD_OFFSET_Y} from './config.js';
import {GAME_EVENTS} from './events.js';
import {defineDistrictDescriptor} from './district-schema.js';
import {generateDistrictLayout,validateDistrictLayout} from './district-generation.js';

// Districts are content records. Add another record here to create another area;
// gameplay, saving, map markers and configured exits all consume this same shape.
export const DEFAULT_DISTRICT_ID='floodline-09';

export const DISTRICT_GENERATION_PLANS=Object.freeze({
 'floodline-09':{
  seed:'FLOODLINE-EXPANSION-01',
  maxBuildings:14,
  buildingLots:[
   {id:'north-west-kiosk',x:1,y:2,w:3,h:4,chance:0.86,archetypes:['civic-office','records-annex'],doorSides:['north','south'],name:'North Power Kiosk',label:'POWER',mapLabel:'POWER'},
   {id:'north-west-market',x:8,y:2,w:5,h:4,chance:0.88,archetypes:['residential-block','medical-clinic'],doorSides:['north','south'],name:'North Market Hall',label:'MARKET',mapLabel:'MKT'},
   {id:'north-east-annex',x:18,y:2,w:5,h:4,chance:0.84,archetypes:['records-annex','civic-office'],doorSides:['north','south'],name:'North Records Annex',label:'RECORDS',mapLabel:'REC'},
   {id:'north-east-depot',x:28,y:2,w:3,h:4,chance:0.86,archetypes:['civic-office','medical-clinic'],doorSides:['north','south'],name:'East Transit Depot',label:'TRANSIT',mapLabel:'TRN'},
   {id:'mid-west-housing',x:1,y:11,w:3,h:4,chance:0.82,archetypes:['residential-block','reco¶»§q«^