'use strict';
/* ORBITAL SALVAGE — keyboard and mouse.
   One job: turn raw DOM events into the game's questions:
   which way is the pilot thrusting, is the grapple button down,
   where is the mouse, and which menu key was just pressed. */

function makeInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); /* keys pressed since the last poll */
  const mouse = { x: CONFIG.width / 2, y: CONFIG.height / 2 - 160, down: false, clicked: false };

  function keyName(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  window.addEventListener('blur', () => keys.clear());

  function canvasPos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * CONFIG.width,
      y: ((e.clientY - r.top) / r.height) * CONFIG.height,
    };
  }
  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPos(e);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = canvasPos(e);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  return {
    /* Thrust direction from WASD / arrows, as a unit vector or null. */
    thrustVector() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (x === 0 && y === 0) return null;
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },

    /* True while the grapple button (Space or mouse) is held. */
    grappleHeld() {
      return keys.has(' ') || mouse.down;
    },

    mouse,

    /* Was this key pressed since the last call? Consumes the press. */
    wasPressed(k) {
      const hit = pressed.has(k);
      if (hit) pressed.delete(k);
      return hit;
    },
    anyPressed(list) {
      return list.some((k) => this.wasPressed(k));
    },

    /* Clear one-shot presses (call once per frame after the game reads them). */
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
