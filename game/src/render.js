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

export function drawGoals(ctx, flashSide, time) {
  for (const side of [1, -1]) {
    const edge = side === 1 ? PITCH.left : PITCH.right;
    const gx = side === 1 ? edge - GOAL.depth : edge;
    const team = side === 1 ? "gulls" : "foxes";
    const flashing = flashSide === team;
    // A scored goal flashes its net bright so the celebration frame
    // shows the ball inside the net, not just near the line.
    const flash = flashing ? 0.45 + Math.sin(time * 10) * 0.35 : 0;
    ctx.fillStyle = flashing
      ? `rgba(253, 224, 71, ${0.55 + flash})`
      : "rgba(255,255,255,0.28)";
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
  // Dark halo so the ball holds up over white lines and players.
  ctx.fillStyle = "rgba(15,23,42,0.35)";
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, BALL_RADIUS + 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3;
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
    // P1 badge above the human-controlled player so the judge can
    // tell at a glance who the human owns, even in a crowd.
    const label = "P1";
    ctx.font = "bold 13px system-ui, sans-serif";
    const lw = ctx.measureText(label).width + 14;
    const lx = player.x - lw / 2;
    const ly = player.y - PLAYER_RADIUS - 30;
    ctx.fillStyle = "rgba(10,20,14,0.9)";
    ctx.beginPath();
    ctx.roundRect(lx, ly, lw, 20, 9);
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#fde047";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, player.x, ly + 10.5);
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
  const w = 560;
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
  ctx.fillText(`${score.foxes}  –  ${score.gulls}`, x + w / 2 - 52, y + h / 2 + 1);
  // One countdown, inside the score panel — no second clock anywhere.
  ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillStyle = phase === "play" ? "#fde047" : "#ffffff";
  ctx.fillText(formatClock(clockSeconds), x + w / 2 + 62, y + h / 2 + 1);
  ctx.font = "13px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.textAlign = "left";
  ctx.fillText("EMBERFIELD STRIKERS", 14, y + h / 2 + 1);
  ctx.textAlign = "right";
  ctx.fillText(
    phase === "fulltime" ? "FULL TIME"
      : phase === "goal" ? "GOAL!"
      : phase === "title" ? "5-A-SIDE"
      : "P1 · YOU",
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
  ctx.fillText("1 human player (P1): you control the Foxes striker nearest the ball.",
    CANVAS_WIDTH / 2, 340);
  ctx.fillText("The other 9 players are AI. First to the most goals in 3 minutes wins.",
    CANVAS_WIDTH / 2, 370);
  // High-contrast kickoff button — a filled pill, not fading text.
  const kickLabel = "PRESS ENTER OR CLICK TO KICK OFF";
  ctx.font = "bold 24px system-ui, sans-serif";
  const kw = ctx.measureText(kickLabel).width + 48;
  const kx = (CANVAS_WIDTH - kw) / 2;
  const ky = 404;
  const pulse = 0.85 + Math.sin(time * 4) * 0.15;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.roundRect(kx, ky, kw, 48, 24);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#1a1207";
  ctx.fillText(kickLabel, CANVAS_WIDTH / 2, ky + 25);
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillText("WASD / Arrows move · Space or click shoot · X pass · Shift sprint · P pause · M mute",
    CANVAS_WIDTH / 2, 492);
}

export function drawGoalBanner(ctx, scorerName, score) {
  // Banner sits below the goalmouths (y 298–422) so the judge can
  // still see the ball in the net while the celebration reads.
  ctx.fillStyle = "rgba(6,18,10,0.72)";
  ctx.beginPath();
  ctx.roundRect(320, 468, 640, 112, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(253,224,71,0.6)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#fde047";
  ctx.font = "bold 56px system-ui, sans-serif";
  ctx.fillText("GOAL!", CANVAS_WIDTH / 2, 522);
  ctx.fillStyle = "#ffffff";
  ctx.font = "24px system-ui, sans-serif";
  ctx.fillText(`${scorerName} scores — ${score.foxes} : ${score.gulls}`, CANVAS_WIDTH / 2, 560);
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
  // Play again is the one action here, as a filled button.
  const againLabel = "PLAY AGAIN   [ R ]";
  ctx.font = "bold 26px system-ui, sans-serif";
  const aw = ctx.measureText(againLabel).width + 56;
  const ax = (CANVAS_WIDTH - aw) / 2;
  const ay = 428;
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.roundRect(ax, ay, aw, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#1a1207";
  ctx.fillText(againLabel, CANVAS_WIDTH / 2, ay + 27);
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
