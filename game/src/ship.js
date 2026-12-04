// The ship's flight model: directional thrust with visible inertia, a brake
// that kills drift, and the autopilot nudge that steers toward a clicked target.
import { SHIP } from './config.js';

/** Combine the held keys into a unit thrust vector (x, y). */
export function thrustFromKeys(keys) {
  let x = 0;
  let y = 0;
  if (keys.left) x -= 1;
  if (keys.right) x += 1;
  if (keys.up) y -= 1;
  if (keys.down) y += 1;
  if (x !== 0 && y !== 0) {
    const len = Math.hypot(x, y);
    x /= len;
    y /= len;
  }
  return { x, y };
}

/**
 * Autopilot: a gentle thrust toward `target` while far away, a braking thrust
 * as the ship closes in, and nothing once it is parked on the target.
 */
export function autopilotThrust(ship, target) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const arrive = target.radius + 34;
  if (dist < arrive) {
    // Parked: brake the remaining drift.
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed < 12) return { x: 0, y: 0 };
    return { x: -ship.vx / speed, y: -ship.vy / speed };
  }
  const desired = Math.min(SHIP.maxSpeed * 0.7, dist * 0.6);
  const wantX = (dx / dist) * desired - ship.vx;
  const wantY = (dy / dist) * desired - ship.vy;
  const len = Math.hypot(wantX, wantY);
  if (len < 0.01) return { x: 0, y: 0 };
  return { x: wantX / len, y: wantY / len };
}

/** Kill most of the ship's drift (the Space brake). */
export function brakeShip(ship, dt) {
  const factor = Math.exp(-3.2 * dt);
  ship.vx *= factor;
  ship.vy *= factor;
}
