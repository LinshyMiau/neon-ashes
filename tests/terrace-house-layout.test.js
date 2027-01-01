const test=require('node:test');
const assert=require('node:assert/strict');
const {createTerraceHouseLayout}=require('../js/terrace-house-layout.js');
const TILE=16;

test('terrace-house layouts keep fixed windows and door geometry inside widths 3–6',()=>{
 for(let columns=3;columns<=6;columns++){
  const validColumns=columns===3?[0,2]:Array.from({length:columns},(_,index)=>index);
  for(const doorColumn of validColumns){
   for(const height of [3,4]){
    const layout=createTerraceHouseLayout(columns*16,height*16,doorColumn,'vent-west');
    const width=columns*16;
    assert.equal(layout.width,width);
    assert.equal(layout.height,height*16);
    assert.equal(layout.doorCenterX,columns===3?(doorColumn===0?11:37):doorColumn*16+8);
    assert.ok(layout.door.frame.start>=0,'door frame must not overhang the left edge');
    assert.ok(layout.door.frame.end<=width,'door frame must not overhang the right edge');
    assert.ok(layout.stair.left>=0,'steps must not overhang the left edge');
    assert.ok(layout.stair.left+layout.stair.width<=width,'steps must not overhang the right edge');
    assert.ok(layout.stair.rails.every(rail=>rail.x>=0&&rail.x+(rail.width??4)<=width),
     'handrails must stay inside the footprint');
    assert.ok(layout.chimneyCenters.length===(columns===3?1:2));
    assert.ok(layout.windows.length>0,'each supported layout should have at least one full-size window');
    for(const window of layout.windows){
     assert.equal(window.width,columns===3?21:25,'3-wide window narrows while other widths retain the authored assembly');
     assert.ok(window.left>=0&&window.left+window.width<=width,'window assembly stays inside the footprint');
     if(!layout.approvedFiveByFour){
      assert.ok(window.left>=layout.door.frame.end||window.left+window.width<=layout.door.frame.start,
       'window assembly must not overlap the door surround');
     }
    }
    if(columns===3){
     assert.equal(layout.door.frameWidth,12,'3-wide door frame keeps its surround width');
     assert.equal(layout.door.outerWallReveal,3,'3-wide door leaves a visible three-pixel outer wall/brick strip');
     assert.equal(layout.door.leafWidth,10,'3-wide door leaf is wider than the first implementation');
     const tileStart=doorColumn*TILE,tileEnd=tileStart+TILE;
     assert.ok(layout.door.leaf.start>=tileStart&&layout.door.leaf.end<=tileEnd,'wider door leaf remains inside its entrance tile');
     assert.equal(layout.windows[0].width,21,'the opposite window is narrowed by four pixels');
     assert.equal(layout.stair.rails.length,2,'3-wide stairs retain both trimmed handrails');
     assert.ok(layout.stair.rails.every(rail=>rail.width===2),'3-wide handrails are trimmed to two pixels');
     assert.equal(layout.windows.length,1,'3-wide houses use one normal window opposite the door');
     const window=layout.windows[0];
     if(doorColumn===0)assert.ok(window.left>=16,'left-tile door leaves the window on the right');
     else assert.ok(window.left+window.width<=32,'right-tile door leaves the window on the left');
    }
    if(height===3){
     assert.equal(layout.compact,true);
     assert.ok(layout.door.leafHeight<24,'3-tile-high houses use a distinct compact door layout');
     assert.ok(layout.stair.count<4,'compact houses use a shorter stair run');
    }
   }
  }
 }
});

test('3-wide centre doors are rejected; approved 5×4 composition keeps its exact component positions',()=>{
 assert.throws(()=>createTerraceHouseLayout(48,64,1),/outer tile/);
 const layout=createTerraceHouseLayout(80,64,2,'standard');
 assert.equal(layout.approvedFiveByFour,true);
 assert.deepEqual(layout.windows.map(window=>window.originX),[10,53]);
 assert.deepEqual(layout.chimneyCenters,[12,62]);
 assert.deepEqual(layout.door.frame,{start:29,end:51});
 assert.deepEqual(layout.stair.rails.map(rail=>rail.x),[25,51]);
});

test('terrace-house variants offset only the vent and keep one chimney on 3-wide houses',()=>{
 const west=createTerraceHouseLayout(48,64,0,'vent-west');
 const east=createTerraceHouseLayout(48,64,2,'vent-east');
 assert.equal(west.chimneyCenters.length,1);
 assert.equal(east.chimneyCenters.length,1);
 assert.ok(west.ventCenterX<east.ventCenterX);
 assert.ok(west.chimneyCenters[0]>west.ventCenterX);
 assert.ok(east.chimneyCenters[0]<east.ventCenterX);
});


test('building-kit layouts retain centred 3-wide legacy doors and fit two narrow windows',()=>{
 const layout=createTerraceHouseLayout(48,64,1,'vent-east',{mode:'building-kit'});
 assert.equal(layout.kitMode,true);
 assert.equal(layout.approvedFiveByFour,false);
 assert.equal(layout.doorColumn,1);
 assert.equal(layout.doorCenterX,24);
 assert.equal(layout.windows.length,2);
 assert.ok(layout.windows.every(window=>window.width===14));
 assert.ok(layout.windows[0].left+layout.windows[0].width<=layout.door.frame.start);
 assert.ok(layout.windows[1].left>=layout.door.frame.end);
 assert.equal(layout.parts.steps.width<=48,true);
 assert.equal(layout.houseVariant,'vent-east');
});


test('clinic kit layout fits four narrow lit windows around its central south entrance',()=>{
 for(const [width,height,doorColumn,expectedY] of [[80,64,2,39],[96,48,3,26]]){
  const layout=createTerraceHouseLayout(width,height,doorColumn,'standard',{
   mode:'building-kit',windowAssemblyWidth:13,windowGap:1,maxWindowsPerSegment:2
  });
  assert.equal(layout.parts.windows.y,expectedY);
  assert.equal(layout.parts.windows.y-layout.parts.windows.topInset,layout.parts.roof.geometry.bottom);
  assert.equal(layout.parts.windows.assemblies.length,4);
  assert.ok(layout.parts.windows.assemblies.every(window=>window.width===13));
  for(const window of layout.parts.windows.assemblies){
   assert.ok(window.left>=0&&window.left+window.width<=width);
  }
 }
});
