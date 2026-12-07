// Rendering for Emberfield Strikers — everything drawn on one canvas.
// The scoreboard, clock, pitch markings, crowd and overlays are all
// drawn here so a screenshot shows the whole match at a glance.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, PITCH, GOAL, PLAYER_RADIUS, BALL_RADIUS,
  TEAMS, CROWD_ROWS, CROWD_PER_ROW,
} from "./config.js";

const CENTER = { x: (PITCH.left + PITCH.right) / 2, y: (PITCH.top + PITCH.bottom) / 2 };

export function drawCrowd(ctx, excitement, time) {
  const rows = [
    { y: 28, color: "#f97316" },
    { y: 52, color: "#0ea5a4" },
    { y: 76, color: "#facc15" },
  ];
  const bottomRows = [
    { y: 648, color: "#38bdf8" },
    { y: 672, color: "#f472b6" },
    { y: 696, color: "#a3e635" },
  ];
  for (const row of [...rows, ...bottomRows]) {
    for (let i = 0; i < CROWD_PER_ROW; i++) {
      const x = 30 + (i / (CROWD_PER_ROW - 1)) * (CANVAS_WIDTH - 60);
      const wave = Math.sin(time * 6 + i * 0.55) * excitement * 5;
      const bob = Math.sin(time * 9 + i * 1.7) * excitement * 3;
      ctx.fillStyle = row.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(x, row.y + wave + bob, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawPitch(ctx) {
  // Grass with mowing stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#2f8f3a" : "#2a7f34";
    ctx.fillRect(PITCH.left + (i * (PITCH.right - PITCH.left)) / 10, PITCH.top,
      (PITCH.right - PITCH.left) / 10 + 1, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Halfway line and center circle.
  ctx.beginPath();
  ctx.moveTo(CENTER.x, PITCH.top);
  ctx.lineTo(CENTER.x, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [1, -1]) {
    const edge = side === 1 ? PITCH.left : PITCH.right;
    const boxW = 150;
    const boxH = 260;
    const sixW = 62;
    const sixH = 150;
    ctx.strokeRect(
      side === 1 ? edge : edge - boxW, CENTER.y - boxH / 2, boxW, boxH);
    ctx.strokeRect(
      side === 1 ? edge : edge - sixW, CENTER.y - sixH / 2, sixW, sixH);
    ctx.beginPath();
    ctx.arc(side === 1 ? edge + 105 : edge - 105, CENTER.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy] of [
    [PITCH.left, PITCH.top], [PITCH.right, PITCH.top],
    [PITCH.left, PITCH.bottom], [PITCH.right, PITCH.bottom],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawGoals(ctx) {
  for (const side of [1, -1]) {
    const edge = side === 1 ? PITCH.left : PITCH.right;
    const gx = side === 1 ? edge - GOAL.depth : edge;
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(gx, CENTER.y - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, CENTER.y - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = CENTER.y - GOAL.halfHeight + (i * GOAL.halfHeight * 2) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + GOAL.depth, y);
      ctx.stroke();
    }
  }
}

export function drawBall(ctx, ball) {
  if (ball.airTime > 0) {
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + 14, BALL_RADIUS + 4, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Motion trail so the ball reads at speed.
  for (let i = 3; i >= 1; i--) {
    const t = i * 0.09;
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(ball.x - ball.vx * t * 0.12, ball.y - ball.vy * t * 0.12,
      BALL_RADIUS - i, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const lift = ball.airTime > 0 ? ball.airTime * 26 : 0;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#111827";
  ctx.beginPath();
  ctx.arc(ball.x - 3, ball.y - lift - 2, 2.4, 0, Math.PI * 2);
  ctx.arc(ball.x + 3, ball.y - lift + 2, 2.4, 0, Math.PI * 2);
  ctx.arc(ball.x, ball.y - lift + 4, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPlayer(ctx, player, isControlled, time) {
  const team = TEAMS[player.team];
  if (isControlled) {
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 7 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shadow.
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + PLAYER_RADIUS - 2, PLAYER_RADIUS, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kit body.
  ctx.fillStyle = team.kit;
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Shirt number stripe.
  ctx.fillStyle = team.trim;
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(player.role === "keeper" ? "1" : String((player.id.charCodeAt(player.id.length - 1) % 9) + 2),
    player.x, player.y + 0.5);
  // Stamina bar under the controlled player.
  if (isControlled) {
    const w = 44;
    const h = 5;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(player.x - w / 2, player.y + PLAYER_RADIUS + 8, w, h);
    ctx.fillStyle = player.stamina < 25 ? "#ef4444" : "#4ade80";
    ctx.fillRect(player.x - w / 2, player.y + PLAYER_RADIUS + 8, w * (player.stamina / 100), h);
  }
}

export function drawConfetti(ctx, pieces) {
  for (const piece of pieces) {
    ctx.fillStyle = piece.color;
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.rot);
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export function drawScoreboard(ctx, score, clockSeconds, phase) {
  const w = 430;
  const h = 52;
  const x = (CANVAS_WIDTH - w) / 2;
  const y = 8;
  ctx.fillStyle = "rgba(10,20,14,0.88)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#fb923c";
  ctx.fillText("FOX", x + 62, y + h / 2 + 1);
  ctx.fillStyle = "#2dd4bf";
  ctx.fillText("GUL", x + w - 62, y + h / 2 + 1);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 28px system-ui, sans-serif";
  ctx.fillText(`${score.foxes}  –  ${score.gulls}`, x + w / 2, y + h / 2 + 1);
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillStyle = phase === "play" ? "#fde047" : "#ffffff";
  const clockText = formatClock(clockSeconds);
  const clockW = ctx.measureText(clockText).width + 18;
  ctx.fillStyle = "rgba(10,20,14,0.88)";
  ctx.beginPath();
  ctx.roundRect(x + w / 2 - clockW / 2, y + h + 4, clockW, 26, 8);
  ctx.fill();
  ctx.fillStyle = phase === "play" ? "#fde047" : "#ffffff";
  ctx.fillText(clockText, x + w / 2, y + h + 18);
  ctx.font = "13px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.textAlign = "left";
  ctx.fillText("EMBERFIELD STRIKERS", 14, y + h / 2 + 1);
  ctx.textAlign = "right";
  ctx.fillText(phase === "fulltime" ? "FULL TIME" : phase === "goal" ? "GOAL!" : "5-A-SIDE · 3:00",
    CANVAS_WIDTH - 14, y + h / 2 + 1);
}

export function drawTitleOverlay(ctx, time) {
  ctx.fillStyle = "rgba(6,18,10,0.62)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 64px system-ui, sans-serif";
  ctx.fillText("EMBERFIELD STRIKERS", CANVAS_WIDTH / 2, 250);
  ctx.font = "24px system-ui, sans-serif";
  ctx.fillStyle = "#fdba74";
  ctx.fillText("Ember Foxes  vs  Harbor Gulls  ·  5-a-side  ·  3 minutes", CANVAS_WIDTH / 2, 300);
  ctx.fillStyle = "#ffffff";
  ctx.font = "20px system-ui, sans-serif";
  ctx.fillText("You are the Foxes striker in the ring. Win the ball, shape the move, finish it.",
    CANVAS_WIDTH / 2, 350);
  const pulse = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.font = "bold 26px system-ui, sans-serif";
  ctx.fillStyle = "#fde047";
  ctx.fillText("Press ENTER or click to kick off", CANVAS_WIDTH / 2, 430);
  ctx.globalAlpha = 1;
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillText("WASD / Arrows move · Space shoot · X pass · Shift sprint · P pause · M mute",
    CANVAS_WIDTH / 2, 470);
}

export function drawGoalBanner(ctx, scorerName, score) {
  ctx.fillStyle = "rgba(6,18,10,0.45)";
  ctx.fillRect(0, 250, CANVAS_WIDTH, 130);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fde047";
  ctx.font = "bold 72px system-ui, sans-serif";
  ctx.fillText("GOAL!", CANVAS_WIDTH / 2, 310);
  ctx.fillStyle = "#ffffff";
  ctx.font = "26px system-ui, sans-serif";
  ctx.fillText(`${scorerName} scores — ${score.foxes} : ${score.gulls}`, CANVAS_WIDTH / 2, 352);
}

export function drawFullTimeOverlay(ctx, score) {
  ctx.fillStyle = "rgba(6,18,10,0.72)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = "center";
  const winner = score.foxes > score.gulls
    ? "EMBER FOXES WIN"
    : score.gulls > score.foxes ? "HARBOR GULLS WIN" : "IT'S A DRAW";
  ctx.fillStyle = "#fde047";
  ctx.font = "bold 56px system-ui, sans-serif";
  ctx.fillText("FULL TIME", CANVAS_WIDTH / 2, 280);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 40px system-ui, sans-serif";
  ctx.fillText(winner, CANVAS_WIDTH / 2, 340);
  ctx.font = "30px system-ui, sans-serif";
  ctx.fillText(`Ember Foxes ${score.foxes}  –  ${score.gulls} Harbor Gulls`, CANVAS_WIDTH / 2, 395);
  ctx.font = "20px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText("Press R to play again", CANVAS_WIDTH / 2, 450);
}

export function drawPausedOverlay(ctx) {
  ctx.fillStyle = "rgba(6,18,10,0.55)";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 48px system-ui, sans-serif";
  ctx.fillText("PAUSED", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
  ctx.font = "20px system-ui, sans-serif";
  ctx.fillText("Press P to resume", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 44);
}
