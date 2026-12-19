import * as THREE from 'three';
import {
  createWoodTextures,
  createConcreteTextures,
  createStoneTextures,
  createGroundDetailBump
} from './textures.js';

// הגדרת קטעי שבילי העפר שמחברים בין המזח -> הכפר -> הבונקר -> המגדלור
const PATH_SEGMENTS = [
  { ax: 0, az: 98, bx: 4, bz: 42 },
  { ax: 4, az: 42, bx: 4, bz: 16 },
  { ax: 4, az: 16, bx: -4, bz: -10 },
  { ax: -4, az: -10, bx: -8, bz: -30 },
  { ax: 4, az: 16, bx: 28, bz: 0 },
  { ax: 28, az: 0, bx: 50, bz: -26 },
  { ax: 50, az: -26, bx: 60, bz: -38 }
];

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq === 0) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

export function getDistanceToPath(x, z) {
  let minD = Infinity;
  for (const s of PATH_SEGMENTS) {
    const d = distToSegment(x, z, s.ax, s.az, s.bx, s.bz);
    if (d < minD) minD = d;
  }
  return minD;
}

// פונקציית גובה השטח
export function getTerrainHeight(x, z) {
  const dist = Math.hypot(x, z);
  const edgeFalloff = Math.max(0, 1 - Math.pow(dist / 128, 3.2));

  const hills =
    Math.sin(x * 0.032) * Math.cos(z * 0.035) * 4.5 +
    Math.sin(x * 0.075 + 1.2) * Math.sin(z * 0.068) * 1.8 +
    Math.cos(dist * 0.05) * 1.5;

  const bunkerFlat = Math.max(0, 1 - Math.hypot(x + 8, z + 38) / 26);
  const villageFlat = Math.max(0, 1 - Math.hypot(x - 10, z - 12) / 30);
  const lhHill = Math.max(0, 1 - Math.hypot(x - 62, z + 42) / 26) * 7.5;

  let h = (hills + 3.2) * edgeFalloff + lhHill;
  h = THREE.MathUtils.lerp(h, 2.2, bunkerFlat * 0.85);
  h = THREE.MathUtils.lerp(h, 2.4, villageFlat * 0.8);

  if (dist > 112) {
    h -= (dist - 112) * 0.35;
  }
  return h;
}

function createSkyDome() {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#1e3a5f');
  grad.addColorStop(0.38, '#5b7fa3');
  grad.addColorStop(0.55, '#d99b66');
  grad.addColorStop(0.68, '#f5c78e');
  grad.addColorStop(1.0, '#7c5338');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(320, 32, 24),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
}

export function buildWorld(scene) {
  const colliders = [];

  scene.add(createSkyDome());
  scene.fog = new THREE.FogExp2(0xd6a67c, 0.0042);

  const hemiLight = new THREE.HemisphereLight(0xffe8c2, 0x3b4d32, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffdfb0, 2.2);
  sunLight.position.set(110, 75, 65);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -130;
  sunLight.shadow.camera.right = 130;
  sunLight.shadow.camera.top = 130;
  sunLight.shadow.camera.bottom = -130;
  sunLight.shadow.camera.far = 320;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const woodPlanks = createWoodTextures('#6d4628', '#331d0e', 2);
  const darkWood = createWoodTextures('#452c1b', '#211309', 2);
  const concrete = createConcreteTextures(3);
  const stone = createStoneTextures('#7c766e', 2);

  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPlanks.map,
    bumpMap: woodPlanks.bumpMap,
    bumpScale: 0.08,
    roughness: 0.88
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: darkWood.map,
    bumpMap: darkWood.bumpMap,
    bumpScale: 0.1,
    roughness: 0.9
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concrete.map,
    bumpMap: concrete.bumpMap,
    bumpScale: 0.12,
    roughness: 0.92
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stone.map,
    bumpMap: stone.bumpMap,
    bumpScale: 0.16,
    roughness: 0.9
  });

  // טריין ענק עם צבעי קודקוד + מיזוג של שבילי העפר
  const terrainGeo = new THREE.PlaneGeometry(280, 280, 144, 144);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = [];
  const colorTmp = new THREE.Color();
  const pathColor = new THREE.Color(0x9c7b54);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const h = getTerrainHeight(x, z);
    posAttr.setY(i, h);

    const noise = (Math.sin(x * 0.25) * Math.cos(z * 0.25)) * 0.35;
    if (h < 1.15 + noise) {
      colorTmp.setHex(0xc7aa7b);
    } else if (h < 3.6 + noise) {
      colorTmp.setHex(0x8e7952);
    } else if (h < 7.8 + noise) {
      colorTmp.setHex(0x526a3d);
    } else {
      colorTmp.setHex(0x706a61);
    }

    const dPath = getDistanceToPath(x, z);
    if (h > 0.6 && dPath < 4.5) {
      const blend = Math.max(0, 1 - dPath / 4.5);
      colorTmp.lerp(pathColor, Math.pow(blend, 0.7) * 0.9);
    }

    colors.push(colorTmp.r, colorTmp.g, colorTmp.b);
  }

  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    bumpMap: createGroundDetailBump(26),
    bumpScale: 0.14,
    roughness: 0.95
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // ים דינמי
  const waterGeo = new THREE.PlaneGeometry(650, 650, 48, 48);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x165a78,
    roughness: 0.22,
    metalness: 0.45,
    transparent: true,
    opacity: 0.9
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = 0.0;
  water.receiveShadow = true;
  scene.add(water);

  function addCollider(obj) {
    obj.updateMatrixWorld(true);
    colliders.push(new THREE.Box3().setFromObject(obj));
  }

  // מזח עץ בדרום האי
  const dockGroup = new THREE.Group();
  const dockZ = 98;
  for (let i = 0; i < 16; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.28, 1.3), woodMat);
    plank.position.set(0, 1.15, dockZ + i * 1.45);
    plank.castShadow = true;
    plank.receiveShadow = true;
    dockGroup.add(plank);
  }
  for (let i = 0; i <= 4; i++) {
    const pz = dockZ + i * 5.6;
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 4.2, 8), darkWoodMat);
    pL.position.set(-2.3, -0.3, pz);
    const pR = pL.clone();
    pR.position.x = 2.3;
    dockGroup.add(pL, pR);
  }
  scene.add(dockGroup);

  // בתים מפורטים
  function createDetailedHouse(x, z, rotY = 0) {
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y - 0.15, z);
    g.rotation.y = rotY;

    const base = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.9, 9.2), stoneMat);
    base.position.set(0, 0.45, 0.9);
    base.receiveShadow = true;
    g.add(base);

    const body = new THREE.Mesh(new THREE.BoxGeometry(9, 4.8, 7), woodMat);
    body.position.y = 3.2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const roofGeo = new THREE.BoxGeometry(10.2, 0.45, 5.2);
    const roofL = new THREE.Mesh(roofGeo, darkWoodMat);
    roofL.position.set(0, 6.7, -1.9);
    roofL.rotation.x = Math.PI / 5.5;
    roofL.castShadow = true;
    g.add(roofL);

    const roofR = new THREE.Mesh(roofGeo, darkWoodMat);
    roofR.position.set(0, 6.7, 1.9);
    roofR.rotation.x = -Math.PI / 5.5;
    roofR.castShadow = true;
    g.add(roofR);

    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.3, 2.8), darkWoodMat);
    porchRoof.position.set(0, 3.9, 4.7);
    porchRoof.rotation.x = 0.12;
    porchRoof.castShadow = true;
    g.add(porchRoof);

    [-3.9, -1.4, 1.4, 3.9].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 8), darkWoodMat);
      post.position.set(px, 2.3, 5.2);
      post.castShadow = true;
      g.add(post);
    });

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.2), darkWoodMat);
    door.position.set(0, 2.2, 3.55);
    g.add(door);

    const winMat = new THREE.MeshStandardMaterial({
      color: 0xffd28a,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.2
    });
    [-2.5, 2.5].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 0.2), winMat);
      win.position.set(wx, 3.3, 3.55);
      g.add(win);
    });

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.5, 1.1), stoneMat);
    chimney.position.set(2.9, 7.2, -1.5);
    chimney.castShadow = true;
    g.add(chimney);

    scene.add(g);
    addCollider(body);
  }

  createDetailedHouse(12, 14, -0.35);
  createDetailedHouse(-10, 22, 0.4);
  createDetailedHouse(28, 28, -0.9);
  createDetailedHouse(-26, 8, 1.1);

  // בונקר מבטון + מעבדה פנימית
  const bx = -8;
  const bz = -38;
  const by = getTerrainHeight(bx, bz);
  const bunker = new THREE.Group();
  bunker.position.set(bx, by - 0.1, bz);

  const bBack = new THREE.Mesh(new THREE.BoxGeometry(22, 6, 1.8), concreteMat);
  bBack.position.set(0, 3, -9);
  bBack.castShadow = true;
  bBack.receiveShadow = true;
  bunker.add(bBack);

  const bLeft = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6, 18), concreteMat);
  bLeft.position.set(-10.1, 3, 0);
  bLeft.castShadow = true;
  bunker.add(bLeft);

  const bRight = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6, 18), concreteMat);
  bRight.position.set(10.1, 3, 0);
  bRight.castShadow = true;
  bunker.add(bRight);

  const bFrontL = new THREE.Mesh(new THREE.BoxGeometry(8, 6, 1.8), concreteMat);
  bFrontL.position.set(-7, 3, 8.1);
  bFrontL.castShadow = true;
  bunker.add(bFrontL);

  const bFrontR = new THREE.Mesh(new THREE.BoxGeometry(8, 6, 1.8), concreteMat);
  bFrontR.position.set(7, 3, 8.1);
  bFrontR.castShadow = true;
  bunker.add(bFrontR);

  const bLintel = new THREE.Mesh(new THREE.BoxGeometry(6, 1.6, 1.8), concreteMat);
  bLintel.position.set(0, 5.2, 8.1);
  bunker.add(bLintel);

  const bRoof = new THREE.Mesh(new THREE.BoxGeometry(23.5, 1.4, 20.5), concreteMat);
  bRoof.position.set(0, 6.5, 0);
  bRoof.castShadow = true;
  bunker.add(bRoof);

  const bFloor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.3, 17.5), stoneMat);
  bFloor.position.set(0, 0.15, 0);
  bFloor.receiveShadow = true;
  bunker.add(bFloor);

  const labLight = new THREE.PointLight(0x38bdf8, 18, 22);
  labLight.position.set(0, 4.8, -1);
  bunker.add(labLight);

  const deskMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.35 });
  const desk = new THREE.Mesh(new THREE.BoxGeometry(8, 1.1, 2.2), deskMat);
  desk.position.set(0, 0.7, -5.5);
  bunker.add(desk);

  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.6
  });
  [-2.2, 0, 2.2].forEach((sx) => {
    const scr = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.2, 0.12), screenMat);
    scr.position.set(sx, 1.9, -5.8);
    bunker.add(scr);
  });

  scene.add(bunker);
  [bBack, bLeft, bRight, bFrontL, bFrontR, desk].forEach(addCollider);

  // מגדלור גבוה על גבעה מזרחית
  const lx = 62;
  const lz = -42;
  const ly = getTerrainHeight(lx, lz);
  const lhGroup = new THREE.Group();
  lhGroup.position.set(lx, ly - 0.5, lz);

  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.8, 3.2, 16), stoneMat);
  lhBase.position.y = 1.6;
  lhBase.castShadow = true;
  lhGroup.add(lhBase);

  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 4.4, 28, 24),
    new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.72 })
  );
  tower.position.y = 16;
  tower.castShadow = true;
  lhGroup.add(tower);

  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(3.15, 3.65, 6.5, 24),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 })
  );
  stripe.position.y = 16.5;
  lhGroup.add(stripe);

  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.1, 0.9, 16), darkWoodMat);
  balcony.position.y = 30;
  lhGroup.add(balcony);

  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 3.2, 16),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.2
    })
  );
  lantern.position.y = 32;
  lhGroup.add(lantern);

  const lhRoof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 3, 16), new THREE.MeshStandardMaterial({ color: 0x292524 }));
  lhRoof.position.y = 35;
  lhGroup.add(lhRoof);

  const beamPivot = new THREE.Group();
  beamPivot.position.y = 32;
  const beamCone = new THREE.Mesh(
    new THREE.ConeGeometry(16, 75, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  beamCone.rotation.z = Math.PI / 2;
  beamCone.position.set(37.5, 0, 0);
  beamPivot.add(beamCone);
  lhGroup.add(beamPivot);

  scene.add(lhGroup);
  addCollider(lhBase);

  // עצים טבעיים — נמנעים משבילי העפר
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x4a3121, roughness: 0.95 });
  const leafPalette = [0x3b5930, 0x4d6b34, 0x627337];

  function createOrganicTree(x, z, scale = 1) {
    const y = getTerrainHeight(x, z);
    if (y < 1.8) return;
    const t = new THREE.Group();
    t.position.set(x, y - 0.15, z);
    t.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 4.2, 7), barkMat);
    trunk.position.y = 2.1;
    trunk.castShadow = true;
    t.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({
      color: leafPalette[Math.floor(Math.random() * leafPalette.length)],
      roughness: 0.88
    });

    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75 + Math.random() * 0.65, 1), leafMat);
      puff.position.set(
        (Math.random() - 0.5) * 2.2,
        4.6 + Math.random() * 1.4,
        (Math.random() - 0.5) * 2.2
      );
      puff.castShadow = true;
      t.add(puff);
    }

    scene.add(t);
  }

  for (let i = 0; i < 65; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 28 + Math.random() * 72;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (getDistanceToPath(x, z) < 7) continue;
    if (Math.hypot(x - bx, z - bz) < 22) continue;
    if (Math.hypot(x - lx, z - lz) < 18) continue;
    createOrganicTree(x, z, 0.85 + Math.random() * 0.65);
  }

  // סלעים פזורים בשטח — נמנעים משבילי העפר
  for (let i = 0; i < 38; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 20 + Math.random() * 88;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = getTerrainHeight(x, z);
    if (y < 0.8 || getDistanceToPath(x, z) < 6) continue;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.9 + Math.random() * 1.8, 0),
      stoneMat
    );
    rock.position.set(x, y + 0.2, z);
    rock.scale.set(1.2, 0.65, 1);
    rock.rotation.set(Math.random(), Math.random(), Math.random());
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  }

  return { water, beamPivot, colliders };
}