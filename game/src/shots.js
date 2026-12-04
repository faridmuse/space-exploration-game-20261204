// Starfall Expedition — staged scenes for screenshots.
// ?shot=start|play|survey|end puts the game into a fixed, readable state
// so a screenshot shows the game at its best: the title, a mid-flight
// survey run, a survey in progress, or the completed expedition. These
// scenes use the game's own states and rules — no fake pixels.
import { CONFIG } from './config.js';

export function applyShot(game, shot, hooks) {
  const { reset, log } = hooks;
  if (shot === 'start') {
    // Title screen over the live system; nothing else to set.
    log.add(0, 'Launch from Lantern Station. Seven sites await in the Vesper Reach.', 'info');
    return;
  }
  reset();
  if (shot === 'play') {
    // Mid-flight: two sites surveyed, a full log, the ship burning toward Keth.
    const cindral = game.world.sites.find((s) => s.id === 'cindral');
    const mirell = game.world.sites.find((s) => s.id === 'mirell');
    const keth = game.world.sites.find((s) => s.id === 'keth');
    game.elapsed = 130;
    hooks.surveySite(cindral);
    game.elapsed = 240;
    hooks.surveySite(mirell);
    game.ship.x = keth.x - 420;
    game.ship.y = keth.y - 260;
    game.ship.angle = Math.atan2(keth.y - game.ship.y, keth.x - game.ship.x);
    game.ship.vx = Math.cos(game.ship.angle) * 260;
    game.ship.vy = Math.sin(game.ship.angle) * 260;
    game.ship.thrusting = true;
    game.ship.fuel = 62;
    game.targetSite = keth;
    game.ship.autopilot = { x: keth.x, y: keth.y };
    game.elapsed = 4 * 60 + 12;
    game.timeLeft = CONFIG.missionSeconds - game.elapsed;
    log.add(252, 'Course set for Keth. Teal jungles on the scope.', 'info');
    return;
  }
  if (shot === 'survey') {
    // Survey in progress on Ostrine, ring half full, two finds already logged.
    const cindral = game.world.sites.find((s) => s.id === 'cindral');
    const keth = game.world.sites.find((s) => s.id === 'keth');
    const ostrine = game.world.sites.find((s) => s.id === 'ostrine');
    game.elapsed = 200;
    hooks.surveySite(cindral);
    game.elapsed = 350;
    hooks.surveySite(keth);
    game.ship.x = ostrine.x - ostrine.radius - 60;
    game.ship.y = ostrine.y + 30;
    game.ship.angle = Math.atan2(ostrine.y - game.ship.y, ostrine.x - game.ship.x);
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.surveyTarget = ostrine;
    game.surveyProgress = 0.62;
    game.elapsed = 6 * 60 + 40;
    game.timeLeft = CONFIG.missionSeconds - game.elapsed;
    log.add(400, 'Ostrine spires singing on the scope — survey running.', 'info');
    return;
  }
  if (shot === 'end') {
    // Expedition complete: every site surveyed, docked home, victory screen.
    game.world.sites.forEach((site, i) => {
      game.elapsed = 60 * (i + 1) + 25;
      hooks.surveySite(site);
    });
    game.ship.x = game.world.station.x + 90;
    game.ship.y = game.world.station.y + 20;
    game.ship.fuel = 100;
    game.elapsed = 10 * 60 + 5;
    game.timeLeft = CONFIG.missionSeconds - game.elapsed;
    game.dockedHome = true;
    game.state = 'won';
    log.add(600, 'All seven sites surveyed. Heading home.', 'find');
    log.add(605, 'Docked at Lantern Station — expedition complete.', 'find');
  }
}
