
import * as THREE from "three";

// ==========================================
// BLOCKVERSE 3D - PLAYER PHYSICS ENGINE
// ==========================================

const PLAYER = {
  speed: 5,
  sprintSpeed: 8,
  jumpForce: 8,
  gravity: 22,
  height: 1.8,
  eyeHeight: 1.62,
  radius: 0.3
};

// ==========================================
// CREATE PLAYER
// ==========================================

export function createPlayer(camera) {

  const player = {
    position: new THREE.Vector3(0, 2.2, 8),

    velocity: new THREE.Vector3(0, 0, 0),

    grounded: false,

    initialized: false,

    camera
  };

  return player;
}

// ==========================================
// COLLISION DETECTION
// ==========================================

function collidesAt(position, world) {

  const radius = PLAYER.radius;
  const height = PLAYER.height;
  const feet = position.y - PLAYER.eyeHeight;

  const minX = Math.floor(position.x - radius);
  const maxX = Math.floor(position.x + radius);

  const minZ = Math.floor(position.z - radius);
  const maxZ = Math.floor(position.z + radius);

  const minY = Math.floor(feet + 0.05);
  const maxY = Math.floor(feet + height - 0.05);

  for (let x = minX; x <= maxX; x++) {
    for (let z = minZ; z <= maxZ; z++) {
      for (let y = minY; y <= maxY; y++) {

        if (world.isSolid(x, y, z)) {
          return true;
        }

      }
    }
  }

  return false;
}

// ==========================================
// GROUND DETECTION
// ==========================================

function checkGround(position, world) {

  const feet = position.y - PLAYER.eyeHeight;

  const samples = [
    [position.x, position.z],
    [position.x - PLAYER.radius, position.z],
    [position.x + PLAYER.radius, position.z],
    [position.x, position.z - PLAYER.radius],
    [position.x, position.z + PLAYER.radius]
  ];

  for (const [x, z] of samples) {

    const blockX = Math.floor(x);
    const blockZ = Math.floor(z);
    const blockY = Math.floor(feet - 0.06);

    if (world.isSolid(blockX, blockY, blockZ)) {
      return true;
    }
  }

  return false;
}

// ==========================================
// MOVEMENT COLLISION
// ==========================================

function moveAxis(player, amount, axis, world) {

  if (amount === 0) return;

  const steps = Math.max(
    1,
    Math.ceil(Math.abs(amount) / 0.2)
  );

  const step = amount / steps;

  for (let i = 0; i < steps; i++) {

    player.position[axis] += step;

    if (collidesAt(player.position, world)) {

      player.position[axis] -= step;

      if (axis === "y") {
        player.velocity.y = 0;
      }

      break;
    }
  }
}

// ==========================================
// UPDATE PLAYER
// ==========================================

export function updatePlayer(
  player,
  delta,
  input,
  camera,
  world
) {

  // INITIAL SPAWN

  if (!player.initialized) {

    const ground = world.getTerrainHeight(0, 8);

    player.position.set(
      0,
      ground + PLAYER.eyeHeight + 0.02,
      8
    );

    player.initialized = true;
  }

  // ========================================
  // MOVEMENT DIRECTION
  // ========================================

  const forward = new THREE.Vector3(
    -Math.sin(camera.rotation.y),
    0,
    -Math.cos(camera.rotation.y)
  );

  const right = new THREE.Vector3(
    Math.cos(camera.rotation.y),
    0,
    -Math.sin(camera.rotation.y)
  );

  const movement = new THREE.Vector3();

  if (input.forward) {
    movement.add(forward);
  }

  if (input.backward) {
    movement.sub(forward);
  }

  if (input.right) {
    movement.add(right);
  }

  if (input.left) {
    movement.sub(right);
  }

  if (movement.lengthSq() > 0) {
    movement.normalize();
  }

  // ========================================
  // WALK / SPRINT
  // ========================================

  const speed = input.sprint
    ? PLAYER.sprintSpeed
    : PLAYER.speed;

  player.velocity.x = movement.x * speed;
  player.velocity.z = movement.z * speed;

  // ========================================
  // GROUND CHECK
  // ========================================

  player.grounded = checkGround(
    player.position,
    world
  );

  // ========================================
  // JUMP
  // ========================================

  if (input.jump && player.grounded) {

    player.velocity.y = PLAYER.jumpForce;

    player.grounded = false;
  }

  // ========================================
  // GRAVITY
  // ========================================

  if (!player.grounded) {

    player.velocity.y -= PLAYER.gravity * delta;

  } else if (player.velocity.y < 0) {

    player.velocity.y = 0;

  }

  // ========================================
  // APPLY MOVEMENT
  // ========================================

  moveAxis(
    player,
    player.velocity.x * delta,
    "x",
    world
  );

  moveAxis(
    player,
    player.velocity.z * delta,
    "z",
    world
  );

  moveAxis(
    player,
    player.velocity.y * delta,
    "y",
    world
  );

  // ========================================
  // UPDATE CAMERA
  // ========================================

  camera.position.copy(player.position);

  // Keep player within world limits.

  player.position.x = THREE.MathUtils.clamp(
    player.position.x,
    -20,
    20
  );

  player.position.z = THREE.MathUtils.clamp(
    player.position.z,
    -20,
    20
  );
}
