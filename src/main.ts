import pixi from './pixi';
import { Fruits, Height, Width, formatSubscripts } from './config';
import { Levels } from './config/levels';
import app from './app';
import {
  init, saveGame, loadGame, clearGame, setGameOverCallback, reactionHistory,
  currentLevelId, ammoRemaining, currentLevelTarget, startLevel, setLevelCallbacks, setOnStateUpdate,
  confirmLevelSelection
} from './core';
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

function getReactionSummaryText(): string {
  if (reactionHistory.length === 0) {
    return '本局未发生任何化学反应。';
  }
  
  const combination: string[] = [];
  const decomposition: string[] = [];
  const displacement: string[] = [];
  const doubleDisplacement: string[] = [];
  const redox: string[] = [];
  const others: string[] = [];
  
  reactionHistory.forEach(eq => {
    if (eq.includes('→')) {
      const parts = eq.split('→');
      const left = parts[0].trim();
      
      if (left.includes('H₂CO₃') || left.includes('H₂O₂')) {
        decomposition.push(eq);
      } else if (left.includes('Zn') && left.includes('HCl')) {
        displacement.push(eq);
      } else if (left.includes('Fe') && left.includes('HCl')) {
        displacement.push(eq);
      } else if (left.includes('HCl') && left.includes('NaOH')) {
        doubleDisplacement.push(eq);
      } else if (left.includes('H₂') && left.includes('O₂')) {
        redox.push(eq);
        combination.push(eq);
      } else if (left.includes('C') && left.includes('O₂')) {
        redox.push(eq);
        combination.push(eq);
      } else if (left.includes('Na') && left.includes('Cl')) {
        redox.push(eq);
        combination.push(eq);
      } else if (left.includes('H') || left.includes('O')) {
        combination.push(eq);
      } else {
        others.push(eq);
      }
    } else {
      others.push(eq);
    }
  });

  let summary = '🧪【本局化学反应方程式总结】\n\n';
  if (combination.length > 0) {
    summary += `🔹 化合反应 (${combination.length}次):\n` + Array.from(new Set(combination)).map(e => `  ${e}`).join('\n') + '\n\n';
  }
  if (decomposition.length > 0) {
    summary += `🔹 分解反应 (${decomposition.length}次):\n` + Array.from(new Set(decomposition)).map(e => `  ${e}`).join('\n') + '\n\n';
  }
  if (displacement.length > 0) {
    summary += `🔹 置换反应 (${displacement.length}次):\n` + Array.from(new Set(displacement)).map(e => `  ${e}`).join('\n') + '\n\n';
  }
  if (doubleDisplacement.length > 0) {
    summary += `🔹 复分解/中和反应 (${doubleDisplacement.length}次):\n` + Array.from(new Set(doubleDisplacement)).map(e => `  ${e}`).join('\n') + '\n\n';
  }
  if (redox.length > 0) {
    summary += `🔹 氧化还原反应 (${redox.length}次):\n` + Array.from(new Set(redox)).map(e => `  ${e}`).join('\n') + '\n\n';
  }
  if (others.length > 0) {
    summary += `🔹 其他反应 (${others.length}次):\n` + Array.from(new Set(others)).map(e => `  ${e}`).join('\n') + '\n';
  }
  
  return summary;
}

function onLoadComplete() {
  console.log('化学元素合并大消除准备就绪');

  // 绑定状态 UI 更新
  setOnStateUpdate(() => {
    if (isWx) return;
    const currentLevel = Levels.find(l => l.levelId === currentLevelId) || Levels[0];
    
    // 更新关卡文字
    const titleEl = document.getElementById('levelTitle');
    const descEl = document.getElementById('levelDesc');
    const targetEl = document.getElementById('levelTarget');
    const selectEl = document.getElementById('levelSelect') as HTMLSelectElement | null;
    
    if (titleEl) titleEl.textContent = currentLevel.title;
    if (descEl) descEl.textContent = currentLevel.description;
    if (targetEl) targetEl.textContent = currentLevel.targetLabel;
    if (selectEl && parseInt(selectEl.value) !== currentLevelId) {
      selectEl.value = currentLevelId.toString();
    }
    
    // 更新剩余原料球
    const ammoListEl = document.getElementById('ammoList');
    if (ammoListEl) {
      ammoListEl.innerHTML = '';
      currentLevel.spawnPool.forEach(name => {
        const count = ammoRemaining[name] !== undefined ? ammoRemaining[name] : 0;
        const displayLabel = Fruits.find(f => f.name === name)?.label || name;
        
        const item = document.createElement('div');
        item.className = 'ammo-item';
        item.innerHTML = `
          <span>${displayLabel}</span>
          <span class="ammo-badge" style="background: ${count > 0 ? '#cbd5e1' : '#fca5a5'}; color: ${count > 0 ? '#334155' : '#7f1d1d'}">${count}</span>
        `;
        ammoListEl.appendChild(item);
      });
    }
  });

  // 绑定关卡结果回调
  setLevelCallbacks(
    // 成功
    () => {
      const summary = getReactionSummaryText();
      if (isWx) {
        wx.showModal({
          title: '实验成功！🎉',
          content: '成功制备出目标物质！\n\n' + summary,
          confirmText: '下一关',
          showCancel: false,
          success() {
            const nextLevel = currentLevelId % Levels.length + 1;
            startLevel(nextLevel);
          }
        });
      } else {
        const successEl = document.getElementById('successOverlay');
        const successTextEl = document.getElementById('successText');
        if (successTextEl) {
          successTextEl.innerText = `成功提取/制备出目标物质！\n\n${summary}`;
        }
        if (successEl) successEl.style.display = 'flex';
      }
    },
    // 失败
    (reason) => {
      const summary = getReactionSummaryText();
      if (isWx) {
        wx.showModal({
          title: '实验失败 ⚠️',
          content: reason + '\n\n' + summary,
          confirmText: '重新实验',
          showCancel: false,
          success() {
            startLevel(currentLevelId);
          }
        });
      } else {
        const failEl = document.getElementById('failOverlay');
        const reasonEl = document.getElementById('failReason');
        const summaryEl = document.getElementById('failSummary');
        if (reasonEl) reasonEl.textContent = reason;
        if (summaryEl) summaryEl.textContent = summary;
        if (failEl) failEl.style.display = 'flex';
      }
    }
  );

  setGameOverCallback(() => {
    // 容器溢出同样导致失败
    const summary = getReactionSummaryText();
    if (isWx) {
      wx.showModal({
        title: '实验失败 ⚠️ (原料溢出)',
        content: summary,
        confirmText: '重新实验',
        showCancel: false,
        success() {
          startLevel(currentLevelId);
        }
      });
    } else {
      const el = document.getElementById('failOverlay');
      const reasonEl = document.getElementById('failReason');
      const summaryEl = document.getElementById('failSummary');
      if (reasonEl) reasonEl.textContent = '容器溢出导致实验失败！';
      if (summaryEl) summaryEl.textContent = summary;
      if (el) el.style.display = 'flex';
    }
  });

  init();
  startLevel(1);

  if (isWx) {
    confirmLevelSelection(1);
  }
}

if (isWx) {
  // 微信小游戏：需要先异步加载包含声音资源的 sub_resources 分包
  console.log('开始加载分包 sub_resources...');
  const loadTask = (wx as any).loadSubpackage({
    name: 'sub_resources',
    success: () => {
      onLoadComplete();
    },
    fail: (err: any) => {
      console.error('分包 sub_resources 加载失败:', err);
      onLoadComplete();
    }
  });
} else {
  // Web 浏览器：因为使用动态矢量绘制，直接进入初始化
  onLoadComplete();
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
  // 绑定控制按钮与重置逻辑
  document.getElementById('clearBtn')?.addEventListener('click', () => {
    startLevel(currentLevelId);
  });

  const levelSelect = document.getElementById('levelSelect') as HTMLSelectElement | null;
  levelSelect?.addEventListener('change', () => {
    if (levelSelect) {
      startLevel(parseInt(levelSelect.value));
    }
  });

  document.getElementById('nextLevelBtn')?.addEventListener('click', () => {
    const successOverlay = document.getElementById('successOverlay');
    if (successOverlay) successOverlay.style.display = 'none';
    const nextLevel = currentLevelId % Levels.length + 1;
    startLevel(nextLevel);
  });

  document.getElementById('failConfirmBtn')?.addEventListener('click', () => {
    clearGame();
    const el = document.getElementById('failOverlay');
    if (el) el.style.display = 'none';
  });

  document.getElementById('textureTipClose')?.addEventListener('click', () => {
    document.getElementById('textureTip')!.style.display = 'none';
  });
}

