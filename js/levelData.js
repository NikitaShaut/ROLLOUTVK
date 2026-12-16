export const WORLDS = [
  {
    id: 0,
    code: "SKY ISLANDS",
    name: "Sky Islands",
    titleRu: "Небесные острова",
    subtitle: "Парящие зелёные острова, узкие мосты, рампы и вращающиеся балки над облаками.",
    levelRange: [1, 15],
    skyTop: "#1d70b8",
    skyBottom: "#bae6fd",
    fogColor: "#93c5fd",
    fogNear: 38,
    fogFar: 135,
    ambientColor: "#e0f2fe",
    sunColor: "#fffbeb",
    platformMain: "#22c55e",
    platformSide: "#15803d",
    accentColor: "#facc15"
  },
  {
    id: 1,
    code: "LAVA WORLD",
    name: "Lava World",
    titleRu: "Вулканический мир",
    subtitle: "Раскалённые тропы, ускорители, разрушающиеся мосты, огонь и движущиеся молоты.",
    levelRange: [16, 30],
    skyTop: "#2b0908",
    skyBottom: "#7c2d12",
    fogColor: "#451a03",
    fogNear: 32,
    fogFar: 120,
    ambientColor: "#fed7aa",
    sunColor: "#fb923c",
    platformMain: "#334155",
    platformSide: "#0f172a",
    accentColor: "#f97316"
  },
  {
    id: 2,
    code: "FROZEN PEAK",
    name: "Frozen Peak",
    titleRu: "Ледяной пик",
    subtitle: "Скользкий лёд с инерцией, резкие смещения, подвижные льдины и узкие гребни.",
    levelRange: [31, 45],
    skyTop: "#0f294a",
    skyBottom: "#a5f3fc",
    fogColor: "#cffafe",
    fogNear: 35,
    fogFar: 128,
    ambientColor: "#ecfeff",
    sunColor: "#ffffff",
    platformMain: "#7dd3fc",
    platformSide: "#0284c7",
    accentColor: "#38bdf8"
  },
  {
    id: 3,
    code: "NEON CITY",
    name: "Neon City",
    titleRu: "Неоновый город",
    subtitle: "Футуристичные трассы, исчезающие секции, лазерные барьеры и высокие прыжки.",
    levelRange: [46, 60],
    skyTop: "#070615",
    skyBottom: "#2e1065",
    fogColor: "#1e1b4b",
    fogNear: 34,
    fogFar: 125,
    ambientColor: "#e9d5ff",
    sunColor: "#f472b6",
    platformMain: "#1e1b4b",
    platformSide: "#4c1d95",
    accentColor: "#22d3ee"
  }
];

export const BALL_SKINS = [
  { id: "classic_blue", name: "Azure Core", trail: "Голубой след", cost: 0, color: "#0ea5e9", emissive: "#0284c7", metalness: 0.35, roughness: 0.22 },
  { id: "crimson_racer", name: "Crimson Striker", trail: "Огненный след", cost: 12, color: "#ef4444", emissive: "#991b1b", metalness: 0.4, roughness: 0.2 },
  { id: "emerald_orb", name: "Jade Sphere", trail: "Изумрудный след", cost: 24, color: "#10b981", emissive: "#047857", metalness: 0.3, roughness: 0.25 },
  { id: "solar_gold", name: "Solar Gold", trail: "Золотая искра", cost: 40, color: "#fbbf24", emissive: "#b45309", metalness: 0.85, roughness: 0.16 },
  { id: "chrome_titan", name: "Chrome Titan", trail: "Серебряный поток", cost: 60, color: "#e2e8f0", emissive: "#475569", metalness: 0.95, roughness: 0.1 },
  { id: "cyber_cyan", name: "Cyber Cyan", trail: "Неоновый циан", cost: 85, color: "#06b6d4", emissive: "#22d3ee", metalness: 0.2, roughness: 0.15 },
  { id: "plasma_violet", name: "Plasma Pulse", trail: "Фиолетовая плазма", cost: 115, color: "#a855f7", emissive: "#c084fc", metalness: 0.25, roughness: 0.18 },
  { id: "magma_core", name: "Magma Core", trail: "Вулканический след", cost: 150, color: "#f97316", emissive: "#ea580c", metalness: 0.5, roughness: 0.24 },
  { id: "frost_crystal", name: "Glacier Prism", trail: "Ледяной блеск", cost: 190, color: "#bae6fd", emissive: "#38bdf8", metalness: 0.65, roughness: 0.08 },
  { id: "hyper_nova", name: "Hyper Nova", trail: "Звёздный след", cost: 240, color: "#f43f5e", emissive: "#e879f9", metalness: 0.8, roughness: 0.12 }
];

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildLevel(id) {
  const worldIndex = Math.floor((id - 1) / 15);
  const localIdx = (id - 1) % 15; // 0..14
  const difficulty = (localIdx + 1) / 15; // 0.067..1.0
  const isMilestone5 = (id % 5 === 0);
  const isBoss15 = (id % 15 === 0);
  const rand = seededRand(id * 977 + 131);

  const worldNames = [
    ["Облачный старт", "Зелёный мостик", "Первый трамплин", "Вращающийся брус", "Парящий архипелаг", "Узкий перешеек", "Ступени ветра", "Двойной полёт", "Маятник облаков", "Высотный рывок", "Извилистый путь", "Балки на высоте", "Каскад островов", "Небесный вираж", "Цитадель в облаках"],
    ["Кромка магмы", "Огненный коридор", "Хрупкий настил", "Форсаж над лавой", "Каменный молот", "Трещины земли", "Жаркий подъём", "Мост испытаний", "Синхронный ритм", "Вулканический прыжок", "Огненные ленты", "Тяжёлые молоты", "Обсидиановый путь", "Лавовый шторм", "Сердце вулкана"],
    ["Ледяной спуск", "Скользкий желоб", "Тонкий лёд", "Дрейф льдины", "Вершина инея", "Резкий зигзаг", "Холодный трамплин", "Ледяной коридор", "Скользящие плиты", "Снежный гребень", "Полярный вираж", "Хрупкий мороз", "Ледниковый каскад", "Морозная пропасть", "Корона ледника"],
    ["Неоновый въезд", "Световые барьеры", "Фазовые плиты", "Кибер-мост", "Пульс мегаполиса", "Лазерный лабиринт", "Мерцающий путь", "Высотный неон", "Синхро-сектор", "Турбо-магистраль", "Квантовый прыжок", "Лазерный шторм", "Фазовый каскад", "Башня неона", "Ядро мегаполиса"]
  ];

  const name = worldNames[worldIndex][localIdx] || `Уровень ${id}`;
  const segments = 14 + localIdx * 2 + (isBoss15 ? 4 : 0);

  const platforms = [];
  const obstacles = [];
  const crystals = [];
  const checkpoints = [];

  let curZ = 0;
  let curY = 0;
  let curX = 0;

  // Starting platform
  platforms.push({
    x: 0, y: 0, z: -8,
    w: 7.5, h: 1.4, d: 18,
    kind: "normal"
  });
  curZ = 1.5;

  const cp1Idx = Math.floor(segments * 0.34);
  const cp2Idx = Math.floor(segments * 0.68);

  for (let i = 0; i < segments; i++) {
    const gap = (i === 0 ? 2.6 : 2.8 + difficulty * 1.4 + rand() * 0.7);
    curZ += gap;

    // Gentle lateral offset kept within reachable bounds
    const deltaX = (rand() - 0.5) * (3.6 + difficulty * 2.2);
    curX = Math.max(-5.5, Math.min(5.5, curX + deltaX));

    // Gentle elevation changes
    const deltaY = (rand() - 0.45) * 1.3;
    curY = Math.max(-2.5, Math.min(4.0, curY + deltaY));

    const segLen = 9 + rand() * 5 + (isBoss15 ? 2 : 0);
    const baseWidth = Math.max(4.4, 7.2 - difficulty * 2.1 - (isMilestone5 ? 0.5 : 0));

    let kind = "normal";
    let extra = {};

    if (worldIndex === 0) {
      if (i % 4 === 1 && segLen > 9.5) {
        kind = "ramp";
        extra = { slopeAngle: 0.14 };
      } else if (i % 5 === 2 && i > 1) {
        kind = "moving";
        extra = { axis: "x", range: 2.2 + difficulty * 1.1, speed: 1.5 + difficulty * 0.9, phase: i * 1.1 };
      }
    } else if (worldIndex === 1) {
      if (i % 4 === 1) {
        kind = "boost";
      } else if (i % 4 === 2 && i > 1) {
        kind = "crumble";
        extra = { crumbleDelay: 0.65, respawnDelay: 2.6 };
      }
    } else if (worldIndex === 2) {
      kind = "ice";
      if (i % 4 === 2 && i > 1) {
        kind = "moving";
        extra = { axis: "x", range: 2.4, speed: 1.7 + difficulty * 0.8, phase: i * 0.9 };
      } else if (i % 5 === 3) {
        kind = "ramp";
        extra = { slopeAngle: 0.13 };
      }
    } else if (worldIndex === 3) {
      if (i % 3 === 1 && i > 1) {
        kind = "phase";
        extra = { period: 2.8, duty: 0.62, phase: i * 0.85 };
      } else if (i % 4 === 2) {
        kind = "boost";
      }
    }

    const centerZ = curZ + segLen * 0.5;
    platforms.push({
      x: Number(curX.toFixed(2)),
      y: Number(curY.toFixed(2)),
      z: Number(centerZ.toFixed(2)),
      w: Number(baseWidth.toFixed(2)),
      h: 1.3,
      d: Number(segLen.toFixed(2)),
      kind,
      ...extra
    });

    // Place crystals along platform or gap
    const crystalCount = (i % 2 === 0) ? 2 : 1;
    for (let c = 0; c < crystalCount; c++) {
      const cz = centerZ + (c === 0 ? -segLen * 0.2 : segLen * 0.2);
      const cx = curX + (rand() - 0.5) * Math.max(0.5, baseWidth - 2.4);
      crystals.push({
        x: Number(cx.toFixed(2)),
        y: Number((curY + 1.55).toFixed(2)),
        z: Number(cz.toFixed(2))
      });
    }

    // Add obstacles on non-checkpoint segments
    if (i !== cp1Idx && i !== cp2Idx && i > 0) {
      if (worldIndex === 0 && (i % 3 === 0 || isBoss15)) {
        obstacles.push({
          type: "spinner",
          x: Number(curX.toFixed(2)),
          y: Number((curY + 1.25).toFixed(2)),
          z: Number(centerZ.toFixed(2)),
          length: Math.min(baseWidth - 0.8, 5.2),
          speed: (1.6 + difficulty * 1.4) * (i % 2 === 0 ? 1 : -1),
          phase: i * 0.7
        });
      } else if (worldIndex === 1) {
        if (i % 3 === 0) {
          obstacles.push({
            type: "fire",
            x: Number(curX.toFixed(2)),
            y: Number((curY + 0.75).toFixed(2)),
            z: Number(centerZ.toFixed(2)),
            w: Math.max(1.8, baseWidth * 0.45),
            h: 0.4,
            d: 2.2
          });
        } else if (i % 4 === 3 || isBoss15) {
          obstacles.push({
            type: "hammer",
            x: Number(curX.toFixed(2)),
            y: Number((curY + 3.4).toFixed(2)),
            z: Number(centerZ.toFixed(2)),
            swingAmp: 0.85 + difficulty * 0.35,
            speed: 2.1 + difficulty * 1.1,
            phase: i * 1.2
          });
        }
      } else if (worldIndex === 2 && (i % 3 === 0 || isBoss15)) {
        obstacles.push({
          type: "spinner",
          x: Number(curX.toFixed(2)),
          y: Number((curY + 1.25).toFixed(2)),
          z: Number(centerZ.toFixed(2)),
          length: Math.min(baseWidth - 0.9, 4.8),
          speed: (1.8 + difficulty * 1.3) * (i % 2 === 0 ? 1 : -1),
          phase: i * 0.5
        });
      } else if (worldIndex === 3 && (i % 2 === 0 || isBoss15)) {
        obstacles.push({
          type: "laser",
          x: Number(curX.toFixed(2)),
          y: Number((curY + 1.15).toFixed(2)),
          z: Number(centerZ.toFixed(2)),
          w: Math.max(2.2, baseWidth - 0.8),
          h: 1.1,
          d: 0.55,
          period: 2.4,
          phase: i * 0.9
        });
      }
    }

    if (i === cp1Idx || i === cp2Idx) {
      checkpoints.push({
        x: Number(curX.toFixed(2)),
        y: Number((curY + 0.65).toFixed(2)),
        z: Number(centerZ.toFixed(2))
      });
    }

    curZ += segLen;
  }

  // Finish platform
  const finishZ = curZ + 3.2;
  platforms.push({
    x: Number(curX.toFixed(2)),
    y: Number(curY.toFixed(2)),
    z: Number((finishZ + 4.5).toFixed(2)),
    w: 8.5,
    h: 1.5,
    d: 11,
    kind: "finish"
  });

  const totalCrystals = crystals.length;
  const crystalTarget = Math.max(1, Math.ceil(totalCrystals * 0.7));
  const parTime = Number((14 + segments * 1.65 - localIdx * 0.25).toFixed(1));

  return {
    id,
    worldIndex,
    name,
    spawn: { x: 0, y: 1.5, z: -3 },
    finish: { x: Number(curX.toFixed(2)), y: Number((curY + 0.75).toFixed(2)), z: Number((finishZ + 4.5).toFixed(2)) },
    fallY: Math.min(-10, curY - 11),
    platforms,
    obstacles,
    crystals,
    checkpoints,
    crystalTarget,
    parTime
  };
}

export const LEVELS = Array.from({ length: 60 }, (_, idx) => buildLevel(idx + 1));
