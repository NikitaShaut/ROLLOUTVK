const STORAGE_KEY = "ROLL_OUT_SAVE_V1";

const DEFAULT_SAVE = {
  unlockedLevel: 1,
  completedLevels: {},
  starsByLevel: {},
  bestTimeByLevel: {},
  crystals: 0,
  unlockedBalls: ["classic_blue"],
  equippedBall: "classic_blue",
  lastWorld: 0,
  hasSeenControlsTutorial: false,
  settings: {
    musicVolume: 0.55,
    sfxVolume: 0.8,
    sensitivity: 1.0,
    joystickPosition: "left"
  }
};

export class SaveManager {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_SAVE),
        ...parsed,
        completedLevels: typeof parsed.completedLevels === "object" && parsed.completedLevels ? parsed.completedLevels : {},
        starsByLevel: typeof parsed.starsByLevel === "object" && parsed.starsByLevel ? parsed.starsByLevel : {},
        bestTimeByLevel: typeof parsed.bestTimeByLevel === "object" && parsed.bestTimeByLevel ? parsed.bestTimeByLevel : {},
        unlockedBalls: Array.isArray(parsed.unlockedBalls) && parsed.unlockedBalls.length ? parsed.unlockedBalls : ["classic_blue"],
        settings: {
          ...DEFAULT_SAVE.settings,
          ...(typeof parsed.settings === "object" && parsed.settings ? parsed.settings : {})
        }
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota errors
    }
  }

  reset() {
    this.data = structuredClone(DEFAULT_SAVE);
    this.save();
  }

  getTotalStars() {
    return Object.values(this.data.starsByLevel).reduce((acc, s) => acc + (Number(s) || 0), 0);
  }

  recordLevelWin(levelId, earnedStars, elapsedSec, newCrystalsCount) {
    const prevStars = this.data.starsByLevel[levelId] || 0;
    this.data.starsByLevel[levelId] = Math.max(prevStars, earnedStars);
    this.data.completedLevels[levelId] = true;

    const prevBest = this.data.bestTimeByLevel[levelId];
    if (!prevBest || elapsedSec < prevBest) {
      this.data.bestTimeByLevel[levelId] = Number(elapsedSec.toFixed(2));
    }

    if (levelId >= this.data.unlockedLevel && levelId < 60) {
      this.data.unlockedLevel = levelId + 1;
    }

    this.data.crystals += Math.max(0, newCrystalsCount);
    this.data.lastWorld = Math.floor((Math.min(60, this.data.unlockedLevel) - 1) / 15);
    this.save();
  }
}
