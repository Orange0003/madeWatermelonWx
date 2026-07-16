// weapp-adapter.js for WeChat Mini Game
const global = GameGlobal;

// Setup global references
try {
  global.global = global;
} catch (e) {}

try {
  Object.defineProperty(global, 'window', {
    value: global,
    writable: true,
    configurable: true
  });
} catch (e) {
  try {
    global.window = global;
  } catch (err) {}
}

// Setup redirection for PIXI, b2 and canvas on global.window safely using local storage
const _storage = {};
const propertiesToRedirect = ['PIXI', 'b2', 'canvas'];
propertiesToRedirect.forEach((prop) => {
  let success = false;
  try {
    Object.defineProperty(global.window, prop, {
      get() { return _storage[prop]; },
      set(val) { _storage[prop] = val; },
      configurable: true
    });
    success = true;
  } catch (e) {}

  if (!success) {
    try {
      const proto = Object.getPrototypeOf(global.window);
      if (proto) {
        Object.defineProperty(proto, prop, {
          get() { return _storage[prop]; },
          set(val) { _storage[prop] = val; },
          configurable: true
        });
        success = true;
      }
    } catch (err) {}
  }

  if (!success) {
    try {
      Object.defineProperty(Object.prototype, prop, {
        get() { return _storage[prop]; },
        set(val) { _storage[prop] = val; },
        configurable: true
      });
    } catch (err) {
      console.warn(`Unable to redirect property ${prop}:`, err);
    }
  }
});



// Mock navigator & location safely
const systemInfo = wx.getSystemInfoSync();
const customNavigator = {
  userAgent: `Mozilla/5.0 (${systemInfo.system}) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/${systemInfo.version} MiniGame`,
  platform: systemInfo.platform,
  appVersion: systemInfo.version,
  onLine: true,
  geolocation: null
};

try {
  Object.defineProperty(global, 'navigator', {
    value: customNavigator,
    writable: true,
    configurable: true
  });
} catch (e) {
  try {
    Object.defineProperty(global.navigator || {}, 'userAgent', { value: customNavigator.userAgent, writable: true, configurable: true });
    Object.defineProperty(global.navigator || {}, 'platform', { value: customNavigator.platform, writable: true, configurable: true });
    Object.defineProperty(global.navigator || {}, 'appVersion', { value: customNavigator.appVersion, writable: true, configurable: true });
  } catch (err) {
    console.warn("Unable to mock navigator completely:", err);
  }
}

const customLocation = {
  href: 'index.html',
  protocol: 'http:',
  reload() {},
  replace() {}
};

try {
  Object.defineProperty(global, 'location', {
    value: customLocation,
    writable: true,
    configurable: true
  });
} catch (e) {
  try {
    Object.defineProperty(global.location || {}, 'href', { value: customLocation.href, writable: true, configurable: true });
    Object.defineProperty(global.location || {}, 'protocol', { value: customLocation.protocol, writable: true, configurable: true });
  } catch (err) {
    console.warn("Unable to mock location completely:", err);
  }
}


// Performance
global.performance = global.performance || {
  now() {
    return Date.now();
  }
};

// Canvas & Image creation
const nativeMainCanvas = wx.createCanvas();
const WEBGL_PARAMETER_FALLBACKS = {
  // Pixi's batch renderer treats 0 texture units as fatal, but some WeChat
  // devtools builds incorrectly report 0 here before the context is fully ready.
  34930: 8, // gl.MAX_TEXTURE_IMAGE_UNITS
  36349: 16, // gl.MAX_FRAGMENT_UNIFORM_VECTORS
  36347: 16, // gl.MAX_VERTEX_UNIFORM_VECTORS
};

function wrapCanvas(canvas) {
  if (!canvas || canvas._canvasWrapped) return canvas;
  return new Proxy(canvas, {
    get(target, prop) {
      if (prop === '_canvasWrapped') return true;
      if (prop === 'getContext') {
        return function(type, attrs) {
          const gl = target.getContext(type, attrs);
          if (gl && (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl')) {
            return new Proxy(gl, {
              get(glTarget, glProp) {
                if (glProp === 'getParameter') {
                  return function(pname) {
                    const val = glTarget.getParameter(pname);
                    const fallback = WEBGL_PARAMETER_FALLBACKS[pname];

                    if (fallback && (val === 0 || val == null)) {
                      return fallback;
                    }
                    return val;
                  };
                }
                const val = glTarget[glProp];
                if (typeof val === 'function') {
                  return val.bind(glTarget);
                }
                return val;
              }
            });
          }
          return gl;
        };
      }
      const val = target[prop];
      if (typeof val === 'function') {
        return val.bind(target);
      }
      return val;
    }
  });
}

const mainCanvas = wrapCanvas(nativeMainCanvas);
global.canvas = mainCanvas;

// HTMLElement base
class HTMLElement {
  constructor(tagName = '') {
    this.tagName = tagName.toUpperCase();
    this.style = {};
    this.classList = {
      add() {},
      remove() {},
      contains() { return false; }
    };
  }
  setAttribute() {}
  getAttribute() {}
  appendChild() {}
  removeChild() {}
  addEventListener() {}
  removeEventListener() {}
}

class HTMLCanvasElement extends HTMLElement {
  constructor() {
    super('canvas');
  }
}

class HTMLImageElement extends HTMLElement {
  constructor() {
    super('img');
  }
}

// Safe document polyfill implementation
const customDocument = {
  style: {},
  body: new HTMLElement('body'),
  documentElement: new HTMLElement('html'),
  createElement(tagName) {
    tagName = tagName.toLowerCase();
    if (tagName === 'canvas') {
      if (!customDocument._mainCanvasCreated) {
        customDocument._mainCanvasCreated = true;
        return mainCanvas;
      }
      return wrapCanvas(wx.createCanvas());
    }
    if (tagName === 'img' || tagName === 'image') {
      const img = wx.createImage();
      img.style = {};
      return img;
    }
    if (tagName === 'audio') {
      const audio = wx.createInnerAudioContext();
      audio.addEventListener = (event, callback) => {
        if (event === 'canplay') audio.onCanPlay(callback);
        if (event === 'ended') audio.onEnded(callback);
        if (event === 'error') audio.onError(callback);
      };
      return audio;
    }
    return new HTMLElement(tagName);
  },
  getElementById(id) {
    if (id === 'canvas' || id === 'root') {
      return mainCanvas;
    }
    return null;
  },
  getElementsByTagName(tagName) {
    if (tagName === 'canvas') {
      return [mainCanvas];
    }
    return [];
  },
  addEventListener() {},
  removeEventListener() {}
};

try {
  Object.defineProperty(global, 'document', {
    value: customDocument,
    writable: true,
    configurable: true
  });
} catch (e) {
  try {
    Object.defineProperty(global.document || {}, 'createElement', { value: customDocument.createElement, writable: true, configurable: true });
    Object.defineProperty(global.document || {}, 'getElementById', { value: customDocument.getElementById, writable: true, configurable: true });
    Object.defineProperty(global.document || {}, 'getElementsByTagName', { value: customDocument.getElementsByTagName, writable: true, configurable: true });
    Object.defineProperty(global.document || {}, 'body', { value: customDocument.body, writable: true, configurable: true });
    Object.defineProperty(global.document || {}, 'documentElement', { value: customDocument.documentElement, writable: true, configurable: true });
    Object.defineProperty(global.document || {}, 'style', { value: customDocument.style, writable: true, configurable: true });
  } catch (err) {
    console.warn("Unable to mock document completely:", err);
  }
}


// Image constructor
global.Image = function () {
  return wx.createImage();
};

// Audio constructor
global.Audio = function () {
  return wx.createInnerAudioContext();
};

// Touch Event Polyfill for PixiJS
const touchEvents = ['touchstart', 'touchmove', 'touchend', 'touchcancel'];
const eventListeners = {};

global.addEventListener = function (type, listener) {
  if (!eventListeners[type]) {
    eventListeners[type] = [];
  }
  eventListeners[type].push(listener);
};

global.removeEventListener = function (type, listener) {
  if (eventListeners[type]) {
    eventListeners[type] = eventListeners[type].filter(l => l !== listener);
  }
};

function dispatch(type, event) {
  const listeners = eventListeners[type];
  if (listeners) {
    listeners.forEach(listener => listener(event));
  }
}

wx.onTouchStart((res) => {
  dispatch('touchstart', {
    type: 'touchstart',
    touches: res.touches,
    targetTouches: res.touches,
    changedTouches: res.changedTouches,
    preventDefault() {},
    stopPropagation() {}
  });
});

wx.onTouchMove((res) => {
  dispatch('touchmove', {
    type: 'touchmove',
    touches: res.touches,
    targetTouches: res.touches,
    changedTouches: res.changedTouches,
    preventDefault() {},
    stopPropagation() {}
  });
});

wx.onTouchEnd((res) => {
  dispatch('touchend', {
    type: 'touchend',
    touches: res.touches,
    targetTouches: res.touches,
    changedTouches: res.changedTouches,
    preventDefault() {},
    stopPropagation() {}
  });
});

wx.onTouchCancel((res) => {
  dispatch('touchcancel', {
    type: 'touchcancel',
    touches: res.touches,
    targetTouches: res.touches,
    changedTouches: res.changedTouches,
    preventDefault() {},
    stopPropagation() {}
  });
});

// Mock LocalStorage
global.localStorage = {
  getItem(key) {
    try {
      return wx.getStorageSync(key);
    } catch (e) {
      return null;
    }
  },
  setItem(key, value) {
    try {
      wx.setStorageSync(key, value);
    } catch (e) {}
  },
  removeItem(key) {
    try {
      wx.removeStorageSync(key);
    } catch (e) {}
  },
  clear() {
    try {
      wx.clearStorageSync();
    } catch (e) {}
  }
};

// XMLHttpRequest mock (if used for asset loading)
global.XMLHttpRequest = function () {
  // Simple XMLHTTPRequest polyfill via wx.request
  this.onload = null;
  this.onerror = null;
  this.status = 200;
  this.readyState = 0;
  this.response = null;
  this.responseText = '';
  this.responseType = 'text';

  this.open = function (method, url) {
    this.url = url;
    this.readyState = 1;
  };

  this.send = function () {
    // If it's a local file read, use wx.getFileSystemManager
    if (!this.url.startsWith('http://') && !this.url.startsWith('https://')) {
      const fs = wx.getFileSystemManager();
      // Remove leading slash if any
      const filePath = this.url.startsWith('/') ? this.url.slice(1) : this.url;
      try {
        const encoding = this.responseType === 'arraybuffer' ? undefined : 'utf8';
        const data = fs.readFileSync(filePath, encoding);
        this.status = 200;
        this.readyState = 4;
        this.response = data;
        this.responseText = typeof data === 'string' ? data : '';
        if (this.onload) this.onload();
      } catch (e) {
        this.status = 404;
        this.readyState = 4;
        if (this.onerror) this.onerror(e);
      }
      return;
    }

    wx.request({
      url: this.url,
      method: 'GET',
      responseType: this.responseType === 'arraybuffer' ? 'arraybuffer' : 'text',
      success: (res) => {
        this.status = res.statusCode;
        this.readyState = 4;
        this.response = res.data;
        if (typeof res.data === 'string') {
          this.responseText = res.data;
        }
        if (this.onload) this.onload();
      },
      fail: (err) => {
        this.status = 0;
        this.readyState = 4;
        if (this.onerror) this.onerror(err);
      }
    });
  };
};

// Canvas element export
global.HTMLCanvasElement = HTMLCanvasElement;
global.HTMLImageElement = HTMLImageElement;
