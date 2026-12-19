import * as THREE from 'three';

function makeNoiseTexture(baseColor, accentColor, size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = Math.random() * 0.25;
    ctx.fillRect(
      Math.random() * size,
      Math.random() * size,
      Math.random() * 6 + 2,
      Math.random() * 6 + 2
    );
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

export function buildWorld(scene) {
  const colliders = [];

  // תאורה ואווירה
  scene.background = new THREE.Color(0x16293d);
  scene.fog = new THREE.FogExp2(0x16293d, 0.0085);

  const hemiLight = new THREE.HemisphereLight(0x9ec5fe, 0x2c3e50, 0.75);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff1d6, 1.3);
  dirLight.position.set(60, 80, 40);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.left = -80;
  dirLight.shadow.camera.right = 80;
  dirLight.shadow.camera.top = 80;
  dirLight.shadow.camera.bottom = -80;
  scene.add(dirLight);

  // ים דינמי
  const waterGeo = new THREE.PlaneGeometry(400, 400, 32, 32);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0e4f73,
    roughness: 0.2,
    metalness: 0.6,
    flatShading: true
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.8;
  scene.add(water);

  // חוף חולי (בסיס האי)
  const sandTex = makeNoiseTexture('#c2a878', '#a08454');
  const sand = new THREE.Mesh(
    new THREE.CylinderGeometry(58, 66, 2, 48),
    new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.95 })
  );
  sand.position.y = -0.9;
  sand.receiveShadow = true;
  scene.add(sand);

  // שטח דשא מרכזי
  const grassTex = makeNoiseTexture('#3a5f3b', '#274228');
  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(46, 52, 1.2, 48),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.9 })
  );
  grass.position.y = -0.2;
  grass.receiveShadow = true;
  scene.add(grass);

  // פונקציית עזר להוספת קופסת התנגשות
  function addCollider(mesh) {
    const box = new THREE.Box3().setFromObject(mesh);
    colliders.push(box);
  }

  // בתים קטנים באי
  function createHouse(x, z, rotY = 0) {
    const group = new THREE.Group();
    group.position.set(x, 0.4, z);
    group.rotation.y = rotY;

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(8, 4.5, 6), wallMat);
    body.position.y = 2.25;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(6.2, 3, 4),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.8 })
    );
    roof.position.y = 6;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    group.add(roof);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.4, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x451a03 })
    );
    door.position.set(0, 1.2, 3.05);
    group.add(door);

    scene.add(group);
    addCollider(body);
  }

  createHouse(-16, 10, 0.3);
  createHouse(15, 16, -0.5);

  // בונקר מבטון + מעבדה מוארת בפנים
  const concreteTex = makeNoiseTexture('#5c636a', '#3d4247');
  const concreteMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.95 });

  const bunker = new THREE.Group();
  bunker.position.set(-2, 0.4, -18);

  // קירות הבונקר (עם פתח כניסה מקדימה)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(18, 5, 1.5), concreteMat);
  backWall.position.set(0, 2.5, -7);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  bunker.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 5, 14), concreteMat);
  leftWall.position.set(-8.25, 2.5, 0);
  leftWall.castShadow = true;
  bunker.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 5, 14), concreteMat);
  rightWall.position.set(8.25, 2.5, 0);
  rightWall.castShadow = true;
  bunker.add(rightWall);

  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(6.5, 5, 1.5), concreteMat);
  frontLeft.position.set(-5.75, 2.5, 6.25);
  bunker.add(frontLeft);

  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(6.5, 5, 1.5), concreteMat);
  frontRight.position.set(5.75, 2.5, 6.25);
  bunker.add(frontRight);

  const bunkerRoof = new THREE.Mesh(new THREE.BoxGeometry(19, 1.2, 16), concreteMat);
  bunkerRoof.position.set(0, 5.5, 0);
  bunkerRoof.castShadow = true;
  bunker.add(bunkerRoof);

  // מעבדה בתוך הבונקר (שולחן, מסכים זוהרים ותאורה פנימית)
  const labLight = new THREE.PointLight(0x38bdf8, 25, 20);
  labLight.position.set(0, 3.8, -1);
  bunker.add(labLight);

  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(6, 1, 2),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 })
  );
  desk.position.set(0, 0.5, -4);
  bunker.add(desk);

  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 1.5
  });
  const screen1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 0.1), screenMat);
  screen1.position.set(-1.5, 1.6, -4.3);
  bunker.add(screen1);

  const screen2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 0.1), screenMat);
  screen2.position.set(1.5, 1.6, -4.3);
  bunker.add(screen2);

  scene.add(bunker);
  addCollider(backWall);
  addCollider(leftWall);
  addCollider(rightWall);
  addCollider(frontLeft);
  addCollider(frontRight);
  addCollider(desk);

  // מגדלור עם אלומת אור מסתובבת
  const lhGroup = new THREE.Group();
  lhGroup.position.set(28, 0.4, -22);

  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 3.8, 22, 16),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })
  );
  tower.position.y = 11;
  tower.castShadow = true;
  lhGroup.add(tower);

  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(2.85, 3.15, 5, 16),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 })
  );
  stripe.position.y = 11;
  lhGroup.add(stripe);

  const lanternRoom = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 3, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.8
    })
  );
  lanternRoom.position.y = 23;
  lhGroup.add(lanternRoom);

  const lhCap = new THREE.Mesh(
    new THREE.ConeGeometry(2.8, 2.5, 12),
    new THREE.MeshStandardMaterial({ color: 0x1e293b })
  );
  lhCap.position.y = 25.7;
  lhGroup.add(lhCap);

  // אלומת האור המסתובבת
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 23;

  const spotLight = new THREE.SpotLight(0xfef9c3, 120, 120, Math.PI / 8, 0.4, 1);
  spotLight.position.set(0, 0, 0);
  const targetObj = new THREE.Object3D();
  targetObj.position.set(30, -6, 0);
  beamPivot.add(targetObj);
  spotLight.target = targetObj;
  beamPivot.add(spotLight);

  const beamCone = new THREE.Mesh(
    new THREE.ConeGeometry(10, 48, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  beamCone.rotation.z = Math.PI / 2;
  beamCone.position.set(24, 0, 0);
  beamPivot.add(beamCone);

  lhGroup.add(beamPivot);
  scene.add(lhGroup);
  addCollider(tower);

  // עצים ברחבי האי
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });

  function createTree(x, z) {
    const t = new THREE.Group();
    t.position.set(x, 0.4, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 3, 6), trunkMat);
    trunk.position.y = 1.5;
    trunk.castShadow = true;
    t.add(trunk);

    const leaves = new THREE.Mesh(new THREE.ConeGeometry(2.4, 5.5, 7), leafMat);
    leaves.position.y = 5;
    leaves.castShadow = true;
    t.add(leaves);
    scene.add(t);
  }

  const treeCoords = [
    [-28, -5], [-24, 22], [5, 28], [26, 2],
    [12, -28], [-18, -28], [32, 16], [-32, 14]
  ];
  treeCoords.forEach(([x, z]) => createTree(x, z));

  return { water, beamPivot, colliders };
}