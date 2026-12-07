// Emberfield Strikers — shared tuning and team definitions.
// One place for every number the other modules agree on.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const PITCH = {
  left: 110,
  top: 110,
  right: 1170,
  bottom: 610,
};

export const GOAL = {
  halfHeight: 62,
  depth: 26,
};

export const MATCH_SECONDS = 180;

export const TEAMS = {
  foxes: {
    id: "foxes",
    name: "Ember Foxes",
    short: "FOX",
    kit: "#f97316",
    trim: "#fff7ed",
    attackDir: 1,
  },
  gulls: {
    id: "gulls",
    name: "Harbor Gulls",
    short: "GUL",
    kit: "#0ea5a4",
    trim: "#ecfeff",
    attackDir: -1,
  },
};

export const PLAYER_RADIUS = 15;
export const BALL_RADIUS = 11;

export const SPEEDS = {
  walk: 205,
  sprint: 315,
  ballFriction: 0.985,
  ballStop: 12,
  passSpeed: 520,
  shotSpeed: 760,
  keeperSpeed: 235,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 34,
  regen: 17,
  tiredBelow: 25,
};

export const AI = {
  pressRadius: 170,
  supportDistance: 150,
  keeperLine: 46,
  reactionEvery: 0.12,
};

export const SHOT_PRESETS = {
  title: { phase: "title", foxes: 0, gulls: 0, clock: 180 },
  kickoff: { phase: "kickoff", foxes: 0, gulls: 0, clock: 180 },
  play: { phase: "play", foxes: 1, gulls: 0, clock: 96 },
  goal: { phase: "goal", foxes: 2, gulls: 1, clock: 29, scorer: "foxes" },
  fulltime: { phase: "fulltime", foxes: 3, gulls: 2, clock: 0 },
};

export const CROWD_ROWS = 3;
export const CROWD_PER_ROW = 64;
