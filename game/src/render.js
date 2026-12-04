// Canvas painting: the starfield, Meridian Station, every planet as its own
// little place, the ship with its thrust flame, scan pulses, the route line
// and the minimap. The HUD itself lives in the DOM (see ui.js); this file
// only paints what floats in space.
import { HOME, WORLD_RADIUS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function drawStarfield(ctx, state, camera, width, height, time) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, width, height);
  for (const star of state.stars) {
    const sx = (star.x - camera.x * star.depth) + width / 2;
    const sy = (star.y - camera.y * star.depth) + height / 2;
    if (sx < -4 || sx > width + 4 || sy < -4 || sy > height + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + star.twinkle);
    ctx.globalAlpha = tw * star.depth;
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A faint nebula wash so the void is not flat black.
  const neb = ctx.createRadialGradient(width * 0.78, height * 0.2, 40, width * 0.78, height * 0.2, 420);
  neb.addColorStop(0, 'rgba(90, 60, 160, 0.16)');
  neb.addColorStop(1, 'rgba(90, 60, 160, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, width, height);
  const neb2 = ctx.createRadialGradient(width * 0.15, height * 0.85, 30, width * 0.15, height * 0.85, 360);
  neb2.addColorStop(0, 'rgba(40, 110, 140, 0.14)');
  neb2.addColorStop(1, 'rgba(40, 110, 140, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, width, height);
}

function drawHomeBase(ctx, x, y, time) {
  // Meridian Station: a ring station with a blinking dock light.
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#7fd8ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#12283a';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a6a8a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  const blink = Math.sin(time * 4) > 0;
  ctx.fillStyle = blink ? '#ff5a5a' : '#7a2a2a';
  ctx.beginPath();
  ctx.arc(30, -20, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bfe9ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MERIDIAN STATION', 0, 52);
  ctx.restore();
}

function drawPlanet(ctx, planet, time) {
  ctx.save();
  ctx.translate(planet.x, planet.y);
  const grad = ctx.createRadialGradient(-planet.radius * 0.35, -planet.radius * 0.35, planet.radius * 0.1, 0, 0, planet.radius);
  grad.addColorStop(0, planet.color);
  grad.addColorStop(1, '#0a0d18');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, planet.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface marks: craters on rocky worlds, bands on gas giants, glow on relics.
  if (planet.kind === 'gas') {
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(0, i * planet.radius * 0.35, planet.radius * 0.95, planet.radius * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,220,150,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, planet.radius * 0.55, planet.radius * 0.8, planet.radius * 0.12, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (planet.kind === 'relic') {
    const pulse = 0.5 + 0.5 * Math.sin(time * 2 + planet.id);
    ctx.strokeStyle = `rgba(190, 150, 255, ${0.35 + pulse * 0.4})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, planet.radius + 6 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e8dcff';
    ctx.beginPath();
    ctx.arc(-planet.radius * 0.3, -planet.radius * 0.25, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(planet.radius * 0.35, planet.radius * 0.3, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 4; i += 1) {
      const a = planet.id * 1.7 + i * 1.9;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * planet.radius * 0.5, Math.sin(a) * planet.radius * 0.45, planet.radius * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Thin atmosphere rim.
  ctx.strokeStyle = 'rgba(160, 210, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, planet.radius + 1.5, 0, Math.PI * 2);
  ctx.stroke();
  // Name tag + unscanned marker.
  ctx.fillStyle = planet.scanned ? '#cfe0ff' : '#8fa3c8';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(planet.name.toUpperCase(), 0, planet.radius + 18);
  if (!planet.scanned) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('? UNSCANNED', 0, planet.radius + 32);
  } else if (planet.artifact) {
    ctx.fillStyle = '#c9a6ff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('◆ ARTIFACT SIGNAL', 0, planet.radius + 32);
  }
  ctx.restore();
}

function drawShip(ctx, ship, thrusting, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (thrusting) {
    const flick = 18 + Math.sin(time * 40) * 6 + Math.random() * 6;
    const flame = ctx.createLinearGradient(-12, 0, -12 - flick, 0);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a dart silhouette the eye knows at a glance.
  ctx.fillStyle = '#e8eef7';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a7fd8';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-4, -6);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-4, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fd8ff';
  ctx.beginPath();
  ctx.arc(6, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRouteLine(ctx, state, target) {
  if (!target) return;
  const ship = state.ship;
  ctx.save();
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = 'rgba(127, 216, 255, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(target.x, target.y, target.radius + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawMinimap(ctx, state, width, height) {
  const size = 168;
  const x0 = 14;
  const y0 = height - size - 34;
  const scale = size / (WORLD_RADIUS * 2);
  ctx.save();
  ctx.fillStyle = 'rgba(5, 10, 20, 0.72)';
  ctx.strokeStyle = 'rgba(127, 216, 255, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.rect(x0, y0, size, size);
  ctx.fill();
  ctx.stroke();
  const toMap = (wx, wy) => [x0 + size / 2 + wx * scale, y0 + size / 2 + wy * scale];
  // Home base.
  let [hx, hy] = toMap(HOME.x, HOME.y);
  ctx.fillStyle = '#7fd8ff';
  ctx.fillRect(hx - 3, hy - 3, 6, 6);
  for (const planet of state.planets) {
    const [px, py] = toMap(planet.x, planet.y);
    ctx.fillStyle = planet.artifact ? '#c9a6ff' : planet.scanned ? planet.color : '#5a6a8a';
    ctx.beginPath();
    ctx.arc(px, py, planet.artifact ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const [sx, sy] = toMap(state.ship.x, state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.arc(sx, sy, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#9fb8d8';
  ctx.font = '10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHART — click a world to fly there', x0, y0 + size + 13);
  ctx.restore();
}

function drawBanner(ctx, state, width, height) {
  if (!state.banner) return;
  const alpha = Math.min(1, state.bannerClock);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(5, 10, 20, 0.78)';
  const bw = 560;
  ctx.fillRect((width - bw) / 2, 108, bw, 74);
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  ctx.strokeRect((width - bw) / 2, 108, bw, 74);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.banner.title, width / 2, 138);
  ctx.fillStyle = '#e8eef7';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(state.banner.sub, width / 2, 164);
  ctx.restore();
}

function drawScreenOverlay(ctx, screen, state, width, height, best) {
  ctx.save();
  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(3, 6, 14, 0.72)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ASTRAL DRIFT', width / 2, height / 2 - 120);
    ctx.fillStyle = '#bfe9ff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('A starfarer expedition — chart the drift, recover the relics, come home.', width / 2, height / 2 - 84);
    ctx.fillStyle = '#e8eef7';
    ctx.font = '16px system-ui, sans-serif';
    const lines = [
      'WASD / Arrows — thrust (drift is real: brake with Space)',
      'Click a planet — set course · E — scan it · F — dock and land',
      'Collect 3 ancient artifacts and return to Meridian Station before Sol 30.',
      'Fuel is life: gas giants refuel you, ore sells at home for credits.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, width / 2, height / 2 - 36 + i * 26));
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Press Enter or click to launch', width / 2, height / 2 + 96);
    if (best > 0) {
      ctx.fillStyle = '#9fb8d8';
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(`Best expedition score: ${best}`, width / 2, height / 2 + 124);
    }
  } else if (screen === SCREEN_PAUSED) {
    ctx.fillStyle = 'rgba(3, 6, 14, 0.66)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#e8eef7';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — drifting', width / 2, height / 2);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press P or Enter to resume', width / 2, height / 2 + 34);
  } else if (screen === SCREEN_OVER) {
    ctx.fillStyle = 'rgba(3, 6, 14, 0.8)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = state.won ? '#ffd76a' : '#ff7a6a';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.won ? 'EXPEDITION COMPLETE' : 'EXPEDITION LOST', width / 2, height / 2 - 70);
    ctx.fillStyle = '#e8eef7';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(state.loseReason || 'All three artifacts rest in Meridian Station. The drift remembers you.', width / 2, height / 2 - 30);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`Score ${state.score} · Credits ${state.ship.credits} · Artifacts ${state.ship.artifacts}/3 · Sol ${state.sol}`, width / 2, height / 2 + 8);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Press R to fly again', width / 2, height / 2 + 52);
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width: rect.width, height: rect.height };
  }

  return {
    draw(state, screen, best, view) {
      const { width, height } = view ?? resize();
      const time = performance.now() / 1000;
      const camera = { x: state.ship.x, y: state.ship.y };
      drawStarfield(ctx, state, camera, width, height, time);
      ctx.save();
      ctx.translate(width / 2 - camera.x, height / 2 - camera.y);
      // Chart boundary.
      ctx.strokeStyle = 'rgba(127, 216, 255, 0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, WORLD_RADIUS, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      drawHomeBase(ctx, HOME.x, HOME.y, time);
      for (const planet of state.planets) drawPlanet(ctx, planet, time);
      const target = state.targetId === null ? null : state.planets[state.targetId];
      drawRouteLine(ctx, state, target);
      // Scan pulses expand and fade.
      for (const pulse of state.pulses) {
        ctx.strokeStyle = `rgba(127, 216, 255, ${pulse.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, pulse.radius + (1 - pulse.alpha) * 260, 0, Math.PI * 2);
        ctx.stroke();
      }
      // A live scan draws its progress ring on the planet.
      if (state.scan) {
        const planet = state.planets[state.scan.planetId];
        ctx.strokeStyle = '#ffd76a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(planet.x, planet.y, planet.radius + 8, -Math.PI / 2, -Math.PI / 2 + state.scan.progress * Math.PI * 2);
        ctx.stroke();
      }
      // Thrust particles.
      for (const p of state.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = '#ffb35a';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const thrusting = state._thrusting === true;
      drawShip(ctx, state.ship, thrusting, time);
      ctx.restore();
      drawMinimap(ctx, state, width, height);
      drawBanner(ctx, state, width, height);
      drawScreenOverlay(ctx, screen, state, width, height, best);
    },
    resize,
  };
}
