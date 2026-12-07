// Keyboard + mouse input for Emberfield Strikers.
// Tracks held keys, edge-triggered presses, and the mouse position
// in canvas coordinates, so the game loop can ask simple questions.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: canvas.width / 2, y: canvas.height / 2, down: false };
    this.clicked = false;
    this.anyKey = false;

    window.addEventListener("keydown", (event) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.key.toLowerCase());
      this.keys.add(event.key.toLowerCase());
      this.anyKey = true;
    });
    window.addEventListener("keyup", (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    canvas.addEventListener("mousemove", (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    });
    canvas.addEventListener("mousedown", (event) => {
      event.preventDefault();
      this.mouse.down = true;
      this.clicked = true;
      this.anyKey = true;
    });
    window.addEventListener("mouseup", () => {
      this.mouse.down = false;
    });
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  }

  held(...names) {
    return names.some((name) => this.keys.has(name));
  }

  wasPressed(...names) {
    return names.some((name) => this.pressed.has(name));
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.held("a", "arrowleft")) x -= 1;
    if (this.held("d", "arrowright")) x += 1;
    if (this.held("w", "arrowup")) y -= 1;
    if (this.held("s", "arrowdown")) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  sprinting() {
    return this.held("shift");
  }

  endFrame() {
    this.pressed.clear();
    this.clicked = false;
    this.anyKey = false;
  }
}
