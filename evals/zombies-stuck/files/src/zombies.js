import { isWall } from './map.js';

const SPEED = 2;

export const createZombie = (x, y) => ({ x, y });

export function updateZombies(zombies, player, dt) {
  for (const z of zombies) {
    const dx = player.x - z.x;
    const dy = player.y - z.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.6) continue;
    const nx = z.x + (dx / d) * SPEED * dt;
    const ny = z.y + (dy / d) * SPEED * dt;
    if (!isWall(nx, z.y)) z.x = nx;
    if (!isWall(z.x, ny)) z.y = ny;
  }
}
