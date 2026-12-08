// Keyboard and mouse input: the held-key set, edge-triggered actions, and
// the pointer position in canvas pixels. The game reads this object every
// step; menus read its `pressed` edges, which clear at the end of each frame.
export function makeInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    shootHeld: false,
    shootPressed: false,
    passPressed: false,
    switchPressed: false,
    confirmPressed: false,
    restartPressed: false,
    mouseX: 0,
    mouseY: 0,
    mouseClicked: false,
    mouseDown: false,
  };
}

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  Space: 'shootHeld',
  KeyX: 'passPressed',
  KeyP: 'passPressed',
  KeyC: 'switchPressed',
  Tab: 'switchPressed',
  Enter: 'confirmPressed',
  KeyR: 'restartPressed',
};

/** Attach listeners to a canvas; returns a function that removes them. */
export function attachInput(canvas, input) {
  function onKeyDown(event) {
    const field = KEYMAP[event.code];
    if (!field) return;
    if (field === 'shootHeld') input.shootHeld = true;
    else if (field.endsWith('Pressed')) {
      if (!event.repeat) input[field] = true;
    } else input[field] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.code)) event.preventDefault();
  }
  function onKeyUp(event) {
    const field = KEYMAP[event.code];
    if (!field) return;
    if (field === 'shootHeld') input.shootHeld = false;
    else if (!field.endsWith('Pressed')) input[field] = false;
  }
  function pointerPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  function onMouseMove(event) {
    const p = pointerPos(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  }
  function onMouseDown(event) {
    const p = pointerPos(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.mouseClicked = true;
  }
  function onMouseUp() {
    input.mouseDown = false;
  }
  function onBlur() {
    input.up = input.down = input.left = input.right = false;
    input.sprint = false;
    input.shootHeld = false;
    input.mouseDown = false;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
  };
}

/** Clear the one-frame edges after the game has read them. */
export function clearEdges(input) {
  input.shootPressed = false;
  input.passPressed = false;
  input.switchPressed = false;
  input.confirmPressed = false;
  input.restartPressed = false;
  input.mouseClicked = false;
}

/** A synthetic input for scripted play: the autopilot and the tests. */
export function blankInput() {
  return {
    up: false, down: false, left: false, right: false,
    sprint: false, shootHeld: false, passPressed: false,
    switchPressed: false, confirmPressed: false, restartPressed: false,
    mouseX: 0, mouseY: 0, mouseClicked: false, mouseDown: false,
  };
}
