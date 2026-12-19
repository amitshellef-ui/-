import * as THREE from 'three';

function createGuardMesh() {
  const group = new THREE.Group();

  const uniformMat = new THREE.MeshStandardMaterial({ color: 0x3f4f3c, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe0b589, roughness: 0.7 });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.8
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.6), uniformMat);
  torso.position.y = 1.65;
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), skinMat);
  head.position.y = 2.75;
  group.add(head);

  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.75), uniformMat);
  helmet.position.y = 3.05;
  group.add(helmet);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.1), visorMat);
  visor.position.set(0, 2.78, 0.35);
  group.add(visor);

  const legGeo = new THREE.BoxGeometry(0.38, 1, 0.4);
  const legL = new THREE.Mesh(legGeo, uniformMat);
  legL.position.set(-0.28, 0.5, 0);
  const legR = new THREE.Mesh(legGeo, uniformMat);
  legR.position.set(0.28, 0.5, 0);
  group.add(legL, legR);

  return group;
}

export function createGuards(scene) {
  const patrolRoutes = [
    [new THREE.Vector3(-12, 0.4, -8), new THREE.Vector3(10, 0.4, -8)],
    [new THREE.Vector3(18, 0.4, 2), new THREE.Vector3(24, 0.4, -14)],
    [new THREE.Vector3(-22, 0.4, 18), new THREE.Vector3(-6, 0.4, 22)]
  ];

  return patrolRoutes.map((route) => {
    const mesh = createGuardMesh();
    mesh.position.copy(route[0]);
    scene.add(mesh);

    return {
      mesh,
      route,
      targetIdx: 1,
      speed: 3.8,
      chaseSpeed: 6.8,
      state: 'patrol'
    };
  });
}

export function updateGuards(guards, playerPos, dt) {
  let highestAlert = 'safe';
  let caught = false;

  for (const g of guards) {
    const dist = g.mesh.position.distanceTo(playerPos);

    if (dist < 18) {
      g.state = 'chase';
      highestAlert = 'danger';
    } else if (dist < 26) {
      g.state = 'alert';
      if (highestAlert !== 'danger') highestAlert = 'warning';
    } else {
      g.state = 'patrol';
    }

    const target =
      g.state === 'chase'
        ? new THREE.Vector3(playerPos.x, 0.4, playerPos.z)
        : g.route[g.targetIdx];

    const dir = new THREE.Vector3().subVectors(target, g.mesh.position);
    dir.y = 0;

    if (dir.length() > 0.4) {
      dir.normalize();
      const moveSpeed = g.state === 'chase' ? g.chaseSpeed : g.speed;
      g.mesh.position.addScaledVector(dir, moveSpeed * dt);
      g.mesh.lookAt(target.x, g.mesh.position.y, target.z);
    } else if (g.state === 'patrol') {
      g.targetIdx = (g.targetIdx + 1) % g.route.length;
    }

    if (dist < 2.2) {
      caught = true;
    }
  }

  return { highestAlert, caught };
}