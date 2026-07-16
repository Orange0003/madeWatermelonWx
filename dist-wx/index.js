"use strict";
const pixi = window.PIXI;
const Height = 1408;
let width = 704;
const { innerWidth, innerHeight } = window;
if (innerHeight > innerWidth * 1.3) {
  width = Height * innerWidth / innerHeight;
  if (width < 320) width = 320;
}
const Width = width;
const Ratio = 35;
const TimeStep = 1 / 120;
const VelocityIterations = 10;
const PositionIterations = 10;
const isMobile = "ontouchstart" in window || window.innerWidth < 768;
const Gravity = isMobile ? 8.5 : 6;
const Fruits = [
  { name: "/fruits/fruit_1.png", radius: 26, imgRadius: 26 },
  { name: "/fruits/fruit_2.png", radius: 39, imgRadius: 39 },
  { name: "/fruits/fruit_3.png", radius: 54, imgRadius: 54 },
  { name: "/fruits/fruit_4.png", radius: 59.5, imgRadius: 59.5 },
  { name: "/fruits/fruit_5.png", radius: 76, imgRadius: 76 },
  { name: "/fruits/fruit_6.png", radius: 91.5, imgRadius: 91.5 },
  { name: "/fruits/fruit_7.png", radius: 100, imgRadius: 93 },
  { name: "/fruits/fruit_8.png", radius: 115, imgRadius: 129 },
  { name: "/fruits/fruit_9.png", radius: 130, imgRadius: 154 },
  { name: "/fruits/fruit_10.png", radius: 140, imgRadius: 151 },
  { name: "/fruits/fruit_11.png", radius: 150, imgRadius: 202 }
];
var GLSL_TO_SINGLE_SETTERS = {
  float: function(gl, location, cv, v) {
    if (cv !== v) {
      cv.v = v;
      gl.uniform1f(location, v);
    }
  },
  vec2: function(gl, location, cv, v) {
    if (cv[0] !== v[0] || cv[1] !== v[1]) {
      cv[0] = v[0];
      cv[1] = v[1];
      gl.uniform2f(location, v[0], v[1]);
    }
  },
  vec3: function(gl, location, cv, v) {
    if (cv[0] !== v[0] || cv[1] !== v[1] || cv[2] !== v[2]) {
      cv[0] = v[0];
      cv[1] = v[1];
      cv[2] = v[2];
      gl.uniform3f(location, v[0], v[1], v[2]);
    }
  },
  int: function(gl, location, _cv, value) {
    gl.uniform1i(location, value);
  },
  ivec2: function(gl, location, _cv, value) {
    gl.uniform2i(location, value[0], value[1]);
  },
  ivec3: function(gl, location, _cv, value) {
    gl.uniform3i(location, value[0], value[1], value[2]);
  },
  ivec4: function(gl, location, _cv, value) {
    gl.uniform4i(location, value[0], value[1], value[2], value[3]);
  },
  uint: function(gl, location, _cv, value) {
    gl.uniform1ui(location, value);
  },
  uvec2: function(gl, location, _cv, value) {
    gl.uniform2ui(location, value[0], value[1]);
  },
  uvec3: function(gl, location, _cv, value) {
    gl.uniform3ui(location, value[0], value[1], value[2]);
  },
  uvec4: function(gl, location, _cv, value) {
    gl.uniform4ui(location, value[0], value[1], value[2], value[3]);
  },
  bool: function(gl, location, cv, v) {
    if (cv !== v) {
      cv.v = v;
      gl.uniform1i(location, Number(v));
    }
  },
  bvec2: function(gl, location, _cv, value) {
    gl.uniform2i(location, value[0], value[1]);
  },
  bvec3: function(gl, location, _cv, value) {
    gl.uniform3i(location, value[0], value[1], value[2]);
  },
  bvec4: function(gl, location, _cv, value) {
    gl.uniform4i(location, value[0], value[1], value[2], value[3]);
  },
  mat2: function(gl, location, _cv, value) {
    gl.uniformMatrix2fv(location, false, value);
  },
  mat3: function(gl, location, _cv, value) {
    gl.uniformMatrix3fv(location, false, value);
  },
  mat4: function(gl, location, _cv, value) {
    gl.uniformMatrix4fv(location, false, value);
  },
  sampler2D: function(gl, location, _cv, value) {
    gl.uniform1i(location, value);
  },
  samplerCube: function(gl, location, _cv, value) {
    gl.uniform1i(location, value);
  },
  sampler2DArray: function(gl, location, _cv, value) {
    gl.uniform1i(location, value);
  }
};
var GLSL_TO_ARRAY_SETTERS = {
  float: function(gl, location, _cv, value) {
    gl.uniform1fv(location, value);
  },
  vec2: function(gl, location, _cv, value) {
    gl.uniform2fv(location, value);
  },
  vec3: function(gl, location, _cv, value) {
    gl.uniform3fv(location, value);
  },
  vec4: function(gl, location, _cv, value) {
    gl.uniform4fv(location, value);
  },
  int: function(gl, location, _cv, value) {
    gl.uniform1iv(location, value);
  },
  ivec2: function(gl, location, _cv, value) {
    gl.uniform2iv(location, value);
  },
  ivec3: function(gl, location, _cv, value) {
    gl.uniform3iv(location, value);
  },
  ivec4: function(gl, location, _cv, value) {
    gl.uniform4iv(location, value);
  },
  uint: function(gl, location, _cv, value) {
    gl.uniform1uiv(location, value);
  },
  uvec2: function(gl, location, _cv, value) {
    gl.uniform2uiv(location, value);
  },
  uvec3: function(gl, location, _cv, value) {
    gl.uniform3uiv(location, value);
  },
  uvec4: function(gl, location, _cv, value) {
    gl.uniform4uiv(location, value);
  },
  bool: function(gl, location, _cv, value) {
    gl.uniform1iv(location, value);
  },
  bvec2: function(gl, location, _cv, value) {
    gl.uniform2iv(location, value);
  },
  bvec3: function(gl, location, _cv, value) {
    gl.uniform3iv(location, value);
  },
  bvec4: function(gl, location, _cv, value) {
    gl.uniform4iv(location, value);
  },
  sampler2D: function(gl, location, _cv, value) {
    gl.uniform1iv(location, value);
  },
  samplerCube: function(gl, location, _cv, value) {
    gl.uniform1iv(location, value);
  },
  sampler2DArray: function(gl, location, _cv, value) {
    gl.uniform1iv(location, value);
  }
};
function syncUniforms(group, uniformData, ud, uv, renderer) {
  var textureCount = 0;
  var v = null;
  var cv = null;
  var gl = renderer.gl;
  for (var i in group.uniforms) {
    var data = uniformData[i];
    var uvi = uv[i];
    var udi = ud[i];
    var gu = group.uniforms[i];
    if (!data) {
      if (gu.group) {
        renderer.shader.syncUniformGroup(uvi);
      }
      continue;
    }
    if (data.type === "float" && data.size === 1) {
      if (uvi !== udi.value) {
        udi.value = uvi;
        gl.uniform1f(udi.location, uvi);
      }
    } else if ((data.type === "sampler2D" || data.type === "samplerCube" || data.type === "sampler2DArray") && data.size === 1 && !data.isArray) {
      renderer.texture.bind(uvi, textureCount);
      if (udi.value !== textureCount) {
        udi.value = textureCount;
        gl.uniform1i(udi.location, textureCount);
      }
      textureCount++;
    } else if (data.type === "mat3" && data.size === 1) {
      if (gu.a !== void 0) {
        gl.uniformMatrix3fv(udi.location, false, uvi.toArray(true));
      } else {
        gl.uniformMatrix3fv(udi.location, false, uvi);
      }
    } else if (data.type === "vec2" && data.size === 1) {
      if (gu.x !== void 0) {
        cv = udi.value;
        v = uvi;
        if (cv[0] !== v.x || cv[1] !== v.y) {
          cv[0] = v.x;
          cv[1] = v.y;
          gl.uniform2f(udi.location, v.x, v.y);
        }
      } else {
        cv = udi.value;
        v = uvi;
        if (cv[0] !== v[0] || cv[1] !== v[1]) {
          cv[0] = v[0];
          cv[1] = v[1];
          gl.uniform2f(udi.location, v[0], v[1]);
        }
      }
    } else if (data.type === "vec4" && data.size === 1) {
      if (gu.width !== void 0) {
        cv = udi.value;
        v = uvi;
        if (cv[0] !== v.x || cv[1] !== v.y || cv[2] !== v.width || cv[3] !== v.height) {
          cv[0] = v.x;
          cv[1] = v.y;
          cv[2] = v.width;
          cv[3] = v.height;
          gl.uniform4f(udi.location, v.x, v.y, v.width, v.height);
        }
      } else {
        cv = udi.value;
        v = uvi;
        if (cv[0] !== v[0] || cv[1] !== v[1] || cv[2] !== v[2] || cv[3] !== v[3]) {
          cv[0] = v[0];
          cv[1] = v[1];
          cv[2] = v[2];
          cv[3] = v[3];
          gl.uniform4f(udi.location, v[0], v[1], v[2], v[3]);
        }
      }
    } else {
      var funcArray = data.size === 1 ? GLSL_TO_SINGLE_SETTERS : GLSL_TO_ARRAY_SETTERS;
      funcArray[data.type].call(null, gl, udi.location, udi.value, uvi);
    }
  }
}
function install(_a) {
  var ShaderSystem = _a.ShaderSystem;
  if (!ShaderSystem) {
    throw new Error("Unable to patch ShaderSystem, class not found.");
  }
  Object.assign(ShaderSystem.prototype, {
    systemCheck: function() {
    },
    syncUniforms: function(group, glProgram) {
      var _a2 = this, shader = _a2.shader, renderer = _a2.renderer;
      syncUniforms(group, shader.program.uniformData, glProgram.uniformData, group.uniforms, renderer);
    }
  });
}
const isWx$2 = typeof wx !== "undefined";
const wxCanvas = isWx$2 ? window.canvas : void 0;
const wxRenderWidth = isWx$2 && wxCanvas?.width ? wxCanvas.width : Width;
const wxRenderHeight = isWx$2 && wxCanvas?.height ? wxCanvas.height : Height;
function patchPixiResizeForWxScreenCanvas() {
  if (!isWx$2) return;
  const AbstractRenderer = pixi.AbstractRenderer;
  const rendererProto = AbstractRenderer?.prototype;
  if (!rendererProto || rendererProto.__wxScreenCanvasResizePatched) {
    return;
  }
  const originalResize = rendererProto.resize;
  rendererProto.resize = function resizeWxScreenCanvasSafely(desiredScreenWidth, desiredScreenHeight) {
    const view = this.view;
    const isWxScreenCanvas = !!view && view === window.canvas;
    if (!isWxScreenCanvas) {
      return originalResize.call(this, desiredScreenWidth, desiredScreenHeight);
    }
    const targetWidth = Math.round(desiredScreenWidth * this.resolution);
    const targetHeight = Math.round(desiredScreenHeight * this.resolution);
    const screenWidth = targetWidth / this.resolution;
    const screenHeight = targetHeight / this.resolution;
    if (!rendererProto.__wxScreenCanvasResizeLogged) {
      rendererProto.__wxScreenCanvasResizeLogged = true;
      console.log("[wx-pixi-context] skip Pixi canvas width/height reset on native screen canvas", {
        currentWidth: view.width,
        currentHeight: view.height,
        targetWidth,
        targetHeight
      });
    }
    this.screen.width = screenWidth;
    this.screen.height = screenHeight;
    if (this.autoDensity && view.style) {
      view.style.width = `${screenWidth}px`;
      view.style.height = `${screenHeight}px`;
    }
    this.emit("resize", screenWidth, screenHeight);
  };
  rendererProto.__wxScreenCanvasResizePatched = true;
}
function createWxWebGLContext() {
  if (!isWx$2) return void 0;
  const canvas2 = window.canvas;
  if (!canvas2 || typeof canvas2.getContext !== "function") {
    console.warn("[wx-pixi-context] screen canvas is unavailable");
    return void 0;
  }
  const contextAttrs = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: true,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false
  };
  const gl = canvas2.getContext("webgl", contextAttrs) || canvas2.getContext("experimental-webgl", contextAttrs);
  console.log("[wx-pixi-context] using precreated context", {
    hasContext: !!gl,
    width: canvas2.width,
    height: canvas2.height,
    contextAttrs
  });
  return gl || void 0;
}
const wxWebGLContext = createWxWebGLContext();
if (pixi) {
  try {
    install(pixi);
  } catch (e) {
    console.warn("Failed to install @pixi/unsafe-eval:", e);
  }
}
patchPixiResizeForWxScreenCanvas();
const app = new pixi.Application({
  width: wxRenderWidth,
  height: wxRenderHeight,
  antialias: false,
  autoStart: !isWx$2,
  sharedTicker: false,
  backgroundColor: 16771229,
  backgroundAlpha: 1,
  clearBeforeRender: true,
  preserveDrawingBuffer: false,
  useContextAlpha: !isWx$2,
  view: isWx$2 ? window.canvas : void 0,
  context: isWx$2 ? wxWebGLContext : void 0
});
let stageScale = 1;
let offsetX = 0;
let offsetY = 0;
if (isWx$2) {
  stageScale = Math.min(wxRenderWidth / Width, wxRenderHeight / Height);
  offsetX = (wxRenderWidth - Width * stageScale) / 2;
  offsetY = (wxRenderHeight - Height * stageScale) / 2;
  app.stop();
  app.stage.scale.set(stageScale);
  app.stage.position.set(offsetX, offsetY);
  console.log("[wx-pixi-context] stage fit", {
    renderWidth: wxRenderWidth,
    renderHeight: wxRenderHeight,
    stageScale,
    offsetX,
    offsetY
  });
}
const b2 = window.b2;
const isWx$1 = typeof wx !== "undefined";
const base$1 = "";
const basePath$1 = base$1.replace(/\/+$/, "") || "";
function resolveUrl(path) {
  const p = path.startsWith("/") ? path.slice(1) : path;
  if (isWx$1) {
    return `sub_resources/${p}`;
  }
  return basePath$1 ? `${basePath$1}/${p}` : `/${p}`;
}
const audioCache = {};
function playSound(url, volume = 1) {
  if (!url) return;
  const fullUrl = resolveUrl(url);
  try {
    let el = audioCache[fullUrl];
    if (!el) {
      el = new Audio(fullUrl);
      audioCache[fullUrl] = el;
    }
    el.volume = Math.max(0, Math.min(1, volume));
    el.currentTime = 0;
    el.play().catch(() => {
    });
  } catch {
  }
}
const { Sprite, Loader: Loader$1 } = pixi;
pixi.Graphics;
const world = new b2.World({ x: 0, y: Gravity });
function getPlaceholderTexture() {
  const key = "__placeholder";
  let t = Loader$1.shared.resources[key]?.texture;
  if (t) return t;
  const T = pixi.Texture;
  if (T?.WHITE) return T.WHITE;
  if (T?.EMPTY) return T.EMPTY;
  return null;
}
const TOP_LINE_Y = 20;
const WARNING_ZONE_TOP = 80;
const FAIL_TOP_THRESHOLD = 20;
const SPAWN_GRACE_MS = 1800;
let gameOver = false;
let gameOverCallback = () => {
};
const setGameOverCallback = (cb) => {
  gameOverCallback = cb;
};
let dangerLine;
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
    { x: Width / Ratio, y: 0 / Ratio }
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
  fixtureDef.density = 0.03;
  fixtureDef.friction = 0.6;
  fixtureDef.restitution = 0;
  fixtureDef.shape = new b2.CircleShape(fruit.radius / Ratio);
  fixtureDef.filter.groupIndex = 1;
  return fixtureDef;
});
let fruitId = 0;
const fruits = {};
const contactedFruits = /* @__PURE__ */ new Map();
const pendingMerges = /* @__PURE__ */ new Map();
const MERGE_DELAY_MS = 100;
const OVERLAP_MARGIN = 0.05;
const mergingFruitSet = /* @__PURE__ */ new Set();
const createSprite = (type, x = -299, y = -299) => {
  const fruit = Fruits[type];
  const sprite = new Sprite();
  sprite.anchor.set(0.5);
  sprite.x = x;
  sprite.y = y;
  const texture = Loader$1.shared.resources[fruit.name]?.texture;
  if (!texture) {
    console.error(`纹理未找到: ${fruit.name}，请确保 public/fruits/ 下有对应图片`);
    console.log("Loader.resources 中的键:", Object.keys(Loader$1.shared.resources || {}));
  }
  const tex = texture || Loader$1.shared.resources["/fruits/fruit_1.png"]?.texture || getPlaceholderTexture();
  if (tex) sprite.texture = tex;
  sprite.scale.set(fruit.radius / fruit.imgRadius);
  return sprite;
};
const currentNextFruit = {
  current: 0,
  next: 0
};
let currentFruitSprite;
let nextFruitSprite;
const setCurrentNextFruit = () => {
  let currentFruit = 0;
  let nextFruit = 0;
  Object.defineProperty(currentNextFruit, "current", {
    get() {
      return currentFruit;
    },
    set(value) {
      currentFruit = value;
      const fruit = Fruits[value];
      const tex = Loader$1.shared.resources[fruit.name]?.texture;
      if (tex) currentFruitSprite.texture = tex;
      currentFruitSprite.scale.set(fruit.radius / fruit.imgRadius);
    }
  });
  Object.defineProperty(currentNextFruit, "next", {
    get() {
      return nextFruit;
    },
    set(value) {
      nextFruit = value;
      const fruit = Fruits[value];
      const tex = Loader$1.shared.resources[fruit.name]?.texture;
      if (tex) nextFruitSprite.texture = tex;
      nextFruitSprite.scale.set(fruit.radius / fruit.imgRadius);
    }
  });
};
setCurrentNextFruit();
const createFruit = (id, x = Width / 2) => {
  playSound("/sounds/drop.mp3");
  let newX = x;
  if (x < 5) newX = 5;
  if (x > Width - 5) newX = Width - 5;
  const fruitBody = world.CreateBody(fruitBodyDef);
  fruitBody.SetSleepingAllowed(true);
  fruitBody.SetPositionXY(newX / Ratio, fruitDefaultY);
  fruitBody.CreateFixture(fruitFixtureDefs[id]);
  fruitBody.SetUserData({ type: id, id: fruitId });
  const sprite = createSprite(id);
  app.stage.addChild(sprite);
  fruits[fruitId++] = { body: fruitBody, sprite, spawnTime: Date.now() };
  currentNextFruit.current = currentNextFruit.next;
  if (fruitId < 4) currentNextFruit.next = Math.floor(Math.random() * 2);
  else if (fruitId < 8) currentNextFruit.next = Math.floor(Math.random() * 3);
  else if (fruitId < 16) currentNextFruit.next = Math.round(Math.random() * 3.5);
  else currentNextFruit.next = Math.round(Math.random() * 4);
};
const animationFruits = [];
function areOverlapping(idA, idB) {
  const fa = fruits[idA];
  const fb = fruits[idB];
  if (!fa || !fb) return false;
  const posA = fa.body.GetPosition();
  const posB = fb.body.GetPosition();
  const typeA = fa.body.GetUserData().type;
  const typeB = fb.body.GetUserData().type;
  if (typeA !== typeB || typeA >= 10) return false;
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
    bottom.body.DestroyFixture(bottom.body.GetFixtureList());
    const data = bottom.body.GetUserData();
    bottom.body.CreateFixture(fruitFixtureDefs[data.type + 1]);
    bottom.body.SetUserData({ ...data, type: data.type + 1 });
    mergingFruitSet.delete(minId);
    mergingFruitSet.delete(maxId);
    delete fruits[top.body.GetUserData().id];
    world.DestroyBody(top.body);
    app.stage.removeChild(top.sprite);
    const newFruit = Fruits[data.type + 1];
    bottom.sprite.texture = Loader$1.shared.resources[newFruit.name].texture;
    playSound("/sounds/merge.mp3");
    const targetScale = newFruit.radius / newFruit.imgRadius;
    const startScale = targetScale * 0.5;
    bottom.sprite.scale.set(startScale);
    animationFruits.push({
      sprite: bottom.sprite,
      targetScale,
      currentScale: startScale,
      progress: 0
    });
  });
  contactedFruits.clear();
};
function checkOverlapAndEnqueueMerge() {
  const ids = Object.keys(fruits).map(Number);
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const minId = Math.min(ids[i], ids[j]);
      const maxId = Math.max(ids[i], ids[j]);
      if (mergingFruitSet.has(minId) || mergingFruitSet.has(maxId)) continue;
      if (pendingMerges.has(minId) && pendingMerges.get(minId).maxId === maxId) continue;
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
  const physicsSubSteps = typeof wx !== "undefined" ? 2 : 3;
  for (let step = 0; step < physicsSubSteps; step += 1) {
    world.Step(TimeStep, VelocityIterations, PositionIterations);
  }
  checkOverlapAndEnqueueMerge();
  doWithContactedFruits();
  const ANIM_PROGRESS_STEP = 8e-3;
  for (let i = animationFruits.length - 1; i >= 0; i--) {
    const anim = animationFruits[i];
    anim.progress += ANIM_PROGRESS_STEP;
    if (anim.progress >= 1) {
      anim.sprite.scale.set(anim.targetScale);
      animationFruits.splice(i, 1);
    } else {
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
  try {
    if (dangerLine) {
      dangerLine.clear();
      if (!gameOver && anyInWarningZone) {
        const flash = 0.4 + 0.6 * Math.sin(now / 180);
        dangerLine.lineStyle(4, 16711680, flash);
        dangerLine.moveTo(0, TOP_LINE_Y);
        dangerLine.lineTo(Width, TOP_LINE_Y);
      }
    }
  } catch (e) {
    dangerLine = null;
  }
  if (typeof wx !== "undefined") {
    app.render();
  }
  requestAnimationFrame(loop);
};
const rootElement = document.getElementById("root");
let lastClickTime = 0;
const tooFrequent = () => {
  const now = (/* @__PURE__ */ new Date()).getTime();
  if (now - lastClickTime < 100) return true;
  lastClickTime = now;
  return false;
};
const init = () => {
  console.log("游戏初始化开始");
  const canvas2 = document.getElementsByTagName("canvas")[0];
  const isWx2 = typeof wx !== "undefined";
  const getScaleAndLeft = () => {
    if (isWx2) {
      return {
        left: offsetX,
        scale: stageScale
      };
    }
    const left = parseFloat(getComputedStyle(rootElement).marginLeft) || 0;
    const transformStr = rootElement.childNodes[0]?.style?.transform || "";
    const scaleMatch = transformStr.match(/scale\(([^)]+)\)/);
    const scale = scaleMatch ? parseFloat(scaleMatch[1]) : 1;
    return { left, scale };
  };
  canvas2.addEventListener("touchmove", (event) => {
    const { changedTouches } = event;
    if (changedTouches.length !== 1) return;
    const { left, scale } = getScaleAndLeft();
    const { clientX } = changedTouches[0];
    const newX = (clientX - left) / scale;
    currentFruitSprite.x = newX;
  });
  canvas2.addEventListener("touchend", (event) => {
    if (tooFrequent()) return;
    const { changedTouches } = event;
    if (changedTouches.length !== 1) return;
    const { left, scale } = getScaleAndLeft();
    const { clientX } = changedTouches[0];
    const newX = (clientX - left) / scale;
    currentFruitSprite.x = Width / 2;
    createFruit(currentNextFruit.current, newX);
  });
  canvas2.addEventListener("mousemove", (event) => {
    if ("ontouchend" in window) return;
    const { offsetX: offsetX2 } = event;
    currentFruitSprite.x = offsetX2;
  });
  canvas2.addEventListener("click", (event) => {
    if ("ontouchend" in window) return;
    if (tooFrequent()) return;
    const { offsetX: offsetX2 } = event;
    currentFruitSprite.x = offsetX2;
    createFruit(currentNextFruit.current, offsetX2);
  });
  createWall();
  currentFruitSprite = createSprite(currentNextFruit.current, Width / 2, fruitDefaultY * Ratio);
  nextFruitSprite = createSprite(currentNextFruit.next, Width / 2, 50);
  currentFruitSprite.visible = true;
  currentFruitSprite.alpha = 1;
  nextFruitSprite.visible = false;
  app.stage.addChild(currentFruitSprite);
  console.log(`app.stage子元素数量: ${app.stage.children.length}`);
  console.log(`app.stage尺寸: width=${app.stage.width}, height=${app.stage.height}`);
  const worldManifold = new b2.WorldManifold();
  const tempVec = new b2.Vec2();
  b2.ContactListener.prototype.PreSolve = (contact) => {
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
    const dotA = b2.Vec2.DotVV(vA, normal);
    const dotB = b2.Vec2.DotVV(vB, normal);
    b2.Vec2.SubVV(vA, b2.Vec2.MulSV(dotA, normal, tempVec), tempVec);
    bodyA.SetLinearVelocity(tempVec);
    b2.Vec2.SubVV(vB, b2.Vec2.MulSV(dotB, normal, tempVec), tempVec);
    bodyB.SetLinearVelocity(tempVec);
    if (mergingFruitSet.has(minId) || mergingFruitSet.has(maxId)) {
      contact.SetEnabled(false);
      return;
    }
    if (pendingMerges.has(minId) && pendingMerges.get(minId).maxId === maxId) {
      contact.SetEnabled(false);
      return;
    }
    pendingMerges.set(minId, { maxId, startTime: Date.now() });
    mergingFruitSet.add(minId);
    mergingFruitSet.add(maxId);
    contact.SetEnabled(false);
  };
  loop();
};
const saveGame = () => {
  const gameState = {
    fruits: Object.keys(fruits).map((id) => {
      const fruit = fruits[id];
      const position = fruit.body.GetPosition();
      return {
        id: parseInt(id),
        type: fruit.body.GetUserData().type,
        x: position.x,
        y: position.y,
        angle: fruit.body.GetAngle()
      };
    }),
    fruitId,
    currentFruit: currentNextFruit.current,
    nextFruit: currentNextFruit.next
  };
  localStorage.setItem("watermelonGame", JSON.stringify(gameState));
};
const loadGame = () => {
  const savedData = localStorage.getItem("watermelonGame");
  if (!savedData) {
    return;
  }
  try {
    const gameState = JSON.parse(savedData);
    clearGame();
    gameState.fruits.forEach((savedFruit) => {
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
      fruits[savedFruit.id] = {
        body: fruitBody,
        sprite,
        spawnTime: Date.now() - 1e4
        // 设置为10秒前生成
      };
    });
    fruitId = gameState.fruitId;
    currentNextFruit.current = gameState.currentFruit;
    currentNextFruit.next = gameState.nextFruit;
  } catch (error) {
    console.error("加载游戏失败:", error);
  }
};
const clearGame = () => {
  Object.keys(fruits).forEach((id) => {
    const fruit = fruits[id];
    world.DestroyBody(fruit.body);
    app.stage.removeChild(fruit.sprite);
    delete fruits[id];
  });
  contactedFruits.clear();
  pendingMerges.clear();
  mergingFruitSet.clear();
  fruitId = 0;
  currentNextFruit.current = 0;
  currentNextFruit.next = 0;
  gameOver = false;
};
const isWx = typeof wx !== "undefined";
if (!isWx) {
  let deferredPrompt;
  console.log("=== PWA 调试信息 ===");
  console.log("Service Worker 支持:", "serviceWorker" in navigator);
  console.log("beforeinstallprompt 支持:", "onbeforeinstallprompt" in window);
  window.addEventListener("beforeinstallprompt", (e) => {
    console.log("=== beforeinstallprompt 事件触发 ===");
    e.preventDefault();
    deferredPrompt = e;
    console.log("安装提示已保存，可以显示安装按钮");
    const installBtn = document.getElementById("installBtn");
    if (installBtn) {
      installBtn.style.display = "block";
      console.log("安装按钮已显示");
      installBtn.addEventListener("click", () => {
        console.log("用户点击了安装按钮");
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then((choiceResult) => {
          if (choiceResult.outcome === "accepted") {
            console.log("用户接受了安装提示");
          } else {
            console.log("用户拒绝了安装提示");
          }
          deferredPrompt = null;
          if (installBtn) {
            installBtn.style.display = "none";
          }
        });
      });
    }
  });
  window.addEventListener("appinstalled", () => {
    console.log("=== 应用已安装 ===");
    const installBtn = document.getElementById("installBtn");
    if (installBtn) {
      installBtn.style.display = "none";
    }
  });
}
const { Loader } = pixi;
const base = "";
const basePath = isWx ? "" : base.replace(/\/+$/, "") || "";
const images = Fruits.map((i) => {
  const name = i.name.startsWith("/") ? i.name.slice(1) : i.name;
  return isWx ? name : basePath ? basePath + "/" + name : "/" + name;
});
function loadImagesWx() {
  return new Promise((resolve) => {
    let loaded = 0;
    const total = Fruits.length;
    if (total === 0) {
      resolve();
      return;
    }
    Fruits.forEach((f, idx) => {
      const img = wx.createImage();
      img.onload = () => {
        const BaseImageResource = pixi.resources?.BaseImageResource || pixi.BaseImageResource;
        const resource = new BaseImageResource(img);
        resource.url = images[idx];
        const baseTexture = new pixi.BaseTexture(resource);
        const texture = new pixi.Texture(baseTexture);
        pixi.utils.TextureCache[f.name] = texture;
        pixi.utils.TextureCache[images[idx]] = texture;
        if (!Loader.shared.resources[f.name]) {
          Loader.shared.resources[f.name] = { texture, url: f.name, name: f.name };
        }
        if (!Loader.shared.resources[images[idx]]) {
          Loader.shared.resources[images[idx]] = { texture, url: images[idx], name: images[idx] };
        }
        loaded++;
        if (loaded === total) resolve();
      };
      img.onerror = () => {
        console.warn("图片加载失败:", images[idx]);
        loaded++;
        if (loaded === total) resolve();
      };
      img.src = images[idx];
    });
  });
}
let root = null;
let canvas = null;
if (!isWx) {
  root = document.getElementById("root");
  canvas = app.view;
  root.appendChild(canvas);
}
if (typeof Loader.shared.reset === "function") Loader.shared.reset();
function onLoadComplete() {
  console.log("纹理加载完成");
  Fruits.forEach((f, idx) => {
    const tex = pixi.utils.TextureCache[f.name] || pixi.utils.TextureCache[images[idx]];
    if (!tex) {
      hasTextureError = true;
    }
    console.log(`${f.name}: 纹理存在=${!!tex}`);
  });
  if (hasTextureError) showTextureTip();
  setGameOverCallback(() => {
    if (isWx) {
      wx.showModal({
        title: "游戏结束",
        content: "大西瓜合成失败了，重新来过吧！",
        confirmText: "重新开始",
        showCancel: false,
        success() {
          clearGame();
        }
      });
    } else {
      const el = document.getElementById("failOverlay");
      if (el) el.style.display = "flex";
    }
  });
  init();
}
if (isWx) {
  console.log("开始加载分包 sub_resources...");
  wx.loadSubpackage({
    name: "sub_resources",
    success: () => {
      console.log("分包 sub_resources 加载成功，开始加载纹理（wx）...", images);
      loadImagesWx().then(onLoadComplete);
    },
    fail: (err) => {
      console.error("分包 sub_resources 加载失败:", err);
      loadImagesWx().then(onLoadComplete);
    }
  });
} else {
  console.log("开始加载纹理...", images);
  Loader.shared.add(images).load((loader, resources) => {
    Fruits.forEach((f, idx) => {
      const res = resources[images[idx]] || resources[f.name];
      if (res?.texture && !resources[f.name]) resources[f.name] = res;
    });
    onLoadComplete();
  });
}
let hasTextureError = false;
Loader.shared.onError.add((error) => {
  hasTextureError = true;
  console.warn("纹理加载失败（请将 fruit_1.png～fruit_11.png 放入 public/fruits/ 目录）:", error?.message || error);
});
function showTextureTip() {
  if (isWx) return;
  const el = document.getElementById("textureTip");
  if (el) {
    el.style.display = "block";
  }
}
Loader.shared.onProgress.add((loader) => {
  console.log(`加载进度: ${loader.progress}%`);
});
if (!isWx && canvas && root) {
  const resetSize = () => {
    const { innerWidth: innerWidth2, innerHeight: innerHeight2 } = window;
    document.body.style.height = `${innerHeight2}px`;
    if (innerWidth2 / innerHeight2 > Width / Height) {
      root.style.height = `${innerHeight2}px`;
      root.style.width = `${innerHeight2 / Height * Width}px`;
      canvas.style.transform = `scale(${innerHeight2 / Height})`;
    } else {
      root.style.width = `${innerWidth2}px`;
      root.style.height = `${innerWidth2 / Width * Height}px`;
      canvas.style.transform = `scale(${innerWidth2 / Width})`;
    }
  };
  canvas.style.width = `${Width}px`;
  canvas.style.height = `${Height}px`;
  resetSize();
  window.onresize = resetSize;
}
if (!isWx) {
  document.getElementById("saveBtn")?.addEventListener("click", saveGame);
  document.getElementById("loadBtn")?.addEventListener("click", loadGame);
  document.getElementById("clearBtn")?.addEventListener("click", clearGame);
  document.getElementById("failConfirmBtn")?.addEventListener("click", () => {
    clearGame();
    const el = document.getElementById("failOverlay");
    if (el) el.style.display = "none";
  });
  document.getElementById("textureTipClose")?.addEventListener("click", () => {
    document.getElementById("textureTip").style.display = "none";
  });
}
