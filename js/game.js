import { LEVELS } from "./levelData.js";
import { PhysicsEngine, BALL_RADIUS } from "./physics.js";
import { Controls } from "./controls.js";
import { GameRenderer } from "./renderer.js";
import { AudioManager } from "./audioManager.js";
import { SaveManager } from "./saveManager.js";
import { AdManager } from "./adManager.js";
import { UIManager } from "./ui.js";

export class RollOutGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.save = new SaveManager();
    this.audio = new AudioManager(this.save);
    this.ads = new AdManager();
    this.physics = new PhysicsEngine(this.audio);
    this.renderer = new GameRenderer(this.canvas, this.save);

    this.mode = "menu"; // "menu" | "playing" | "paused" | "victory"
    this.currentLevel = LEVELS[0];
    this.elapsed = 0;
    this.falls = 0;
    this.collectedIndices = new Set();
    this.activatedCheckpoints = new Set();

    this.ballState = {
      x: 0, y: 1.5, z: -3,
      vx: 0, vy: 0, vz: 0,
      grounded: false,
      groundPlatform: null,
      wasGroundedPrev: false,
      boostTimer: 0,
      lastImpact: 0.4
    };

    this.respawnPoint = { x: 0, y: 1.5, z: -3 };

      this.controls = new Controls(
      this.canvas,
      this.save,
      () => {
        if (this.mode === "playing") this.pauseGame();
        else if (this.mode === "paused") this.resumeGame();
      }
    );

    this.ui = new UIManager(this.save, {
      onUnlockAudio: () => this.audio.unlock(),
      onStartLevel: (id) => this.startLevel(id),
      onBallChanged: (skinId) => this.renderer.applyBallSkin(skinId),
      onPause: () => this.pauseGame(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.startLevel(this.currentLevel.id),
      onNextLevel: () => this.startLevel(Math.min(60, this.currentLevel.id + 1)),
      onExitToMenu: (goLevels) => this.exitToMenu(goLevels),
      onTutorialContinue: () => this.continueTutorial(),
    });

    this.lastFrameTime = performance.now();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  startLevel(levelId) {
    this.audio.unlock();
    const lvl = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    this.currentLevel = lvl;
    this.mode = "playing";
    this.elapsed = 0;
    this.falls = 0;
    this.collectedIndices.clear();
    this.activatedCheckpoints.clear();

    // Reset dynamic platform states
    for (const p of lvl.platforms) {
      p.baseX = p.x;
      p.baseY = p.y;
      p.baseZ = p.z;
      p.prevX = p.x;
      p.prevY = p.y;
      p.prevZ = p.z;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
      p.active = true;
      p.crumbleState = "idle";
      p.crumbleTimer = 0;
    }

    this.respawnPoint = { ...lvl.spawn };
    this.resetBallToRespawn();

    this.renderer.buildLevel(lvl);
    this.audio.startWorldMusic(lvl.worldIndex);

    this.ui.setModalVisible("pause", false);
    this.ui.setModalVisible("victory", false);
    this.ui.setModalVisible("tutorial", false);

    this.ui.showScreen("hud");
    this.ui.setHudVisible(true);
    this.ui.updateHud(lvl, 0, 0, 0);

    if (lvl.id === 1 && !this.save.data.hasSeenControlsTutorial) {
      this.mode = "tutorial";
      this.ui.setModalVisible("tutorial", true);
    } else {
      this.mode = "playing";
    }
  }

  continueTutorial() {
  if (this.mode !== "tutorial") return;

  this.save.data.hasSeenControlsTutorial = true;
  this.save.save();

  this.ui.setModalVisible("tutorial", false);
  this.mode = "playing";
  this.lastFrameTime = performance.now();
}

  resetBallToRespawn() {
    this.ballState.x = this.respawnPoint.x;
    this.ballState.y = this.respawnPoint.y;
    this.ballState.z = this.respawnPoint.z;
    this.ballState.vx = 0;
    this.ballState.vy = 0;
    this.ballState.vz = 0;
    this.ballState.grounded = false;
    this.ballState.groundPlatform = null;
    this.ballState.boostTimer = 0;
    this.ballState.heading = this.respawnPoint.heading || 0;
    this.ballState.routeProgress = this.respawnPoint.progress || 0;
  }

  handleRespawn(reasonText) {
    this.falls += 1;
    this.audio.playFall();
    this.renderer.spawnBurst({ x: this.ballState.x, y: this.ballState.y, z: this.ballState.z }, "#f43f5e", 14);
    this.resetBallToRespawn();
    this.ui.showToast(reasonText || "Возврат на точку сохранения", 1200);
  }

  pauseGame() {
    if (this.mode !== "playing") return;
    this.mode = "paused";
    this.audio.updateRollSound(0, false, false);
    document.getElementById("pause-level-name").textContent = `Уровень ${this.currentLevel.id} — ${this.currentLevel.name}`;
    this.ui.setModalVisible("pause", true);
  }

  resumeGame() {
    if (this.mode !== "paused") return;
    this.mode = "playing";
    this.lastFrameTime = performance.now();
    this.ui.setModalVisible("pause", false);
  }

  exitToMenu(keepOverlayScreen = false) {
    this.mode = "menu";
    this.audio.updateRollSound(0, false, false);
    this.ui.setHudVisible(false);
    this.ui.setModalVisible("pause", false);
    this.ui.setModalVisible("victory", false);
    this.ui.refreshMenu();
    if (!keepOverlayScreen) {
      this.ui.showScreen("menu");
    }
    this.renderer.applyWorldTheme(this.save.data.lastWorld || 0);
  }

  completeLevel() {
    this.mode = "victory";
    this.audio.updateRollSound(0, false, false);
    this.audio.playWin();
    this.renderer.spawnBurst({ x: this.ballState.x, y: this.ballState.y + 0.8, z: this.ballState.z }, "#fde047", 24);

    const collected = this.collectedIndices.size;
    let stars = 1;
    if (collected >= this.currentLevel.crystalTarget) stars = 2;
    if (stars >= 2 && this.elapsed <= this.currentLevel.parTime && this.falls === 0) stars = 3;

    this.save.recordLevelWin(this.currentLevel.id, stars, this.elapsed, collected);

    const notes = [
      `★ Уровень пройден`,
      `2★ Кристаллы: ${collected}/${this.currentLevel.crystalTarget} ${collected >= this.currentLevel.crystalTarget ? "✓" : "—"}`,
      `3★ Время ≤${this.currentLevel.parTime}s и 0 падений: ${stars === 3 ? "✓" : "—"}`
    ].join(" • ");

    this.ui.showVictory(
      this.currentLevel,
      { elapsed: this.elapsed, collected, falls: this.falls },
      stars,
      notes
    );
  }

  loop(now) {
    requestAnimationFrame(this.loop);

    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (this.mode === "playing") {
      this.elapsed += dt;
      this.controls.update(dt);
      const stepRes = this.physics.stepBall(
      this.ballState,
      this.currentLevel,
      this.controls.moveX,
      this.controls.moveZ,
      dt,
      this.elapsed
    );
      if (stepRes.landed) {
        this.audio.playLand(this.ballState.lastImpact);
        this.renderer.spawnBurst({ x: this.ballState.x, y: this.ballState.y - BALL_RADIUS * 0.6, z: this.ballState.z }, "#cbd5e1", 7);
      }
      if (stepRes.boosted) {
        this.audio.playBoost();
        this.ui.showToast("ФОРСАЖ!", 900);
      }

      if (stepRes.hitHazard) {
        this.handleRespawn("Столкновение! Возврат на точку");
      } else if (stepRes.fellOut) {
        this.handleRespawn("Падение! Возврат на точку");
      }

      // Crystals pickup
      this.currentLevel.crystals.forEach((c, idx) => {
        if (this.collectedIndices.has(idx)) return;
        const dSq = (this.ballState.x - c.x) ** 2 + (this.ballState.y - c.y) ** 2 + (this.ballState.z - c.z) ** 2;
        if (dSq <= (BALL_RADIUS + 0.72) ** 2) {
          this.collectedIndices.add(idx);
          this.renderer.hideCrystal(idx);
          this.renderer.spawnBurst({ x: c.x, y: c.y, z: c.z }, "#38bdf8", 8);
          this.audio.playCrystal();
        }
      });

      // Checkpoints activation
      this.currentLevel.checkpoints.forEach((cp, idx) => {
        if (this.activatedCheckpoints.has(idx)) return;
        const dSq = (this.ballState.x - cp.x) ** 2 + (this.ballState.z - cp.z) ** 2;
        if (dSq <= 2.3 ** 2 && Math.abs(this.ballState.y - cp.y) <= 2.5) {
          this.activatedCheckpoints.add(idx);
          this.respawnPoint = {
            x: cp.x,
            y: cp.y + 1.1,
            z: cp.z,
            heading: cp.heading || 0,
            progress: cp.progress || 0
          };
          this.renderer.markCheckpointActivated(idx);
          this.audio.playCheckpoint();
          this.ui.showToast("Контрольная точка активирована", 1200);
        }
      });

      // Finish check
        const f = this.currentLevel.finish;
        const finishHeading = f.heading || 0;

        const finishDX = this.ballState.x - f.x;
        const finishDZ = this.ballState.z - f.z;

        const forwardDistance =
          finishDX * Math.sin(finishHeading) +
          finishDZ * Math.cos(finishHeading);

        const sideDistance =
          finishDX * Math.cos(finishHeading) -
          finishDZ * Math.sin(finishHeading);

        if (
          forwardDistance >= -1.2 &&
          Math.abs(sideDistance) <= 4.6 &&
          this.ballState.y >= f.y - 2.5
        ) {
        this.completeLevel();
      }

      this.audio.updateRollSound(
        Math.min(1, Math.hypot(this.ballState.vx, this.ballState.vz) / 18),
        this.ballState.grounded,
        true
      );

      this.renderer.updateVisuals(this.ballState, this.currentLevel, this.elapsed, dt);
      this.renderer.updateCamera(this.ballState, this.controls.moveX, dt, false);
        this.ui.updateHud(
          this.currentLevel,
          this.collectedIndices.size,
          this.ballState.routeProgress || 0,
          this.elapsed
        );      } else {
        this.renderer.updateCamera(
          this.ballState,
          0,
          dt,
          this.mode === "menu"
        );
      }

          this.renderer.render();
        }
      }


