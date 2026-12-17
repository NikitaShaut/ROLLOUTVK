
export class Controls {
  constructor(canvas, saveManager, onPausePress) {
    this.canvas = canvas;
    this.saveManager = saveManager;
    this.onPausePress = onPausePress;

    this.keys = {
      left: false,
      right: false,
      forward: false,
      back: false
    };

    this.moveX = 0;
    this.moveZ = 0;
    this.targetX = 0;
    this.targetZ = 0;
    this.pointerId = null;

    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener("keydown", (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") this.keys.left = true;
      else if (e.code === "ArrowRight" || e.code === "KeyD") this.keys.right = true;
      else if (e.code === "ArrowUp" || e.code === "KeyW") this.keys.forward = true;
      else if (e.code === "ArrowDown" || e.code === "KeyS") this.keys.back = true;
      else if (e.code === "Escape") {
        if (!e.repeat && this.onPausePress) this.onPausePress();
        return;
      } else {
        return;
      }

      e.preventDefault();
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") this.keys.left = false;
      else if (e.code === "ArrowRight" || e.code === "KeyD") this.keys.right = false;
      else if (e.code === "ArrowUp" || e.code === "KeyW") this.keys.forward = false;
      else if (e.code === "ArrowDown" || e.code === "KeyS") this.keys.back = false;
    });

    window.addEventListener("blur", () => {
      Object.keys(this.keys).forEach(key => this.keys[key] = false);
      this.pointerId = null;
      this.setJoystick(0, 0);
      this.resetThumb();
    });

    this.joystick = document.getElementById("joystick");
    this.thumb = document.getElementById("joystick-thumb");

    const savedPosition = this.saveManager.data.settings.joystickPosition || "left";

    this.joystick.classList.remove(
      "position-left",
      "position-center",
      "position-right"
    );

    this.joystick.classList.add(`position-${savedPosition}`);

    if (!this.joystick || !this.thumb) return;

    this.joystick.addEventListener("pointerdown", (e) => {
      e.preventDefault();

      if (this.pointerId !== null) return;

      this.pointerId = e.pointerId;
      this.joystick.setPointerCapture(e.pointerId);
      this.updateJoystick(e);
    });

    this.joystick.addEventListener("pointermove", (e) => {
      if (e.pointerId !== this.pointerId) return;
      e.preventDefault();
      this.updateJoystick(e);
    });

    const release = (e) => {
      if (e.pointerId !== this.pointerId) return;

      this.pointerId = null;
      this.setJoystick(0, 0);
      this.resetThumb();
    };

    this.joystick.addEventListener("pointerup", release);
    this.joystick.addEventListener("pointercancel", release);
    this.joystick.addEventListener("lostpointercapture", release);
  }

  updateJoystick(e) {
    const rect = this.joystick.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = e.clientX - centerX;
    let dy = e.clientY - centerY;

    const radius = Math.min(rect.width, rect.height) * 0.34;
    const distance = Math.hypot(dx, dy);

    if (distance > radius) {
      dx = dx / distance * radius;
      dy = dy / distance * radius;
    }

    this.setJoystick(dx / radius, -dy / radius);

    this.thumb.style.transform =
      `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }

  setJoystick(x, z) {
    this.targetX = Math.max(-1, Math.min(1, x));
    this.targetZ = Math.max(-1, Math.min(1, z));
  }

  resetThumb() {
    if (this.thumb) {
      this.thumb.style.transform = "translate(-50%, -50%)";
    }
  }

  update(dt) {
    let keyX = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    let keyZ = (this.keys.forward ? 1 : 0) - (this.keys.back ? 1 : 0);

    const keyLength = Math.hypot(keyX, keyZ);

    if (keyLength > 1) {
      keyX /= keyLength;
      keyZ /= keyLength;
    }

    const usingKeyboard = keyLength > 0;

    const targetX = usingKeyboard ? keyX : this.targetX;
    const targetZ = usingKeyboard ? keyZ : this.targetZ;

    const response = (Math.abs(targetX) + Math.abs(targetZ)) < 0.02 ? 10 : 16;
    const blend = Math.min(1, response * dt);

    this.moveX += (targetX - this.moveX) * blend;
    this.moveZ += (targetZ - this.moveZ) * blend;

    if (Math.abs(this.moveX) < 0.01 && targetX === 0) this.moveX = 0;
    if (Math.abs(this.moveZ) < 0.01 && targetZ === 0) this.moveZ = 0;
  }
}
