
import * as THREE from "three";

// ==========================================
// BLOCKVERSE 3D - WORLD GENERATOR
// ==========================================

export function createWorld(scene) {

  const blockGeometry = new THREE.BoxGeometry(1, 1, 1);

  const materials = {
    Grass: [
      new THREE.MeshLambertMaterial({ color: 0x79502f }),
      new THREE.MeshLambertMaterial({ color: 0x79502f }),
      new THREE.MeshLambertMaterial({ color: 0x62bd45 }),
      new THREE.MeshLambertMaterial({ color: 0x80502f }),
      new THREE.MeshLambertMaterial({ color: 0x79502f }),
      new THREE.MeshLambertMaterial({ color: 0x79502f })
    ],

    Dirt: new THREE.MeshLambertMaterial({ color: 0x80502f }),
    Stone: new THREE.MeshLambertMaterial({ color: 0x858585 }),
    Wood: new THREE.MeshLambertMaterial({ color: 0x99602f }),
    Sand: new THREE.MeshLambertMaterial({ color: 0xe4d18a }),
    Leaves: new THREE.MeshLambertMaterial({
      color: 0x318c36,
      transparent: true,
      opacity: 0.95
    }),
    Brick: new THREE.MeshLambertMaterial({ color: 0x9b5145 }),
    Glass: new THREE.MeshLambertMaterial({
      color: 0x91dfff,
      transparent: true,
      opacity: 0.45
    }),
    Snow: new THREE.MeshLambertMaterial({ color: 0xf2f5ff })
  };

  // WORLD DATA

  const blockMap = new Map();
  const blockMeshes = [];

  const WORLD_SIZE = 32;
  const HALF = WORLD_SIZE / 2;

  function key(x, y, z) {
    return `${x},${y},${z}`;
  }

  function getBlock(x, y, z) {
    return blockMap.get(key(x, y, z));
  }

  // ==========================================
  // CREATE BLOCK
  // ==========================================

  function addBlock(x, y, z, type = "Grass") {

    x = Math.round(x);
    y = Math.round(y);
    z = Math.round(z);

    const id = key(x, y, z);

    if (blockMap.has(id)) return null;

    const material = materials[type] || materials.Dirt;

    const mesh = new THREE.Mesh(
      blockGeometry,
      material
    );

    mesh.position.set(x, y, z);

    mesh.castShadow = false;
    mesh.receiveShadow = true;

    mesh.userData = {
      x,
      y,
      z,
      type
    };

    scene.add(mesh);

    blockMap.set(id, mesh);
    blockMeshes.push(mesh);

    return mesh;
  }

  // ==========================================
  // TERRAIN GENERATION
  // ==========================================

  function noise(x, z) {

    return (
      Math.sin(x * 0.25) * 1.5 +
      Math.cos(z * 0.2) * 1.2 +
      Math.sin((x + z) * 0.12) * 1.5 +
      Math.cos((x - z) * 0.16) * 0.8
    );
  }

  function getTerrainHeight(x, z) {

    const height = Math.floor(
      4 + noise(x, z)
    );

    return Math.max(2, Math.min(8, height));
  }

  function generateTerrain() {

    for (let x = -HALF; x < HALF; x++) {

      for (let z = -HALF; z < HALF; z++) {

        const height = getTerrainHeight(x, z);

        for (let y = 0; y < height; y++) {

          let type = "Dirt";

          if (y === height - 1) {
            type = "Grass";
          } else if (y < height - 3) {
            type = "Stone";
          }

          addBlock(x, y, z, type);
        }
      }
    }
  }

  // ==========================================
  // TREE GENERATION
  // ==========================================

  function generateTree(x, z) {

    const ground = getTerrainHeight(x, z);

    // TREE TRUNK

    const trunkHeight = 4;

    for (let y = 0; y < trunkHeight; y++) {
      addBlock(x, ground + y, z, "Wood");
    }

    // TREE LEAVES

    for (let dx = -2; dx <= 2; dx++) {

      for (let dz = -2; dz <= 2; dz++) {

        for (let dy = 2; dy <= 4; dy++) {

          const distance =
            Math.abs(dx) +
            Math.abs(dz) +
            Math.abs(dy - 3);

          if (distance <= 4) {

            addBlock(
              x + dx,
              ground + trunkHeight - 1 + dy - 2,
              z + dz,
              "Leaves"
            );
          }
        }
      }
    }

    addBlock(
      x,
      ground + trunkHeight + 2,
      z,
      "Leaves"
    );
  }

  function generateTrees() {

    const positions = [
      [-11, -9],
      [-8, 5],
      [-5, -12],
      [7, -10],
      [11, 3],
      [9, 11],
      [-12, 12],
      [3, 7],
      [14, -8],
      [-2, 13],
      [13, 13],
      [-14, -3]
    ];

    positions.forEach(([x, z]) => {

      const height = getTerrainHeight(x, z);

      // Keep trees away from the spawn area.

      if (Math.abs(x) < 3 && Math.abs(z - 8) < 3) {
        return;
      }

      generateTree(x, z);
    });
  }

  // ==========================================
  // MOUNTAIN DECORATION
  // ==========================================

  function generateMountains() {

    const positions = [
      [-13, -13],
      [13, -13],
      [-14, 13],
      [14, 13]
    ];

    positions.forEach(([x, z]) => {

      const base = getTerrainHeight(x, z);

      for (let layer = 0; layer < 3; layer++) {

        const radius = 3 - layer;

        for (let dx = -radius; dx <= radius; dx++) {

          for (let dz = -radius; dz <= radius; dz++) {

            if (
              Math.abs(dx) + Math.abs(dz) <= radius + 1
            ) {

              addBlock(
                x + dx,
                base + layer,
                z + dz,
                layer === 2 ? "Snow" : "Stone"
              );
            }
          }
        }
      }
    });
  }

  // ==========================================
  // MINING BLOCKS
  // ==========================================

  function removeBlock(mesh) {

    if (!mesh) return;

    const { x, y, z } = mesh.userData;

    scene.remove(mesh);

    blockMap.delete(key(x, y, z));

    const index = blockMeshes.indexOf(mesh);

    if (index !== -1) {
      blockMeshes.splice(index, 1);
    }
  }

  function mineBlock(hit) {

    if (!hit || !hit.object) return;

    const mesh = hit.object;

    removeBlock(mesh);
  }

  // ==========================================
  // PLACING BLOCKS
  // ==========================================

  function placeBlock(hit, type = "Dirt") {

    if (!hit || !hit.object || !hit.face) return;

    const normal = hit.face.normal.clone();

    normal.transformDirection(hit.object.matrixWorld);

    const x = Math.round(
      hit.object.position.x + normal.x
    );

    const y = Math.round(
      hit.object.position.y + normal.y
    );

    const z = Math.round(
      hit.object.position.z + normal.z
    );

    if (y < 0 || y > 30) return;

    // Prevent placing blocks inside player area.

    if (
      Math.abs(x) < 1 &&
      Math.abs(z - 8) < 1 &&
      y < 5
    ) {
      return;
    }

    addBlock(x, y, z, type);
  }

  // ==========================================
  // COLLISION CHECK
  // ==========================================

  function isSolid(x, y, z) {

    return !!getBlock(
      Math.round(x),
      Math.round(y),
      Math.round(z)
    );
  }

  // ==========================================
  // BUILD THE WORLD
  // ==========================================

  generateTerrain();
  generateMountains();
  generateTrees();

  // ==========================================
  // WORLD INFORMATION
  // ==========================================

  console.log("BLOCKVERSE WORLD GENERATED!");
  console.log("Total blocks:", blockMeshes.length);

  return {

    blockMeshes,

    blockMap,

    addBlock,

    getBlock,

    getTerrainHeight,

    isSolid,

    mineBlock,

    placeBlock,

    spawnY: getTerrainHeight(0, 8) + 1

  };
}
