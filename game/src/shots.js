'use strict';
/* ORBITAL SALVAGE — screenshot scenes.
   One job: stage a deterministic frame for each screenshot the entry
   hands in, from the URL query: ?shot=start|play|deep|end&seed=N.
   The scenes run the real game code (same world, same renderer), only
   the starting conditions are scripted, so the shots are true renders. */

function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || 7);
  const world = game.world;
  const P = CONFIG.planet;

  /* Drive the world a fixed number of steps with a scripted pilot, so
     the debris has spread and the tug is mid-flight, not frozen at spawn. */
  function simulate(steps, pilot) {
    for (let i = 0; i < steps; i++) {
      const thrust = pilot ? pilot(i, world) : null;
      game.sim.update(0.016, thrust, null);
      if (i === 90 && pilot && pilot.grappleAt === 90) {
        const pod = world.salvage[0];
        if (pod) game.sim.fireGrapple(pod.x, pod.y);
      }
    }
  }

  if (shot === 'start') {
    game.state = 'title';
    return true;
  }

  if (shot === 'play') {
    game.state = 'playing';
    const pilot = (i) => {
      /* Chase the nearest pod: thrust toward it, grapple once mid-flight. */
      let best = null;
      let bd = Infinity;
      for (const pod of world.salvage) {
        const d = Math.hypot(pod.x - world.ship.x, pod.y - world.ship.y);
        if (d < bd) { bd = d; best = pod; }
      }
      if (!best) return null;
      const dx = best.x - world.ship.x;
      const dy = best.y - world.ship.y;
      const d = Math.hypot(dx, dy) || 1;
      return { x: dx / d, y: dy / d };
    };
    pilot.grappleAt = 90;
    simulate(150, pilot);
    /* Stage the frame: tug in clear space, hook mid-flight to a pod.
       (The scripted pilot may have died mid-sim; revive for the shot.) */
    world.dead = false;
    world.deathReason = '';
    const s = world.ship;
    s.x = 430;
    s.y = 320;
    s.vx = 70;
    s.vy = -25;
    let pod = null;
    let bd = Infinity;
    for (const p of world.salvage) {
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < bd) { bd = d; pod = p; }
    }
    if (pod) {
      pod.x = s.x + 190;
      pod.y = s.y - 70;
      pod.vx = 0;
      pod.vy = 0;
      s.angle = Math.atan2(pod.y - s.y, pod.x - s.x);
      game.sim.fireGrapple(pod.x, pod.y);
    }
    simulate(10, null);
    /* Exact HUD numbers, no damage flash, no banner over the centre. */
    world.credits = 1250;
    world.run = 2;
    world.collectedThisRun = 5;
    world.streak = 2;
    world.streakTimer = 4;
    world.hull = 3;
    world.flash = 0;
    world.shake = 0;
    world.invulnerable = 0;
    world.banner = null;
    return true;
  }

  if (shot === 'deep') {
    game.state = 'playing';
    simulate(60, null);
    /* Stage the frame: tug in the deep core, hook mid-flight to an EPIC pod.
       (Revive in case the drift killed the tug mid-sim.) */
    world.dead = false;
    world.deathReason = '';
    const s = world.ship;
    s.x = P.x + 150;
    s.y = P.y - 130;
    s.vx = 40;
    s.vy = 25;
    const epic = world.salvage.find((p) => p.zone.tier === 'EPIC') || world.salvage[0];
    if (epic) {
      epic.x = P.x + 300;
      epic.y = P.y - 200;
      epic.vx = 0;
      epic.vy = 0;
      s.angle = Math.atan2(epic.y - s.y, epic.x - s.x);
      game.sim.fireGrapple(epic.x, epic.y);
    }
    /* Keep mines readable but off the tug for this frame. */
    for (const m of world.mines) {
      if (Math.hypot(m.x - s.x, m.y - s.y) < 90) {
        m.x = P.x + 320;
        m.y = P.y + 180;
        m.vx = 0;
        m.vy = 0;
      }
    }
    simulate(8, null);
    /* Exact HUD numbers, no damage flash, no banner over the centre. */
    world.credits = 2310;
    world.run = 3;
    world.collectedThisRun = 6;
    world.streak = 3;
    world.streakTimer = 5;
    world.hull = 2;
    world.flash = 0;
    world.shake = 0;
    world.invulnerable = 0;
    world.banner = null;
    return true;
  }

  if (shot === 'end') {
    game.state = 'gameover';
    world.credits = 1840;
    world.run = 3;
    world.collectedThisRun = 4;
    world.hull = 0;
    world.dead = true;
    world.deathReason = 'HULL BREACH — MINE';
    world.time = 3;
    /* A wreck field: burst particles where the tug died. */
    for (let i = 0; i < 24; i++) {
      const a = game.world.rng.angle();
      const sp = game.world.rng.range(20, 160);
      world.particles.push({
        x: P.x + 320, y: P.y - 120,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.6, maxLife: 0.6,
        color: i % 2 ? '#ffe45e' : '#ff2e4d', size: 2.5,
      });
    }
    return true;
  }

  return false;
}
