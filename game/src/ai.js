// Team AI for Emberfield Strikers.
// Each side fields a goalkeeper, two defenders and two forwards.
// The controlled player is always a Foxes outfielder; everyone
// else follows simple, readable rules: chase, support, hold shape.

import { PITCH, GOAL, SPEEDS, AI } from "./config.js";
import { clampToPitch } from "./physics.js";

export function makeSquad(team, isHome) {
  const dir = team.attackDir;
  const cx = (PITCH.left + PITCH.right) / 2;
  const cy = (PITCH.top + PITCH.bottom) / 2;
  const baseX = isHome ? PITCH.left : PITCH.right;
  const sign = isHome ? 1 : -1;
  const spots = [
    { role: "keeper", x: baseX + sign * 52, y: cy },
    { role: "defender", x: baseX + sign * 250, y: cy - 130 },
    { role: "defender", x: baseX + sign * 250, y: cy + 130 },
    { role: "forward", x: cx - dir * 130, y: cy - 95 },
    { role: "forward", x: cx - dir * 130, y: cy + 95 },
  ];
  return spots.map((spot, i) => ({
    id: `${team.id}-${i}`,
    team: team.id,
    role: spot.role,
    homeX: spot.x,
    homeY: spot.y,
    x: spot.x,
    y: spot.y,
    stamina: 100,
    moving: false,
    controlled: false,
    thinkTimer: Math.random() * AI.reactionEvery,
  }));
}

export function formationSpot(player, ball) {
  const dir = player.team === "foxes" ? 1 : -1;
  const shift = (ball.x - (PITCH.left + PITCH.right) / 2) * 0.18;
  return { x: player.homeX + shift * dir, y: player.homeY };
}

export function steerToward(player, tx, ty, dt, speedScale) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    player.moving = false;
    return;
  }
  const speed = SPEEDS.walk * (speedScale || 0.92);
  player.x += (dx / dist) * speed * dt;
  player.y += (dy / dist) * speed * dt;
  player.moving = true;
  clampToPitch(player, 15);
}

export function updateKeeper(player, ball, dt) {
  const ownGoalX = player.team === "foxes" ? PITCH.left : PITCH.right;
  const lineX = ownGoalX + (player.team === "foxes" ? AI.keeperLine : -AI.keeperLine);
  const cy = (PITCH.top + PITCH.bottom) / 2;
  const ballComing = (player.team === "foxes" ? ball.vx < -80 : ball.vx > 80) &&
    Math.abs(ball.y - cy) < 190;
  const targetY = ballComing
    ? ball.y + ball.vy * 0.22
    : cy + (ball.y - cy) * 0.45;
  const clampedY = Math.max(cy - GOAL.halfHeight - 18, Math.min(cy + GOAL.halfHeight + 18, targetY));
  const dx = lineX - player.x;
  const dy = clampedY - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 3) {
    const speed = ballComing ? SPEEDS.keeperSpeed + 60 : SPEEDS.keeperSpeed;
    player.x += (dx / dist) * speed * dt;
    player.y += (dy / dist) * speed * dt;
    player.moving = true;
  } else {
    player.moving = false;
  }
  clampToPitch(player, 15);
}

export function updateOutfielder(player, ball, hasBall, owner, dt) {
  const myGoalX = player.team === "foxes" ? PITCH.right : PITCH.left;
  const theirGoalX = player.team === "foxes" ? PITCH.left : PITCH.right;
  void myGoalX;
  void theirGoalX;
  const ballDist = Math.hypot(ball.x - player.x, ball.y - player.y);

  if (hasBall) {
    // Teammate of the ball carrier: push upfield into space.
    const spot = formationSpot(player, ball);
    const dir = player.team === "foxes" ? 1 : -1;
    steerToward(player, spot.x + dir * 70, spot.y, dt, 0.95);
    return;
  }
  if (owner && owner.team === player.team) {
    // Our side has it but not us: offer a passing lane.
    const spot = formationSpot(player, ball);
    steerToward(player, spot.x, spot.y, dt, 0.9);
    return;
  }
  if (ballDist < AI.pressRadius) {
    // Closest defender presses the ball; others hold shape.
    steerToward(player, ball.x, ball.y, dt, 1.02);
    return;
  }
  const spot = formationSpot(player, ball);
  steerToward(player, spot.x, spot.y, dt, 0.85);
}

export function pickControlledPlayer(foxes, ball) {
  let best = null;
  let bestDist = Infinity;
  for (const player of foxes) {
    if (player.role === "keeper") continue;
    const dist = Math.hypot(ball.x - player.x, ball.y - player.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = player;
    }
  }
  return best;
}

export function choosePassTarget(owner, teammates, ball) {
  const dir = owner.team === "foxes" ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === owner || mate.role === "keeper") continue;
    const forward = (mate.x - owner.x) * dir;
    const dist = Math.hypot(mate.x - owner.x, mate.y - owner.y);
    if (dist < 40) continue;
    const leadX = mate.x + dir * 55;
    const leadY = mate.y;
    const score = forward * 1.4 - Math.abs(leadY - ball.y) * 0.4 - dist * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = { mate, x: leadX, y: leadY };
    }
  }
  return best;
}

export function chooseShotTarget(owner) {
  const cy = (PITCH.top + PITCH.bottom) / 2;
  const goalX = owner.team === "foxes" ? PITCH.right : PITCH.left;
  const corner = Math.random() < 0.5 ? -1 : 1;
  return {
    x: goalX + (owner.team === "foxes" ? 14 : -14),
    y: cy + corner * (GOAL.halfHeight - 14),
  };
}
