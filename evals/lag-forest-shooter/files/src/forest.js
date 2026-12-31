import * as THREE from 'three';

const TREE_COUNT = 3000;

export function createForest(scene) {
  for (let i = 0; i < TREE_COUNT; i++) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.4, 3, 32),
      new THREE.MeshStandardMaterial({ color: '#6b4423' })
    );
    trunk.position.y = 1.5;
    const leaves = new THREE.Mesh(
      new THREE.SphereGeometry(1.8, 32, 32),
      new THREE.MeshStandardMaterial({ color: '#2f6b2a' })
    );
    leaves.position.y = 4;
    trunk.castShadow = leaves.castShadow = true;
    trunk.receiveShadow = leaves.receiveShadow = true;
    tree.add(trunk, leaves);
    tree.position.set((Math.random() - 0.5) * 380, 0, (Math.random() - 0.5) * 380);
    tree.scale.setScalar(0.7 + Math.random() * 0.8);
    scene.add(tree);
  }
}
