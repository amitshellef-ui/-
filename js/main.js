import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { buildWorld, getTerrainHeight } from './world.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 600);

const startX = 0;
const startZ = 94;
camera.position.set(startX, getTerrainHeight(startX, startZ) + 2.2, startZ);

// יצירת פנס אישי שמחובר למצלמה ומאיר קדימה
const flashlight = new THREE.SpotLight(0xfff5d6, 0, 55, Math.PI / 5.5, 0.45, 1.2);
flashlight.position.set(0.25, -0.2, 0);
const flashlightTarget = new THREE.Object3D();
flashlightTarget.position.set(0, -0.1, -10);
camera.add(flashlight);
camera.add(flashlightTarget);
flashlight.target = flashlightTarget;
scene.add(camera);

let flashlightOn = false;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
document.body.appendChild(renderer.domElement);

const controls = new PointerLockControls(camera, document.body);
const { water, beamPivot, colliders } = buildWorld(scene);

const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');
const locationLabel = document.getElementById('location-label');
const coordsLabel = document.getElementById('coords-label');
const flashlightLabel = document.getElementById('flashlight-label');

startBtn.addEventListener('click', () => {
  controls.lock();
});

controls.addEventListener('lock', () => {
  overlay.classList.add('hidden');
});

controls.addEventListener('unlock', () => {
  overlay.classList.remove('hidden');
});

const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;

  // הדלקה / כיבוי של הפנס בלחיצה על F
  if (e.code === 'KeyF' && !e.repeat) {
    flashlightOn = !flashlightOn;
    flashlight.intensity = flashlightOn ? 85 : 0;
    flashlightLabel.textContent = `פנס (F): ${flashlightOn ? 'דולק' : 'כבוי'}`;
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function updateHUD(pos) {
  if (Math.hypot(pos.x + 8, pos.z + 38) < 16) {
    locationLabel.textContent = 'אזור: הבונקר והמעבדה';
  } else if (Math.hypot(pos.x - 62, pos.z + 42) < 22) {
    locationLabel.textContent = 'אזור: גבעת המגדלור';
  } else if (Math.hypot(pos.x - 4, pos.z - 16) < 28) {
    locationLabel.textContent = 'אזור: הכפר והבתים';
  } else if (pos.z > 82) {
    locationLabel.textContent = 'אזור: מזח החוף הדרומי';
  } else {
    locationLabel.textContent = 'אזור: שטח האי הפתוח';
  }

  coordsLabel.textContent = `X: ${Math.round(pos.x)} | Z: ${Math.round(pos.z)}`;
}

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  beamPivot.rotation.y += dt * 0.35;
  water.position.y = Math.sin(elapsed * 1.1) * 0.14;

  if (controls.isLocked) {
    const speed = keys['ShiftLeft'] || keys['ShiftRight'] ? 22 : 12;
    const prevPos = camera.position.clone();

    if (keys['KeyW'] || keys['ArrowUp']) controls.moveForward(speed * dt);
    if (keys['KeyS'] || keys['ArrowDown']) controls.moveForward(-speed * dt);
    if (keys['KeyA'] || keys['ArrowLeft']) controls.moveRight(-speed * dt);
    if (keys['KeyD'] || keys['ArrowRight']) controls.moveRight(speed * dt);

    const distFromCenter = Math.hypot(camera.position.x, camera.position.z);
    if (distFromCenter > 106) {
      camera.position.copy(prevPos);
    }

    const playerBox = new THREE.Box3().setFromCenterAndSize(
      camera.position,
      new THREE.Vector3(1.2, 2.2, 1.2)
    );
    for (const box of colliders) {
      if (playerBox.intersectsBox(box)) {
        camera.position.copy(prevPos);
        break;
      }
    }

    const targetGroundY = getTerrainHeight(camera.position.x, camera.position.z);
    const desiredY = Math.max(targetGroundY, 0.8) + 2.2;
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, desiredY, 0.25);

    updateHUD(camera.position);
  }

  renderer.render(scene, camera);
}

animate();