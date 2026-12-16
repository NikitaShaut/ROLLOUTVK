export class Controls {
  constructor(canvas, saveManager, onJumpPress, onPausePress) {
    this.canvas = canvas;
    this.saveManager = saveManager;
    this.onJumpPress = onJumpPress;
    this.onPausePress = onPausePress;

    this.keys = {
      left: false,
      right: false
    };

    this.steerAxis = 0; // -1..1
    this.touchSteer = 0;
    this.activeSwipeId = null;
    this.lastTouchX = 0;
    this.jumpBufferTimer = 0;

    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener("keydown", (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        this.keys.left = true;
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        this.keys.right = true;
      } else if (e.code === "Space") {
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

    this.canvas.addEventListener("touchstart", (e) => {
      for (const touch of e.changedTouches) {
        if (this.activeSwipeId === null) {
          this.activeSwipeId = touch.identifier;
          this.lastTouchX = touch.clientX;
          this.touchSteer = 0;
        }
      }
    }, { passive: true });

    this.canvas.addEventListener("touchmove", (e) => {
      for (const touch of e.changedTouches) {
        if (touch.identifier === this.activeSwipeId) {
          const dx = touch.clientX - this.lastTouchX;
          this.lastTouchX = touch.clientX;
          const sens = this.saveManager.data.settings.sensitivity || 1.0;
          const deltaSteer = (dx / 42) * sens;
          this.touchSteer = Math.max(-1, Math.min(1, this.touchSteer * 0.55 + deltaSteer));
        }
      }
    }, { passive: true });

    const endTouch = (e) => {
      for (const touch of e.changedTouches) {
        if (touch.identifier === this.activeSwipeId) {
          this.activeSwipeId = null;
          this.touchSteer = 0;
        }
      }
    };

    this.canvas.addEventListener("touchend", endTouch, { passive: true });
    this.canvas.addEventListener("touchcancel", endTouch, { passive: true });

    const jumpBtn = document.getElementById("btn-jump");
    if (jumpBtn) {
      jumpBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        jumpBtn.classList.add("pressed");
        this.triggerJump();
      });
      const releaseJump = () => jumpBtn.classList.remove("pressed");
      jumpBtn.addEventListener("pointerup", releaseJump);
      jumpBtn.addEventListener("pointerleave", releaseJump);
      jumpBtn.addEventListener("pointercancel", releaseJump);
    }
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

    if (this.activeSwipeId === null) {
      // Smoothly return touch steering to neutral when finger is lifted
      this.touchSteer *= Math.pow(0.001, dt);
      if (Math.abs(this.touchSteer) < 0.01) this.touchSteer = 0;
    }

    const targetAxis = keyAxis !== 0 ? keyAxis : this.touchSteer;
    const response = keyAxis !== 0 ? 14 : 18;
    this.steerAxis += (targetAxis - this.steerAxis) * Math.min(1, response * dt);
  }
}
