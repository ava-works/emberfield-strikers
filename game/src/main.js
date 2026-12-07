// Emberfield Strikers — match loop and game state.
// Title -> kickoff -> play -> goal -> kickoff ... -> full time.
// The human plays the Foxes striker nearest the ball; the Gulls
// and the rest of both sides are driven by ai.js.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, PITCH, GOAL, MATCH_SECONDS, TEAMS,
  SPEEDS, SHOT_PRESETS,
} from "./config.js";
import { Input } from "./input.js";
import { SoundBank } from "./audio.js";
import {
  stepBall, kickBall, ballOwner, separatePlayers, trapBallToPlayer,
  movePlayer,
} from "./physics.js";
import {
  makeSquad, updateKeeper, updateOutfielder, pickControlledPlayer,
  choosePassTarget, chooseShotTarget,
} from "./ai.js";
import {
  drawCrowd, drawPitch, drawGoals, drawBall, drawPlayer, drawConfetti,
  drawScoreboard, drawTitleOverlay, drawGoalBanner, drawFullTimeOverlay,
  drawPausedOverlay,
} from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = new Input(canvas);
const sounds = new SoundBank();

const params = new URLSearchParams(window.location.search);
const shotName = params.get("shot");

const state = {
  phase: "title",
  score: { foxes: 0, gulls: 0 },
  clock: MATCH_SECONDS,
  goalTimer: 0,
  scorer: null,
  excitement: 0.15,
  time: 0,
  paused: false,
  confetti: [],
  kickoffTeam: "foxes",
};

const ball = { x: 640, y: 360, vx: 0, vy: 0, spin: 0, airTime: 0, lastTouch: null };
const foxes = makeSquad(TEAMS.foxes, true);
const gulls = makeSquad(TEAMS.gulls, false);
const allPlayers = [...foxes, ...gulls];
let controlled = pickControlledPlayer(foxes, ball);

function resetPositions(kickoffTeam) {
  const centerX = (PITCH.left + PITCH.right) / 2;
  const centerY = (PITCH.top + PITCH.bottom) / 2;
  for (const player of allPlayers) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.stamina = 100;
    player.moving = false;
  }
  // Kickoff shape: the taker stands beside the ball at the spot.
  const taker = (kickoffTeam === "foxes" ? foxes : gulls)
    .find((p) => p.role === "forward");
  taker.x = centerX + (kickoffTeam === "foxes" ? -28 : 28);
  taker.y = centerY;
  ball.x = centerX;
  ball.y = centerY;
  ball.vx = 0;
  ball.vy = 0;
  ball.airTime = 0;
  ball.lastTouch = taker;
  controlled = pickControlledPlayer(foxes, ball);
}

function spawnConfetti() {
  const colors = ["#f97316", "#0ea5a4", "#facc15", "#ffffff", "#f472b6"];
  state.confetti = [];
  for (let i = 0; i < 160; i++) {
    state.confetti.push({
      x: 320 + Math.random() * 640,
      y: 60 + Math.random() * 160,
      vy: 60 + Math.random() * 140,
      vx: (Math.random() - 0.5) * 60,
      rot: Math.random() * Math.PI,
      color: colors[i % colors.length],
    });
  }
}

function onGoal(scoringTeam) {
  state.score[scoringTeam] += 1;
  state.phase = "goal";
  state.goalTimer = 2.8;
  state.scorer = scoringTeam;
  state.excitement = 1;
  state.kickoffTeam = scoringTeam === "foxes" ? "gulls" : "foxes";
  spawnConfetti();
  sounds.goalCheer();
  sounds.whistle(1);
}

function humanShoot() {
  if (!controlled) return;
  const target = input.mouse.down || input.clicked
    ? { x: input.mouse.x, y: input.mouse.y }
    : chooseShotTarget(controlled);
  // A click aims the shot; Space shoots for the far corner.
  kickBall(ball, controlled.x, controlled.y, target.x, target.y, SPEEDS.shotSpeed);
  ball.lastTouch = controlled;
  sounds.kick(1);
}

function humanPass() {
  if (!controlled) return;
  const target = choosePassTarget(controlled, foxes, ball);
  if (!target) return;
  kickBall(ball, controlled.x, controlled.y, target.x, target.y, SPEEDS.passSpeed);
  ball.lastTouch = controlled;
  sounds.pass();
}

function aiTakeShot(player) {
  const target = chooseShotTarget(player);
  kickBall(ball, player.x, player.y, target.x, target.y, SPEEDS.shotSpeed * 0.92);
  ball.lastTouch = player;
  sounds.kick(0.9);
}

function aiTakePass(player) {
  const target = choosePassTarget(player, gulls, ball);
  if (!target) return;
  kickBall(ball, player.x, player.y, target.x, target.y, SPEEDS.passSpeed);
  ball.lastTouch = player;
  sounds.pass();
}

function updatePlay(dt) {
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    state.phase = "fulltime";
    sounds.whistle(3);
    state.excitement = 0.6;
    return;
  }
  const owner = ballOwner(ball, allPlayers);
  const ballSpeed = Math.hypot(ball.vx, ball.vy);

  // The human drives the Foxes outfielder nearest the ball.
  const nextControlled = pickControlledPlayer(foxes, ball);
  if (nextControlled !== controlled) {
    if (controlled) controlled.controlled = false;
    controlled = nextControlled;
    controlled.controlled = true;
  }
  const move = input.moveVector();
  movePlayer(controlled, move.x, move.y, dt, input.sprinting());
  if (owner === controlled && ballSpeed < 60) {
    trapBallToPlayer(ball, controlled);
    if (input.wasPressed(" ", "spacebar") || input.clicked) humanShoot();
    else if (input.wasPressed("x")) humanPass();
  }

  // Everyone else plays their role.
  for (const player of allPlayers) {
    if (player === controlled) continue;
    player.thinkTimer -= dt;
    if (player.role === "keeper") {
      updateKeeper(player, ball, dt);
    } else if (player.team === "gulls" && owner === player && ballSpeed < 60) {
      // A Gull with the ball: shoot close in, pass otherwise.
      const goalX = PITCH.left;
      const distToGoal = Math.hypot(ball.x - goalX, ball.y - 360);
      if (distToGoal < 260 && Math.random() < 0.6) aiTakeShot(player);
      else if (player.thinkTimer <= 0) {
        player.thinkTimer = 0.5 + Math.random() * 0.8;
        aiTakePass(player);
      }
    } else {
      updateOutfielder(player, ball, owner === player, owner, dt);
    }
    if (player.team === "foxes") {
      player.stamina = Math.min(100, player.stamina + 17 * dt);
    }
  }

  const wall = stepBall(ball, dt);
  if (wall === "foxes" || wall === "gulls") {
    onGoal(wall);
    return;
  }
  if (wall === "wall") sounds.bounce();
  if (ball.airTime > 0) ball.airTime -= dt;
  separatePlayers(allPlayers);
  state.excitement += ((ballSpeed > 300 ? 0.55 : 0.15) - state.excitement) * dt * 2;
  sounds.setCrowdExcitement(state.excitement);
}

function update(dt) {
  state.time += dt;
  for (const piece of state.confetti) {
    piece.y += piece.vy * dt;
    piece.x += piece.vx * dt;
    piece.rot += dt * 4;
  }
  state.confetti = state.confetti.filter((p) => p.y < CANVAS_HEIGHT + 10);

  if (input.wasPressed("m")) sounds.toggleMute();
  if (input.wasPressed("p") && (state.phase === "play" || state.phase === "kickoff")) {
    state.paused = !state.paused;
  }
  if (state.paused) {
    input.endFrame();
    return;
  }
  if (input.anyKey || input.clicked) sounds.unlock();

  if (state.phase === "title") {
    if (input.wasPressed("enter") || input.clicked) {
      state.phase = "kickoff";
      state.clock = MATCH_SECONDS;
      resetPositions("foxes");
      sounds.whistle(1);
    }
  } else if (state.phase === "kickoff") {
    state.phase = "play";
  } else if (state.phase === "play") {
    updatePlay(dt);
  } else if (state.phase === "goal") {
    state.goalTimer -= dt;
    stepBall(ball, dt);
    if (state.goalTimer <= 0) {
      state.phase = "kickoff";
      resetPositions(state.kickoffTeam);
      state.excitement = 0.25;
    }
  } else if (state.phase === "fulltime") {
    if (input.wasPressed("r")) {
      state.score = { foxes: 0, gulls: 0 };
      state.clock = MATCH_SECONDS;
      state.phase = "kickoff";
      resetPositions("foxes");
      sounds.whistle(1);
    }
  }
  input.endFrame();
}

function render() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawCrowd(ctx, state.excitement, state.time);
  drawPitch(ctx);
  drawGoals(ctx, state.phase === "goal" ? state.scorer : null, state.time);
  const sorted = [...allPlayers].sort((a, b) => a.y - b.y);
  // The P1 ring and badge show only while a match is live — not on
  // the title or full-time screens, where they would be stale.
  const showControl = state.phase === "play" || state.phase === "kickoff"
    || state.phase === "goal";
  for (const player of sorted) {
    drawPlayer(ctx, player, player === controlled && showControl, state.time);
  }
  drawBall(ctx, ball);
  drawConfetti(ctx, state.confetti);
  drawScoreboard(ctx, state.score, state.clock, state.phase);
  syncHint(state.phase);
  if (state.phase === "title") drawTitleOverlay(ctx, state.time);
  else if (state.phase === "goal") drawGoalBanner(ctx, TEAMS[state.scorer].name, state.score);
  else if (state.phase === "fulltime") drawFullTimeOverlay(ctx, state.score);
  if (state.paused) drawPausedOverlay(ctx);
}

// The footer hint under the canvas shows only the controls for the
// screen in front of the player: no "Start: Enter" at full time,
// no replay key while a match is running.
const hintEl = document.getElementById("hint");
let lastHintPhase = "";
function syncHint(phase) {
  if (!hintEl || phase === lastHintPhase) return;
  lastHintPhase = phase;
  hintEl.textContent = phase === "title"
    ? "Start: Enter or click  ·  Move: WASD / Arrows  ·  Shoot: Space or click  ·  Pass: X  ·  Sprint: Shift  ·  Pause: P  ·  Mute: M"
    : phase === "fulltime"
      ? "Play again: press R"
      : "Move: WASD / Arrows  ·  Shoot: Space or click  ·  Pass: X  ·  Sprint: Shift  ·  Pause: P  ·  Mute: M";
}

// Staged states for the four screenshots, driven by ?shot=.
// Each one freezes a readable moment: title, kickoff, a pass in
// flight, a goal celebration, and the full-time whistle.
function applyShot(name) {
  const preset = SHOT_PRESETS[name];
  if (!preset) return;
  state.score = { foxes: preset.foxes, gulls: preset.gulls };
  state.clock = preset.clock;
  state.phase = preset.phase;
  state.time = 12.4;
  if (name === "title") {
    resetPositions("foxes");
    state.phase = "title";
    return;
  }
  if (name === "kickoff") {
    resetPositions("foxes");
    return;
  }
  if (name === "play") {
    resetPositions("foxes");
    state.phase = "play";
    const passer = foxes.find((p) => p.role === "forward");
    const receiver = foxes.find((p) => p.role === "defender");
    passer.x = 560;
    passer.y = 300;
    receiver.x = 830;
    receiver.y = 240;
    ball.x = 690;
    ball.y = 268;
    ball.vx = 420;
    ball.vy = -70;
    ball.airTime = 0.25;
    ball.lastTouch = passer;
    const hunter = gulls.find((p) => p.role === "forward");
    hunter.x = 700;
    hunter.y = 340;
    state.excitement = 0.55;
    return;
  }
  if (name === "goal") {
    resetPositions("foxes");
    state.phase = "goal";
    state.scorer = preset.scorer;
    state.goalTimer = 2.2;
    // Ball fully across the line and inside the net (goal depth 26),
    // so the still proves the goal rather than showing it short.
    ball.x = PITCH.right + 14;
    ball.y = 360;
    ball.vx = 0;
    ball.vy = 0;
    const scorer = foxes.find((p) => p.role === "forward");
    scorer.x = PITCH.right - 190;
    scorer.y = 330;
    state.excitement = 1;
    spawnConfetti();
    return;
  }
  if (name === "fulltime") {
    resetPositions("foxes");
    state.phase = "fulltime";
  }
}

resetPositions("foxes");
applyShot(shotName);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
