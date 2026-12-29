const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class FakeClassList {
  add() {}
  remove() {}
  toggle() {}
  contains() { return false; }
}

class FakeElement {
  constructor(id) {
    this.id = id;
    this.style = {};
    this.dataset = {};
    this.textContent = '';
    this.value = '';
    this.disabled = false;
    this.children = [];
    this.classList = new FakeClassList();
    this.clientWidth = id === 'stageWrap' ? 320 : 0;
    this.clientHeight = id === 'stageWrap' ? 224 : 0;
  }

  addEventListener() {}
  removeEventListener() {}
  querySelectorAll() { return []; }
  appendChild(child) { this.children.push(child); return child; }
  replaceChildren(...children) { this.children = children; }
}

class GameHarness {
  constructor({ portrait = false, initialize = true } = {}) {
    this.elements = new Map();
    this.storage = new Map();
    this.dialogs = [];

    const getElementById = id => {
      if (!this.elements.has(id)) {
        this.elements.set(id, new FakeElement(id));
      }
      return this.elements.get(id);
    };

    const canvas = getElementById('screen');
    const drawingContext = {
      setTransform() {},
      imageSmoothingEnabled: false
    };
    canvas.getContext = () => drawingContext;

    const stage = getElementById('stageWrap');
    if (portrait) stage.clientHeight = 568;

    const document = {
      getElementById,
      createElement: tag => new FakeElement(tag),
      addEventListener() {},
      querySelectorAll() { return []; }
    };

    const storage = {
      getItem: key => this.storage.has(key) ? this.storage.get(key) : null,
      setItem: (key, value) => this.storage.set(key, String(value)),
      removeItem: key => this.storage.delete(key),
      clear: () => this.storage.clear()
    };

    const dialogs = this.dialogs;
    const sandbox = {
      document,
      localStorage: storage,
      window: {
        matchMedia: query => ({
          matches: query.includes('orientation: portrait') ? portrait : false
        })
      },
      navigator: { standalone: false },
      console,
      // These system boundaries are intentionally stubbed: tests exercise gameplay
      // rules without depending on canvas rendering, DOM layout or touch event plumbing.
      render() {},
      renderBattleMenu() {},
      stopHold() {},
      showDialog(...args) { dialogs.push(args); },
      showChoiceDialog(...args) { dialogs.push(args); }
    };

    this.context = vm.createContext(sandbox, { name: 'neon-ashes-gameplay-tests' });

    // Load the real game systems in their production dependency order. Rendering and
    // browser input are excluded; config/data/state/events/exploration/battle/progression/district/quest/menu logic is real.
    const root = path.resolve(__dirname, '../..');
    const scripts = [
      'js/config.js',
      'js/data.js',
      'js/state.js',
      'js/events.js',
      'js/explore.js',
      'js/battle.js',
      'js/progression.js',
      'js/district-schema.js',
      'js/render-math.js',
      'js/environment-archetypes.js',
      'js/district-generation.js',
      'js/district-data.js',
      'js/districts.js',
      'js/quests.js',
      'js/initialize.js',
      'js/menus.js'
    ];

    for (const relativePath of scripts) {
      const filename = path.join(root, relativePath);
      const source = fs.readFileSync(filename, 'utf8');
      // The VM runs one shared scope, so module syntax is removed. Real imports and
      // exports are exercised by the browser tests.
      const script = source.replace(/^import .*$/gm, '').replace(/^export /gm, '');
      vm.runInContext(script, this.context, { filename });
    }

    // Mirror production domain setup: explicit event registration, then save initialisation.
    if (initialize) this.run('initializeGameSystems(); load();');
  }

  run(source) {
    return vm.runInContext(source, this.context);
  }

  read(source) {
    return this.run(source);
  }

  json(source) {
    return JSON.parse(this.run('JSON.stringify(' + source + ')'));
  }

  array(source) {
    return this.json(source);
  }

  setPosition(x, y) {
    this.run(`state.x = ${x}; state.y = ${y};`);
  }

  savedState() {
    const raw = this.storage.get('neon-ashes-save-v2');
    return raw ? JSON.parse(raw) : null;
  }

  element(id) {
    return this.elements.get(id);
  }
}

function createGame(options) {
  return new GameHarness(options);
}

module.exports = { createGame, GameHarness };
