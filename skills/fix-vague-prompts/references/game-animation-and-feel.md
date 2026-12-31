# Game animation, movement, camera and feel: symptom to technique

API names checked December 2026. If the project uses a newer major version, confirm the name in its docs or installed source before using it.

Contents (search for the heading text). R3F is React Three Fiber, UE is Unreal Engine.
- **Animation:** Character is stuck in a T-pose · Feet slide on the ground · Animation snaps or restarts · Feet float or sink on stairs and slopes · Cannot move and attack at the same time · Motion looks stiff or robotic · Head, aim or hands miss the target · Hair, cloth or ragdoll is stiff or goes wild · Model bends or stretches wrongly
- **Movement:** Movement or camera jitters · Character faces or moves the wrong way · Falls through the floor or passes through walls · Jump feels floaty or ignores the button · Controls feel slidy or sticky
- **Camera, combat, scale:** Camera goes through walls · Hits feel weak · Animated characters are slow or vanish

### Character is stuck in a T-pose
**They say:** "animation not working", "he is standing like a cross", "model is loaded but not moving", "only one enemy animates"
**Check:** Print the clip names and read the console. Then search for the per-frame animation update.

| If you see | It is called | Do this |
|---|---|---|
| Three.js with no `mixer.update(delta)` in the loop | **mixer not updated** | Call it once per frame with seconds. In drei, `useAnimations` already does this; attach its `ref` to the model |
| Clip lookup returns null or undefined | **clip name mismatch** | Use the printed name exactly, for example `gltf.animations.map(c => c.name)` |
| "PropertyBinding: No target node found" | **bone name mismatch** | Make track names match bone names. Three.js removes `. : / [ ]` from node names on load |
| Clip was made for another character | **retargeting** | Unity: Humanoid rig on both. UE: IK Rig + IK Retargeter. Godot: BoneMap in import. Three.js: `SkeletonUtils.retargetClip` |
| Only one of several copies moves | **shared skeleton** | Three.js: copy with `SkeletonUtils.clone(scene)`, not `scene.clone()`, and give each copy its own mixer |
| Plays, but in extreme slow motion | **delta consumed twice** | `clock.getDelta()` is called twice per frame. Read it once and share the value |

**Done when:** the idle clip visibly loops on every instance and the console has no binding warnings.
**Don't:** rewrite the animation state code before confirming that one clip plays alone.

### Feet slide on the ground
**They say:** "he is skating", "walking like on ice", "legs move but speed is wrong", "fix the walk animation"
**Check:** Log real ground speed (position change divided by delta). Turn off the movement code: if the character still travels, the clip has root motion.

| If you see | It is called | Do this |
|---|---|---|
| Feet skate at a constant rate | **stride and speed matching** | Playback rate = real speed / speed the clip was made for. Three.js `setEffectiveTimeScale`, Unity state speed multiplier, Godot TimeScale node, UE Stride Warping |
| Skates only between walk and run | **blend space / blend tree** | Drive the blend with real speed and align foot contacts (UE Sync Groups, Godot blend space `sync_mode`) |
| Moves double, or snaps back at each loop | **root motion vs in-place** | Let only one system move the body. In-place: remove horizontal hip motion. Root motion: Unity `applyRootMotion`, UE Enable Root Motion, Godot `get_root_motion_position()` |
| Skates only when strafing, starting or stopping | **directional blend, start/stop clips** | Blend by local velocity on two axes. UE also has Orientation Warping |
| Speed matches but planted foot still creeps | **foot locking** | Hold the foot's world position with IK while it is planted, then blend out. UE: Foot Placement node |

**Done when:** a marker dropped under a planted foot stays under it until the foot lifts, at walk and at run.
**Don't:** add foot IK first. IK cannot hide a wrong playback speed.

### Movement or camera jitters
**They say:** "camera is shaking", "player vibrates when running", "it lags but fps is 60", "not smooth"
**Check:** Detach the camera and keep it still. If the character now looks smooth, the fault is camera order. If not, it is the body's update.

| If you see | It is called | Do this |
|---|---|---|
| Body moves in a fixed physics step and is drawn as is | **fixed timestep interpolation** | Unity `Rigidbody.interpolation = Interpolate`. Godot `physics/common/physics_interpolation`. react-three-rapier `interpolate` with a numeric `timeStep`. Raw Rapier: blend the last two states |
| Interpolation is on, but code writes the transform | **bypassed interpolation** | Move through physics in the fixed step (Unity `MovePosition` in `FixedUpdate`, Godot `_physics_process`) |
| Camera updates before the target | **update order** | Move the camera last: Unity `LateUpdate` or Cinemachine Smart Update; Godot `_process` with `get_global_transform_interpolated()`; Three.js after the character update |
| Camera reads the physics position | **raw vs rendered position** | Follow the visual object's world position, not `rigidBody.translation()` |
| `lerp(a, b, 0.1)` every frame | **frame-rate dependent smoothing** | Use `1 - exp(-k * delta)`: Three.js `MathUtils.damp`, Unity `SmoothDamp`, UE camera lag substepping |

**Done when:** running past a wall looks smooth at 60 Hz and at a higher or uncapped frame rate.
**Don't:** add more smoothing. In R3F, do not order hooks with a positive `useFrame` priority; that turns off automatic rendering. Use negative ones.

### Animation snaps or restarts
**They say:** "animation is glitchy", "it changes suddenly", "attack is stuck on first frame", "run keeps restarting"
**Check:** Log each call that starts a clip. One line per frame means it restarts. One line per change means it is a blending problem.

| If you see | It is called | Do this |
|---|---|---|
| Play or reset called every frame | **missing state-change guard** | Start a clip only when the state differs from the current one. Unity: also turn off Can Transition To Self on Any State |
| Pose changes in one frame | **crossfade** | Three.js `next.reset().play(); prev.crossFadeTo(next, 0.2)`. Unity `CrossFadeInFixedTime`. Godot `play(name, blend)`, whose default blend is 0. UE: transition blend time |
| Flashes to T-pose on the second use of a clip | **action disabled after fade-out** | Three.js: call `reset()` before fading an action back in |
| Attack starts late | **exit time** | Unity: turn off Has Exit Time for input-driven transitions |
| Flickers between idle and walk, or land and fall | **threshold flicker** | Use different enter and exit values (hysteresis), or damp the parameter |
| One-shot clip loops or jumps to its start pose | **loop mode** | Three.js `setLoop(LoopOnce)`, `clampWhenFinished = true`, mixer `finished` event. Godot: OneShot node |

**Done when:** holding a movement key logs one start, and no transition changes the pose within a single frame.

### Character faces or moves the wrong way
**They say:** "he walks backward", "model is reversed", "moonwalking", "W goes to wrong side when I turn camera", "spins full circle"
**Check:** Draw the code's forward vector as a line. Compare it with the nose, then with the velocity.

| If you see | It is called | Do this |
|---|---|---|
| Nose is always off by 90 or 180 degrees | **forward axis mismatch** | Rotate the visual child once, not the controller. glTF models face +Z; Three.js `lookAt` aims +Z for objects and -Z for cameras; Godot forward is -Z (`look_at` has `use_model_front`); Unity is +Z; UE is +X |
| Nose is right, but body slides backward | **moonwalk** | Velocity sign is flipped, or backward and strafe clips are missing. Choose clips by velocity in local space |
| W stops matching the view after turning the camera | **camera-relative movement** | Flatten camera forward and right onto the ground, normalize both, then combine them with input |
| Turns the long way round | **shortest-angle rotation** | Three.js `quaternion.rotateTowards`, Unity `Quaternion.RotateTowards`, Godot `rotate_toward` or `lerp_angle`, UE `RInterpTo` |
| Snaps to one fixed direction on key release | **zero-input facing** | Update facing only while input length is above a small threshold |
| Turns instantly, or feet twist while standing | **turn rate, turn in place** | Limit degrees per second (UE Orient Rotation to Movement + Rotation Rate). Add turn clips for standing turns |

**Done when:** after any camera turn, W moves away from the camera and the nose points along the movement.
**Don't:** flip a minus sign in the movement code to hide a rotated model.

### Falls through the floor or passes through walls
**They say:** "player falls down forever", "goes inside wall", "collision not working", "bullet passes the enemy"
**Check:** Draw the colliders. R3F `<Physics debug>`, Godot Visible Collision Shapes, UE `show Collision`, Unity Physics Debugger.

| If you see | It is called | Do this |
|---|---|---|
| No shape drawn, or layers do not match | **missing collider / collision mask** | Add the shape or fix the layer and mask |
| Code sets position directly | **teleporting past collision** | Use Unity `CharacterController.Move`, Godot `move_and_slide()`, UE movement input or a swept move, Rapier `computeColliderMovement` then `setNextKinematicTranslation` |
| Only fast or small objects pass through | **tunnelling** | Turn on continuous collision detection: Unity `collisionDetectionMode`, Godot `continuous_cd`, UE Use CCD, react-three-rapier `ccd`. Thicken thin walls. For bullets, raycast from the last position |
| Falls only right after loading | **spawned before the level collider** | Hold the player until the floor collider exists |
| Player tips over, or is pushed oddly | **character controller vs rigidbody** | Use a kinematic character controller for precise control, or lock rotation on a dynamic capsule |

**Done when:** sprinting and dashing into every wall type for 30 seconds never gets the player outside.
**Don't:** turn on CCD when the real cause is direct position writes; it does not correct them.

### Jump feels floaty or ignores the button
**They say:** "jump is like moon", "gravity is wrong", "jump not working sometimes", "I pressed it but he fell"
**Check:** Measure jump height `h` and time to the top `t`. Log presses against the grounded state. Times below are rules of thumb.

| If you see | It is called | Do this |
|---|---|---|
| Rise and fall both slow | **gravity tuning** | Pick `h` and `t`, then gravity = 2h / t² and jump speed = 2h / t. UE characters and Rapier dynamic bodies have a gravity scale |
| Rise is fine, fall is slow | **fall multiplier** | Use about 1.5 to 2.5 times gravity while falling |
| Tap and hold give the same jump | **variable jump height** | Cut upward speed on release. UE: `JumpMaxHoldTime` plus `StopJumping()` |
| Press just after leaving a ledge is ignored | **coyote time** | Allow the jump for about 0.1 s after leaving the ground |
| Press just before landing is ignored | **jump buffering** | Remember the press for about 0.1 s and use it on landing |
| Presses vanish at random | **input read in the fixed step** | Read the press in the frame update, store it, consume it in the physics step |
| Grounded flickers on flat floor | **unstable ground check** | Keep a small downward speed while grounded. Unity `isGrounded` reflects only the last `Move` call |

**Done when:** height is the same at 30 and 144 fps, and ledge-edge and early presses both jump.
**Don't:** raise jump force to fix floatiness. It gives a higher jump and more hang time.

### Feet float or sink on stairs and slopes
**They say:** "feet in the air", "legs going inside stairs", "foot not touching ground", "he hovers"
**Check:** Stand on flat ground first. Wrong there too means an offset problem. Wrong only on slopes and steps means foot IK is needed.

| If you see | It is called | Do this |
|---|---|---|
| Same gap everywhere, also on flat ground | **mesh to collider offset** | Align the model's soles with the capsule bottom. Include the controller's skin or offset gap |
| Wrong in some clips only | **root height mismatch** | Fix hip height in that clip. Unity: Root Transform Position (Y), Based Upon Feet |
| Flat is right, slopes and steps are wrong | **foot IK with ground alignment** | Cast a ray or sphere down from each foot, solve two-bone IK to the hit, tilt the foot to the normal. Unity `OnAnimatorIK` or Two Bone IK Constraint; UE Foot Placement; Godot 4.6+ `TwoBoneIK3D`; Three.js `CCDIKSolver` |
| Foot IK is on, but the lower leg cannot reach | **pelvis offset** | Lower the hips by the lower foot's drop, smoothed |
| Body stops at each step | **step offset / autostep** | Unity `stepOffset`, UE Max Step Height, Rapier `enableAutostep`. Godot: ramp collider over the stairs |
| Body hops when going down | **ground snapping** | Godot `floor_snap_length`, Rapier `enableSnapToGround` |

**Done when:** standing across two steps, both soles touch and neither knee is locked straight.

### Controls feel slidy or sticky
**They say:** "player doesn't stop", "movement feels heavy", "moves by itself", "stuck on walls", "diagonal is faster"
**Check:** Log speed. Measure the time from key press to full speed, and from release to zero.

| If you see | It is called | Do this |
|---|---|---|
| Keeps gliding after release | **deceleration / ground friction** | Use a separate, higher deceleration. UE `BrakingDecelerationWalking` and `GroundFriction`; Godot `move_toward` |
| Slow to start or reverse | **acceleration, input smoothing** | Raise acceleration. Unity old input: `GetAxisRaw`, which has no smoothing |
| Drifts with no input on a gamepad | **radial dead zone** | Godot `Input.get_vector`; Unity Stick Deadzone processor; otherwise ignore small stick lengths |
| Diagonal is about 1.4 times faster | **unnormalized input** | Limit the input vector length to 1 and keep smaller analog values |
| Hangs on walls while pushing in the air | **wall friction** | Zero-friction material on the capsule. Unity: friction combine set to Minimum |
| Cannot steer while jumping | **air control** | Give air movement its own acceleration. UE `AirControl` |

**Done when:** the stop and start times match the numbers you chose, in every direction.

### Camera goes through walls
**They say:** "camera goes inside wall", "I can see outside the map", "camera zooms into head", "camera is buggy near walls"
**Check:** Look for any raycast or sphere cast between the player and the camera. If there is none, that is the cause.

| If you see | It is called | Do this |
|---|---|---|
| No collision test | **spring arm / camera collision** | Sphere cast from the shoulder pivot to the wanted position and stop before the hit. UE Spring Arm (Do Collision Test); Godot `SpringArm3D`; Unity Cinemachine Deoccluder or Decollider; drei `CameraControls` with `colliderMeshes` |
| Camera is stuck at the player's head | **self-hit** | Exclude the player's own collider from the cast |
| Wall surface is cut open when close | **near-plane clipping** | Increase the probe radius, or reduce the camera near distance slightly |
| Pops in and out past poles | **asymmetric damping** | Move in fast and return slowly. Ignore thin props by layer |

**Done when:** a full orbit in the tightest corner never shows the outside of the level.

### Hits feel weak
**They say:** "attack has no power", "combat is boring", "hit not feeling real", "sword passes but no damage"
**Check:** List everything that happens on the contact frame. If only health changes, feedback is missing. If contact is wrong, fix hitboxes first.

| If you see | It is called | Do this |
|---|---|---|
| Damage happens on button press, not on contact | **animation events, active frames** | Enable the hitbox only during the strike. Unity Animation Event, UE Notify State, Godot method track, Three.js test of `action.time` |
| Swing looks right but misses, or hits many times | **hitbox / hurtbox, sweep** | Sweep the blade between its last and current position. Keep a list of targets already hit in this swing |
| Contact does not pause | **hit stop** | Freeze both fighters for about 50 to 100 ms (rule of thumb). UE `CustomTimeDilation`; Godot `speed_scale = 0`; Three.js skip their mixer updates; Unity `Animator.speed = 0` |
| Camera is static | **screen shake** | Add a short decaying offset on top of the follow position. Unity Cinemachine Impulse; UE Camera Shake |
| Target does not react | **knockback, hit reaction** | Add an impulse away from the attacker, a flinch clip, a brief flash and a sound |
| Player loses all health in one touch | **invincibility frames (i-frames)** | Ignore damage for a short time after a hit |

**Done when:** with health bars hidden, a viewer can tell the exact frame of contact, and one swing damages each target once.
**Don't:** set global time to 0 and wait on a scaled timer; it never ends. Use real time (Unity `WaitForSecondsRealtime`).

### Cannot move and attack at the same time
**They say:** "he stops running when shooting", "legs freeze when attack", "reload cancels walk"
**Check:** See whether the attack clip replaces the locomotion clip or plays on a separate layer.

| If you see | It is called | Do this |
|---|---|---|
| One clip takes over the whole body | **animation layer with a bone mask** | Unity: upper-body layer + Avatar Mask. UE: Layered Blend per Bone + Montage slot. Godot: OneShot with filters enabled |
| Same problem in Three.js | **split clips by bone** | There are no masks. Remove leg tracks from the attack clip and upper-body tracks from the run clip while attacking; otherwise shared bones average |
| Layer exists but does nothing | **layer weight** | Unity: set the layer weight to 1 |
| Need recoil, breathing or lean on top of any clip | **additive animation** | Three.js `AnimationUtils.makeClipAdditive`, Unity Additive blending, UE Apply Additive, Godot Add2 |

**Done when:** firing while running leaves the leg cycle unbroken.

### Motion looks stiff or robotic
**They say:** "looks like robot", "not realistic", "animation is dead", "make it smooth like AAA", "spider legs look fake"
**Check:** Is the motion made in code (tweens) or from clips? Then find which moment is stiff: start, stop, turn or idle.

| If you see | It is called | Do this |
|---|---|---|
| Code motion at constant speed | **easing, springs** | Use ease curves or a damped spring instead of linear interpolation |
| Attack has no wind-up or settle | **anticipation and follow-through** | Add a short pull-back before and a recovery after the strike |
| Body turns as one rigid block | **procedural lean, overlapping action** | Lean into acceleration; let head, chest and hips turn with small delays |
| Idle is frozen | **idle layer** | Add additive breathing, a head look-at and occasional idle variations |
| Blends look mushy, or cost too much | **inertialization** | Switch pose at once and decay the difference. UE: Inertialization or Dead Blending node |
| Many clips exist, but transitions never fit | **motion matching** | Only with a large motion library. UE: Pose Search plugin |
| Many-legged creature glides | **procedural leg gait** | Raycast a foothold per leg. Step when the foot is too far from it, lift in an arc, alternate leg groups, solve with IK |

**Done when:** the named moment (start, stop, turn or idle) has visible ease-in and settle in a slow-motion recording.

### Head, aim or hands miss the target
**They say:** "make him look at player", "gun not in hand", "hand not holding steering", "he aims straight when I look up"
**Check:** Find where the bone is written. If that runs before the animation update, the clip overwrites it.

| If you see | It is called | Do this |
|---|---|---|
| Bone code runs, but nothing changes | **overwritten by animation** | Three.js: after `mixer.update`. Unity: `LateUpdate` or `OnAnimatorIK`. Godot: a `SkeletonModifier3D` node |
| Head never turns, or turns like an owl | **look-at with angle limits** | Unity Multi-Aim Constraint; UE Look At node with clamp; Godot 4.4+ `LookAtModifier3D` with angle limitation; damp the turn |
| Gun stays level when looking up or down | **aim offset** | Blend additive aim poses by pitch and yaw |
| Weapon does not follow the hand | **socket / bone attachment** | Parent it to the hand bone: Three.js `bone.add(weapon)`, UE socket, Godot `BoneAttachment3D`. Undo the skeleton's scale if its size is wrong |
| Second hand misses the grip or wheel | **hand IK (two-bone IK)** | Put a target on the grip and a hint at the elbow. Update the target before solving |
| Tail, tentacle or long chain must reach | **FABRIK or CCD** | Godot 4.6+ `FABRIK3D`, Three.js `CCDIKSolver`, UE FABRIK node |

**Done when:** the hand stays on the grip through a full aim or steering range, and the head stops at its limit.

### Hair, cloth or ragdoll is stiff or goes wild
**They say:** "hair is like plastic", "cape not moving", "tail is stuck", "dead body is flying", "body explodes"
**Check:** Does the hair, cape or tail have its own bone chain? If not, no spring setting can move it.

| If you see | It is called | Do this |
|---|---|---|
| Bones exist but move rigidly | **spring bones (jiggle)** | Godot 4.4+ `SpringBoneSimulator3D`; UE AnimDynamics or RigidBody node; Unity Damped Transform; VRM: `vrm.update(delta)` every frame |
| No bones; a wide cape or skirt | **cloth simulation** | Unity Cloth, UE Chaos Cloth. Otherwise add a bone chain in the modelling tool |
| Hair passes through the body | **collision capsules** | Add simple colliders on head, chest and legs to the solver |
| Goes wild on teleport or a slow frame | **simulation reset, substeps** | Reset after teleports, limit delta and use fixed substeps |
| Dead body keeps animating or stands | **ragdoll hand-off** | Stop the animator, turn off the main capsule, enable bone bodies and copy the current velocity. UE `SetAllBodiesBelowSimulatePhysics`; Godot `physical_bones_start_simulation()` |
| Ragdoll bursts apart | **overlapping bodies, joint limits** | Shrink colliders, ignore neighbour collisions, set joint limits, avoid extreme mass ratios |

**Done when:** a sudden stop makes the part swing and settle, and ten deaths in a row stay intact.

### Model bends or stretches wrongly
**They say:** "arm looks broken", "skin is stretching", "elbow is twisted", "fine in blender but broken in game"
**Check:** View the rest pose, then rotate one bone alone. If the rest pose is right and one bone breaks it, the asset's skinning is at fault, not the code.

| If you see | It is called | Do this |
|---|---|---|
| Wrist or shoulder pinches when twisted | **candy-wrapper effect** | Add twist bones and spread the twist, or use dual quaternion skinning if supported |
| Some vertices stay behind or shoot away | **weight painting** | Assign the unweighted vertices, remove stray weights, normalize |
| Right in Blender, wrong in the engine | **influence limit, unapplied transforms** | Limit to 4 bones per vertex, normalize, apply scale and rotation, export again |
| Elbow or knee bends backward under IK | **pole target / hint** | Place the hint in front of the knee or behind the elbow |

**Done when:** each main joint can be rotated through its range without a spike or a pinch.
**Don't:** offset bones in code to hide bad weights. Say that the asset needs fixing.

### Animated characters are slow or vanish
**They say:** "lag when many enemies", "zombies make it slow", "character disappears at screen edge"
**Check:** Compare frame time with all animators paused. No change means the cost is rendering or AI, not animation.

| If you see | It is called | Do this |
|---|---|---|
| Vanishes while partly on screen | **stale skinned bounds** | Three.js: `computeBoundingSphere()` as it animates, or `frustumCulled = false` for a few. Unity: Update When Offscreen. UE: bounds scale |
| Off-screen characters still cost time | **animation culling** | Unity `Animator.cullingMode`; UE `VisibilityBasedAnimTickOption`; Godot `VisibleOnScreenEnabler3D`; Three.js skip `mixer.update` |
| Distant characters update every frame | **animation LOD / update rate** | UE Update Rate Optimizations or Animation Budget Allocator. Three.js: add up delta and update every few frames |
| Hundreds of similar characters | **vertex animation texture + instancing** | Bake clips to a texture and draw one instanced mesh |
| Off-screen enemies stop hitting or moving | **culling too strong** | Keep animating those with hitboxes, events or root motion (Unity Always Animate) |

**Done when:** pausing all animators no longer changes frame time much, and nobody vanishes while visible.

## Quick glossary

| They describe | Term |
|---|---|
| Diagram of idle, run, jump and arrows between them | animation state machine |
| Climbing a ledge with the hands lined up | mantling, target matching / motion warping |
| Next attack or dodge accepted during the current attack | combo window, animation cancelling |
| Enemy shows it is about to attack | telegraph |
| View widens when sprinting, or bobs when walking | FOV kick, head bob |
| Camera shows more of where you are heading | look-ahead |
| Aim slows down near an enemy | aim assist (friction, magnetism) |
| Step sound on each footfall | footstep animation events |
| Face shapes for talking or blinking | blend shapes / morph targets |
