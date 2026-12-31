# Game world, gameplay systems and multiplayer: from vague words to the right fix

API names checked December 2026. If the project uses a newer major version, confirm the name in its docs or installed source before using it.

## Contents
1. Enemies get stuck or cannot reach the player | 2. Enemies are dumb or all act the same | 3. Enemies stack on top of each other | 4. Pause, restart or game speed is broken  
5. Clicking, picking up or triggers do not work | 6. Controls feel wrong or do not work on phone or gamepad | 7. Game UI is cut off, tiny or in the way | 8. Terrain is random, boring or unnatural  
9. Trees and props look randomly dropped | 10. Levels are boring, broken or always the same | 11. Game is too hard, too easy, boring or confusing | 12. Progress is lost or old saves break  
13. Every change breaks something else | 14. Everything shakes far from the start | 15. Other players jump, lag or rubber-band | 16. Players see different things, or cheat

### 1. Enemies get stuck or cannot reach the player
**They say:** "enemy walks into wall", "zombies stuck at corner", "npc not moving", "ai goes through walls", "enemy just stands there"
**Check:** Draw the walkable area and the current path. No area drawn means it was never baked. A path that ends early means the goal is off the mesh. A good path with a stuck body means a movement or collider problem.

| If you see | It is called | Do this |
|---|---|---|
| Code moves straight at the player | **Pathfinding (navmesh or A\*)** | 3D: use a navmesh. Unity: NavMesh Surface and `NavMeshAgent`. Unreal: Nav Mesh Bounds Volume. Godot: `NavigationRegion3D` and `NavigationAgent3D`. three: `recast-navigation`. Tile map: A\*, or Godot `AStarGrid2D` |
| Nothing is drawn as walkable | **Navmesh not baked** | Bake it. For levels made at run time, bake after generation finishes |
| Agent scrapes or catches on corners | **Agent radius too small** | Bake with a radius at least as large as the collider. Changing it on the agent alone does not change the baked mesh |
| Path stops early | **Partial path / goal off the mesh** | Snap the goal to the nearest mesh point. Unity: `NavMesh.SamplePosition`, then check `pathStatus` |
| Will not cross a gap, ladder or door | **Off-mesh link** | Unity: NavMesh Link. Unreal: Nav Link Proxy. Godot: `NavigationLink3D` |
| Walks into moved crates or closed doors | **Dynamic obstacle** | Carve the mesh when the obstacle rests. Unity: NavMesh Obstacle with Carve |

**Done when:** an enemy spawned in every room reaches the player, or reports that no path exists.
**Don't:** add random jumps or teleports to free stuck enemies before looking at the drawn path.

### 2. Enemies are dumb or all act the same
**They say:** "make the ai smarter", "enemies are stupid", "they always know where i am", "enemy keeps switching", "boss is boring"
**Check:** List the enemy's states and what it senses. If the only logic is "if near, chase and attack", states and perception are missing.

| If you see | It is called | Do this |
|---|---|---|
| One chain of if statements | **State machine (FSM), or behaviour tree when it grows** | Patrol, investigate, chase, attack, retreat. Unity: Behavior package. Unreal: Behavior Tree or StateTree |
| Sees through walls or from behind | **Perception (vision cone, line of sight, hearing)** | Check distance, then angle, then a raycast. Unreal: AI Perception |
| Forgets the player at once, or never | **Last known position and memory** | Store position and time, search there, then give up |
| Flickers between two actions | **Hysteresis / cooldown** | Use a larger distance to leave a state than to enter it. Add a minimum time per state |
| Everyone attacks at the same moment | **Attack tokens** | Allow only a few attackers at a time. Others circle or reposition |

**Done when:** a debug label over each enemy shows its state, and a player can escape by breaking line of sight.
**Don't:** raise health and damage and call it smarter AI.

### 3. Enemies stack on top of each other
**They say:** "zombies merge into one", "enemies overlap", "they all stand in same spot", "crowd is glitching"
**Check:** Do all agents share the same target point? Do they have avoidance or only a shared path?

| If you see | It is called | Do this |
|---|---|---|
| They overlap while moving | **Local avoidance (RVO)** | Unity: `obstacleAvoidanceType` and radius. Unreal: RVO in Character Movement, or `DetourCrowdAIController`. Godot: see the next row. three: Recast `Crowd` |
| Godot avoidance is on but does nothing | **Safe velocity not used** | Set `avoidance_enabled`, set `velocity`, then move with the `velocity_computed` result |
| No navigation library | **Separation steering** | Push away from neighbours, stronger when closer. Find neighbours with a spatial hash |
| They all pile onto the player's exact point | **Surround slots** | Give each enemy its own offset point on a ring around the target |

**Done when:** twenty enemies chasing a standing player form a ring with no overlapping bodies.
**Don't:** enable RVO and Detour Crowd together in Unreal. Pick one.

### 4. Pause, restart or game speed is broken
**They say:** "restart doesnt reset", "game runs faster on my friends pc", "pause not stopping enemies", "score doubles after restart", "after alt tab everything teleports"
**Check:** Grep for movement without delta time, for listeners, timers and loops added in a start function, and for global or static state. Restart three times. Does anything get faster or doubled each time?

| If you see | It is called | Do this |
|---|---|---|
| Speed depends on frame rate | **Delta time, fixed timestep** | Multiply movement by the frame's seconds (R3F: `delta` in `useFrame`). Step physics by a constant amount from an accumulator |
| Huge jump after a tab switch | **Delta clamping** | Limit delta to about 0.1 s (rule of thumb). three: use `Timer`, because `Clock` is deprecated since r183 |
| Faster or doubled after each restart | **Leaked loops and listeners** | Keep one animation loop. Remove listeners, timers and subscriptions on teardown. React: return a cleanup from `useEffect` |
| Old score or enemies survive | **State not reset** | Build all run state in one `createInitialState()` and call it on every start. Unity: reset static fields when domain reload is off |
| Enemies move while paused | **Pause as a game state** | Unity: `Time.timeScale = 0`. Godot: `get_tree().paused` with `process_mode`. Web: skip the update, keep drawing. Menus need unscaled time (Unity: `unscaledDeltaTime`) or `process_mode` Always (Godot) |
| Frozen after restarting from pause | **Pause flag survives** | Set `timeScale` to 1, or `paused` to false, before loading the scene |

**Done when:** three restarts in a row give the same start state, and speed matches at 30 and 144 frames per second.
**Don't:** reload the web page to restart. It hides the leak and loses settings.

### 5. Clicking, picking up or triggers do not work
**They say:** "cant click the object", "click is off", "pickup not working", "door trigger not firing", "it clicks thru the menu"
**Check:** Log the hit list on click, and draw the ray and the colliders. Is there no hit, the wrong hit, or a hit that nothing handles?

| If you see | It is called | Do this |
|---|---|---|
| Click lands beside the object | **Pointer to NDC conversion** | three: use the canvas `getBoundingClientRect()`, not the window size, and convert to -1 to 1 |
| Something invisible blocks the ray | **Layers / collision mask** | Raycast only against an interactable layer |
| Click passes through the UI | **Input consumption** | Unity: `EventSystem.current.IsPointerOverGameObject()` (for touch, pass the `fingerId`). Godot: use `_unhandled_input`. Web: stop the event on UI elements |
| R3F click also hits objects behind | **Event propagation** | Call `event.stopPropagation()` in the front object's handler |
| Trigger never fires | **Trigger volume setup** | Unity: one object needs a Rigidbody, and Is Trigger must be on. Unreal: Generate Overlap Events on both. Godot: `Area3D` layer and mask must match |
| Fires many times | **No enter guard** | Act on enter only. Mark the item as collected before playing effects |

**Done when:** the item under the pointer highlights, and exactly one pickup happens per press.
**Don't:** make the visible model bigger to make it easier to click.

### 6. Controls feel wrong or do not work on phone or gamepad
**They say:** "controls are bad", "jump not working sometimes", "add mobile controls", "controller not working", "keys stuck", "let me change keys"
**Check:** Grep for hard-coded key names inside gameplay code. Test press, hold, two keys together, and losing window focus while holding a key.

| If you see | It is called | Do this |
|---|---|---|
| Key names spread through the code | **Input action mapping** | Gameplay reads "jump", never "Space". Unity: Input System. Unreal: Enhanced Input. Godot: `InputMap`. drei: `<KeyboardControls>` |
| Players want other keys | **Key rebinding** | Unity: `PerformInteractiveRebinding()`, then `SaveBindingOverridesAsJson()`. Unreal: Enhanced Input User Settings. Godot: `InputMap.action_erase_events` and `action_add_event` |
| Jump press is sometimes ignored | **Input buffering and coyote time** | Remember a press for about 100 ms, and allow a jump just after leaving a ledge (rule of thumb) |
| Keeps walking after alt-tab, or drifts on a gamepad | **Stuck input state, stick dead zone** | Clear held keys on `blur` and on pause. Ignore small stick values |
| Phone page scrolls or zooms | **Touch action** | CSS `touch-action: none` on the canvas. Use pointer events with one id per finger |

**Done when:** the full game can be played with keyboard, gamepad and touch without changing gameplay code.
**Don't:** fake keyboard events from touch buttons. Feed the same action layer.

### 7. Game UI is cut off, tiny or in the way
**They say:** "ui is too small on phone", "health bar behind notch", "text goes off screen", "hud is ugly", "name tag looks weird"
**Check:** Test 16:9, a tall phone and an ultrawide window. Is the layout anchored, and is it scaled by one rule?

| If you see | It is called | Do this |
|---|---|---|
| Size changes wildly between screens | **Resolution-independent scaling** | Unity: Canvas Scaler, Scale With Screen Size. Unreal: DPI Curve. Godot: `stretch/mode` = `canvas_items`, `aspect` = `expand`. Web: `clamp()` and `rem` |
| Elements drift from the corners | **Anchors** | Anchor each element to its own corner or edge |
| Hidden by a notch or rounded corner | **Safe area** | Unity: `Screen.safeArea`. Unreal: Safe Zone widget. Godot: `DisplayServer.get_display_safe_area()`. Web: `env(safe-area-inset-top)` with `viewport-fit=cover` |
| Health bars above heads need to follow | **World-space UI / billboarding** | Unity: World Space canvas. Unreal: Widget Component. Godot: `Label3D`, or project with `unproject_position`. R3F: drei `<Html>` or `<Billboard>`. Showing data on the object itself, such as ammo on the gun, is diegetic UI |

**Done when:** nothing is cut off or overlapping at 16:9, 20:9 and 21:9, and text is readable at arm's length on a phone.
**Don't:** position elements with fixed pixel values taken from your own screen.

### 8. Terrain is random, boring or unnatural
**They say:** "make realistic mountains", "terrain looks like noise", "hills are all same", "minecraft like world", "map is boring"
**Check:** Render the height map as a grey image. Is it one blob size, evenly bumpy, or missing large shapes? Do biomes come from height only?

| If you see | It is called | Do this |
|---|---|---|
| Smooth bumps of one size | **Noise octaves / fBm** | Add 4 to 6 layers (rule of thumb). Double the frequency and halve the amplitude each time, then divide by the total amplitude |
| Bumpy everywhere, no flat land | **Height redistribution** | Raise height to a power or use a curve. This gives flat valleys and steep peaks |
| Round hills, no mountain chains | **Ridged noise, then erosion** | Use `1 - abs(noise)` with a mountain mask. Simulate hydraulic erosion while loading to carve gullies |
| Blobby and artificial shapes | **Domain warping** | Offset the sample position with other noise. Godot: `domain_warp_enabled` in `FastNoiseLite` |
| Biomes form stripes by height | **Biome map from height and moisture** | Use a second noise for moisture and look up both. Blend across borders |
| Same map each time, or never the same | **World seed** | Pass one seed to a seeded generator. Never call `Math.random()` in world code |
| Cracks or steps between chunks | **Chunk border mismatch** | Sample noise in world coordinates, and share border heights and normals |

**Done when:** the same seed gives the same map, and a bird's-eye view shows large plains, chains and valleys.
**Don't:** only raise the noise amplitude. It gives taller bumps, not mountains.

### 9. Trees and props look randomly dropped
**They say:** "trees are in the water", "trees overlap", "forest looks fake", "rocks floating", "too many in one place"
**Check:** Read the placement code. Is it plain random x and z? Does it test slope, height, water, roads and spacing?

| If you see | It is called | Do this |
|---|---|---|
| Clumps, gaps or overlaps | **Poisson disk sampling** | Enforce a minimum distance (Bridson's algorithm). A jittered grid is a cheap substitute. Unreal: PCG Surface Sampler with Self Pruning. three: `MeshSurfaceSampler` samples points but does not space them |
| Trees on cliffs, roads or water | **Placement rules / scatter mask** | Reject by slope, height, water level and a painted or generated mask |
| Even spread, no real forest | **Density map** | Drive the chance to place with low-frequency noise to make groves and clearings |
| Floating or half buried | **Ground snapping** | Raycast down, sink slightly, and align rocks to the surface normal. Keep trees mostly upright |
| All copies look the same | **Transform and tint variation** | Vary yaw, scale (about 0.8 to 1.2, a rule of thumb) and colour. Use 3 or more models |

**Done when:** no prop overlaps, floats, or stands in water, and the same seed repeats the layout.
**Don't:** fix overlaps by placing fewer objects at random.

### 10. Levels are boring, broken or always the same
**They say:** "generate random dungeon", "rooms not connected", "level makes no sense", "same map every time", "cant finish the level"
**Check:** Does the generator prove that start connects to exit? Is there a seed? Is content placed by rule or by pure chance?

| If you see | It is called | Do this |
|---|---|---|
| Rooms overlap or are not connected | **BSP and a room graph** | Binary space partitioning gives one room per leaf. Join rooms with a minimum spanning tree, then add a few extra links for loops |
| Level cannot be finished | **Reachability check** | Flood fill from start. Confirm the exit, and that each key comes before its lock. Otherwise generate again |
| Tiles do not fit together | **Wave function collapse (WFC)** | Define which tiles may touch. Restart or backtrack on a contradiction |
| Random but lifeless | **Hand-made room templates** | Assemble authored rooms by socket. Control the order: calm, fight, reward |
| A bug cannot be reproduced | **Seed logging** | Show and store the seed, with separate random streams for layout, loot and effects |

**Done when:** an automated run of 1000 seeds finds a path to the exit in every level.
**Don't:** use WFC to guarantee a goal path. It only makes neighbours match.

### 11. Game is too hard, too easy, boring or confusing
**They say:** "make it more fun", "too hard", "gets boring fast", "nobody knows what to do", "money is useless", "loot is unfair"
**Check:** Log time per level, deaths, and currency earned and spent. Watch one new player in silence. Note where they stop or ask.

| If you see | It is called | Do this |
|---|---|---|
| Sudden walls or flat stretches | **Difficulty curve** | Put health, damage and spawn rate in a table or curve per level. Rise in steps with rests |
| Same pressure all the time | **Spawn director / pacing** | Spend a budget by tension: build up, peak, relax. Spawn outside the view |
| Good drops never come | **Weighted loot table with pity** | Use weights by rarity, and raise the chance after each failure |
| Players are rich or stuck | **Sources and sinks** | List every way currency enters and leaves. Add upkeep, upgrades or repairs |
| New players are lost | **Onboarding** | Teach one action at a time in a safe spot, by doing. Show the hint only if the player waits |

**Done when:** a new player finishes the first level without help, and the logged deaths per level rise gradually.
**Don't:** add more features before the core loop is fun for five minutes.

### 12. Progress is lost or old saves break
**They say:** "save not working", "lost my progress", "game crashes after update", "add save and load", "items missing after load"
**Check:** Save, quit fully, reload and compare. Open the save file. Is it plain data, complete, and does it have a version number?

| If you see | It is called | Do this |
|---|---|---|
| Whole objects are saved | **Serialisation to plain data** | Save ids and values, not scene objects. Rebuild objects on load |
| Some fields are missing after load | **Unsupported types** | Unity `JsonUtility` skips dictionaries. Godot JSON has no Vector types. JavaScript `Map`, `Set` and `Date` need conversion |
| Old saves crash after an update | **Save versioning and migration** | Store `version`, then run each upgrade step in order. Give new fields defaults |
| File is empty after a crash | **Atomic write and backup** | Write to a temporary file, then rename it. Keep the last good copy |
| Web saves fail or vanish | **Browser storage limits** | Use IndexedDB for large saves. Handle quota errors. Offer export and import |

**Done when:** a save from the previous version loads, and save then load gives identical state.
**Don't:** store secrets or trusted scores in a local save. The player can edit it.

### 13. Every change breaks something else
**They say:** "fix one thing another breaks", "code is a mess", "adding a weapon takes forever", "ai keeps breaking my game", "one giant file"
**Check:** Find the largest file and count the boolean flags for player state. Add one new item on paper. How many files must change?

| If you see | It is called | Do this |
|---|---|---|
| `isJumping`, `isDead`, `isAttacking` flags clash | **State machine** | Allow one state at a time, with listed transitions |
| Player code calls UI, sound and score | **Event bus / signals** | Emit "enemy died" and let the others listen. Unity: C# events. Unreal: delegates. Godot: signals |
| Stats are written inside the code | **Data-driven config** | Unity: ScriptableObject. Unreal: Data Asset or Data Table. Godot: Resource. Web: typed JSON |
| Inventory bugs or duplicated items | **Item definition vs item instance** | Slots hold an item id, a count and unique data. All changes go through one add, remove and move API |
| Quest or dialogue logic is spread everywhere | **Quest as data, dialogue graph** | Objectives listen to events. Dialogue is nodes with choices and conditions (Ink, Yarn Spinner) |

**Done when:** adding a new enemy or item needs one data entry and no changes to existing logic.
**Don't:** rewrite everything in one go. Move one system, test it, then move the next. An entity component system (ECS) is only worth it for thousands of similar entities.

### 14. Everything shakes far from the start
**They say:** "character is jittering far away", "shaking when i go far", "gun wobbles", "physics breaks on big map"
**Check:** Log the player's distance from the world origin. Teleport back to 0,0,0. If the shaking stops, it is number precision. If not, look at camera and physics timing instead.

| If you see | It is called | Do this |
|---|---|---|
| Worse with distance from the origin | **Floating-point precision** | Keep play near the origin. Godot's guide suggests about 2 to 4 km for first person in single precision |
| World must be larger | **Floating origin (origin shifting)** | When the player passes a limit, move everything back by the same offset, including physics and particles. Unreal's origin shifting does not support multiplayer |
| Engine offers 64-bit positions | **Double precision** | Unreal 5: built in (Large World Coordinates, still marked Beta in Epic's docs), but Niagara still uses floats. Godot: custom build with `precision=double` |
| Large world loads all at once | **World streaming (chunks)** | Load by distance. Unreal: World Partition. Unity: Addressables or additive scenes |

**Done when:** the player model is steady at the farthest reachable point of the map.
**Don't:** smooth the camera to hide it. The physics is still wrong.

### 15. Other players jump, lag or rubber-band
**They say:** "multiplayer is laggy", "players teleporting", "my character snaps back", "i shot him but no hit", "delay when i press"
**Check:** Compare your own character with the others, first locally and then with 100 ms of added delay and some packet loss. A low frame rate is a performance issue, not this.

| If you see | It is called | Do this |
|---|---|---|
| Other players move in steps | **Entity interpolation** | Buffer snapshots and draw slightly in the past, about two send intervals. Unity NGO: `NetworkTransform` Interpolate |
| Your own moves are delayed | **Client-side prediction** | Apply input at once, send it with a sequence number. Unreal Character Movement does this already. Unity NGO has only client anticipation; Netcode for Entities has full prediction |
| You snap back while moving | **Server reconciliation** | Take the server state, drop acknowledged inputs, replay the rest, then smooth the small error. Use the same fixed step on both sides |
| Shots miss moving targets you aimed at | **Lag compensation** | The server rewinds targets to what the shooter saw, with a time limit. Unity Netcode for Entities has it. NGO needs your own |
| Bursts of delay on loss | **Head-of-line blocking** | WebSocket is ordered and reliable. Use WebRTC data channels or WebTransport datagrams for positions, or accept larger buffers |
| Smooth, but reacts late | **Tick rate / send rate** | Read the setting. Colyseus sends state every 50 ms by default. Raise it only after interpolation works. If only distant players suffer, host closer |
| Fighting game feels sluggish | **Rollback netcode** | Predict the remote input, then re-simulate on a mismatch. Needs a deterministic game step |

**Done when:** at 100 ms round trip and 2% loss, your own input feels instant and others move smoothly.
**Don't:** raise the send rate to fix jumpy players. Without interpolation they still jump.

### 16. Players see different things, or cheat
**They say:** "enemy is dead on my screen but not his", "out of sync", "items duplicated", "people are hacking", "lags with many players"
**Check:** For each important value, ask who decides it. Search for client messages that carry results such as position, damage, score or items.

| If you see | It is called | Do this |
|---|---|---|
| Each client runs its own enemies | **Desync: needs an authoritative server** | The server simulates enemies, damage and loot. Clients only draw and send input. In lockstep games, compare a state hash every few ticks to find the drift |
| Client sends "I hit for 50" | **Server-side validation** | Send intent ("fire, direction"). The server checks range, ammo, cooldown and speed. Limit message rate. The server also rolls all random results |
| Events are missing or out of order | **Reliable vs unreliable channel** | Deaths and pickups go reliable. Positions go unreliable. Godot: `@rpc` transfer mode. Send late joiners a full snapshot first |
| Bandwidth grows with player count | **Interest management** | Send only nearby entities. Unreal: `NetCullDistanceSquared`. NGO: `CheckObjectVisibility`. Godot: visibility filters. It also limits wall hacks |

**Done when:** an edited client that sends false damage or position changes nothing for the other players.
**Don't:** rely on hiding or obfuscating client code. Anything the client decides can be changed.

## Quick glossary

| They describe | Term |
|---|---|
| Caves and overhangs in terrain | Marching cubes or dual contouring over a density field |
| Hundreds of units to one goal | Flow field pathfinding |
| Guess where a moving thing will be | Dead reckoning (extrapolation) |
