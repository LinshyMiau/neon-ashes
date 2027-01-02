# Building generator fixes (reviewed at main f5181f1, 2 Jan 2027)

Do fixes 1–5 in one PR. Do not merge without Gamemaker approval. No gameplay, footprint or district-layout changes, and no new roadmap steps.

## 1. Undefined canvas colours (critical, verified patch below)
Several roof equipment parts and the house AC unit use colour keys that don't exist on the object they read from. Canvas silently keeps the previous colour, so the house AC renders as a cream slab.
- AC `ac*` colours are missing from the default streetscape palette.
- `H.roofDetailShadow/Highlight` must be `S.`; `S.acGrille` must be `H.`.

Apply the patch at the end (`git apply`, or make the same edits by hand).
Add a test that wraps the `CanvasRenderingContext2D.fillStyle` setter, calls `drawBuilding` for every building in every district (plus the twin facade and test theme), and fails on any `undefined`. It must fail without the patch.

## 2. AC overlaps the porch rail
Current x ranges: 5x4 house AC 9–29 vs steps 25–55; motel AC 17–31 vs steps 29–51. Make steps and rails obstacles in the fitting resolver, move or resize the units so they stay visible, and make the fit test reject this overlap. Do not drop a required AC.

## 3. Themes can't be swapped in the game
`drawBuilding` never passes a theme override to `drawTerraceHouse` or `drawBuildingKit`. Let a district optionally map recipe id to theme name, pass it to both, and test it. With no map, output must be unchanged.

## 4. Art drift from docs/reference.png
- The house chimney reads as a flat crate. Redraw it as a slim flue/pipe with a cap and shading.
- The Floodline house shows no downpipes. Add them at the corners using the existing shared renderer and fit rules.

## 5. Review evidence and docs
- After fixes 1–4, capture every building, plus enlarged crops of each roof and AC unit (Step 3 asked for these; none were committed). Open and inspect each image. State the real pixel size (Step 4 images are 412x892).
- Update docs/BUILDING_GENERATOR_PLAN.md: Step 4 merged as PR #92; record these corrections and the earlier visual-review miss.
- Bump the cache number in sw.js. Run `npm test` and `npm run validate:assets`.

## Patch for fix 1
```diff
diff --git a/js/building-kit.js b/js/building-kit.js
index 425ab46..83be225 100644
--- a/js/building-kit.js
+++ b/js/building-kit.js
@@ -248,7 +248,7 @@ function recipeFeatureBounds(feature,bounds){
 
 const ROOF_EQUIPMENT_RENDERERS=Object.freeze({
  'masonry-chimney':(x,y,w,h,S,H)=>{
-  rect(x-1,y+h-3,w+2,4,H.roofDetailShadow);
+  rect(x-1,y+h-3,w+2,4,S.roofDetailShadow);
   rect(x,y+2,w,h-5,S.brick);
   rect(x+1,y+4,Math.max(1,w-2),1,S.brickLine);
   rect(x+1,y+Math.floor(h/2),Math.max(1,w-2),1,S.brickLine);
@@ -257,7 +257,7 @@ const ROOF_EQUIPMENT_RENDERERS=Object.freeze({
   rect(x,y+1,w,1,S.brickLine);
  },
  'vent-stack':(x,y,w,h,S,H)=>{
-  rect(x-1,y+h-3,w+2,3,H.roofDetailShadow);
+  rect(x-1,y+h-3,w+2,3,S.roofDetailShadow);
   rect(x+2,y+3,w-4,h-6,S.roofDetailMetal);
   rect(x+3,y+4,1,h-8,S.roofDetailHighlight);
   rect(x,y+1,w,3,S.roofDetailShadow);
@@ -267,7 +267,7 @@ const ROOF_EQUIPMENT_RENDERERS=Object.freeze({
  },
  'rooftop-exhaust':(x,y,w,h,S,H)=>{
   const bodyH=h-4;
-  rect(x-1,y+h-3,w+2,4,H.roofDetailShadow);
+  rect(x-1,y+h-3,w+2,4,S.roofDetailShadow);
   rect(x+1,y+3,w-2,bodyH-2,S.roofDetailMetal);
   rect(x+2,y+4,w-4,bodyH-4,S.roofDetailShadow);
   rect(x,y+1,w,3,S.roofDetailShadow);
@@ -284,7 +284,7 @@ const ROOF_EQUIPMENT_RENDERERS=Object.freeze({
   rect(x+1,y+h-2,w-2,1,S.skylightShadow);
  },
  'solar-array':(x,y,w,h,S,H)=>{
-  rect(x-2,y+h-2,w+4,4,H.roofDetailShadow);
+  rect(x-2,y+h-2,w+4,4,S.roofDetailShadow);
   rect(x+3,y+h-4,2,3,S.roofDetailMetal);
   rect(x+w-5,y+h-4,2,3,S.roofDetailMetal);
   rect(x-1,y-1,w+2,h-3,S.roofDetailMetal);
@@ -299,10 +299,10 @@ const ROOF_EQUIPMENT_RENDERERS=Object.freeze({
   }
   rect(panelLeft,panelTop+Math.floor(panelHeight/2),panelWidth,1,S.solarPanelCell);
   rect(panelLeft+1,panelTop+1,4,1,S.solarPanelHighlight);
-  rect(x+2,y+h-3,w-4,1,H.roofDetailShadow);
+  rect(x+2,y+h-3,w-4,1,S.roofDetailShadow);
  },
  antenna:(x,y,w,h,S,H)=>{
-  rect(x-1,y+h-3,w+2,3,H.roofDetailShadow);
+  rect(x-1,y+h-3,w+2,3,S.roofDetailShadow);
   rect(x+Math.floor(w/2)-1,y+2,3,h-4,S.roofDetailMetal);
   rect(x+Math.floor(w/2),y+2,1,h-5,S.roofDetailHighlight);
   rect(x,y+Math.floor(h/3),w,1,S.roofDetailMetal);
@@ -310,7 +310,7 @@ const ROOF_EQUIPMENT_RENDERERS=Object.freeze({
   rect(x+1,y+Math.floor(h*2/3),w-2,1,S.roofDetailMetal);
  },
  'service-duct':(x,y,w,h,S,H)=>{
-  rect(x-1,y+2,w+2,h-1,H.roofDetailShadow);
+  rect(x-1,y+2,w+2,h-1,S.roofDetailShadow);
   rect(x,y+1,w,h-2,S.roofDetailMetal);
   rect(x+1,y+2,w-2,1,S.roofDetailHighlight);
   rect(x+1,y+h-2,w-2,1,S.roofDetailShadow);
@@ -318,7 +318,7 @@ const ROOF_EQUIPMENT_RENDERERS=Object.freeze({
   rect(x+Math.floor(w/2),y+1,1,h-2,S.roofDetailHighlight);
  },
  'access-hatch':(x,y,w,h,S,H)=>{
-  rect(x-1,y-1,w+2,h+2,H.roofDetailShadow);
+  rect(x-1,y-1,w+2,h+2,S.roofDetailShadow);
   rect(x,y,w,h,S.roofDetailMetal);
   rect(x+2,y+2,w-4,h-4,S.roofDetailShadow);
   rect(x+3,y+3,w-6,1,S.roofDetailHighlight);
@@ -326,28 +326,28 @@ const ROOF_EQUIPMENT_RENDERERS=Object.freeze({
   rect(x+w-4,y+Math.floor(h/2),2,1,S.roofDetailHighlight);
  },
  'electrical-service':(x,y,w,h,S,H)=>{
-  rect(x-2,y+h-2,w+4,4,H.roofDetailShadow);
+  rect(x-2,y+h-2,w+4,4,S.roofDetailShadow);
   rect(x,y+1,w,h-3,S.roofDetailMetal);
   rect(x+1,y+2,w-2,h-5,S.roofDetailShadow);
   rect(x+2,y+3,w-4,1,S.roofDetailHighlight);
   rect(x+2,y+5,w-4,1,S.roofDetailMetal);
   rect(x+3,y+6,Math.max(2,w-6),2,S.unitDark);
   rect(x+3,y+7,3,1,S.brass);
-  rect(x+4,y+6,1,3,H.roofDetailHighlight);
+  rect(x+4,y+6,1,3,S.roofDetailHighlight);
   rect(x+w-4,y+5,1,h-8,S.roofDetailHighlight);
   rect(x+2,y+h-4,w-4,1,S.roofDetailShadow);
  },
  'hvac-condenser':(x,y,w,h,S,H)=>{
-  rect(x-1,y+h-2,w+2,3,H.roofDetailShadow);
+  rect(x-1,y+h-2,w+2,3,S.roofDetailShadow);
   rect(x+1,y+2,w-2,h-4,S.unit);
   rect(x+2,y+3,w-4,h-6,S.unitDark);
   rect(x,y,w,3,S.roofDetailMetal);
   rect(x+1,y+1,w-2,1,S.roofDetailHighlight);
   const cx=x+Math.floor(w/2),cy=y+Math.floor((h-3)/2);
-  rect(cx-3,cy,6,1,S.acGrille);
-  rect(cx,cy-3,1,6,S.acGrille);
-  rect(cx-2,cy-2,1,1,S.acGrille);rect(cx+2,cy+2,1,1,S.acGrille);
-  for(let sx=x+3;sx<x+w-2;sx+=4)rect(sx,y+h-5,1,2,S.acGrille);
+  rect(cx-3,cy,6,1,H.acGrille);
+  rect(cx,cy-3,1,6,H.acGrille);
+  rect(cx-2,cy-2,1,1,H.acGrille);rect(cx+2,cy+2,1,1,H.acGrille);
+  for(let sx=x+3;sx<x+w-2;sx+=4)rect(sx,y+h-5,1,2,H.acGrille);
  }
 });
 
diff --git a/js/render-theme.js b/js/render-theme.js
index c236e3a..e2ac30f 100644
--- a/js/render-theme.js
+++ b/js/render-theme.js
@@ -76,7 +76,7 @@ export const PALETTE = freeze({
       hazardStripe: { shadow: '#111b27', yellow: '#d5aa45', dark: '#202c3a', highlight: '#f0ca67' },
       lampHousing: '#14263a', lampPole: '#394e68', lampWarm: '#f3bf72', lampCool: '#5de8e4',
       streetSignShadow: '#07131b',
-      lawn:'#10242a',roof:'#1d2b41',roofLine:'#111e31',roofEdge:'#354966',roofDetailShadow:'#152536',roofDetailMetal:'#526a77',roofDetailHighlight:'#a3b7bb',siding:'#303d50',sidingLine:'#202c40',sidingHighlight:'#485a72',trim:'#46576d',brick:'#4a2f31',brickLine:'#2b1c22',glassLit:'#f2a94a',glassDark:'#111925',curtainLit:'#b9672f',curtainDark:'#27303f',frame:'#2a2220',door:'#252c3b',doorPanel:'#333c4e',doorMat:'#6a4d2e',brass:'#ffd27a',metal:'#6b7482',step:'#565d69',stepEdge:'#2d323c',unit:'#9aa1a6',unitDark:'#30363f',lawnTuft:'#1e3b3b',fence:'#3a2c26',
+      lawn:'#10242a',roof:'#1d2b41',roofLine:'#111e31',roofEdge:'#354966',roofDetailShadow:'#152536',roofDetailMetal:'#526a77',roofDetailHighlight:'#a3b7bb',siding:'#303d50',sidingLine:'#202c40',sidingHighlight:'#485a72',trim:'#46576d',brick:'#4a2f31',brickLine:'#2b1c22',glassLit:'#f2a94a',glassDark:'#111925',curtainLit:'#b9672f',curtainDark:'#27303f',frame:'#2a2220',door:'#252c3b',doorPanel:'#333c4e',doorMat:'#6a4d2e',brass:'#ffd27a',metal:'#6b7482',step:'#565d69',stepEdge:'#2d323c',unit:'#9aa1a6',unitDark:'#30363f',acShadow:'#121e2a',acFrame:'#596a7a',acFace:'#293c4b',acVent:'#8c9aa0',acSill:'#a0a8a4',lawnTuft:'#1e3b3b',fence:'#3a2c26',
       houseDetails: {
         roofShadow: '#111a25', roofSeam: '#192738', roofHighlight: '#304258',
         windowRecess: '#0e1722', windowGlint: '#ffe0a2',
```
