// Ball and player physics for Emberfield Strikers.
// Pure movement: friction, wall bounces, goal mouths, tackles
// and the kick that sends the ball travelling. No rendering here.

import { PITCH, GOAL, BALL_RADIUS, PLAYER_RADIUS, SPEEDS } from "./config.js";

export function clampToPitch(entity, radius) {
  entity.x = Math.max(PITCH.left + radius, Math.min(PITCH.right - radius, entity.x));
  entity.y = Math.max(PITCH.top + radius, Math.min(PITCH.bottom - radius, entity.y));
}

export function movePlayer(player, dx, dy, dt, sprinting) {
  const speed = sprinting && player.stamina > 0 ? SPEEDS.sprint : SPEEDS.walk;
  player.x += dx * speed * dt;
  player.y += dy * speed * dt;
  clampToPitch(player, PLAYER_RADIUS);
  if (sprinting && (dx !== 0 || dy !== 0)) {
    player.stamina = Math.max(0, player.stamina - 34 * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + 17 * dt);
  }
  player.moving = dx !== 0 || dy !== 0;
}

export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= Math.pow(SPEEDS.ballFriction, dt * 60);
  ball.vy *= Math.pow(SPEEDS.ballFriction, dt * 60);
  if (Math.hypot(ball.vx, ball.vy) < SPEEDS.ballStop) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;
  return bounceBallOffWalls(ball);
}

// Returns "foxes" | "gulls" when the ball crosses a goal line inside
// the mouth, otherwise null. Walls bounce everywhere else.
export function bounceBallOffWalls(ball) {
  const centerY = (PITCH.top + PITCH.bottom) / 2;
  const inMouth = Math.abs(ball.y - centerY) < GOAL.halfHeight;
  if (ball.x - BALL_RADIUS < PITCH.left) {
    if (inMouth && ball.vx < 0) return "gulls";
    ball.x = PITCH.left + BALL_RADIUS;
    ball.vx = Math.abs(ball.vx) * 0.55;
    return "wall";
  }
  if (ball.x + BALL_RADIUS > PITCH.right) {
    if (inMouth && ball.vx > 0) return "foxes";
    ball.x = PITCH.right - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx) * 0.55;
    return "wall";
  }
  if (ball.y - BALL_RADIUS < PITCH.top) {
    ball.y = PITCH.top + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.55;
    return "wall";
  }
  if (ball.y + BALL_RADIUS > PITCH.bottom) {
    ball.y = PITCH.bottom - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.55;
    return "wall";
  }
  return null;
}

export function kickBall(ball, fromX, fromY, targetX, targetY, speed) {
  const dx = targetX - fromX;
  const dy = targetY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.lastTouch = null;
  ball.airTime = 0.35;
}

export function ballOwner(ball, players) {
  let best = null;
  let bestDist = 34;
  for (const player of players) {
    const dist = Math.hypot(ball.x - player.x, ball.y - player.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = player;
    }
  }
  return best;
}

export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = PLAYER_RADIUS * 2 - 2;
      if (dist > 0 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        clampToPitch(a, PLAYER_RADIUS);
        clampToPitch(b, PLAYER_RADIUS);
      }
    }
  }
}

export function trapBallToPlayer(ball, player) {
  const dx = player.x - ball.x;
  const dy = player.y - ball.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 0 && dist < 26) {
    ball.x += dx * 0.55;
    ball.y += dy * 0.55;
    ball.vx *= 0.5;
    ball.vy *= 0.5;
  }
}
