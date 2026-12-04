// Starfall Expedition — everything the player sees.
// One canvas, drawn in layers: parallax starfield, sun, orbit rings, the
// sites and the belt, the ship, then the HUD (top bar, objectives, log,
// cargo, minimap) and the title / pause / end screens on top.
import { CONFIG } from './config.js';

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
  ctx.strokeStyle = 'rgba(127,231,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  if (label) {
    ctx.fillStyle = '#dff6ff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6,14,28,0.78)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(127,231,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function drawStarfield(ctx, world, cam, vw, vh, t) {
  ctx.fillStyle = '#04060d';
  ctx.fillRect(0, 0, vw, vh);
  for (let layer = 0; layer < 3; layer++) {
    const par = 0.25 + layer * 0.25;
    for (const s of world.stars[layer]) {
      const sx = (s.x - cam.x * par) % 2600;
      const sy = (s.y - cam.y * par) % 1800;
      const x = ((sx + 2600) % 2600) - 700;
      const y = ((sy + 1800) % 1800) - 500;
      if (x < -4 || x > vw + 4 || y < -4 || y > vh + 4) continue;
      const twinkle = 0.55 + 0.45 * Math.sin(t * 1.5 + s.tw);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawSun(ctx, toScreen) {
  const [sx, sy] = toScreen(0, 0);
  const r = CONFIG.sunRadius;
  const glow = ctx.createRadialGradient(sx, sy, r * 0.2, sx, sy, r * 3.2);
  glow.addColorStop(0, 'rgba(255,214,120,0.55)');
  glow.addColorStop(0.35, 'rgba(255,160,60,0.18)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
  body.addColorStop(0, '#fff3c8');
  body.addColorStop(0.6, '#ffb347');
  body.addColorStop(1, '#e86a1e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('VESPER', sx, sy + r + 20);
}

function drawSite(ctx, site, toScreen, revealed, surveyProgress, isTarget) {
  const [sx, sy] = toScreen(site.x, site.y);
  const r = site.radius;
  if (sx < -r * 4 || sx > 1400 || sy < -r * 4 || sy > 900) {
    // Off screen: draw an edge marker instead when revealed.
    if (revealed) {
      const cx = Math.max(60, Math.min(1220, sx));
      const cy = Math.max(60, Math.min(660, sy));
      ctx.fillStyle = site.color;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dff6ff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(site.name, cx, cy - 12);
    }
    return;
  }
  if (site.kind === 'wreck') {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(0.5);
    ctx.fillStyle = site.dark;
    ctx.fillRect(-34, -8, 68, 16);
    ctx.fillStyle = site.color;
    ctx.fillRect(-22, -14, 30, 8);
    ctx.fillRect(6, -5, 22, 10);
    ctx.strokeStyle = 'rgba(216,216,224,0.7)';
    ctx.strokeRect(-34.5, -8.5, 68, 16);
    ctx.restore();
  } else {
    const g = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.1, sx, sy, r);
    g.addColorStop(0, site.color);
    g.addColorStop(1, site.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (const b of site.bands) ctx.fillRect(sx - r, sy + b.y - b.h / 2, r * 2, b.h);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    for (const c of site.craters) {
      ctx.beginPath();
      ctx.arc(sx + c.x, sy + c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.arc(sx - r * 0.4, sy - r * 0.55, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Orbit ring is drawn by the caller; here: name, resource tag, survey ring.
  ctx.fillStyle = '#eaf7ff';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(site.name, sx, sy - r - 22);
  ctx.font = '11px monospace';
  ctx.fillStyle = site.surveyed ? '#8dff9a' : '#ffd27f';
  ctx.fillText(site.surveyed ? `✓ ${site.resource}` : `${site.short} — ${site.resource}`, sx, sy - r - 8);
  if (surveyProgress > 0 && surveyProgress < 1) {
    ctx.strokeStyle = 'rgba(127,231,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, r + 12, -Math.PI / 2, -Math.PI / 2 + surveyProgress * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7fe7ff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`SURVEYING ${Math.floor(surveyProgress * 100)}%`, sx, sy + r + 22);
  }
  if (isTarget) {
    ctx.strokeStyle = '#7fe7ff';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(sx, sy, r + 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawShip(ctx, ship, toScreen, t) {
  const [sx, sy] = toScreen(ship.x, ship.y);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(t * 40) * 5;
    const flame = ctx.createLinearGradient(-12, 0, -12 - flick - 12, 0);
    flame.addColorStop(0, 'rgba(255,220,120,0.95)');
    flame.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-12 - flick - 10, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept dart silhouette in station white and cyan.
  ctx.fillStyle = ship.invuln > 0 && Math.floor(t * 10) % 2 === 0 ? 'rgba(255,120,120,0.9)' : '#e8f2f8';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-6, -3);
  ctx.lineTo(-6, 3);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#19b8d8';
  ctx.beginPath();
  ctx.arc(6, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (ship.autopilot) {
    const [tx, ty] = toScreen(ship.autopilot.x, ship.autopilot.y);
    ctx.strokeStyle = 'rgba(127,231,255,0.4)';
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#7fe7ff';
    ctx.beginPath();
    ctx.arc(tx, ty, 8, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text.length;
  while (cut > 0 && ctx.measureText(`${text.slice(0, cut)}…`).width > maxWidth) cut--;
  return `${text.slice(0, cut)}…`;
}

function drawHud(ctx, g, vw, vh) {
  const { ship, cargo, credits, timeLeft, surveyedCount, totalSites } = g;
  // Top bar: fuel, hull, credits, clock, mission progress.
  panel(ctx, 10, 10, vw - 20, 46);
  bar(ctx, 24, 22, 180, 16, ship.fuel / CONFIG.fuelMax,
    ship.fuel < 25 ? '#ff5a4a' : '#ffb347', `FUEL ${Math.floor(ship.fuel)}`);
  bar(ctx, 220, 22, 180, 16, ship.hull / CONFIG.hullMax,
    ship.hull < 30 ? '#ff5a4a' : '#7fe7ff', `HULL ${Math.floor(ship.hull)}`);
  ctx.fillStyle = '#ffd27f';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`◈ ${credits} CR`, 420, 30);
  ctx.fillStyle = timeLeft < 120 ? '#ff5a4a' : '#dff6ff';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`⏱ ${fmtClock(timeLeft)}`, 540, 30);
  ctx.fillStyle = '#8dff9a';
  ctx.fillText(`SITES ${surveyedCount}/${totalSites}`, 660, 30);
  ctx.fillStyle = '#9fb8cc';
  ctx.font = '11px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('W thrust · A/D turn · S brake · E survey/dock · Q scan · P pause · M mute', vw - 24, 30);
  ctx.textAlign = 'left';

  // Objectives, top left under the bar.
  panel(ctx, 10, 64, 250, 118);
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('EXPEDITION — VESPER REACH', 20, 82);
  ctx.font = '12px monospace';
  ctx.fillStyle = surveyedCount === totalSites ? '#8dff9a' : '#dff6ff';
  ctx.fillText(`${surveyedCount === totalSites ? '✓' : '○'} Survey all ${totalSites} sites`, 20, 104);
  ctx.fillStyle = g.dockedHome ? '#8dff9a' : '#dff6ff';
  ctx.fillText(`${g.dockedHome ? '✓' : '○'} Return to Lantern Station`, 20, 122);
  ctx.fillStyle = '#9fb8cc';
  ctx.font = '11px monospace';
  ctx.fillText('Fuel low? Dock at the station', 20, 144);
  ctx.fillText('or survey Mirell for ice.', 20, 160);

  // Cargo, bottom left: tall enough for every resource held.
  const names = Object.keys(cargo);
  const cargoH = 34 + 16 * Math.max(1, names.length);
  panel(ctx, 10, vh - cargoH - 10, 250, cargoH);
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('CARGO HOLD', 20, vh - cargoH + 10);
  ctx.font = '12px monospace';
  ctx.fillStyle = '#dff6ff';
  if (names.length === 0) {
    ctx.fillStyle = '#9fb8cc';
    ctx.fillText('Empty — survey a site to fill it.', 20, vh - cargoH + 32);
  } else {
    names.forEach((name, i) => {
      ctx.fillStyle = '#dff6ff';
      ctx.fillText(`${name}`, 20, vh - cargoH + 32 + i * 16);
      ctx.fillStyle = '#ffd27f';
      ctx.textAlign = 'right';
      ctx.fillText(`×${cargo[name]}`, 246, vh - cargoH + 32 + i * 16);
      ctx.textAlign = 'left';
    });
  }

  // Log, bottom centre-right.
  const logW = 380;
  panel(ctx, vw - logW - 190, vh - 166, logW, 156);
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('EXPEDITION LOG', vw - logW - 180, vh - 146);
  ctx.font = '12px monospace';
  const recent = g.log.recent(6);
  recent.forEach((e, i) => {
    ctx.fillStyle = e.kind === 'find' ? '#8dff9a' : e.kind === 'warn' ? '#ff9a7f' : '#c8dce8';
    ctx.fillText(fitText(ctx, `[${e.stamp}] ${e.text}`, logW - 20), vw - logW - 180, vh - 124 + i * 18);
  });
  if (recent.length === 0) {
    ctx.fillStyle = '#9fb8cc';
    ctx.fillText('No discoveries yet. Fly to a planet and hold E.', vw - logW - 180, vh - 124);
  }

  // Minimap, bottom right.
  const mm = 170;
  const mx = vw - mm - 10;
  const my = vh - mm - 10;
  panel(ctx, mx, my, mm, mm);
  const scale = mm / (CONFIG.worldRadius * 2);
  const cx = mx + mm / 2;
  const cy = my + mm / 2;
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();
  for (const site of g.world.sites) {
    ctx.fillStyle = site.surveyed ? '#8dff9a' : site.color;
    ctx.beginPath();
    ctx.arc(cx + site.x * scale, cy + site.y * scale, site.surveyed ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#7fe7ff';
  ctx.fillRect(cx + g.world.station.x * scale - 2, cy + g.world.station.y * scale - 2, 4, 4);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx + g.ship.x * scale, cy + g.ship.y * scale, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(cx + g.ship.x * scale, cy + g.ship.y * scale, 5.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#9fb8cc';
  ctx.font = '10px monospace';
  ctx.fillText('MAP', mx + 6, my + 12);
}

function drawScan(ctx, scan, toScreen, vw, vh) {
  if (!scan || scan.age > 1.2) return;
  const [sx, sy] = toScreen(scan.x, scan.y);
  const r = scan.age * 900;
  ctx.strokeStyle = `rgba(127,231,255,${Math.max(0, 0.8 - scan.age * 0.6)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawCenterScreen(ctx, vw, vh, lines, accent) {
  ctx.fillStyle = 'rgba(3,6,12,0.82)';
  ctx.fillRect(0, 0, vw, vh);
  let y = vh / 2 - lines.length * 22;
  for (const [text, size, color] of lines) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(text, vw / 2, y);
    y += size + 18;
  }
  if (accent) {
    ctx.fillStyle = '#7fe7ff';
    ctx.font = '12px monospace';
    ctx.fillText(accent, vw / 2, y + 10);
  }
  ctx.textAlign = 'left';
}

// The main draw call. `g` carries the whole game state.
export function render(ctx, g, vw, vh) {
  const t = g.world.time;
  const cam = { x: g.ship.x - vw / 2, y: g.ship.y - vh / 2 };
  const toScreen = (x, y) => [x - cam.x, y - cam.y];
  const zoom = 1;

  drawStarfield(ctx, g.world, cam, vw, vh, t);

  // Orbit rings, faint, so routes read at a glance.
  ctx.strokeStyle = 'rgba(127,231,255,0.10)';
  ctx.lineWidth = 1;
  for (const site of g.world.sites) {
    const [sx, sy] = toScreen(0, 0);
    ctx.beginPath();
    ctx.arc(sx, sy, site.orbit * zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(...toScreen(0, 0), g.world.station.orbit, 0, Math.PI * 2);
  ctx.stroke();
  // Asteroid belt ring.
  ctx.strokeStyle = 'rgba(160,140,110,0.14)';
  ctx.beginPath();
  ctx.arc(...toScreen(0, 0), 2890, 0, Math.PI * 2);
  ctx.stroke();

  drawSun(ctx, toScreen);

  // Station.
  {
    const [sx, sy] = toScreen(g.world.station.x, g.world.station.y);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(t * 0.4);
    ctx.fillStyle = '#c8d8e8';
    ctx.fillRect(-26, -6, 52, 12);
    ctx.fillStyle = '#19b8d8';
    ctx.fillRect(-8, -14, 16, 28);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#eaf7ff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LANTERN STATION', sx, sy - 30);
    ctx.font = '11px monospace';
    ctx.fillStyle = '#ffd27f';
    ctx.fillText('dock with E — refuel', sx, sy + 34);
  }

  for (const rock of g.world.asteroids) {
    const [sx, sy] = toScreen(rock.x, rock.y);
    if (sx < -40 || sx > vw + 40 || sy < -40 || sy > vh + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.angle);
    ctx.fillStyle = rock.shade;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rr = rock.r * (0.8 + ((i * 37) % 10) / 40);
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const site of g.world.sites) {
    drawSite(ctx, site, toScreen, g.scanActive, g.surveyTarget === site ? g.surveyProgress : 0,
      g.targetSite === site);
  }

  drawShip(ctx, g.ship, toScreen, t);
  drawScan(ctx, g.scan, toScreen, vw, vh);

  // Prompt when the ship is in range of something useful.
  if (g.prompt) {
    ctx.fillStyle = '#eaf7ff';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(g.prompt, vw / 2, vh - 190);
    ctx.textAlign = 'left';
  }

  drawHud(ctx, g, vw, vh);

  if (g.state === 'title') {
    drawCenterScreen(ctx, vw, vh, [
      [CONFIG.title, 44, '#eaf7ff'],
      ['A survey run through the Vesper Reach', 16, '#7fe7ff'],
      ['Survey all 7 sites, then dock home at Lantern Station.', 15, '#dff6ff'],
      ['W thrust · A/D turn · S brake · E survey & dock · Q scan · click to fly', 14, '#9fb8cc'],
      ['Press ENTER or click to launch', 16, '#ffd27f'],
    ]);
  } else if (g.state === 'paused') {
    drawCenterScreen(ctx, vw, vh, [
      ['PAUSED', 36, '#eaf7ff'],
      ['Press P to resume', 16, '#7fe7ff'],
    ]);
  } else if (g.state === 'won') {
    drawCenterScreen(ctx, vw, vh, [
      ['EXPEDITION COMPLETE', 40, '#8dff9a'],
      [`All 7 sites surveyed — ${g.credits} credits banked`, 18, '#ffd27f'],
      [`Hull ${Math.floor(g.ship.hull)}% · ${fmtClock(g.timeLeft)} left on the clock`, 15, '#dff6ff'],
      ['Press R to fly again', 15, '#7fe7ff'],
    ]);
  } else if (g.state === 'lost') {
    drawCenterScreen(ctx, vw, vh, [
      ['EXPEDITION FAILED', 40, '#ff7a6a'],
      [g.loseReason, 18, '#ffd27f'],
      [`${g.surveyedCount} of 7 sites surveyed · ${g.credits} credits`, 15, '#dff6ff'],
      ['Press R to fly again', 15, '#7fe7ff'],
    ]);
  }
}
