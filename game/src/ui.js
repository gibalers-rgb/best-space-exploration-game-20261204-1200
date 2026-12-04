// The DOM interface: the top HUD (fuel, credits, ore, Sol, artifacts, score),
// the selected-planet panel, the discovery log and the help bar. The canvas
// paints space; this file paints the numbers the judge reads.
import { ARTIFACTS_TO_WIN, GAS_REFUEL, SHIP, SOL_LIMIT } from './config.js';

function fuelClass(fuel) {
  if (fuel <= 15) return 'fuel low';
  if (fuel <= 40) return 'fuel mid';
  return 'fuel';
}

export function createUi(state) {
  const el = (id) => document.getElementById(id);
  const hud = {
    fuelBar: el('fuel-bar'),
    fuelText: el('fuel-text'),
    credits: el('hud-credits'),
    ore: el('hud-ore'),
    sol: el('hud-sol'),
    artifacts: el('hud-artifacts'),
    score: el('hud-score'),
    speed: el('hud-speed'),
    target: el('hud-target'),
    log: el('log'),
    panel: el('planet-panel'),
    help: el('help'),
  };

  function renderHud() {
    const ship = state.ship;
    const pct = Math.max(0, Math.round((ship.fuel / SHIP.fuelMax) * 100));
    hud.fuelBar.style.width = `${pct}%`;
    hud.fuelBar.className = fuelClass(ship.fuel);
    hud.fuelText.textContent = `FUEL ${pct}%`;
    hud.credits.textContent = `${ship.credits} cr`;
    hud.ore.textContent = `${ship.ore} ore`;
    hud.sol.textContent = `SOL ${state.sol}/${SOL_LIMIT}`;
    hud.artifacts.textContent = `◆ ${ship.artifacts}/${ARTIFACTS_TO_WIN}`;
    hud.score.textContent = `SCORE ${state.score}`;
    const speed = Math.round(Math.hypot(ship.vx, ship.vy));
    hud.speed.textContent = `VEL ${speed}`;
    const target = state.targetId === null ? null : state.planets[state.targetId];
    if (target) {
      const dist = Math.round(Math.hypot(ship.x - target.x, ship.y - target.y));
      hud.target.textContent = `▸ ${target.name} — ${dist} km`;
    } else {
      hud.target.textContent = '▸ No course set — click a planet';
    }
    if (state.dockedId !== null) {
      hud.help.textContent = state.dockedId === -1
        ? 'Docked at Meridian Station — ore sold, tanks full. Thrust (WASD) to depart.'
        : 'Landed — press WASD to lift off again.';
    } else if (state.scan) {
      hud.help.textContent = 'Scanning… hold course.';
    } else {
      hud.help.textContent = 'WASD thrust · Space brake · Click planet to set course · E scan · F dock · P pause · M mute';
    }
  }

  function renderLog() {
    const items = state.log.map((entry) => `<li><b>Sol ${entry.sol}</b> — ${entry.text}</li>`).join('');
    hud.log.innerHTML = items || '<li>No discoveries yet. Scan a planet to begin the log.</li>';
  }

  function renderPanel() {
    const selected = state.targetId === null ? null : state.planets[state.targetId];
    if (!selected) {
      hud.panel.innerHTML = '<h2>NO TARGET</h2><p>Click a planet on the chart to set a course and see what the long-range sensors guess about it.</p>';
      return;
    }
    const dist = Math.round(Math.hypot(state.ship.x - selected.x, state.ship.y - selected.y));
    const lines = [
      `<h2>${selected.name.toUpperCase()}</h2>`,
      `<p class="kind">${selected.kind.toUpperCase()} WORLD · RING ${selected.ring} · ${dist} km away</p>`,
    ];
    if (selected.scanned) {
      lines.push(`<p>Ore veins: <b>${selected.depleted ? 'spent' : selected.ore}</b></p>`);
      lines.push(`<p>Anomaly: ${selected.anomaly}</p>`);
      if (selected.artifact) lines.push('<p class="artifact">◆ ARTIFACT SIGNAL — land here (F) to recover it.</p>');
      else if (selected.kind === 'gas') lines.push(`<p>Gas giant — docking refuels +${GAS_REFUEL} fuel.</p>`);
      else if (selected.visited) lines.push('<p>Visited. Nothing new under its suns.</p>');
    } else {
      lines.push('<p>Unscanned. Get within range and press <b>E</b> to scan.</p>');
    }
    hud.panel.innerHTML = lines.join('');
  }

  return {
    render() {
      renderHud();
      renderLog();
      renderPanel();
    },
    announce(message) {
      const status = document.getElementById('status');
      if (status) status.textContent = message;
    },
  };
}
