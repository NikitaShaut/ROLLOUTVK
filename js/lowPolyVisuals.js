
import * as THREE from "three";

const ROCK_GEO = new THREE.DodecahedronGeometry(1, 0);
const CLOUD_GEO = new THREE.IcosahedronGeometry(1, 1);

function mat(color, roughness = 0.92) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    flatShading: true
  });
}

function seeded(seed) {
  let value = Math.abs(seed) || 1;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function addMesh(group, geometry, material, position, scale, rotation) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addTree(group, x, y, z, size, random, palette) {
  const tree = new THREE.Group();
  const height = size * (1.4 + random() * 0.6);

  addMesh(
    tree,
    new THREE.CylinderGeometry(0.09 * size, 0.16 * size, height * 0.55, 6),
    palette.trunk,
    [0, height * 0.25, 0],
    [1, 1, 1]
  );

  const crownColors = [palette.leaf1, palette.leaf2, palette.leaf3];

  for (let i = 0; i < 3; i++) {
    const radius = size * (0.42 + random() * 0.12);
    const crown = addMesh(
      tree,
      new THREE.IcosahedronGeometry(radius, 1),
      crownColors[i],
      [
        (random() - 0.5) * size * 0.25,
        height * (0.58 + i * 0.18),
        (random() - 0.5) * size * 0.2
      ],
      [1, 0.9 + random() * 0.3, 1]
    );
  }

  tree.position.set(x, y, z);
  group.add(tree);
}

function addBush(group, x, y, z, size, random, palette) {
  const bush = new THREE.Group();

  for (let i = 0; i < 4; i++) {
    addMesh(
      bush,
      ROCK_GEO,
      i % 2 ? palette.leaf1 : palette.leaf2,
      [
        (random() - 0.5) * size,
        random() * size * 0.25,
        (random() - 0.5) * size
      ],
      [
        size * (0.35 + random() * 0.2),
        size * (0.3 + random() * 0.15),
        size * (0.35 + random() * 0.2)
      ],
      [random(), random(), random()]
    );
  }

  bush.position.set(x, y, z);
  group.add(bush);
}

function addFlower(group, x, y, z, random, palette) {
  const flower = new THREE.Group();

  addMesh(
    flower,
    new THREE.CylinderGeometry(0.018, 0.025, 0.32, 5),
    palette.trunk,
    [0, 0.16, 0],
    [1, 1, 1]
  );

  const colors = [palette.flower1, palette.flower2];

  addMesh(
    flower,
    new THREE.IcosahedronGeometry(0.105, 0),
    colors[Math.floor(random() * colors.length)],
    [0, 0.34, 0],
    [1, 1, 1]
  );

  flower.position.set(x, y, z);
  group.add(flower);
}


function createIslandTop(width, depth, height) {
  const shape = new THREE.Shape();

  const x = width * 0.5;
  const z = depth * 0.5;

  shape.moveTo(-x * 0.65, -z);
  shape.quadraticCurveTo(-x * 0.95, -z * 1.05, -x, -z * 0.55);
  shape.quadraticCurveTo(-x * 1.04, 0, -x * 0.88, z * 0.55);
  shape.quadraticCurveTo(-x * 0.75, z * 1.03, -x * 0.35, z);
  shape.quadraticCurveTo(0, z * 1.06, x * 0.4, z * 0.92);
  shape.quadraticCurveTo(x * 1.02, z * 0.8, x, z * 0.25);
  shape.quadraticCurveTo(x * 1.05, -z * 0.35, x * 0.72, -z * 0.82);
  shape.quadraticCurveTo(x * 0.25, -z * 1.05, -x * 0.2, -z * 0.92);
  shape.quadraticCurveTo(-x * 0.5, -z * 0.85, -x * 0.65, -z);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.12,
    bevelThickness: 0.08,
    curveSegments: 5
  });

  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -height / 2, 0);

  return geometry;
}


export function createRoadVisual(platform, world) {
  const group = new THREE.Group();

  const colors = {
    normal: world.platformMain,
    boost: "#55c878",
    ice: "#8bd5e8",
    crumble: "#d99a55",
    phase: "#a77be8",
    finish: "#f0c46e"
  };

  const topColor = colors[platform.kind] || world.platformMain;

  const topMat = new THREE.MeshStandardMaterial({
    color: topColor,
    roughness: platform.kind === "ice" ? 0.2 : 0.72,
    metalness: platform.kind === "ice" ? 0.3 : 0.08,
    flatShading: true
  });

  const sideMat = mat(world.platformSide);
  const curbMat = mat(
    platform.kind === "ice" ? "#dff7ff" : "#e4d4b5"
  );

  // Скруглённая форма дорожного полотна.
  const shape = new THREE.Shape();
  const w = platform.w * 0.5;
  const d = platform.d * 0.5;
  const r = Math.min(0.45, w * 0.12, d * 0.12);

  shape.moveTo(-w + r, -d);
  shape.lineTo(w - r, -d);
  shape.quadraticCurveTo(w, -d, w, -d + r);
  shape.lineTo(w, d - r);
  shape.quadraticCurveTo(w, d, w - r, d);
  shape.lineTo(-w + r, d);
  shape.quadraticCurveTo(-w, d, -w, d - r);
  shape.lineTo(-w, -d + r);
  shape.quadraticCurveTo(-w, -d, -w + r, -d);

  const roadGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: platform.h,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.1,
    bevelThickness: 0.07,
    curveSegments: 5
  });

  roadGeometry.rotateX(-Math.PI / 2);
  roadGeometry.translate(0, -platform.h * 0.5, 0);

  const road = new THREE.Mesh(roadGeometry, topMat);
  road.castShadow = true;
  road.receiveShadow = true;
  group.add(road);

  // Тёмная массивная нижняя часть дороги.
  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(
      platform.w * 1.025,
      platform.h * 0.65,
      platform.d * 0.98
    ),
    sideMat
  );

  foundation.position.y = -platform.h * 0.72;
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  group.add(foundation);

  // Невысокие боковые борта.
  const curbGeometry = new THREE.BoxGeometry(
    0.3,
    0.42,
    platform.d * 0.96
  );

  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(curbGeometry, curbMat);

    curb.position.set(
      side * (platform.w * 0.5 - 0.15),
      0.24,
      0
    );

    curb.castShadow = true;
    curb.receiveShadow = true;
    group.add(curb);
  }

  // Прерывистая центральная разметка.
  const stripeMat = new THREE.MeshStandardMaterial({
    color: "#f8f2d8",
    roughness: 0.7
  });

  const stripeCount = Math.max(2, Math.floor(platform.d / 4));

  for (let i = 0; i < stripeCount; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.025, 1.35),
      stripeMat
    );

    stripe.position.set(
      0,
      platform.h * 0.5 + 0.025,
      -platform.d * 0.5 + (i + 0.5) * (platform.d / stripeCount)
    );

    group.add(stripe);
  }

  // Дополнительные световые вставки на специальных участках.
  if (platform.kind === "boost" || platform.kind === "ice") {
    const accentMat = new THREE.MeshStandardMaterial({
      color: platform.kind === "boost" ? "#bbf7d0" : "#e0f7ff",
      emissive: platform.kind === "boost" ? "#16a34a" : "#38bdf8",
      emissiveIntensity: 0.35
    });

    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.035, platform.d * 0.75),
        accentMat
      );

      strip.position.set(
        side * (platform.w * 0.5 - 0.55),
        platform.h * 0.5 + 0.035,
        0
      );

      group.add(strip);
    }
  }

  return group;
}


export function createPlatformVisual(platform, world) {
  const group = new THREE.Group();
  const random = seeded(
    Math.floor(platform.x * 91 + platform.z * 17 + platform.w * 31)
  );

  const grass = mat(world.platformMain);
    const specialColors = {
    boost: "#55c878",
    crumble: "#d99a55",
    phase: "#a77be8",
    ice: "#8bd5e8",
    finish: "#f0c46e"
  };

  const surfaceMaterial = specialColors[platform.kind]
    ? mat(specialColors[platform.kind])
    : grass;
  const grassLight = mat("#a9bd87");
  const rock = mat(world.platformSide);
  const rockLight = mat("#81776a");
  const rockDark = mat("#4e514b");
  const soil = mat("#80694e");
  const edge = mat("#414942");

  // Main playable surface.
  const top = addMesh(
    group,
    createIslandTop(platform.w, platform.d, platform.h),
    surfaceMaterial,
    [0, 0, 0],
    [1, 1, 1]
  );

  // Organic warm soil layer under the grass.
  addMesh(
    group,
    createIslandTop(
      platform.w * 1.015,
      platform.d * 1.015,
      platform.h * 0.65
    ),
    soil,
    [0, -platform.h * 0.72, 0],
    [1, 1, 1]
  );

  // Organic rocky island body underneath.
  const body = addMesh(
    group,
    createIslandTop(
      platform.w * 1.12,
      platform.d * 1.1,
      platform.h * 1.8
    ),
    rock,
    [0, -platform.h * 1.35, 0],
    [1, 1, 1],
    [0, random() * 0.15, 0]
  );

  // Large angular cliff faces around the island underside.
  const count = 9 + Math.floor(random() * 4);

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const size = 0.45 + random() * 0.55;

    const radialX = platform.w * (0.28 + random() * 0.16);
    const radialZ = platform.d * (0.28 + random() * 0.16);

    addMesh(
      group,
      ROCK_GEO,
      i % 4 === 0 ? rockLight : (i % 3 === 0 ? rock : rockDark),
      [
        Math.cos(angle) * radialX,
        -platform.h * (1.0 + random() * 0.75),
        Math.sin(angle) * radialZ
      ],
      [
        size * 1.25,
        size * (1.4 + random() * 0.8),
        size * 1.1
      ],
      [random() * 0.5, angle + random() * 0.4, random() * 0.5]
    );
  }

  // A few long stone ledges beneath the rim.
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;

    addMesh(
      group,
      ROCK_GEO,
      i % 2 ? rockDark : rockLight,
      [
        Math.cos(angle) * platform.w * 0.32,
        -platform.h * (0.72 + random() * 0.25),
        Math.sin(angle) * platform.d * 0.32
      ],
      [
        platform.w * 0.16,
        platform.h * 0.55,
        platform.d * 0.16
      ],
      [random() * 0.4, angle, random() * 0.4]
    );
  }

  // Small grass accents along the outer edges only.
  for (let i = 0; i < 8; i++) {
    const side = i % 2 === 0 ? -1 : 1;

    addMesh(
      group,
      new THREE.DodecahedronGeometry(0.25, 0),
      grassLight,
      [
        side * platform.w * (0.43 + random() * 0.035),
        platform.h * 0.47,
        (random() - 0.5) * platform.d * 0.8
      ],
      [0.7 + random() * 0.4, 0.2, 0.7 + random() * 0.4]
    );
  }
  return group;
}
  

export function createSkyBackdrop(level, world) {
    const group = new THREE.Group();
        group.userData.clouds = [];
    // Gradient sky dome.
  const skyGeometry = new THREE.SphereGeometry(180, 32, 24);

  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(world.skyTop) },
      bottomColor: { value: new THREE.Color(world.skyBottom) }
    },
    vertexShader: `
      varying vec3 vWorldPosition;

      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;

      void main() {
        float height = normalize(vWorldPosition).y;
        float gradient = smoothstep(-0.25, 0.85, height);
        vec3 color = mix(bottomColor, topColor, gradient);

        gl_FragColor = vec4(color, 1.0);
      }
    `
  });

  const skyDome = new THREE.Mesh(skyGeometry, skyMaterial);
  skyDome.renderOrder = -1000;
  group.add(skyDome);

  // Warm low-poly sun with a golden corona.
  const sun = new THREE.Group();

  // Soft outer atmosphere.
  const sunGlowOuter = new THREE.Mesh(
    new THREE.SphereGeometry(12, 20, 12),
    new THREE.MeshBasicMaterial({
      color: "#ff9f43",
      transparent: true,
      opacity: 0.09,
      depthWrite: false
    })
  );

  const sunGlowInner = new THREE.Mesh(
    new THREE.SphereGeometry(7, 16, 10),
    new THREE.MeshBasicMaterial({
      color: "#ffbd59",
      transparent: true,
      opacity: 0.2,
      depthWrite: false
    })
  );

  // Faceted golden sun disc.
  const sunCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(4.5, 2),
    new THREE.MeshBasicMaterial({
      color: "#ffc45e"
    })
  );

  sun.add(sunGlowOuter, sunGlowInner, sunCore);

  // Short stylized sun rays.
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const ray = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 1.8, 4),
      new THREE.MeshBasicMaterial({
        color: "#ffd27a",
        transparent: true,
        opacity: 0.75
      })
    );

    ray.position.set(
      Math.cos(angle) * 5.3,
      Math.sin(angle) * 5.3,
      0
    );
    ray.rotation.z = angle - Math.PI / 2;
    sun.add(ray);
  }

  sun.position.set(-42, 28, 90);
  group.add(sun);

  // Warm sunlight softly illuminates nearby clouds.
  const sunLight = new THREE.PointLight("#ffbd72", 2.2, 95, 2);
  sunLight.position.copy(sun.position);
  group.add(sunLight);
  const random = seeded(level.id * 7919 + 17);
  const finishZ = level.finish.z;

  const palette = {
    trunk: mat("#70523e"),
    leaf1: mat("#557e4e"),
    leaf2: mat("#789c59"),
    leaf3: mat("#9bb66c"),
    flower1: mat("#f0c77b"),
    flower2: mat("#d98e86")
  };

  const grass = mat("#91a978");
  const grassLight = mat("#b0c38b");
  const rock = mat("#746b60");
  const rockLight = mat("#938575");
  const rockDark = mat("#514f4a");

  const cloudMaterials = [
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 1,
      flatShading: true
    }),
    new THREE.MeshStandardMaterial({
      color: "#e5eef0",
      roughness: 1,
      flatShading: true
    })
  ];

  // Distant floating islands.
  for (let i = 0; i < 18; i++) {
    const island = new THREE.Group();
    const size = 2.2 + random() * 3.2;
    const side = i % 2 === 0 ? -1 : 1;

    // Top grassy layer.
    addMesh(
      island,
      new THREE.DodecahedronGeometry(size, 1),
      grass,
      [0, 0.3, 0],
      [1.5, 0.38, 1.2],
      [0, random() * Math.PI, 0]
    );

    // Uneven rocky underside.
    addMesh(
      island,
      ROCK_GEO,
      rock,
      [0, -size * 0.55, 0],
      [size * 1.25, size * 1.15, size],
      [random() * 0.3, random() * Math.PI, random() * 0.3]
    );

    // Extra rock faces.
    for (let r = 0; r < 5; r++) {
      const angle = (r / 5) * Math.PI * 2;
      const stoneSize = size * (0.18 + random() * 0.13);

      addMesh(
        island,
        ROCK_GEO,
        r % 2 ? rockLight : rockDark,
        [
          Math.cos(angle) * size * 0.7,
          -size * (0.4 + random() * 0.45),
          Math.sin(angle) * size * 0.6
        ],
        [stoneSize, stoneSize * 1.4, stoneSize],
        [random(), random(), random()]
      );
    }

    // Trees and vegetation on the islands.
    const treeCount = 2 + Math.floor(random() * 4);

    for (let t = 0; t < treeCount; t++) {
      const x = (random() - 0.5) * size * 1.25;
      const z = (random() - 0.5) * size * 0.85;

      addTree(
        island,
        x,
        0.52,
        z,
        0.7 + random() * 0.65,
        random,
        palette
      );

      if (random() > 0.35) {
        addBush(island, x + 0.65, 0.5, z + 0.3, 0.55, random, palette);
      }
    }

    // Scattered flowers.
    for (let f = 0; f < 5; f++) {
      addFlower(
        island,
        (random() - 0.5) * size * 1.15,
        0.53,
        (random() - 0.5) * size * 0.8,
        random,
        palette
      );
    }

    island.position.set(
      side * (13 + random() * 22),
      -3 + random() * 12,
      -18 + random() * (finishZ + 36)
    );

    island.rotation.y = random() * Math.PI;
    group.add(island);
  }

  // Large layered cloud formations.
  for (let i = 0; i < 30; i++) {
    const cloud = new THREE.Group();
    const size = 2 + random() * 3.5;

    for (let p = 0; p < 5; p++) {
      addMesh(
        cloud,
        CLOUD_GEO,
        cloudMaterials[p % 2],
        [
          (random() - 0.5) * size * 1.5,
          random() * size * 0.3,
          (random() - 0.5) * size * 0.9
        ],
        [
          size * (0.55 + random() * 0.4),
          size * (0.3 + random() * 0.15),
          size * (0.45 + random() * 0.35)
        ]
      );
    }

    const side = i % 2 === 0 ? -1 : 1;

    cloud.position.set(
      side * (10 + random() * 25),
      -5 + random() * 12,
      -15 + random() * (finishZ + 30)
    );

    cloud.userData.drift = 0.12 + random() * 0.1;
    group.userData.clouds.push(cloud);
    group.add(cloud);
  }

  // High distant cloud layer.
  for (let i = 0; i < 12; i++) {
    const cloud = new THREE.Group();
    const size = 3 + random() * 4;

    for (let p = 0; p < 4; p++) {
      addMesh(
        cloud,
        CLOUD_GEO,
        cloudMaterials[p % 2],
        [
          (random() - 0.5) * size * 1.8,
          random() * size * 0.2,
          (random() - 0.5) * size
        ],
        [
          size * (0.7 + random() * 0.5),
          size * 0.18,
          size * (0.4 + random() * 0.4)
        ]
      );
    }

    const side = i % 2 === 0 ? -1 : 1;

    cloud.position.set(
      side * (18 + random() * 24),
      7 + random() * 9,
      -10 + random() * (finishZ + 20)
    );

    group.add(cloud);
  }

  return group;
}
// 21