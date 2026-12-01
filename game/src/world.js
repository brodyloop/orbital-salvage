'use strict';
/* ORBITAL SALVAGE — the world: ship, debris, salvage, mines, shrapnel.
   One job: the simulation. It knows nothing about drawing or keys;
   update() takes a thrust vector and a grapple request and advances
   the world one step. render.js reads this state to draw it. */

function zoneFor(dist) {
  for (const z of CONFIG.zones) if (dist <= z.maxDist) return z;
  return CONFIG.zones[CONFIG.zones.length - 1];
}

function distFromWell(x, y) {
  return Math.hypot(x - CONFIG.planet.x, y - CONFIG.planet.y);
}

function makeWorld(seed) {
  const rng = makeRng(seed);
  const W = CONFIG.width;
  const H = CONFIG.height;
  const P = CONFIG.planet;

  const world = {
    seed,
    rng,
    time: 0,
    run: 1,
    credits: 0,
    collectedThisRun: 0,
    streak: 0,
    streakTimer: 0,
    hull: CONFIG.hull,
    ship: null,
    salvage: [],
    mines: [],
    shrapnel: [],
    particles: [],
    grapple: null, /* {x,y,tx,ty,target,state:'fly'|'reel'|'return',...} */
    grappleCooldown: 0,
    invulnerable: 0,
    shake: 0,
    flash: 0,
    banner: null, /* {text, sub, until} */
    dead: false,
    deathReason: '',
    stars: [],
  };

  /* Starfield: fixed by seed, three parallax layers. */
  for (let i = 0; i < 170; i++) {
    world.stars.push({
      x: rng.range(0, W), y: rng.range(0, H),
      r: rng.range(0.5, 1.9), layer: rng.pick([0.15, 0.35, 0.6]),
      tw: rng.range(0, Math.PI * 2),
    });
  }

  function ringPoint(minDist, maxDist) {
    const a = rng.angle();
    const d = rng.range(minDist, maxDist);
    return { x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, angle: a, dist: d };
  }

  function spawnSalvage() {
    const p = ringPoint(P.radius + 55, CONFIG.ringOuter - 25);
    const zone = zoneFor(p.dist);
    /* Slow orbital drift: tangential velocity, a little faster deeper in. */
    const speed = rng.range(14, 34) * (1.6 - p.dist / CONFIG.ringOuter);
    const dir = rng.pick([1, -1]);
    world.salvage.push({
      x: p.x, y: p.y,
      vx: -Math.sin(p.angle) * speed * dir,
      vy: Math.cos(p.angle) * speed * dir,
      radius: zone.tier === 'EPIC' ? 13 : zone.tier === 'RARE' ? 11 : 9,
      zone, spin: rng.range(-0.6, 0.6), rot: rng.angle(),
      bob: rng.range(0, Math.PI * 2),
    });
  }

  function spawnMine() {
    const p = ringPoint(P.radius + 40, CONFIG.ringOuter - 40);
    world.mines.push({
      x: p.x, y: p.y,
      vx: rng.range(-9, 9), vy: rng.range(-9, 9),
      radius: 16, pulse: rng.range(0, Math.PI * 2),
    });
  }

  function spawnShrapnel() {
    const p = ringPoint(P.radius + 60, CONFIG.ringOuter - 20);
    const a = rng.angle();
    const speed = rng.range(70, 150);
    world.shrapnel.push({
      x: p.x, y: p.y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      radius: rng.range(5, 8), rot: rng.angle(), spin: rng.range(-4, 4),
    });
  }

  function resetShip() {
    world.ship = {
      x: P.x, y: P.y - CONFIG.ringOuter + 70,
      vx: 60, vy: 0, angle: -Math.PI / 2,
      radius: CONFIG.ship.radius, thrusting: false,
    };
  }

  function fillField() {
    world.salvage = [];
    world.mines = [];
    world.shrapnel = [];
    for (let i = 0; i < CONFIG.run.baseSalvage; i++) spawnSalvage();
    const mines = CONFIG.run.baseMines + (world.run - 1) * CONFIG.run.minesPerRun;
    const shards = CONFIG.run.baseShrapnel + (world.run - 1) * CONFIG.run.shrapnelPerRun;
    for (let i = 0; i < mines; i++) spawnMine();
    for (let i = 0; i < shards; i++) spawnShrapnel();
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rng.angle();
      const s = rng.range(speed * 0.3, speed);
      world.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: rng.range(0.35, 0.8), maxLife: 0.8, color, size: rng.range(1.5, 3.5),
      });
    }
  }

  function die(reason) {
    if (world.dead) return;
    world.dead = true;
    world.deathReason = reason;
    world.shake = 14;
    world.flash = 0.7;
    burst(world.ship.x, world.ship.y, '#ffe45e', 46, 320);
    burst(world.ship.x, world.ship.y, '#ff2e4d', 30, 220);
  }

  function damage(kind) {
    if (world.invulnerable > 0 || world.dead) return;
    world.hull -= 1;
    world.invulnerable = CONFIG.ship.invulnerableAfterHit;
    world.shake = 10;
    world.flash = 0.45;
    world.streak = 0;
    world.streakTimer = 0;
    burst(world.ship.x, world.ship.y, '#ff2e4d', 26, 260);
    if (world.hull <= 0) {
      die(kind === 'mine' ? 'HULL BREACH — MINE' : 'HULL BREACH — SHRAPNEL');
    }
  }

  function collect(pod) {
    world.streak = world.streakTimer > 0 ? world.streak + 1 : 1;
    world.streakTimer = CONFIG.streakWindow;
    const mult = Math.min(world.streak, CONFIG.streakCap);
    const gained = pod.zone.value * mult;
    world.credits += gained;
    world.collectedThisRun += 1;
    burst(pod.x, pod.y, pod.zone.color, 18, 180);
    if (world.collectedThisRun >= CONFIG.run.salvagePerRun) {
      world.credits += CONFIG.run.runBonus;
      world.banner = {
        text: 'RUN ' + world.run + ' COMPLETE',
        sub: '+' + CONFIG.run.runBonus + ' CR RUN BONUS — DEEPER RING, DENSER MINES',
        until: world.time + 2.6,
      };
      world.run += 1;
      world.collectedThisRun = 0;
      const keepMines = world.mines.length;
      const keepShards = world.shrapnel.length;
      world.mines = world.mines.slice(0, keepMines);
      world.shrapnel = world.shrapnel.slice(0, keepShards);
      for (let i = 0; i < 2; i++) spawnMine();
      for (let i = 0; i < 2; i++) spawnShrapnel();
      for (let i = 0; i < 4; i++) spawnSalvage();
    }
    return gained;
  }

  function fireGrapple(targetX, targetY) {
    if (world.grapple || world.grappleCooldown > 0 || world.dead) return false;
    const s = world.ship;
    const dx = targetX - s.x;
    const dy = targetY - s.y;
    const d = Math.hypot(dx, dy);
    if (d < 1) return false;
    /* Aim at the mouse, but snap to the nearest salvage near that line. */
    let best = null;
    let bestScore = Infinity;
    for (const pod of world.salvage) {
      const pd = Math.hypot(pod.x - s.x, pod.y - s.y);
      if (pd > CONFIG.grapple.range) continue;
      const aim = Math.hypot(pod.x - targetX, pod.y - targetY);
      const score = aim + pd * 0.15;
      if (score < bestScore) { bestScore = score; best = pod; }
    }
    const tx = best ? best.x : s.x + (dx / d) * CONFIG.grapple.range;
    const ty = best ? best.y : s.y + (dy / d) * CONFIG.grapple.range;
    world.grapple = { x: s.x, y: s.y, tx, ty, target: best, state: 'fly' };
    world.grappleCooldown = CONFIG.grapple.cooldown;
    return true;
  }

  function update(dt, thrust, grappleAim) {
    if (world.dead) {
      world.time += dt;
      updateParticles(dt);
      return;
    }
    world.time += dt;
    if (world.invulnerable > 0) world.invulnerable -= dt;
    if (world.grappleCooldown > 0) world.grappleCooldown -= dt;
    if (world.streakTimer > 0) {
      world.streakTimer -= dt;
      if (world.streakTimer <= 0) world.streak = 0;
    }
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
    if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.8);

    const s = world.ship;

    /* Gravity: the well pulls everything toward the dead station. */
    const dx = P.x - s.x;
    const dy = P.y - s.y;
    const d = Math.max(30, Math.hypot(dx, dy));
    const pull = Math.min(CONFIG.planet.gravity / (d * d), CONFIG.planet.maxPull);
    s.vx += (dx / d) * pull * dt;
    s.vy += (dy / d) * pull * dt;

    /* Thrust. */
    s.thrusting = !!thrust;
    if (thrust) {
      s.vx += thrust.x * CONFIG.ship.thrust * dt;
      s.vy += thrust.y * CONFIG.ship.thrust * dt;
      s.angle = Math.atan2(thrust.y, thrust.x);
      if (Math.random() < 0.6) {
        world.particles.push({
          x: s.x - Math.cos(s.angle) * 16, y: s.y - Math.sin(s.angle) * 16,
          vx: -Math.cos(s.angle) * 90 + (Math.random() - 0.5) * 30,
          vy: -Math.sin(s.angle) * 90 + (Math.random() - 0.5) * 30,
          life: 0.3, maxLife: 0.3, color: '#ffb03c', size: 2.2,
        });
      }
    }

    /* Drag + speed cap. */
    const damp = Math.exp(-CONFIG.ship.drag * dt);
    s.vx *= damp;
    s.vy *= damp;
    const sp = Math.hypot(s.vx, s.vy);
    if (sp > CONFIG.ship.maxSpeed) {
      s.vx = (s.vx / sp) * CONFIG.ship.maxSpeed;
      s.vy = (s.vy / sp) * CONFIG.ship.maxSpeed;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    /* The well swallows you; the void loses you. */
    const wellDist = distFromWell(s.x, s.y);
    if (wellDist < CONFIG.planet.killRadius) { die('PULLED INTO THE WELL'); return; }
    if (wellDist > CONFIG.ringOuter + 40) { die('LOST TO THE VOID'); return; }

    updateGrapple(dt);
    updateSalvage(dt);
    updateMines(dt);
    updateShrapnel(dt);
    updateParticles(dt);

    /* Touching a pod scoops it up; touching a mine or shard breaches the hull. */
    for (let i = world.salvage.length - 1; i >= 0; i--) {
      const pod = world.salvage[i];
      if (Math.hypot(pod.x - s.x, pod.y - s.y) < s.radius + pod.radius + 4) {
        world.salvage.splice(i, 1);
        collect(pod);
        world.onCollect && world.onCollect(pod);
        spawnSalvage();
      }
    }
    if (world.invulnerable <= 0) {
      for (const m of world.mines) {
        if (Math.hypot(m.x - s.x, m.y - s.y) < s.radius + m.radius - 4) {
          damage('mine');
          world.onHit && world.onHit('mine');
          break;
        }
      }
      if (!world.dead) {
        for (const sh of world.shrapnel) {
          if (Math.hypot(sh.x - s.x, sh.y - s.y) < s.radius + sh.radius - 3) {
            damage('shrapnel');
            world.onHit && world.onHit('shrapnel');
            break;
          }
        }
      }
    }
  }

  function updateGrapple(dt) {
    const g = world.grapple;
    if (!g) return;
    const s = world.ship;
    if (g.state === 'fly') {
      const dx = g.tx - g.x;
      const dy = g.ty - g.y;
      const d = Math.hypot(dx, dy);
      const step = CONFIG.grapple.speed * dt;
      if (d <= step) {
        g.x = g.tx;
        g.y = g.ty;
        if (g.target && world.salvage.includes(g.target)) {
          g.state = 'reel';
          world.onLatch && world.onLatch();
        } else {
          g.state = 'return';
        }
      } else {
        g.x += (dx / d) * step;
        g.y += (dy / d) * step;
      }
      /* The hook snags a pod it flies past. */
      if (g.state === 'fly') {
        for (const pod of world.salvage) {
          if (Math.hypot(pod.x - g.x, pod.y - g.y) < pod.radius + 8) {
            g.target = pod;
            g.state = 'reel';
            world.onLatch && world.onLatch();
            break;
          }
        }
      }
    } else if (g.state === 'reel' && g.target) {
      const pod = g.target;
      const dx = s.x - pod.x;
      const dy = s.y - pod.y;
      const d = Math.hypot(dx, dy);
      const step = CONFIG.grapple.reelSpeed * dt;
      if (d <= step + s.radius) {
        const idx = world.salvage.indexOf(pod);
        if (idx >= 0) world.salvage.splice(idx, 1);
        collect(pod);
        world.onCollect && world.onCollect(pod);
        spawnSalvage();
        world.grapple = null;
      } else {
        pod.x += (dx / d) * step;
        pod.y += (dy / d) * step;
        pod.vx = 0;
        pod.vy = 0;
        g.x = pod.x;
        g.y = pod.y;
      }
    } else {
      /* Return: the hook flies back to the tug. */
      const dx = s.x - g.x;
      const dy = s.y - g.y;
      const d = Math.hypot(dx, dy);
      const step = CONFIG.grapple.speed * 1.4 * dt;
      if (d <= step) world.grapple = null;
      else {
        g.x += (dx / d) * step;
        g.y += (dy / d) * step;
      }
    }
  }

  function updateSalvage(dt) {
    for (const pod of world.salvage) {
      pod.x += pod.vx * dt;
      pod.y += pod.vy * dt;
      pod.rot += pod.spin * dt;
      pod.bob += dt * 2;
      /* Salvage drifts, but the ring keeps it: nudge strays back inside. */
      const d = distFromWell(pod.x, pod.y);
      if (d > CONFIG.ringOuter - 10 || d < CONFIG.planet.radius + 30) {
        const a = Math.atan2(pod.y - P.y, pod.x - P.x);
        const nd = Math.min(Math.max(d, CONFIG.planet.radius + 40), CONFIG.ringOuter - 20);
        pod.x = P.x + Math.cos(a) * nd;
        pod.y = P.y + Math.sin(a) * nd;
        pod.vx *= -0.4;
        pod.vy *= -0.4;
      }
    }
  }

  function updateMines(dt) {
    for (const m of world.mines) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.pulse += dt * 3;
      const d = distFromWell(m.x, m.y);
      if (d > CONFIG.ringOuter - 10 || d < CONFIG.planet.radius + 25) {
        m.vx *= -1;
        m.vy *= -1;
      }
    }
  }

  function updateShrapnel(dt) {
    for (const sh of world.shrapnel) {
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.rot += sh.spin * dt;
      const d = distFromWell(sh.x, sh.y);
      if (d > CONFIG.ringOuter + 30 || d < CONFIG.planet.radius + 10) {
        /* A shard that leaves the ring comes back on the far side. */
        const a = Math.atan2(sh.y - P.y, sh.x - P.x) + Math.PI;
        const nd = CONFIG.ringOuter - 60;
        sh.x = P.x + Math.cos(a) * nd;
        sh.y = P.y + Math.sin(a) * nd;
      }
    }
  }

  function updateParticles(dt) {
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const p = world.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) world.particles.splice(i, 1);
    }
  }

  resetShip();
  fillField();

  return {
    world,
    update,
    fireGrapple,
    resetShip,
    zoneForShip() { return zoneFor(distFromWell(world.ship.x, world.ship.y)); },
  };
}
