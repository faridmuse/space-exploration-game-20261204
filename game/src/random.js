// Starfall Expedition — deterministic random numbers.
// A small mulberry32 generator so a ?seed= URL replays the same starfield,
// the same asteroids and the same drifting dust every time.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick a value in [min, max) from a generator.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one item from an array.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
