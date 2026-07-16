# WeChat Mini Game Migration Debug Record

Updated: 2026-07-16

## 1. Background

- Original project type: H5 game.
- Migration target: WeChat Mini Game.
- Current stage: first step of migration, aiming to make the project run normally in WeChat DevTools.
- Core stack involved in this round of debugging:
  - PixiJS 6.4.2
  - Box2D
  - Vite build output to `dist-wx`
  - `weapp-adapter.js` custom environment polyfill

## 2. Current Overall Conclusion

The project has already passed the "startup no longer crashes" stage. The earlier blocking exceptions have been eliminated one by one, and the console is now able to:

- initialize Pixi;
- load textures successfully;
- enter the game `init()` flow successfully;
- execute `app.render()` successfully;
- execute manual WebGL clear successfully in some smoke-test scenarios.

The current unresolved problem is:

- the WeChat DevTools simulator still shows a black screen / crying-face canvas state;
- from the latest logs, this is no longer a simple JS compile error;
- the problem is now concentrated in the Pixi render path under WeChat's screen canvas / WebGL context behavior.

In short:

- "code cannot run" has been solved;
- "resource loading failed" has been solved;
- "Pixi startup capability probing crashes" has been solved;
- "URL/image resource incompatibility" has been solved;
- but "Pixi renders without visible output on the real WeChat screen canvas" is still under investigation.

## 3. Issues Already Ruled Out / Fixed

### 3.1 `checkMaxIfStatementsInShader` exception

Original error:

- `Error: Invalid value of 0 passed to checkMaxIfStatementsInShader`

Cause:

- WeChat DevTools returns abnormal values for some WebGL capability queries during Pixi startup.
- Pixi's shader capability probing logic treats `0` as an invalid value and throws.

Fix:

- In `weapp-adapter.js`, patched WebGL `getParameter` and provided fallback values for key capability items.

Result:

- This startup exception has been eliminated.

### 3.2 `shaderSource` receives a non-`WebGLShader`

Original error:

- `TypeError: Failed to execute 'shaderSource' on 'WebGLRenderingContext': parameter 1 is not of type 'WebGLShader'`

Cause:

- WeChat DevTools' WebGL implementation and Pixi's startup probe are not fully compatible.
- During Pixi's environment probing, the internal shader object flow can become invalid.

Fix:

- Installed `@pixi/unsafe-eval` compatibility patch.
- Forced Pixi to prefer the legacy WebGL path in Mini Game startup, reducing risky startup probing.
- Added shader/program diagnostic logs in `weapp-adapter.js` to distinguish probe failure from real compile/link failure.

Result:

- This exception has been bypassed and no longer blocks startup.
- In later logs, neither shader compile failure nor program link failure was printed.

### 3.3 `URL` construction failure

Original error:

- `TypeError: Failed to construct 'URL': Invalid URL`

Cause:

- The H5-side code relied on `import.meta.env.BASE_URL`.
- In the WeChat Mini Game CJS bundle/runtime path, this value was not usable in the same way as the browser build.

Fix:

- Replaced the runtime dependency on `import.meta.env.BASE_URL` with injected constant `__APP_BASE__`.
- Adjusted `vite.config.ts` and `vite.config.wx.ts` accordingly.

Result:

- This URL construction error has been eliminated.

### 3.4 `ImageResource` incompatibility with `wx.createImage()`

Original error:

- `TypeError: e.indexOf is not a function`

Cause:

- `pixi.resources.ImageResource` expects browser-like image/url semantics.
- The object returned by `wx.createImage()` is not fully equivalent to DOM `HTMLImageElement`.
- Passing the path through the `url` option triggered Pixi's internal `crossOrigin` / string handling path, causing a type mismatch.

Fix:

- In the WeChat texture loading path, stopped relying on `ImageResource` + `url` semantics.
- Switched to a safer `BaseImageResource`-based wrapping path for WeChat image objects.

Result:

- Texture loading no longer throws.
- `onLoadComplete` logs confirm all fruit textures exist.

### 3.5 False `WebGL unsupported in this browser`

Original symptom:

- Pixi reported:
  - `WebGL unsupported in this browser, use "pixi.js-legacy" for fallback canvas2d support.`

Cause:

- WeChat runtime had a usable WebGL context, but Pixi's detection path did not correctly recognize the environment.
- Global WebGL constructors/prototypes were not exposed in a way Pixi expected.

Fix:

- In `weapp-adapter.js`:
  - exposed `WebGLRenderingContext` / `WebGL2RenderingContext` from real contexts;
  - patched prototype methods directly from a dummy context if needed;
  - passed a precreated WebGL context into Pixi initialization.

Result:

- Pixi now initializes as `PixiJS 6.4.2 - WebGL 1`.

## 4. What Has Been Verified as Working

### 4.1 Native 2D screen canvas smoke test works

Verified phenomenon:

- The real WeChat screen canvas can display a manually drawn 2D colored block and text.

Meaning:

- The simulator is not black because "the canvas cannot display anything at all".
- The screen canvas binding itself is valid.

### 4.2 Native WebGL clear smoke test works

Verified phenomenon:

- The real WeChat screen canvas can display a pure color background using raw WebGL clear.

Meaning:

- WebGL is not completely unavailable in the WeChat DevTools simulator.
- The black screen is not caused by "WebGL is globally broken".

### 4.3 Pixi startup flow now runs to completion

Verified logs include:

- texture loading starts;
- texture loading completes;
- all fruit textures report `纹理存在=true`;
- game initialization starts;
- `app.stage` contains children;
- `app.render()` completes;
- debug logs before/after first render both print.

Meaning:

- The black screen is not caused by a top-level JS exception interrupting startup.

## 5. Current Unresolved Problem

### 5.1 Symptom

Despite the above fixes, WeChat DevTools still shows:

- black screen;
- crying-face simulator presentation;
- no visible Pixi output.

### 5.2 Most Important Latest Evidence

The latest decisive logs showed:

- Pixi context creation succeeded;
- textures loaded successfully;
- `init()` executed successfully;
- `app.render()` executed successfully;
- forced raw clear on the Pixi-owned WebGL context also executed;
- but the log returned:
  - `drawingBufferWidth: 0`
  - `drawingBufferHeight: 0`

Meaning:

- Pixi's owned render context exists, but the actual drawing buffer becomes zero-sized or invalid in that render path.
- This is the strongest current clue behind the black screen.

## 6. Current Main Diagnosis Direction

The current working hypothesis is:

- the real WeChat screen canvas itself is fine;
- raw 2D and raw WebGL both work;
- therefore the failure point is likely in how Pixi is taking over the screen canvas and how the canvas size / drawing buffer / renderer size interact afterward.

More specifically, the previously observed path suggested:

- the screen canvas originally came from the runtime with native physical size, for example `390 x 844`;
- earlier code forcibly resized it to the game's logical size, for example `704 x 1408`;
- after Pixi took over, the resulting drawing buffer could become `0 x 0`;
- once the drawing buffer is zero-sized, `app.render()` may "run" but produce no visible output.

## 7. Latest Code Direction Already Prepared

The newest source-side adjustment is in `src/app.ts`:

- stop forcibly resizing the WeChat screen canvas to the logical game size;
- keep the native screen canvas size provided by WeChat;
- let Pixi render directly into that native-sized canvas;
- keep the gameplay logical world size as `Width` / `Height`;
- scale and center `app.stage` to fit the real render size.

Intended effect:

- avoid breaking the real underlying drawing buffer;
- separate "render surface size" from "game logical coordinate size";
- let Pixi render to the real physical canvas while the gameplay world stays at the original logical dimensions.

## 8. Important Current State Check

After checking the workspace state on 2026-07-16:

- `src/app.ts` already contains the new "keep native canvas size + scale stage" logic;
- `src/core/index.ts` still contains temporary diagnostics such as:
  - `[wx-render-check] before first render`
  - `[wx-render-check] first render done`
  - raw clear on Pixi-owned context;
- `weapp-adapter.js` already contains:
  - WebGL parameter fallback patch;
  - shader/program diagnostic hooks;
  - global constructor exposure and environment polyfills.

However, there is one important observation:

- after running `npm run build:wx`, the emitted `dist-wx/index.js` still contained the older "resize screen canvas before context creation" code path;
- that means the latest source intention and the actual Mini Game runtime bundle may not yet be fully aligned;
- this mismatch itself is now an important investigation point.

## 9. Files Already Involved in This Round

Main files touched during this migration/debug round:

- `E:\趣学\工作\madeWatermelonWx\madeWatermelonWx\weapp-adapter.js`
- `E:\趣学\工作\madeWatermelonWx\madeWatermelonWx\game.js`
- `E:\趣学\工作\madeWatermelonWx\madeWatermelonWx\src\main.ts`
- `E:\趣学\工作\madeWatermelonWx\madeWatermelonWx\src\app.ts`
- `E:\趣学\工作\madeWatermelonWx\madeWatermelonWx\src\core\index.ts`
- `E:\趣学\工作\madeWatermelonWx\madeWatermelonWx\vite.config.ts`
- `E:\趣学\工作\madeWatermelonWx\madeWatermelonWx\vite.config.wx.ts`

Build output checked:

- `E:\趣学\工作\madeWatermelonWx\madeWatermelonWx\dist-wx\index.js`
- `E:\趣学\工作\madeWatermelonWx\madeWatermelonWx\dist-wx\game.js`
- `E:\趣学\工作\madeWatermelonWx\madeWatermelonWx\dist-wx\weapp-adapter.js`

## 10. Conversation Timeline Summary

### Stage 1: Initial startup exceptions

- The project first failed on Pixi shader capability probing.
- Then failed on invalid shader handling.
- Then failed on invalid URL construction.
- Then failed on WeChat image resource adaptation.

These have all been solved or bypassed.

### Stage 2: No exceptions, but black screen

- After startup exceptions were removed, the simulator still showed black screen / crying face.
- Texture loading and `init()` logs proved the game code was actually running.

### Stage 3: Native canvas smoke tests

- 2D smoke test succeeded.
- Raw WebGL smoke test succeeded.
- This narrowed the issue from "WeChat canvas not working" to "Pixi render path not displaying".

### Stage 4: Pixi context-focused diagnostics

- Forced clear on the Pixi-owned context succeeded.
- But the reported drawing buffer became `0 x 0`.
- This strongly shifted the diagnosis toward canvas size / drawing buffer invalidation after Pixi takeover.

### Stage 5: New canvas sizing strategy

- A new source-side strategy was prepared in `src/app.ts`:
  - no forced resize of the screen canvas;
  - preserve native render size;
  - only fit the stage to the canvas.
- This direction still needs full runtime verification against the final emitted Mini Game bundle.

## 11. Recommended Next Investigation Steps

When resuming debugging later, the recommended order is:

1. verify that `dist-wx/index.js` truly reflects the latest `src/app.ts` logic;
2. remove any stale "resize screen canvas before context creation" path from the actual Mini Game build output;
3. retest in WeChat DevTools and re-check:
   - `drawingBufferWidth`
   - `drawingBufferHeight`
   - whether the black screen disappears;
4. if the drawing buffer becomes non-zero but the screen is still black, continue checking:
   - `gl.isContextLost()`
   - `gl.getError()`
   - whether Pixi state/framebuffer is left in an unexpected state;
5. after the render path is confirmed, remove the temporary diagnostics from `src/core/index.ts` and `game.js`.

## 12. Bottom Line

This migration/debug session has already completed the most difficult compatibility-cleanup phase:

- the project can start;
- Pixi can initialize;
- textures can load;
- the main game init flow can run.

The remaining blocker is highly concentrated and much smaller in scope:

- making Pixi's actual visible rendering land correctly on the WeChat Mini Game screen canvas.

That is a rendering-surface adaptation issue now, not a general project startup failure anymore.
