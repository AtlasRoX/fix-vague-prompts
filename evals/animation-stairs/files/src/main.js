import * as THREE from 'three';
import { createLevel } from './level.js';
import { Player } from './player.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#c8d4e0');
scene.add(new THREE.HemisphereLight('#fff', '#665', 2));
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 300);

const ground = createLevel(scene);
const player = new Player(scene, ground);
const clock = new THREE.Clock();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  player.update(dt);
  camera.position.lerp(player.root.position.clone().add(new THREE.Vector3(0, 3, 6)), 0.1);
  camera.lookAt(player.root.position.x, player.root.position.y + 1.2, player.root.position.z);
  renderer.render(scene, camera);
});
