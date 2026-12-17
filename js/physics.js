
export const BALL_RADIUS = 0.65;

export class PhysicsEngine {
  constructor(audioManager) {
    this.audio = audioManager;
    this.acceleration = 28;
    this.maxSpeed = 10.5;
    this.gravity = -28;
    this.friction = 7.5;
    this.iceFriction = 1.8;
  }

  stepPlatformAnimations(platforms, elapsed) {
    for (const p of platforms) {
      p.prevX = p.x;
      p.prevY = p.y;
      p.prevZ = p.z;
      p.active = true;

      if (p.kind === "moving") {
        const offset = Math.sin(elapsed * (p.speed || 1.6) + (p.phase || 0)) * (p.range || 2);
        p.x = p.baseX + offset;
      } else if (p.kind === "phase") {
        const period = p.period || 2.8;
        const t = ((elapsed + (p.phase || 0)) % period + period) % period;
        p.active = (t / period) < (p.duty || 0.6);
      } else if (p.kind === "crumble") {
        if (p.crumbleState === "triggered") {
          p.crumbleTimer -= 1 / 60;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = "broken";
            p.crumbleTimer = p.respawnDelay || 2.6;
          }
        } else if (p.crumbleState === "broken") {
          p.active = false;
          p.crumbleTimer -= 1 / 60;
          if (p.crumbleTimer <= 0) p.crumbleState = "idle";
        }
      }

      p.vx = p.x - p.prevX;
      p.vy = p.y - p.prevY;
      p.vz = p.z - p.prevZ;
    }
  }

  stepBall(ball, level, moveX, moveZ, dt, elapsed) {
    this.stepPlatformAnimations(level.platforms, elapsed);

    const steps = 3;
    const stepDt = dt / steps;

    let landed = false;
    let boosted = false;

    for (let step = 0; step < steps; step++) {
      const wasGrounded = ball.grounded;
      const surface = ball.groundPlatform;
      const isIce = surface?.kind === "ice";

      if (wasGrounded && surface?.active) {
        ball.x += (surface.vx || 0) / steps;
        ball.y += (surface.vy || 0) / steps;
        ball.z += (surface.vz || 0) / steps;
      }

      const acceleration = this.acceleration * (isIce ? 0.72 : 1);
      const speedMultiplier = ball.boostTimer > 0 ? 1.4 : 1;
      const maxSpeed = this.maxSpeed * speedMultiplier;

      ball.vx += moveX * acceleration * stepDt;
      ball.vz += moveZ * acceleration * stepDt;

      const friction = isIce ? this.iceFriction : this.friction;

      if (Math.abs(moveX) < 0.02) {
        ball.vx *= Math.max(0, 1 - friction * stepDt);
      }

      if (Math.abs(moveZ) < 0.02) {
        ball.vz *= Math.max(0, 1 - friction * stepDt);
      }

      const horizontalSpeed = Math.hypot(ball.vx, ball.vz);

      if (horizontalSpeed > maxSpeed) {
        const scale = maxSpeed / horizontalSpeed;
        ball.vx *= scale;
        ball.vz *= scale;
      }

      ball.x += ball.vx * stepDt;
      ball.z += ball.vz * stepDt;

      if (!wasGrounded) {
        ball.vy += this.gravity * stepDt;
        ball.y += ball.vy * stepDt;
      }

      ball.grounded = false;
      ball.groundPlatform = null;

      let support = null;
      let highestTop = -Infinity;

      for (const p of level.platforms) {
        if (!p.active) continue;

        const withinX = Math.abs(ball.x - p.x) <= p.w * 0.5 + BALL_RADIUS * 0.78;
        const withinZ = Math.abs(ball.z - p.z) <= p.d * 0.5 + BALL_RADIUS * 0.78;

        if (!withinX || !withinZ) continue;

        const topY = p.y + p.h * 0.5;
        const bottom = ball.y - BALL_RADIUS;

        if (
          bottom <= topY + 0.16 &&
          bottom >= topY - 0.8 &&
          topY > highestTop
        ) {
          support = p;
          highestTop = topY;
        }
      }

      if (support) {
        const impact = Math.abs(ball.vy);

        ball.y = highestTop + BALL_RADIUS;
        ball.vy = 0;
        ball.grounded = true;
        ball.groundPlatform = support;

        if (!wasGrounded && impact > 4) {
          landed = true;
          ball.lastImpact = Math.min(1, impact / 16);
        }

        if (support.kind === "crumble" &&
            (!support.crumbleState || support.crumbleState === "idle")) {
          support.crumbleState = "triggered";
          support.crumbleTimer = support.crumbleDelay || 0.65;
        }

        if (support.kind === "boost" && ball.boostTimer <= 0) {
          ball.boostTimer = 0.8;
          boosted = true;
        }
      }
    }

    if (ball.boostTimer > 0) {
      ball.boostTimer = Math.max(0, ball.boostTimer - dt);
    }

    let hitHazard = false;

    for (const obs of level.obstacles) {
      if (obs.type === "laser") {
        const period = obs.period || 2.4;
        const t = ((elapsed + (obs.phase || 0)) % period + period) % period;
        if ((t / period) >= 0.55) continue;
      }

      if (obs.type === "spinner") {
        const angle = elapsed * (obs.speed || 2) + (obs.phase || 0);
        const dx = ball.x - obs.x;
        const dz = ball.z - obs.z;
        const cosA = Math.cos(-angle);
        const sinA = Math.sin(-angle);
        const lx = dx * cosA - dz * sinA;
        const lz = dx * sinA + dz * cosA;

        if (
          Math.abs(lx) <= (obs.length || 4.5) * 0.5 &&
          Math.abs(lz) <= 0.35 + BALL_RADIUS * 0.65 &&
          Math.abs(ball.y - obs.y) <= 0.45 + BALL_RADIUS * 0.65
        ) {
          hitHazard = true;
          break;
        }
      } else if (obs.type === "hammer") {
        const swing = Math.sin(elapsed * (obs.speed || 2.2) + (obs.phase || 0)) * (obs.swingAmp || 0.9);
        const hx = obs.x + Math.sin(swing) * 2.2;
        const hy = obs.y - Math.cos(swing) * 2.2;
        const distSq =
          (ball.x - hx) ** 2 +
          (ball.y - hy) ** 2 +
          (ball.z - obs.z) ** 2;

        if (distSq <= (0.85 + BALL_RADIUS * 0.65) ** 2) {
          hitHazard = true;
          break;
        }
      } else {
        const hw = (obs.w || 2) * 0.5 + BALL_RADIUS * 0.62;
        const hh = (obs.h || 0.8) * 0.5 + BALL_RADIUS * 0.62;
        const hd = (obs.d || 1) * 0.5 + BALL_RADIUS * 0.62;

        if (
          Math.abs(ball.x - obs.x) <= hw &&
          Math.abs(ball.y - obs.y) <= hh &&
          Math.abs(ball.z - obs.z) <= hd
        ) {
          hitHazard = true;
          break;
        }
      }
    }

    ball.wasGroundedPrev = ball.grounded;

    return {
      landed,
      boosted,
      hitHazard,
      fellOut: ball.y < level.fallY
    };
  }
}
