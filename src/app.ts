import { install } from '@pixi/unsafe-eval';
import pixi from './pixi';
import { Height, Width } from './config';

const isWx = typeof wx !== 'undefined';

if (isWx && (window as any).canvas) {
  const c = (window as any).canvas;
  if (typeof c.addEventListener !== 'function') {
    c.addEventListener = function (type: string, listener: any, options: any) {
      console.log(`[wx-canvas-patch] addEventListener stubbed: ${type}`);
    };
  }
  if (typeof c.removeEventListener !== 'function') {
    c.removeEventListener = function (type: string, listener: any, options: any) {
      console.log(`[wx-canvas-patch] removeEventListener stubbed: ${type}`);
    };
  }
}

const wxCanvas = isWx ? (window as any).canvas : undefined;
const wxRenderWidth = isWx && wxCanvas?.width ? wxCanvas.width : Width;
const wxRenderHeight = isWx && wxCanvas?.height ? wxCanvas.height : Height;

function patchPixiResizeForWxScreenCanvas(): void {
  if (!isWx) return;

  const AbstractRenderer = (pixi as any).AbstractRenderer;
  const rendererProto = AbstractRenderer?.prototype as any;

  if (!rendererProto || rendererProto.__wxScreenCanvasResizePatched) {
    return;
  }

  const originalResize = rendererProto.resize;

  rendererProto.resize = function resizeWxScreenCanvasSafely(
    desiredScreenWidth: number,
    desiredScreenHeight: number,
  ) {
    const view = this.view as { width: number; height: number; style?: Record<string, string> } | undefined;
    const isWxScreenCanvas = !!view && view === (window as any).canvas;

    if (!isWxScreenCanvas) {
      return originalResize.call(this, desiredScreenWidth, desiredScreenHeight);
    }

    const targetWidth = Math.round(desiredScreenWidth * this.resolution);
    const targetHeight = Math.round(desiredScreenHeight * this.resolution);
    const screenWidth = targetWidth / this.resolution;
    const screenHeight = targetHeight / this.resolution;

    if (!rendererProto.__wxScreenCanvasResizeLogged) {
      rendererProto.__wxScreenCanvasResizeLogged = true;
      console.log('[wx-pixi-context] skip Pixi canvas width/height reset on native screen canvas', {
        currentWidth: view.width,
        currentHeight: view.height,
        targetWidth,
        targetHeight,
      });
    }

    this.screen.width = screenWidth;
    this.screen.height = screenHeight;

    if (this.autoDensity && view.style) {
      view.style.width = `${screenWidth}px`;
      view.style.height = `${screenHeight}px`;
    }

    this.emit('resize', screenWidth, screenHeight);
  };

  rendererProto.__wxScreenCanvasResizePatched = true;
}

function createWxWebGLContext(): any {
  if (!isWx) return undefined;

  const canvas = (window as any).canvas;
  if (!canvas || typeof canvas.getContext !== 'function') {
    console.warn('[wx-pixi-context] screen canvas is unavailable');
    return undefined;
  }

  const contextAttrs = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: true,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
  };

  const gl = canvas.getContext('webgl', contextAttrs)
    || canvas.getContext('experimental-webgl', contextAttrs);

  console.log('[wx-pixi-context] using precreated context', {
    hasContext: !!gl,
    width: canvas.width,
    height: canvas.height,
    contextAttrs,
  });

  return gl || undefined;
}

const wxWebGLContext = createWxWebGLContext();

// Install unsafe-eval patch for WeChat Mini Game compatibility
if (pixi) {
  try {
    install(pixi);
  } catch (e) {
    console.warn('Failed to install @pixi/unsafe-eval:', e);
  }
}

patchPixiResizeForWxScreenCanvas();

const app = new pixi.Application({
  width: wxRenderWidth,
  height: wxRenderHeight,
  antialias: false,
  autoStart: !isWx,
  sharedTicker: false,
  backgroundColor: 0xffe89d,
  backgroundAlpha: 1,
  clearBeforeRender: true,
  preserveDrawingBuffer: false,
  useContextAlpha: !isWx,
  view: isWx ? (window as any).canvas : undefined,
  context: isWx ? (wxWebGLContext as any) : undefined,
});

let stageScale = 1;
let offsetX = 0;
let offsetY = 0;

if (isWx) {
  stageScale = Math.min(wxRenderWidth / Width, wxRenderHeight / Height);
  offsetX = (wxRenderWidth - Width * stageScale) / 2;
  offsetY = (wxRenderHeight - Height * stageScale) / 2;

  // WeChat uses the game loop's requestAnimationFrame + manual app.render().
  app.stop();
  app.stage.scale.set(stageScale);
  app.stage.position.set(offsetX, offsetY);

  console.log('[wx-pixi-context] stage fit', {
    renderWidth: wxRenderWidth,
    renderHeight: wxRenderHeight,
    stageScale,
    offsetX,
    offsetY,
  });
}

export { stageScale, offsetX, offsetY };
export default app;
