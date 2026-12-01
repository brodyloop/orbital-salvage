'use strict';
/* ORBITAL SALVAGE — tuning and palette.
   One job: every number the game uses, in one place, so balance is a
   one-file change. Nothing here draws or moves; world.js does that. */

const CONFIG = {
  width: 1280,
  height: 800,

  /* The dead station's gravity well sits in the middle of the ring. */
  planet: { x: 640, y: 400, radius: 92, killRadius: 76, gravity: 6000000, maxPull: 520 },
  /* Beyond this distance from the well you are lost to the void. */
  ringOuter: 560,

  ship: {
    radius: 14,
    thrust: 300,        /* px/s^2 while a thrust key is held */
    drag: 0.22,         /* exponential velocity damping, per second */
    maxSpeed: 430,
    invulnerableAfterHit: 1.4, /* seconds of mercy after a hull breach */
  },

  grapple: {
    range: 340,         /* how far the hook can reach, px */
    speed: 950,         /* hook travel, px/s */
    reelSpeed: 560,     /* salvage pulled back toward the ship, px/s */
    cooldown: 0.3,      /* seconds between shots */
  },

  /* Depth pays: the closer to the well, the rarer the salvage. */
  zones: [
    { name: 'DEEP CORE',  maxDist: 250, tier: 'EPIC',   value: 50, color: '#ff4fd8' },
    { name: 'INNER RING', maxDist: 400, tier: 'RARE',   value: 25, color: '#39d5ff' },
    { name: 'OUTER RING', maxDist: 1e9, tier: 'COMMON', value: 10, color: '#7dff6a' },
  ],

  run: {
    salvagePerRun: 8,   /* collect this many to complete a salvage run */
    runBonus: 250,      /* credits for completing a run */
    baseMines: 5,       /* +2 per run */
    minesPerRun: 2,
    baseShrapnel: 6,    /* +2 per run */
    shrapnelPerRun: 2,
    baseSalvage: 12,    /* pods drifting in the ring at once */
  },

  streakWindow: 6,      /* seconds between grabs to keep the streak alive */
  streakCap: 3,         /* highest score multiplier the streak pays */

  hull: 3,              /* hull lives per game */

  colors: {
    bg: '#03040a',
    star: '#cfe4ff',
    planet: '#b8452e',
    planetGlow: '#ff7a3c',
    station: '#8a93a6',
    ship: '#ffe45e',
    shipTrim: '#ffffff',
    grappleLine: '#ffe45e',
    mine: '#ff2e4d',
    shrapnel: '#ff9a3c',
    hud: '#eaf6ff',
    hudDim: '#7d8aa5',
    danger: '#ff2e4d',
    good: '#7dff6a',
  },
};
