import * as THREE from "three";
import { WORLDS, BALL_SKINS } from "./levelData.js";
import { BALL_RADIUS } from "./physics.js";
import { createPlatformVisual, createSkyBackdrop } from "./lowPolyVisuals.js";

export class GameRenderer {
  constructor(canvas, saveManager) {
    this.canvas = canvas;
    this.saveManager = saveManager;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 260);

    this.gl = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.gl.setSize(window.innerWidth, window.innerHeight);
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFSoftShadowMap;
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 1.08;

    this.hemiLight = new THREE.HemisphereLight("#e0f2fe", "#1e293b", 0.95);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight("#fffbeb", 1.65);
    this.dirLight.position.set(16, 28, -14);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 95;
    const d = 24;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.levelGroup = new THREE.Group();
    this.scene.add(this.levelGroup);

    this.platformMeshes = new Map();
    this.obstacleMeshes = [];
    this.crystalMeshes = [];
    this.checkpointMeshes = [];
    this.particles = [];
    this.finishRing = null;

    this.ballGroup = new THREE.Group();
    this.ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 36, 28);
    this.ballMat = new THREE.MeshStandardMaterial({
      color: "#0ea5e9",
      emissive: "#0284c7",
      emissiveIntensity: 0.22,
      metalness: 0.35,
      roughness: 0.22
    });
    this.ballMesh = new THREE.Mesh(this.ballGeo, this.ballMat);
    this.ballMesh.castShadow = true;
    this.ballMesh.receiveShadow = true;
    this.ballGroup.add(this.ballMesh);
    this.scene.add(this.ballGroup);

    this.applyBallSkin(this.saveManager.data.equippedBall);
    this.applyWorldTheme(0);

    window.addEventListener("resize", () => this.onResize());
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.gl.setSize(w, h);
    this.gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  }

  applyBallSkin(skinId) {
    const skin = BALL_SKINS.find((s) => s.id === skinId) || BALL_SKINS[0];
    this.ballMat.color.set(skin.color);
    this.ballMat.emissive.set(skin.emissive);
    this.ballMat.emissiveIntensity = 0.28;
    this.ballMat.metalness = skin.metalness;
    this.ballMat.roughness = skin.roughness;
    this.activeTrailColor = skin.emissive || skin.color;
  }

  applyWorldTheme(worldIndex) {
    const world = WORLDS[worldIndex % WORLDS.length];
    this.scene.background = new THREE.Color(world.skyBottom);
    this.scene.fog = new THREE.Fog(world.fogColor, world.fogNear, world.fogFar);
    this.hemiLight.color.set(world.ambientColor);
    this.dirLight.color.set(world.sunColor);
  }

  clearLevel() {
    while (this.levelGroup.children.length > 0) {
      this.levelGroup.remove(this.levelGroup.children[0]);
    }
    this.platformMeshes.clear();
    this.obstacleMeshes = [];
    this.crystalMeshes = [];
    this.checkpointMeshes = [];
    this.finishRing = null;
    this.skyBackdrop = null;
  }

  buildLevel(level) {
    this.clearLevel();
    const world = WORLDS[level.worldIndex % WORLDS.length];
    this.applyWorldTheme(level.worldIndex);

// Low-poly environment
if (level.worldIndex === 0) {
    const backdrop = createSkyBackdrop(level, world);
    this.levelGroup.add(backdrop);
    this.skyBackdrop = backdrop;
} else {
  // Keep the existing distant scenery for other worlds.
  const decorGeo = new THREE.CylinderGeometry(1.5, 0.3, 18, 6);
  const decorMat = new THREE.MeshStandardMaterial({
    color: world.platformSide,
    roughness: 0.85,
    metalness: 0.1
  });

  for (let i = 0; i < 18; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const mesh = new THREE.Mesh(decorGeo, decorMat);
    mesh.position.set(
      side * (16 + (i % 5) * 6),
      -14 - (i % 4) * 5,
      (i / 18) * (level.finish.z + 20)
    );
    mesh.scale.setScalar(0.8 + (i % 3) * 0.55);
    this.levelGroup.add(mesh);
  }
}
    // Platforms
    for (const p of level.platforms) {
     let mesh;

if (level.worldIndex === 0) {
  mesh = createPlatformVisual(p, world);
} else {
  const geo = new THREE.BoxGeometry(p.w, p.h, p.d);

  let color = world.platformMain;
  let emissive = "#000000";
  let emissiveIntensity = 0;

  if (p.kind === "boost") {
    color = "#22c55e";
    emissive = "#16a34a";
    emissiveIntensity = 0.45;
  } else if (p.kind === "crumble") {
    color = "#d97706";
    emissive = "#92400e";
    emissiveIntensity = 0.2;
  } else if (p.kind === "phase") {
    color = "#a855f7";
    emissive = "#7e22ce";
    emissiveIntensity = 0.4;
  } else if (p.kind === "finish") {
    color = "#f59e0b";
    emissive = "#d97706";
    emissiveIntensity = 0.35;
  }

  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity,
    roughness: p.kind === "ice" ? 0.12 : 0.45,
    metalness: p.kind === "ice" ? 0.35 : 0.15
  });

  mesh = new THREE.Mesh(geo, mat);
}

mesh.position.set(p.x, p.y, p.z);

if (p.kind === "ramp") {
  mesh.rotation.x = -(p.slopeAngle || 0.13);
}

mesh.castShadow = true;
mesh.receiveShadow = true;

this.levelGroup.add(mesh);
this.platformMeshes.set(p, mesh);
    }

    // Finish portal ring
    const ringGeo = new THREE.TorusGeometry(2.3, 0.18, 12, 32);
    const ringMat = new THREE.MeshStandardMaterial({
      color: "#fde047",
      emissive: "#facc15",
      emissiveIntensity: 0.7,
      roughness: 0.2
    });
    this.finishRing = new THREE.Mesh(ringGeo, ringMat);
    this.finishRing.position.set(level.finish.x, level.finish.y + 2.3, level.finish.z + 1.5);
    this.levelGroup.add(this.finishRing);

    // Obstacles
    for (const obs of level.obstacles) {
      if (obs.type === "spinner") {
        const geo = new THREE.BoxGeometry(obs.length || 4.5, 0.55, 0.55);
        const mat = new THREE.MeshStandardMaterial({ color: "#f43f5e", emissive: "#be123c", emissiveIntensity: 0.35 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(obs.x, obs.y, obs.z);
        mesh.castShadow = true;
        this.levelGroup.add(mesh);
        this.obstacleMeshes.push({ data: obs, mesh });
      } else if (obs.type === "hammer") {
        const group = new THREE.Group();
        group.position.set(obs.x, obs.y, obs.z);
        const headGeo = new THREE.BoxGeometry(1.5, 1.2, 1.2);
        const headMat = new THREE.MeshStandardMaterial({ color: "#ef4444", emissive: "#991b1b", emissiveIntensity: 0.4 });
        const headMesh = new THREE.Mesh(headGeo, headMat);
        headMesh.position.set(0, -2.2, 0);
        headMesh.castShadow = true;
        group.add(headMesh);
        this.levelGroup.add(group);
        this.obstacleMeshes.push({ data: obs, mesh: group });
      } else {
        const geo = new THREE.BoxGeometry(obs.w || 2, obs.h || 0.8, obs.d || 1);
        const isLaser = obs.type === "laser";
        const mat = new THREE.MeshStandardMaterial({
          color: isLaser ? "#f43f5e" : "#ff5722",
          emissive: isLaser ? "#e11d48" : "#ea580c",
          emissiveIntensity: 0.75,
          transparent: isLaser,
          opacity: isLaser ? 0.82 : 1.0
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(obs.x, obs.y, obs.z);
        this.levelGroup.add(mesh);
        this.obstacleMeshes.push({ data: obs, mesh });
      }
    }

    // Crystals
    const gemGeo = new THREE.OctahedronGeometry(0.45, 0);
    const gemMat = new THREE.MeshStandardMaterial({
      color: "#38bdf8",
      emissive: "#0284c7",
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.2
    });
    level.crystals.forEach((c, idx) => {
      const mesh = new THREE.Mesh(gemGeo, gemMat);
      mesh.position.set(c.x, c.y, c.z);
      this.levelGroup.add(mesh);
      this.crystalMeshes.push({ index: idx, data: c, mesh, collected: false });
    });

    // Checkpoints
    const cpGeo = new THREE.CylinderGeometry(1.35, 1.35, 0.25, 20);
    level.checkpoints.forEach((cp, idx) => {
      const cpMat = new THREE.MeshStandardMaterial({
        color: "#64748b",
        emissive: "#1e293b",
        emissiveIntensity: 0.2
      });
      const mesh = new THREE.Mesh(cpGeo, cpMat);
      mesh.position.set(cp.x, cp.y, cp.z);
      this.levelGroup.add(mesh);
      this.checkpointMeshes.push({ index: idx, data: cp, mesh, activated: false });
    });
  }

  markCheckpointActivated(idx) {
    const item = this.checkpointMeshes[idx];
    if (!item || item.activated) return;
    item.activated = true;
    item.mesh.material.color.set("#22c55e");
    item.mesh.material.emissive.set("#16a34a");
    item.mesh.material.emissiveIntensity = 0.7;
  }

  hideCrystal(idx) {
    const item = this.crystalMeshes[idx];
    if (item && !item.collected) {
      item.collected = true;
      item.mesh.visible = false;
    }
  }

  spawnBurst(pos, colorHex = "#38bdf8", count = 10) {
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 75) break;
      const m = new THREE.Mesh(geo, mat);
      m.position.set(pos.x, pos.y, pos.z);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 7,
        2 + Math.random() * 6,
        (Math.random() - 0.5) * 7
      );
      this.scene.add(m);
      this.particles.push({ mesh: m, vel, life: 0.45 });
    }
  }

  updateVisuals(ballState, level, elapsed, dt) {
        // Slowly drifting clouds.
    if (this.skyBackdrop?.userData.clouds) {
      for (const cloud of this.skyBackdrop.userData.clouds) {
        cloud.position.x += cloud.userData.drift * dt;
      }
    }
    // Ball transform & rolling rotation
    this.ballGroup.position.set(ballState.x, ballState.y, ballState.z);
    const rollDelta = (ballState.vz * dt) / BALL_RADIUS;
    const rollSide = (ballState.vx * dt) / BALL_RADIUS;
    this.ballMesh.rotation.x += rollDelta;
    this.ballMesh.rotation.z -= rollSide;

    // Trail particle on motion
    if (Math.random() < 0.45) {
      this.spawnBurst(
        { x: ballState.x, y: ballState.y - BALL_RADIUS * 0.6, z: ballState.z - BALL_RADIUS * 0.7 },
        this.activeTrailColor || "#38bdf8",
        1
      );
    }

    // Update platforms
    for (const [p, mesh] of this.platformMeshes.entries()) {
      mesh.position.set(p.x, p.y, p.z);
      mesh.visible = Boolean(p.active);
    }

    // Update obstacles
    for (const { data, mesh } of this.obstacleMeshes) {
      if (data.type === "spinner") {
        mesh.rotation.y = elapsed * (data.speed || 2.0) + (data.phase || 0);
      } else if (data.type === "hammer") {
        mesh.rotation.z = Math.sin(elapsed * (data.speed || 2.2) + (data.phase || 0)) * (data.swingAmp || 0.9);
      } else if (data.type === "laser") {
        const period = data.period || 2.4;
        const t = ((elapsed + (data.phase || 0)) % period + period) % period;
        mesh.visible = (t / period) < 0.55;
      }
    }

    // Animate crystals
    for (const item of this.crystalMeshes) {
      if (!item.collected) {
        item.mesh.rotation.y = elapsed * 2.4 + item.index;
        item.mesh.position.y = item.data.y + Math.sin(elapsed * 3.2 + item.index) * 0.14;
      }
    }

    if (this.finishRing) {
      this.finishRing.rotation.z = elapsed * 1.3;
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      } else {
        pt.vel.y -= 16 * dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);
        pt.mesh.scale.setScalar(Math.max(0.05, pt.life / 0.45));
      }
    }

    // Follow directional shadow light
    this.dirLight.position.set(ballState.x + 14, ballState.y + 24, ballState.z - 12);
    this.dirLight.target.position.set(ballState.x, ballState.y, ballState.z + 12);
    this.dirLight.target.updateMatrixWorld();
  }

updateCamera(ballState, steerAxis, dt, isMenu = false) {
  if (isMenu) {
    const t = performance.now() * 0.0005;
    this.camera.position.set(Math.sin(t) * 6.5, 4.2, -9.5);
    this.camera.lookAt(0, 1.1, 1.5);
    return;
  }

  // Камера немного смещается в сторону движения.
  const desiredX = ballState.x * 0.72 + steerAxis * 1.4;
  const desiredY = ballState.y + 4.3;
  const desiredZ = ballState.z - 8.2;

  const smooth = 1 - Math.pow(0.0008, dt);

  this.camera.position.x +=
    (desiredX - this.camera.position.x) * smooth;

  this.camera.position.y +=
    (desiredY - this.camera.position.y) * smooth;

  this.camera.position.z +=
    (desiredZ - this.camera.position.z) * smooth;

  // При ускорении вперёд камера смотрит дальше по трассе.
  const lookAheadZ = Math.max(
    6,
    Math.min(14, 9.5 + (ballState.vz || 0) * 0.4)
  );

  const lookAheadX = ballState.x + (ballState.vx || 0) * 0.2;

  this.camera.lookAt(
    lookAheadX,
    ballState.y + 0.7,
    ballState.z + lookAheadZ
  );
}

  render() {
    this.gl.render(this.scene, this.camera);
  }
}
