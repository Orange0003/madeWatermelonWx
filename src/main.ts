import pixi from './pixi';
import { Fruits, Height, Width } from './config';
import app from './app';
import { init, saveGame, loadGame, clearGame, setGameOverCallback } from './core';
import './index.css';

const isWx = typeof wx !== 'undefined';

if (!isWx) {
  // PWA 安装提示
  let deferredPrompt: any;

  // 调试信息
  console.log('=== PWA 调试信息 ===');
  console.log('Service Worker 支持:', 'serviceWorker' in navigator);
  console.log('beforeinstallprompt 支持:', 'onbeforeinstallprompt' in window);

  window.addEventListener('beforeinstallprompt', (e) => {
    console.log('=== beforeinstallprompt 事件触发 ===');
    e.preventDefault();
    deferredPrompt = e;
    console.log('安装提示已保存，可以显示安装按钮');
    
    // 显示安装提示按钮
    const installBtn = document.getElementById('installBtn');
    if (installBtn) {
      installBtn.style.display = 'block';
      console.log('安装按钮已显示');
      installBtn.addEventListener('click', () => {
        console.log('用户点击了安装按钮');
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then((choiceResult: any) => {
          if (choiceResult.outcome === 'accepted') {
            console.log('用户接受了安装提示');
          } else {
            console.log('用户拒绝了安装提示');
          }
          deferredPrompt = null;
          if (installBtn) {
            installBtn.style.display = 'none';
          }
        });
      });
    }
  });

  // 检查应用是否已安装
  window.addEventListener('appinstalled', () => {
    console.log('=== 应用已安装 ===');
    const installBtn = document.getElementById('installBtn');
    if (installBtn) {
      installBtn.style.display = 'none';
    }
  });
}

const { Loader } = pixi;
// 使用 Vite 的 base，保证 dev/构建后路径一致
const base = __APP_BASE__ || '';
const basePath = isWx ? '' : (base.replace(/\/+$/, '') || '');
const images = Fruits.map((i) => {
  const name = i.name.startsWith('/') ? i.name.slice(1) : i.name;
  return isWx ? name : (basePath ? basePath + '/' + name : '/' + name);
});

/**
 * 微信小游戏专用图片加载：用 wx.createImage() 加载后手动注册 PIXI Texture，
 * 避免 Loader 内部的 XHR/URL 自动识别在微信小游戏环境报错。
 */
function loadImagesWx(): Promise<void> {
  return new Promise((resolve) => {
    let loaded = 0;
    const total = Fruits.length;
    if (total === 0) { resolve(); return; }
    Fruits.forEach((f, idx) => {
      const img = wx.createImage();
      img.onload = () => {
        // wx.createImage() is not a DOM HTMLImageElement, so Pixi's ImageResource
        // would mistake it for a URL string and crash in crossOrigin detection.
        const BaseImageResource = (pixi as any).resources?.BaseImageResource || (pixi as any).BaseImageResource;
        const resource = new BaseImageResource(img as any);
        (resource as any).url = images[idx];
        const baseTexture = new pixi.BaseTexture(resource);
        const texture = new pixi.Texture(baseTexture);
        pixi.utils.TextureCache[f.name] = texture;
        pixi.utils.TextureCache[images[idx]] = texture;
        // 同时注入 Loader.shared.resources 供 core/index.ts 使用
        if (!(Loader.shared.resources as any)[f.name]) {
          (Loader.shared.resources as any)[f.name] = { texture, url: f.name, name: f.name };
        }
        if (!(Loader.shared.resources as any)[images[idx]]) {
          (Loader.shared.resources as any)[images[idx]] = { texture, url: images[idx], name: images[idx] };
        }
        loaded++;
        if (loaded === total) resolve();
      };
      img.onerror = () => {
        console.warn('图片加载失败:', images[idx]);
        loaded++;
        if (loaded === total) resolve();
      };
      img.src = images[idx];
    });
  });
}

let root: HTMLElement | null = null;
let canvas: HTMLCanvasElement | null = null;

if (!isWx) {
  root = document.getElementById('root')!;
  canvas = app.view;
  root.appendChild(canvas);
}



// 先重置 Loader，避免热更新或重复加载导致旧错误状态
if (typeof Loader.shared.reset === 'function') Loader.shared.reset();

function onLoadComplete() {
  console.log('纹理加载完成');
  Fruits.forEach((f, idx) => {
    const tex = pixi.utils.TextureCache[f.name] || pixi.utils.TextureCache[images[idx]];
    if (!tex) { hasTextureError = true; }
    console.log(`${f.name}: 纹理存在=${!!tex}`);
  });
  if (hasTextureError) showTextureTip();

  setGameOverCallback(() => {
    if (isWx) {
      wx.showModal({
        title: '游戏结束',
        content: '大西瓜合成失败了，重新来过吧！',
        confirmText: '重新开始',
        showCancel: false,
        success() {
          clearGame();
        }
      });
    } else {
      const el = document.getElementById('failOverlay');
      if (el) el.style.display = 'flex';
    }
  });
  init();
}

if (isWx) {
  // 微信小游戏：需要先异步加载包含声音资源的 sub_resources 分包
  console.log('开始加载分包 sub_resources...');
  const loadTask = (wx as any).loadSubpackage({
    name: 'sub_resources',
    success: () => {
      console.log('分包 sub_resources 加载成功，开始加载纹理（wx）...', images);
      loadImagesWx().then(onLoadComplete);
    },
    fail: (err: any) => {
      console.error('分包 sub_resources 加载失败:', err);
      // 降级处理：即使分包加载失败，也尝试继续初始化游戏以防白屏
      loadImagesWx().then(onLoadComplete);
    }
  });
} else {
  // Web 浏览器：使用标准 PIXI Loader
  console.log('开始加载纹理...', images);
  Loader.shared.add(images).load((loader, resources) => {
    // 确保用 config 的 name（如 /fruits/fruit_1.png）也能取到，避免 Loader 用完整 URL 当 key
    Fruits.forEach((f, idx) => {
      const res = resources[images[idx]] || resources[f.name];
      if (res?.texture && !(resources as any)[f.name]) (resources as any)[f.name] = res;
    });
    onLoadComplete();
  });
}

// 纹理加载失败时不弹窗阻塞，只打日志并在页面上提示
let hasTextureError = false;
Loader.shared.onError.add((error: any) => {
  hasTextureError = true;
  console.warn('纹理加载失败（请将 fruit_1.png～fruit_11.png 放入 public/fruits/ 目录）:', error?.message || error);
});

function showTextureTip() {
  if (isWx) return;
  const el = document.getElementById('textureTip');
  if (el) {
    el.style.display = 'block';
  }
}

// 添加加载进度监听
Loader.shared.onProgress.add((loader) => {
  console.log(`加载进度: ${loader.progress}%`);
});

if (!isWx && canvas && root) {
  const resetSize = () => {
    const { innerWidth, innerHeight } = window;
    document.body.style.height = `${innerHeight}px`;
    if (innerWidth / innerHeight > Width / Height) {
      root!.style.height = `${innerHeight}px`;
      root!.style.width = `${innerHeight / Height * Width}px`;
      canvas!.style.transform = `scale(${innerHeight / Height})`;
    } else {
      root!.style.width = `${innerWidth}px`;
      root!.style.height = `${innerWidth / Width * Height}px`;
      canvas!.style.transform = `scale(${innerWidth / Width})`;
    }
  };

  canvas.style.width = `${Width}px`;
  canvas.style.height = `${Height}px`;
  resetSize();

  window.onresize = resetSize;
}

if (!isWx) {
  // 绑定游戏控制按钮事件
  document.getElementById('saveBtn')?.addEventListener('click', saveGame);
  document.getElementById('loadBtn')?.addEventListener('click', loadGame);
  document.getElementById('clearBtn')?.addEventListener('click', clearGame);

  document.getElementById('failConfirmBtn')?.addEventListener('click', () => {
    clearGame();
    const el = document.getElementById('failOverlay');
    if (el) el.style.display = 'none';
  });

  document.getElementById('textureTipClose')?.addEventListener('click', () => {
    document.getElementById('textureTip')!.style.display = 'none';
  });
}

