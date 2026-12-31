# Game performance: turning "it lags" into the right fix

API names checked December 2026. If the project uses a newer major version, confirm the name in its docs or installed source before using it.

**Contents:** [0 Just "it lags"](#0-only-it-lags-with-no-detail-and-no-way-to-measure) · [1 Lots on screen](#1-slow-when-there-are-lots-of-things-on-screen) · [2 Big window or effects](#2-slow-on-a-big-screen-or-with-effects-fine-in-a-small-window) · [3 Shadows and lights](#3-slow-since-shadows-or-lights-were-added) · [4 Big world or heavy models](#4-big-world-or-detailed-models-are-slow) · [5 Freezes on first sight](#5-freezes-the-first-time-something-appears) · [6 Freezes every few seconds](#6-a-small-freeze-every-few-seconds) · [7 Speed or shaking](#7-speed-differs-per-computer-or-movement-shakes) · [8 Many enemies or physics](#8-slow-with-many-enemies-bullets-or-physics-objects)
[9 Gets worse over time](#9-gets-slower-the-longer-you-play) · [10 Slow loading](#10-takes-forever-to-load) · [11 Freezes in new areas](#11-freezes-when-entering-a-new-area) · [12 Memory crash](#12-crashes-or-reloads-on-phones) · [13 FPS stuck or device hot](#13-fps-stuck-at-30-or-60-or-the-device-gets-hot) · [14 2D game slow](#14-a-2d-game-is-slow) · [15 Network lag](#15-other-players-teleport-or-actions-arrive-late) · [Glossary](#quick-glossary)

## First: which kind of slow?

| What happens | Kind | Go to |
|---|---|---|
| The user gave no detail and you cannot run it | Unknown, probably several causes | 0 |
| FPS is low all the time | Steady cost. Run the GPU or CPU test below | 1, 2, 3, 4, 8, 14 |
| FPS is fine, but it freezes at regular intervals | Periodic stutter, usually garbage collection or a timer | 6 |
| Freezes only the first time an enemy, effect or weapon appears | Hitch: shader compile, upload or blocking load | 5 |
| Freezes when crossing into a new part of the map | Hitch: streaming or generation | 11 |
| Loading screen is long, gameplay is fine | Load time | 10 |
| Fine at first, bad after minutes or after restarting a level | Leak | 9 |
| FPS is high, but other players jump or hits register late | Network latency, not rendering | 15 |
| FPS is high, but motion looks jerky | Timing, not speed | 7 |
| Phone gets hot, then slows down | Too much work per second, thermal throttling | 13 |

**GPU or CPU?** Render at half resolution, keep everything else the same, compare frame time in milliseconds. Turn vsync off first where you can, because a capped FPS hides gains.
Three.js `renderer.setPixelRatio(0.5)`, R3F `<Canvas dpr={0.5}>`, Babylon `engine.setHardwareScalingLevel(2)`, Unity URP asset Render Scale 0.5, Unreal `r.ScreenPercentage 50`, Godot `get_viewport().scaling_3d_scale = 0.5` (3D only).
Much faster means limited by pixels (GPU): go to 2, then 3. No change means limited by the CPU (draw calls, scripts, physics: 1, 8) or by GPU work that ignores resolution (triangles, shadow maps: 3, 4). A GPU timer separates the two.

| Engine | Where to read the numbers |
|---|---|
| Three.js, R3F | `renderer.info.render.calls` and `.triangles`, `renderer.info.memory`; `stats-gl` for CPU and GPU ms. In R3F the renderer is `gl` from `useThree`. With post-processing, set `renderer.info.autoReset = false` and call `renderer.info.reset()` once per frame, or you only see the last pass. In `WebGPURenderer` read `info.render.drawCalls`; `calls` there is a different, running total |
| Babylon | `SceneInstrumentation` (`drawCallsCounter`, `physicsTimeCounter`), `EngineInstrumentation` (`gpuFrameTimeCounter`), Inspector |
| Unity | Game view Stats, Profiler (CPU Usage, Rendering, GC.Alloc column), Frame Debugger, URP Rendering Debugger. Profile a build; the editor adds its own cost |
| Unreal | `stat unit` (Game, Draw, GPU: the one closest to Frame is the limit), `stat gpu`, `stat scenerendering`, `stat rhi`, `stat initviews`, `stat game`, Unreal Insights |
| Godot | Debugger > Monitors and Profiler, or `Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)` |

### 0. Only "it lags", with no detail and no way to measure

**They say:** "fix the lag", "game is laggy", "make it run better"
Lag usually has several causes at once, and fixing one leaves the user still lagging. Read the code once for all six, and fix every one that is really there:

| Look for | Fix | Entry |
|---|---|---|
| The same object created many times in a loop | Instancing or merging | 1 |
| Triangles: count x segments. A sphere of 32 x 32 is about 2000, times 3000 trees is 6 million | Fewer segments or LOD for small and far things | 4 |
| Shadow map above 2048, a wide shadow area, everything casting | Smaller map, tighter area, fewer casters, or redraw it less often | 3 |
| Pixel ratio with no cap, stacked effects | Cap it, drop or halve effects | 2 |
| Things created per shot or per frame and never removed | Remove or pool them | 6, 9 |
| `new`, `clone` or heavy search inside the update loop | Reuse, throttle | 6, 8 |

**Done when:** each of the six is either fixed or ruled out by name in the final message, and draw calls and triangles are both far lower.

### 1. Slow when there are lots of things on screen
**They say:** "fix the lag", "lags when i add more trees", "too many objects makes it slow", "fps drop when lots of stuff"
**Check:** read the draw-call counter. Then grep for `new Mesh` / `<mesh>` / `Instantiate` inside loops. On the web, a few hundred calls is comfortable and about 1000 is a ceiling (rule of thumb).

| If you see | It is called | Do this |
|---|---|---|
| The same model many times, one call each | **GPU instancing** | Three `InstancedMesh`; drei `<Instances>` or `<Merged>`; Babylon instances, or thin instances if mostly static; Unity 6 URP/HDRP GPU Resident Drawer (URP: needs Forward+); Unreal Instanced Static Mesh, or Hierarchical for thousands of non-moving, non-Nanite ones; Godot `MultiMeshInstance3D` |
| Different shapes, same material | **Batching** | Three `BatchedMesh`; Unity static batching (Built-in pipeline). Unity SRP Batcher (URP/HDRP) makes each call cheaper, so judge it by SetPass calls, not draw calls |
| Static scenery made of many small pieces | **Merged geometry** | Three `BufferGeometryUtils.mergeGeometries`, `gltf-transform join`. Merge per area, not the whole map, or culling stops working |
| Many materials that differ only by texture or colour | **Texture atlas**, **trim sheet**, shared material | Pack textures so objects share one material; `gltf-transform palette` for flat colours |
| Low draw calls, still slow | Not a draw-call problem | Run the GPU or CPU test above |

**Done when:** the draw-call counter falls clearly in the same camera view, and frame time falls with it.
**Don't:** add frustum culling by hand. All these engines already do it per object. Do not swap to `WebGPURenderer` as a quick fix: `ShaderMaterial`, `onBeforeCompile` and `EffectComposer` are not supported there.

### 2. Slow on a big screen or with effects, fine in a small window
**They say:** "laggy in fullscreen", "slow on my phone but ok on pc", "bloom made it laggy", "smoke kills fps", "slow when i look at the grass"
**Check:** the half-resolution test speeds it up a lot. Then turn off all post-processing, then hide all transparent objects, and see which one gives the time back.

| If you see | It is called | Do this |
|---|---|---|
| `setPixelRatio(window.devicePixelRatio)` with no limit | **Pixel ratio cap** | `Math.min(devicePixelRatio, 2)`, lower on phones. R3F defaults to `dpr={[1, 2]}`; drei `PerformanceMonitor` can lower it live |
| Too slow only on weak GPUs | **Resolution scaling**, upscaling | Unity Render Scale; Unreal `r.ScreenPercentage` with TSR; Godot `scaling_3d_scale` with FSR; Babylon `SceneOptimizer` |
| Bloom, AO, depth of field, SSR stacked | **Post-processing cost** | Remove passes, run the heavy ones at half resolution, merge passes. `@react-three/postprocessing` uses 4x MSAA by default; set `multisampling={0}` if you use SMAA or FXAA |
| Smoke, glass, grass cards overlapping | **Overdraw** | Fewer and smaller particles; opaque or alpha-tested (`alphaTest`) instead of blended; trim empty space around sprites. View it with Unity Rendering Debugger > Overdraw, Unreal Quad Overdraw, Godot `DEBUG_DRAW_OVERDRAW` |
| One material is slow when it fills the screen | **Expensive fragment shader** | Fewer texture reads, cheaper material. Unreal `viewmode shadercomplexity` |

**Done when:** target FPS holds at full window size on the weakest target device.
**Don't:** cut polygon count first. It does little when pixels are the limit.

### 3. Slow since shadows or lights were added
**They say:** "shadows make it lag", "torches kill fps", "lighting is too heavy", "when i add more lights it dies"
**Check:** turn all shadows off for one run. If FPS returns, count shadow-casting lights. Each one draws the scene again (six times for a point light in Three.js).

| If you see | It is called | Do this |
|---|---|---|
| Lights and scenery never move | **Baked lighting (lightmaps)** | Three: bake in Blender, use `material.lightMap`; Unity: Static objects, Baked lights; Unreal: Static lights, build lighting; Godot `LightmapGI` |
| Shadow maps redrawn though nothing moves | **Static shadow map** | Three `renderer.shadowMap.autoUpdate = false`, then `needsUpdate = true` on change; drei `<BakeShadows />`; Babylon `refreshRate = REFRESHRATE_RENDER_ONCE` |
| Several point lights cast shadows | **Shadow-caster budget** | Keep one main shadow light. Turn shadows off for small lights and small props |
| Large map, long shadow range | **Shadow resolution, distance, cascades** | Three `light.shadow.mapSize` and a tight shadow camera; URP Max Distance and Cascade Count; Godot `directional_shadow_max_distance` |
| Unreal 5: shadow cost high in `stat gpu` | **Virtual Shadow Map invalidation** | Check the Cached Page view. Use Nanite; stop wind (WPO) at distance |
| Moving character needs only a soft spot below | **Blob shadow / contact shadow** | A fake dark decal, or drei `<ContactShadows>` (use `frames={1}` if nothing moves; every frame is expensive) |

**Done when:** target FPS holds with shadows on, in the area with the most lights.
**Don't:** use `PCFSoftShadowMap` in current Three.js. It is deprecated in `WebGLRenderer` since r182 and removed for `WebGPURenderer` in r186. `PCFShadowMap` is already soft.

### 4. Big world or detailed models are slow
**They say:** "map is too big and lags", "the 3d model is too heavy", "forest kills fps", "it renders stuff behind walls", "make far things less detailed"
**Check:** read the triangle count and find the heaviest meshes (`gltf-transform inspect model.glb` on the web). Then freeze what is drawn, or fly the camera behind a wall, and see whether hidden things are still drawn.

| If you see | It is called | Do this |
|---|---|---|
| Things behind the camera still drawn | **Frustum culling** defeated | It is on by default. Look for `frustumCulled = false`, one giant merged mesh, or an `InstancedMesh` that spans the map: it is culled as one unit, so split it into areas |
| Rooms behind walls still drawn | **Occlusion culling** | Unity: bake static occluders, or GPU Occlusion with GPU Resident Drawer; Godot: enable the project setting and bake `OccluderInstance3D` (off by default); Unreal: on by default; Babylon `mesh.occlusionType`; Three `WebGLRenderer` has none, so hide rooms by zone or portal |
| Far objects as detailed as near ones | **Level of detail (LOD)** | Three `LOD`, drei `<Detailed>`; Babylon `addLODLevel`; Unity LOD Group or Mesh LOD; Unreal Nanite or LODs; Godot makes mesh LODs on import |
| Far trees and crowds | **Billboard impostors** | Swap to a camera-facing picture at distance; Godot via visibility ranges |
| Far city is hundreds of objects | **HLOD** | Replace a far group with one merged mesh. Unreal HLOD; Godot visibility ranges with Visibility Parent |
| One prop has a film-quality triangle count | **Decimation / retopology** | `gltfpack -si 0.5`, `gltf-transform simplify`, Blender Decimate; bake detail to a normal map |

**Done when:** triangles and draw calls fall when facing a wall or an empty direction, and LOD switches are not noticeable.
**Don't:** use occlusion culling in an open field. It costs time and hides nothing. Draco does not help FPS either; it only shrinks the download.

### 5. Freezes the first time something appears
**They say:** "lags when i shoot the first time", "freeze when enemy spawns", "first explosion stutters then ok"
**Check:** trigger it twice. If only the first time freezes, it is this entry. Drivers cache compiled shaders, so your own machine may hide it on the second run.

| If you see | It is called | Do this |
|---|---|---|
| Hitch when a new material or effect is first drawn | **Shader compile hitch**, fix is **prewarming** | Behind the loading screen: Three `await renderer.compileAsync(scene, camera)`; drei `<Preload all />`, and toggle `visible` instead of mounting; Babylon `material.forceCompilationAsync(mesh)`; Unity `GraphicsStateCollection.WarmUp` (experimental API); Unreal PSO precaching; Godot 4.4+ keep a hidden copy of the effect in the scene (the Compatibility renderer must draw it for one frame while loading) |
| Three: hitch whenever a light is added or removed | **Shader recompile from light count** | Keep a fixed number of lights and set unused ones to `intensity = 0`, not `visible = false` |
| Hitch when a large texture is first seen | **Texture upload** | Three `renderer.initTexture(texture)` during loading; smaller or KTX2 textures |
| File read or decode on spawn | **Synchronous loading** | Preload, or load in the background (entry 11) |

**Done when:** the first shot, spawn and explosion show no frame spike on a clean run. Unreal: `-clearPSODriverCache` in a packaged build, then `stat PSOPrecache` with `r.PSOPrecache.Validation=1`. Godot: the Pipeline Compilations monitors stay flat during play.

### 6. A small freeze every few seconds
**They say:** "it stutters every few sec", "micro lag", "smooth then freeze then smooth", "random lag spikes"
**Check:** record a profile. Web: Chrome Performance panel with Memory ticked; a sawtooth heap with GC events at each spike confirms it. Unity: GC.Alloc column. Unreal: `stat gc`. If memory is flat, look for a timer or autosave with the same period.

| If you see | It is called | Do this |
|---|---|---|
| `new Vector3()`, `.clone()`, array spreads, `.map()` in the update loop | **Per-frame allocation** | Create once outside the loop and reuse with `.copy()` and `.set()` |
| Bullets or particles created and destroyed constantly | **Object pooling** | Reuse hidden ones. Unity `ObjectPool<T>`; Unreal: pre-spawned Actors; Three: a fixed `InstancedMesh` and its `.count` |
| Unity: `GetComponent`, `string +`, LINQ, `RaycastAll` in `Update` | **GC pressure** | Cache references; use `Physics.RaycastNonAlloc`. Unity Web builds have no incremental GC, so spikes are worse there |
| A timer doing heavy work (pathfinding, save) | **Periodic work spike** | Spread it over frames (**time slicing**) or move it to a worker |

**Done when:** a one-minute recording of normal play has no spike above twice the usual frame time (rule of thumb).
**Don't:** call garbage collection by hand during play. Also do not blame GC in Godot GDScript: it uses reference counting, so look for heavy frames instead.

### 7. Speed differs per computer, or movement shakes
**They say:** "game is too fast on my friends pc", "slow motion when it lags", "player jitters", "camera is shaky but fps is 60"
**Check:** grep the update loop for movement without a delta, such as `position.x += 0.1`. If delta is used, check whether the body moves at the physics rate while the camera moves at the frame rate.

| If you see | It is called | Do this |
|---|---|---|
| Movement per frame, not per second | **Delta time** (frame-rate independence) | Multiply by delta. Three `Timer` (`Clock` is deprecated since r183); R3F `useFrame((state, delta) => ...)`; Unity `Time.deltaTime`; Unreal `DeltaSeconds`; Godot `delta` |
| `lerp(a, b, 0.1)` each frame | **Frame-rate-independent damping** | `1 - Math.exp(-k * delta)` as the factor, or `MathUtils.damp` |
| Smooth camera, shaking physics object | **Physics interpolation** | Unity Rigidbody Interpolate (off by default); Godot `physics/common/physics_interpolation` (off by default); `@react-three/rapier`: leave `interpolate` on (default) |
| Things jump or pass through walls after a freeze | **Delta clamp** | `delta = Math.min(delta, 0.1)`; Unity `Time.maximumDeltaTime` |

**Done when:** the player covers the same distance in 5 seconds at 30, 60 and 144 FPS.
**Don't:** cap FPS to hide the bug, and do not multiply by delta twice (velocity given to a physics engine is already per second).

### 8. Slow with many enemies, bullets or physics objects
**They say:** "lags when many zombies", "physics is slow", "100 boxes and it dies", "ai makes it lag"
**Check:** half resolution changes nothing. Pause the AI, then pause physics, and see which gives the time back. Counters: Unity Profiler Physics, Unreal `stat game` and `stat physics`, Godot `TIME_PROCESS` against `TIME_PHYSICS_PROCESS`.

| If you see | It is called | Do this |
|---|---|---|
| Every object checks every other object | **Spatial partitioning** (grid, quadtree) | Check only nearby cells |
| Detailed mesh used as the collider | **Simple colliders** | Boxes, spheres, capsules, convex hulls. Keep triangle meshes for static ground. R3F Rapier `colliders="cuboid"`, `"ball"` or `"hull"` |
| Everything can collide with everything | **Collision layers** | Turn off pairs that never matter |
| Gets slow, then collapses completely | **Physics spiral of death** | Limit steps per frame. Unity default step is 0.02 s, limited by `maximumDeltaTime`; Godot allows 8 steps per frame by default |
| Resting objects still simulated | **Sleeping** | Allow sleep; stop nudging bodies every frame |
| Raycasts against detailed meshes (web) | **BVH** | `three-mesh-bvh` |
| All enemies think every frame | **AI throttling** | Update in groups, less often when far away. Unreal: disable Tick or use a tick interval |
| React `setState` inside `useFrame` | **React re-render per frame** | Change refs directly |
| Many animated characters | **Skinning cost** | Fewer bones, animate far ones less often |

**Done when:** the target enemy count runs inside the frame budget (16.7 ms for 60 FPS).

### 9. Gets slower the longer you play
**They say:** "lags after 5 minutes", "restart makes it slow", "need to refresh the page", "slower every level"
**Check:** note the memory and object counters, restart the level five times, read them again. They should return to the same value.

| If you see | It is called | Do this |
|---|---|---|
| Three: `renderer.info.memory` keeps growing | **GPU memory leak** | `scene.remove()` frees nothing. Call `dispose()` on geometry, material, each texture and render target. R3F disposes on unmount, except `<primitive>` and `dispose={null}` |
| Loop or events run twice after restart | **Duplicate loop / listener leak** | Remove listeners, cancel `requestAnimationFrame` and intervals on cleanup |
| Bullets that miss are never removed | **Unbounded entities** | Remove by lifetime or distance, or pool them |
| Godot `OBJECT_ORPHAN_NODE_COUNT` rises (debug builds) | **Orphan nodes** | `queue_free()`, not only `remove_child()`; list with `print_orphan_nodes()` |
| Unity: textures or materials made in code pile up | **Native object leak** | `Destroy()` them; compare snapshots in the Memory Profiler |

**Done when:** after five restarts the counters match the first run.

### 10. Takes forever to load
**They say:** "loading is so slow", "white screen for 20 sec", "my glb is 80mb"
**Check:** web: Network tab sorted by size. The largest files decide which row applies.

| If you see | It is called | Do this |
|---|---|---|
| Large model file, mostly geometry | **Mesh compression** (meshopt, Draco) plus **quantization** | `gltfpack -cc` or `gltf-transform meshopt`, then `GLTFLoader.setMeshoptDecoder`. Draco needs `setDRACOLoader` |
| Large model file, mostly textures | **Texture resize and compression** | 1024 or 2048 px is enough for most props (rule of thumb). WebP is a small download; KTX2 also saves GPU memory |
| Large JavaScript bundle | **Code splitting**, **tree shaking** | Dynamic `import()` for levels, editor and debug tools; named imports |
| Everything loads before the menu | **Lazy loading** | Load the first level only, stream the rest |

**Done when:** a cold load on throttled "Fast 4G" reaches the target time you set.
**Don't:** run `gltfpack` blindly when code finds parts by name. It merges nodes; add `-kn` to keep named ones.

### 11. Freezes when entering a new area
**They say:** "lags when i walk far", "terrain loading freezes", "minecraft style world stutters"
**Check:** the spike lines up with a chunk or scene load in the profiler. Look at whether the time goes to generation, file loading or adding objects.

| If you see | It is called | Do this |
|---|---|---|
| Whole world always loaded | **Chunk streaming** | Load near, unload far, with a wider unload distance. Unreal World Partition; Unity `LoadSceneAsync` with Additive |
| Terrain or noise generated on the main thread | **Web Worker** / background thread | Send typed arrays back as transferables |
| Blocking load call | **Async loading** | Unity `LoadSceneAsync`; Godot `ResourceLoader.load_threaded_request` |
| Loading is async, adding everything is not | **Time slicing** | Add a few objects per frame |
| The page itself freezes while rendering | **OffscreenCanvas** | `canvas.transferControlToOffscreen()` and render in a worker. Input must be forwarded, so choose it last |

**Done when:** running straight across several chunk borders shows no spike.

### 12. Crashes or reloads on phones
**They say:** "works on pc crashes on iphone", "page reloads by itself", "context lost", "out of memory"
**Check:** add up texture memory as width x height x 4 bytes, plus a third for mipmaps. One uncompressed 4096 px texture is about 85 MiB on the GPU, however small the PNG or JPG file is.

| If you see | It is called | Do this |
|---|---|---|
| Many large PNG or JPG textures | **GPU texture compression** (KTX2 / Basis Universal) | Resize small props first. `gltf-transform uastc` for normal maps, `etc1s` for colour. Three needs `KTX2Loader` with `setTranscoderPath` and `detectSupport(renderer)`. Unity, Unreal and Godot do this in import settings |
| Memory climbs until the crash | **Leak** | Entry 9 |

**Done when:** a 10-minute session on the oldest target phone does not reload.

### 13. FPS stuck at 30 or 60, or the device gets hot
**They say:** "wont go above 60", "locked at 30 on mobile", "phone burning", "battery dies", "fans go crazy on the menu"
**Check:** an exact, flat number is a cap, not a slow game. Heat with good FPS means more frames than needed.

| If you see | It is called | Do this |
|---|---|---|
| Browser FPS equals the monitor refresh rate | **Vsync** | Normal. `requestAnimationFrame` follows the display |
| Unity phone build at 30 | **Default mobile frame cap** | Set `Application.targetFrameRate = 60`. It is ignored on desktop unless `QualitySettings.vSyncCount` is 0 |
| Flips between 60 and 30 | **Missed vsync** | Frame time is slightly over 16.7 ms. Reduce work, or cap at a steady 30 |
| Hot device, menu or still scene | **Frame cap**, **on-demand rendering** | Babylon `engine.maxFPS`; Unreal `t.MaxFPS`; Godot `Engine.max_fps`; R3F `frameloop="demand"` with `invalidate()` |
| FPS falls after some minutes on a phone only | **Thermal throttling** | Lower resolution and cap FPS; Unity Adaptive Performance |

**Done when:** FPS holds the chosen cap for 15 minutes on the real device.

### 14. A 2D game is slow
**They say:** "my 2d game lags its just sprites", "canvas is slow", "tilemap lag"
**Check:** find the renderer (Canvas 2D, PixiJS or Phaser, Unity, Godot, or HTML elements), then count the draws per frame.

| If you see | It is called | Do this |
|---|---|---|
| Each sprite is its own image file | **Sprite atlas** (spritesheet) | Pack them so sprites batch. Unity Sprite Atlas |
| PixiJS mixes sprites, graphics and blend modes | **Broken batches** | Group the same types and blend modes together |
| Canvas 2D redraws a static background, text or `shadowBlur` every frame | **Layered canvases**, **pre-rendering** | Draw it once to an offscreen canvas and copy it, or use a second canvas |
| The whole map is drawn | **Viewport culling** | Draw only visible tiles |

**Done when:** doubling the map size does not change frame time.

### 15. Other players teleport, or actions arrive late
**They say:** "multiplayer is laggy", "enemy players teleport", "my bullets hit late", "high ping"
**Check:** play alone or offline. If FPS and motion are fine, it is the network. Then test with 100 to 200 ms of artificial delay.

| If you see | It is called | Do this |
|---|---|---|
| Others jump from point to point | **Interpolation** (snapshot buffer) | Render others slightly in the past, between two updates. Unity `NetworkTransform` |
| Your own character reacts late | **Client-side prediction** and reconciliation | Move at once, correct when the server answers. Unity Netcode for GameObjects offers client anticipation instead |
| Shots miss though they looked right | **Lag compensation** | The server rewinds targets to what the shooter saw |
| Large messages every frame | **Tick rate**, delta updates | Send at a fixed rate, only what changed |

**Done when:** movement stays smooth and responsive with 150 ms of simulated delay.
**Don't:** touch rendering, and do not trust client positions to fix delay.

## Quick glossary

| They describe | Term |
|---|---|
| Time to make one frame, and the time allowed for it | Frame time (ms), frame budget |
| How many pixels the GPU can paint | Fill rate |
| Models pop when switching detail | LOD popping; fix with cross-fade or hysteresis |
| Hide things at a set distance, cover the cut-off with haze | Distance culling, distance fog |
| Far textures shimmer or sparkle | Missing mipmaps |
| Store vertex numbers in fewer bits | Mesh quantization |
| Unreal system that picks detail automatically | Nanite (opaque and masked materials only) |
| Quality adjusts to the device | Dynamic resolution, adaptive quality, quality presets |
| Run thousands of particles on the GPU | GPU particles, compute shader |
