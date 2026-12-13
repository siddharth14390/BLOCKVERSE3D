
import * as THREE from "three";

import { createWorld } from "./world.js";
import { createPlayer, updatePlayer } from "./player.js";

// ==========================================
// BLOCKVERSE 3D - MAIN GAME ENGINE
// ==========================================

// GAME SETTINGS
const SETTINGS = {
  renderDistance: 65,
  sensitivity: 0.002,
  moveSpeed: 5,
  jumpForce: 8,
  gravity: 22
};

// DOM
const game = document.getElementById("game");
const loading = document.getElementById("loading");
const startScreen = document.getElementById("startScreen");
const pauseScreen = document.getElementById("pauseScreen");
const playBtn = document.getElementById("playBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const hotbar = document.getElementById("hotbar");
const coordinates = document.getElementById("coordinates");

// ==========================================
// THREE.JS ENGINE
// ==========================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 30, 85);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  150
);

camera.rotation.order = "YXZ";

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setSize(window.innerWidth, window.innerHeight);

renderer.setPixelRatio(
  Math.min(window.devicePixelRatio, 1.5)
);

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

game.prepend(renderer.domElement);

// ==========================================
// LIGHTING
// ==========================================

const ambientLight = new THREE.HemisphereLight(
  0xc6e7ff,
  0x607044,
  2
);

scene.add(ambientLight);

const sun = new THREE.DirectionalLight(
  0xfff3d6,
  2.5
);

sun.position.set(30, 60, 20);
sun.castShadow = true;

sun.shadow.mapSize.set(1024, 1024);

sun.shadow.camera.left = -40;
sun.shadow.camera.right = 40;
sun.shadow.camera.top = 40;
sun.shadow.camera.bottom = -40;

scene.add(sun);

// ==========================================
// WORLD GENERATION
// ==========================================

const world = createWorld(scene);

// ==========================================
// PLAYER
// ==========================================

const player = createPlayer(camera);

camera.position.set(0, 2.2, 8);

player.position.set(0, 2.2, 8);

// ==========================================
// GAME VARIABLES
// ==========================================

let gameStarted = false;
let paused = false;
let selectedBlock = 0;

const keys = {};

const joystick = {
  x: 0,
  y: 0
};

const blockTypes = [
  { name: "Grass", icon: "🟩" },
  { name: "Dirt", icon: "🟫" },
  { name: "Stone", icon: "⬜" },
  { name: "Wood", icon: "🪵" },
  { name: "Sand", icon: "🟨" },
  { name: "Leaves", icon: "🌿" },
  { name: "Brick", icon: "🧱" },
  { name: "Glass", icon: "🔷" },
  { name: "Snow", icon: "❄️" }
];

// ==========================================
// HOTBAR
// ==========================================

function createHotbar() {
  hotbar.innerHTML = "";

  blockTypes.forEach((block, index) => {
    const slot = document.createElement("div");

    slot.className = "hotbar-slot";

    if (index === selectedBlock) {
      slot.classList.add("active");
    }

    slot.innerHTML = `
      ${block.icon}
      <span>${index + 1}</span>
    `;

    slot.addEventListener("click", () => {
      selectBlock(index);
    });

    hotbar.appendChild(slot);
  });
}

function selectBlock(index) {
  if (index < 0 || index >= blockTypes.length) return;

  selectedBlock = index;

  createHotbar();
}

createHotbar();

// ==========================================
// START GAME
// ==========================================

function startGame() {
  gameStarted = true;
  paused = false;

  startScreen.classList.add("hidden");
  pauseScreen.classList.add("hidden");

  if (!isMobile()) {
    renderer.domElement.requestPointerLock?.();
  }
}

playBtn.addEventListener("click", startGame);

resumeBtn.addEventListener("click", () => {
  paused = false;
  pauseScreen.classList.add("hidden");

  if (!isMobile()) {
    renderer.domElement.requestPointerLock?.();
  }
});

function pauseGame() {
  if (!gameStarted || paused) return;

  paused = true;

  pauseScreen.classList.remove("hidden");

  if (document.pointerLockElement) {
    document.exitPointerLock();
  }
}

pauseBtn.addEventListener("click", pauseGame);

document.addEventListener("pointerlockchange", () => {
  if (
    gameStarted &&
    !isMobile() &&
    !document.pointerLockElement &&
    !paused
  ) {
    pauseGame();
  }
});

// ==========================================
// DEVICE DETECTION
// ==========================================

function isMobile() {
  return (
    window.matchMedia("(pointer: coarse)").matches ||
    window.innerWidth < 700
  );
}

// ==========================================
// KEYBOARD CONTROLS
// ==========================================

document.addEventListener("keydown", (event) => {
  keys[event.code] = true;

  if (event.code.startsWith("Digit")) {
    const number = Number(event.code.replace("Digit", ""));

    if (number >= 1 && number <= 9) {
      selectBlock(number - 1);
    }
  }

  if (event.code === "Escape") {
    if (gameStarted && !paused) {
      pauseGame();
    }
  }
});

document.addEventListener("keyup", (event) => {
  keys[event.code] = false;
});

// ==========================================
// MOUSE LOOK
// ==========================================

let yaw = 0;
let pitch = 0;

document.addEventListener("mousemove", (event) => {
  if (
    !gameStarted ||
    paused ||
    !document.pointerLockElement
  ) return;

  yaw -= event.movementX * SETTINGS.sensitivity;

  pitch -= event.movementY * SETTINGS.sensitivity;

  pitch = THREE.MathUtils.clamp(
    pitch,
    -Math.PI / 2 + 0.01,
    Math.PI / 2 - 0.01
  );

  camera.rotation.set(pitch, yaw, 0, "YXZ");
});

// ==========================================
// MOBILE CAMERA LOOK
// ==========================================

let lookTouch = null;
let previousTouchX = 0;
let previousTouchY = 0;

renderer.domElement.addEventListener(
  "touchstart",
  (event) => {
    if (!gameStarted || paused) return;

    for (const touch of event.changedTouches) {
      if (touch.clientX > window.innerWidth * 0.4) {
        lookTouch = touch.identifier;

        previousTouchX = touch.clientX;
        previousTouchY = touch.clientY;

        break;
      }
    }
  },
  { passive: true }
);

renderer.domElement.addEventListener(
  "touchmove",
  (event) => {
    if (!gameStarted || paused || lookTouch === null) return;

    for (const touch of event.changedTouches) {
      if (touch.identifier !== lookTouch) continue;

      const dx = touch.clientX - previousTouchX;
      const dy = touch.clientY - previousTouchY;

      yaw -= dx * SETTINGS.sensitivity * 1.5;
      pitch -= dy * SETTINGS.sensitivity * 1.5;

      pitch = THREE.MathUtils.clamp(
        pitch,
        -Math.PI / 2 + 0.01,
        Math.PI / 2 - 0.01
      );

      camera.rotation.set(pitch, yaw, 0, "YXZ");

      previousTouchX = touch.clientX;
      previousTouchY = touch.clientY;
    }
  },
  { passive: true }
);

function releaseLookTouch(event) {
  for (const touch of event.changedTouches) {
    if (touch.identifier === lookTouch) {
      lookTouch = null;
    }
  }
}

renderer.domElement.addEventListener(
  "touchend",
  releaseLookTouch
);

renderer.domElement.addEventListener(
  "touchcancel",
  releaseLookTouch
);

// ==========================================
// MOBILE JOYSTICK
// ==========================================

const joystickElement = document.getElementById("joystick");
const joystickKnob = document.getElementById("joystickKnob");

let joystickTouch = null;

joystickElement.addEventListener("touchstart", (event) => {
  event.preventDefault();

  if (!gameStarted || paused) return;

  const touch = event.changedTouches[0];

  joystickTouch = touch.identifier;

  updateJoystick(touch);
}, { passive: false });

joystickElement.addEventListener("touchmove", (event) => {
  event.preventDefault();

  if (joystickTouch === null) return;

  for (const touch of event.changedTouches) {
    if (touch.identifier === joystickTouch) {
      updateJoystick(touch);
    }
  }
}, { passive: false });

function updateJoystick(touch) {
  const rect = joystickElement.getBoundingClientRect();

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  let dx = touch.clientX - centerX;
  let dy = touch.clientY - centerY;

  const maxDistance = 35;

  const distance = Math.hypot(dx, dy);

  if (distance > maxDistance) {
    dx = dx / distance * maxDistance;
    dy = dy / distance * maxDistance;
  }

  joystick.x = dx / maxDistance;
  joystick.y = dy / maxDistance;

  joystickKnob.style.left = `calc(50% + ${dx}px)`;
  joystickKnob.style.top = `calc(50% + ${dy}px)`;
}

function resetJoystick(event) {
  if (joystickTouch === null) return;

  for (const touch of event.changedTouches) {
    if (touch.identifier === joystickTouch) {
      joystickTouch = null;
      joystick.x = 0;
      joystick.y = 0;

      joystickKnob.style.left = "50%";
      joystickKnob.style.top = "50%";
    }
  }
}

joystickElement.addEventListener("touchend", resetJoystick);
joystickElement.addEventListener("touchcancel", resetJoystick);

// ==========================================
// JUMP CONTROL
// ==========================================

document.getElementById("jumpBtn").addEventListener(
  "touchstart",
  (event) => {
    event.preventDefault();

    if (gameStarted && !paused) {
      keys.Space = true;
    }
  },
  { passive: false }
);

document.getElementById("jumpBtn").addEventListener(
  "touchend",
  () => {
    keys.Space = false;
  }
);

// ==========================================
// BLOCK RAYCASTING
// ==========================================

const raycaster = new THREE.Raycaster();

raycaster.far = 7;

function getTargetBlock() {
  raycaster.setFromCamera(
    new THREE.Vector2(0, 0),
    camera
  );

  return raycaster.intersectObjects(
    world.blockMeshes,
    false
  )[0];
}

// ==========================================
// MINE BLOCK
// ==========================================

function mineBlock() {
  if (!gameStarted || paused) return;

  const hit = getTargetBlock();

  if (!hit) return;

  world.mineBlock(hit);
}

document.getElementById("breakBtn").addEventListener(
  "touchstart",
  (event) => {
    event.preventDefault();
    mineBlock();
  },
  { passive: false }
);

renderer.domElement.addEventListener("mousedown", (event) => {
  if (!gameStarted || paused) return;

  if (event.button === 0) {
    mineBlock();
  }

  if (event.button === 2) {
    placeBlock();
  }
});

renderer.domElement.addEventListener("contextmenu", (event) => {
  event.preventDefault();
});

// ==========================================
// PLACE BLOCK
// ==========================================

function placeBlock() {
  if (!gameStarted || paused) return;

  const hit = getTargetBlock();

  if (!hit) return;

  world.placeBlock(
    hit,
    blockTypes[selectedBlock].name
  );
}

document.getElementById("placeBtn").addEventListener(
  "touchstart",
  (event) => {
    event.preventDefault();
    placeBlock();
  },
  { passive: false }
);

// ==========================================
// MOVEMENT INPUT
// ==========================================

function getInput() {
  return {
    forward:
      keys.KeyW ||
      keys.ArrowUp ||
      joystick.y < -0.2,

    backward:
      keys.KeyS ||
      keys.ArrowDown ||
      joystick.y > 0.2,

    left:
      keys.KeyA ||
      keys.ArrowLeft ||
      joystick.x < -0.2,

    right:
      keys.KeyD ||
      keys.ArrowRight ||
      joystick.x > 0.2,

    jump:
      keys.Space ||
      keys.KeyW === false && false
  };
}

// ==========================================
// GAME LOOP
// ==========================================

const clock = new THREE.Clock();

let frames = 0;

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (gameStarted && !paused) {
    updatePlayer(
      player,
      delta,
      getInput(),
      camera,
      world
    );

    frames++;

    if (frames % 10 === 0) {
      coordinates.textContent =
        `X: ${Math.floor(player.position.x)} | ` +
        `Y: ${Math.floor(player.position.y)} | ` +
        `Z: ${Math.floor(player.position.z)}`;
    }
  }

  renderer.render(scene, camera);
}

animate();

// ==========================================
// WINDOW RESIZE
// ==========================================

window.addEventListener("resize", () => {
  camera.aspect =
    window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5)
  );
});

// ==========================================
// LOADING COMPLETE
// ==========================================

window.addEventListener("load", () => {
  setTimeout(() => {
    loading.style.opacity = "0";

    setTimeout(() => {
      loading.style.display = "none";
    }, 600);
  }, 500);
});

console.log("BLOCKVERSE 3D ENGINE INITIALIZED!");
