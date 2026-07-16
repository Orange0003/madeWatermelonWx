import { install } from '@pixi/unsafe-eval';
import pixi from './pixi';
import { Height, Width } from './config';

const isWx = typeof wx !== 'undefined';

// Install unsafe-eval patch for WeChat Mini Game compatibility
if (pixi) {
  try {
    install(pixi);
  } catch (e) {
    console.warn('Failed to install @pixi/unsafe-eval:', e);
  }
}

export default new pixi.Application({
  width: Width,
  height: Height,
  antialias: true,
  backgroundColor: 0xffe89d,
  view: isWx ? (window as any).canvas : undefined,
});


