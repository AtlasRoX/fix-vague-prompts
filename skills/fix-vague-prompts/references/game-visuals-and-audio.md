# Game visuals and audio: from vague words to the right fix

API names checked December 2026. If the project uses a newer major version, confirm the name in its docs or installed source before using it.

Before using any three.js row, read the installed version in `package.json`. Several APIs changed or were removed between r180 and r188.

## Contents
1. Looks flat, fake or like plastic | 2. Too dark, washed out or wrong colours | 3. Model is black, pink or white | 4. Surfaces flicker or fight each other  
5. Shadows are missing, blocky, striped or floating | 6. Edges are jagged, or things sparkle when moving | 7. Textures are blurry, stretched or obviously repeating | 8. Glass, leaves or smoke draw in the wrong order  
9. Nothing glows, or everything glows | 10. The world feels empty: sky, fog, water, grass | 11. Hits, magic and explosions look weak | 12. Art does not match, or the low-poly look is wrong  
13. No sound at all, or only after a click | 14. Sounds and music are repetitive or do not react | 15. Sound has no direction, distance or room | 16. Mix is too loud, muddy, crackling or clicking

### 1. Looks flat, fake or like plastic
**They say:** "make it look realistic", "graphics look cheap", "everything looks like plastic", "add better textures", "make it AAA"
**Check:** Grep for `scene.environment`, `<Environment`, `roughness`, `normalMap`. View the scene with one light and no post effects. Is there no reflection, no surface detail, or no contact darkening?

| If you see | It is called | Do this |
|---|---|---|
| Metal is dull or black, no reflections | **Environment map / image-based lighting (IBL)** | three: `scene.environment = pmrem.fromScene(new RoomEnvironment()).texture`, or an HDR file. R3F: drei `<Environment>`. Unity: Skybox plus Reflection Probe. Unreal: Sky Light. Godot: Sky in `WorldEnvironment`, plus `ReflectionProbe` |
| Every object has the same shine | **Roughness / metalness (PBR) values** | Set them per material. Metalness is normally 0 or 1. Vary roughness with a map |
| Surface is smooth when seen close up | **Normal map** | Add one. Import it as non-colour data |
| Objects seem to float, corners are bright | **Ambient occlusion (AO)** | Use a baked AO map, or screen-space AO. three r188 removed `GTAOPass`, `SAOPass` and `SSAOPass`. The replacements `GTAONode` and `SSAONode` need `WebGPURenderer` |
| Bounce light is missing indoors | **Global illumination / baked lightmaps** | Unity: bake lightmaps. Unreal: Lumen or baked. Godot: `LightmapGI`, or SDFGI (Forward+ only) |

**Done when:** a metal ball and a rough ball placed side by side look clearly different, and objects darken where they touch the floor.
**Don't:** add bloom, more lights or higher-poly models first. They do not fix missing material and environment data.

### 2. Too dark, washed out or wrong colours
**They say:** "colors look washed out", "too dark cant see", "its too bright", "colours not same as blender", "looks grey"
**Check:** Find the tone mapping, exposure and post-processing setup. Turn post-processing off. If colours become correct, the output step is wrong. If only one texture is wrong, its colour space is wrong.

| If you see | It is called | Do this |
|---|---|---|
| Bright areas clip to flat white | **Tone mapping** | three: `renderer.toneMapping` defaults to `NoToneMapping`. Choose `AgXToneMapping`, `ACESFilmicToneMapping` or `NeutralToneMapping`. R3F already uses ACES. Unity URP: Tonemapping override in a Volume. Godot: `tonemap_mode` (default is linear) |
| Colours changed after adding an effect composer | **Missing output pass** | three: end the chain with `OutputPass`. `@react-three/postprocessing` switches renderer tone mapping off, so add its `<ToneMapping />` effect |
| One colour texture is pale | **sRGB vs linear colour space** | three: `texture.colorSpace = SRGBColorSpace` for base colour and emissive only. Unity: tick sRGB for colour maps, untick it for masks |
| Normal, roughness or metal response is wrong | **Data texture marked as colour** | Leave as `NoColorSpace` (three), or untick sRGB (Unity, Unreal) |
| Brightness drifts when the camera turns | **Auto exposure / eye adaptation** | Unreal: set Metering Mode to Manual, or make min and max exposure equal |
| Everything is evenly too dark or too bright | **Exposure** | Adjust exposure once, then lights. three: `toneMappingExposure`. Godot: `tonemap_exposure` |

**Done when:** a mid-grey test object looks mid-grey, and bright areas keep visible detail.
**Don't:** raise ambient light to fix a colour space error. It removes contrast and leaves the error in place.

### 3. Model is black, pink or white
**They say:** "model is pink", "purple material", "character is all black", "texture not showing", "model came white"
**Check:** Read the console first for shader errors and 404s on textures. Then swap in an unlit material. If the model is now visible, the problem is lighting or normals. If not, it is the texture or the UVs.

| If you see | It is called | Do this |
|---|---|---|
| Magenta in Unity after a pipeline change | **Shader / render pipeline mismatch** | Back up. Window > Rendering > Render Pipeline Converter > Built-in to URP. Custom shaders must be rewritten by hand or in Shader Graph |
| Black, with no lights in the scene | **Lit material with no light** | Add a light or an environment map. `MeshStandardMaterial` needs one |
| Only metal parts are black | **Metal with nothing to reflect** | Add an environment map. From three r188 ambient and hemisphere lights also reflect; before that they do not |
| Black or patchy on some faces | **Inverted or missing normals** | Recalculate normals outside in the modelling tool, or call `geometry.computeVertexNormals()` |
| White or plain colour, 404 in the console | **Broken texture path** | Fix the path. Check letter case, because it matters on most web hosts |

**Done when:** the model shows its textures from every side and the console has no shader or 404 errors.
**Don't:** set the material to double-sided to hide inverted normals.

### 4. Surfaces flicker or fight each other
**They say:** "floor is glitching", "textures flickering", "roads flashing when i move", "walls zigzag"
**Check:** Freeze the scene and move only the camera. If the flicker is where two surfaces nearly touch, it is depth related. If it gets worse with distance, read the camera near and far values.

| If you see | It is called | Do this |
|---|---|---|
| Two faces at the same height flicker | **Z-fighting (coplanar faces)** | Delete the hidden face or separate the two. For stickers use a decal, or `polygonOffset` in three |
| Flicker only far away | **Depth buffer precision** | Raise the near plane first (for example 0.01 to 0.1 or more). Then lower far |
| Both very near and very far objects are needed | **Logarithmic or reversed depth** | three: `logarithmicDepthBuffer: true` or `reversedDepthBuffer: true` in the renderer constructor |

**Done when:** no surface flickers during a slow camera orbit, both near and at the far edge of the map.
**Don't:** only lower the far plane. The near plane has much more effect on precision.

### 5. Shadows are missing, blocky, striped or floating
**They say:** "shadows not working", "shadow has lines", "shadow is pixelated", "shadow is detached", "shadows dissapear when i walk"
**Check:** Draw the shadow camera (three: `CameraHelper(light.shadow.camera)`). Is the scene inside the box? Read the bias, the map size and the shadow distance.

| If you see | It is called | Do this |
|---|---|---|
| No shadow anywhere | **Shadow flags are off** | three: `renderer.shadowMap.enabled`, `light.castShadow`, `mesh.castShadow` and `receiveShadow`. Godot: `shadow_enabled` (default false) |
| Shadows stop past a line or while walking | **Shadow frustum / shadow distance** | three: the directional light covers only -5 to 5 by default. Resize it, call `updateProjectionMatrix()`, and move light and target with the player. URP: Max Distance. Godot: `directional_shadow_max_distance` (default 100) |
| Stripes or dots on lit surfaces | **Shadow acne** | Raise normal bias first, then depth bias, in tiny steps |
| Shadow is detached from the feet | **Peter-panning** | Bias is too high. Lower it |
| Blocky shadow edges | **Shadow map resolution** | Shrink the shadow box, then raise `mapSize` (three default is 512). If edges crawl while moving, snap the light to whole texels |
| Sharp near but blocky far, large world | **Cascaded shadow maps (CSM)** | three: `CSM` addon. URP: Cascade Count. Godot: 4 splits. Unreal: Virtual Shadow Maps or cascades |

**Done when:** the shadow touches the feet, has no stripes, and stays present across the whole play area.
**Don't:** set `PCFSoftShadowMap` in three r182 or later. It is deprecated there, and `PCFShadowMap` is already soft.

### 6. Edges are jagged, or things sparkle when moving
**They say:** "edges are pixelated", "stairs on the lines", "looks low quality", "ground is shimmering", "noise far away"
**Check:** Take a still screenshot. Jagged in a still image means geometry aliasing. Clean in a still but sparkling in motion means texture or specular aliasing.

| If you see | It is called | Do this |
|---|---|---|
| Jagged model outlines | **MSAA** | three: `antialias: true` (default is false). URP: set MSAA in the URP Asset. Godot: `msaa_3d`. Unreal: forward shading only |
| Jagged again after adding post effects | **MSAA lost in the composer** | three: give `EffectComposer` a `WebGLRenderTarget` with `samples: 4` and `HalfFloatType`, or add `SMAAPass` (before `OutputPass` in r188) or `FXAAPass` (after it) |
| Ground texture sparkles far away | **Mipmaps** | Turn mipmaps on. three: use a mipmap `minFilter` |
| Ground turns to blur at a low angle | **Anisotropic filtering** | three: `texture.anisotropy = renderer.capabilities.getMaxAnisotropy()` (default is 1). Unity: Aniso Level |
| Shiny bumps, thin wires or leaves sparkle | **Temporal AA** | URP: TAA (not together with MSAA). Unreal: TSR or TAA. Godot: `use_taa` |

**Done when:** a slow camera pan over the ground and a fence shows no crawling edges or sparkle.
**Don't:** expect MSAA to fix textures. It only smooths geometry edges.

### 7. Textures are blurry, stretched or obviously repeating
**They say:** "texture is stretched", "ground looks like tiles", "blurry texture", "i can see the pattern", "texture too big"
**Check:** Put a checker texture on the object. Are the squares even and the same size as on other objects? If yes, UVs are fine and the image or the tiling is the problem.

| If you see | It is called | Do this |
|---|---|---|
| Checker squares are stretched | **Bad UVs** | Unwrap again. Apply object scale before the unwrap |
| Squares differ in size between objects | **Texel density mismatch** | Pick one density in pixels per metre and scale the UVs to match |
| Stretched on cliffs or generated meshes | **Triplanar mapping** | Godot: `uv1_triplanar`. Unity: Triplanar node. Unreal: WorldAlignedTexture. three: custom shader |
| One huge blurry pattern on the ground | **Tiling not set** | three: `wrapS = wrapT = RepeatWrapping` and `repeat.set(x, y)` |
| A visible grid of repeats | **Stochastic (hex) tiling, macro variation** | Blend randomly offset samples, or multiply by large, low-frequency noise |
| Good from afar, blurry up close | **Detail map** | Overlay a small tiling detail normal and albedo. Godot: `detail_enabled` |

**Done when:** the checker squares look square and equal, and no repeat grid is visible from the normal camera height.
**Don't:** move to larger textures before fixing UVs and tiling.

### 8. Glass, leaves or smoke draw in the wrong order
**They say:** "i can see through the player", "leaves have white box", "glass hides things behind", "hair looks broken", "water makes objects disappear"
**Check:** Is the material alpha-blended? Does the edge really need to be half transparent (glass, smoke), or only cut out (leaves, fences)?

| If you see | It is called | Do this |
|---|---|---|
| Leaves, fences or grass sort badly | **Alpha test / cutout** | three: `alphaTest: 0.5`, `transparent: false`. Unity: Alpha Clipping. Unreal: Masked. Godot: Alpha Scissor |
| Cutout edges are too harsh | **Alpha to coverage, or alpha hash** | three: `alphaToCoverage` (needs MSAA) or `alphaHash` (adds noise) |
| Things behind glass or smoke vanish | **Depth writing by a transparent object** | three: `depthWrite: false`. It is already the norm for particles |
| Glass panes swap order as the camera turns | **Per-object transparency sorting** | Split the mesh. Set `renderOrder` (three), Sorting Priority (Unity), Translucency Sort Priority (Unreal) or `sorting_offset` (Godot) |

**Done when:** orbiting the object fully never makes something behind it disappear or pop in front.
**Don't:** turn on `transparent` for every material. It moves opaque objects into sorted drawing and causes this problem.

### 9. Nothing glows, or everything glows
**They say:** "make it glow", "neon effect", "lights dont shine", "too much blur light", "everything is foggy white"
**Check:** Is there a bloom pass, and is the emissive value above the bloom threshold? Is the frame buffer HDR?

| If you see | It is called | Do this |
|---|---|---|
| Material is bright but has no halo | **Bloom** | three: `UnrealBloomPass`, placed before `OutputPass`. Unity: Bloom override, with Post Processing ticked on the camera. Godot: `glow_enabled` |
| Bloom is on but the object does not glow | **HDR emissive intensity** | Push emissive above the threshold. three: `emissiveIntensity` over 1. Unity: HDR colour, HDR on in the URP Asset. Emissive does not light the room, so add a small light |
| The whole screen is hazy | **Bloom threshold too low** | Raise the threshold to about 1 (rule of thumb) and lower the strength |

**Done when:** only the intended objects have a halo, and white walls in daylight do not.
**Don't:** raise bloom strength when the emissive value is below the threshold.

### 10. The world feels empty: sky, fog, water, grass
**They say:** "background is just blue", "make it atmospheric", "water looks like blue paper", "add grass", "world ends suddenly"
**Check:** Look at the horizon from player height. List what is missing: sky gradient, distance fade, moving surface, ground cover.

| If you see | It is called | Do this |
|---|---|---|
| Flat background colour | **Procedural sky / HDRI skybox** | three: `Sky` addon or an HDR background. Unreal: Sky Atmosphere. Godot: `ProceduralSkyMaterial`. Match sun light to sky sun |
| Map edge or pop-in is visible | **Distance fog** | three: `Fog` or `FogExp2`. Unreal: Exponential Height Fog. Godot: `fog_enabled`. Match fog colour to the horizon. Light beams need volumetric fog (Godot: Forward+ only) |
| Water is a flat blue plane | **Water shader** | Two scrolling normal maps, Fresnel reflection, depth-based colour, foam where depth is shallow. three: `Water` (WebGL) or `WaterMesh` (WebGPU). `Water2` left the WebGL build in r188 |
| Bare ground | **Instanced grass with wind** | Instance the blades, bend tips by a noise-driven vertex shader, tint roots to the ground colour |

**Done when:** no hard world edge is visible at player height, and something in the view always moves.
**Don't:** use pure grey or white fog under a blue sky. The horizon line will show.

### 11. Hits, magic and explosions look weak
**They say:** "add effects", "explosion looks bad", "attack has no impact", "make it juicy", "smoke is cutting the floor"
**Check:** Record one hit and step through frames. Count the layers: flash, sparks, smoke, light, decal, shake, sound. Most weak effects have only one.

| If you see | It is called | Do this |
|---|---|---|
| A single burst of dots | **Layered VFX** | Combine a short flash, fast sparks, slow smoke, a brief light and a decal, each with its own timing |
| Smoke is one static picture | **Flipbook (sprite sheet) animation** | Play frames over the particle lifetime. Unity: Texture Sheet Animation. Unreal: SubUV |
| Smoke makes a hard line at the floor | **Soft particles (depth fade)** | URP: Soft Particles, needs Depth Texture. Unreal: `DepthFade`. Godot: `proximity_fade_enabled`. three: compare with a `DepthTexture` in the shader |
| Fast swords or bullets are hard to see | **Trail / ribbon** | Unity: Trail Renderer. Unreal: Niagara ribbon. drei: `<Trail>` |
| Dead enemies pop out of view, shield is a flat colour | **Dissolve and Fresnel shaders** | Dissolve: clip by a noise threshold over time. Fresnel: raise opacity at glancing angles |
| Hits leave no mark | **Decals** | three: `DecalGeometry`. drei: `<Decal>`. URP: Decal Renderer Feature. Unreal: Decal Actor. Godot: `Decal` (not in Compatibility) |
| No sense of force | **Hit stop, screen shake, hit flash** | Pause about 50 to 100 ms (rule of thumb), decay the shake, and offer a setting to turn shake off |

**Done when:** with the sound off, a viewer can say when and where the hit landed.
**Don't:** simply raise the particle count.

### 12. Art does not match, or the low-poly look is wrong
**They say:** "assets dont match", "make it cartoon", "like zelda style", "looks random", "low poly but looks smooth", "i can see triangles"
**Check:** Put all main assets in one screenshot. Compare colour range, texture detail and shading type. Then check whether vertex normals are shared or split.

| If you see | It is called | Do this |
|---|---|---|
| Each asset has its own colours | **Shared palette and colour grading** | Remap assets to one palette texture. Apply one colour grade (LUT) |
| Realistic textures on simple shapes | **Style guide** | Fix one rule set: texture type, outline, roughness range, scale. Convert the odd ones |
| Wanted cartoon, got realistic light | **Toon (cel) shading, outlines** | three: `MeshToonMaterial` with a `gradientMap` using `NearestFilter`. Godot: `DIFFUSE_TOON`. Unity and Unreal: ramp shader. Lines: `OutlineEffect` (three), drei `<Outlines>` |
| Low-poly model looks blobby | **Flat shading** | three: `flatShading: true`. Elsewhere, split the normals at import |
| Round object shows its facets | **Smooth shading** | three: `mergeVertices` after deleting normals, then `computeVertexNormals()`. Unity: Normals set to Calculate |
| Hard edges look melted | **Crease / smoothing angle** | three: `BufferGeometryUtils.toCreasedNormals(geometry, angle)`. Unity: Smoothing Angle (works only with Normals set to Calculate) |

**Done when:** a stranger cannot pick out which assets came from a different pack.
**Don't:** add polygons to hide facets when the normals are the cause.

### 13. No sound at all, or only after a click
**They say:** "sound not working", "music dont play at start", "audio works on my pc not on phone", "no sound until i click"
**Check:** Read the console for `NotAllowedError`. Log `audioContext.state` and check the network tab for 404s.

| If you see | It is called | Do this |
|---|---|---|
| State is `suspended` until a click or after a tab switch | **Browser autoplay policy** | Call `audioContext.resume()` inside a click, tap or key handler. three: `listener.context.resume()`. A "Click to start" screen solves it for every engine |
| `play()` rejects with `NotAllowedError` | **Autoplay policy on media elements** | Handle the rejected promise, and start from the user's gesture |
| State is `running`, still silent | **Broken audio graph or no listener** | Check gain is not 0, nodes reach `destination`, and one listener is on the camera |
| Godot web build has no reverb or effects | **Sample playback mode** | Audio effects are unsupported in it. Change `Default Playback Type.web` to Stream, at the cost of latency |

**Done when:** on a freshly opened page, the first tap starts music and the state logs `running`.
**Don't:** try to start sound on page load with a timer or a faked click. The browser ignores it.

### 14. Sounds and music are repetitive or do not react
**They say:** "footsteps are annoying", "sounds robotic", "same sound again and again", "music is boring", "i have no sound files"
**Check:** Count the clips per action and look for any pitch change. Then ask whether music ever changes with game state.

| If you see | It is called | Do this |
|---|---|---|
| One clip per action | **Round robin / random container** | Use 4 to 6 variants (rule of thumb) with no immediate repeat. Unity: Audio Random Container (2023.2+). Unreal: MetaSounds or Sound Cue Random. Godot: `AudioStreamRandomizer` |
| Variants exist but still sound mechanical | **Pitch and volume variation** | Vary by a few percent (rule of thumb). three: `setPlaybackRate`. Godot: `random_pitch`. Unity: set pitch on the container, because the source pitch is ignored |
| Music never changes | **Adaptive music: vertical layers** | Play synced stems from the same start time and fade layers in. Godot: `AudioStreamSynchronized` |
| Song switches abruptly | **Horizontal re-sequencing** | Change on a bar line with a crossfade. Unreal: Quartz. Godot: `AudioStreamInteractive`. Web: schedule on `audioContext.currentTime` |
| No audio assets | **Procedural synthesis** | Oscillator or noise, then filter, then gain envelope. Laser: falling pitch. Explosion: low-passed noise. Coin: two quick rising notes |

**Done when:** ten footsteps in a row do not sound identical, and music changes audibly when a fight starts.
**Don't:** start stems with separate timers. They drift apart. Schedule all of them at one start time.

### 15. Sound has no direction, distance or room
**They say:** "cant tell where enemy is", "sound same everywhere", "hear things from across the map", "cave should echo"
**Check:** Is the source 2D or 3D? Which distance model and range does it use? Is the file stereo?

| If you see | It is called | Do this |
|---|---|---|
| Same volume and side everywhere | **Spatial (positional) audio** | three: `PositionalAudio` on the object, `AudioListener` on the camera. Unity: `spatialBlend = 1`. Unreal: Sound Attenuation. Godot: `AudioStreamPlayer3D` |
| Audible across the whole map | **Distance attenuation (rolloff)** | The Web Audio default `inverse` model never reaches zero. Use `linear` with `maxDistance`, or stop far sources. Godot: `max_distance` (default 0 means no limit) |
| Set as 3D but still wide | **Stereo source file** | Use mono files for point sounds |
| Cave sounds like a field | **Reverb zone** | Unity: Reverb Zone. Unreal: Audio Volume with reverb. Godot: Area3D reverb bus. Web: a `ConvolverNode` send |
| Clear sound through walls | **Occlusion** | Raycast from source to listener, then low-pass and lower the volume. Unreal: Enable Occlusion in Attenuation |

**Done when:** with eyes closed, a player can point at the source and tell near from far.
**Don't:** put the listener on the scene origin or attach two listeners.

### 16. Mix is too loud, muddy, crackling or clicking
**They say:** "sounds too loud together", "cant hear the voice", "crackling noise", "pop sound when it stops", "audio is messy"
**Check:** Play one sound alone. If it still clicks, the start or stop is the cause. If it is only bad when many play, it is the sum of voices or the CPU.

| If you see | It is called | Do this |
|---|---|---|
| Click at start or stop | **No fade envelope** | Ramp gain over about 5 to 20 ms (rule of thumb) with `setTargetAtTime` or `linearRampToValueAtTime`. An exponential ramp cannot target 0, so use 0.001 |
| Distortion when many sounds play | **Clipping** | Lower the buses. Put a limiter or `DynamicsCompressorNode` on the master |
| Fifty copies of one sound at once | **Voice limiting / concurrency** | Cap copies per sound. Unreal: Sound Concurrency. Godot: `max_polyphony` (default 1). Unity: Priority and Max Real Voices |
| One slider controls everything | **Mixer buses** | Separate Master, Music, SFX, Voice and UI. Save the player's volumes |
| Music covers speech | **Ducking (side-chain)** | Unity: Send into Duck Volume. Unreal: Dynamics Processor on a submix with a key source. Godot: Compressor `sidechain` |

**Done when:** speech is clear during the busiest fight, and stopping any sound makes no click.
**Don't:** raise the quiet sounds until everything is loud. Lower the loud ones.

## Quick glossary

| They describe | Term |
|---|---|
| Mirror floor | Planar reflection, or screen-space reflection (SSR) |
| Light passing through skin, wax or leaves | Subsurface scattering |
| Realistic glass that bends light | Transmission and refraction (IOR) |
| Fake blob shadow under the feet | Blob or contact shadow |
| Musical sting on an event | Stinger |
