import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const WALK_SPEED = 2;
const RUN_SPEED = 5;
const FADE = 0.25;

export class Player {
  constructor(scene, ground) {
    this.root = new THREE.Group();
    scene.add(this.root);
    this.ground = ground;
    this.ray = new THREE.Raycaster();
    this.keys = {};
    this.actions = {};
    this.current = null;
    addEventListener('keydown', (e) => (this.keys[e.code] = true));
    addEventListener('keyup', (e) => (this.keys[e.code] = false));

    // Mixamo character, clips: idle, walk, run (all exported "in place")
    new GLTFLoader().load('/models/knight.glb', (gltf) => {
      this.model = gltf.scene;
      this.root.add(this.model);
      this.mixer = new THREE.AnimationMixer(this.model);
      for (const clip of gltf.animations) this.actions[clip.name] = this.mixer.clipAction(clip);
      this.play('idle');
    });
  }

  play(name) {
    const next = this.actions[name];
    if (!next || next === this.current) return;
    next.reset().fadeIn(FADE).play();
    this.current?.fadeOut(FADE);
    this.current = next;
  }

  update(dt) {
    const move = new THREE.Vector3(
      (this.keys.KeyD ? 1 : 0) - (this.keys.KeyA ? 1 : 0), 0,
      (this.keys.KeyS ? 1 : 0) - (this.keys.KeyW ? 1 : 0)
    );
    const moving = move.lengthSq() > 0;
    const running = moving && this.keys.ShiftLeft;
    if (moving) {
      move.normalize();
      this.root.position.addScaledVector(move, (running ? RUN_SPEED : WALK_SPEED) * dt);
      this.root.rotation.y = Math.atan2(move.x, move.z);
    }

    this.ray.set(this.root.position.clone().add(new THREE.Vector3(0, 1, 0)), new THREE.Vector3(0, -1, 0));
    const hit = this.ray.intersectObjects(this.ground, false)[0];
    if (hit) this.root.position.y = hit.point.y;

    this.play(running ? 'run' : moving ? 'walk' : 'idle');
    this.mixer?.update(dt);
  }
}
