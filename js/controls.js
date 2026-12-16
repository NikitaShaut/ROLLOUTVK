
export class Controls {
  constructor(canvas, saveManager, onJumpPress, onPausePress) {
    this.canvas = canvas;
    this.saveManager = saveManager;
    this.onJumpPress = onJumpPress;
    this.onPausePress = onPausePress;

    this.keys = { left: false, right: false };
    this.pointerDirections = new Map();

    this.steerAxis = 0;
    this.jumpBufferTimer = 0;

    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener("keydown", (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        this.keys.left = true;
        e.preventDefault();
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        this.keys.right = true;
        e.preventDefault();
      } else if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") {
        e.preventDefault();
        if (!e.repeat) this.triggerJump();
      } else if (e.code === "Escape") {
        if (!e.repeat && this.onPausePress) this.onPausePress();
      }
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        this.keys.left = false;
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        this.keys.right = false;
      }
    });

    window.addEventListener("blur", () => {
      this.keys.left = false;
      this.keys.right = false;
      this.pointerDirections.clear();
    });

    this.bindDirectionZone("control-left", -1);
    this.bindDirectionZone("control-right", 1);

    const jumpBtn = document.getElementById("btn-jump");

    if (jumpBtn) {
      jumpBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        jumpBtn.setPointerCapture?.(e.pointerId);
        jumpBtn.classList.add("pressed");
        this.triggerJump();
      });

      const releaseJump = () => jumpBtn.classList.remove("pressed");

      jumpBtn.addEventListener("pointerup", releaseJump);
      jumpBtn.addEventListener("pointercancel", releaseJump);
      jumpBtn.addEventListener("lostpointercapture", releaseJump);
    }
  }

  bindDirectionZone(id, direction) {
    const zone = document.getElementById(id);
    if (!zone) return;

    zone.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      zone.setPointerCapture?.(e.pointerId);
      this.pointerDirections.set(e.pointerId, direction);
      zone.classList.add("pressed");
    });

    const release = (e) => {
      this.pointerDirections.delete(e.pointerId);
      zone.classList.toggle(
        "pressed",
        [...this.pointerDirections.values()].includes(direction)
      );
    };

    zone.addEventListener("pointerup", release);
    zone.addEventListener("pointercancel", release);
    zone.addEventListener("lostpointercapture", release);
  }

  triggerJump() {
    this.jumpBufferTimer = 0.16;
    if (this.onJumpPress) this.onJumpPress();
  }

  consumeJumpBuffer() {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = 0;
      return true;
    }
    return false;
  }

  update(dt) {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    let keyAxis = 0;
    if (this.keys.left) keyAxis -= 1;
    if (this.keys.right) keyAxis += 1;

    let touchAxis = 0;

    for (const direction of this.pointerDirections.values()) {
      touchAxis += direction;
    }

    touchAxis = Math.max(-1, Math.min(1, touchAxis));

    const targetAxis = -(keyAxis !== 0 ? keyAxis : touchAxis);
    const response = targetAxis === 0 ? 12 : 20;

    this.steerAxis +=
      (targetAxis - this.steerAxis) * Math.min(1, response * dt);

    if (targetAxis === 0 && Math.abs(this.steerAxis) < 0.01) {
      this.steerAxis = 0;
    }
  }
}
