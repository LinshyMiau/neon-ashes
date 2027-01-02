const test=require('node:test');
const assert=require('node:assert/strict');
const {createTerraceHouseLayout}=require('../js/terrace-house-layout.js');

test('terrace-house layouts keep windows, entrances, walls and steps inside widths 3–6',()=>{
 for(let columns=3;columns<=6;columns++){
  const validColumns=columns===3?[0,2]:Array.from({length:columns},(_,index)=>index);
  for(const doorColumn of validColumns){
   for(const height of [3,4]){
    const layout=createTerraceHouseLayout(columns*16,height*16,doorColumn);
    const width=columns*16;
    assert.equal(layout.width,width);
    assert.equal(layout.height,height*16);
    assert.ok(layout.door.frame.start>=0);
    assert.ok(layout.door.frame.end<=width);
    assert.ok(layout.stair.left>=0);
    assert.ok(layout.stair.left+layout.stair.width<=width);
    assert.ok(layout.stair.rails.every(rail=>rail.x>=0&&rail.x+(rail.width??4)<=width));
    assert.ok(layout.windows.length>0);
    for(const window of layout.windows){
     assert.ok(window.left>=0&&window.left+window.width<=width);
     assert.ok(window.left>=layout.door.frame.end||window.left+window.width<=layout.door.frame.start,
      'window assemblies cannot overlap the door surround');
    }
    assert.equal(layout.parts.roof.geometry.bottom,layout.parts.wall.top,
     'the measured roof edge and wall top share one geometry boundary');
    assert.equal(layout.parts.wall.top+layout.parts.wall.height,layout.parts.wall.brickTop);
    assert.ok(layout.parts.wall.brickTop+layout.parts.wall.brickHeight<=layout.parts.wall.bottom,
     'brick courses remain inside the building height');
   }
  }
 }
});

test('full-size street houses reserve both exterior corners for shared downpipes',()=>{
 const layout=createTerraceHouseLayout(80,64,2);
 assert.deepEqual(layout.parts.fittings.downpipes,[3,75]);
 assert.equal(layout.parts.windows.assemblies.length,2);
 for(const center of layout.parts.fittings.downpipes){
  const pipe={left:center-1,right:center+3};
  for(const window of layout.parts.windows.assemblies){
   assert.ok(pipe.right<=window.left||pipe.left>=window.left+window.width,
    'corner downpipes must not overlap window assemblies');
  }
 }
});

test('the 5×4 authored house uses shared geometry rather than a protected footprint exception',()=>{
 const house=createTerraceHouseLayout(80,64,2);
 const adjacent=createTerraceHouseLayout(96,64,2);
 assert.equal(house.approvedFiveByFour,undefined);
 assert.equal(adjacent.approvedFiveByFour,undefined);
 assert.equal(house.parts.roof.geometry.bottom,house.parts.wall.top);
 assert.deepEqual(Object.keys(house.parts.roof),['geometry']);
 assert.equal(house.parts.windows.assemblies[0].width,adjacent.parts.windows.assemblies[0].width);
 assert.notEqual(house.parts.roof.geometry.bottom,undefined);
 assert.ok(house.parts.windows.assemblies.length>0);
});

test('3-wide centre doors remain a generated-shell option but not a terrace-house option',()=>{
 assert.throws(()=>createTerraceHouseLayout(48,64,1),/outer tile/);
 const shell=createTerraceHouseLayout(48,64,1,'standard',{mode:'building-kit'});
 assert.equal(shell.doorColumn,1);
 assert.equal(shell.parts.windows.assemblies.length,2);
 assert.ok(shell.parts.windows.assemblies.every(window=>window.width===10));
});

test('legacy roof variant seeds no longer create width-driven equipment geometry',()=>{
 const west=createTerraceHouseLayout(48,64,0,'vent-west');
 const east=createTerraceHouseLayout(48,64,2,'vent-east');
 assert.equal(west.parts.roof.chimneyCenters,undefined);
 assert.equal(east.parts.roof.chimneyCenters,undefined);
 assert.equal(west.parts.roof.ventCenterX,undefined);
 assert.equal(east.parts.roof.ventCenterX,undefined);
 assert.deepEqual(west.parts.roof.geometry,east.parts.roof.geometry);
});

test('clinic kit layout fits four narrow windows around its central south entrance',()=>{
 const layout=createTerraceHouseLayout(96,64,3,'standard',{
  mode:'building-kit',windowAssemblyWidth:13,windowGap:1,maxWindowsPerSegment:2
 });
 assert.equal(layout.parts.windows.assemblies.length,4);
 assert.ok(layout.parts.windows.assemblies.every(window=>window.width===13));
 assert.ok(layout.parts.windows.assemblies.every(window=>
  window.left+window.width<=layout.door.frame.start||
  window.left>=layout.door.frame.end));
});
