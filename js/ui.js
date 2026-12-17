import { WORLDS, BALL_SKINS, LEVELS } from "./levelData.js";

export class UIManager {
  constructor(saveManager, handlers) {
    this.save = saveManager;
    this.h = handlers;

    this.selectedWorld = this.save.data.lastWorld || 0;
    this.selectedLevelId = Math.min(60, this.save.data.unlockedLevel || 1);

    this.screens = {
      menu: document.getElementById("menu-screen"),
      levels: document.getElementById("levels-screen"),
      balls: document.getElementById("balls-screen"),
      settings: document.getElementById("settings-screen"),
      hud: document.getElementById("hud"),
      pause: document.getElementById("pause-screen"),
      victory: document.getElementById("victory-screen"),
      tutorial: document.getElementById("tutorial-screen")
    };

    this.bindUI();
    this.refreshMenu();
  }

  showScreen(name) {
    Object.entries(this.screens).forEach(([key, el]) => {
      if (!el) return;
      if (key === name) el.classList.remove("hidden");
      else if (key !== "hud" && key !== "pause" && key !== "victory") el.classList.add("hidden");
    });
  }

  setHudVisible(visible) {
    this.screens.hud.classList.toggle("hidden", !visible);
  }

  setModalVisible(modalName, visible) {
    const el = this.screens[modalName];
    if (el) el.classList.toggle("hidden", !visible);
  }

  showToast(text, durationMs = 1500) {
    const el = document.getElementById("hud-toast");
    if (!el) return;
    el.textContent = text;
    el.classList.remove("hidden");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add("hidden"), durationMs);
  }

  updateHud(level, collectedCount, ballZ, elapsed) {
    document.getElementById("hud-level").textContent = `УРОВЕНЬ ${level.id}`;
    const world = WORLDS[level.worldIndex % WORLDS.length];
    document.getElementById("hud-world-tag").textContent = world.code;
    document.getElementById("hud-crystals").textContent = `${collectedCount}/${level.crystals.length}`;

    const totalDist = Math.max(10, level.finish.z - level.spawn.z);
    const pct = Math.max(0, Math.min(100, Math.round(((ballZ - level.spawn.z) / totalDist) * 100)));
    document.getElementById("hud-progress-fill").style.width = `${pct}%`;
    document.getElementById("hud-progress-pct").textContent = `${pct}%`;

    if (elapsed < 0) return;
  }

  refreshMenu() {
    const totalStars = this.save.getTotalStars();
    document.getElementById("menu-crystals").textContent = String(this.save.data.crystals);
    document.getElementById("menu-stars").textContent = `${totalStars} / 180`;

    const nextLvl = LEVELS[Math.min(59, (this.save.data.unlockedLevel || 1) - 1)];
    document.getElementById("menu-continue-label").textContent =
      `Продолжить: Уровень ${nextLvl.id} — ${nextLvl.name}`;
  }

  renderLevelsScreen() {
    const totalStars = this.save.getTotalStars();
    document.getElementById("levels-total-stars").textContent = `★ ${totalStars}/180`;

    const tabsEl = document.getElementById("worlds-tabs");
    tabsEl.innerHTML = "";

    WORLDS.forEach((w) => {
      const firstLevelId = w.levelRange[0];
      const unlocked = this.save.data.unlockedLevel >= firstLevelId;
      const btn = document.createElement("button");
      btn.className = `world-tab ${this.selectedWorld === w.id ? "active" : ""} ${!unlocked ? "locked" : ""}`;
      btn.textContent = `${w.id + 1}. ${w.name.split(" ")[0]}`;
      btn.addEventListener("click", () => {
        if (!unlocked) {
          this.showToast(`Откроется с ${firstLevelId} уровня`, 1400);
          return;
        }
        this.selectedWorld = w.id;
        this.selectedLevelId = Math.max(w.levelRange[0], Math.min(w.levelRange[1], this.save.data.unlockedLevel));
        this.renderLevelsScreen();
      });
      tabsEl.appendChild(btn);
    });

    const curWorld = WORLDS[this.selectedWorld];
    const worldLevels = LEVELS.filter((l) => l.worldIndex === this.selectedWorld);
    const worldStars = worldLevels.reduce((sum, l) => sum + (this.save.data.starsByLevel[l.id] || 0), 0);

    document.getElementById("world-banner").innerHTML = `
      <div>
        <strong>${curWorld.titleRu} (${curWorld.code})</strong>
        <div class="muted">${curWorld.subtitle}</div>
      </div>
      <div class="stars-box">★ ${worldStars}/45</div>
    `;

    const gridEl = document.getElementById("levels-grid");
    gridEl.innerHTML = "";

    worldLevels.forEach((lvl) => {
      const isUnlocked = lvl.id <= this.save.data.unlockedLevel;
      const stars = this.save.data.starsByLevel[lvl.id] || 0;
      const cell = document.createElement("button");
      cell.className = `level-cell ${!isUnlocked ? "locked" : ""} ${this.selectedLevelId === lvl.id ? "selected" : ""}`;
      const starGlyphs = "★".repeat(stars) + "☆".repeat(3 - stars);
      cell.innerHTML = `
        <span class="lvl-num">${isUnlocked ? lvl.id : "🔒"}</span>
        <span class="lvl-stars">${starGlyphs}</span>
      `;
      cell.addEventListener("click", () => {
        if (!isUnlocked) return;
        this.selectedLevelId = lvl.id;
        this.renderLevelsScreen();
      });
      cell.addEventListener("dblclick", () => {
        if (isUnlocked) this.h.onStartLevel(lvl.id);
      });
      gridEl.appendChild(cell);
    });

    const chosen = LEVELS.find((l) => l.id === this.selectedLevelId) || worldLevels[0];
    const bestTime = this.save.data.bestTimeByLevel[chosen.id];
    const stars = this.save.data.starsByLevel[chosen.id] || 0;
    const card = document.getElementById("level-detail-card");
    card.classList.remove("hidden");
    document.getElementById("detail-title").textContent = `Уровень ${chosen.id} — ${chosen.name}`;
    document.getElementById("detail-meta").textContent =
      `Звёзды: ${"★".repeat(stars)}${"☆".repeat(3 - stars)} • Лучшее время: ${bestTime ? bestTime.toFixed(1) + "s" : "—"}`;
    document.getElementById("detail-conds").textContent =
      `2★: ≥${chosen.crystalTarget}/${chosen.crystals.length} кристаллов • 3★: ≤${chosen.parTime}s и без падений`;
  }

  renderBallsScreen() {
    document.getElementById("balls-crystals").textContent = String(this.save.data.crystals);
    const grid = document.getElementById("balls-grid");
    grid.innerHTML = "";

    BALL_SKINS.forEach((skin) => {
      const owned = this.save.data.unlockedBalls.includes(skin.id);
      const equipped = this.save.data.equippedBall === skin.id;

      const card = document.createElement("div");
      card.className = `ball-card ${equipped ? "equipped" : ""}`;
      card.innerHTML = `
        <div class="ball-swatch-row">
          <div class="ball-swatch" style="background: ${skin.color};"></div>
          <div>
            <div class="ball-name">${skin.name}</div>
            <div class="ball-trail">${skin.trail}</div>
          </div>
        </div>
        <button class="ball-btn ${equipped ? "equipped" : ""}">
          ${equipped ? "ВЫБРАН" : owned ? "ВЫБРАТЬ" : `◆ ${skin.cost}`}
        </button>
      `;

      card.querySelector("button").addEventListener("click", () => {
        if (equipped) return;
        if (owned) {
          this.save.data.equippedBall = skin.id;
          this.save.save();
          this.h.onBallChanged(skin.id);
          this.renderBallsScreen();
        } else if (this.save.data.crystals >= skin.cost) {
          this.save.data.crystals -= skin.cost;
          this.save.data.unlockedBalls.push(skin.id);
          this.save.data.equippedBall = skin.id;
          this.save.save();
          this.h.onBallChanged(skin.id);
          this.renderBallsScreen();
          this.refreshMenu();
        } else {
          this.showToast("Недостаточно кристаллов", 1300);
        }
      });

      grid.appendChild(card);
    });
  }

  renderSettingsScreen() {
    const s = this.save.data.settings;
    const mSlider = document.getElementById("slider-music");
    const sSlider = document.getElementById("slider-sfx");
    const sensSlider = document.getElementById("slider-sens");

    mSlider.value = Math.round(s.musicVolume * 100);
    sSlider.value = Math.round(s.sfxVolume * 100);
    sensSlider.value = Math.round(s.sensitivity * 100);

    document.getElementById("val-music").textContent = `${mSlider.value}%`;
    document.getElementById("val-sfx").textContent = `${sSlider.value}%`;
    document.getElementById("val-sens").textContent = `${sensSlider.value}%`;
    const joystickPosition = s.joystickPosition || "left";


    document.querySelectorAll(".joystick-position-btn").forEach((btn) => {
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();

        const position = btn.dataset.joystickPosition;

        this.save.data.settings.joystickPosition = position;
        this.save.save();

        const joystick = document.getElementById("joystick");

        if (joystick) {
          joystick.classList.remove(
            "position-left",
            "position-center",
            "position-right"
          );
          joystick.classList.add(`position-${position}`);
        }

      document.querySelectorAll(".joystick-position-btn").forEach((btn) => {
        btn.classList.toggle(
          "active",
          btn.dataset.joystickPosition === joystickPosition
        );
      });
      });
    });

  }

  showVictory(level, stats, earnedStars, notes) {
    document.getElementById("win-level-title").textContent = `Уровень ${level.id} — ${level.name}`;
    document.getElementById("win-stars").textContent = `${"★".repeat(earnedStars)}${"☆".repeat(3 - earnedStars)}`;
    document.getElementById("win-time").textContent = `${stats.elapsed.toFixed(1)}s`;
    document.getElementById("win-crystals").textContent = `${stats.collected}/${level.crystals.length}`;
    document.getElementById("win-falls").textContent = String(stats.falls);
    document.getElementById("win-star-notes").textContent = notes;

    const nextBtn = document.getElementById("btn-next-level");
    nextBtn.style.display = level.id < 60 ? "block" : "none";

    this.setHudVisible(false);
    this.setModalVisible("victory", true);
  }

  bindUI() {
    document.getElementById("btn-play").addEventListener("click", () => {
      this.h.onUnlockAudio();
      this.h.onStartLevel(this.save.data.unlockedLevel || 1);
    });

    document.getElementById("btn-levels").addEventListener("click", () => {
      this.h.onUnlockAudio();
      this.selectedWorld = this.save.data.lastWorld || 0;
      this.selectedLevelId = Math.min(60, this.save.data.unlockedLevel || 1);
      this.renderLevelsScreen();
      this.showScreen("levels");
    });

    document.getElementById("btn-balls").addEventListener("click", () => {
      this.h.onUnlockAudio();
      this.renderBallsScreen();
      this.showScreen("balls");
    });

    document.getElementById("btn-settings").addEventListener("click", () => {
      this.h.onUnlockAudio();
      this.renderSettingsScreen();
      this.showScreen("settings");
    });

    document.querySelectorAll(".btn-back").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.refreshMenu();
        this.showScreen(btn.dataset.target || "menu");
      });
    });

    document.getElementById("btn-start-selected").addEventListener("click", () => {
      this.h.onUnlockAudio();
      this.h.onStartLevel(this.selectedLevelId);
    });

    // Settings controls
    document.getElementById("slider-music").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      this.save.data.settings.musicVolume = v / 100;
      document.getElementById("val-music").textContent = `${v}%`;
      this.save.save();
    });

    document.getElementById("slider-sfx").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      this.save.data.settings.sfxVolume = v / 100;
      document.getElementById("val-sfx").textContent = `${v}%`;
      this.save.save();
    });

    document.getElementById("slider-sens").addEventListener("input", (e) => {
      const v = Number(e.target.value);
      this.save.data.settings.sensitivity = v / 100;
      document.getElementById("val-sens").textContent = `${v}%`;
      this.save.save();
    });

      document.querySelectorAll(".joystick-position-btn").forEach((btn) => {
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          e.stopPropagation();

          const position = btn.dataset.joystickPosition;

          this.save.data.settings.joystickPosition = position;
          this.save.save();

          const joystick = document.getElementById("joystick");

          if (joystick) {
            joystick.classList.remove(
              "position-left",
              "position-center",
              "position-right"
            );
            joystick.classList.add(`position-${position}`);
          }

          document.querySelectorAll(".joystick-position-btn").forEach((item) => {
            item.classList.toggle("active", item === btn);
          });
        });
      });

    document.getElementById("btn-reset-save").addEventListener("click", () => {
      this.save.reset();
      this.renderSettingsScreen();
      this.refreshMenu();
      this.showToast("Прогресс сброшен", 1400);
    });

    // HUD & Pause & Victory
    document.getElementById("btn-pause").addEventListener("click", () => this.h.onPause());
    document.getElementById("btn-resume").addEventListener("click", () => this.h.onResume());
    document.getElementById("btn-restart").addEventListener("click", () => this.h.onRestart());
    document.getElementById("btn-pause-levels").addEventListener("click", () => {
      this.h.onExitToMenu(true);
      this.renderLevelsScreen();
      this.showScreen("levels");
    });
    document.getElementById("btn-pause-menu").addEventListener("click", () => this.h.onExitToMenu(false));

    document.getElementById("btn-next-level").addEventListener("click", () => this.h.onNextLevel());
    document.getElementById("btn-replay").addEventListener("click", () => this.h.onRestart());
    document.getElementById("btn-win-levels").addEventListener("click", () => {
      this.h.onExitToMenu(true);
      this.renderLevelsScreen();
      this.showScreen("levels");
    });
    document.getElementById("btn-tutorial-continue").addEventListener("click", () => {
      this.h.onTutorialContinue();
    });
  }
}
