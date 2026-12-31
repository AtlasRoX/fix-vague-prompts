import * as THREE from 'three';
import { createForest } from './forest.js';
import { createEnemies, updateEnemies } from './enemies.js';
import { shoot, updateBullets } from './bullets.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fd3ff');
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 2000);
camera.position.set(0, 3, 10);

const sun = new THREE.DirectionalLight('#fff', 2);
sun.position.set(80, 120, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.camera.left = sun.shadow.camera.bottom = -200;
sun.shadow.camera.right = sun.shadow.camera.top = 200;
scene.add(sun, new THREE.AmbientLight('#fff', 0.5));

const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#5b8c3a' }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

createForest(scene);
const enemies = createEnemies(scene, 40);

const keys = {};
addEventListener('keydown', (e) => (keys[e.code] = true));
addEventListener('keyup', (e) => (keys[e.code] = false));
addEventListener('mousedown', () => (keys.fire = true));
addEventListener('mouseup', () => (keys.fire = false));

function loop() {
  requestAnimationFrame(loop);
  if (keys.KeyW) camera.translateZ(-0.2);
  if (keys.KeyS) camera.translateZ(0.2);
  if (keys.KeyA) camera.rotation.y += 0.03;
  if (keys.KeyD) camera.rotation.y -= 0.03;
  if (keys.fire) shoot(scene, camera);
  updateBullets(scene, enemies);
  updateEnemies(enemies, camera);
  renderer.render(scene, camera);
}
loop();
