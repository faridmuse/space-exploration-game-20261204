// Starfall Expedition — the game loop and the rules.
// Owns the states (title, playing, paused, won, lost), the survey and
// docking holds, the scan ping, the mission clock, and the win/lose calls.
// Rendering lives in render.js, the ship in ship.js, the world in world.js.
import { CONFIG } from './config.js';
import { buildWorld, updateWorld } from './world.js';
import { createShip, spawnShip, updateShip, collideAsteroids } from './ship.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createLog } from './log.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

const audio = createAudio();
const input = createInput(canvas);
const log = createLog();

const game = {
  state: 'title',
  world: buildWorld(seed),
  ship: createShip(),
  cargo: {},
  credits: 0,
  timeLeft: CONFIG.missionSeconds,
  elapsed: 0,
  surveyedCount: 0,
  totalSites: 7,
  surveyTarget: null,
  surveyProgress: 0,
  targetSite: null,
  scan: null,
  scanCooldown: 0,
  scanActive: false,
  prompt: null,
  dockedHome: false,
  fuelOk: true,
  loseReason: '',
  audio,
  log,
};

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();
spawnShip(game.ship, game.world.station);
updateWorld(game.world, 0);

function nearestSite(maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const site of game.world.sites) {
    const d = Math.hypot(site.x - game.ship.x, site.y - game.ship.y) - site.radius;
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  }
  return best;
}

function nearStation() {
  const s = game.world.station;
  return Math.hypot(s.x - game.ship.x, s.y - game.ship.y) - s.radius < CONFIG.dockRange;
}

function surveySite(site) {
  site.surveyed = true;
  game.surveyedCount++;
  game.cargo[site.resource] = (game.cargo[site.resource] || 0) + 1;
  game.credits += site.credits;
  if (site.id === 'mirell') {
    game.ship.fuel = CONFIG.fuelMax;
    log.add(game.elapsed, `Cryo-ice from Mirell — tanks full again. (+${site.credits} CR)`, 'find');
  } else {
    log.add(game.elapsed, `${site.find} (+${site.credits} CR)`, 'find');
  }
  audio.found();
  statusEl.textContent = `Surveyed ${site.name}: ${site.resource}. ${game.surveyedCount} of 7 sites.`;
}

function dockStation() {
  game.ship.fuel = CONFIG.fuelMax;
  audio.dock();
  if (game.surveyedCount === game.totalSites) {
    game.dockedHome = true;
    game.state = 'won';
    audio.win();
    log.add(game.elapsed, 'Docked at Lantern Station — expedition complete.', 'find');
    statusEl.textContent = 'Expedition complete.';
  } else {
    log.add(game.elapsed, `Docked at Lantern Station — tanks refilled. ${game.surveyedCount}/7 sites surveyed.`, 'info');
    statusEl.textContent = 'Docked. Fuel refilled.';
  }
}

function fail(reason) {
  game.state = 'lost';
  game.loseReason = reason;
  audio.lose();
  audio.stopThrust();
  log.add(game.elapsed, reason, 'warn');
  statusEl.textContent = reason;
}

function reset() {
  game.world = buildWorld(seed);
  game.ship = createShip();
  spawnShip(game.ship, game.world.station);
  updateWorld(game.world, 0);
  game.cargo = {};
  game.credits = 0;
  game.timeLeft = CONFIG.missionSeconds;
  game.elapsed = 0;
  game.surveyedCount = 0;
  game.surveyTarget = null;
  game.surveyProgress = 0;
  game.targetSite = null;
  game.scan = null;
  game.scanCooldown = 0;
  game.scanActive = false;
  game.prompt = null;
  game.dockedHome = false;
  game.fuelOk = true;
  game.warnedTime = false;
  game.warnedFuel = false;
  game.loseReason = '';
  log.clear();
  log.add(0, 'Launch from Lantern Station. Seven sites await in the Vesper Reach.', 'info');
  game.state = 'playing';
  statusEl.textContent = 'Expedition under way.';
}

function screenToWorld(px, py) {
  return {
    x: px + game.ship.x - canvas.width / 2,
    y: py + game.ship.y - canvas.height / 2,
  };
}

function update(dt) {
  // Global keys, live in every state.
  if (input.wasPressed('m')) {
    const muted = audio.toggleMute();
    log.add(game.elapsed, muted ? 'Audio muted.' : 'Audio on.', 'info');
  }
  if (input.wasPressed('r') && (game.state === 'won' || game.state === 'lost')) reset();
  if (game.state === 'title') {
    if (input.wasPressed('enter') || input.wasPressed(' ') || input.takeClick()) {
      audio.unlock();
      audio.click();
      reset();
    }
    updateWorld(game.world, dt);
    return;
  }
  if (input.wasPressed('p') && (game.state === 'playing' || game.state === 'paused')) {
    game.state = game.state === 'playing' ? 'paused' : 'playing';
    audio.click();
  }
  if (game.state !== 'playing') return;

  game.elapsed += dt;
  game.timeLeft -= dt;
  game.scanCooldown = Math.max(0, game.scanCooldown - dt);
  if (game.scan) {
    game.scan.age += dt;
    if (game.scan.age > 1.2) game.scan = null;
  }
  game.scanActive = game.scan !== null;

  // Mouse: click space to autopilot, click a site to fly to it.
  const click = input.takeClick();
  if (click) {
    audio.unlock();
    const w = screenToWorld(click.x, click.y);
    let site = null;
    let bestD = 120;
    for (const s of game.world.sites) {
      const d = Math.hypot(s.x - w.x, s.y - w.y);
      if (d < bestD) {
        bestD = d;
        site = s;
      }
    }
    if (!site) {
      const st = game.world.station;
      if (Math.hypot(st.x - w.x, st.y - w.y) < 120) site = st;
    }
    if (site) {
      game.targetSite = site.kind ? site : null;
      game.ship.autopilot = { x: site.x, y: site.y };
      log.add(game.elapsed, `Course set for ${site.name}.`, 'info');
    } else {
      game.targetSite = null;
      game.ship.autopilot = w;
    }
    audio.click();
  }

  // Scan ping.
  if ((input.wasPressed('q') || input.wasPressed(' ')) && game.scanCooldown <= 0) {
    game.scan = { x: game.ship.x, y: game.ship.y, age: 0 };
    game.scanCooldown = CONFIG.scanCooldownSeconds;
    audio.scan();
    log.add(game.elapsed, 'Scan ping — nearby sites marked on the scope.', 'info');
  }

  updateShip(game.ship, input, dt);
  updateWorld(game.world, dt);
  if (game.ship.thrusting) audio.startThrust();
  else audio.stopThrust();

  // Asteroid hits.
  if (collideAsteroids(game.ship, game.world.asteroids)) {
    audio.thud();
    log.add(game.elapsed, 'Hull strike in the belt — plating held, barely.', 'warn');
    if (game.ship.hull <= 0) {
      fail('The ship broke apart in the asteroid belt.');
      return;
    }
  }

  // Survey: hold E near an unsurveyed site.
  const site = nearestSite(CONFIG.surveyRange);
  const stationNear = nearStation();
  game.prompt = null;
  if (site && !site.surveyed) {
    game.prompt = `Hold E — survey ${site.name} (${site.resource})`;
    if (input.isHeld('e')) {
      if (game.surveyTarget !== site) {
        game.surveyTarget = site;
        game.surveyProgress = 0;
      }
      game.surveyProgress += dt / CONFIG.surveySeconds;
      if (Math.floor(game.surveyProgress * 10) !== Math.floor((game.surveyProgress - dt / CONFIG.surveySeconds) * 10)) {
        audio.surveyTick();
      }
      if (game.surveyProgress >= 1) {
        surveySite(site);
        game.surveyTarget = null;
        game.surveyProgress = 0;
      }
    } else {
      game.surveyTarget = null;
      game.surveyProgress = 0;
    }
  } else if (stationNear) {
    game.prompt = game.surveyedCount === game.totalSites
      ? 'Hold E — dock and complete the expedition'
      : 'Hold E — dock at Lantern Station to refuel';
    if (input.isHeld('e')) {
      game.surveyProgress += dt / 1.2;
      if (game.surveyProgress >= 1) {
        dockStation();
        game.surveyProgress = 0;
      }
    } else {
      game.surveyProgress = 0;
    }
  } else {
    game.surveyTarget = null;
    game.surveyProgress = 0;
  }

  // Fuel and time losses.
  game.fuelOk = game.ship.fuel > 0;
  if (game.ship.fuel <= 0) {
    const speed = Math.hypot(game.ship.vx, game.ship.vy);
    if (speed < 5 && !stationNear) {
      fail('Out of fuel, adrift between the stars.');
      return;
    }
  }
  if (game.timeLeft <= 0) {
    fail('The mission window closed before the survey was done.');
    return;
  }
  if (game.timeLeft < 120 && !game.warnedTime) {
    game.warnedTime = true;
    log.add(game.elapsed, 'Two minutes left on the mission clock.', 'warn');
    audio.alarm();
  }
  if (game.ship.fuel < 20 && !game.warnedFuel) {
    game.warnedFuel = true;
    log.add(game.elapsed, 'Fuel low — dock at Lantern Station or survey Mirell for ice.', 'warn');
    audio.alarm();
  }
}

// Staged scenes for screenshots: ?shot=start|play|survey|end
const shot = params.get('shot');
if (shot) applyShot(game, shot, { reset, surveySite, dockStation, log });
else log.add(0, 'Launch from Lantern Station. Seven sites await in the Vesper Reach.', 'info');

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render(ctx, game, canvas.width, canvas.height);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// What the screenshot and play-test scripts read.
window.__game = {
  get state() { return game.state; },
  get credits() { return game.credits; },
  get fuel() { return Math.floor(game.ship.fuel); },
  get hull() { return Math.floor(game.ship.hull); },
  get surveyed() { return game.surveyedCount; },
  get logCount() { return log.entries.length; },
  get timeLeft() { return Math.floor(game.timeLeft); },
};

// Play-test hook, only with ?debug=1: move the ship so a scripted run can
// reach a site and exercise survey, docking and the win path for real.
if (params.get('debug') === '1') {
  window.__debug = {
    teleportToSite(id) {
      const site = game.world.sites.find((s) => s.id === id);
      if (!site) return false;
      game.ship.x = site.x - site.radius - 60;
      game.ship.y = site.y;
      game.ship.vx = 0;
      game.ship.vy = 0;
      return true;
    },
    teleportToStation() {
      game.ship.x = game.world.station.x + 90;
      game.ship.y = game.world.station.y;
      game.ship.vx = 0;
      game.ship.vy = 0;
    },
  };
}
