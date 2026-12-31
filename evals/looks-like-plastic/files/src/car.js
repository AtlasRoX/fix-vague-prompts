import * as THREE from 'three';

const part = (geometry, color, metalness) => new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, metalness, roughness: 0.5 }));

export function createCar() {
  const car = new THREE.Group();
  const body = part(new THREE.BoxGeometry(3.6, 0.7, 1.6), '#b3121d', 0.9);
  body.position.y = 0.7;
  const cabin = part(new THREE.BoxGeometry(1.8, 0.6, 1.4), '#101418', 0);
  cabin.position.set(-0.2, 1.3, 0);
  car.add(body, cabin);
  for (const [x, z] of [[1.2, 0.8], [1.2, -0.8], [-1.2, 0.8], [-1.2, -0.8]]) {
    const tyre = part(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 32), '#16181b', 0);
    const rim = part(new THREE.CylinderGeometry(0.24, 0.24, 0.32, 32), '#d8dde3', 1);
    tyre.rotation.x = rim.rotation.x = Math.PI / 2;
    tyre.position.set(x, 0.4, z);
    rim.position.copy(tyre.position);
    car.add(tyre, rim);
  }
  return car;
}
