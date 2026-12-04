// Starfall Expedition — the star system itself.
// Builds the sun, the planets and the wreck from CONFIG, the asteroid belt
// and the starfield from a seeded generator, and advances every orbit.
import { CONFIG, SITES, STATION, BELT } from './config.js';
import { makeRng, range, pick } from './random.js';

// One site in the system: a planet or the wreck, with a live position.
export function buildSites() {
  return SITES.map((def) => ({
    ...def,
    x: 0, y: 0,
    surveyed: false,
    // Surface detail, fixed per site so it reads as one place every time.
    craters: [],
    bands: [],
  }));
}

// Scatter the asteroid belt and the background stars.
export function buildWorld(seed) {
  const rng = makeRng(seed);
  const asteroids = [];
  for (let i = 0; i < BELT.count; i++) {
    const a = rng() * Math.PI * 2;
    const r = range(rng, BELT.inner, BELT.outer);
    asteroids.push({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      r: range(rng, 8, 26),
      spin: range(rng, -0.6, 0.6),
      angle: rng() * Math.PI * 2,
      drift: range(rng, 4, 14) * (rng() < 0.5 ? -1 : 1),
      shade: pick(rng, ['#8a7a6a', '#6a5a4a', '#9a8a7a', '#5a4a3e']),
    });
  }
  // Three parallax star layers: far, mid and near.
  const stars = [[], [], []];
  const counts = [260, 140, 70];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < counts[layer]; i++) {
      stars[layer].push({
        x: range(rng, -CONFIG.worldRadius, CONFIG.worldRadius),
        y: range(rng, -CONFIG.worldRadius, CONFIG.worldRadius),
        r: range(rng, 0.6, 1.4 + layer * 0.7),
        tw: range(rng, 0, Math.PI * 2),
        tint: pick(rng, ['#ffffff', '#cfe8ff', '#ffe8c8', '#ffc8c8']),
      });
    }
  }
  const sites = buildSites();
  // Give each planet a few craters and bands, placed once from the seed.
  for (const site of sites) {
    const n = 3 + Math.floor(rng() * 4);
    for (let i = 0; i < n; i++) {
      site.craters.push({
        x: range(rng, -0.6, 0.6) * site.radius,
        y: range(rng, -0.6, 0.6) * site.radius,
        r: range(rng, 0.08, 0.22) * site.radius,
      });
    }
    if (site.kind === 'planet') {
      const b = 2 + Math.floor(rng() * 3);
      for (let i = 0; i < b; i++) {
        site.bands.push({ y: range(rng, -0.7, 0.7) * site.radius, h: range(rng, 4, 12) });
      }
    }
  }
  return {
    sites,
    asteroids,
    stars,
    station: { ...STATION, x: 0, y: 0 },
    time: 0,
  };
}

// Move every orbit forward by dt seconds.
export function updateWorld(world, dt) {
  world.time += dt;
  for (const site of world.sites) {
    const a = site.angle + world.time * site.orbitSpeed;
    site.x = Math.cos(a) * site.orbit;
    site.y = Math.sin(a) * site.orbit;
  }
  const sa = world.station.angle + world.time * world.station.orbitSpeed;
  world.station.x = Math.cos(sa) * world.station.orbit;
  world.station.y = Math.sin(sa) * world.station.orbit;
  for (const rock of world.asteroids) {
    rock.angle += rock.spin * dt;
    const a = Math.atan2(rock.y, rock.x) + (rock.drift * dt) / 2900;
    const r = Math.hypot(rock.x, rock.y);
    rock.x = Math.cos(a) * r;
    rock.y = Math.sin(a) * r;
  }
}
