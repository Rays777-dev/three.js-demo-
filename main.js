import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Octree } from "three/addons/math/Octree.js";
import { Capsule } from "three/addons/math/Capsule.js";

const $ = (selector) => document.querySelector(selector);

// Audio (Howler.js)
const sfx = (name, volume, loop = false) =>
  new Howl({ src: [`./sfx/${name}.ogg`], volume, loop, preload: true });
const sounds = {
  backgroundMusic: sfx("music", 0.3, true),
  projectsSFX: sfx("projects", 0.5),
  pokemonSFX: sfx("pokemon", 0.5),
  jumpSFX: sfx("jumpsfx", 1),
};
let isMuted = false;
const playSound = (id) => !isMuted && sounds[id].play();

// Scene and renderer
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xaec972);
const canvas = document.getElementById("experience-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.7;

// Lights
const sun = new THREE.DirectionalLight(0xffffff);
sun.castShadow = true;
sun.position.set(280, 200, -80);
sun.target.position.set(100, 0, -10);
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -150, right: 300, top: 150, bottom: -100 });
sun.shadow.normalBias = 0.2;
const light = new THREE.AmbientLight(0x404040, 2.7);
scene.add(sun.target, sun, light);

// Camera
const camera = new THREE.OrthographicCamera(-50, 50, 50, -50, 1, 1000);
const cameraOffset = new THREE.Vector3(-13, 39, -67);
camera.position.copy(cameraOffset);
camera.zoom = 2.2;
new OrbitControls(camera, canvas).update();

function onResize() {
  const { innerWidth: width, innerHeight: height } = window;
  camera.left = (-width / height) * 50;
  camera.right = (width / height) * 50;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}
onResize();

// Modal
const modalContent = {
  Project_1: {
    title: "🍜Recipe Finder👩🏻‍🍳",
    content:
      "Let's get cooking! This project uses TheMealDB API for some recipes and populates my React card components. This shows my skills in working with consistent design systems using components. There is also pagination to switch pages.",
    link: "https://example.com/",
  },
  Project_2: {
    title: "📋ToDo List✏️",
    content:
      "Keeping up with everything is really exhausting so I wanted to create my own ToDo list app. But I wanted my ToDo list to look like an actual ToDo list so I used Tailwind CSS for consistency and also did state management with React hooks like useState.",
    link: "https://example.com/",
  },
  Project_3: {
    title: "🌞Weather App😎",
    content:
      "Rise and shine as they say (but sometimes it's not all that shiny outside). Using a location-based API the user can automatically detect their location and my application will show them the weather near them. I also put some of my design skills to use using Figma.",
    link: "https://example.com/",
  },
  Chest: {
    title: "💁‍♀️ About Me",
    content:
      "Hi you found my chest👋, I'm Bella Xu and I am an aspiring creative developer and designer. I just started web development this year! In the signs, you will see some of my most recent projects that I'm proud of. I hope to add a lot more in the future. In my free time, I like to draw, watch TV shows (especially Pokémon), do clay sculpting and needle felting. Reach out if you wanna chat. Bella is OUT!!! 🏃‍♀️",
  },
  Picnic: {
    title: "🍷 Uggh yesss 🧺",
    content:
      " Picnics are my thanggg don't @ me. Lying down with some good grape juice inna wine glass and a nice book at a park is my total vibe. If this isn't max aura points 💯 idk what is.",
  },
};

const modal = $(".modal");
const overlay = $(".modal-bg-overlay");
const visitButton = $(".modal-project-visit-button");
let isModalOpen = false;

function setModal(open) {
  isModalOpen = open;
  modal.classList.toggle("hidden", !open);
  overlay.classList.toggle("hidden", !open);
  playSound("projectsSFX");
}

function showModal(id) {
  const { title, content, link } = modalContent[id];
  $(".modal-title").textContent = title;
  $(".modal-project-description").textContent = content;
  if (link) visitButton.href = link;
  visitButton.classList.toggle("hidden", !link);
  setModal(true);
}

// Loading screen
const manager = new THREE.LoadingManager();
manager.onLoad = () => {
  gsap.set($(".loading-text"), { opacity: 0 });
  gsap.set($(".enter-button"), { opacity: 1 });
};
$(".enter-button").addEventListener("click", () => {
  $("#loadingScreen").remove();
  playSound("projectsSFX");
  playSound("backgroundMusic");
});

// Player and model
const GRAVITY = 30;
const CAPSULE_RADIUS = 0.35;
const CAPSULE_HEIGHT = 1;
const JUMP_HEIGHT = 11;
const MOVE_SPEED = 7;

const character = { instance: null, isMoving: false, spawnPosition: new THREE.Vector3() };
let targetRotation = Math.PI / 2;
let playerOnFloor = false;
const playerVelocity = new THREE.Vector3();
const colliderOctree = new Octree();
const playerCollider = new Capsule(
  new THREE.Vector3(0, CAPSULE_RADIUS, 0),
  new THREE.Vector3(0, CAPSULE_HEIGHT, 0),
  CAPSULE_RADIUS
);

function placeCollider(position) {
  playerCollider.start.copy(position).y += CAPSULE_RADIUS;
  playerCollider.end.copy(position).y += CAPSULE_HEIGHT;
}

const pokemonNames = ["Squirtle", "Chicken", "Pikachu", "Bulbasaur", "Charmander", "Snorlax"];
const clickableNames = [...Object.keys(modalContent), ...pokemonNames];
const clickables = [];

new GLTFLoader(manager).load(
  "./Portfolio.glb",
  ({ scene: model }) => {
    model.traverse((child) => {
      if (clickableNames.includes(child.name)) clickables.push(child);
      if (child.isMesh) child.castShadow = child.receiveShadow = true;
      if (child.name === "Character") {
        character.instance = child;
        character.spawnPosition.copy(child.position);
        placeCollider(child.position);
      }
      if (child.name === "Ground_Collider") {
        colliderOctree.fromGraphNode(child);
        child.visible = false;
      }
    });
    scene.add(model);
  },
  undefined,
  console.error
);

// Animations
const scaleTo = (x, y, z, duration, ease) => ({ x, y, z, duration, ease });
let isPokemonReady = true;

function jumpPokemon(name) {
  const mesh = scene.getObjectByName(name);
  const { x, y, z } = mesh.scale;
  const height = mesh.position.y;
  const scaled = (xz, sy, duration) =>
    scaleTo(x * xz, y * sy, z * xz, duration, "power2.out");
  isPokemonReady = false;

  gsap
    .timeline({ onComplete: () => (isPokemonReady = true) })
    .to(mesh.scale, scaled(1.2, 0.8, 0.1))
    .to(mesh.scale, scaled(0.8, 1.3, 0.15))
    .to(mesh.position, { y: height + 2, duration: 0.25, ease: "power2.out" }, "<")
    .to(mesh.scale, scaled(1, 1, 0.15))
    .to(mesh.position, { y: height, duration: 0.25, ease: "bounce.out" });
}

function animatePlayerJump() {
  const { scale } = character.instance;
  gsap
    .timeline()
    .to(scale, scaleTo(1.08, 0.9, 1.08, 0.1, "power2.out"))
    .to(scale, scaleTo(0.92, 1.1, 0.92, 0.15, "power2.out"))
    .to(scale, scaleTo(1, 1, 1, 0.15, "power1.inOut"));
}

// Clicking and hovering
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let touchHappened = false;

// The ray hits a child mesh, so walk up to the named object
function getHovered() {
  raycaster.setFromCamera(pointer, camera);
  let target = raycaster.intersectObjects(clickables)[0]?.object;
  while (target && !clickableNames.includes(target.name)) target = target.parent;
  return target?.name;
}

function handleInteraction() {
  if (isModalOpen) return;
  const name = getHovered();
  if (!name) return;
  if (!pokemonNames.includes(name)) showModal(name);
  else if (isPokemonReady) {
    playSound("pokemonSFX");
    jumpPokemon(name);
  }
}

function setPointer({ clientX, clientY }) {
  pointer.x = (clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(clientY / window.innerHeight) * 2 + 1;
}

// Movement
const directions = {
  up: { keys: ["KeyW", "ArrowUp"], axis: "z", sign: 1, rotation: 0 },
  down: { keys: ["KeyS", "ArrowDown"], axis: "z", sign: -1, rotation: Math.PI },
  left: { keys: ["KeyA", "ArrowLeft"], axis: "x", sign: 1, rotation: Math.PI / 2 },
  right: { keys: ["KeyD", "ArrowRight"], axis: "x", sign: -1, rotation: -Math.PI / 2 },
};
const pressed = {};

function respawn() {
  character.instance.position.copy(character.spawnPosition);
  placeCollider(character.spawnPosition);
  playerVelocity.set(0, 0, 0);
  character.isMoving = false;
}

function updatePlayer() {
  const { instance } = character;
  if (instance.position.y < -20) return respawn();

  if (!playerOnFloor) playerVelocity.y -= GRAVITY * 0.035;
  playerCollider.translate(playerVelocity.clone().multiplyScalar(0.035));

  const hit = colliderOctree.capsuleIntersect(playerCollider);
  playerOnFloor = false;
  if (hit) {
    playerOnFloor = hit.normal.y > 0;
    playerCollider.translate(hit.normal.multiplyScalar(hit.depth));
    if (playerOnFloor) {
      character.isMoving = false;
      playerVelocity.x = playerVelocity.z = 0;
    }
  }

  instance.position.copy(playerCollider.start).y -= CAPSULE_RADIUS;

  // Turn the shortest way toward the target rotation
  const turn = targetRotation - instance.rotation.y;
  instance.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.4;
}

function handleMovement() {
  const active = Object.keys(directions).filter((d) => pressed[d]);
  if (!active.length || character.isMoving) return;

  playSound("jumpSFX");
  for (const d of active) {
    const { axis, sign, rotation } = directions[d];
    playerVelocity[axis] += sign * MOVE_SPEED;
    targetRotation = rotation;
  }
  playerVelocity.y = JUMP_HEIGHT;
  character.isMoving = true;
  animatePlayerJump();
}

function onKey(event, isDown) {
  if (isDown && event.code === "KeyR" && character.instance) return respawn();
  const match = Object.entries(directions).find(([, d]) => d.keys.includes(event.code));
  if (match) pressed[match[0]] = isDown;
}

// Theme and audio toggles
function swapIcons(first, second) {
  const showFirst = first.style.display === "none";
  first.style.display = showFirst ? "block" : "none";
  second.style.display = showFirst ? "none" : "block";
}

function toggleTheme() {
  playSound("projectsSFX");
  const toLight = document.body.classList.contains("dark-theme");
  document.body.classList.toggle("dark-theme");
  document.body.classList.toggle("light-theme");
  swapIcons($(".first-icon"), $(".second-icon"));

  const fade = (target, values) =>
    gsap.to(target, { ...values, duration: 1, ease: "power2.inOut" });
  fade(light.color, toLight ? { r: 1, g: 1, b: 1 } : { r: 0.25, g: 0.31, b: 0.78 });
  fade(sun.color, toLight ? { r: 1, g: 1, b: 1 } : { r: 0.25, g: 0.41, b: 0.88 });
  fade(light, { intensity: toLight ? 0.8 : 0.9 });
  fade(sun, { intensity: toLight ? 1 : 0.8 });
}

function toggleAudio() {
  playSound("projectsSFX");
  isMuted = !isMuted;
  swapIcons($(".first-icon-two"), $(".second-icon-two"));
  sounds.backgroundMusic[isMuted ? "pause" : "play"]();
}

// Event listeners
for (const direction of Object.keys(directions)) {
  const button = $(`.mobile-control.${direction}-arrow`);
  const bind = (types, isDown) =>
    types.forEach((type) =>
      button.addEventListener(type, (e) => {
        if (e.cancelable) e.preventDefault();
        pressed[direction] = isDown;
      })
    );
  bind(["touchstart", "mousedown"], true);
  bind(["touchend", "touchcancel", "mouseup", "mouseleave"], false);
}

$(".modal-exit-button").addEventListener("click", () => setModal(false));
overlay.addEventListener("click", () => setModal(false));
$(".theme-mode-toggle-button").addEventListener("click", toggleTheme);
$(".audio-toggle-button").addEventListener("click", toggleAudio);
window.addEventListener("resize", onResize);
window.addEventListener("keydown", (e) => onKey(e, true));
window.addEventListener("keyup", (e) => onKey(e, false));
window.addEventListener("blur", () => Object.keys(pressed).forEach((d) => (pressed[d] = false)));
window.addEventListener("click", () => !touchHappened && handleInteraction());
window.addEventListener("mousemove", (e) => {
  setPointer(e);
  touchHappened = false;
});
window.addEventListener("touchend", (e) => {
  setPointer(e.changedTouches[0]);
  touchHappened = true;
  handleInteraction();
});

// Main loop
renderer.setAnimationLoop(() => {
  const { instance } = character;
  if (instance) {
    updatePlayer();
    handleMovement();
    const { x, z } = instance.position;
    camera.position.set(x + cameraOffset.x - 20, cameraOffset.y, z + cameraOffset.z + 30);
    camera.lookAt(x + 10, 0, z + 10);
  }
  document.body.style.cursor = getHovered() ? "pointer" : "default";
  renderer.render(scene, camera);
});
