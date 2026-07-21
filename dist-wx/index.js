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
  { name: "H", label: "H", radius: 24, imgRadius: 24, color: 9684477, textColor: 1981066 },
  // 0: 氢
  { name: "O", label: "O", radius: 28, imgRadius: 28, color: 16557477, textColor: 8330525 },
  // 1: 氧
  { name: "C", label: "C", radius: 32, imgRadius: 32, color: 7041664, textColor: 16777215 },
  // 2: 碳
  { name: "Na", label: "Na", radius: 36, imgRadius: 36, color: 16638023, textColor: 7421714 },
  // 3: 钠
  { name: "Cl", label: "Cl", radius: 38, imgRadius: 38, color: 8843180, textColor: 1332013 },
  // 4: 氯
  { name: "Zn", label: "Zn", radius: 42, imgRadius: 42, color: 10875900, textColor: 1461859 },
  // 5: 锌
  { name: "H2", label: "H₂", radius: 46, imgRadius: 46, color: 12573694, textColor: 1982639 },
  // 6: 氢气
  { name: "O2", label: "O₂", radius: 52, imgRadius: 52, color: 16698058, textColor: 10033947 },
  // 7: 氧气
  { name: "CO2", label: "CO₂", radius: 58, imgRadius: 58, color: 4937059, textColor: 16382715 },
  // 8: 二氧化碳
  { name: "H2O", label: "H₂O", radius: 64, imgRadius: 64, color: 3900150, textColor: 16777215 },
  // 9: 水
  { name: "NaCl", label: "NaCl", radius: 70, imgRadius: 70, color: 15987958, textColor: 2042167 },
  // 10: 食盐
  { name: "HCl", label: "HCl", radius: 76, imgRadius: 76, color: 11006928, textColor: 417606 },
  // 11: 盐酸
  { name: "NaOH", label: "NaOH", radius: 82, imgRadius: 82, color: 16707722, textColor: 8736014 },
  // 12: 氢氧化钠
  { name: "H2CO3", label: "H₂CO₃", radius: 90, imgRadius: 90, color: 14870768, textColor: 3359061, unstable: true, decompProducts: ["H2O", "CO2"] },
  // 13: 碳酸
  { name: "ZnCl2", label: "ZnCl₂", radius: 100, imgRadius: 100, color: 10090212, textColor: 1138265 }
  // 14: 氯化锌
];
const ChemicalReactions = {
  "H+H": { equation: "2H → H₂", products: ["H2"], type: "化合反应" },
  "O+O": { equation: "2O → O₂", products: ["O2"], type: "化合反应" },
  "H2+O2": { equation: "2H₂ + O₂ → 2H₂O", products: ["H2O"], type: "化合反应 / 氧化还原反应", heat: 80 },
  "C+O2": { equation: "C + O₂ → CO₂", products: ["CO2"], type: "化合反应 / 氧化还原反应", heat: 60 },
  "Na+Cl": { equation: "2Na + Cl₂ → 2NaCl", products: ["NaCl"], type: "化合反应 / 氧化还原反应", heat: 40 },
  "H2+Cl": { equation: "H₂ + Cl₂ → 2HCl", products: ["HCl"], type: "化合反应 / 氧化还原反应", heat: 30 },
  "H2O+CO2": { equation: "H₂O + CO₂ → H₂CO₃", products: ["H2CO3"], type: "化合反应" },
  "Zn+HCl": { equation: "Zn + 2HCl → ZnCl₂ + H₂↑", products: ["ZnCl2"], type: "置换反应", gasCount: 6, gasType: "H2" },
  "HCl+NaOH": { equation: "HCl + NaOH → NaCl + H₂O", products: ["NaCl", "H2O"], type: "复分解反应 / 中和反应", heat: 50 }
};
function getReaction(nameA, nameB) {
  const key1 = `${nameA}+${nameB}`;
  if (ChemicalReactions[key1]) return ChemicalReactions[key1];
  const key2 = `${nameB}+${nameA}`;
  if (ChemicalReactions[key2]) return ChemicalReactions[key2];
  return null;
}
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
if (pixi && pixi.resources && pixi.resources.CanvasResource) {
  const CanvasResource = pixi.resources.CanvasResource;
  const originalTest = CanvasResource.test;
  CanvasResource.test = function(source) {
    if (source && typeof source.getContext === "function") {
      return true;
    }
    return originalTest(source);
  };
}
pixi.Graphics;
const world = new b2.World({ x: 0, y: Gravity });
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
const reactionHistory = [];
const unlockedElements = [0, 1, 2, 3, 4, 5];
const gasBubbles = [];
const heatWaves = [];
const spawnGasBubbles = (x, y, count, gasName) => {
  for (let i = 0; i < count; i++) {
    const bubbleBodyDef = new b2.BodyDef();
    bubbleBodyDef.type = b2.dynamicBody;
    const rx = x + (Math.random() - 0.5) * 0.4;
    const ry = y + (Math.random() - 0.5) * 0.4;
    bubbleBodyDef.position.Set(rx, ry);
    const bubbleBody = world.CreateBody(bubbleBodyDef);
    const bubbleFixtureDef = new b2.FixtureDef();
    bubbleFixtureDef.density = 1e-3;
    bubbleFixtureDef.friction = 0.1;
    bubbleFixtureDef.restitution = 0.6;
    bubbleFixtureDef.shape = new b2.CircleShape(8 / Ratio);
    bubbleFixtureDef.isSensor = true;
    bubbleBody.CreateFixture(bubbleFixtureDef);
    const bubbleContainer = new pixi.Container();
    const graphics = new pixi.Graphics();
    graphics.beginFill(16777215, 0.4);
    graphics.lineStyle(1, 16777215, 0.8);
    graphics.drawCircle(0, 0, 8);
    graphics.endFill();
    bubbleContainer.addChild(graphics);
    const textStyle = new pixi.TextStyle({
      fontFamily: "Arial",
      fontSize: 8,
      fill: 16777215
    });
    const text = new pixi.Text(gasName, textStyle);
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
const triggerHeatWave = (x, y, heatLevel) => {
  const heatGraphics = new pixi.Graphics();
  app.stage.addChild(heatGraphics);
  const maxRadius = heatLevel * 2.2;
  heatWaves.push({
    graphics: heatGraphics,
    x,
    y,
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
    if (element && element.unstable) {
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
const decomposeElement = (id) => {
  const f = fruits[id];
  if (!f) return;
  const pos = f.body.GetPosition();
  const type = f.body.GetUserData().type;
  const element = Fruits[type];
  const decompProducts = element.decompProducts;
  if (!decompProducts) return;
  const prodTypes = decompProducts.map((name) => Fruits.findIndex((el) => el.name === name));
  if (prodTypes.includes(-1)) return;
  const equation = `${element.label} → ` + decompProducts.map((n) => Fruits.find((el) => el.name === n)?.label || n).join(" + ");
  reactionHistory.push(equation);
  const type1 = prodTypes[0];
  f.body.DestroyFixture(f.body.GetFixtureList());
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
  decompProducts.forEach((name) => {
    const productEl = Fruits.find((el) => el.name === name);
    if (name === "CO2" || name === "O2" || name === "H2") {
      spawnGasBubbles(pos.x, pos.y, 4, productEl?.label || name);
    }
  });
  playSound("/sounds/merge.mp3");
};
const createSprite = (type, x = -299, y = -299) => {
  const element = Fruits[type];
  const container = new pixi.Container();
  container.x = x;
  container.y = y;
  const graphics = new pixi.Graphics();
  graphics.beginFill(element.color);
  graphics.lineStyle(2.5, 16777215, 0.9);
  graphics.drawCircle(0, 0, element.radius);
  graphics.endFill();
  container.addChild(graphics);
  const textStyle = new pixi.TextStyle({
    fontFamily: "Arial",
    fontSize: Math.max(12, element.radius * 0.65),
    fill: element.textColor,
    fontWeight: "bold",
    align: "center"
  });
  const text = new pixi.Text(element.label, textStyle);
  text.anchor.set(0.5);
  container.addChild(text);
  container.anchor = { set() {
  } };
  container.updateElement = (newType) => {
    const newEl = Fruits[newType];
    graphics.clear();
    graphics.beginFill(newEl.color);
    graphics.lineStyle(2.5, 16777215, 0.9);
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
      if (currentFruitSprite && currentFruitSprite.updateElement) {
        currentFruitSprite.updateElement(value);
      }
    }
  });
  Object.defineProperty(currentNextFruit, "next", {
    get() {
      return nextFruit;
    },
    set(value) {
      nextFruit = value;
      if (nextFruitSprite && nextFruitSprite.updateElement) {
        nextFruitSprite.updateElement(value);
      }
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
  const idx = Math.floor(Math.random() * unlockedElements.length);
  currentNextFruit.next = unlockedElements[idx];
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
    const productType = Fruits.findIndex((f) => f.name === reaction.products[0]);
    if (productType === -1) return;
    bottom.body.DestroyFixture(bottom.body.GetFixtureList());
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
    playSound("/sounds/merge.mp3");
    reactionHistory.push(reaction.equation);
    if (!unlockedElements.includes(productType)) {
      unlockedElements.push(productType);
      console.log(`[Chemistry] Unlocked next random pool element: ${newFruit.label}`);
    }
    const pos = bottom.body.GetPosition();
    if (reaction.gasCount && reaction.gasType) {
      const gasEl = Fruits.find((f) => f.name === reaction.gasType);
      spawnGasBubbles(pos.x, pos.y, reaction.gasCount, gasEl?.label || reaction.gasType);
    }
    if (reaction.heat) {
      triggerHeatWave(pos.x, pos.y, reaction.heat);
    }
    const targetScale = 1;
    const startScale = 0.5;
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
  for (let i = gasBubbles.length - 1; i >= 0; i--) {
    const b = gasBubbles[i];
    b.body.ApplyForceToCenter({ x: 0, y: -5e-3 });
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
  for (let i = heatWaves.length - 1; i >= 0; i--) {
    const hw = heatWaves[i];
    hw.progress += 0.04;
    if (hw.progress >= 1) {
      app.stage.removeChild(hw.graphics);
      heatWaves.splice(i, 1);
    } else {
      hw.currentRadius = hw.maxRadius * hw.progress;
      hw.graphics.clear();
      hw.graphics.lineStyle(3, 16724736, 1 - hw.progress);
      hw.graphics.beginFill(16746496, 0.15 * (1 - hw.progress));
      hw.graphics.drawCircle(hw.x * Ratio, hw.y * Ratio, hw.currentRadius);
      hw.graphics.endFill();
    }
  }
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
    if (fruit) {
      world.DestroyBody(fruit.body);
      app.stage.removeChild(fruit.sprite);
    }
    delete fruits[id];
  });
  gasBubbles.forEach((b) => {
    world.DestroyBody(b.body);
    app.stage.removeChild(b.sprite);
  });
  gasBubbles.length = 0;
  heatWaves.forEach((hw) => {
    app.stage.removeChild(hw.graphics);
  });
  heatWaves.length = 0;
  reactionHistory.length = 0;
  unlockedElements.length = 0;
  unlockedElements.push(0, 1, 2, 3, 4, 5);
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
Fruits.map((i) => {
  const name = i.name.startsWith("/") ? i.name.slice(1) : i.name;
  return isWx ? name : basePath ? basePath + "/" + name : "/" + name;
});
let root = null;
let canvas = null;
if (!isWx) {
  root = document.getElementById("root");
  canvas = app.view;
  root.appendChild(canvas);
}
if (typeof Loader.shared.reset === "function") Loader.shared.reset();
function getReactionSummaryText() {
  if (reactionHistory.length === 0) {
    return "本局未发生任何化学反应。";
  }
  const combination = [];
  const decomposition = [];
  const displacement = [];
  const doubleDisplacement = [];
  const redox = [];
  const others = [];
  reactionHistory.forEach((eq) => {
    if (eq.includes("→")) {
      const parts = eq.split("→");
      const left = parts[0].trim();
      if (left.includes("H₂CO₃") || left.includes("H₂O₂")) {
        decomposition.push(eq);
      } else if (left.includes("Zn") && left.includes("HCl")) {
        displacement.push(eq);
      } else if (left.includes("HCl") && left.includes("NaOH")) {
        doubleDisplacement.push(eq);
      } else if (left.includes("H₂") && left.includes("O₂")) {
        redox.push(eq);
        combination.push(eq);
      } else if (left.includes("C") && left.includes("O₂")) {
        redox.push(eq);
        combination.push(eq);
      } else if (left.includes("Na") && left.includes("Cl")) {
        redox.push(eq);
        combination.push(eq);
      } else if (left.includes("H") || left.includes("O")) {
        combination.push(eq);
      } else {
        others.push(eq);
      }
    } else {
      others.push(eq);
    }
  });
  let summary = "🧪【本局化学反应方程式总结】\n\n";
  if (combination.length > 0) {
    summary += `🔹 化合反应 (${combination.length}次):
` + Array.from(new Set(combination)).map((e) => `  ${e}`).join("\n") + "\n\n";
  }
  if (decomposition.length > 0) {
    summary += `🔹 分解反应 (${decomposition.length}次):
` + Array.from(new Set(decomposition)).map((e) => `  ${e}`).join("\n") + "\n\n";
  }
  if (displacement.length > 0) {
    summary += `🔹 置换反应 (${displacement.length}次):
` + Array.from(new Set(displacement)).map((e) => `  ${e}`).join("\n") + "\n\n";
  }
  if (doubleDisplacement.length > 0) {
    summary += `🔹 复分解/中和反应 (${doubleDisplacement.length}次):
` + Array.from(new Set(doubleDisplacement)).map((e) => `  ${e}`).join("\n") + "\n\n";
  }
  if (redox.length > 0) {
    summary += `🔹 氧化还原反应 (${redox.length}次):
` + Array.from(new Set(redox)).map((e) => `  ${e}`).join("\n") + "\n\n";
  }
  if (others.length > 0) {
    summary += `🔹 其他反应 (${others.length}次):
` + Array.from(new Set(others)).map((e) => `  ${e}`).join("\n") + "\n";
  }
  return summary;
}
function onLoadComplete() {
  console.log("化学元素合并大消除准备就绪");
  setGameOverCallback(() => {
    const summary = getReactionSummaryText();
    if (isWx) {
      wx.showModal({
        title: "游戏结束 (容器溢出)",
        content: summary,
        confirmText: "重新开始",
        showCancel: false,
        success() {
          clearGame();
        }
      });
    } else {
      const el = document.getElementById("failOverlay");
      const summaryEl = document.getElementById("failSummary");
      if (summaryEl) {
        summaryEl.textContent = summary;
      }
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
      onLoadComplete();
    },
    fail: (err) => {
      console.error("分包 sub_resources 加载失败:", err);
      onLoadComplete();
    }
  });
} else {
  onLoadComplete();
}
Loader.shared.onError.add((error) => {
  console.warn("纹理加载失败（请将 fruit_1.png～fruit_11.png 放入 public/fruits/ 目录）:", error?.message || error);
});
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
