
export const BALL_RADIUS = 0.65;

export class PhysicsEngine {
  constructor(audioManager) {
    this.audio = audioManager;

    this.acceleration = 24;
    this.maxSpeed = 11;
    this.gravity = -30;

    this.groundFriction = 5.5;
    this.iceFriction = 1.4;
    this.airFriction = 0.7;
  }

  stepPlatformAnimations(platforms, elapsed) {
    for (const p of platforms) {
      p.prevX = p.x;
      p.prevY = p.y;
      p.prevZ = p.z;
      p.active = true;

      if (p.kind === "moving") {
        const offset =
          Math.sin(elapsed * (p.speed || 1.6) + (p.phase || 0)) *
          (p.range || 2);

        p.x = p.baseX + offset;
      }

      p.vx = p.x - p.prevX;
      p.vy = p.y - p.prevY;
      p.vz = p.z - p.prevZ;
    }
  }


  findGround(ball, platforms) {
    let support = null;
    let highestTop = -Infinity;

    for (const p of platforms) {
      if (!p.active) continue;

      const angle = p.heading || 0;
      const dx = ball.x - p.x;
      const dz = ball.z - p.z;

      const localX = dx * Math.cos(angle) - dz * Math.sin(angle);
      const localZ = dx * Math.sin(angle) + dz * Math.cos(angle);

      const insideX =
        Math.abs(localX) <= p.w * 0.5 + BALL_RADIUS * 0.55;

      const insideZ =
        Math.abs(localZ) <= p.d * 0.5 + BALL_RADIUS * 0.55;

      if (!insideX || !insideZ) continue;

      const topY = p.y + p.h * 0.5;
      const bottomY = ball.y - BALL_RADIUS;

      if (
        bottomY <= topY + 0.2 &&
        bottomY >= topY - 0.9 &&
        topY > highestTop
      ) {
        highestTop = topY;
        support = p;
      }
    }

    return support;
  }


  stepBall(ball, level, moveX, moveZ, dt, elapsed) {
    this.stepPlatformAnimations(level.platforms, elapsed);

    const steps = 4;
    const stepDt = dt / steps;

    let landed = false;
    let boosted = false;

    for (let step = 0; step < steps; step++) {
      const wasGrounded = ball.grounded;
      const previousPlatform = ball.groundPlatform;

      // Перенос вместе с движущейся поверхностью.
      if (wasGrounded && previousPlatform?.active) {
        ball.x += (previousPlatform.vx || 0) / steps;
        ball.y += (previousPlatform.vy || 0) / steps;
        ball.z += (previousPlatform.vz || 0) / steps;
      }

      const isIce = previousPlatform?.kind === "ice";

      const acceleration = this.acceleration * (isIce ? 0.78 : 1);

      // Управление относительно направления текущей дороги.
      const heading = previousPlatform?.heading || ball.heading || 0;

      const sinH = Math.sin(heading);
      const cosH = Math.cos(heading);

      // Влево и вправо относительно трассы.
      ball.vx -= moveX * acceleration * cosH * stepDt;
      ball.vz += moveX * acceleration * sinH * stepDt;

      // Вперёд и назад относительно трассы.
      ball.vx += moveZ * acceleration * sinH * stepDt;
      ball.vz += moveZ * acceleration * cosH * stepDt;

      // Инерция и торможение.
      const friction = wasGrounded
        ? (isIce ? this.iceFriction : this.groundFriction)
        : this.airFriction;

      if (Math.abs(moveX) < 0.02) {
        ball.vx *= Math.max(0, 1 - friction * stepDt);
      }

      if (Math.abs(moveZ) < 0.02) {
        ball.vz *= Math.max(0, 1 - friction * stepDt);
      }

      // Ограничиваем общую скорость, включая диагональное движение.
      const speed = Math.hypot(ball.vx, ball.vz);
      const maxSpeed = this.maxSpeed * (ball.boostTimer > 0 ? 1.4 : 1);

      if (speed > maxSpeed) {
        const scale = maxSpeed / speed;
        ball.vx *= scale;
        ball.vz *= scale;
      }

      // Перемещение шара по горизонтали.
      ball.x += ball.vx * stepDt;
      ball.z += ball.vz * stepDt;

      // Если под шаром больше нет дороги — начинается падение.
      if (!wasGrounded) {
        ball.vy += this.gravity * stepDt;
        ball.y += ball.vy * stepDt;
      }

      ball.grounded = false;
      ball.groundPlatform = null;

      const support = this.findGround(ball, level.platforms);

      if (support) {
        const topY = support.y + support.h * 0.5;
        const impact = Math.abs(ball.vy);

        ball.y = topY + BALL_RADIUS;
        ball.vy = 0;
        ball.grounded = true;
        ball.groundPlatform = support;

        ball.heading = support.heading || 0;

        const dx = ball.x - support.x;
        const dz = ball.z - support.z;
        const angle = support.heading || 0;

        const localZ = dx * Math.sin(angle) + dz * Math.cos(angle);

        ball.routeProgress =
          (support.progressStart || 0) +
          Math.min(
            support.routeLength || 0,
            Math.max(0, localZ + support.d * 0.5)
          );

        if (!wasGrounded && impact > 2) {
          landed = true;
          ball.lastImpact = Math.min(1, impact / 16);
        }

        // Ускоряющие участки.
        if (support.kind === "boost" && ball.boostTimer <= 0) {
          ball.boostTimer = 0.8;
          boosted = true;
        }
      }
    }

    if (ball.boostTimer > 0) {
      ball.boostTimer = Math.max(0, ball.boostTimer - dt);
    }

    // Проверка столкновений с препятствиями.
    let hitHazard = false;

    for (const obs of level.obstacles) {
      if (obs.type === "laser") {
        const period = obs.period || 2.4;

        const t =
          ((elapsed + (obs.phase || 0)) % period + period) % period;

        if ((t / period) >= 0.55) continue;
      }

      if (obs.type === "spinner") {
      const angle =
        (obs.rotationY || 0) +
        elapsed * (obs.speed || 2) +
        (obs.phase || 0);

        const dx = ball.x - obs.x;
        const dz = ball.z - obs.z;

        const cosA = Math.cos(-angle);
        const sinA = Math.sin(-angle);

        const localX = dx * cosA - dz * sinA;
        const localZ = dx * sinA + dz * cosA;

        if (
          Math.abs(localX) <= (obs.length || 4.5) * 0.5 &&
          Math.abs(localZ) <= 0.35 + BALL_RADIUS * 0.65 &&
          Math.abs(ball.y - obs.y) <= 0.45 + BALL_RADIUS * 0.65
        ) {
          hitHazard = true;
          break;
        }
      } else if (obs.type === "hammer") {
        const swing =
          Math.sin(elapsed * (obs.speed || 2.2) + (obs.phase || 0)) *
          (obs.swingAmp || 0.9);

        const hx = obs.x + Math.sin(swing) * 2.2;
        const hy = obs.y - Math.cos(swing) * 2.2;

        const distanceSq =
          (ball.x - hx) ** 2 +
          (ball.y - hy) ** 2 +
          (ball.z - obs.z) ** 2;

        if (
          distanceSq <=
          (0.85 + BALL_RADIUS * 0.65) ** 2
        ) {
          hitHazard = true;
          break;
        }
      } else {
        const halfW = (obs.w || 2) * 0.5 + BALL_RADIUS * 0.62;
        const halfH = (obs.h || 0.8) * 0.5 + BALL_RADIUS * 0.62;
        const halfD = (obs.d || 1) * 0.5 + BALL_RADIUS * 0.62;

        if (
          Math.abs(ball.x - obs.x) <= halfW &&
          Math.abs(ball.y - obs.y) <= halfH &&
          Math.abs(ball.z - obs.z) <= halfD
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
