import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { buildWorld } from './world.js';
import { createGuards, updateGuards } from './entities.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 500);
const startPos = new THREE.Vector3(0, 2.4, 38);
camera.position.copy(startPos);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const controls = new PointerLockControls(camera, document.body);
const { water, beamPivot, colliders } = buildWorld(scene);
const guards = createGuards(scene);

const overlay = document.getElementById('overlay');
const caughtOverlay = document.getElementById('caught-overlay');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const locationLabel = document.getElementById('location-label');
const alertLabel = document.getElementById('alert-label');

let isCaught = false;

startBtn.addEventListener('click', () => {
  controls.lock();
});

restartBtn.addEventListener('click', () => {
  camera.position.copy(startPos);
  isCaught = false;
  caughtOverlay.classList.add('hidden');
  controls.lock();
});

controls.addEventListener('lock', () => {
  overlay.classList.add('hidden');
});

controls.addEventListener('unlock', () => {
  if (!isCaught) overlay.classList.remove('hidden');
});

const keys = {};
window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function updateLocationHUD(pos) {
  if (pos.z < -11 && pos.z > -25 && Math.abs(pos.x + 2) < 9) {
    locationLabel.textContent = 'אזור: בונקר ומעבדה';
  } else if (pos.distanceTo(new THREE.Vector3(28, 2.4, -22)) < 14) {
    locationLabel.textContent = 'אזור: המגדלור';
  } else if (pos.z > 24) {
    locationLabel.textContent = 'אזור: חוף הדרום';
  } else {
    locationLabel.textContent = 'אזור: שטח האי';
  }
}

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // סיבוב אלומת המגדלור ותנועה קלה של המים
  beamPivot.rotation.y += dt * 0.45;
  water.position.y = -0.8 + Math.sin(elapsed * 1.2) * 0.12;

  if (controls.isLocked && !isCaught) {
    const speed = keys['ShiftLeft'] || keys['ShiftRight'] ? 14 : 8.5;
    const prevPos = camera.position.clone();

    if (keys['KeyW'] || keys['ArrowUp']) controls.moveForward(speed * dt);
    if (keys['KeyS'] || keys['ArrowDown']) controls.moveForward(-speed * dt);
    if (keys['KeyA'] || keys['ArrowLeft']) controls.moveRight(-speed * dt);
    if (keys['KeyD'] || keys['ArrowRight']) controls.moveRight(speed * dt);

    // שמירה על גובה שחקן וגבולות האי
    camera.position.y = 2.4;
    const distFromCenter = Math.hypot(camera.position.x, camera.position.z);
    if (distFromCenter > 52) {
      camera.position.copy(prevPos);
    }

    // בדיקת התנגשות פשוטה במבנים
    const playerBox = new THREE.Box3().setFromCenterAndSize(
      camera.position,
      new THREE.Vector3(1.1, 2.2, 1.1)
    );
    for (const box of colliders) {
      if (playerBox.intersectsBox(box)) {
        camera.position.copy(prevPos);
        break;
      }
    }

    updateLocationHUD(camera.position);

    const { highestAlert, caught } = updateGuards(guards, camera.position, dt);
    if (highestAlert === 'safe') {
      alertLabel.textContent = 'סטטוס: לא זוהית';
      alertLabel.className = 'safe';
    } else if (highestAlert === 'warning') {
      alertLabel.textContent = 'סטטוס: שומר בסביבה';
      alertLabel.className = 'warning';
    } else {
      alertLabel.textContent = 'סטטוס: זוהית! ברח מהסיור';
      alertLabel.className = 'danger';
    }

    if (caught) {
      isCaught = true;
      controls.unlock();
      caughtOverlay.classList.remove('hidden');
    }
  }

  renderer.render(scene, camera);
}

animate();