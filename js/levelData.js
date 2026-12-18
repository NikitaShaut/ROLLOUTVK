export const WORLDS = [

{
  id: 0,
  code: "SKY ISLANDS",
  name: "Sky Islands",
  titleRu: "Небесные острова",
  subtitle: "Парящие зелёные острова, широкие дороги, плавные повороты и вращающиеся балки над облаками.",
  levelRange: [1, 15],
  skyTop: "#477da8",
  skyBottom: "#d9e8ed",
  fogColor: "#b7d1dc",
  fogNear: 45,
  fogFar: 155,
  ambientColor: "#e5eee8",
  sunColor: "#fff1d6",
  platformMain: "#91a978",
  platformSide: "#665c50",
  accentColor: "#e9bd72"
},

  {
    id: 1,
    code: "LAVA WORLD",
    name: "Lava World",
    titleRu: "Вулканический мир",
    subtitle: "Раскалённые трассы, ускорители, огненные препятствия и движущиеся молоты.",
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
    subtitle: "Скользкие ледяные дороги, инерция, плавные повороты и подвижные препятствия.",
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
    subtitle: "Футуристичные магистрали, исчезающие секции, лазерные барьеры и неоновые тоннели.",
    levelRange: [46, 60],
    skyTop: " #070615",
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
  const localIdx = (id - 1) % 15;
  const difficulty = (localIdx + 1) / 15;
  const isMilestone5 = id % 5 === 0;
  const isBoss15 = id % 15 === 0;
  const rand = seededRand(id * 977 + 131);

  const worldNames = [
    ["Облачный старт", "Зелёный маршрут", "Первый вираж", "Вращающийся брус", "Парящий путь", "Узкий перешеек", "Ступени ветра", "Длинный поворот", "Маятник облаков", "Высотный рывок", "Извилистая дорога", "Балки на высоте", "Каскад островов", "Небесный вираж", "Цитадель в облаках"],
    ["Кромка магмы", "Огненный коридор", "Хрупкий настил", "Форсаж над лавой", "Каменный молот", "Трещины земли", "Жаркий подъём", "Мост испытаний", "Синхронный ритм", "Огненные ленты", "Лавовые изгибы", "Тяжёлые молоты", "Обсидиановый путь", "Лавовый шторм", "Сердце вулкана"],
    ["Ледяной спуск", "Скользкий желоб", "Тонкий лёд", "Дрейф льдины", "Вершина инея", "Резкий зигзаг", "Холодный маршрут", "Ледяной коридор", "Скользящие плиты", "Снежный гребень", "Полярный вираж", "Хрупкий мороз", "Ледниковый каскад", "Морозная пропасть", "Корона ледника"],
    ["Неоновый въезд", "Световые барьеры", "Фазовые плиты", "Кибер-мост", "Пульс мегаполиса", "Лазерный лабиринт", "Мерцающий путь", "Высотный неон", "Синхро-сектор", "Турбо-магистраль", "Квантовый маршрут", "Лазерный шторм", "Фазовый каскад", "Башня неона", "Ядро мегаполиса"]
  ];

  const name = worldNames[worldIndex][localIdx];
  const segmentCount = 13 + localIdx * 2 + (isBoss15 ? 3 : 0);

  const platforms = [];
  const obstacles = [];
  const crystals = [];
  const checkpoints = [];

  const trackWidth = Math.max(
    7.2,
    10.5 - difficulty * 1.7 - (isMilestone5 ? 0.4 : 0)
  );

  const segmentLength = 11.5;
  const overlap = 0.45;

  let curX = 0;
  let curZ = 0;

  // Широкая стартовая площадка.
  platforms.push({
    x: 0,
    y: 0,
    z: -8,
    w: trackWidth + 1,
    h: 1.4,
    d: 18.5,
    kind: "normal"
  });

  const cp1Idx = Math.floor(segmentCount * 0.34);
  const cp2Idx = Math.floor(segmentCount * 0.68);

  for (let i = 0; i < segmentCount; i++) {
   // Выраженные длинные повороты трассы.
      const turnAmplitude = 7 + difficulty * 2.5;
      const turnWave = Math.sin(i * 0.48 + id * 0.17);
      const targetX = turnWave * turnAmplitude;

      curX += (targetX - curX) * 0.48;
      curX += (rand() - 0.5) * 0.08;
      curX = Math.max(-8.5, Math.min(8.5, curX));

    // Высота трассы остаётся постоянной:
    // никаких трамплинов и обязательных прыжков.
    const centerZ = curZ + segmentLength / 2;

    // Чередование широких и узких участков.
    let localWidth = trackWidth;

    if (i % 6 === 3 || i % 7 === 5) {
      localWidth -= 0.8 + difficulty * 0.45;
    }

    if (i % 9 === 7) {
      localWidth += 0.65;
    }

    localWidth = Math.max(6.2, Math.min(trackWidth + 0.65, localWidth));

    let kind = "normal";

    if (worldIndex === 1 && i % 5 === 2) {
      kind = "boost";
    } else if (worldIndex === 2) {
      kind = "ice";
    } else if (worldIndex === 3 && i % 5 === 3) {
      kind = "boost";
    }

    // Каждый следующий участок перекрывает предыдущий.
    // Благодаря этому между секциями нет пропастей.
    platforms.push({
      x: Number(curX.toFixed(2)),
      y: 0,
      z: Number(centerZ.toFixed(2)),
      w: Number(localWidth.toFixed(2)),
      h: 1.4,
      d: segmentLength + overlap,
      kind
    });

    // Кристаллы располагаются прямо над дорогой.
    const crystalCount = i % 2 === 0 ? 2 : 1;

    for (let c = 0; c < crystalCount; c++) {
      const offsetZ = c === 0 ? -2.4 : 2.4;
      const offsetX = (rand() - 0.5) * (localWidth * 0.42);

      crystals.push({
        x: Number((curX + offsetX).toFixed(2)),
        y: 1.55,
        z: Number((centerZ + offsetZ).toFixed(2))
      });
    }

    // Контрольные точки на безопасных участках.
    if (i === cp1Idx || i === cp2Idx) {
      checkpoints.push({
        x: Number(curX.toFixed(2)),
        y: 0.7,
        z: Number(centerZ.toFixed(2))
      });
    }

    // Препятствия остаются на самой трассе.
    // Их можно объехать джойстиком влево или вправо.
    if (i > 1 && i !== cp1Idx && i !== cp2Idx) {
      if (worldIndex === 0 && i % 4 === 2) {
        obstacles.push({
          type: "spinner",
          x: Number(curX.toFixed(2)),
          y: 1.2,
          z: Number(centerZ.toFixed(2)),
          length: Math.min(localWidth - 1, 5.2),
          speed: 1.7 + difficulty,
          phase: i * 0.7
        });
      }

      if (worldIndex === 1 && i % 4 === 2) {
        obstacles.push({
          type: "fire",
          x: Number(curX.toFixed(2)),
          y: 0.8,
          z: Number(centerZ.toFixed(2)),
          w: Math.max(1.8, localWidth * 0.34),
          h: 0.5,
          d: 1.8
        });
      }

      if (worldIndex === 2 && i % 4 === 2) {
        obstacles.push({
          type: "spinner",
          x: Number(curX.toFixed(2)),
          y: 1.2,
          z: Number(centerZ.toFixed(2)),
          length: Math.min(localWidth - 1, 4.8),
          speed: 2 + difficulty,
          phase: i * 0.5
        });
      }

      if (worldIndex === 3 && i % 4 === 2) {
        obstacles.push({
          type: "laser",
          x: Number(curX.toFixed(2)),
          y: 1.2,
          z: Number(centerZ.toFixed(2)),
          w: localWidth - 1,
          h: 1.1,
          d: 0.55,
          period: 2.4,
          phase: i * 0.9
        });
      }
    }

    curZ += segmentLength - overlap;
  }

  // Финишная площадка также перекрывает последний участок.
  const finishZ = curZ + 5.5;

  platforms.push({
    x: Number(curX.toFixed(2)),
    y: 0,
    z: finishZ,
    w: trackWidth + 1.5,
    h: 1.5,
    d: 15,
    kind: "finish"
  });

  const totalCrystals = crystals.length;
  const crystalTarget = Math.max(1, Math.ceil(totalCrystals * 0.7));
  const parTime = Number((20 + segmentCount * 1.8).toFixed(1));

  return {
    id,
    worldIndex,
    name,
    spawn: { x: 0, y: 1.5, z: -3 },
    finish: {
      x: Number(curX.toFixed(2)),
      y: 0.75,
      z: finishZ
    },
    fallY: -12,
    platforms,
    obstacles,
    crystals,
    checkpoints,
    crystalTarget,
    parTime
  };
}


export const LEVELS = Array.from({ length: 60 }, (_, idx) => buildLevel(idx + 1));
