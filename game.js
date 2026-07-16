import './weapp-adapter.js';
global.b2 = require('./box2d.min.js');
require('./pixi-6.4.2.min.js');

// Keep PIXI's batch shader on a conservative sampler count in Mini Game runtimes.
if (global.PIXI && global.PIXI.settings) {
  global.PIXI.settings.SPRITE_MAX_TEXTURES = Math.min(
    global.PIXI.settings.SPRITE_MAX_TEXTURES || 8,
    8
  );
}

require('./index.js');
