// Starfall Expedition — keyboard and mouse.
// Tracks held keys, edge-triggered presses (scan, pause, mute, restart),
// and mouse clicks, converted to world coordinates by the caller.
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let click = null; // {x, y} in canvas pixels, consumed by the game loop
  let clickWorld = null;

  function keyOf(e) {
    return e.key.toLowerCase();
  }

  window.addEventListener('keydown', (e) => {
    const k = keyOf(e);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) pressed.add(k);
    held.add(k);
  });
  window.addEventListener('keyup', (e) => held.delete(keyOf(e)));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    click = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  });

  return {
    isHeld(name) { return held.has(name); },
    // True once, on the frame the key went down.
    wasPressed(name) { return pressed.has(name); },
    // A click since the last frame, in canvas pixels, or null.
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    get clickWorld() { return clickWorld; },
    set clickWorld(v) { clickWorld = v; },
    // Called at the end of each frame: presses only live one frame.
    endFrame() { pressed.clear(); },
  };
}
