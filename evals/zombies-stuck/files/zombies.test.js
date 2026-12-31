import test from 'node:test';
import assert from 'node:assert/strict';
import { createZombie, updateZombies } from './src/zombies.js';

test('a zombie walks toward a player it can see', () => {
  const zombies = [createZombie(1.5, 1.5)];
  for (let i = 0; i < 60; i++) updateZombies(zombies, { x: 7.5, y: 1.5 }, 1 / 60);
  assert.ok(zombies[0].x > 3);
});
