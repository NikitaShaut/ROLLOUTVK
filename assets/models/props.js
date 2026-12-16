import * as THREE from "three";

// Процедурные 3D-модели декораций и маркеров для ROLL OUT (assets/models/props.js)
export function createCheckpointBeaconModel() {
  const group = new THREE.Group();

  const baseGeo = new THREE.CylinderGeometry(1.35, 1.55, 0.28, 24);
  const baseMat = new THREE.MeshStandardMaterial({
    color: "#64748b",
    emissive: "#1e293b",
    emissiveIntensity: 0.25,
    metalness: 0.4,
    roughness: 0.35
  });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.receiveShadow = true;
  group.add(base);

  const ringGeo = new THREE.TorusGeometry(1.15, 0.06, 10, 28);
  const ringMat = new THREE.MeshStandardMaterial({
    color: "#94a3b8",
    emissive: "#38bdf8",
    emissiveIntensity: 0.2
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.22;
  group.add(ring);

  return { group, baseMat, ringMat };
}
