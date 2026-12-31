import * as THREE from 'three';

export function createEnemies(scene, count) {
  const enemies = [];
  for (let i = 0; i < count; i++) {
    const enemy = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial({ color: '#b02020' }));
    enemy.position.set((Math.random() - 0.5) * 200, 1, (Math.random() - 0.5) * 200);
    enemy.castShadow = true;
    enemy.hp = 3;
    scene.add(enemy);
    enemies.push(enemy);
  }
  return enemies;
}

export function updateEnemies(enemies, camera) {
  for (const enemy of enemies) {
    const dir = new THREE.Vector3().subVectors(camera.position, enemy.position);
    dir.y = 0;
    dir.normalize();
    enemy.position.addScaledVector(dir, 0.03);
  }
}
