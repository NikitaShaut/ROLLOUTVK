export const BALL_RADIUS = 0.65;

export class PhysicsEngine {
  constructor(audioManager) {
    this.audio = audioManager;
    this.gravity = -28.0;
    this.forwardSpeed = 12.2;
    this.lateralAccel = 34.0;
    this.maxLateralSpeed = 9.8;
    this.jumpSpeed = 12.4;
    this.coyoteTimeMax = 0.14;
  }

  stepPlatformAnimations(platforms, elapsed) {
    for (const p of platforms) {
      p.prevX = p.x;
      p.prevY = p.y;
      p.prevZ = p.z;
      p.active = true;

      if (p.kind === "moving") {
        const offset = Math.sin(elapsed * (p.speed || 1.6) + (p.phase || 0)) * (p.range || 2.0);
        p.x = p.baseX + offset;
      } else if (p.kind === "phase") {
        const period = p.period || 2.8;
        const duty = p.duty || 0.6;
        const t = ((elapsed + (p.phase || 0)) % period + period) % period;
        p.active = (t / period) < duty;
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
          if (p.crumbleTimer <= 0) {
            p.crumbleState = "idle";
          }
        }
      }

      p.vx = p.x - p.prevX;
      p.vy = p.y - p.prevY;
      p.vz = p.z - p.prevZ;
    }
  }

  stepBall(ballState, level, steerAxis, jumpRequested, dt, elapsed) {
    this.stepPlatformAnimations(level.platforms, elapsed);

    const subSteps = 3;
    const subDt = dt / subSteps;

    let landedThisFrame = false;
    let boostTriggered = false;

    for (let s = 0; s < subSteps; s++) {
      // Carry ball with moving platform if grounded on one
      if (ballState.grounded && ballState.groundPlatform) {
        const gp = ballState.groundPlatform;
        if (gp.active) {
          ballState.x += (gp.vx || 0) / subSteps;
          ballState.y += (gp.vy || 0) / subSteps;
          ballState.z += (gp.vz || 0) / subSteps;
        }
      }

      const isIce = ballState.groundPlatform && ballState.groundPlatform.kind === "ice";
      const lateralDamping = isIce ? 2.2 : 8.5;

      const targetVx = steerAxis * this.maxLateralSpeed;
      const accelRate = isIce ? 14.0 : this.lateralAccel;
      if (Math.abs(steerAxis) > 0.02) {
        ballState.vx += (targetVx - ballState.vx) * Math.min(1, (accelRate / this.maxLateralSpeed) * subDt);
      } else {
        ballState.vx *= Math.max(0, 1 - lateralDamping * subDt);
      }

      const speedBoost = ballState.boostTimer > 0 ? 1.42 : 1.0;
      ballState.vz = this.forwardSpeed * speedBoost;

      ballState.vy += this.gravity * subDt;

      ballState.x += ballState.vx * subDt;
      ballState.y += ballState.vy * subDt;
      ballState.z += ballState.vz * subDt;

      // Coyote timer
      if (ballState.grounded) {
        ballState.coyoteTimer = this.coyoteTimeMax;
      } else {
        ballState.coyoteTimer = Math.max(0, ballState.coyoteTimer - subDt);
      }

      // Check platform collisions
      ballState.grounded = false;
      ballState.groundPlatform = null;

      for (const p of level.platforms) {
        if (!p.active) continue;

        const halfW = p.w * 0.5;
        const halfD = p.d * 0.5;
        const topY = p.y + p.h * 0.5;
        const botY = p.y - p.h * 0.5;

        const withinX = Math.abs(ballState.x - p.x) <= halfW + BALL_RADIUS * 0.78;
        const withinZ = Math.abs(ballState.z - p.z) <= halfD + BALL_RADIUS * 0.78;

        if (withinX && withinZ) {
          const ballBottom = ballState.y - BALL_RADIUS;
          const prevBallBottom = (ballState.y - ballState.vy * subDt) - BALL_RADIUS;

          // Landing on top surface
          if (ballState.vy <= 0 && prevBallBottom >= topY - 0.45 && ballBottom <= topY + 0.08) {
            const impactSpeed = Math.abs(ballState.vy);
            ballState.y = topY + BALL_RADIUS;
            if (impactSpeed > 4.5 && !ballState.wasGroundedPrev) {
              landedThisFrame = true;
              ballState.lastImpact = Math.min(1, impactSpeed / 16);
            }
            ballState.vy = 0;
            ballState.grounded = true;
            ballState.groundPlatform = p;

            if (p.kind === "crumble" && (!p.crumbleState || p.crumbleState === "idle")) {
              p.crumbleState = "triggered";
              p.crumbleTimer = p.crumbleDelay || 0.65;
            } else if (p.kind === "boost") {
              ballState.boostTimer = 0.75;
              boostTriggered = true;
            } else if (p.kind === "ramp") {
              ballState.vy = Math.max(ballState.vy, 5.2);
            }
          }
        }
      }

      // Execute jump if buffered and within coyote time
      if (jumpRequested && ballState.coyoteTimer > 0 && !ballState.jumpConsumed) {
        ballState.vy = this.jumpSpeed;
        ballState.grounded = false;
        ballState.coyoteTimer = 0;
        ballState.jumpConsumed = true;
        ballState.jumpedThisStep = true;
      }

      if (ballState.grounded) {
        ballState.jumpConsumed = false;
      }
    }

    if (ballState.boostTimer > 0) {
      ballState.boostTimer = Math.max(0, ballState.boostTimer - dt);
    }

    // Check hazards / obstacles
    let hitHazard = false;
    for (const obs of level.obstacles) {
      if (obs.type === "laser") {
        const period = obs.period || 2.4;
        const t = ((elapsed + (obs.phase || 0)) % period + period) % period;
        const active = (t / period) < 0.55;
        if (!active) continue;
      }

      if (obs.type === "spinner") {
        const angle = elapsed * (obs.speed || 2.0) + (obs.phase || 0);
        const halfLen = (obs.length || 4.5) * 0.5;
        // Transform ball into spinner local space
        const dx = ballState.x - obs.x;
        const dz = ballState.z - obs.z;
        const cosA = Math.cos(-angle);
        const sinA = Math.sin(-angle);
        const lx = dx * cosA - dz * sinA;
        const lz = dx * sinA + dz * cosA;
        if (Math.abs(lx) <= halfLen && Math.abs(lz) <= 0.35 + BALL_RADIUS * 0.65 && Math.abs(ballState.y - obs.y) <= 0.45 + BALL_RADIUS * 0.65) {
          hitHazard = true;
          break;
        }
      } else if (obs.type === "hammer") {
        const swing = Math.sin(elapsed * (obs.speed || 2.2) + (obs.phase || 0)) * (obs.swingAmp || 0.9);
        const hx = obs.x + Math.sin(swing) * 2.2;
        const hy = obs.y - Math.cos(swing) * 2.2;
        const distSq = (ballState.x - hx) ** 2 + (ballState.y - hy) ** 2 + (ballState.z - obs.z) ** 2;
        if (distSq <= (0.85 + BALL_RADIUS * 0.65) ** 2) {
          hitHazard = true;
          break;
        }
      } else {
        // Box obstacle (fire, laser)
        const hw = (obs.w || 2.0) * 0.5 + BALL_RADIUS * 0.62;
        const hh = (obs.h || 0.8) * 0.5 + BALL_RADIUS * 0.62;
        const hd = (obs.d || 1.0) * 0.5 + BALL_RADIUS * 0.62;
        if (
          Math.abs(ballState.x - obs.x) <= hw &&
          Math.abs(ballState.y - obs.y) <= hh &&
          Math.abs(ballState.z - obs.z) <= hd
        ) {
          hitHazard = true;
          break;
        }
      }
    }

    const fellOut = ballState.y < level.fallY;
    ballState.wasGroundedPrev = ballState.grounded;

    return {
      landed: landedThisFrame,
      boosted: boostTriggered,
      hitHazard,
      fellOut
    };
  }
}
