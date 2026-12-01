'use strict';
/* ORBITAL SALVAGE — drawing.
   One job: turn the world state into neon-on-black canvas frames:
   the ring, the well, the tug, the pods, the mines, the HUD, and the
   title / game-over screens. It never changes the world. */

function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = CONFIG.width;
  const H = CONFIG.height;
  const C = CONFIG.colors;
  const P = CONFIG.planet;

  function circle(x, y, r, fill, glow, glowColor) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (glow) {
      ctx.shadowBlur = glow;
      ctx.shadowColor = glowColor || fill;
    }
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  function drawStars(world) {
    for (const s of world.stars) {
      const a = 0.35 + 0.3 * Math.sin(world.time * 1.5 + s.tw);
      ctx.globalAlpha = a * (0.5 + s.layer);
      ctx.fillStyle = C.star;
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlanet(world) {
    /* The well: a molten dead station core with a debris ring. */
    const g = ctx.createRadialGradient(P.x, P.y, 10, P.x, P.y, P.radius + 90);
    g.addColorStop(0, 'rgba(255,122,60,0.55)');
    g.addColorStop(0.5, 'rgba(184,69,46,0.22)');
    g.addColorStop(1, 'rgba(184,69,46,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(P.x, P.y, P.radius + 90, 0, Math.PI * 2);
    ctx.fill();

    circle(P.x, P.y, P.radius, '#3d130c', 40, C.planetGlow);
    /* Cracks of light across the core. */
    ctx.strokeStyle = '#ff9a3c';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(P.x - 55, P.y - 30);
    ctx.lineTo(P.x - 10, P.y - 8);
    ctx.lineTo(P.x + 25, P.y - 35);
    ctx.lineTo(P.x + 60, P.y + 5);
    ctx.moveTo(P.x - 40, P.y + 45);
    ctx.lineTo(P.x + 5, P.y + 20);
    ctx.lineTo(P.x + 45, P.y + 55);
    ctx.stroke();
    ctx.globalAlpha = 1;

    /* The dead station: a broken ring of hull plates orbiting the core. */
    ctx.save();
    ctx.translate(P.x, P.y);
    ctx.rotate(world.time * 0.05);
    ctx.strokeStyle = C.station;
    ctx.lineWidth = 7;
    ctx.setLineDash([46, 26]);
    ctx.beginPath();
    ctx.arc(0, 0, P.radius + 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.fillStyle = C.hudDim;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DEAD STATION — GRAVITY WELL', P.x, P.y + P.radius + 58);
  }

  function drawRingBounds() {
    ctx.strokeStyle = 'rgba(125,138,165,0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 14]);
    ctx.beginPath();
    ctx.arc(P.x, P.y, CONFIG.ringOuter, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(125,138,165,0.8)';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VOID EDGE — DO NOT CROSS', P.x, P.y - CONFIG.ringOuter - 10);
  }

  function drawSalvage(world) {
    for (const pod of world.salvage) {
      const z = pod.zone;
      const bob = Math.sin(pod.bob) * 1.5;
      ctx.save();
      ctx.translate(pod.x, pod.y + bob);
      ctx.rotate(pod.rot);
      ctx.shadowBlur = 14;
      ctx.shadowColor = z.color;
      ctx.fillStyle = z.color;
      if (z.tier === 'EPIC') {
        /* Diamond core. */
        ctx.beginPath();
        ctx.moveTo(0, -pod.radius);
        ctx.lineTo(pod.radius, 0);
        ctx.lineTo(0, pod.radius);
        ctx.lineTo(-pod.radius, 0);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(0, -pod.radius * 0.45);
        ctx.lineTo(pod.radius * 0.45, 0);
        ctx.lineTo(0, pod.radius * 0.45);
        ctx.lineTo(-pod.radius * 0.45, 0);
        ctx.closePath();
        ctx.fill();
      } else if (z.tier === 'RARE') {
        /* Hex canister. */
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const px = Math.cos(a) * pod.radius;
          const py = Math.sin(a) * pod.radius;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#06222e';
        ctx.fillRect(-pod.radius * 0.45, -2, pod.radius * 0.9, 4);
      } else {
        /* Square crate. */
        ctx.fillRect(-pod.radius * 0.8, -pod.radius * 0.8, pod.radius * 1.6, pod.radius * 1.6);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#0a2a08';
        ctx.lineWidth = 2;
        ctx.strokeRect(-pod.radius * 0.8, -pod.radius * 0.8, pod.radius * 1.6, pod.radius * 1.6);
      }
      ctx.restore();
      /* Value tag, so the risk-reward is readable at a glance. */
      ctx.fillStyle = z.color;
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(z.value + ' CR', pod.x, pod.y + pod.radius + 16 + bob);
    }
  }

  function drawMines(world) {
    for (const m of world.mines) {
      const r = m.radius + Math.sin(m.pulse) * 2.5;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.shadowBlur = 18;
      ctx.shadowColor = C.mine;
      ctx.strokeStyle = C.mine;
      ctx.lineWidth = 3;
      /* Spikes. */
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + m.pulse * 0.15;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7);
        ctx.lineTo(Math.cos(a) * (r + 7), Math.sin(a) * (r + 7));
        ctx.stroke();
      }
      ctx.fillStyle = '#2a0208';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = C.mine;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawShrapnel(world) {
    ctx.fillStyle = C.shrapnel;
    for (const sh of world.shrapnel) {
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      ctx.shadowBlur = 8;
      ctx.shadowColor = C.shrapnel;
      ctx.beginPath();
      ctx.moveTo(-sh.radius, -sh.radius * 0.5);
      ctx.lineTo(sh.radius, 0);
      ctx.lineTo(-sh.radius, sh.radius * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.shadowBlur = 0;
  }

  function drawShip(world) {
    const s = world.ship;
    if (!s || world.dead) return;
    ctx.save();
    ctx.translate(s.x, s.y);
    if (world.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.rotate(s.angle + Math.PI / 2);
    ctx.shadowBlur = 16;
    ctx.shadowColor = C.ship;
    /* The tug: a chunky arrowhead with a cargo claw. */
    ctx.fillStyle = C.ship;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(13, 12);
    ctx.lineTo(6, 8);
    ctx.lineTo(0, 12);
    ctx.lineTo(-6, 8);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#3a2f00';
    ctx.fillRect(-4, -8, 8, 10);
    /* Thruster flame while burning. */
    if (s.thrusting) {
      ctx.fillStyle = '#ffb03c';
      ctx.beginPath();
      ctx.moveTo(-5, 12);
      ctx.lineTo(0, 12 + 12 + Math.random() * 8);
      ctx.lineTo(5, 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawGrapple(world) {
    const g = world.grapple;
    if (!g) return;
    const s = world.ship;
    ctx.strokeStyle = C.grappleLine;
    ctx.lineWidth = 2.5;
    ctx.shadowBlur = 8;
    ctx.shadowColor = C.grappleLine;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(g.x, g.y);
    ctx.stroke();
    ctx.shadowBlur = 0;
    /* The hook. */
    ctx.fillStyle = C.grappleLine;
    ctx.beginPath();
    ctx.arc(g.x, g.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2f00';
    ctx.beginPath();
    ctx.arc(g.x, g.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawParticles(world) {
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawHullPips(x, y, hull) {
    for (let i = 0; i < CONFIG.hull; i++) {
      const px = x + i * 26;
      ctx.save();
      ctx.translate(px, y);
      if (i < hull) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = C.ship;
        ctx.fillStyle = C.ship;
      } else {
        ctx.fillStyle = 'rgba(125,138,165,0.35)';
      }
      /* Hull pip: a little tug silhouette. */
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(7, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.shadowBlur = 0;
  }

  function drawHud(game) {
    const world = game.world;
    ctx.textBaseline = 'alphabetic';

    /* Score, dead centre at the top. */
    ctx.textAlign = 'center';
    ctx.fillStyle = C.hudDim;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('C R E D I T S', W / 2, 34);
    ctx.fillStyle = C.hud;
    ctx.font = '800 42px system-ui, sans-serif';
    ctx.fillText(world.credits.toLocaleString('en-US'), W / 2, 76);

    /* Run number + salvage progress, top left. */
    ctx.textAlign = 'left';
    ctx.fillStyle = C.hudDim;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('RUN', 28, 34);
    ctx.fillStyle = C.hud;
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText(String(world.run), 28, 68);
    ctx.fillStyle = C.hudDim;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('SALVAGE ' + world.collectedThisRun + '/' + CONFIG.run.salvagePerRun, 28, 92);

    /* Hull lives, top right. */
    ctx.textAlign = 'right';
    ctx.fillStyle = C.hudDim;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('HULL', W - 28, 34);
    drawHullPips(W - 28 - (CONFIG.hull - 1) * 26, 62, world.hull);

    /* Depth zone + streak, bottom left. */
    const zone = game.zoneForShip();
    ctx.textAlign = 'left';
    ctx.fillStyle = zone.color;
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(zone.name + ' — ' + zone.tier + ' ' + zone.value + ' CR', 28, H - 56);
    if (world.streak >= 2) {
      ctx.fillStyle = '#ffe45e';
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.fillText('STREAK x' + Math.min(world.streak, CONFIG.streakCap), 28, H - 30);
    } else {
      ctx.fillStyle = C.hudDim;
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText('GRAB FAST TO BUILD A STREAK — x2, x3', 28, H - 30);
    }

    /* Controls hint, bottom right. */
    ctx.textAlign = 'right';
    ctx.fillStyle = C.hudDim;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('WASD / ARROWS thrust · SPACE / CLICK grapple', W - 28, H - 56);
    ctx.fillText('R restart · P pause · M mute', W - 28, H - 30);

    /* Run-complete banner. */
    if (world.banner && world.time < world.banner.until) {
      const a = Math.min(1, (world.banner.until - world.time) / 0.5);
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.fillStyle = C.good;
      ctx.font = '800 44px system-ui, sans-serif';
      ctx.fillText(world.banner.text, W / 2, H / 2 - 130);
      ctx.fillStyle = C.hud;
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.fillText(world.banner.sub, W / 2, H / 2 - 98);
      ctx.globalAlpha = 1;
    }

    /* Damage flash. */
    if (world.flash > 0) {
      ctx.fillStyle = 'rgba(255,46,77,' + (world.flash * 0.35) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawTitle(game) {
    ctx.fillStyle = 'rgba(3,4,10,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.hudDim;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('A SALVAGE TUG IN THE DEBRIS RING OF A DEAD STATION', W / 2, 168);
    ctx.fillStyle = '#ffe45e';
    ctx.font = '900 92px system-ui, sans-serif';
    ctx.shadowBlur = 30;
    ctx.shadowColor = '#ff9a3c';
    ctx.fillText('ORBITAL', W / 2, 268);
    ctx.fillText('SALVAGE', W / 2, 360);
    ctx.shadowBlur = 0;
    ctx.fillStyle = C.hud;
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText('Slingshot the gravity well. Grapple the salvage. Dodge the mines.', W / 2, 412);
    ctx.fillStyle = C.hudDim;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText('Deeper dives pay rarer salvage — EPIC 50 · RARE 25 · COMMON 10', W / 2, 448);
    ctx.fillText('Three hulls. One rule: thrust + grapple.', W / 2, 478);

    const blink = Math.floor(game.world.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#ffe45e';
      ctx.font = '800 26px system-ui, sans-serif';
      ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', W / 2, 560);
    }
    ctx.fillStyle = C.hudDim;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('WASD / ARROWS thrust · SPACE / CLICK grapple · R instant restart', W / 2, 616);
    if (game.best > 0) {
      ctx.fillStyle = C.good;
      ctx.font = '700 17px system-ui, sans-serif';
      ctx.fillText('BEST HAUL: ' + game.best.toLocaleString('en-US') + ' CR', W / 2, 652);
    }
    ctx.fillStyle = 'rgba(125,138,165,0.75)';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('A complete arcade game — score at top, hull top-right, run top-left, game over shows final credits.', W / 2, 748);
  }

  function drawGameOver(game) {
    const world = game.world;
    ctx.fillStyle = 'rgba(3,4,10,0.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.danger;
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.shadowBlur = 24;
    ctx.shadowColor = C.danger;
    ctx.fillText('SALVAGE RUN OVER', W / 2, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffb03c';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText(world.deathReason, W / 2, 306);
    ctx.fillStyle = C.hudDim;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText('FINAL CREDITS', W / 2, 392);
    ctx.fillStyle = C.hud;
    ctx.font = '800 72px system-ui, sans-serif';
    ctx.fillText(world.credits.toLocaleString('en-US'), W / 2, 470);
    ctx.fillStyle = world.credits >= game.best ? C.good : C.hudDim;
    ctx.font = '700 20px system-ui, sans-serif';
    const bestLine = world.credits >= game.best && world.credits > 0
      ? 'NEW BEST HAUL!'
      : 'BEST HAUL: ' + game.best.toLocaleString('en-US') + ' CR';
    ctx.fillText(bestLine, W / 2, 516);
    ctx.fillStyle = C.hudDim;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText('REACHED RUN ' + world.run + ' · ' + world.collectedThisRun + ' SALVAGE THIS RUN', W / 2, 556);
    const blink = Math.floor(world.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#ffe45e';
      ctx.font = '800 26px system-ui, sans-serif';
      ctx.fillText('PRESS R FOR INSTANT RESTART', W / 2, 640);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(3,4,10,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.hud;
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', W / 2, H / 2);
    ctx.fillStyle = C.hudDim;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText('P to resume', W / 2, H / 2 + 40);
  }

  function draw(game) {
    const world = game.world;
    ctx.save();
    if (world.shake > 0) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    ctx.fillStyle = C.bg;
    ctx.fillRect(-20, -20, W + 40, H + 40);
    drawStars(world);
    drawRingBounds();
    drawPlanet(world);
    drawSalvage(world);
    drawMines(world);
    drawShrapnel(world);
    drawGrapple(world);
    drawShip(world);
    drawParticles(world);
    ctx.restore();

    if (game.state === 'title') drawTitle(game);
    else if (game.state === 'gameover') drawGameOver(game);
    else {
      drawHud(game);
      if (game.state === 'paused') drawPaused();
    }
  }

  return { draw };
}
