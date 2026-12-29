const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame } = require('./helpers/game-harness');

test('game systems register explicitly, once, and in dependency order', () => {
  const game = createGame({ initialize: false });

  assert.equal(game.read('gameEventListeners.size'), 0,
    'loading domain scripts must not register event handlers as a side effect');

  assert.equal(game.run('initializeGameSystems()'), true);
  const relayListeners = game.read('gameEventListeners.get(GAME_EVENTS.RELAY_ACTIVATED).size');
  assert.equal(relayListeners, 3,
    'progression, district milestones and quests each register one relay subscriber');

  assert.equal(game.run('initializeGameSystems()'), false);
  assert.equal(game.read('gameEventListeners.get(GAME_EVENTS.RELAY_ACTIVATED).size'), relayListeners,
    'repeated initialisation must not duplicate event subscribers');

  game.run('load()');
  const progressionRunsBeforeLaterSubscribers = game.run(`(() => {
    let progressionWasAlreadyApplied = false;
    onGameEvent(GAME_EVENTS.RELAY_ACTIVATED, () => {
      progressionWasAlreadyApplied = state.activeRelays.includes('civic');
    });
    emitGameEvent(GAME_EVENTS.RELAY_ACTIVATED, {
      districtId: 'floodline-09',
      relayId: 'civic'
    });
    return progressionWasAlreadyApplied;
  })()`);
  assert.equal(progressionRunsBeforeLaterSubscribers, true,
    'local progression must run before subscribers registered after initialisation');
});
