'use strict';
/* ORBITAL SALVAGE — boot and the game loop.
   One job: own the state machine (title / playing / paused / gameover),
   run the frame loop, and wire input + audio + world + renderer together.
   The rules live in world.js; the pixels live in render.js. */

(function boot() {
  const canvas = document.getElementById('game');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || Date.now() % 2147483647);

  const sim = makeWorld(seed);
  const input = makeInput(canvas);
  const audio = makeAudio();
  const renderer = makeRenderer(canvas);

  const BEST_KEY = 'orbital-salvage-best';
  let best = 0;
  try { best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0; }
  catch (e) { best = 0; }

  const game = {
    state: 'title', /* title | playing | paused | gameover */
    world: sim.world,
    sim,
    best,
    zoneForShip() { return sim.zoneForShip(); },
  };

  sim.world.onCollect = (pod) => audio.collect(pod.zone.tier);
  sim.world.onHit = () => audio.hit();
  sim.world.onLatch = () => audio.latch();

  function saveBest() {
    if (sim.world.credits > game.best) {
      game.best = sim.world.credits;
      try { window.localStorage.setItem(BEST_KEY, String(game.best)); }
      catch (e) { /* storage unavailable: the score still shows */ }
    }
  }

  function startGame() {
    audio.unlock();
    game.state = 'playing';
  }

  function restart() {
    audio.unlock();
    const fresh = makeWorld((Date.now() % 2147483647) || 7);
    fresh.world.onCollect = sim.world.onCollect;
    fresh.world.onHit = sim.world.onHit;
    fresh.world.onLatch = sim.world.onLatch;
    game.sim = fresh;
    game.world = fresh.world;
    game.state = 'playing';
  }

  /* Screenshot mode: stage a scene and render one frame, no loop needed
     beyond a couple of frames for the starfield to settle. */
  const shotMode = applyShot(game, params);
  if (shotMode) {
    renderer.draw(game);
    requestAnimationFrame(() => renderer.draw(game));
    return;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
    last = now;
    const world = game.world;

    if (game.state === 'title') {
      world.time += dt;
      if (input.anyPressed(['enter', ' ']) || input.mouse.clicked) startGame();
    } else if (game.state === 'playing') {
      if (input.wasPressed('p')) {
        game.state = 'paused';
      } else {
        const thrust = input.thrustVector();
        if (input.grappleHeld() && !world.grapple) {
          if (game.sim.fireGrapple(input.mouse.x, input.mouse.y)) audio.grapple();
        }
        game.sim.update(dt, thrust, null);
        if (world.dead) {
          game.state = 'gameover';
          saveBest();
          audio.gameOver();
        } else if (world.banner && world.time < world.banner.until && !world.banner.played) {
          world.banner.played = true;
          audio.runComplete();
        }
      }
    } else if (game.state === 'paused') {
      if (input.wasPressed('p') || input.wasPressed('escape')) game.state = 'playing';
    } else if (game.state === 'gameover') {
      world.time += dt;
      if (input.wasPressed('r') || input.wasPressed('enter')) restart();
    }

    if (input.wasPressed('m')) audio.toggleMute();
    if (input.wasPressed('r') && (game.state === 'playing' || game.state === 'paused')) restart();

    renderer.draw(game);
    input.endFrame();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
