const test = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createStaticServer } = require('./helpers/static-server');

let server;
let browser;
let baseURL;

test.before(async () => {
  server = createStaticServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  baseURL = 'http://127.0.0.1:' + address.port;
  browser = await chromium.launch({ headless: true });
});

test.after(async () => {
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
});

async function openGamePage() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(baseURL + '/', { waitUntil: 'domcontentloaded' });
  await page.locator('#whereText').waitFor({ state: 'visible' });
  return { context, page, errors };
}

test('scene inspector previews seeded layouts and exports valid JSON', async () => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    acceptDownloads: true
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(baseURL + '/tools/scene-inspector.html', { waitUntil: 'domcontentloaded' });
  await page.locator('#layout-summary').waitFor({ state: 'visible' });
  await page.waitForFunction(() => Number(document.querySelector('#building-count').textContent) > 0);

  assert.equal(await page.locator('#validation-status').textContent(), ' VALIDATED');
  assert.equal(await page.locator('#screen').evaluate(canvas => canvas.width === 1024 && canvas.height === 1536), true);
  const hasRenderedPixels = await page.locator('#screen').evaluate(canvas => {
    const pixels = canvas.getContext('2d').getImageData(20, 20, 80, 80).data;
    return pixels.some((value, index) => index % 4 !== 3 && value > 0);
  });
  assert.equal(hasRenderedPixels, true, 'preview canvas should contain rendered world content');

  await page.locator('#seed').fill('browser-inspector-22');
  await page.waitForFunction(() => document.querySelector('#seed-display').textContent === 'BROWSER-INSPECTOR-22');

  await page.locator('#building-density').evaluate(element => {
    element.value = '0';
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('#prop-density').evaluate(element => {
    element.value = '0';
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
  assert.equal(await page.locator('#building-count').textContent(), '0');
  assert.equal(await page.locator('#prop-count').textContent(), '0');

  await page.locator('#building-density').evaluate(element => {
    element.value = '100';
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('#archetype').selectOption('medical-clinic');
  await page.waitForFunction(() => Number(document.querySelector('#building-count').textContent) > 0);
  const selectedArchetypes = await page.evaluate(async () => {
    const { createSceneInspectorLayout } = await import('/js/scene-inspector-data.js');
    return createSceneInspectorLayout({
      seed: 'browser-inspector-22', buildingDensity: 100, propDensity: 0, archetype: 'medical-clinic'
    }).generatedBuildings.map(building => building.archetype);
  });
  assert.ok(selectedArchetypes.length > 0);
  assert.ok(selectedArchetypes.every(id => id === 'medical-clinic'));

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click()
  ]);
  assert.match(download.suggestedFilename(), /^neon-ashes-browser-inspector-22\.json$/);
  assert.deepEqual(errors, [], 'inspector should load and render without uncaught errors');
  await context.close();
});

test('browser startup renders the field and produces no uncaught JavaScript errors', async () => {
  const { context, page, errors } = await openGamePage();
  await page.locator('#districtLabel').waitFor();
  assert.equal(await page.locator('#whereText').textContent(), 'FIELD');
  assert.match(await page.locator('#hpPill').textContent(), /^HP\s+\d+\/\d+$/);
  assert.equal(await page.locator('#joystick').evaluate(element => getComputedStyle(element).display), 'block');
  assert.equal(await page.locator('#screen').evaluate(canvas => canvas.width > 0 && canvas.height > 0), true);

  await page.waitForTimeout(100);
  assert.deepEqual(errors, [], 'browser startup should not throw');
  await context.close();
});

test('fullscreen viewport resizes keep the canvas aspect ratio aligned with the stage', async () => {
  const { context, page } = await openGamePage();

  async function assertCanvasFitsStage() {
    await page.waitForFunction(() => {
      const stage = document.querySelector('#stageWrap');
      const canvas = document.querySelector('#screen');
      if (!stage?.clientWidth || !stage?.clientHeight || !canvas) return false;
      const expectedHeight = Math.max(24 * 16 * 2, Math.round(stage.clientHeight / stage.clientWidth * canvas.width));
      return canvas.height === expectedHeight;
    });

    const geometry = await page.evaluate(() => {
      const stage = document.querySelector('#stageWrap');
      const canvas = document.querySelector('#screen');
      return {
        canvasHeight: canvas.height,
        canvasAspect: canvas.width / canvas.height,
        stageAspect: stage.clientWidth / stage.clientHeight
      };
    });

    assert.ok(
      Math.abs(geometry.canvasAspect - geometry.stageAspect) < 0.002,
      `canvas aspect ratio should match the stage after resizing (canvas: ${geometry.canvasAspect}, stage: ${geometry.stageAspect})`
    );
    return geometry;
  }

  const initial = await assertCanvasFitsStage();

  // Browser fullscreen/address-bar changes alter the available portrait viewport.
  await page.setViewportSize({ width: 390, height: 980 });
  const expanded = await assertCanvasFitsStage();
  assert.notEqual(expanded.canvasHeight, initial.canvasHeight, 'canvas backing height should follow the taller stage');

  await page.setViewportSize({ width: 412, height: 915 });
  const resized = await assertCanvasFitsStage();
  assert.notEqual(resized.canvasHeight, expanded.canvasHeight, 'canvas backing height should follow the resized stage');

  await context.close();
});

test('app-shell base colours are applied from the shared render palette', async () => {
  const { context, page } = await openGamePage();
  const values = await page.evaluate(async () => {
    const { PALETTE } = await import('/js/render-theme.js');
    const style = getComputedStyle(document.documentElement);
    return {
      palette: PALETTE.chrome,
      css: {
        bg: style.getPropertyValue('--chrome-bg').trim(),
        panel: style.getPropertyValue('--chrome-panel').trim(),
        panelRaised: style.getPropertyValue('--chrome-panel-raised').trim(),
        line: style.getPropertyValue('--chrome-line').trim(),
        muted: style.getPropertyValue('--chrome-muted').trim(),
        ink: style.getPropertyValue('--chrome-ink').trim(),
        cyan: style.getPropertyValue('--chrome-cyan').trim(),
        gold: style.getPropertyValue('--chrome-gold').trim(),
        red: style.getPropertyValue('--chrome-red').trim()
      },
      resolvedBackground: getComputedStyle(document.body).backgroundColor
    };
  });
  assert.deepEqual(values.css, values.palette, 'CSS tokens should match the shared palette');
  const hex = values.palette.bg.slice(1);
  const expectedBackground = 'rgb(' + [0, 2, 4].map(index => parseInt(hex.slice(index, index + 2), 16)).join(', ') + ')';
  assert.equal(values.resolvedBackground, expectedBackground);
  await context.close();
});



test('utilitarian saddle roofs use two planes, a horizontal ridge and a recessed low-profile vent', async () => {
  const { context, page } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ drawSaddleRoof, drawStreetComposition }, { ctx }, { PALETTE }] = await Promise.all([
      import('/js/draw-environment.js'),
      import('/js/config.js'),
      import('/js/render-theme.js')
    ]);
    const before={alpha:ctx.globalAlpha,composite:ctx.globalCompositeOperation};
    const sample=(x,y)=>Array.from(ctx.getImageData(Math.round(x*2),Math.round(y*2),1,1).data.slice(0,3)).join(',');
    ctx.save();
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,320,224);
    const shape=drawSaddleRoof(40,20,100,32,80,{ventX:105});
    const pixels={
      rear:sample(90,25),ridge:sample(90,32),front:sample(90,35),
      vent:sample(107,61),course:sample(90,44)
    };
    const colors=PALETTE.exterior.streetscape.houseRoof;
    ctx.clearRect(0,0,320,224);
    drawStreetComposition({streetScene:{facades:[{id:'roof-test',x:1,y:1,w:4,h:4,style:'residential'}]}});
    const facadePixels={
      rear:sample(48,25),
      ridge:sample(48,31),
      front:sample(48,35)
    };
    ctx.restore();
    return {pixels,facadePixels,colors,shape,before,after:{alpha:ctx.globalAlpha,composite:ctx.globalCompositeOperation}};
  });
  const rgb=hex=>hex.slice(1).match(/.{2}/g).map(value=>parseInt(value,16)).join(',');
  assert.equal(result.pixels.rear,rgb(result.colors.rear),'rear slope should be the narrow dark plane');
  assert.equal(result.pixels.ridge,rgb(result.colors.ridge),'ridge should be a continuous horizontal seam');
  assert.equal(result.pixels.front,rgb(result.colors.front),'front slope should be the broad visible plane');
  assert.equal(result.pixels.vent,rgb(result.colors.ventFace),'vent should be recessed into the front slope');
  assert.notEqual(result.pixels.course,result.pixels.front,'front plane should have subtle horizontal courses');
  assert.ok(result.shape.frontDepth>result.shape.rearDepth*3,'front slope should be substantially broader than rear slope');
  assert.equal(result.facadePixels.rear,rgb(result.colors.rear),'streetscape facade should use the same rear plane');
  assert.equal(result.facadePixels.ridge,rgb(result.colors.ridge),'streetscape facade should share the horizontal ridge');
  assert.equal(result.facadePixels.front,rgb(result.colors.front),'streetscape facade should share the broad front plane');
  assert.deepEqual(result.after,result.before,'roof renderer should restore canvas state');
  await context.close();
});


test('Floodline terrace houses add readable details while preserving the centred entrance and lit/dark distinction', async () => {
  const { context, page } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ drawTerraceHouse }, { ctx }, { PALETTE }] = await Promise.all([
      import('/js/draw-house.js'),
      import('/js/config.js'),
      import('/js/render-theme.js')
    ]);
    const S = PALETTE.exterior.streetscape;
    const H = S.houseDetails;
    const before = { alpha: ctx.globalAlpha, composite: ctx.globalCompositeOperation };
    const sample = (x, y) => Array.from(ctx.getImageData(Math.round(x * 2), Math.round(y * 2), 1, 1).data.slice(0, 3)).join(',');
    ctx.save();
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 320, 224);
    drawTerraceHouse(40, 40, true);
    const lit = {
      roofHighlight: sample(44, 34),
      chimneyTop: sample(53, 30),
      windowGlass: sample(54, 84),
      doorPanel: sample(80, 85),
      sign: sample(80, 74),
      acGrille: sample(51, 98),
      acPipe: sample(65, 98),
      mailbox: sample(96, 102),
      meterFace: sample(105, 103),
      bin: sample(106, 116),
      stairLeft: sample(72, 111),
      stairCentre: sample(80, 111),
      stairRight: sample(88, 111)
    };
    ctx.clearRect(0, 0, 320, 224);
    drawTerraceHouse(40, 40, false);
    const dark = {
      windowGlass: sample(54, 84),
      doorPanel: sample(80, 85),
      sign: sample(80, 74),
      bin: sample(106, 116),
      stairCentre: sample(80, 111)
    };
    ctx.restore();
    return {
      lit, dark,
      colors: {
        roofHighlight: H.roofHighlight, roofEdge: S.roofEdge, glassLit: S.glassLit, curtainDark: S.curtainDark,
        doorPanel: S.doorPanel, sign: H.signFace, acGrille: H.acGrille,
        acPipe: S.metal, mailbox: H.mailbox, meterFace: H.meterFace, bin: H.bin, step: S.step
      },
      before,
      after: { alpha: ctx.globalAlpha, composite: ctx.globalCompositeOperation }
    };
  });
  const rgb = hex => hex.slice(1).match(/.{2}/g).map(value => parseInt(value, 16)).join(',');
  assert.equal(result.lit.roofHighlight, rgb(result.colors.roofHighlight), 'shingle highlights should be visible');
  assert.equal(result.lit.chimneyTop, rgb(result.colors.roofEdge), 'chimneys should now be short stubs below the roof top edge');
  assert.ok(result.lit.windowGlass.split(',').every((channel, i) => Math.abs(Number(channel) - Number(rgb(result.colors.glassLit).split(',')[i])) <= 2), 'lit windows should retain warm glass after glow blending');
  assert.equal(result.dark.windowGlass, rgb(result.colors.curtainDark), 'closed windows should use opaque dark curtains');
  assert.notEqual(result.lit.windowGlass, result.dark.windowGlass, 'lit and dark homes must remain clearly distinct');
  assert.equal(result.lit.doorPanel, rgb(result.colors.doorPanel), 'door panels should be recessed and visible');
  assert.equal(result.lit.sign, rgb(result.colors.sign), 'the small sign should sit above the door');
  assert.equal(result.lit.acGrille, rgb(result.colors.acGrille), 'the AC unit should have a visible grille');
  assert.equal(result.lit.acPipe, rgb(result.colors.acPipe), 'the AC pipe should remain visible beside the unit');
  assert.equal(result.lit.mailbox, rgb(result.colors.mailbox), 'the mailbox should be present beside the entrance');
  assert.equal(result.lit.meterFace, rgb(result.colors.meterFace), 'the meter box should have a distinct face');
  assert.equal(result.lit.bin, rgb(result.colors.bin), 'the bins should be visible beside the house');
  assert.deepEqual(
    [result.lit.stairLeft, result.lit.stairCentre, result.lit.stairRight],
    [rgb(result.colors.step), rgb(result.colors.step), rgb(result.colors.step)],
    'the stair run should remain centred on the door'
  );
  assert.deepEqual(
    [result.dark.doorPanel, result.dark.sign, result.dark.bin, result.dark.stairCentre],
    [result.lit.doorPanel, result.lit.sign, result.lit.bin, result.lit.stairCentre],
    'the dark twin should share house geometry and exterior fittings'
  );
  assert.deepEqual(result.after, result.before, 'house rendering should restore canvas state');
  await context.close();
});

test('district appearance data uses named palette styles and valid render-profile tokens', async () => {
  const { context, page } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ DISTRICTS }, { PALETTE, MATERIALS, paletteColor }, { PROP_KINDS }, { BUILDING_ARCHETYPES, resolveBuildingArchetype }, { validateRoomVisuals }] = await Promise.all([
      import('/js/district-data.js'),
      import('/js/render-theme.js'),
      import('/js/draw-environment.js'),
      import('/js/environment-archetypes.js'),
      import('/js/draw-interiors.js')
    ]);
    const buildingStyles = Object.keys(PALETTE.exterior.buildings.styles);
    const mapBuildingStyles = Object.keys(PALETTE.screens.map.buildingStyles);
    const issues = [];
    for (const district of DISTRICTS) {
      for (const building of district.buildings || []) {
        if (!buildingStyles.includes(building.style)) issues.push('building:' + building.id + ':' + building.style);
        if (!mapBuildingStyles.includes(building.style)) issues.push('map:' + building.id + ':' + building.style);
        try {
          const archetype = resolveBuildingArchetype(building);
          if (!Object.prototype.hasOwnProperty.call(BUILDING_ARCHETYPES, archetype.id)) issues.push('archetype:' + building.id);
        } catch (error) {
          issues.push('archetype:' + building.id + ':' + error.message);
        }
      }
      for (const prop of district.props || []) {
        if (!PROP_KINDS.includes(prop.kind)) issues.push('prop:' + prop.kind);
      }
      for (const road of district.map?.roads || []) {
        if (!MATERIALS[road.material]) issues.push('road-material:' + road.material);
        if (![road.wetness,road.textureOpacity,road.lightResponse,road.seed].every(Number.isFinite)) issues.push('road-texture-values');
        if (road.wetness < 0 || road.wetness > 1) issues.push('road-wetness');
      }
      for (const building of district.buildings || []) {
        if (!building.room) continue;
        try { validateRoomVisuals(building.room); }
        catch (error) { issues.push('room-visual:' + building.id + ':' + error.message); }
        if (!MATERIALS[building.room.layout?.floorMaterial]) issues.push('room-floor-material:' + building.id);
        if (!building.room.rendering?.lighting?.enabled) issues.push('room-lighting:' + building.id);
        for (const light of building.room.rendering?.lighting?.lights || []) {
          if (!paletteColor(light.color)) issues.push('room-light-colour:' + building.id);
          if (![light.x,light.y,light.radius,light.intensity].every(Number.isFinite)) issues.push('room-light-values:' + building.id);
        }
      }
      const profile = district.rendering || {};
      if (profile.reflections?.enabled && !paletteColor(profile.reflections.color)) {
        issues.push('reflection-colour:' + profile.reflections.color);
      }
      if (profile.lighting?.enabled) {
        if (!paletteColor(profile.lighting.ambientColor)) issues.push('ambient-colour:' + profile.lighting.ambientColor);
        for (const light of profile.lighting.lights || []) {
          if (!paletteColor(light.color)) issues.push('light-colour:' + light.color);
          if (![light.x,light.y,light.radius,light.intensity].every(Number.isFinite)) issues.push('light-values');
          if (light.pulse !== undefined && (!Number.isFinite(light.pulse) || light.pulse < 0 || light.pulse > 0.3)) issues.push('light-pulse');
        }
      }
      if (profile.atmosphere?.enabled) {
        if (!paletteColor(profile.atmosphere.color) || !profile.atmosphere.color.startsWith('exterior.')) issues.push('atmosphere-colour:' + profile.atmosphere.color);
        if (profile.atmosphere.haze?.enabled && !paletteColor(profile.atmosphere.haze.color)) issues.push('haze-colour:' + profile.atmosphere.haze.color);
        for (const layer of profile.atmosphere.rainLayers || []) {
          if (!paletteColor(layer.color)) issues.push('rain-colour:' + layer.color);
          if (![layer.count,layer.speedX,layer.speedY,layer.opacity,layer.length,layer.slant,layer.seed].every(Number.isFinite)) issues.push('rain-layer-values');
        }
      }
    }
    return {districtCount:DISTRICTS.length,buildingStyles,buildingArchetypes:Object.keys(BUILDING_ARCHETYPES),propKinds:PROP_KINDS,issues};
  });
  assert.deepEqual(result.issues, []);
  assert.ok(result.districtCount > 0);
  assert.ok(result.buildingStyles.length >= 4);
  assert.ok(result.buildingArchetypes.length >= 4);
  assert.ok(result.propKinds.length >= 5);
  await context.close();
});

test('atmosphere effects add subtle haze, directional rain and road-aligned neon reflections', async () => {
  const { context, page, errors } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ drawAtmospherePass }, { drawWetLightReflection }, { drawRain }, { ctx }, { drawWorld }] = await Promise.all([
      import('/js/draw-lighting.js'),
      import('/js/draw-textures.js'),
      import('/js/draw-environment.js'),
      import('/js/config.js'),
      import('/js/draw-world.js')
    ]);
    ctx.clearRect(0, 0, 320, 224);
    const before = Array.from(ctx.getImageData(300, 360, 1, 1).data.slice(0, 3));
    const hazeRendered = drawAtmospherePass({
      width:320,height:224,hazeColor:'#42606b',hazeOpacity:0.12,horizon:0.4
    });
    const after = Array.from(ctx.getImageData(300, 360, 1, 1).data.slice(0, 3));
    const verticalReflectionCount = drawWetLightReflection(80, 90, 'vertical', '#5de8e4', {
      count:4,length:30,spread:8,opacity:0.14,seed:91
    });
    const horizontalReflectionCount = drawWetLightReflection(120, 110, 'horizontal', '#f3bf72', {
      count:3,length:24,spread:6,opacity:0.12,seed:92
    });
    const rainCount = drawRain({count:12,speedX:1.2,speedY:3,opacity:0.5,length:6,slant:2,seed:7});
    drawWorld();
    return {
      hazeRendered,
      hazeChangedPixels:before.join(',')!==after.join(','),
      verticalReflectionCount,
      horizontalReflectionCount,
      rainCount
    };
  });
  assert.equal(result.hazeRendered, true);
  assert.equal(result.hazeChangedPixels, true, 'haze should alter the lower atmospheric band');
  assert.equal(result.verticalReflectionCount, 4);
  assert.equal(result.horizontalReflectionCount, 3);
  assert.equal(result.rainCount, 12);
  assert.deepEqual(errors, [], 'all atmosphere and field passes should render without browser exceptions');
  await context.close();
});

test('Floodline rain is visible in portrait and moves calmly in two diagonal layers', async () => {
  const { context, page, errors } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{getCurrentDistrict},{drawWorld},{drawRain},{ctx},primitives,{PALETTE}] = await Promise.all([
      import('/js/districts.js'),import('/js/draw-world.js'),import('/js/draw-environment.js'),
      import('/js/config.js'),import('/js/draw-primitives.js'),import('/js/render-theme.js')
    ]);
    const layers=getCurrentDistrict().rendering.atmosphere.rainLayers;
    const renderRain=()=>layers.reduce((total,layer)=>total+drawRain({
      ...layer,color:layer.color.endsWith('rainFar')?PALETTE.exterior.weather.rainFar:PALETTE.exterior.weather.rainMid
    }),0);
    const snapshot=()=>{
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.setTransform(2,0,0,2,0,0);
      renderRain();
      return new Uint8ClampedArray(ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data);
    };
    drawWorld();
    ctx.save();
    const startFrame=primitives.frame,first=snapshot();
    for(let i=0;i<60;i++)primitives.advanceFrame();
    const second=snapshot();
    let visiblePixels=0,movedPixels=0;
    for(let i=0;i<first.length;i+=4){
      if(first[i+3]>12)visiblePixels++;
      if(first[i]!==second[i]||first[i+1]!==second[i+1]||first[i+2]!==second[i+2]||first[i+3]!==second[i+3])movedPixels++;
    }
    const frameDelta=primitives.frame-startFrame;
    ctx.restore();
    drawWorld();
    return {
      layers:layers.map(({count,speedX,speedY,opacity,length,slant,color})=>({count,speedX,speedY,opacity,length,slant,color})),
      totalCount:layers.reduce((total,layer)=>total+layer.count,0),visiblePixels,movedPixels,frameDelta
    };
  });
  assert.deepEqual(result.layers,[
    {count:32,speedX:0.10,speedY:0.30,opacity:0.25,length:5,slant:2,color:'exterior.weather.rainFar'},
    {count:22,speedX:0.16,speedY:0.48,opacity:0.36,length:7,slant:3,color:'exterior.weather.rainMid'}
  ]);
  assert.equal(result.totalCount,54,'rain should remain a light texture, not a dense curtain');
  assert.ok(result.visiblePixels>850,'thin streaks should remain visible in a still portrait frame');
  assert.ok(result.movedPixels>700,'the rain should visibly advance over 60 animation frames');
  assert.equal(result.frameDelta,60);
  assert.ok(result.layers.every(layer=>layer.speedX<=0.16&&layer.speedY<=0.48),
    'rain should move calmly between five-frame renders');
  assert.deepEqual(errors,[],'the rain layers and full field scene should render without browser errors');
  await context.close();
});

test('lighting skips offscreen lights and lit surfaces before clipping', async () => {
  const { context, page } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ drawLightingPass }, { ctx }] = await Promise.all([
      import('/js/draw-lighting.js'), import('/js/config.js')
    ]);
    const originalClip = ctx.clip;
    let clipCalls = 0;
    ctx.clip = function (...args) {
      clipCalls++;
      return originalClip.apply(ctx, args);
    };
    let visibleLights;
    try {
      visibleLights = drawLightingPass({
        width:320,height:180,
        lights:[
          {x:50,y:50,radius:30,color:'#5de8e4',intensity:0.7,haloOpacity:0},
          {x:500,y:500,radius:30,color:'#5de8e4',intensity:0.7,haloOpacity:0},
          {x:-35,y:100,radius:20,color:'#5de8e4',intensity:0.7,haloScale:2,haloOpacity:0.2}
        ],
        surfaces:[
          {x:38,y:38,width:20,height:20,material:'metal',wetness:0,response:1},
          {x:400,y:400,width:20,height:20,material:'metal',wetness:0,response:1},
          {x:150,y:100,width:20,height:20,material:'metal',wetness:0,response:1}
        ]
      });
    } finally {
      ctx.clip = originalClip;
    }
    return {visibleLights,clipCalls};
  });
  assert.equal(result.visibleLights,2,'only viewport-intersecting lights, including an overlapping halo, should render');
  assert.equal(result.clipCalls,1,'only the visible surface touched by a visible light should be clipped');
  await context.close();
});

test('animation clock uses elapsed seconds rather than request-frame counts', async () => {
  const { context, page } = await openGamePage();
  const result = await page.evaluate(async () => {
    const primitives = await import('/js/draw-primitives.js');
    const startFrame=primitives.frame;
    const startTime=primitives.animationTime;
    for(let i=0;i<60;i++)primitives.advanceFrame(1/60);
    const sixtyHz=primitives.animationTime-startTime;
    const secondStart=primitives.animationTime;
    for(let i=0;i<120;i++)primitives.advanceFrame(1/120);
    const oneTwentyHz=primitives.animationTime-secondStart;
    return {sixtyHz,oneTwentyHz,frameDelta:primitives.frame-startFrame};
  });
  assert.ok(Math.abs(result.sixtyHz-1)<1e-9,'60Hz updates should advance one second');
  assert.ok(Math.abs(result.oneTwentyHz-1)<1e-9,'120Hz updates should advance the same one second');
  assert.ok(Math.abs(result.sixtyHz-result.oneTwentyHz)<1e-9,'visual time should be independent of update frequency');
  assert.equal(result.frameDelta,180,'frame bookkeeping remains available independently');
  await context.close();
});

test('rain placement uses repeatable seeded hash scatter', async () => {
  const { context, page } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{drawRain},{ctx,W,H}] = await Promise.all([
      import('/js/draw-environment.js'),import('/js/config.js')
    ]);
    const snapshot = seed => {
      ctx.clearRect(0,0,W,H);
      const count=drawRain({
        count:80,seed,speedX:0,speedY:0,opacity:0.8,length:6,slant:2,color:'#5de8e4'
      });
      return {count,pixels:new Uint8ClampedArray(ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data)};
    };
    const first=snapshot(123);
    const repeated=snapshot(123);
    const different=snapshot(124);
    const sameSeedStable=first.pixels.every((value,index)=>value===repeated.pixels[index]);
    let differentSeedPixels=0;
    for(let i=0;i<first.pixels.length;i+=4){
      if(first.pixels[i]!==different.pixels[i]||
         first.pixels[i+1]!==different.pixels[i+1]||
         first.pixels[i+2]!==different.pixels[i+2]||
         first.pixels[i+3]!==different.pixels[i+3])differentSeedPixels++;
    }
    return {count:first.count,sameSeedStable,differentSeedPixels};
  });
  assert.equal(result.count,80);
  assert.equal(result.sameSeedStable,true,'a seed should reproduce the same streak layout');
  assert.ok(result.differentSeedPixels>100,'a different seed should produce a distinct scattered layout');
  await context.close();
});

test('Kira sprite has distinct facing views, signature colours and walk poses', async () => {
  const { context, page, errors } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ drawKira }, { ctx }, { PALETTE }] = await Promise.all([
      import('/js/draw-actors.js'),
      import('/js/config.js'),
      import('/js/render-theme.js')
    ]);
    const transform = ctx.getTransform();
    const scale = Math.max(1, Math.abs(transform.a));
    const clear = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.setTransform(transform);
    };
    const snapshot = (direction, walk) => {
      clear();
      drawKira(80, 80, direction, walk);
      const image = ctx.getImageData(60 * scale, 60 * scale, 40 * scale, 40 * scale).data;
      let hash = 2166136261;
      for (let i = 0; i < image.length; i++) hash = Math.imul(hash ^ image[i], 16777619);
      const countColour = hex => {
        const rgb = hex.slice(1).match(/.{2}/g).map(channel => parseInt(channel, 16));
        let count = 0;
        for (let i = 0; i < image.length; i += 4) {
          if (image[i] === rgb[0] && image[i + 1] === rgb[1] && image[i + 2] === rgb[2] && image[i + 3] > 0) count++;
        }
        return count;
      };
      return {
        hash: hash >>> 0,
        scarfPixels: countColour(PALETTE.actors.kira.scarf),
        hairAccentPixels: countColour(PALETTE.actors.kira.hairAccent)
      };
    };
    const views = [0, 1, 2, 3].map(direction => snapshot(direction, 0));
    const gait = [0, 1, 2, 3].map(walk => snapshot(2, walk));
    return { views, gait };
  });
  assert.equal(new Set(result.views.map(view => view.hash)).size, 4, 'each facing direction should produce a distinct sprite');
  assert.ok(result.views[2].scarfPixels > 0, 'the front view should retain Kira’s signature scarf');
  assert.ok(result.views[2].hairAccentPixels > 0, 'the front view should retain the cyan hair detail');
  assert.equal(new Set(result.gait.map(pose => pose.hash)).size, 4, 'the four-step walk cycle should have distinct poses');
  assert.deepEqual(errors, [], 'Kira sprite rendering should not throw browser exceptions');
  await context.close();
});

test('district records conform to the explicit area descriptor contract', async () => {
  const { context, page } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ DISTRICTS }, { validateDistrictDescriptor, DISTRICT_SCHEMA_VERSION }] = await Promise.all([
      import('/js/district-data.js'),
      import('/js/district-schema.js')
    ]);
    return {
      version: DISTRICT_SCHEMA_VERSION,
      districts: DISTRICTS.map(district => ({
        id: district.id,
        valid: validateDistrictDescriptor(district),
        collections: ['buildings','props','relays','hostiles','exits','milestones']
          .every(key => Array.isArray(district[key])),
        roads: Array.isArray(district.map.roads),
        world: district.world
      }))
    };
  });
  assert.equal(result.version, 1);
  assert.ok(result.districts.length > 0);
  assert.ok(result.districts.every(district => district.valid && district.collections && district.roads));
  assert.deepEqual(result.districts[0].world, {
    cols: 32,
    rows: 48,
    movementBounds: { x: 1, y: 1, width: 30, height: 46 }
  });
  await context.close();
});

test('loaded district layouts are connected and safe for seeded expansion', async () => {
  const { context, page } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ DISTRICTS, DISTRICT_GENERATION_PLANS }, { validateDistrictLayout, generateDistrictLayout }] = await Promise.all([
      import('/js/district-data.js'),
      import('/js/district-generation.js')
    ]);
    const district = DISTRICTS[0];
    const plan = DISTRICT_GENERATION_PLANS[district.id];
    const safety = validateDistrictLayout(district, { protectedRoutes: plan?.protectedRoutes || [] });
    const generated = generateDistrictLayout(district, { seed: 'browser-smoke-09' });
    return {
      safety,
      seed: generated.seedValue,
      generatedBuildingCount: district.buildings.filter(building => String(building.id).startsWith('generated:' + district.id + ':')).length,
      generatedPropCount: district.props.length - 6,
      buildingsBefore: district.buildings.length,
      buildingsAfter: generated.buildings.length,
      propsBefore: district.props.length,
      propsAfter: generated.props.length
    };
  });
  assert.equal(result.safety.valid, true, result.safety.issues.join('\\n'));
  assert.equal(result.buildingsAfter, result.buildingsBefore);
  assert.equal(result.propsAfter, result.propsBefore);
  assert.ok(result.safety.reachableTileCount > 900);
  assert.ok(result.generatedBuildingCount >= 8);
  assert.ok(result.generatedPropCount > 0);
  await context.close();
});

test('main tabs switch screens and continue rendering', async () => {
  const { context, page } = await openGamePage();
  for (const screen of ['map', 'crew', 'journal', 'field']) {
    await page.locator('#tabs button[data-screen="' + screen + '"]').click();
    assert.equal(await page.locator('#whereText').textContent(), screen.toUpperCase());
    assert.equal(await page.locator('#screen').evaluate(canvas => canvas.width > 0 && canvas.height > 0), true);
  }
  await context.close();
});

test('interact activates a relay and the progress survives a browser reload', async () => {
  const { context, page } = await openGamePage();
  await page.locator('#interact').click();
  await page.waitForFunction(() => document.querySelector('#statusText').textContent.includes('1/3 relays active'));

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('neon-ashes-save-v2')));
  assert.deepEqual(saved.districtProgress['floodline-09'].activeRelays, ['civic']);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('#relayPill').textContent === 'RELAYS 1/3');
  await context.close();
});

test('field movement can start combat and a real combat button resolves an action', async () => {
  const { context, page } = await openGamePage();
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#battleDock')).display !== 'none');

  const strike = page.locator('#battleOptions button[data-choice="strike"]');
  await strike.waitFor({ state: 'visible' });
  await strike.click();
  await page.waitForFunction(() => document.querySelector('#battleText').textContent.startsWith('Kira uses Strike'));
  assert.equal(await page.locator('#whereText').textContent(), 'BATTLE');
  await context.close();
});


test('enemy wind-up damages Kira and returns control to the player', async () => {
  const { context, page, errors } = await openGamePage();
  const consoleErrors = [];
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#battleDock')).display !== 'none');

  const initialHp = await page.evaluate(() => Number(document.querySelector('#hpPill').textContent.match(/[0-9]+/)?.[0]));
  await page.locator('#battleOptions button[data-choice="strike"]').click();
  await page.waitForFunction(() => document.querySelector('#battleText').textContent.startsWith('Kira uses Strike'));

  const startingFrame = await page.evaluate(async () => {
    const { frame } = await import('/js/draw-primitives.js');
    return frame;
  });
  // The first player action resolves in 1.6s, followed by the enemy wind-up and response.
  await page.waitForTimeout(5500);

  const diagnostic = await page.evaluate(async () => {
    const [{ battle }, { state }, { frame }] = await Promise.all([
      import('/js/battle.js'),
      import('/js/state.js'),
      import('/js/draw-primitives.js')
    ]);
    return {
      phase: battle?.phase ?? null,
      hp: state.hp,
      enemyHp: battle?.enemyHp ?? null,
      message: document.querySelector('#battleText').textContent,
      frame
    };
  });

  assert.ok(diagnostic.frame > startingFrame + 100,
    'the animation loop should keep advancing during combat; snapshot: ' + JSON.stringify(diagnostic));
  assert.ok(diagnostic.hp < initialHp,
    'the enemy should damage Kira after her first attack; snapshot: ' + JSON.stringify(diagnostic));
  assert.equal(diagnostic.phase, 'player',
    'combat should return to Kira after the enemy response; snapshot: ' + JSON.stringify(diagnostic));
  assert.equal(diagnostic.message, 'Kira is ready. Choose an action.');
  assert.deepEqual(errors, [], 'combat loop must not throw browser exceptions');
  assert.deepEqual(consoleErrors, [], 'combat loop must not log browser errors');
  await context.close();
});

test('render foundation modules load in-browser and restore canvas state after effects', async () => {
  const { context, page } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ drawLightingPass }, { drawSurfaceGrain, drawWetStreaks, drawMaterialSurface }, { ctx, W, H }] = await Promise.all([
      import('/js/draw-lighting.js'),
      import('/js/draw-textures.js'),
      import('/js/config.js')
    ]);

    ctx.save();
    ctx.globalAlpha = 0.37;
    ctx.globalCompositeOperation = 'source-over';
    const before = {
      alpha: ctx.globalAlpha,
      composite: ctx.globalCompositeOperation
    };

    const grainMarks = drawSurfaceGrain(12, 12, 100, 64, {
      seed: 19, spacing: 3, density: 0.5, opacity: 0.7
    });
    const streakMarks = drawWetStreaks(8, 18, 120, 48, {
      seed: 31, count: 10, opacity: 0.4
    });
    ctx.clearRect(0,0,W,H);
    const dryMarks = drawMaterialSurface(8,18,120,48,{
      material:'asphalt',seed:41,wetness:0,opacity:0.82
    });
    const dryPixels = Array.from(ctx.getImageData(16,36,240,96).data);
    ctx.clearRect(0,0,W,H);
    const dryRepeat = drawMaterialSurface(8,18,120,48,{
      material:'asphalt',seed:41,wetness:0,opacity:0.82
    });
    const repeatPixels = Array.from(ctx.getImageData(16,36,240,96).data);
    const wetMarks = drawMaterialSurface(8,82,120,42,{
      material:'asphalt',seed:42,wetness:0.72,opacity:0.82
    });
    const pixel=(x,y)=>Array.from(ctx.getImageData(Math.round(x*2),Math.round(y*2),1,1).data.slice(0,3));
    ctx.clearRect(0,0,W,H);
    drawLightingPass({
      width:W,height:H,ambientOpacity:0,
      lights:[{x:90,y:80,radius:40,color:'#5de8e4',intensity:0.7}]
    });
    const beforeSurface={inside:pixel(90,80),outside:pixel(116,80)};
    ctx.clearRect(0,0,W,H);
    const materialLightCount=drawLightingPass({
      width:W,height:H,ambientOpacity:0,
      lights:[{x:90,y:80,radius:40,color:'#5de8e4',intensity:0.7}],
      surfaces:[{x:80,y:65,width:28,height:30,material:'metal',wetness:0,response:1}]
    });
    const afterSurface={inside:pixel(90,80),outside:pixel(116,80)};
    const surfaceLighting={
      insideBoost:afterSurface.inside.some((value,index)=>value>beforeSurface.inside[index]),
      outsideUnchanged:afterSurface.outside.join(',')===beforeSurface.outside.join(',')
    };
    ctx.clearRect(0,0,W,H);
    const lightCount = drawLightingPass({
      width: W,
      height: H,
      ambientColor: '#070b14',
      ambientOpacity: 0.12,
      lights: [{ x: 84, y: 72, radius: 24, color: '#5de8e4', intensity: 0.7 }],
      vignetteOpacity: 0.15
    });

    const after = {
      alpha: ctx.globalAlpha,
      composite: ctx.globalCompositeOperation
    };
    ctx.restore();
    return {
      before,after,grainMarks,streakMarks,lightCount,
      dryMarks,dryRepeat,wetMarks,materialLightCount,surfaceLighting,
      deterministic:dryPixels.join(',')===repeatPixels.join(','),
      dryHasNoSheen:dryMarks.sheenMarks===0&&dryRepeat.sheenMarks===0
    };
  });

  assert.deepEqual(result.after, result.before, 'drawing helpers should restore global canvas state');
  assert.ok(result.grainMarks > 0, 'seeded grain should create repeatable surface marks');
  assert.equal(result.streakMarks, 10);
  assert.ok(result.dryMarks.grainMarks>0&&result.dryRepeat.grainMarks>0);
  assert.equal(result.dryHasNoSheen,true,'dry asphalt must remain matte');
  assert.ok(result.wetMarks.sheenMarks>0,'wetness may add material sheen');
  assert.equal(result.deterministic,true,'material grain must repeat for the same seed');
  assert.deepEqual(result.surfaceLighting,{insideBoost:true,outsideUnchanged:true},
    'material-specific lighting should remain clipped to its surface');
  assert.equal(result.materialLightCount,1);
  assert.equal(result.lightCount,1);
  await context.close();
});


test('Floodline residential street composes connected facades, pavement and junction details', async () => {
  const { context, page, errors } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ drawStreetComposition }, { getCurrentDistrict }] = await Promise.all([
      import('/js/draw-environment.js'), import('/js/districts.js')
    ]);
    const district = getCurrentDistrict();
    const composition = drawStreetComposition(district);
    return {
      composition,
      facadeIds: district.streetScene.facades.map(item => item.id),
      sidewalkIds: district.streetScene.sidewalks.map(item => item.id),
      crosswalk: district.streetScene.crossings[0],
      housePath: district.streetScene.paths[0],
      puddleRecords: district.streetScene.puddles || [],
      manholes: district.streetScene.manholes || [],
      hydrants: district.streetScene.hydrants || [],
      utilityPoles: district.streetScene.utilityPoles || [],
      utilityWires: district.streetScene.utilityWires || [],
      hazardStripes: district.streetScene.hazardStripes || [],
      vendingMachines: district.props.filter(prop => prop.kind === 'vendingMachine')
        .map(({x,y,accent}) => ({x,y,accent})),
      streetLightCount: district.rendering?.lighting?.lights?.length || 0,
      reflectionsEnabled: district.rendering?.reflections?.enabled === true,
      roadsAreDryAndMatte: district.map.roads.every(road =>
        road.material === 'asphalt' && road.wetness === 0 && road.lightResponse === 0
      )
    };
  });
  assert.deepEqual(result.composition, {facades:1,sidewalks:2,paths:2,crossings:1,puddles:0,drains:2,manholes:2,hydrants:1,utilityPoles:2,utilityWires:2,hazardStripes:2,lights:2});
  assert.deepEqual(result.puddleRecords, [], 'Floodline must not author any puddles');
  assert.equal(result.reflectionsEnabled,false,'Floodline road reflection pass must be disabled');
  assert.equal(result.roadsAreDryAndMatte,true,'all Floodline asphalt must remain dry and non-reflective');
  assert.deepEqual(result.facadeIds, ['twin-house']);
  assert.deepEqual(result.sidewalkIds, ['north-pavement', 'south-pavement']);
  assert.deepEqual(result.crosswalk, {x:14,y:34,w:4,h:2});
  assert.deepEqual(result.housePath, {x:3,y:30,w:1,h:2,lightResponse:0.8});
  assert.deepEqual(result.manholes, [
    {id:'west-manhole',x:6,y:34},
    {id:'east-manhole',x:21,y:34}
  ]);
  assert.deepEqual(result.hydrants, [{id:'east-hydrant',x:27,y:36}]);
  assert.deepEqual(result.utilityPoles, [
    {id:'west-utility-pole',x:2,y:46},
    {id:'east-utility-pole',x:29,y:46}
  ]);
  assert.deepEqual(result.utilityWires, [
    {id:'upper-utility-wire',from:'west-utility-pole',to:'east-utility-pole',slot:0,sag:12},
    {id:'lower-utility-wire',from:'west-utility-pole',to:'east-utility-pole',slot:1,sag:18}
  ]);
  assert.deepEqual(result.hazardStripes, [
    {id:'west-lower-hazard',x:4,y:41,w:2,h:1},
    {id:'east-lower-hazard',x:26,y:41,w:2,h:1}
  ]);
  assert.deepEqual(result.composition.paths, 2);
  assert.deepEqual(result.vendingMachines, [
    {x:20,y:6,accent:'neonCyan'},
    {x:23,y:6,accent:'neonMagenta'}
  ]);
  assert.equal(result.streetLightCount,13,'two vending glows and two cyan streetlamp pools should supplement the scene lighting');
  await page.evaluate(async () => (await import('/js/draw-world.js')).drawWorld());
  assert.deepEqual(errors, [], 'the full street scene must render without browser exceptions');
  await context.close();
});

test('streetscape manholes and hydrants render with their semantic palette ramps', async () => {
  const { context, page, errors } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{drawStreetComposition},{ctx},{PALETTE}] = await Promise.all([
      import('/js/draw-environment.js'),
      import('/js/config.js'),
      import('/js/render-theme.js')
    ]);
    const sample=(x,y)=>Array.from(ctx.getImageData(Math.round(x*2),Math.round(y*2),1,1).data.slice(0,3)).join(',');
    ctx.save();
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,320,224);
    const composition=drawStreetComposition({streetScene:{
      manholes:[{id:'test-manhole',x:1,y:1}],
      hydrants:[{id:'test-hydrant',x:3,y:1}]
    }});
    const pixels={
      manholeRim:sample(19,20),
      manholeFace:sample(21,21),
      hydrantBody:sample(56,25),
      hydrantHighlight:sample(52,19)
    };
    ctx.restore();
    const rgb=hex=>hex.slice(1).match(/.{2}/g).map(value=>parseInt(value,16)).join(',');
    return {
      composition,pixels,
      expected:{
        manholeRim:rgb(PALETTE.exterior.streetscape.manhole.rim),
        manholeFace:rgb(PALETTE.exterior.streetscape.manhole.face),
        hydrantBody:rgb(PALETTE.exterior.streetscape.hydrant.body),
        hydrantHighlight:rgb(PALETTE.exterior.streetscape.hydrant.highlight)
      }
    };
  });
  assert.deepEqual(result.composition,{
    facades:0,sidewalks:0,paths:0,crossings:0,puddles:0,drains:0,manholes:1,hydrants:1,utilityPoles:0,utilityWires:0,hazardStripes:0,lights:0
  });
  assert.deepEqual(result.pixels,result.expected,'fixture pixels should use the dedicated palette ramps');
  assert.deepEqual(errors,[],'street furniture should render without browser errors');
  await context.close();
});

test('utility poles, drooping wires and hazard stripes use the streetscape palette', async () => {
  const { context, page, errors } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{drawStreetComposition},{ctx},{PALETTE}] = await Promise.all([
      import('/js/draw-environment.js'),
      import('/js/config.js'),
      import('/js/render-theme.js')
    ]);
    const sample=(x,y)=>Array.from(ctx.getImageData(Math.round(x*2),Math.round(y*2),1,1).data.slice(0,3)).join(',');
    ctx.save();
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,320,224);
    const composition=drawStreetComposition({streetScene:{
      utilityPoles:[{id:'west-pole',x:1,y:6},{id:'east-pole',x:5,y:6}],
      utilityWires:[
        {id:'upper-wire',from:'west-pole',to:'east-pole',slot:0,sag:10},
        {id:'lower-wire',from:'west-pole',to:'east-pole',slot:1,sag:14}
      ],
      hazardStripes:[{id:'test-hazard',x:1,y:9,w:2,h:1}]
    }});
    const pixels={
      poleBody:sample(25,80),
      upperWire:sample(50,44),
      lowerWire:sample(62,61),
      hazardYellow:sample(19,150),
      hazardDark:sample(26,152)
    };
    ctx.restore();
    const rgb=hex=>hex.slice(1).match(/.{2}/g).map(value=>parseInt(value,16)).join(',');
    return {
      composition,pixels,
      expected:{
        poleBody:rgb(PALETTE.exterior.streetscape.utilityPole.body),
        upperWire:rgb(PALETTE.exterior.streetscape.utilityWire),
        lowerWire:rgb(PALETTE.exterior.streetscape.utilityWire),
        hazardYellow:rgb(PALETTE.exterior.streetscape.hazardStripe.yellow),
        hazardDark:rgb(PALETTE.exterior.streetscape.hazardStripe.dark)
      }
    };
  });
  assert.deepEqual(result.composition,{
    facades:0,sidewalks:0,paths:0,crossings:0,puddles:0,drains:0,manholes:0,hydrants:0,
    utilityPoles:2,utilityWires:2,hazardStripes:1,lights:0
  });
  assert.deepEqual(result.pixels,result.expected,'poles, cable spans and hazard markings should use their dedicated palette tokens');
  assert.deepEqual(errors,[],'the utility street furniture should render without browser errors');
  await context.close();
});

test('Floodline night lighting keeps warm windows, cyan ground pools and dry roads', async () => {
  const { context, page, errors } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ getCurrentDistrict }, { sceneLightingSurfaces, drawWorld }, { PALETTE }] = await Promise.all([
      import('/js/districts.js'),
      import('/js/draw-world.js'),
      import('/js/render-theme.js')
    ]);
    const district = getCurrentDistrict();
    const lighting = district.rendering.lighting;
    const surfaces = sceneLightingSurfaces(district, null, { offsetX:-60, offsetY:-260 }, false);
    drawWorld();
    return {
      background: PALETTE.exterior.background,
      ground: PALETTE.exterior.ground.base,
      warmWindow: PALETTE.exterior.streetscape.glassLit,
      warmLantern: PALETTE.exterior.streetscape.brass,
      kiraCoat: PALETTE.actors.kira.coat,
      kiraHairAccent: PALETTE.actors.kira.hairAccent,
      huskBody: PALETTE.actors.enemies.huskBody,
      hazeColor: PALETTE.exterior.weather.haze,
      hazeOpacity: district.rendering.atmosphere.haze.opacity,
      ambientOpacity: lighting.ambientOpacity,
      lampLights: lighting.lights.filter(light => light.source === 'streetlamp'),
      lawnPools: surfaces.filter(surface => surface.material === 'concrete'),
      pavingPools: surfaces.filter(surface => surface.material === 'pavement' && surface.response >= 0.8),
      roadSurfaces: surfaces.filter(surface => surface.material === 'asphalt'),
      reflectionsEnabled: district.rendering.reflections.enabled,
      roads: district.map.roads
    };
  });

  assert.equal(result.background, '#081323');
  assert.equal(result.ground, '#101d30');
  assert.equal(result.warmWindow, '#f2a94a', 'lit house windows must stay warm');
  assert.equal(result.warmLantern, '#ffd27a', 'the porch lantern must stay warm');
  assert.equal(result.kiraCoat, '#293a4b');
  assert.equal(result.kiraHairAccent, '#63ded7');
  assert.equal(result.huskBody, '#34444c', 'enemy sprites must retain a distinct palette');
  assert.equal(result.hazeColor, '#30465e');
  assert.equal(result.hazeOpacity, 0.05, 'haze should not wash out the night palette');
  assert.equal(result.ambientOpacity, 0.04);
  assert.equal(result.lampLights.length, 2, 'each streetlamp should contribute a local light');
  assert.ok(result.lampLights.every(light =>
    light.color === 'neonCyan' && light.radius === 48 && light.intensity === 0.22 && light.haloOpacity === 0
  ));
  assert.ok(result.lawnPools.length > 0, 'cyan light should be clipped to grass');
  assert.ok(result.pavingPools.length >= 4, 'cyan light should be clipped to paths and sidewalks');
  assert.ok(result.roadSurfaces.length > 0);
  assert.ok(result.roadSurfaces.every(surface => surface.response === 0 && surface.wetness === 0),
    'asphalt must not receive material light response or moisture');
  assert.ok(result.roads.every(road => road.lightResponse === 0 && road.wetness === 0));
  assert.equal(result.reflectionsEnabled, false);
  assert.deepEqual(errors, [], 'the night-lit field should render without browser exceptions');
  await context.close();
});

test('road markings follow their axes and paving/litter details are deterministic', async () => {
  const { context, page } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ drawGround, drawStreetComposition, drawProps }, { ctx, T, W, H }, { PALETTE }] = await Promise.all([
      import('/js/draw-environment.js'),
      import('/js/config.js'),
      import('/js/render-theme.js')
    ]);
    const rgb = hex => hex.slice(1).match(/.{2}/g).map(value => parseInt(value, 16));
    const sample = (x, y) => Array.from(
      ctx.getImageData(Math.round(x * 2), Math.round(y * 2), 1, 1).data.slice(0, 3)
    );
    ctx.save();
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, W, H);

    drawGround({
      world: { cols: 12, rows: 12 },
      map: { roads: [
        { x: 1, y: 0, w: 2, h: 12, axis: 'vertical' },
        { x: 4, y: 4, w: 8, h: 2, axis: 'horizontal' }
      ] }
    });
    const roadMark = rgb(PALETTE.exterior.ground.roadMark);
    const verticalMark = sample(32, 8);
    const verticalSide = sample(33, 8);
    const horizontalMark = sample(72, 80);
    const horizontalSide = sample(72, 81);

    ctx.clearRect(0, 0, W, H);
    const sidewalk = { x: 2, y: 2, w: 10, h: 2, roadEdge: 'south' };
    drawStreetComposition({
      buildings: [],
      streetScene: {
        sidewalks: [sidewalk], lawns: [], paths: [], facades: [],
        signs: [], crossings: [], drains: [], lights: []
      }
    });
    const curbColor = rgb(PALETTE.exterior.streetscape.curb);
    const jointColor = rgb(PALETTE.exterior.streetscape.pavingJoint);
    const curbY = sidewalk.y * T + sidewalk.h * T - 2;
    const curbCentre = sample(sidewalk.x * T + 8, curbY);
    const curbEnd = sample(sidewalk.x * T, curbY);
    let pavingJointPixels = 0;
    for (let y = sidewalk.y * T + 3; y < (sidewalk.y + sidewalk.h) * T - 3; y++) {
      for (let x = sidewalk.x * T + 1; x < (sidewalk.x + sidewalk.w) * T - 1; x++) {
        if (sample(x, y).every((value, index) => value === jointColor[index])) pavingJointPixels++;
      }
    }

    ctx.clearRect(0, 0, W, H);
    const litterDistrict = {
      props: [], world: { cols: 20, rows: 20 }, streetScene: { lawns: [] }
    };
    const checksum = pixels => {
      let value = 2166136261;
      for (let i = 0; i < pixels.length; i++) value = Math.imul(value ^ pixels[i], 16777619);
      return value >>> 0;
    };
    drawProps(litterDistrict);
    const first = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data;
    const firstChecksum = checksum(first);
    const detail = rgb(PALETTE.exterior.props.detail);
    let litterPixels = 0;
    for (let i = 0; i < first.length; i += 4) {
      if (first[i] === detail[0] && first[i + 1] === detail[1] && first[i + 2] === detail[2]) litterPixels++;
    }
    ctx.clearRect(0, 0, W, H);
    drawProps(litterDistrict);
    const second = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data;
    const secondChecksum = checksum(second);
    ctx.restore();

    return {
      roadMark: roadMark.join(','),
      verticalMark: verticalMark.join(','),
      verticalSide: verticalSide.join(','),
      horizontalMark: horizontalMark.join(','),
      horizontalSide: horizontalSide.join(','),
      curbColor: curbColor.join(','),
      curbCentre: curbCentre.join(','),
      curbEnd: curbEnd.join(','),
      pavingJointPixels, litterPixels,
      litterDeterministic: firstChecksum === secondChecksum
    };
  });

  assert.equal(result.verticalMark, result.roadMark, 'vertical-road dashes should be narrow and run north-south');
  assert.notEqual(result.verticalSide, result.roadMark, 'vertical-road dashes should not span the lane');
  assert.equal(result.horizontalMark, result.roadMark, 'horizontal-road dashes should run east-west');
  assert.notEqual(result.horizontalSide, result.roadMark, 'horizontal-road dashes should be one pixel high');
  assert.equal(result.curbCentre, result.curbColor, 'the kerb should retain a clear highlight');
  assert.notEqual(result.curbEnd, result.curbColor, 'the kerb should taper at its ends');
  assert.ok(result.pavingJointPixels > 242, 'the paving should contain extra broken crack marks');
  assert.ok(result.litterPixels > 0, 'hashed scatter should still draw street litter');
  assert.equal(result.litterDeterministic, true, 'street litter should repeat for the same world');
  await context.close();
});

test('Map tab masks the old side road wherever the lawn covers it', async () => {
  const { context, page } = await openGamePage();
  await page.locator('#tabs button[data-screen="map"]').click();
  const result = await page.evaluate(async () => {
    const [{ ctx, W, H }, { PALETTE }, { getCurrentDistrict }] = await Promise.all([
      import('/js/config.js'),
      import('/js/render-theme.js'),
      import('/js/districts.js')
    ]);
    const world = getCurrentDistrict().world;
    const sx = 250 / world.cols;
    const availableHeight = Math.max(60, H - 112);
    const sy = Math.min(9.5, availableHeight / world.rows);
    const mapHeight = world.rows * sy;
    const mapX = (W - world.cols * sx) / 2;
    const mapY = 43 + Math.max(0, (availableHeight - mapHeight) / 2);
    // Tile 5.5, 30.5 lies on the old vertical road, beneath the authored lawn.
    const x = mapX + 5.5 * sx;
    const y = mapY + 30.5 * sy;
    const actual = Array.from(ctx.getImageData(Math.round(x * 2), Math.round(y * 2), 1, 1).data.slice(0, 3));
    const expected = PALETTE.exterior.streetscape.lawn.slice(1).match(/.{2}/g).map(value => parseInt(value, 16));
    return { actual, expected };
  });
  assert.deepEqual(result.actual, result.expected, 'the map should show lawn, not road, beneath the old side-road footprint');
  await context.close();
});

test('Kiosk and Market Hall use dark building-kit shopfront and motel recipes with one neon sign each', async () => {
  const { context, page, errors } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ drawBuilding, drawStreetComposition, drawProps }, { getCurrentDistrict }, { ctx }, { PALETTE }, { BUILDING_RECIPES, drawBuildingKit }] = await Promise.all([
      import('/js/draw-environment.js'),
      import('/js/districts.js'),
      import('/js/config.js'),
      import('/js/render-theme.js'),
      import('/js/building-kit.js')
    ]);
    const district = getCurrentDistrict();
    const upperBuildings = district.buildings.filter(building => building.y === 2);
    const kiosk = upperBuildings.find(building => building.name === 'North Power Kiosk');
    const motel = upperBuildings.find(building => building.name === 'North Market Hall');
    const depot = upperBuildings.find(building => building.name === 'East Transit Depot');
    if (!kiosk || !motel || !depot) throw new Error('The fixed upper frontage buildings are missing');
    const shopRecipe = BUILDING_RECIPES.shopfront;
    const motelRecipe = BUILDING_RECIPES.motel;
    const sample = (x,y) => Array.from(ctx.getImageData(Math.round(x*2),Math.round(y*2),1,1).data.slice(0,3));
    const renderWindow = offsetX => {
      ctx.setTransform(2,0,0,2,0,0);
      ctx.clearRect(0,0,320,224);
      ctx.translate(-offsetX,0);
      drawStreetComposition(district);
      upperBuildings.forEach(building => drawBuilding(building));
      drawProps(district);
    };
    renderWindow(0);
    const shopLayout = drawBuildingKit(kiosk.x*16,kiosk.y*16,kiosk,shopRecipe);
    const motelLayout = drawBuildingKit(motel.x*16,motel.y*16,motel,motelRecipe);
    const shopSign = shopRecipe.frontage.neonSign;
    const motelSign = motelRecipe.frontage.neonSign;
    const shopDisplay = shopRecipe.frontage.displayWindow;
    const motelWindow = motelLayout.parts.windows.assemblies[0];
    const frontage = {
      shopNeonSign:sample(kiosk.x*16+shopSign.x,kiosk.y*16+shopSign.y),
      shopRemovedSecondSign:sample(kiosk.x*16+35,kiosk.y*16+35),
      motelNeonSign:sample(motel.x*16+motelSign.x,motel.y*16+motelSign.y),
      motelRemovedSecondSign:sample(motel.x*16+67,motel.y*16+23),
      motelUnlitWindow:sample(motel.x*16+motelWindow.originX+2,motel.y*16+motelLayout.parts.windows.y+6),
      kioskDisplayWindow:sample(kiosk.x*16+shopDisplay.x+3,kiosk.y*16+shopDisplay.y+3)
    };
    renderWindow(256);
    frontage.cyanMachine = sample(20*16+7-256,6*16+4);
    frontage.magentaMachine = sample(23*16+7-256,6*16+4);
    ctx.restore();
    return {
      frontage,
      expected:{
        cyan:PALETTE.neonCyan,
        magenta:PALETTE.neonMagenta,
        kioskDisplay:PALETTE.exterior.buildingKits.shopfront.displayGlass,
        motelCurtain:PALETTE.exterior.buildingKits.motel.curtainDark
      },
      recipes:{
        shop:{id:shopRecipe.id,parts:shopRecipe.parts,sign:shopRecipe.frontage.neonSign,signCount:Object.keys(shopRecipe.frontage).filter(key=>key==='neonSign').length},
        motel:{id:motelRecipe.id,parts:motelRecipe.parts,sign:motelRecipe.frontage.neonSign,signCount:Object.keys(motelRecipe.frontage).filter(key=>key==='neonSign').length}
      },
      archetypes:{shop:kiosk.archetype,motel:motel.archetype,shopRoom:!!kiosk.room,motelRoom:!!motel.room},
      buildings:upperBuildings.map(({id,x,y,w,h,archetype,access,door,room})=>({
        id,x,y,w,h,archetype,access,door:door.threshold,hasRoom:!!room
      })),
      vending:district.props.filter(prop=>prop.kind==='vendingMachine').map(({x,y,accent})=>({x,y,accent})),
      vendingLights:district.rendering.lighting.lights
        .filter(light=>(light.x===20*16+8&&light.y===6*16+8)||(light.x===23*16+8&&light.y===6*16+8))
        .map(({x,y,color})=>({x,y,color})),
      gapClutter:district.props.filter(prop=>prop.x>=14&&prop.x<=26&&prop.y<=5),
      shopLayout:{doorColumn:shopLayout.doorColumn,doorCenterX:shopLayout.doorCenterX,windowCount:shopLayout.parts.windows.assemblies.length},
      motelLayout:{doorColumn:motelLayout.doorColumn,doorCenterX:motelLayout.doorCenterX,windowCount:motelLayout.parts.windows.assemblies.length}
    };
  });
  const rgb=hex=>hex.slice(1).match(/.{2}/g).map(value=>parseInt(value,16));
  assert.deepEqual(result.frontage.shopNeonSign,rgb(result.expected.cyan),'the kiosk keeps one cyan OPEN sign');
  assert.deepEqual(result.frontage.motelNeonSign,rgb(result.expected.magenta),'the motel keeps one magenta MOTEL sign');
  assert.notDeepEqual(result.frontage.shopRemovedSecondSign,rgb(result.expected.magenta),'the kiosk no longer draws a second magenta sign');
  assert.notDeepEqual(result.frontage.motelRemovedSecondSign,rgb(result.expected.cyan),'the motel no longer draws a second cyan sign');
  assert.deepEqual(result.frontage.motelUnlitWindow,rgb(result.expected.motelCurtain),'the motel windows stay opaque and dark');
  assert.deepEqual(result.frontage.kioskDisplayWindow,rgb(result.expected.kioskDisplay),'the kiosk display glazing stays dark');
  assert.deepEqual(result.frontage.cyanMachine,rgb(result.expected.cyan),'the existing cyan vending machine is unchanged');
  assert.deepEqual(result.frontage.magentaMachine,rgb(result.expected.magenta),'the existing magenta vending machine is unchanged');
  assert.deepEqual(result.recipes.shop.parts,['roof','wall','windows','door','fittings','steps']);
  assert.deepEqual(result.recipes.motel.parts,['roof','wall','windows','door','fittings','steps']);
  assert.equal(result.recipes.shop.signCount,1);
  assert.equal(result.recipes.motel.signCount,1);
  assert.equal(result.archetypes.shop,'neon-shopfront');
  assert.equal(result.archetypes.motel,'neon-motel');
  assert.equal(result.archetypes.shopRoom,false);
  assert.equal(result.archetypes.motelRoom,false);
  assert.deepEqual(result.buildings,[
    {id:'generated:floodline-09:north-west-market',x:8,y:2,w:5,h:4,archetype:'neon-motel',access:'sealed',door:{x:10,y:6},hasRoom:false},
    {id:'generated:floodline-09:north-west-kiosk',x:1,y:2,w:3,h:4,archetype:'neon-shopfront',access:'sealed',door:{x:2,y:6},hasRoom:false},
    {id:'generated:floodline-09:north-east-depot',x:28,y:2,w:3,h:4,archetype:'floodline-street-house',access:'sealed',door:{x:28,y:6},hasRoom:false}
  ]);
  assert.equal(result.shopLayout.doorColumn,1);
  assert.equal(result.shopLayout.doorCenterX,24);
  assert.equal(result.motelLayout.doorColumn,2);
  assert.equal(result.motelLayout.doorCenterX,40);
  assert.deepEqual(result.vending,[
    {x:20,y:6,accent:'neonCyan'},
    {x:23,y:6,accent:'neonMagenta'}
  ]);
  assert.deepEqual(result.vendingLights,[
    {x:20*16+8,y:6*16+8,color:'neonCyan'},
    {x:23*16+8,y:6*16+8,color:'neonMagenta'}
  ]);
  assert.deepEqual(result.gapClutter,[],'the gap between the motel and depot stays free of random clutter');
  assert.deepEqual(errors,[],'the upper frontage buildings must render without browser exceptions');
  await context.close();
});

test('Floodline hero house draws its front windows without browser errors', async () => {
  const { context, page, errors } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ drawBuilding }, { buildings }, { state }] = await Promise.all([
      import('/js/draw-environment.js'),
      import('/js/districts.js'),
      import('/js/state.js')
    ]);
    const house = buildings.find(building => building.id === 2);
    if (!house) throw new Error('Floodline hero house is missing');
    drawBuilding(house, { player: { x: state.x, y: state.y } });
    return { archetype: house.archetype, entranceY: house.door.threshold.y };
  });

  assert.equal(result.archetype, 'floodline-street-house');
  assert.ok(Number.isSafeInteger(result.entranceY));
  assert.deepEqual(errors, [], 'the house must render without uncaught browser errors');
  await context.close();
});

test('field and interior scene passes preserve the caller canvas state', async () => {
  const { context, page } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ drawWorld }, { ctx }, { state }, { buildings }] = await Promise.all([
      import('/js/draw-world.js'),
      import('/js/config.js'),
      import('/js/state.js'),
      import('/js/districts.js')
    ]);

    const renderAndMeasure = () => {
      ctx.save();
      ctx.translate(3, 5);
      ctx.globalAlpha = 0.37;
      ctx.globalCompositeOperation = 'source-over';
      const transform = ctx.getTransform();
      const before = {
        alpha: ctx.globalAlpha,
        composite: ctx.globalCompositeOperation,
        transform: [transform.a, transform.b, transform.c, transform.d, transform.e, transform.f]
      };
      drawWorld();
      const afterTransform = ctx.getTransform();
      const after = {
        alpha: ctx.globalAlpha,
        composite: ctx.globalCompositeOperation,
        transform: [afterTransform.a, afterTransform.b, afterTransform.c, afterTransform.d, afterTransform.e, afterTransform.f]
      };
      ctx.restore();
      return { before, after };
    };

    const field = renderAndMeasure();
    const room = buildings.find(building => building.room);
    if (!room) throw new Error('No test room is configured');
    state.room = room.id;
    const interior = renderAndMeasure();
    state.room = null;
    return { field, interior };
  });

  assert.deepEqual(result.field.after, result.field.before, 'field passes should restore caller canvas state');
  assert.deepEqual(result.interior.after, result.interior.before, 'interior passes should restore caller canvas state');
  await context.close();
});

test('all data-defined room styles, layouts and furniture render independently', async () => {
  const { context, page } = await openGamePage();
  const result = await page.evaluate(async () => {
    const [{ drawWorld }, { state }, { buildings }, { ROOM_STYLE_IDS, ROOM_FURNITURE_KINDS, validateRoomVisuals }] = await Promise.all([
      import('/js/draw-world.js'),
      import('/js/state.js'),
      import('/js/districts.js'),
      import('/js/draw-interiors.js')
    ]);
    const rooms = buildings.filter(building => building.room);
    const rendered = [];
    for (const building of rooms) {
      if (!ROOM_STYLE_IDS.includes(building.room.style)) throw new Error('Unknown room style: ' + building.room.style);
      if (!building.room.furniture.every(item => ROOM_FURNITURE_KINDS.includes(item.kind))) throw new Error('Unknown furniture fixture');
      if (!validateRoomVisuals(building.room)) throw new Error('Room visual validation did not return true');
      state.room = building.id;
      drawWorld();
      rendered.push({ id:building.id, style:building.room.style, layout:building.room.layout, furniture:building.room.furniture.length });
    }
    let invalidStyleRejected = false;
    try { validateRoomVisuals({...rooms[0].room,style:'missing-style'}); }
    catch { invalidStyleRejected = true; }
    if (!invalidStyleRejected) throw new Error('Unknown room styles must be rejected');
    state.room = null;
    return rendered;
  });
  assert.equal(result.length, 4);
  assert.deepEqual(result.map(room => room.style), ['stationOffice','clinicWard','residentialFlat','recordsArchive']);
  assert.ok(result.every(room => room.furniture > 0));
  assert.notDeepEqual(result[0].layout, result[1].layout, 'clinic shell should have its own geometry');
  assert.notDeepEqual(result[1].layout, result[2].layout, 'residential shell should have its own geometry');
  assert.notDeepEqual(result[2].layout, result[3].layout, 'archive shell should have its own geometry');
  await context.close();
});

test('service-worker precache keeps the app startable after the browser goes offline', async () => {
  const { context, page } = await openGamePage();

  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    if (!registration.active) throw new Error('Service worker did not activate');
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);

  const cachedPaths = await page.evaluate(async () => {
    const cacheName = (await caches.keys()).find(name => name.startsWith('neon-ashes-'));
    if (!cacheName) throw new Error('Neon Ashes precache was not created');
    const cache = await caches.open(cacheName);
    return (await cache.keys()).map(request => new URL(request.url).pathname);
  });
  assert.ok(cachedPaths.includes('/js/initialize.js'), 'startup code should be in the offline precache');
  assert.ok(cachedPaths.includes('/js/main.js'), 'the application entry point should be in the offline precache');

  await context.setOffline(true);
  const offlineResponse = await page.reload({ waitUntil: 'domcontentloaded' });
  assert.ok(offlineResponse, 'offline navigation should receive a service-worker response');
  assert.equal(await offlineResponse.fromServiceWorker(), true, 'offline navigation should use the service worker');
  await page.locator('#districtLabel').waitFor();
  assert.equal(await page.locator('#whereText').textContent(), 'FIELD');
  await context.close();
});
