import { Sprite as SpriteType } from '@pixi/sprite';
import pixi from '../pixi';
import b2 from '../box2d';
import app, { stageScale, offsetX } from '../app';
import {
  Ratio, Fruits, PositionIterations, VelocityIterations, TimeStep, Height, Width, Gravity,
  getReaction, ChemicalReaction
} from '../config';
import { b2Body } from '../b2/dynamics/b2_body';
import { playSound } from '../sound';

const { Sprite, Loader } = pixi;

// 针对微信小游戏的 PixiJS 资源识别修复：微信 native 画布不继承 HTMLCanvasElement
if (pixi && (pixi as any).resources && (pixi as any).resources.CanvasResource) {
  const CanvasResource = (pixi as any).resources.CanvasResource;
  const originalTest = CanvasResource.test;
  CanvasResource.test = function (source: any) {
    if (source && typeof source.getContext === 'function') {
      return true;
    }
    return originalTest(source);
  };
}

const Graphics = (pixi as any).Graphics;
const world = new b2.World({ x: 0, y: Gravity });

/** 当水果图未加载时使用的占位纹理，避免报错导致精灵不显示 */
function getPlaceholderTexture(): any {
  const key = '__placeholder';
  let t = Loader.shared.resources[key]?.texture;
  if (t) return t;
  const T = (pixi as any).Texture;
  if (T?.WHITE) return T.WHITE;
  if (T?.EMPTY) return T.EMPTY;
  return null;
}

/** 触顶失败：红线距顶部像素、警告区（低于此高度显示红线）、判定为触顶的阈值 */
const TOP_LINE_Y = 20;
const WARNING_ZONE_TOP = 80;
const FAIL_TOP_THRESHOLD = 20;
/** 水果生成后多少毫秒才参与触顶检测，避免刚发射就判负 */
const SPAWN_GRACE_MS = 1800;
let gameOver = false;
let gameOverCallback: () => void = () => { };
export const setGameOverCallback = (cb: () => void) => { gameOverCallback = cb; };

let dangerLine: any;

const createWall = () => {
  const wallBodyDef = new b2.BodyDef();
  const wallFixtureDef = new b2.FixtureDef();
  wallBodyDef.type = b2.staticBody;
  wallFixtureDef.density = 0;
  wallFixtureDef.friction = 0.2;
  wallFixtureDef.restitution = 0.3;
  wallFixtureDef.filter.groupIndex = -20;
  wallFixtureDef.shape = new b2.ChainShape().CreateLoop([
    { x: 0, y: 0 / Ratio },
    { x: 0, y: Height / Ratio },
    { x: Width / Ratio, y: Height / Ratio },
    { x: Width / Ratio, y: 0 / Ratio },
  ]);
  const wallBody = world.CreateBody(wallBodyDef);
  wallBody.CreateFixture(wallFixtureDef);
  wallBody.SetUserData({ type: -1 });
};

const fruitDefaultY = 150 / Ratio;
const fruitBodyDef = new b2.BodyDef();
fruitBodyDef.type = b2.dynamicBody;
fruitBodyDef.position.Set(Width / 2 / Ratio, fruitDefaultY);
const fruitFixtureDefs = Fruits.map((fruit) => {
  const fixtureDef = new b2.FixtureDef();
  fixtureDef.density = 0.03; // 很轻，轻轻落下
  fixtureDef.friction = 0.6; // 摩擦大一点，有点粘
  fixtureDef.restitution = 0; // 无弹力
  fixtureDef.shape = new b2.CircleShape(fruit.radius / Ratio);
  fixtureDef.filter.groupIndex = 1;
  return fixtureDef;
});

let fruitId = 0;
const fruits: { [key: string]: { body: b2Body, sprite: any, spawnTime: number } } = {};
const contactedFruits = new Map<number, number>();
/** 待合成队列：同种接触后不弹开，延迟一小段时间再真正合并 */
const pendingMerges = new Map<number, { maxId: number; startTime: number }>();
const MERGE_DELAY_MS = 100;
/** 两球心距离小于 (r1+r2)/Ratio + OVERLAP_MARGIN 视为重叠可合成（世界单位） */
const OVERLAP_MARGIN = 0.05;
const mergingFruitSet = new Set();

// 局内数据记录
export const reactionHistory: string[] = [];
export const unlockedElements: number[] = [0, 1, 2, 3, 4, 5]; // 默认解锁基础元素

// 气泡物理系统
interface GasBubble {
  body: b2Body;
  sprite: any;
  createdAt: number;
}
const gasBubbles: GasBubble[] = [];

// 热力波物理系统
interface HeatWave {
  graphics: any;
  x: number;
  y: number;
  maxRadius: number;
  currentRadius: number;
  progress: number;
}
const heatWaves: HeatWave[] = [];

const spawnGasBubbles = (x: number, y: number, count: number, gasName: string) => {
  for (let i = 0; i < count; i++) {
    const bubbleBodyDef = new b2.BodyDef();
    bubbleBodyDef.type = b2.dynamicBody;
    const rx = x + (Math.random() - 0.5) * 0.4;
    const ry = y + (Math.random() - 0.5) * 0.4;
    bubbleBodyDef.position.Set(rx, ry);
    
    const bubbleBody = world.CreateBody(bubbleBodyDef);
    const bubbleFixtureDef = new b2.FixtureDef();
    bubbleFixtureDef.density = 0.001;
    bubbleFixtureDef.friction = 0.1;
    bubbleFixtureDef.restitution = 0.6;
    bubbleFixtureDef.shape = new b2.CircleShape(8 / Ratio);
    bubbleFixtureDef.isSensor = true;
    bubbleBody.CreateFixture(bubbleFixtureDef);
    
    const bubbleContainer = new (pixi as any).Container();
    const graphics = new (pixi as any).Graphics();
    graphics.beginFill(0xffffff, 0.4);
    graphics.lineStyle(1, 0xffffff, 0.8);
    graphics.drawCircle(0, 0, 8);
    graphics.endFill();
    bubbleContainer.addChild(graphics);
    
    const textStyle = new (pixi as any).TextStyle({
      fontFamily: 'Arial',
      fontSize: 8,
      fill: 0xffffff,
    });
    const text = new (pixi as any).Text(gasName, textStyle);
    text.anchor.set(0.5);
    bubbleContainer.addChild(text);
    
    app.stage.addChild(bubbleContainer);
    
    gasBubbles.push({
      body: bubbleBody,
      sprite: bubbleContainer,
      createdAt: Date.now()
    });
  }
};

const triggerHeatWave = (x: number, y: number, heatLevel: number) => {
  const heatGraphics = new (pixi as any).Graphics();
  app.stage.addChild(heatGraphics);
  
  const maxRadius = heatLevel * 2.2;
  heatWaves.push({
    graphics: heatGraphics,
    x, y,
    maxRadius,
    currentRadius: 10,
    progress: 0
  });
  
  Object.keys(fruits).forEach((id) => {
    const f = fruits[id];
    if (!f) return;
    const pos = f.body.GetPosition();
    const type = f.body.GetUserData().type;
    const element = Fruits[type];
    
    if (element && (element as any).unstable) {
      const dx = pos.x - x;
      const dy = pos.y - y;
      const dist = Math.sqrt(dx * dx + dy * dy) * Ratio;
      
      if (dist <= maxRadius) {
        setTimeout(() => {
          decomposeElement(parseInt(id));
        }, 150 + Math.random() * 250);
      }
    }
  });
};

const decomposeElement = (id: number) => {
  const f = fruits[id];
  if (!f) return;
  
  const pos = f.body.GetPosition();
  const type = f.body.GetUserData().type;
  const element = Fruits[type];
  const decompProducts = (element as any).decompProducts as string[];
  if (!decompProducts) return;
  
  const prodTypes = decompProducts.map(name => Fruits.findIndex(el => el.name === name));
  if (prodTypes.includes(-1)) return;
  
  const equation = `${element.label} → ` + decompProducts.map(n => Fruits.find(el => el.name === n)?.label || n).join(' + ');
  reactionHistory.push(equation);
  
  const type1 = prodTypes[0];
  f.body.DestroyFixture(f.body.GetFixtureList()!);
  f.body.CreateFixture(fruitFixtureDefs[type1]);
  f.body.SetUserData({ ...f.body.GetUserData(), type: type1 });
  if (f.sprite.updateElement) {
    f.sprite.updateElement(type1);
  }
  
  if (prodTypes.length > 1) {
    const type2 = prodTypes[1];
    
    const newBodyDef = new b2.BodyDef();
    newBodyDef.type = b2.dynamicBody;
    newBodyDef.position.Set(pos.x + 0.15, pos.y - 0.15);
    
    const newBody = world.CreateBody(newBodyDef);
    newBody.CreateFixture(fruitFixtureDefs[type2]);
    
    const newId = fruitId++;
    newBody.SetUserData({ type: type2, id: newId });
    
    const sprite = createSprite(type2);
    app.stage.addChild(sprite);
    
    fruits[newId] = { body: newBody, sprite, spawnTime: Date.now() };
    
    newBody.ApplyLinearImpulse({ x: 0.1, y: -0.1 }, newBody.GetWorldCenter());
    f.body.ApplyLinearImpulse({ x: -0.1, y: 0.1 }, f.body.GetWorldCenter());
  }
  
  decompProducts.forEach(name => {
    const productEl = Fruits.find(el => el.name === name);
    if (name === 'CO2' || name === 'O2' || name === 'H2') {
      spawnGasBubbles(pos.x, pos.y, 4, productEl?.label || name);
    }
  });
  
  playSound('/sounds/merge.mp3');
};

const createSprite = (type: number, x = -299, y = -299) => {
  const element = Fruits[type];
  const container = new (pixi as any).Container();
  container.x = x;
  container.y = y;

  const graphics = new (pixi as any).Graphics();
  graphics.beginFill(element.color);
  graphics.lineStyle(2.5, 0xffffff, 0.9);
  graphics.drawCircle(0, 0, element.radius);
  graphics.endFill();
  container.addChild(graphics);

  const textStyle = new (pixi as any).TextStyle({
    fontFamily: 'Arial',
    fontSize: Math.max(12, element.radius * 0.65),
    fill: element.textColor,
    fontWeight: 'bold',
    align: 'center',
  });
  const text = new (pixi as any).Text(element.label, textStyle);
  text.anchor.set(0.5);
  container.addChild(text);

  container.anchor = { set() {} };
  
  container.updateElement = (newType: number) => {
    const newEl = Fruits[newType];
    graphics.clear();
    graphics.beginFill(newEl.color);
    graphics.lineStyle(2.5, 0xffffff, 0.9);
    graphics.drawCircle(0, 0, newEl.radius);
    graphics.endFill();
    
    text.text = newEl.label;
    text.style.fill = newEl.textColor;
    text.style.fontSize = Math.max(12, newEl.radius * 0.65);
  };

  return container;
};

const currentNextFruit = {
  current: 0,
  next: 0,
};
let currentFruitSprite: any;
let nextFruitSprite: any;
const setCurrentNextFruit = () => {
  let currentFruit = 0;
  let nextFruit = 0;
  Object.defineProperty(currentNextFruit, 'current', {
    get() {
      return currentFruit;
    },
    set(value) {
      currentFruit = value;
      if (currentFruitSprite && currentFruitSprite.updateElement) {
        currentFruitSprite.updateElement(value);
      }
    },
  });
  Object.defineProperty(currentNextFruit, 'next', {
    get() {
      return nextFruit;
    },
    set(value) {
      nextFruit = value;
      if (nextFruitSprite && nextFruitSprite.updateElement) {
        nextFruitSprite.updateElement(value);
      }
    },
  });
};
setCurrentNextFruit();
const createFruit = (id: number, x = Width / 2) => {
  playSound('/sounds/drop.mp3');
  let newX = x;
  if (x < 5) newX = 5;
  if (x > Width - 5) newX = Width - 5;
  const fruit = Fruits[id];
  const fruitBody = world.CreateBody(fruitBodyDef);
  fruitBody.SetSleepingAllowed(true);
  fruitBody.SetPositionXY(newX / Ratio, fruitDefaultY);
  fruitBody.CreateFixture(fruitFixtureDefs[id]);
  fruitBody.SetUserData({ type: id, id: fruitId });
  const sprite = createSprite(id);
  app.stage.addChild(sprite);
  fruits[fruitId++] = { body: fruitBody, sprite, spawnTime: Date.now() };
  currentNextFruit.current = currentNextFruit.next;
  
  // 从已解锁的初始/化学元素池中随机选择下一个
  const idx = Math.floor(Math.random() * unlockedElements.length);
  currentNextFruit.next = unlockedElements[idx];
};

const animationFruits: Array<{
  sprite: any;
  targetScale: number;
  currentScale: number;
  progress: number;
}> = [];

/** 两同种或可反应元素是否重叠（世界坐标） */
function areOverlapping(idA: number, idB: number): boolean {
  const fa = fruits[idA];
  const fb = fruits[idB];
  if (!fa || !fb) return false;
  const posA = fa.body.GetPosition();
  const posB = fb.body.GetPosition();
  const typeA = fa.body.GetUserData().type;
  const typeB = fb.body.GetUserData().type;
  
  const nameA = Fruits[typeA].name;
  const nameB = Fruits[typeB].name;
  const reaction = getReaction(nameA, nameB);
  if (!reaction) return false;
  
  const rA = Fruits[typeA].radius / Ratio;
  const rB = Fruits[typeB].radius / Ratio;
  const dx = posA.x - posB.x;
  const dy = posA.y - posB.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return dist <= rA + rB + OVERLAP_MARGIN;
}

const doWithContactedFruits = () => {
  contactedFruits.forEach((maxId, minId) => {
    if (!areOverlapping(minId, maxId)) return;
    let top = fruits[maxId];
    let bottom = fruits[minId];
    if (top.body.GetPosition().y > bottom.body.GetPosition().y) {
      const mid = top;
      top = bottom;
      bottom = mid;
    }
    
    const data = bottom.body.GetUserData();
    const topData = top.body.GetUserData();
    const nameA = Fruits[data.type].name;
    const nameB = Fruits[topData.type].name;
    const reaction = getReaction(nameA, nameB);
    if (!reaction) return;
    
    const productType = Fruits.findIndex(f => f.name === reaction.products[0]);
    if (productType === -1) return;
    
    bottom.body.DestroyFixture(bottom.body.GetFixtureList()!);
    bottom.body.CreateFixture(fruitFixtureDefs[productType]);
    bottom.body.SetUserData({ ...data, type: productType });
    
    mergingFruitSet.delete(minId);
    mergingFruitSet.delete(maxId);
    delete fruits[top.body.GetUserData().id];
    world.DestroyBody(top.body);
    app.stage.removeChild(top.sprite);
    
    const newFruit = Fruits[productType];
    if (bottom.sprite.updateElement) {
      bottom.sprite.updateElement(productType);
    }
    playSound('/sounds/merge.mp3');

    // 记录反应
    reactionHistory.push(reaction.equation);
    
    // 加入生成随机池
    if (!unlockedElements.includes(productType)) {
      unlockedElements.push(productType);
      console.log(`[Chemistry] Unlocked next random pool element: ${newFruit.label}`);
    }
    
    // 物理及反应特效
    const pos = bottom.body.GetPosition();
    if (reaction.gasCount && reaction.gasType) {
      const gasEl = Fruits.find(f => f.name === reaction.gasType);
      spawnGasBubbles(pos.x, pos.y, reaction.gasCount, gasEl?.label || reaction.gasType);
    }
    if (reaction.heat) {
      triggerHeatWave(pos.x, pos.y, reaction.heat);
    }

    // 添加缩放动画
    const targetScale = 1;
    const startScale = 0.5;
    bottom.sprite.scale.set(startScale);

    animationFruits.push({
      sprite: bottom.sprite,
      targetScale,
      currentScale: startScale,
      progress: 0,
    });
  });
  contactedFruits.clear();
};

/** 每帧检测同种或可反应元素是否重叠 */
function checkOverlapAndEnqueueMerge() {
  const ids = Object.keys(fruits).map(Number);
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const minId = Math.min(ids[i], ids[j]);
      const maxId = Math.max(ids[i], ids[j]);
      if (mergingFruitSet.has(minId) || mergingFruitSet.has(maxId)) continue;
      if (pendingMerges.has(minId) && pendingMerges.get(minId)!.maxId === maxId) continue;
      if (!areOverlapping(minId, maxId)) continue;
      pendingMerges.set(minId, { maxId, startTime: Date.now() });
      mergingFruitSet.add(minId);
      mergingFruitSet.add(maxId);
      return;
    }
  }
}


const loop = () => {
  const now = Date.now();
  pendingMerges.forEach((val, minId) => {
    if (!areOverlapping(minId, val.maxId)) {
      pendingMerges.delete(minId);
      mergingFruitSet.delete(minId);
      mergingFruitSet.delete(val.maxId);
      return;
    }
    if (now - val.startTime >= MERGE_DELAY_MS) {
      contactedFruits.set(minId, val.maxId);
      pendingMerges.delete(minId);
      mergingFruitSet.delete(minId);
      mergingFruitSet.delete(val.maxId);
    }
  });

  const physicsSubSteps = typeof wx !== 'undefined' ? 2 : 3;
  for (let step = 0; step < physicsSubSteps; step += 1) {
    world.Step(TimeStep, VelocityIterations, PositionIterations);
  }

  checkOverlapAndEnqueueMerge();
  doWithContactedFruits();

  // 更新气泡浮力和位置
  for (let i = gasBubbles.length - 1; i >= 0; i--) {
    const b = gasBubbles[i];
    b.body.ApplyForceToCenter({ x: 0, y: -0.005 }); // 微弱浮力
    const pos = b.body.GetPosition();
    b.sprite.x = pos.x * Ratio;
    b.sprite.y = pos.y * Ratio;
    
    const age = now - b.createdAt;
    if (pos.y * Ratio < TOP_LINE_Y || age > 2500) {
      world.DestroyBody(b.body);
      app.stage.removeChild(b.sprite);
      gasBubbles.splice(i, 1);
    }
  }

  // 更新热力波
  for (let i = heatWaves.length - 1; i >= 0; i--) {
    const hw = heatWaves[i];
    hw.progress += 0.04;
    if (hw.progress >= 1) {
      app.stage.removeChild(hw.graphics);
      heatWaves.splice(i, 1);
    } else {
      hw.currentRadius = hw.maxRadius * hw.progress;
      hw.graphics.clear();
      hw.graphics.lineStyle(3, 0xff3300, 1 - hw.progress);
      hw.graphics.beginFill(0xff8800, 0.15 * (1 - hw.progress));
      hw.graphics.drawCircle(hw.x * Ratio, hw.y * Ratio, hw.currentRadius);
      hw.graphics.endFill();
    }
  }

  // 更新合成动画（步进越小动画越慢）
  const ANIM_PROGRESS_STEP = 0.008;
  for (let i = animationFruits.length - 1; i >= 0; i--) {
    const anim = animationFruits[i];
    anim.progress += ANIM_PROGRESS_STEP;
    if (anim.progress >= 1) {
      anim.sprite.scale.set(anim.targetScale);
      animationFruits.splice(i, 1);
    } else {
      // 使用缓动函数 easeOutBack 让动画更生动
      const t = anim.progress;
      const c1 = 1.70158;
      const c3 = c1 + 1;
      const easeOutBack = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      const newScale = anim.currentScale + (anim.targetScale - anim.currentScale) * easeOutBack;
      anim.sprite.scale.set(newScale);
    }
  }

  let anyInWarningZone = false;
  Object.keys(fruits).forEach((id) => {
    const fruit = fruits[id];
    const { body, sprite } = fruit;
    const { x, y } = body.GetPosition();
    const angle = body.GetAngle();
    sprite.x = x * Ratio;
    sprite.y = y * Ratio;
    sprite.rotation = angle;

    const fruitAge = now - fruit.spawnTime;
    if (fruitAge < SPAWN_GRACE_MS) return;
    const fruitRadius = Fruits[body.GetUserData().type].radius;
    const fruitTop = y * Ratio - fruitRadius;

    if (fruitTop < WARNING_ZONE_TOP) anyInWarningZone = true;
    if (!gameOver && fruitTop < FAIL_TOP_THRESHOLD) {
      gameOver = true;
      gameOverCallback();
    }
  });

  // 红线：接近顶部时在距顶 TOP_LINE_Y 处闪烁（用 try-catch 防止 Pixi 版本差异导致报错卡死循环）
  try {
    if (dangerLine) {
      dangerLine.clear();
      if (!gameOver && anyInWarningZone) {
        const flash = 0.4 + 0.6 * Math.sin(now / 180);
        dangerLine.lineStyle(4, 0xff0000, flash);
        dangerLine.moveTo(0, TOP_LINE_Y);
        dangerLine.lineTo(Width, TOP_LINE_Y);
      }
    }
  } catch (e) {
    dangerLine = null;
  }

  if (typeof wx !== 'undefined') {
    app.render();
  }

  requestAnimationFrame(loop);
};

const rootElement = document.getElementById('root')!;
const WX_POST_INIT_RENDER_DIAGNOSTIC = false;
let lastClickTime = 0;
const tooFrequent = () => {
  const now = new Date().getTime();
  if (now - lastClickTime < 100) return true;
  lastClickTime = now;
  return false;
};

export const init = () => {
  console.log('游戏初始化开始');
  const canvas = document.getElementsByTagName('canvas')[0];
  const isWx = typeof wx !== 'undefined';
  const getScaleAndLeft = () => {
    if (isWx) {
      return {
        left: offsetX,
        scale: stageScale
      };
    }
    const left = parseFloat(getComputedStyle(rootElement).marginLeft) || 0;
    // @ts-ignore
    const transformStr = rootElement.childNodes[0]?.style?.transform || '';
    const scaleMatch = transformStr.match(/scale\(([^)]+)\)/);
    const scale = scaleMatch ? parseFloat(scaleMatch[1]) : 1;
    return { left, scale };
  };

  canvas.addEventListener('touchmove', (event) => {
    const { changedTouches } = event;
    if (changedTouches.length !== 1) return;
    const { left, scale } = getScaleAndLeft();
    const { clientX } = changedTouches[0];
    const newX = (clientX - left) / scale;
    currentFruitSprite.x = newX;
  });
  canvas.addEventListener('touchend', (event) => {
    if (tooFrequent()) return;
    const { changedTouches } = event;
    if (changedTouches.length !== 1) return;
    const { left, scale } = getScaleAndLeft();
    const { clientX } = changedTouches[0];
    const newX = (clientX - left) / scale;
    currentFruitSprite.x = Width / 2;
    // @ts-ignore
    createFruit(currentNextFruit.current, newX);
  });
  canvas.addEventListener('mousemove', (event) => {
    if ('ontouchend' in window) return;
    const { offsetX } = event;
    currentFruitSprite.x = offsetX;
  });
  canvas.addEventListener('click', (event) => {
    if ('ontouchend' in window) return;
    if (tooFrequent()) return;
    const { offsetX } = event;
    currentFruitSprite.x = offsetX;
    createFruit(currentNextFruit.current, offsetX);
  });
  createWall();
  currentFruitSprite = createSprite(currentNextFruit.current, Width / 2, fruitDefaultY * Ratio);
  nextFruitSprite = createSprite(currentNextFruit.next, Width / 2, 50);
  currentFruitSprite.visible = true;
  currentFruitSprite.alpha = 1;
  nextFruitSprite.visible = false; // 不展示“下一个水果”，只保留用于 RNG 与 setter

  app.stage.addChild(currentFruitSprite);
  // 不把 nextFruitSprite 加入舞台，顶部不再显示下一个水果

  // try {
  //   if (Graphics) {
  //     dangerLine = new Graphics();
  //     console.log('对色块Graphics进行渲染');
  //     app.stage.addChild(dangerLine);
  //   }
  // } catch (e) {
  //   console.warn('红线 Graphics 初始化失败，已跳过', e);
  //   dangerLine = null;
  // }

  console.log(`app.stage子元素数量: ${app.stage.children.length}`);
  console.log(`app.stage尺寸: width=${app.stage.width}, height=${app.stage.height}`);

  // 同种水果：关碰撞响应 + 沿接触法线抵消分离速度，实现“不弹、有点粘”
  const worldManifold = new (b2 as any).WorldManifold();
  const tempVec = new (b2 as any).Vec2();
  b2.ContactListener.prototype.PreSolve = (contact: any) => {
    const bodyA = contact.GetFixtureA().GetBody();
    const bodyB = contact.GetFixtureB().GetBody();
    const a = bodyA.GetUserData();
    const b = bodyB.GetUserData();
    if (a.type !== b.type || a.type >= 10) return;
    const minId = Math.min(a.id, b.id);
    const maxId = Math.max(a.id, b.id);
    contact.GetWorldManifold(worldManifold);
    const normal = worldManifold.normal;
    const vA = bodyA.GetLinearVelocity();
    const vB = bodyB.GetLinearVelocity();
    const dotA = (b2 as any).Vec2.DotVV(vA, normal);
    const dotB = (b2 as any).Vec2.DotVV(vB, normal);
    (b2 as any).Vec2.SubVV(vA, (b2 as any).Vec2.MulSV(dotA, normal, tempVec), tempVec);
    bodyA.SetLinearVelocity(tempVec);
    (b2 as any).Vec2.SubVV(vB, (b2 as any).Vec2.MulSV(dotB, normal, tempVec), tempVec);
    bodyB.SetLinearVelocity(tempVec);
    if (mergingFruitSet.has(minId) || mergingFruitSet.has(maxId)) {
      contact.SetEnabled(false);
      return;
    }
    if (pendingMerges.has(minId) && pendingMerges.get(minId)!.maxId === maxId) {
      contact.SetEnabled(false);
      return;
    }
    pendingMerges.set(minId, { maxId, startTime: Date.now() });
    mergingFruitSet.add(minId);
    mergingFruitSet.add(maxId);
    contact.SetEnabled(false);
  };
  loop();

  if (isWx && WX_POST_INIT_RENDER_DIAGNOSTIC) {
    console.log('[wx-render-check] before first render', {
      rendererWidth: app.renderer.width,
      rendererHeight: app.renderer.height,
      screenWidth: app.screen.width,
      screenHeight: app.screen.height,
      viewWidth: app.view.width,
      viewHeight: app.view.height,
      tickerStarted: app.ticker.started,
    });

    try {
      const gl = (app.renderer as any).gl;
      if (gl) {
        console.log('[wx-render-check] forcing raw clear on Pixi-owned WebGL context');
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, app.view.width, app.view.height);
        gl.disable(gl.SCISSOR_TEST);
        gl.clearColor(0.95, 0.1, 0.75, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (typeof gl.finish === 'function') gl.finish();
        console.log('[wx-render-check] raw clear on Pixi-owned context done', {
          drawingBufferWidth: gl.drawingBufferWidth,
          drawingBufferHeight: gl.drawingBufferHeight,
        });
      }
    } catch (e) {
      console.error('[wx-render-check] raw clear diagnostic failed', e);
    }
  }
};

// 保存游戏状态
export const saveGame = () => {
  const gameState = {
    fruits: Object.keys(fruits).map((id) => {
      const fruit = fruits[id];
      const position = fruit.body.GetPosition();
      return {
        id: parseInt(id),
        type: fruit.body.GetUserData().type,
        x: position.x,
        y: position.y,
        angle: fruit.body.GetAngle(),
      };
    }),
    fruitId,
    currentFruit: currentNextFruit.current,
    nextFruit: currentNextFruit.next,
  };
  localStorage.setItem('watermelonGame', JSON.stringify(gameState));
};

// 加载游戏状态
export const loadGame = () => {
  const savedData = localStorage.getItem('watermelonGame');
  if (!savedData) {
    return;
  }

  try {
    const gameState = JSON.parse(savedData);

    // 清空当前游戏
    clearGame();

    // 恢复水果
    gameState.fruits.forEach((savedFruit: any) => {
      const fruit = Fruits[savedFruit.type];
      const fruitBody = world.CreateBody(fruitBodyDef);
      fruitBody.SetSleepingAllowed(true);
      fruitBody.SetPositionXY(savedFruit.x, savedFruit.y);
      fruitBody.SetAngle(savedFruit.angle);
      fruitBody.CreateFixture(fruitFixtureDefs[savedFruit.type]);
      fruitBody.SetUserData({ type: savedFruit.type, id: savedFruit.id });

      const sprite = createSprite(savedFruit.type);
      sprite.x = savedFruit.x * Ratio;
      sprite.y = savedFruit.y * Ratio;
      sprite.rotation = savedFruit.angle;
      app.stage.addChild(sprite);

      // 为加载的水果设置一个较早的生成时间，避免被误判为触顶
      fruits[savedFruit.id] = {
        body: fruitBody,
        sprite,
        spawnTime: Date.now() - 10000 // 设置为10秒前生成
      };
    });

    // 恢复游戏状态
    fruitId = gameState.fruitId;
    currentNextFruit.current = gameState.currentFruit;
    currentNextFruit.next = gameState.nextFruit;
  } catch (error) {
    console.error('加载游戏失败:', error);
  }
};

// 清空游戏状态
export const clearGame = () => {
  // 删除所有水果
  Object.keys(fruits).forEach((id) => {
    const fruit = fruits[id];
    if (fruit) {
      world.DestroyBody(fruit.body);
      app.stage.removeChild(fruit.sprite);
    }
    delete fruits[id];
  });

  // 清除所有气泡
  gasBubbles.forEach((b) => {
    world.DestroyBody(b.body);
    app.stage.removeChild(b.sprite);
  });
  gasBubbles.length = 0;

  // 清除热力波
  heatWaves.forEach((hw) => {
    app.stage.removeChild(hw.graphics);
  });
  heatWaves.length = 0;

  // 清空化学反应统计
  reactionHistory.length = 0;
  unlockedElements.length = 0;
  unlockedElements.push(0, 1, 2, 3, 4, 5); // 重置为默认基础元素

  // 清空接触和合并状态
  contactedFruits.clear();
  pendingMerges.clear();
  mergingFruitSet.clear();

  // 重置水果ID和当前/下一个水果
  fruitId = 0;
  currentNextFruit.current = 0;
  currentNextFruit.next = 0;
  gameOver = false;
};
