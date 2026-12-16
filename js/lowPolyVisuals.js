
import * as THREE from "three";

const ROCK_GEO = new THREE.DodecahedronGeometry(1, 0);
const CLOUD_GEO = new THREE.IcosahedronGeometry(1, 1);

function material(color, roughness = 0.9) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    flatShading: true
  });
}

function seeded(seed) {
  let value = seed || 1;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

export function createPlatformVisual(platform, world) {
  const group = new THREE.Group();

  const grass = material(world.platformMain);
  const rock = material(world.platformSide);
  const rockLight = material("#647b50");
  const edge = material("#344d38");

  const top = new THREE.Mesh(
    new THREE.BoxGeometry(platform.w, platform.h, platform.d),
    grass
  );
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // Large faceted rock mass underneath the platform.
  const body = new THREE.Mesh(ROCK_GEO, rock);
  body.scale.set(
    platform.w * 0.57,
    platform.h * 1.45,
    platform.d * 0.56
  );
  body.position.y = -platform.h * 0.88;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Angular rocky formations along the sides.
  const random = seeded(
    Math.floor(platform.x * 91 + platform.z * 17 + platform.w * 31)
  );

  const count = 4 + Math.floor(random() * 3);

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const stone = new THREE.Mesh(
      ROCK_GEO,
      i % 2 === 0 ? rockLight : edge
    );

    stone.scale.set(
      0.35 + random() * 0.55,
      0.45 + random() * 0.8,
      0.35 + random() * 0.65
    );

    stone.position.set(
      side * (platform.w * 0.38 + random() * 0.35),
      -platform.h * (0.65 + random() * 0.65),
      (random() - 0.5) * platform.d * 0.78
    );

    stone.rotation.set(
      random() * 1.2,
      random() * Math.PI,
      random() * 1.2
    );

    stone.castShadow = true;
    group.add(stone);
  }

  // Thin dark edge under the grassy top.
  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(
      platform.w * 1.01,
      0.16,
      platform.d * 1.01
    ),
    edge
  );
  rim.position.y = -platform.h * 0.43;
  group.add(rim);

  return group;
}

export function createSkyBackdrop(level, world) {
  const group = new THREE.Group();
  const random = seeded(level.id * 7919 + 17);

  const grass = material(world.platformMain);
  const rock = material(world.platformSide);
  const treeDark = material("#315c3a");
  const treeLight = material("#6b994d");
  const cloud = new THREE.MeshStandardMaterial({
    color: "#f0f9ff",
    roughness: 1,
    flatShading: true,
    transparent: true,
    opacity: 0.78
  });

  const finishZ = level.finish.z;

  // Distant floating islands on both sides of the route.
  for (let i = 0; i < 13; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const island = new THREE.Group();

    const size = 1.5 + random() * 2.4;
    const z = -15 + random() * (finishZ + 30);
    const x = side * (13 + random() * 19);
    const y = -2 + random() * 10;

    const islandTop = new THREE.Mesh(
      new THREE.DodecahedronGeometry(size, 0),
      grass
    );
    islandTop.scale.set(1.45, 0.42, 1.2);
    islandTop.position.y = 0.35;
    islandTop.castShadow = true;
    island.add(islandTop);

    const islandRock = new THREE.Mesh(ROCK_GEO, rock);
    islandRock.scale.set(size * 1.25, size * 1.15, size);
    islandRock.position.y = -size * 0.65;
    islandRock.rotation.y = random() * Math.PI;
    islandRock.castShadow = true;
    island.add(islandRock);

    // Small low-poly trees.
    const treeCount = 1 + Math.floor(random() * 3);

    for (let t = 0; t < treeCount; t++) {
      const tree = new THREE.Group();
      const treeHeight = 1.2 + random() * 1.3;

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.14, treeHeight * 0.55, 5),
        edgeMaterial()
      );
      trunk.position.y = treeHeight * 0.28;
      tree.add(trunk);

      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(
          0.55 + random() * 0.3,
          treeHeight,
          5
        ),
        t % 2 === 0 ? treeDark : treeLight
      );
      crown.position.y = treeHeight * 0.85;
      crown.castShadow = true;
      tree.add(crown);

      tree.position.set(
        (random() - 0.5) * size * 1.2,
        0.45,
        (random() - 0.5) * size
      );

      island.add(tree);
    }

    island.position.set(x, y, z);
    group.add(island);
  }

  // Soft low-poly cloud clusters.
  for (let i = 0; i < 22; i++) {
    const puff = new THREE.Mesh(CLOUD_GEO, cloud);
    const side = i % 2 === 0 ? -1 : 1;
    const size = 1.8 + random() * 3.2;

    puff.scale.set(
      size * 1.6,
      size * 0.48,
      size
    );

    puff.position.set(
      side * (9 + random() * 22),
      -4 + random() * 11,
      -12 + random() * (finishZ + 25)
    );

    group.add(puff);
  }

  return group;
}

function edgeMaterial() {
  return material("#493f35");
}
