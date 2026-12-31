import * as THREE from 'three';

const BULLET_SPEED = 1.5;
const bullets = [];

export function shoot(scene, camera) {
  const bullet = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 32), new THREE.MeshStandardMaterial({ color: '#ffd200', emissive: '#ffd200' }));
  bullet.position.copy(camera.position);
  bullet.velocity = camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(BULLET_SPEED);
  scene.add(bullet);
  bullets.push(bullet);
}

export function updateBullets(scene, enemies) {
  for (const bullet of bullets) {
    bullet.position.add(bullet.velocity);
    for (const enemy of enemies) {
      if (enemy.visible && bullet.position.distanceTo(enemy.position) < 1.2) {
        enemy.hp -= 1;
        bullet.visible = false;
        if (enemy.hp <= 0) enemy.visible = false;
      }
    }
  }
}
