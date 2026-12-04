// Starfall Expedition — the survey ship.
// Newtonian drift: thrust accelerates, turning is free, space drag is
// gentle. Fuel burns on thrust and brake; the hull takes hits from rocks.
import { CONFIG } from './config.js';

export function createShip() {
  return {
    x: 0, y: 0, vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose up, away from the sun at spawn
    fuel: CONFIG.fuelMax,
    hull: CONFIG.hullMax,
    thrusting: false,
    invuln: 0, // seconds of grace after a collision
    autopilot: null, // {x, y} world target, or null
  };
}

// Place the ship beside Lantern Station at the start of a run.
export function spawnShip(ship, station) {
  ship.x = station.x + 120;
  ship.y = station.y + 40;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = Math.atan2(station.y - ship.y, station.x - ship.x) + Math.PI / 2;
  ship.fuel = CONFIG.fuelMax;
  ship.hull = CONFIG.hullMax;
  ship.autopilot = null;
  ship.invuln = 0;
}

// Steer toward a point: turn the nose, thrust when roughly aligned.
function autopilotSteer(ship, dt) {
  const dx = ship.autopilot.x - ship.x;
  const dy = ship.autopilot.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 30) {
    ship.autopilot = null;
    return false;
  }
  const want = Math.atan2(dy, dx);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  ship.angle += Math.max(-CONFIG.shipTurn * dt, Math.min(CONFIG.shipTurn * dt, diff));
  if (Math.abs(diff) < 0.5 && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * CONFIG.shipThrust * dt;
    ship.vy += Math.sin(ship.angle) * CONFIG.shipThrust * dt;
    ship.fuel = Math.max(0, ship.fuel - CONFIG.fuelBurnThrust * dt);
    return true;
  }
  return false;
}

export function updateShip(ship, input, dt) {
  ship.invuln = Math.max(0, ship.invuln - dt);
  ship.thrusting = false;
  const manual = input.isHeld('w') || input.isHeld('arrowup') || input.isHeld('a')
    || input.isHeld('d') || input.isHeld('arrowleft') || input.isHeld('arrowright')
    || input.isHeld('s') || input.isHeld('arrowdown');
  if (manual) ship.autopilot = null;

  if (ship.autopilot) {
    ship.thrusting = autopilotSteer(ship, dt);
  } else {
    if (input.isHeld('a') || input.isHeld('arrowleft')) ship.angle -= CONFIG.shipTurn * dt;
    if (input.isHeld('d') || input.isHeld('arrowright')) ship.angle += CONFIG.shipTurn * dt;
    if ((input.isHeld('w') || input.isHeld('arrowup')) && ship.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * CONFIG.shipThrust * dt;
      ship.vy += Math.sin(ship.angle) * CONFIG.shipThrust * dt;
      ship.fuel = Math.max(0, ship.fuel - CONFIG.fuelBurnThrust * dt);
      ship.thrusting = true;
    }
    if ((input.isHeld('s') || input.isHeld('arrowdown')) && ship.fuel > 0) {
      // Brake: damp velocity toward zero.
      const f = Math.exp(-2.2 * dt);
      ship.vx *= f;
      ship.vy *= f;
      ship.fuel = Math.max(0, ship.fuel - CONFIG.fuelBurnBrake * dt);
    }
  }

  // Gentle drag, then a speed cap, then integrate.
  const drag = Math.exp(-CONFIG.shipDrag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.shipMaxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.shipMaxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.shipMaxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The system edge pushes the ship back in with a soft wall.
  const r = Math.hypot(ship.x, ship.y);
  if (r > CONFIG.worldRadius) {
    const nx = ship.x / r;
    const ny = ship.y / r;
    ship.x = nx * CONFIG.worldRadius;
    ship.y = ny * CONFIG.worldRadius;
    const dot = ship.vx * nx + ship.vy * ny;
    if (dot > 0) {
      ship.vx -= dot * nx;
      ship.vy -= dot * ny;
    }
  }
  return speed;
}

// A rock hit: lose hull, bounce off, brief grace so one rock cannot
// shred the ship in a single pass. Returns true when a hit landed.
export function collideAsteroids(ship, asteroids) {
  if (ship.invuln > 0) return false;
  for (const rock of asteroids) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const d = Math.hypot(dx, dy);
    if (d < rock.r + CONFIG.shipRadius) {
      const nx = dx / (d || 1);
      const ny = dy / (d || 1);
      ship.x = rock.x + nx * (rock.r + CONFIG.shipRadius + 2);
      ship.y = rock.y + ny * (rock.r + CONFIG.shipRadius + 2);
      const dot = ship.vx * nx + ship.vy * ny;
      ship.vx -= 1.6 * dot * nx;
      ship.vy -= 1.6 * dot * ny;
      ship.hull = Math.max(0, ship.hull - CONFIG.asteroidDamage);
      ship.invuln = 1.2;
      return true;
    }
  }
  return false;
}
