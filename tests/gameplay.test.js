const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame } = require('./helpers/game-harness');


test('field world dimensions and Floodline landmarks stay fixed across orientations', () => {
  const landscape = createGame({ portrait: false });
  const portrait = createGame({ portrait: true });

  const world = landscape.json("getCurrentDistrict().world");
  assert.deepEqual(world, {
    cols: 32,
    rows: 48,
    movementBounds: { x: 1, y: 1, width: 30, height: 46 }
  });
  assert.deepEqual(portrait.json("getCurrentDistrict().world"), world);
  assert.deepEqual(portrait.json("getCurrentDistrict().entry"), landscape.json("getCurrentDistrict().entry"));
  assert.deepEqual(
    portrait.json("buildings.map(({id,x,y})=>({id,x,y}))"),
    landscape.json("buildings.map(({id,x,y})=>({id,x,y}))")
  );
  assert.deepEqual(
    portrait.json("relaySpots.map(({id,x,y})=>({id,x,y}))"),
    landscape.json("relaySpots.map(({id,x,y})=>({id,x,y}))")
  );

  const bounds = landscape.json("getCurrentDistrict().world.movementBounds");
  assert.equal(landscape.read("solid(state.x,state.y)"), false);
  assert.equal(landscape.read("solid(" + (bounds.x - 1) + "," + bounds.y + ")"), true);
  assert.equal(landscape.read("solid(" + bounds.x + "," + (bounds.y + bounds.height) + ")"), true);
});


test('Floodline compiles a seeded city layout without replacing authored gameplay content', () => {
  const game = createGame();
  const district = game.json('getCurrentDistrict()');
  const plan = game.json("DISTRICT_GENERATION_PLANS['floodline-09']");
  const generated = district.buildings.filter(building =>
    String(building.id).startsWith('generated:floodline-09:')
  );

  assert.equal(plan.seed, 'FLOODLINE-EXPANSION-01');
  assert.equal(new Set(plan.buildingLots.map(lot => lot.id)).size, plan.buildingLots.length);
  assert.ok(generated.length >= 8, 'the fixed plan should create a substantial set of exterior shells');
  assert.ok(generated.every(building => !building.room), 'generated shells must not have unauthored interiors');
  assert.ok(district.props.length > 6, 'the fixed plan should add decorative street props');
  assert.deepEqual(
    district.buildings.filter(building => [0,1,2,3].includes(building.id))
      .map(building => ({id:building.id,lootId:building.room?.loot?.id})),
    [{id:0,lootId:'room0'},{id:1,lootId:'room1'},{id:2,lootId:'room2'},{id:3,lootId:'room3'}]
  );

  const safety = game.json(
    "validateDistrictLayout(getCurrentDistrict(),{protectedRoutes:DISTRICT_GENERATION_PLANS['floodline-09'].protectedRoutes})"
  );
  assert.equal(safety.valid, true, safety.issues.join('\\n'));
  assert.ok(safety.reachableTileCount > 900, 'the expanded district should remain broadly walkable');

  for (const prop of district.props.slice(6)) {
    assert.equal(district.map.roads.some(road =>
      prop.x >= road.x && prop.x < road.x + road.w &&
      prop.y >= road.y && prop.y < road.y + road.h
    ), false, 'generated props must stay off the road network');
  }
});


test('Records Annex enters from the south, awards its existing loot and exits to the south spawn',()=>{
 const game=createGame();
 const archive=game.json("buildings.find(building=>building.id===3)");
 assert.ok(archive);
 assert.equal(archive.w,5);
 assert.equal(archive.h,4);
 assert.equal(archive.door.threshold.x,archive.x+2);
 assert.equal(archive.door.threshold.y,archive.y+archive.h);
 assert.equal(archive.door.outsideSpawn.x,archive.door.threshold.x);
 assert.equal(archive.door.outsideSpawn.y,archive.door.threshold.y+1);
 assert.equal(game.read("solid("+archive.door.threshold.x+","+archive.door.threshold.y+")"),false);
 assert.equal(game.read("solid("+archive.door.outsideSpawn.x+","+archive.door.outsideSpawn.y+")"),false);
 assert.equal(archive.room.style,'recordsArchive');
 assert.equal(archive.room.encounter.enemy,'husk');
 assert.equal(archive.room.loot.id,'room3');

 game.run('state.cleared.push(3)');
 const initialCredits=game.read('state.credits');
 game.setPosition(archive.door.threshold.x,archive.door.threshold.y);
 game.run('interact()');
 assert.equal(game.read('state.room'),3);
 assert.deepEqual(game.json('({x:state.x,y:state.y})'),archive.door.insideSpawn);

 game.setPosition(archive.room.loot.x,archive.room.loot.y);
 game.run('interact()');
 assert.ok(game.read("state.looted.includes('room3')"));
 assert.equal(game.read('state.credits'),initialCredits+archive.room.loot.credits);
 assert.ok(game.read('state.journal.includes(' + JSON.stringify(archive.room.loot.journal) + ')'));

 game.setPosition(archive.door.insideExit.x,archive.door.insideExit.y);
 game.run('interact()');
 assert.equal(game.read('state.room'),null);
 assert.deepEqual(game.json('({x:state.x,y:state.y})'),archive.door.outsideSpawn);
});

test('generated exterior shells are sealed and explain that they cannot be entered', () => {
  const game = createGame();
  const shell = game.json("buildings.find(building => String(building.id).startsWith('generated:floodline-09:'))");

  assert.ok(shell, 'Floodline should contain generated exterior shells');
  assert.equal(shell.access, 'sealed');
  assert.equal(shell.room, undefined);

  game.setPosition(shell.door.threshold.x, shell.door.threshold.y);
  game.run('interact()');

  assert.equal(game.read('state.room'), null, 'a decorative shell must not create an interior');
  assert.equal(
    game.read("$('statusText').textContent"),
    'The entrance to ' + shell.name + ' is sealed.'
  );
});

test('legacy viewport-relative saves migrate once into stable world coordinates', () => {
  const cases = [
    { portrait: false, saved: { x: 10, y: 7, mapOffset: 0, rows: 14 } },
    // Older saves did not always persist mapOffset; infer it from their saved row count.
    { portrait: true, saved: { x: 10, y: 18, rows: 36 } }
  ];

  for (const { portrait, saved: position } of cases) {
    const game = createGame({ portrait, initialize: false });
    const legacy = {
      ...position,
      room: null,
      activeDistrictId: 'floodline-09',
      districtProgress: { 'floodline-09': { activeRelays: ['civic'] } },
      inventory: { medkit: 2, ether: 2, stim: 1 },
      hp: 20,
      maxHp: 24,
      mp: 8,
      maxMp: 8,
      credits: 42,
      chapter: 1,
      journal: [],
      crew: ['Vex', 'Morrow']
    };
    game.storage.set('neon-ashes-save-v2', JSON.stringify(legacy));

    game.run('load(); reconcileViewport();');
    assert.deepEqual(game.json("({x:state.x,y:state.y,version:state.worldSpaceVersion})"), {
      x: 16, y: 24, version: 1
    });
    assert.deepEqual(game.array("state.activeRelays"), ['civic']);

    const migrated = game.savedState();
    assert.deepEqual([migrated.x, migrated.y, migrated.worldSpaceVersion], [16, 24, 1]);
    assert.equal(Object.hasOwn(migrated, 'mapOffset'), false);

    // Running reconciliation again must not apply the old viewport offset twice.
    game.run('reconcileViewport();');
    assert.deepEqual(game.json("({x:state.x,y:state.y})"), { x: 16, y: 24 });
  }
});

test('event listeners run synchronously in registration order and can unsubscribe', () => {
  const game = createGame();
  const events = game.array(`(() => {
    const seen = [];
    const offFirst = onGameEvent(GAME_EVENTS.RELAY_ACTIVATED, event => seen.push('first:' + event.relayId));
    onGameEvent(GAME_EVENTS.RELAY_ACTIVATED, event => seen.push('second:' + event.relayId));
    emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED, { districtId:'floodline-09', relayId: 'civic' });
    offFirst();
    emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED, { districtId:'floodline-09', relayId: 'floodline' });
    return seen;
  })()`);

  assert.deepEqual(events, [
    'first:civic',
    'second:civic',
    'second:floodline'
  ]);
  assert.deepEqual(game.array('state.activeRelays'), ['civic', 'floodline']);
  assert.throws(() => game.run("emitGameEvent('unknownEvent', {})"), /Unknown game event/);
});

test('combat reports enemy defeat as an event with a stable payload', () => {
  const game = createGame();
  game.run("globalThis.defeatEvents = []; onGameEvent(GAME_EVENTS.ENEMY_DEFEATED, event => defeatEvents.push(event))");
  game.run("startBattle({name:'Event Warden', hp:10, reward:17, room:0, hostileId:'floodline-scout', boss:true, districtExitId:'warden-gate'})");
  game.run('finishBattle(true)');

  assert.deepEqual(game.json('defeatEvents[0]'), {
    districtId: 'floodline-09',
    enemyName: 'Event Warden',
    reward: 17,
    roomId: 0,
    hostileId: 'floodline-scout',
    isBoss: true,
    districtExitId: 'warden-gate'
  });
  assert.equal(game.read('state.credits'), 29);
  assert.deepEqual(game.array('state.cleared'), [0]);
  assert.deepEqual(game.array('state.defeatedHostiles'), ['floodline-scout']);
  assert.equal(game.read('state.chapter'), 3);
  assert.equal(game.read("state.journal.some(entry => entry.includes('Event Warden defeated'))"), true);
});

test('world content uses unique IDs and valid enemy references', () => {
  const game = createGame();
  const buildingIds = game.array('buildings.map(building => building.id)');
  const relayIds = game.array('relaySpots.map(relay => relay.id)');
  const hostileIds = game.array('HOSTILES.map(hostile => hostile.id)');
  const lootIds = game.array('buildings.map(building => building.room?.loot?.id).filter(Boolean)');

  for (const ids of [buildingIds, relayIds, hostileIds, lootIds]) {
    assert.equal(new Set(ids).size, ids.length, 'content IDs must be unique');
  }

  assert.equal(game.read('buildings.every(building => !building.room?.encounter || ENEMIES[building.room.encounter.enemy])'), true);
  assert.equal(game.read('HOSTILES.every(hostile => ENEMIES[hostile.enemy])'), true);
  assert.equal(game.read('DISTRICTS.length > 0'), true);
  assert.equal(game.read("new Set(DISTRICTS.map(district => district.id)).size === DISTRICTS.length"), true);
  assert.equal(game.read("DISTRICTS.every(district => new Set(district.buildings.map(item => item.id)).size === district.buildings.length)"), true);
  assert.equal(game.read("DISTRICTS.every(district => new Set(district.relays.map(item => item.id)).size === district.relays.length)"), true);
  assert.equal(game.read("DISTRICTS.every(district => new Set(district.hostiles.map(item => item.id)).size === district.hostiles.length && district.hostiles.every(item => ENEMIES[item.enemy]))"), true);
  assert.equal(game.read("DISTRICTS.every(district => new Set(district.buildings.map(item => item.room?.loot?.id).filter(Boolean)).size === district.buildings.map(item => item.room?.loot?.id).filter(Boolean).length)"), true);
  assert.equal(game.read("DISTRICTS.every(district => new Set(district.milestones.map(item => item.id)).size === district.milestones.length && district.milestones.every(item => Object.values(GAME_EVENTS).includes(item.event)))"), true);
  assert.equal(game.read("DISTRICTS.every(district => district.buildings.every(building => !building.room?.encounter || !!ENEMIES[building.room.encounter.enemy]))"), true);
  assert.equal(game.read("DISTRICTS.every(district => (district.exits||[]).every(exit => !!exit.position && !!exit.trigger))"), true);
  const questIds = game.array('QUESTS.map(quest => quest.id)');
  assert.equal(new Set(questIds).size, questIds.length, 'quest IDs must be globally unique');
  assert.equal(game.read('QUESTS.every(quest => quest.requires.every(id => QUESTS.some(other => other.id === id)))'), true,
    'quest prerequisites must reference existing quests');
  assert.equal(game.read('QUESTS.every(quest => new Set(quest.objectives.map(objective => objective.id)).size === quest.objectives.length)'), true,
    'objective IDs must be unique within each quest');
  assert.equal(game.read('QUESTS.every(quest => quest.objectives.every(objective => Object.values(GAME_EVENTS).includes(objective.event) && Number.isFinite(Number(objective.target)) && Number(objective.target) > 0))'), true,
    'quest objectives must use declared events and positive numeric targets');
  assert.equal(game.read("QUESTS.every(quest => quest.rewards.every(reward => ['credits','item'].includes(reward.type) && Number.isFinite(Number(reward.amount))))"), true,
    'quest rewards must use supported types and finite amounts');
  assert.equal(game.read("QUESTS.every(quest => quest.rewards.every(reward => reward.type !== 'item' || itemCatalog.some(item => item.id === reward.itemId)))"), true,
    'quest item rewards must reference known items');
  assert.equal(game.read("DISTRICTS.every(district => (district.exits||[]).every(exit => !exit.destinationDistrictId || !!getDistrictById(exit.destinationDistrictId)) && (district.exits||[]).every(exit => !exit.completionMilestoneId || district.milestones.some(milestone => milestone.id===exit.completionMilestoneId)))"), true);
});

test('relay activation is ID-based, idempotent, and opens the gate after the final relay', () => {
  const game = createGame();
  const relays = game.json('relaySpots');
  game.run("globalThis.relayEvents = []; onGameEvent(GAME_EVENTS.RELAY_ACTIVATED, event => relayEvents.push(event.relayId))");

  for (const relay of relays.slice(0, 2)) {
    game.setPosition(relay.x - 1, relay.y);
    game.run('interact()');
    assert.equal(game.read('relayCount()'), relays.indexOf(relay) + 1);
    assert.deepEqual(game.array('relayEvents'), relays.slice(0, relays.indexOf(relay) + 1).map(item => item.id));
  }

  const firstRelay = relays[0];
  game.setPosition(firstRelay.x - 1, firstRelay.y);
  const journalLength = game.read('state.journal.length');
  game.run('interact()');
  assert.equal(game.array('state.activeRelays').length, 2, 'repeat interaction must not duplicate relay progress');
  assert.equal(game.read('state.journal.length'), journalLength, 'repeat interaction must not duplicate journal entries');

  const finalRelay = relays[2];
  game.setPosition(finalRelay.x - 1, finalRelay.y);
  game.run('interact()');

  assert.equal(game.read('allRelaysActive()'), true);
  assert.equal(game.read('screen'), 'event');
  assert.equal(game.read('state.chapter'), 2);
  assert.deepEqual(game.array('state.activeRelays'), relays.map(relay => relay.id));
  assert.deepEqual(game.array('relayEvents'), relays.map(relay => relay.id));
  assert.equal(game.dialogs.some(dialog => dialog[0] === 'WARDEN RESPONSE'), true);
  assert.deepEqual(game.savedState().districtProgress['floodline-09'].activeRelays, relays.map(relay => relay.id));
});

test('a roaming hostile starts combat and its defeated instance persists by ID', () => {
  const game = createGame();
  const hostile = game.json('HOSTILES[0]');
  const enemy = game.json('ENEMIES[HOSTILES[0].enemy]');

  game.setPosition(hostile.x - 2, hostile.y);
  game.run('checkHostiles()');

  assert.equal(game.read('screen'), 'battle');
  assert.equal(game.read('battle.enemy.name'), enemy.name);
  assert.equal(game.read('battle.enemy.hostileId'), hostile.id);

  game.run('finishBattle(true)');
  assert.equal(game.read('screen'), 'field');
  assert.equal(game.read('state.credits'), 12 + hostile.reward);
  assert.deepEqual(game.array('state.defeatedHostiles'), [hostile.id]);

  game.run('load()');
  assert.deepEqual(game.array('state.defeatedHostiles'), [hostile.id]);
  game.run('checkHostiles()');
  assert.equal(game.read('battle'), null, 'a defeated hostile must not trigger again');
});

test('room entry, encounter clearing, loot collection and exit use configured IDs', () => {
  const game = createGame();
  const building = game.json('buildings.find(building => building.id === 0)');
  const loot = building.room.loot;
  assert.equal(building.archetype, 'rail-station');
  assert.equal(building.exteriorLabel, 'STATION');
  assert.equal(building.mapLabel, 'STATION');
  assert.equal(building.door.threshold.y, building.y + building.h, 'Station entrance remains south-facing');
  assert.equal(building.door.outsideSpawn.y, building.y + building.h + 1, 'Station approach remains south of the doorway');
  game.run("globalThis.lootEvents = []; onGameEvent(GAME_EVENTS.ROOM_LOOT_COLLECTED, event => lootEvents.push(event.lootId))");

  game.setPosition(building.door.threshold.x, building.door.threshold.y + 1);
  game.run('interact()');

  assert.equal(game.read('state.room'), building.id);
  assert.equal(game.read('battle.enemy.room'), building.id);
  assert.equal(game.read('battle.enemy.reward'), building.room.encounter.reward);

  game.run('finishBattle(true)');
  assert.deepEqual(game.array('state.cleared'), [building.id]);

  game.setPosition(loot.x, loot.y);
  const creditsBeforeLoot = game.read('state.credits');
  game.run('interact()');
  assert.equal(game.read('state.credits'), creditsBeforeLoot + loot.credits);
  assert.deepEqual(game.array('state.looted'), [loot.id]);
  assert.deepEqual(game.array('lootEvents'), [loot.id]);

  game.run('interact()');
  assert.equal(game.read('state.credits'), creditsBeforeLoot + loot.credits, 'a collected crate must not pay out twice');

  game.setPosition(building.door.insideExit.x, building.door.insideExit.y - 1);
  game.run('interact()');
  assert.equal(game.read('state.room'), null);
  assert.equal(game.read('state.x'), building.door.outsideSpawn.x);
  assert.equal(game.read('state.y'), building.door.outsideSpawn.y);

  game.run('load()');
  assert.deepEqual(game.array('state.cleared'), [building.id]);
  assert.deepEqual(game.array('state.looted'), [loot.id]);
});

test('save loading filters stale IDs, deduplicates progress and clamps invalid values', () => {
  const game = createGame();
  game.storage.set('neon-ashes-save-v2', JSON.stringify({
    activeDistrictId:'floodline-09',
    districtProgress:{'floodline-09':{activeRelays:['civic','missing','civic'],defeatedHostiles:['market-husk','missing'],cleared:[0,999,0],looted:['room0','unknown','room0']}},
    inventory: [1, 2],
    maxHp: 30,
    maxMp: 6,
    hp: 100,
    mp: -5,
    x: 999,
    y: -5,
    credits: -10,
    chapter: -1,
    room: 999
  }));

  game.run('load()');

  assert.deepEqual(game.array('state.activeRelays'), ['civic']);
  assert.deepEqual(game.array('state.defeatedHostiles'), ['market-husk']);
  assert.deepEqual(game.array('state.cleared'), [0]);
  assert.deepEqual(game.array('state.looted'), ['room0']);
  assert.deepEqual(game.json('state.inventory'), { medkit: 2, ether: 2, stim: 1 });
  assert.equal(game.read('state.hp'), 30);
  assert.equal(game.read('state.maxHp'), 30);
  assert.equal(game.read('state.mp'), 0);
  assert.equal(game.read('state.x'), 18);
  assert.equal(game.read('state.y'), 1);
  assert.equal(game.read('state.credits'), 0);
  assert.equal(game.read('state.chapter'), 1);
  assert.equal(game.read('state.room'), null);
});

test('Signal Pulse spends MP, damages the target and weakens its next attack', () => {
  const game = createGame();
  game.run("startBattle({name:'Training Husk', kind:'husk', hp:23, attack:8})");
  game.run("battleMove('spell', 'pulse')");

  assert.equal(game.read('state.mp'), 5);
  assert.equal(game.read('battle.enemyHp'), 8);
  assert.equal(game.read('battle.weaken'), true);
  assert.equal(game.read('battle.phase'), 'playerResult');

  game.run('resolveEnemyAttack()');
  assert.equal(game.read('state.hp'), 19, 'weakening reduces the 8-damage attack to 5');
  assert.equal(game.read('battle.weaken'), false);
});

test('Static Veil halves the next incoming attack and is consumed', () => {
  const game = createGame();
  game.run("startBattle({name:'Training Husk', kind:'husk', hp:23, attack:8})");
  game.run("battleMove('spell', 'veil')");

  assert.equal(game.read('state.mp'), 6);
  assert.equal(game.read('battle.guard'), true);

  game.run('resolveEnemyAttack()');
  assert.equal(game.read('state.hp'), 20, 'guard halves 8 damage to 4');
  assert.equal(game.read('battle.guard'), false);
});

test('a lethal player attack awards the configured reward and ends combat', () => {
  const game = createGame();
  game.run('Math.random = () => 0');
  game.run("startBattle({name:'Training Drone', kind:'scout', hp:5, attack:2, reward:9})");
  game.run("battleMove('attack', 'strike')");

  assert.equal(game.read('battle.enemyHp'), 0);
  game.run('battle.phaseStarted = Date.now() - 2000; updateBattleClock()');

  assert.equal(game.read('battle'), null);
  assert.equal(game.read('screen'), 'field');
  assert.equal(game.read('state.credits'), 21);
  assert.equal(game.read('state.journal.some(entry => entry.includes(\'Training Drone defeated\'))'), true);
});

test('combat defeat extracts Kira and restores the minimum recovery health', () => {
  const game = createGame();
  game.run("state.room = 1; state.hp = 1; startBattle({name:'Overwhelming Hostile', hp:99, attack:99})");
  game.run('finishBattle(false)');

  assert.equal(game.read('battle'), null);
  assert.equal(game.read('screen'), 'field');
  assert.equal(game.read('state.room'), null);
  assert.equal(game.read('state.hp'), 13);
  assert.equal(game.read('state.x'), 16);
  assert.equal(game.read('state.y'), 24);
});

test('field consumables and rest update resources without allowing invalid use', () => {
  const game = createGame();
  game.run("state.hp = 10; useFieldItem('medkit')");
  assert.equal(game.read('state.hp'), 24);
  assert.equal(game.read('state.inventory.medkit'), 1);

  game.run("state.mp = 0; useFieldItem('ether')");
  assert.equal(game.read('state.mp'), 5);
  assert.equal(game.read('state.inventory.ether'), 1);

  game.run("useFieldItem('stim')");
  assert.equal(game.read('state.inventory.stim'), 1, 'combat-only item must not be consumed in the field');

  game.run('state.hp = 10; state.mp = 2; state.credits = 8; rest()');
  assert.equal(game.read('state.hp'), 20);
  assert.equal(game.read('state.mp'), 6, 'rest restores up to 4 MP');
  assert.equal(game.read('state.credits'), 3);

  game.run('rest()');
  assert.equal(game.read('state.hp'), 20, 'rest must not be available without 5 credits');
  assert.equal(game.read('state.mp'), 6);
  assert.equal(game.read('state.credits'), 3);
});

test('Rest is available for MP alone, restores up to 4 MP and stays disabled at full resources', () => {
  const game = createGame();
  game.run('state.hp = state.maxHp; state.mp = 2; state.credits = 5; openFieldMenu()');

  let choices = game.dialogs.at(-1)[3];
  const mpOnlyRest = choices.find(choice => choice.label === 'REST // 5 CREDITS');
  assert.equal(mpOnlyRest.disabled, false, 'MP below maximum should make Rest available');
  assert.equal(mpOnlyRest.description, 'Restore up to 10 HP and 4 MP for 5 credits.');

  mpOnlyRest.action();
  assert.equal(game.read('state.hp'), 24, 'full HP should remain unchanged');
  assert.equal(game.read('state.mp'), 6);
  assert.equal(game.read('state.credits'), 0);

  game.run('state.mp = state.maxMp; state.credits = 5; openFieldMenu()');
  choices = game.dialogs.at(-1)[3];
  const fullRest = choices.find(choice => choice.label === 'REST // 5 CREDITS');
  assert.equal(fullRest.disabled, true, 'Rest should be disabled when both resources are full');

  game.run('rest()');
  assert.equal(game.read('state.credits'), 5, 'direct calls must not charge for a no-op Rest');
  assert.equal(game.read('state.hp'), 24);
  assert.equal(game.read('state.mp'), 8);
});

test('battle items and Mend are unavailable at full resources and never spend them', () => {
  const game = createGame();
  game.run("state.hp = state.maxHp; state.mp = state.maxMp;");
  game.run("useFieldItem('medkit'); useFieldItem('ether');");

  assert.deepEqual(game.json("({hp:state.hp,mp:state.mp,inventory:{...state.inventory}})"), {
    hp: 24, mp: 8, inventory: { medkit: 2, ether: 2, stim: 1 }
  }, 'field items with no effect must not be consumed');

  game.run("startBattle({name:'Training Husk', kind:'husk', hp:23, attack:8})");
  game.run("setBattleCategory('item'); renderBattleMenu();");
  const itemChoices = game.json(
    "document.getElementById('battleOptions').children.map(button=>({id:button.dataset.choice,disabled:button.disabled}))"
  );
  assert.equal(itemChoices.find(choice => choice.id === 'medkit').disabled, true);
  assert.equal(itemChoices.find(choice => choice.id === 'ether').disabled, true);
  assert.equal(itemChoices.find(choice => choice.id === 'stim').disabled, false);

  game.run("battleMove('item','medkit'); battleMove('item','ether');");
  assert.deepEqual(game.json("({hp:state.hp,mp:state.mp,inventory:{...state.inventory}})"), {
    hp: 24, mp: 8, inventory: { medkit: 2, ether: 2, stim: 1 }
  }, 'calling an unavailable item directly must not consume it');

  game.run("setBattleCategory('spell'); renderBattleMenu();");
  const spellChoices = game.json(
    "document.getElementById('battleOptions').children.map(button=>({id:button.dataset.choice,disabled:button.disabled}))"
  );
  assert.equal(spellChoices.find(choice => choice.id === 'mend').disabled, true);
  assert.equal(spellChoices.find(choice => choice.id === 'pulse').disabled, false);

  game.run("battleMove('spell','mend');");
  assert.equal(game.read('state.hp'), 24);
  assert.equal(game.read('state.mp'), 8, 'Mend must not spend MP when Kira is already at full HP');
});

test('New Game requires a second in-page confirmation before replacing the save', () => {
  const game = createGame();
  game.run("state.hp=9; state.mp=2; state.credits=99; state.inventory.medkit=0; state.activeRelays=['civic']; save(); openFieldMenu();");
  const originalSave = game.savedState();

  const fieldChoices = game.dialogs.at(-1)[3];
  const newGameChoice = fieldChoices.find(choice => choice.label === 'NEW GAME');
  assert.ok(newGameChoice, 'the field menu should offer NEW GAME');
  newGameChoice.action();

  assert.equal(game.dialogs.at(-1)[1], 'CONFIRM NEW GAME');
  assert.deepEqual(game.savedState(), originalSave, 'opening the confirmation must not clear the save');

  game.dialogs.at(-1)[3].find(choice => choice.label === 'CANCEL').action();
  assert.deepEqual(game.savedState(), originalSave, 'cancelling must preserve the save');

  game.run('openFieldMenu()');
  game.dialogs.at(-1)[3].find(choice => choice.label === 'NEW GAME').action();
  game.dialogs.at(-1)[3].find(choice => choice.label === 'START NEW GAME').action();

  assert.equal(game.read('screen'), 'field');
  assert.equal(game.read('state.hp'), 24);
  assert.equal(game.read('state.maxHp'), 24);
  assert.equal(game.read('state.mp'), 8);
  assert.equal(game.read('state.maxMp'), 8);
  assert.equal(game.read('state.credits'), 12);
  assert.deepEqual(game.json('state.inventory'), { medkit: 2, ether: 2, stim: 1 });
  assert.deepEqual(game.array('state.activeRelays'), []);
  assert.deepEqual(game.array('state.completedDistricts'), []);
  assert.deepEqual(game.savedState().activeRelays, undefined, 'district progress should be stored in the new default save shape');
});

test('building footprints and world movement bounds block movement', () => {
  const game = createGame({ portrait: false });
  const building = game.json('buildings[0]');
  game.setPosition(building.x - 1, building.y + 1);
  game.run('move(1, 0)');
  assert.equal(game.read('state.x'), building.x - 1, 'movement must not pass into the station building');

  const bounds = game.json('getCurrentDistrict().world.movementBounds');
  game.setPosition(bounds.x, game.read('getCurrentDistrict().entry.y'));
  game.run('move(-1, 0)');
  assert.equal(game.read('state.x'), bounds.x, 'movement must not leave the playable world bounds');
});

test('portrait layout changes the viewport, not the district world coordinates', () => {
  const portrait = createGame({ portrait: true });
  const landscape = createGame({ portrait: false });
  assert.ok(portrait.read('rows') > 14);
  assert.equal(portrait.read('getCurrentDistrict().world.rows'), 48);
  assert.equal(portrait.read('getCurrentDistrict().world.rows'), landscape.read('getCurrentDistrict().world.rows'));
  assert.equal(portrait.read('relaySpots[0].y'), landscape.read('relaySpots[0].y'));
  assert.equal(portrait.read('buildings[0].door.threshold.y'), landscape.read('buildings[0].door.threshold.y'));
  assert.equal(portrait.read('buildings[0].door.insideSpawn.y'), portrait.read('rows - 4'));
});


test('quest progress is event-driven, ID-deduplicated, persisted and rewards are configurable', () => {
  const game = createGame();
  const relays = game.json('relaySpots');
  game.run("globalThis.questCompletions = []; onGameEvent(GAME_EVENTS.QUEST_COMPLETED, event => questCompletions.push(event.questId))");

  for (const relay of relays.slice(0, 2)) {
    game.run(`emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED, { districtId:'floodline-09', relayId: ${JSON.stringify(relay.id)} })`);
  }
  assert.equal(game.read("state.questProgress['relay-network']['synchronise-relays'].count"), 2);

  game.run('load()');
  assert.equal(game.read("state.questProgress['relay-network']['synchronise-relays'].count"), 2,
    'objective progress must survive a save reload');

  game.run(`emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED, { districtId:'floodline-09', relayId: ${JSON.stringify(relays[0].id)} })`);
  assert.equal(game.read("state.questProgress['relay-network']['synchronise-relays'].count"), 2,
    'the same relay ID must not count twice');

  game.run(`emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED, { districtId:'floodline-09', relayId: ${JSON.stringify(relays[2].id)} })`);
  assert.deepEqual(game.array('state.completedQuests'), ['relay-network']);
  assert.deepEqual(game.array('questCompletions'), ['relay-network']);
  assert.equal(game.read('state.credits'), 22, 'quest reward adds the configured credits');
  assert.equal(game.read('state.inventory.medkit'), 3, 'quest reward adds the configured item');
  assert.equal(game.read('getActiveQuest().id'), 'secure-floodline');
});

test('quest prerequisites, multiple objectives, event filters and completion rewards work together', () => {
  const game = createGame();
  const hostiles = game.json('HOSTILES');
  const loot = game.json('buildings.filter(building => building.room && building.room.loot).map(building => ({buildingId:building.id,...building.room.loot}))');
  const relays = game.json('relaySpots');

  // These facts can happen before the related quest unlocks; the quest system remembers them.
  for (const hostile of hostiles) {
    game.run(`emitGameEvent(GAME_EVENTS.ENEMY_DEFEATED, { districtId:'floodline-09', enemyName: 'Patrol', reward: 1, hostileId: ${JSON.stringify(hostile.id)}, isBoss: false })`);
  }
  game.run("emitGameEvent(GAME_EVENTS.ENEMY_DEFEATED, { districtId:'floodline-09', enemyName:'Untracked room enemy', roomId:0, isBoss:false })");
  assert.equal(game.read("state.questProgress['secure-floodline']['defeat-patrols'].count"), hostiles.length,
    'only configured roaming hostile IDs count');

  for (const cache of loot) {
    game.run(`state.room = ${cache.buildingId}; emitGameEvent(GAME_EVENTS.ROOM_LOOT_COLLECTED, { districtId:'floodline-09', buildingId: ${cache.buildingId}, lootId: ${JSON.stringify(cache.id)} })`);
  }
  assert.equal(game.read("state.questProgress['secure-floodline']['recover-caches'].count"), loot.length);
  assert.deepEqual(game.array('state.completedQuests'), [],
    'a quest with satisfied objectives still waits for its prerequisites');

  for (const relay of relays) {
    game.run(`emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED, { districtId:'floodline-09', relayId: ${JSON.stringify(relay.id)} })`);
  }
  assert.deepEqual(game.array('state.completedQuests'), ['relay-network', 'secure-floodline']);
  assert.equal(game.read('getActiveQuest().id'), 'warden-sentinel',
    'all configured objectives must be complete before the next quest unlocks');

  game.run("emitGameEvent(GAME_EVENTS.ENEMY_DEFEATED, { districtId:'floodline-09', enemyName: 'Ordinary enemy', isBoss: false })");
  assert.equal(game.read("state.questProgress['warden-sentinel']['defeat-sentinel'].count"), 0,
    'the boss objective must ignore ordinary enemy defeats');

  game.run("startBattle({name:'Warden Sentinel', hp:12, attack:5, reward:35, boss:true, districtExitId:'warden-gate'})");
  game.run('finishBattle(true)');
  assert.deepEqual(game.array('state.completedQuests'), ['relay-network', 'secure-floodline', 'warden-sentinel']);
  assert.equal(game.read('getActiveQuest()'), null);
  assert.equal(game.read('state.inventory.stim'), 2, 'the final quest grants its configured stim reward');
});


test('district progress is isolated, restored on return and survives save reload', () => {
  const game = createGame();
  game.run(`DISTRICTS.push({
    id:'glass-harbor-test',chapter:4,name:'Glass Harbor',header:'SECTOR 10 // GLASS HARBOR',
    entry:{x:4,y:5},buildings:[],
    relays:[{id:'harbor-relay',x:5,y:5,name:'Harbor relay'}],
    hostiles:[{id:'harbor-watch',enemy:'scout',x:8,y:5,reward:3}],
    exits:[],milestones:[],map:{title:'GLASS HARBOR // MAP',roads:[]},props:[]
  })`);
  game.run("state.activeRelays.push('civic'); state.defeatedHostiles.push('floodline-scout'); state.cleared.push(0); state.looted.push('room0'); save()");
  game.run("transitionToDistrict('glass-harbor-test')");
  assert.equal(game.read('state.activeDistrictId'), 'glass-harbor-test');
  assert.equal(game.read('state.x'), 4);
  assert.deepEqual(game.array('state.activeRelays'), []);
  assert.deepEqual(game.array('state.defeatedHostiles'), []);
  assert.deepEqual(game.array('state.cleared'), []);
  assert.deepEqual(game.array('state.looted'), []);

  game.run("state.activeRelays.push('harbor-relay'); state.defeatedHostiles.push('harbor-watch'); save()");
  game.run("transitionToDistrict('floodline-09')");
  assert.deepEqual(game.array('state.activeRelays'), ['civic']);
  assert.deepEqual(game.array('state.defeatedHostiles'), ['floodline-scout']);
  assert.deepEqual(game.array('state.cleared'), [0]);
  assert.deepEqual(game.array('state.looted'), ['room0']);

  game.run('load()');
  assert.equal(game.read('state.activeDistrictId'), 'floodline-09');
  assert.deepEqual(game.array('state.activeRelays'), ['civic']);
  game.run("transitionToDistrict('glass-harbor-test')");
  assert.deepEqual(game.array('state.activeRelays'), ['harbor-relay']);
  assert.deepEqual(game.array('state.defeatedHostiles'), ['harbor-watch']);
});

test('district exits, milestones and destination transitions are configured as data', () => {
  const game = createGame();
  game.run(`DISTRICTS.push({
    id:'glass-harbor-test',chapter:4,name:'Glass Harbor',header:'SECTOR 10',
    entry:{x:4,y:5},buildings:[],relays:[],hostiles:[],exits:[],milestones:[],map:{roads:[]},props:[]
  });
  getCurrentDistrict().exits[0].destinationDistrictId='glass-harbor-test';`);
  assert.equal(game.read("getCurrentDistrict().milestones.find(item=>item.id==='relays-restored').chapter"), 2);
  assert.equal(game.read("isDistrictExitUnlocked(getCurrentDistrict().exits[0])"), false);
  assert.equal(game.read("isDistrictConditionMet({type:'all',conditions:[{type:'allRelaysActive'},{type:'allHostilesDefeated'}]})"), false);
  assert.equal(game.read("isDistrictConditionMet({type:'any',conditions:[{type:'allRelaysActive'},{type:'questComplete',id:'relay-network'}]})"), false);
  game.run("state.completedQuests.push('relay-network')");
  assert.equal(game.read("isDistrictConditionMet({type:'any',conditions:[{type:'allRelaysActive'},{type:'questComplete',id:'relay-network'}]})"), true);
  game.run("state.completedQuests=[]");

  game.run('state.activeRelays=relaySpots.map(relay=>relay.id);');
  assert.equal(game.read("isDistrictExitUnlocked(getCurrentDistrict().exits[0])"), true);

  game.run("startBattle({name:'Unrelated Boss',hp:1,attack:1,reward:4,boss:true,districtExitId:'another-gate'}); finishBattle(true)");
  assert.deepEqual(game.array('state.completedDistricts'), [],
    'an unrelated boss must not complete the district');

  game.run("startBattle({name:'Configured Sentinel',hp:1,attack:1,reward:4,boss:true,districtExitId:'warden-gate'}); finishBattle(true)");
  assert.deepEqual(game.array('state.completedDistricts'), ['floodline-09']);
  assert.equal(game.read('state.chapter'), 3);
  assert.equal(game.read('screen'), 'event');
  assert.equal(game.dialogs.at(-1)[0], 'CHAPTER COMPLETE');

  game.dialogs.at(-1)[3]();
  assert.equal(game.read('state.activeDistrictId'), 'glass-harbor-test');
  assert.equal(game.read('state.x'), 4);
  assert.equal(game.read('state.y'), 5);
  assert.deepEqual(game.array('state.activeRelays'), []);
  assert.equal(game.read('state.chapter'), 4);
});


test('save stores district-local progress once and reload restores the active district views', () => {
  const game = createGame();
  game.run("state.activeRelays.push('civic'); state.defeatedHostiles.push('market-husk'); state.cleared.push(0); state.looted.push('room0'); state.completedMilestones.push('relays-restored'); save()");
  const saved = game.savedState();

  assert.deepEqual(saved.districtProgress['floodline-09'], {
    activeRelays: ['civic'],
    defeatedHostiles: ['market-husk'],
    cleared: [0],
    looted: ['room0'],
    completedMilestones: ['relays-restored']
  });
  for (const key of ['activeRelays','defeatedHostiles','cleared','looted','completedMilestones']) {
    assert.equal(Object.hasOwn(saved, key), false, key+' must not be duplicated at the save root');
  }

  game.run('state.activeRelays=[]; state.defeatedHostiles=[]; state.cleared=[]; state.looted=[]; state.completedMilestones=[]; load()');
  assert.deepEqual(game.array('state.activeRelays'), ['civic']);
  assert.deepEqual(game.array('state.defeatedHostiles'), ['market-husk']);
  assert.deepEqual(game.array('state.cleared'), [0]);
  assert.deepEqual(game.array('state.looted'), ['room0']);
  assert.deepEqual(game.array('state.completedMilestones'), ['relays-restored']);
});

test('domain events from another district cannot mutate the active district progression', () => {
  const game = createGame();
  game.run("DISTRICTS.push({id:'glass-harbor-test',chapter:4,name:'Glass Harbor',entry:{x:2,y:2},buildings:[],relays:[{id:'civic',x:3,y:3,name:'Harbor relay'}],hostiles:[],exits:[],milestones:[],map:{roads:[]},props:[]})");
  game.run("emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED,{districtId:'glass-harbor-test',relayId:'civic'})");
  assert.deepEqual(game.array('state.activeRelays'), []);
  assert.deepEqual(game.array("state.districtProgress['floodline-09'].activeRelays"), []);
  assert.deepEqual(game.array("state.questProgress['relay-network']['synchronise-relays'].seen"), []);
});

test('defeating the same hostile twice cannot award duplicate credits or journal entries', () => {
  const game = createGame();
  game.run("startBattle({name:'Warden Scout',kind:'scout',hp:1,attack:1,reward:7,hostileId:'floodline-scout'})");
  game.run('finishBattle(true)');
  const credits = game.read('state.credits');
  const journalLength = game.read('state.journal.length');

  game.run("emitGameEvent(GAME_EVENTS.ENEMY_DEFEATED,{districtId:'floodline-09',enemyName:'Warden Scout',reward:7,hostileId:'floodline-scout',isBoss:false})");
  assert.equal(game.read('state.credits'), credits);
  assert.equal(game.read('state.journal.length'), journalLength);
});

test('quests can react to questCompleted and count matching events without a unique key', () => {
  const game = createGame();
  game.run(`QUESTS.push({
    id:'relay-follow-up',title:'Follow the relay signal',districtId:'floodline-09',requires:[],
    objectives:[{id:'notice-relay-quest',label:'Notice the relay assignment',event:GAME_EVENTS.QUEST_COMPLETED,match:{questId:'relay-network'},target:1}],
    rewards:[]
  }); normalizeQuestState(state);`);

  for (const relay of game.json('relaySpots')) {
    game.run(`emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED,{districtId:'floodline-09',relayId:${JSON.stringify(relay.id)}})`);
  }

  assert.deepEqual(game.array('state.completedQuests'), ['relay-network','relay-follow-up']);
  assert.equal(game.read("state.questProgress['relay-follow-up']['notice-relay-quest'].count"), 1);
});

test('district quests with early objectives wait for prerequisites in their own district', () => {
  const game = createGame();
  game.run(`DISTRICTS.push({
    id:'glass-harbor-test',chapter:4,name:'Glass Harbor',entry:{x:4,y:5},
    buildings:[],relays:[{id:'harbor-relay',x:5,y:5,name:'Harbor relay'}],
    hostiles:[],exits:[],milestones:[],map:{roads:[]},props:[]
  });
  QUESTS.push({
    id:'harbor-relay-quest',title:'Restore the Harbor relay',districtId:'glass-harbor-test',
    requires:['relay-network'],
    objectives:[{id:'harbor-relay',label:'Synchronise the Harbor relay',
      event:GAME_EVENTS.RELAY_ACTIVATED,match:{relayId:'harbor-relay'},target:1,uniqueBy:'relayId'}],
    rewards:[]
  });
  normalizeQuestState(state);`);

  game.run("transitionToDistrict('glass-harbor-test')");
  game.run("emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED,{districtId:'glass-harbor-test',relayId:'harbor-relay'})");
  assert.equal(game.array('state.completedQuests').includes('harbor-relay-quest'), false);

  game.run("transitionToDistrict('floodline-09')");
  for (const relay of game.json('relaySpots')) {
    game.run(`emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED,{districtId:'floodline-09',relayId:${JSON.stringify(relay.id)}})`);
  }
  assert.equal(game.array('state.completedQuests').includes('relay-network'), true);
  assert.equal(game.array('state.completedQuests').includes('harbor-relay-quest'), false,
    'a Harbor quest must not complete while another district is active');

  game.run("transitionToDistrict('glass-harbor-test')");
  assert.equal(game.array('state.completedQuests').includes('harbor-relay-quest'), true,
    'the already-satisfied Harbor quest completes when its district is entered');
});

test('world-spanning quests distinguish identical objective IDs across districts', () => {
  const game = createGame();
  game.run(`DISTRICTS.push({
    id:'glass-harbor-test',chapter:4,name:'Glass Harbor',header:'SECTOR 10',
    entry:{x:4,y:5},buildings:[],relays:[{id:'civic',x:5,y:5,name:'Harbor civic relay'}],
    hostiles:[],exits:[],milestones:[],map:{title:'GLASS HARBOR // MAP',roads:[]},props:[]
  });
  QUESTS.push({
    id:'world-relay-network',title:'Connect the wider network',requires:[],
    objectives:[{id:'connect-civic-relays',label:'Connect civic relays in both districts',
      event:GAME_EVENTS.RELAY_ACTIVATED,target:2,uniqueBy:'relayId'}],
    rewards:[]
  });
  normalizeQuestState(state);`);

  game.run("emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED,{districtId:'floodline-09',relayId:'civic'})");
  assert.equal(game.read("state.questProgress['world-relay-network']['connect-civic-relays'].count"), 1);
  game.run("transitionToDistrict('glass-harbor-test')");
  game.run("emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED,{districtId:'glass-harbor-test',relayId:'civic'})");

  assert.equal(game.read("state.questProgress['world-relay-network']['connect-civic-relays'].count"), 2);
  assert.equal(game.array('state.completedQuests').includes('world-relay-network'), true);
});
