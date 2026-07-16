import './weapp-adapter.js';
global.b2 = require('./box2d.min.js');

// Toggle this to verify whether the WeChat simulator is presenting the real
// screen canvas at all. When enabled, we draw with a native 2D context and
// intentionally skip Pixi startup because a screen canvas cannot switch from
// 2D to WebGL in the same run.
const CANVAS_SMOKE_TEST_MODE = 'none'; // 'none' | '2d' | 'webgl'


function runScreenCanvasWebGLSmokeTest() {
  const canvas = global.canvas || global.screencanvas;
  const systemInfo = typeof wx !== 'undefined' && wx.getSystemInfoSync ? wx.getSystemInfoSync() : null;

  if (!canvas || typeof canvas.getContext !== 'function') {
    console.error('[wx-webgl-smoke] screen canvas is missing', {
      hasCanvas: !!global.canvas,
      hasScreenCanvas: !!global.screencanvas,
    });
    return;
  }

  const dpr = systemInfo?.pixelRatio || 1;
  const targetWidth = Math.round((systemInfo?.windowWidth || 375) * dpr);
  const targetHeight = Math.round((systemInfo?.windowHeight || 667) * dpr);

  if (!canvas.width || !canvas.height) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }

  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: true,
  }) || canvas.getContext('experimental-webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: true,
  });

  console.log('[wx-webgl-smoke] canvas probe', {
    width: canvas.width,
    height: canvas.height,
    targetWidth,
    targetHeight,
    dpr,
    glReady: !!gl,
  });

  if (!gl) {
    console.error('[wx-webgl-smoke] failed to acquire a webgl context on the screen canvas');
    return;
  }

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.disable(gl.SCISSOR_TEST);
  gl.clearColor(0.08, 0.42, 0.16, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  if (typeof gl.finish === 'function') {
    gl.finish();
  }

  console.log('[wx-webgl-smoke] webgl clear finished', {
    drawingBufferWidth: gl.drawingBufferWidth,
    drawingBufferHeight: gl.drawingBufferHeight,
  });
}

function runScreenCanvas2DSmokeTest() {
  const canvas = global.canvas || global.screencanvas;
  const systemInfo = typeof wx !== 'undefined' && wx.getSystemInfoSync ? wx.getSystemInfoSync() : null;

  if (!canvas || typeof canvas.getContext !== 'function') {
    console.error('[wx-2d-smoke] screen canvas is missing', {
      hasCanvas: !!global.canvas,
      hasScreenCanvas: !!global.screencanvas,
    });
    return;
  }

  const dpr = systemInfo?.pixelRatio || 1;
  const targetWidth = Math.round((systemInfo?.windowWidth || 375) * dpr);
  const targetHeight = Math.round((systemInfo?.windowHeight || 667) * dpr);

  if (!canvas.width || !canvas.height) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }

  const ctx = canvas.getContext('2d');

  console.log('[wx-2d-smoke] canvas probe', {
    width: canvas.width,
    height: canvas.height,
    targetWidth,
    targetHeight,
    dpr,
    ctxReady: !!ctx,
  });

  if (!ctx) {
    console.error('[wx-2d-smoke] failed to acquire a 2d context on the screen canvas');
    return;
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#101820';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#ff3b30';
  ctx.fillRect(40, 40, 280, 180);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(40, 40, 280, 180);

  ctx.fillStyle = '#ffffff';
  ctx.font = '28px sans-serif';
  ctx.fillText('2D canvas visible', 60, 110);
  ctx.fillText('screen canvas OK', 60, 155);

  console.log('[wx-2d-smoke] 2d screen-canvas draw finished');
}

if (CANVAS_SMOKE_TEST_MODE === '2d') {
  runScreenCanvas2DSmokeTest();
} else if (CANVAS_SMOKE_TEST_MODE === 'webgl') {
  runScreenCanvasWebGLSmokeTest();
} else {
  require('./pixi-6.4.2.min.js');

  // WeChat DevTools WebGL cannot run Pixi's startup shader-capability probe reliably.
  // Force Pixi onto its legacy WebGL path so it skips that probe and uses safer defaults.
  if (global.PIXI && global.PIXI.settings && global.PIXI.ENV) {
    global.PIXI.settings.PREFER_ENV = global.PIXI.ENV.WEBGL_LEGACY;
    global.PIXI.settings.SPRITE_MAX_TEXTURES = 1;
  }

  require('./index.js');
}
