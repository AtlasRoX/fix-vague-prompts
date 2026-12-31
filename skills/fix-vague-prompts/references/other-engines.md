# Other engines: the same techniques in Roblox, GameMaker, Phaser, Pygame and plain canvas

Checked against official docs: December 2026.

**Contents:** [How to use](#how-to-use) · [Roblox (Luau)](#roblox-luau) · [GameMaker](#gamemaker) · [Phaser](#phaser) · [Pygame](#pygame) · [HTML canvas and vanilla JS](#html-canvas-and-vanilla-js)

## How to use

Find the cause first in `game-performance.md` or `game-animation-and-feel.md`. Then look up the technique here. "Not built in" means the engine has no ready feature, so use the substitute given. If a name does not exist in the project's version, check the installed version before writing code.

## Roblox (Luau)

**Recognise it:** a `.rbxl` place file, or `default.project.json` (a Rojo project). Scripts start with `game:GetService(...)`.
**Read the numbers:** `F9` opens the Developer Console (memory, network, scripts, server heartbeat). `Ctrl+F6` opens the MicroProfiler. In the client, `Shift+F5` shows FPS and `Shift+F2` shows Render Stats with draw calls; in Studio add `Ctrl`. Trust the client, not Studio, because Studio adds its own cost.

| Technique | In this engine |
|---|---|
| Draw calls, instancing | Automatic when `MeshPart`s share the same mesh and the same texture or `SurfaceAppearance`. Upload a mesh once and duplicate it; the same model uploaded twice gets two IDs and does not batch |
| Culling, LOD | Frustum and occlusion culling are automatic. Use `MeshPart.RenderFidelity` `Automatic` or `Performance`. `Model.LevelOfDetail` set to `SLIM` keeps far models visible cheaply (beta, needs streaming) |
| Streaming | `Workspace.StreamingEnabled` (set in Studio, not by script), `StreamingTargetRadius`, `Model.ModelStreamingMode`. Call `Player:RequestStreamAroundAsync()` before a teleport |
| Pooling | Not built in. Keep a table of spare objects and move them with `PivotTo`, or many parts with `workspace:BulkMoveTo` |
| Delta time | `RunService.Heartbeat`, `PreSimulation` and `PreRender` pass the step time in seconds |
| Simple collision | `MeshPart.CollisionFidelity` `Box` or `Hull`. Turn off `CanCollide`, `CanTouch` and `CanQuery` on decoration. Use `BasePart.CollisionGroup` to skip pairs |
| CCD, tunnelling | No CCD setting. For bullets, `workspace:Raycast` or `workspace:Spherecast` from the last position to the new one |
| Animation blending | `AnimationTrack:Play(fadeTime)`, `AdjustWeight`, `AdjustSpeed` and `Priority`. An animation graph is driven with `AnimationTrack:SetParameter()` |
| Foot IK, hand IK | `IKControl` under the `Humanoid`: set `Type`, `ChainRoot` (upper leg), `EndEffector` (foot), `Target`, and `Pole` for the knee. Ground raycasts are your own code |
| Look-at | `IKControl` with `Type` `LookAt`. By hand: multiply into the neck joint's `Transform` in `RunService.PreSimulation` |
| Ragdoll | `Humanoid.BreakJointsOnDeath = false`, then on each R15 `AnimationConstraint` set `IsKinematic = false` and a low `MaxTorque`, so the animation stops holding the limb. Old Motor6D rigs: swap the joints for `BallSocketConstraint` |
| Camera collision | Built in: `StarterPlayer.DevCameraOcclusionMode` `Zoom` or `Invisicam`. A custom camera needs its own spherecast |
| Pathfinding | `PathfindingService:CreatePath()`, `Path:ComputeAsync()`, `Path:GetWaypoints()`. Recompute on `Path.Blocked`. `Humanoid:MoveTo()` gives up after 8 seconds, so call it again for each waypoint |
| Saving data | `DataStoreService` on the server. Use `UpdateAsync` inside `pcall`; save on `Players.PlayerRemoving` and in `game:BindToClose()` (30 seconds at most) |
| Multiplayer authority, prediction | `Workspace.AuthorityMode` `Server` gives server control with client prediction and rollback; put gameplay in `RunService:BindToSimulation()`. Without it, clients own their character's movement, so check it on the server |
| Sound | `Sound` inside a part is positional; set `RollOffMaxDistance`. Newer: `AudioPlayer` wired to an `AudioEmitter` or `AudioDeviceOutput` |
| Mobile controls | Default touch controls exist. For your own actions use `InputAction` with an `InputBinding` per device; `UIButton` links an on-screen button. Read `UserInputService.PreferredInput` |

**Common beginner traps**
- **Trusting a RemoteEvent.** Cheaters can fire any `RemoteEvent` with any values. In `OnServerEvent`, check type, range, distance, ownership and cooldown. The client asks to buy; the server looks up the price and decides.
- **Old `wait()`, `delay()` and `spawn()`.** All three are deprecated. `wait()` is throttled, so it can resume late. Use `task.wait()`, `task.delay()` and `task.spawn()`.
- **StreamingEnabled side effects.** Far parts are missing on the client, so `workspace.Door` errors in a LocalScript. Use `WaitForChild` with a timeout, or make the model `Atomic`. Parts can leave and return, which also fires added and removed signals and can lose local changes.
- **Saving in the wrong place.** Client scripts cannot reach data stores, and Studio cannot either until Studio access to API services is enabled. Use a separate test game, because Studio writes to the live data.
- **Code that looks for `Motor6D`.** New R15 avatars use `AnimationConstraint`. Writing `C0` or `C1` on it fails; use `Transform`, and search for both classes if old rigs must work too.

## GameMaker

**Recognise it:** a `.yyp` project file, `.yy` asset files and `.gml` code.
**Read the numbers:** call `show_debug_overlay(true)` for real FPS, texture swaps, vertex batches and time per stage (not on HTML5). Run with Debug and open the Profiler for time per event and function. Read `fps_real`, not `fps`, to see spare speed.

| Technique | In this engine |
|---|---|
| Draw calls, batching | Automatic until something breaks the batch: texture page, blend mode, shader or uniform change. Put sprites used together in one Texture Group. Set the blend mode once in a controller object, then draw all bullets with `with` |
| Static geometry | `vertex_freeze` on a vertex buffer that never changes |
| Culling | `instance_deactivate_region` and `instance_activate_region` around the camera. Run them on an alarm, not every step, and never in a Draw event |
| Loading hitches | `texture_prefetch` with a texture group name, before the level starts |
| Pooling | Not built in. Reuse with `instance_deactivate_object` and `instance_activate_object`. For sparks and smoke use particle systems instead of instances |
| Delta time | `delta_time` is in microseconds. Per second: `spd * delta_time / 1000000` |
| Simple collision | `move_and_collide()`, `place_meeting()`. Tile map collision is cheaper than many wall instances |
| CCD, tunnelling | Physics rooms: `phy_bullet = true`. Otherwise more iterations in `move_and_collide()`, or `collision_line()` from the old to the new position |
| Animation blending | Spine sprites only: `skeleton_animation_mix()` for crossfade, `skeleton_animation_set_ext()` for tracks. Frame sprites cannot blend; draw in-between frames |
| Foot IK, look-at | Not built in. With a Spine sprite, work out the angles and write them with `skeleton_bone_state_set()`. Simple aim: set `image_angle` with `point_direction()` |
| Ragdoll | Physics room: one instance per limb joined with `physics_joint_revolute_create()` and angle limits |
| Camera collision | Not needed in 2D. Clamp the position to the room, then `camera_set_view_pos()` |
| Pathfinding | `mp_grid_create()`, `mp_grid_add_instances()`, `mp_grid_path()`, then `path_start()`. `mp_potential_step()` only avoids simple obstacles |
| Saving data | Build a struct, `json_stringify()`, write it with a buffer or file function, read it back with `json_parse()`. Avoid `game_save()`; it is legacy |
| Multiplayer authority, prediction | Rollback functions such as `rollback_create_game()` predict input, for up to 4 players on the GX.games target only. Elsewhere use `network_create_server()` and `network_send_packet()`; authority and prediction are your own code |
| Sound | `audio_play_sound()` with a priority, `audio_play_sound_at()` or emitters for position. Call `audio_falloff_set_model()` first, because the default is no falloff |
| Mobile controls | `virtual_key_add()` maps a screen area to a key. `device_mouse_check_button()` reads each finger |

**Common beginner traps**
- **Delta time off by a million.** `delta_time` is not seconds or milliseconds. Also do not multiply twice.
- **Deactivated walls.** Everything outside the active region stops existing for collisions, so off-screen enemies walk through walls. Keep a margin, and keep walls and controllers active.
- **Surfaces disappear.** They live in texture memory and can be lost when the game is minimised. Check `surface_exists()` before each use and rebuild if needed.
- **Game logic in the Draw event.** Put it in Step. Draw events should only draw.
- **Separate Texture Page ticked on many sprites.** Each one gets its own page and breaks batching.

## Phaser

**Recognise it:** `phaser` in `package.json` or a script tag, and `new Phaser.Game(config)`. Check the version first: 4.x is current, and many projects and tutorials are still 3.x. Rows marked v4 do not exist in 3.x.
**Read the numbers:** `this.game.loop.actualFps` for FPS. There is no built-in profiler, so record in the browser's Performance panel. Set `debug: true` in the Arcade config to draw bodies. The debug build of Phaser includes SpectorJS (`renderer.spector`) to inspect draw calls.

| Technique | In this engine |
|---|---|
| Draw calls, batching | Load one atlas with `this.load.atlas()` instead of single images. This matters more on phones, where `autoMobileTextures` uses one texture per batch |
| Instancing | `this.add.blitter()` for many simple copies of one texture. `this.add.spriteGPULayer()` draws thousands in one call (v4, WebGL) |
| Culling | A `TilemapLayer` draws only visible tiles. A `TilemapGPULayer` costs the same at any tile count (v4). Hide or pool far sprites yourself |
| Streaming | Not built in. Split the world into chunks, and create or destroy them as the camera moves |
| Pooling | `Group` with `maxSize`, `get()` and `killAndHide()`. For Arcade sprites use `disableBody(true, true)` and `enableBody()` |
| Delta time | `update(time, delta)` gives milliseconds, so use `speed * delta / 1000` |
| Simple collision | Arcade Physics: `physics.add.collider()` and `overlap()` with boxes or circles. Use Matter only for rotation, odd shapes or joints |
| CCD, tunnelling | Not built in. Arcade against tiles: raise `tileBias` to about the tile size. Also cap with `body.setMaxSpeed()`, raise the physics `fps`, or test the path with `Phaser.Geom.Intersects.LineToRectangle`. Matter: `this.matter.intersectRay()` |
| Animation blending | Frame animations cannot blend. `anims.addMix()` only adds a delay between two. For bone animation use the Spine plugin from Esoteric Software |
| Foot IK | Not built in. Use Spine, or compute two-bone angles for separate limb sprites |
| Look-at | `Phaser.Math.Angle.Between()`, then turn gradually with `Phaser.Math.Angle.RotateTo()`; its last argument is radians per call, so scale it by delta |
| Ragdoll | Matter bodies joined with `this.matter.add.constraint()` |
| Camera collision | Not needed in 2D. `cameras.main.setBounds()` with `startFollow()` |
| Pathfinding | Not built in. Run A* on the tile grid, in your own code or a library |
| Saving data | Not built in. `JSON.stringify` to `localStorage`. The `HIDDEN` game event is a good time to save |
| Multiplayer authority, prediction | Not built in. Run a separate server over WebSocket; prediction and interpolation are your own code |
| Sound | `this.sound.add()`. For position, set `source` with `follow` and `refDistance` |
| Mobile controls | One touch pointer by default; call `this.input.addPointer()` for a second thumb. Draw your own buttons. Use the `Phaser.Scale.FIT` mode |

**Common beginner traps**
- **Velocity multiplied by delta.** `setVelocity` is already in pixels per second. Only use delta when changing `x` or `y` by hand.
- **Events pile up after a restart.** Phaser clears a scene's objects, timers and input, but not listeners on `this.events`, `this.scale`, `this.game.events` or `this.registry.events`. Remove those on the scene's `SHUTDOWN` event.
- **Pooled object is invisible or cannot be hit.** `get()` does not wake a reused object. Set it active and visible, and enable its body again.
- **Positional sound is silent.** `refDistance` defaults to 1 pixel. Try 100 or more.
- **Animation frozen on its first frame.** `play('run')` runs every update. Pass `true` as the second argument to ignore repeat calls.

## Pygame

**Recognise it:** `import pygame`, with `pygame` or `pygame-ce` in `requirements.txt` or `pyproject.toml`. Both import under the same name, but a few features exist only in `pygame-ce`.
**Read the numbers:** `clock.get_fps()` is the average of the last ten ticks. `clock.get_rawtime()` is the milliseconds of real work, without the FPS cap wait. For time per function run `python -m cProfile -s cumulative main.py`.

| Technique | In this engine |
|---|---|
| Draw calls, batching | No batching to break. The cost is pixels copied. Call `convert()` or `convert_alpha()` on every loaded image, and draw many with `Surface.blits()` (`fblits()` in pygame-ce) |
| Instancing | Not built in. Load an image once and share the same `Surface` between sprites |
| Culling | Not built in. Before drawing, test `camera_rect.colliderect(sprite.rect)`; for tile maps, loop only over visible rows and columns |
| Static background | Draw it once to its own `Surface`, then blit that. For a mostly still screen, `pygame.sprite.LayeredDirty` redraws only changes |
| Pooling | Not built in. Keep a list of spare sprites; `kill()` takes a sprite out of its groups and `group.add()` brings it back |
| Delta time | `dt = clock.tick(60) / 1000` gives seconds |
| Simple collision | `Rect.colliderect()`, `pygame.sprite.spritecollide()`, `collide_circle`. Use `collide_mask` only after the boxes touch, and store `sprite.mask` |
| CCD, tunnelling | Not built in. Move in several small steps, or test the path with `Rect.clipline(old_pos, new_pos)` |
| Animation blending | Not built in. Frames cannot blend; choose frames from a timer |
| Foot IK | Not built in. Two-bone angles with `math.acos` and `math.atan2` for separate limb images |
| Look-at | Angle from `math.atan2`, then `pygame.transform.rotate()` of the original image. Remember that y points down |
| Ragdoll | Not built in. Use a physics library such as Pymunk |
| Camera collision | Not needed in 2D. Clamp the camera offset to the level size |
| Pathfinding | Not built in. A* on the grid with `heapq` |
| Saving data | Not built in. Python `json` to a file. Write a temporary file, then `os.replace()`, so that a crash cannot leave half a save |
| Multiplayer authority, prediction | Not built in. Python `asyncio` or `socket`. Run the game rules on the server and send inputs only |
| Sound | `pygame.mixer.Sound` for effects, `pygame.mixer.music` for streamed music. Positional: set left and right with `Channel.set_volume()` |
| Mobile controls | Touch arrives as `FINGERDOWN`, `FINGERMOTION` and `FINGERUP` events. On-screen buttons are your own code |

**Common beginner traps**
- **Loading, scaling or making fonts inside the loop.** Do it once before the loop and keep the result.
- **Slow movement does nothing, or drifts.** `Rect` in pygame stores whole numbers. Keep the position in a `Vector2` and copy it to the rect. pygame-ce also has `FRect`.
- **Window says "not responding".** Events must be handled every frame with `pygame.event.get()`. Do not use `time.sleep()` or `pygame.time.wait()` for game delays.
- **Image gets blurry and grows while turning.** Each rotation is applied to the last rotated image. Always rotate the original and set the new rect to the old centre.
- **Some sounds do not play.** The mixer has 8 channels by default. Raise it with `pygame.mixer.set_num_channels()`.

## HTML canvas and vanilla JS

**Recognise it:** a `<canvas>` with `getContext("2d")` and no engine in `package.json` or the script tags. `getContext("webgl")` is a different case: use the Three.js advice for ideas.
**Read the numbers:** Chrome DevTools: record in the Performance panel, or tick Frame rendering stats in the Rendering tab for live FPS. Time a section with `performance.now()`.

| Technique | In this engine |
|---|---|
| Draw calls, batching | Fewer canvas calls: one path for many lines, sprites from one sheet, objects with the same style drawn together |
| Pre-rendering | Draw complex shapes once to a hidden canvas or `OffscreenCanvas`, turn it into an `ImageBitmap`, then `drawImage()` it |
| Layers | A separate `<canvas>` for background, game and UI. Redraw only the one that changed |
| Culling | Not built in. Skip objects outside the camera rectangle; loop only over visible tiles |
| Streaming | Not built in. `fetch` map chunks as the player gets near and drop far ones |
| Pooling | Not built in. Keep an array of objects with an `active` flag and reuse them |
| Delta time | Use the timestamp that `requestAnimationFrame` passes in: `dt = Math.min((now - last) / 1000, 0.1)` |
| Simple collision | Your own box or circle test. With many objects, use a grid or quadtree first |
| CCD, tunnelling | Not built in. Move in small steps, or test the line from the old to the new position |
| Animation blending | Not built in. Frames cannot blend; for shapes drawn in code, interpolate the joint angles |
| Foot IK, look-at | Not built in. Two-bone angles with `Math.acos` and `Math.atan2`; look-at is `Math.atan2(dy, dx)` with a limited turn speed |
| Ragdoll | Not built in. Use a 2D physics library such as Matter.js |
| Camera collision | Not needed in 2D. Clamp the camera to the map, then `ctx.translate()` |
| Pathfinding | Not built in. A* on the grid; move it to a Web Worker if it causes spikes |
| Saving data | `localStorage` with `JSON.stringify` inside `try`/`catch`; IndexedDB for large saves. Save on `visibilitychange`, the last event a page can rely on |
| Multiplayer authority, prediction | Not built in. `WebSocket` to a server that runs the rules. For fast updates, an `RTCDataChannel` with `ordered: false` and `maxRetransmits: 0` |
| Sound | Web Audio API: decode once to an `AudioBuffer`, play each time with a new `AudioBufferSourceNode`. `StereoPannerNode` or `PannerNode` for position |
| Mobile controls | Pointer events with one entry per `pointerId`, and CSS `touch-action: none` on the canvas |

**Common beginner traps**
- **Faster on a 144 Hz screen.** `requestAnimationFrame` follows the display. Movement without delta time speeds up with it. The loop also pauses in a hidden tab, so limit the first delta afterwards.
- **Two loops after restart.** Each restart starts another `requestAnimationFrame` chain. Keep the id and call `cancelAnimationFrame()` first.
- **Blurry on phones, or slow after fixing the blur.** Set canvas width and height to the CSS size times `devicePixelRatio`, then `ctx.scale()`. Cap the ratio at about 2 (rule of thumb). For pixel art set `imageSmoothingEnabled = false`. Changing the width resets the context, so set these again after a resize.
- **No sound until a click.** Browsers block audio before the user interacts. Call `audioContext.resume()` inside a click or key handler.
- **Keys feel laggy.** Do not move the player inside `keydown`, because it depends on key repeat. Store pressed keys by `event.code` and read them in the loop.
