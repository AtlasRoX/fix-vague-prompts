import * as THREE from 'three';

export function createLevel(scene) {
  const ground = [];
  const mat = new THREE.MeshStandardMaterial({ color: '#8a8378' });
  const add = (w, h, d, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.x = rx;
    scene.add(m);
    ground.push(m);
  };
  add(40, 1, 40, 0, -0.5, 0);
  for (let i = 0; i < 12; i++) add(4, 0.25 * (i + 1), 0.4, 0, 0.125 * (i + 1), -4 - i * 0.4);
  add(8, 3, 8, 0, 1.5, -12.6);
  add(4, 0.5, 8, 10, 0.8, -4, 0.3);
  return ground;
}
