// Starfall Expedition — game configuration.
// Every number that tunes the game lives here: the star system, the ship,
// the mission clock and the rewards. Nothing in this file touches the DOM.
export const CONFIG = {
  title: 'STARFALL EXPEDITION',
  systemName: 'Vesper Reach',
  // Mission clock: 12 minutes of expedition time.
  missionSeconds: 12 * 60,
  // World: one star system, centred on the sun at (0, 0).
  worldRadius: 5200,
  sunRadius: 260,
  // Ship handling.
  shipThrust: 260,
  shipTurn: 3.4,
  shipMaxSpeed: 430,
  shipDrag: 0.12,
  shipRadius: 14,
  fuelMax: 100,
  fuelBurnThrust: 5.5,
  fuelBurnBrake: 2.5,
  hullMax: 100,
  asteroidDamage: 12,
  // Survey: hold E near a site until the ring fills.
  surveyRange: 150,
  surveySeconds: 3,
  dockRange: 130,
  // Scan ping (Q or Space): reveals unscanned sites for a while.
  scanRevealSeconds: 8,
  scanCooldownSeconds: 6,
};

// The seven sites worth reaching. Each one yields one resource, once.
export const SITES = [
  {
    id: 'cindral', kind: 'planet', name: 'Cindral', resource: 'Ferric Ore',
    short: 'ORE', color: '#c96a3b', dark: '#7a3a1e', radius: 64,
    orbit: 900, orbitSpeed: 0.011, angle: 0.6,
    blurb: 'Rust-red canyons, rich in ferric ore.',
    find: 'Veins of ferric ore run through Cindral\u2019s canyons.',
    credits: 60,
  },
  {
    id: 'mirell', kind: 'planet', name: 'Mirell', resource: 'Cryo-Ice',
    short: 'ICE', color: '#9fd8ff', dark: '#4a7ea6', radius: 58,
    orbit: 1400, orbitSpeed: 0.008, angle: 2.4,
    blurb: 'A frozen ocean world, its ice refines into fuel.',
    find: 'Cryo-ice slabs on Mirell \u2014 refined, they top up the tanks.',
    credits: 70,
  },
  {
    id: 'keth', kind: 'planet', name: 'Keth', resource: 'Bio-Samples',
    short: 'BIO', color: '#7ec850', dark: '#3f7a26', radius: 72,
    orbit: 1900, orbitSpeed: 0.006, angle: 4.1,
    blurb: 'Teal jungles under a thin, breathable sky.',
    find: 'Spore-lanterns on Keth \u2014 living samples, priceless to the labs.',
    credits: 90,
  },
  {
    id: 'meridian', kind: 'wreck', name: 'SS Meridian', resource: 'Data Cores',
    short: 'DATA', color: '#d8d8e0', dark: '#6a6a78', radius: 40,
    orbit: 2250, orbitSpeed: 0.004, angle: 5.3,
    blurb: 'A derelict survey ship, cold for forty years.',
    find: 'The Meridian\u2019s cores still spin \u2014 forty years of charts.',
    credits: 110,
  },
  {
    id: 'ostrine', kind: 'planet', name: 'Ostrine', resource: 'Shard Crystals',
    short: 'XTL', color: '#c78cff', dark: '#6a3fa6', radius: 56,
    orbit: 2550, orbitSpeed: 0.005, angle: 1.2,
    blurb: 'Crystal spires that hum when the sun rises.',
    find: 'Ostrine\u2019s spires sing \u2014 shard crystals, perfectly grown.',
    credits: 100,
  },
  {
    id: 'vhal', kind: 'planet', name: 'Vhal', resource: 'Helium-3',
    short: 'HE3', color: '#e8b45a', dark: '#9a6a1e', radius: 110,
    orbit: 3150, orbitSpeed: 0.0035, angle: 3.0,
    blurb: 'A banded gas giant, skimming its high clouds pays well.',
    find: 'Helium-3 scooped from Vhal\u2019s cloud tops.',
    credits: 120,
  },
  {
    id: 'nyx', kind: 'planet', name: 'Nyx-9', resource: 'Old Relics',
    short: 'REL', color: '#5a6a8a', dark: '#2a3248', radius: 48,
    orbit: 3750, orbitSpeed: 0.0028, angle: 5.9,
    blurb: 'A dark world. Something was built here, long ago.',
    find: 'Relics on Nyx-9 \u2014 no one knows who left them.',
    credits: 150,
  },
];

// Home base: Lantern Station orbits close to the sun. Dock (E) to refuel
// and, once every site is surveyed, to complete the expedition.
export const STATION = {
  name: 'Lantern Station', radius: 46, orbit: 560, orbitSpeed: 0.016, angle: 3.6,
};

// The asteroid belt between Ostrine and Vhal.
export const BELT = { inner: 2800, outer: 2980, count: 90 };
