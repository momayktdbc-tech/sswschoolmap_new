import * as THREE from 'three';
import type { SceneMaterialRig } from './materials';

export interface AnimatedVehicle {
  group: THREE.Group;
  speed: number;
  direction: 1 | -1;
  laneZ: number;
  minX: number;
  maxX: number;
}

export interface CampusBuildResult {
  root: THREE.Group;
  clickTargets: Map<string, THREE.Object3D>;
  nightPointLights: THREE.PointLight[];
  vehicles: AnimatedVehicle[];
  flagMesh: THREE.Mesh;
  lotusPondRipples: THREE.Mesh[];
  dispose: () => void;
}

function createGableRoof(
  width: number,
  depth: number,
  height: number,
  roofMat: THREE.Material,
  gableMat: THREE.Material,
  goldMat: THREE.Material,
  geometriesToDispose: THREE.BufferGeometry[],
  withChofah = true,
): THREE.Group {
  const g = new THREE.Group();

  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
  extrudeGeo.translate(0, 0, -depth / 2);
  geometriesToDispose.push(extrudeGeo);

  const roofMesh = new THREE.Mesh(extrudeGeo, roofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  g.add(roofMesh);

  const innerShape = new THREE.Shape();
  innerShape.moveTo(-width * 0.42, 0.05);
  innerShape.lineTo(width * 0.42, 0.05);
  innerShape.lineTo(0, height * 0.84);
  innerShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(innerShape, {
    depth: depth + 0.08,
    bevelEnabled: false,
  });
  gableGeo.translate(0, 0, -(depth + 0.08) / 2);
  geometriesToDispose.push(gableGeo);

  const gableMesh = new THREE.Mesh(gableGeo, gableMat);
  g.add(gableMesh);

  const ridgeGeo = new THREE.BoxGeometry(0.28, 0.28, depth + 0.35);
  geometriesToDispose.push(ridgeGeo);
  const ridge = new THREE.Mesh(ridgeGeo, goldMat);
  ridge.position.y = height;
  ridge.castShadow = true;
  g.add(ridge);

  if (withChofah) {
    const chofahGeo = new THREE.ConeGeometry(0.18, 1.05, 5);
    geometriesToDispose.push(chofahGeo);

    const frontChofah = new THREE.Mesh(chofahGeo, goldMat);
    frontChofah.position.set(0, height + 0.42, depth / 2 + 0.12);
    frontChofah.rotation.x = 0.28;
    frontChofah.castShadow = true;
    g.add(frontChofah);

    const backChofah = new THREE.Mesh(chofahGeo, goldMat);
    backChofah.position.set(0, height + 0.42, -depth / 2 - 0.12);
    backChofah.rotation.x = -0.28;
    backChofah.castShadow = true;
    g.add(backChofah);
  }

  return g;
}

function createLantern(
  mats: SceneMaterialRig,
  geometries: THREE.BufferGeometry[],
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const capGeo = new THREE.ConeGeometry(0.28 * scale, 0.22 * scale, 6);
  const bodyGeo = new THREE.CylinderGeometry(
    0.18 * scale,
    0.15 * scale,
    0.42 * scale,
    6,
  );
  const tailGeo = new THREE.ConeGeometry(0.08 * scale, 0.25 * scale, 5);
  geometries.push(capGeo, bodyGeo, tailGeo);

  const cap = new THREE.Mesh(capGeo, mats.goldLeaf);
  cap.position.y = 0.24 * scale;
  g.add(cap);

  const body = new THREE.Mesh(bodyGeo, mats.lanternGlow);
  g.add(body);

  const tail = new THREE.Mesh(tailGeo, mats.roofRed);
  tail.position.y = -0.32 * scale;
  tail.rotation.x = Math.PI;
  g.add(tail);

  return g;
}

function tagGroupForLocation(group: THREE.Object3D, locationId: string) {
  group.userData.locationId = locationId;
  group.traverse((child) => {
    child.userData.locationId = locationId;
  });
}

export function buildCampusScene(
  mats: SceneMaterialRig,
  enableShadows: boolean,
): CampusBuildResult {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];
  const clickTargets = new Map<string, THREE.Object3D>();
  const nightPointLights: THREE.PointLight[] = [];
  const vehicles: AnimatedVehicle[] = [];
  const lotusPondRipples: THREE.Mesh[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };

  const addNightLight = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    color: number,
    maxIntensity: number,
    distance: number,
  ) => {
    const light = new THREE.PointLight(color, 0, distance, 1.6);
    light.position.set(x, y, z);
    light.userData.maxIntensity = maxIntensity;
    parent.add(light);
    nightPointLights.push(light);
    return light;
  };

  // =========================================================================
  // 1. GROUND TERRAIN, HILLS, WALKWAYS & PERIMETER ROADS (4 SIDES AS IN MAP)
  // =========================================================================
  const outerGroundGeo = trackGeo(new THREE.PlaneGeometry(380, 340, 24, 24));
  outerGroundGeo.rotateX(-Math.PI / 2);
  const outerGround = new THREE.Mesh(outerGroundGeo, mats.grassLight);
  outerGround.position.y = -0.16;
  outerGround.receiveShadow = enableShadows;
  root.add(outerGround);

  // Main campus compound inside the 4 roads
  const campusLawnGeo = trackGeo(new THREE.BoxGeometry(108, 0.25, 79));
  const campusLawn = new THREE.Mesh(campusLawnGeo, mats.grassMain);
  campusLawn.position.set(0, -0.12, -1);
  campusLawn.receiveShadow = enableShadows;
  root.add(campusLawn);

  // Surrounding rolling low-poly hills
  const hillGeo = trackGeo(new THREE.ConeGeometry(1, 1, 7));
  const hillPlacements = [
    [-105, -65, 28, 12],
    [-65, -82, 34, 15],
    [-15, -86, 42, 18],
    [45, -82, 36, 14],
    [102, -68, 30, 13],
    [-108, 10, 26, 11],
    [110, 5, 28, 12],
    [-104, 72, 24, 9],
    [104, 72, 25, 10],
  ];
  for (const [hx, hz, hr, hh] of hillPlacements) {
    const hill = new THREE.Mesh(hillGeo, mats.grassLight);
    hill.position.set(hx, hh * 0.4 - 0.5, hz);
    hill.scale.set(hr, hh, hr * 0.85);
    hill.rotation.y = hx * 0.1;
    hill.receiveShadow = enableShadows;
    root.add(hill);
  }

  // Paved walkways matching the map layout
  const addPath = (x: number, z: number, w: number, d: number, mat = mats.pathPaving) => {
    const pGeo = trackGeo(new THREE.BoxGeometry(w, 0.06, d));
    const p = new THREE.Mesh(pGeo, mat);
    p.position.set(x, 0.02, z);
    p.receiveShadow = enableShadows;
    root.add(p);
  };

  // Central avenue from ถนนเถินบุรี -> ประตูโขง -> วิหารวัดล้อมแรด -> โรงอาหาร
  addPath(0, 12, 6.4, 54);
  // Front plaza behind south wall
  addPath(0, 25, 58, 4.2);
  // Cross avenue connecting West School Courtyard <-> Viharn <-> Ho Tham <-> East Sala
  addPath(-20, 6, 36, 3.8);
  addPath(18, -2, 34, 3.8);
  // West walkway along school / ubosot / sala yansiri
  addPath(-34, -4, 4.0, 54);
  // East walkway along kuti / ho chan / sala setthiwan / bell tower
  addPath(30, 2, 3.8, 56);

  // North Road: ถนนราชอุทิศ (Z = -44)
  const northRoad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(132, 0.12, 7.5)), mats.asphaltRoad);
  northRoad.position.set(0, 0.03, -44);
  northRoad.receiveShadow = enableShadows;
  root.add(northRoad);

  // West Road: ถนนล้อมแรด ซอย ๖ (X = -58)
  const westRoad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.5, 0.12, 95)), mats.asphaltRoad);
  westRoad.position.set(-58, 0.03, 0);
  westRoad.receiveShadow = enableShadows;
  root.add(westRoad);

  // East Road: ถนนล้อมแรด - ป่าตาล (X = +58)
  const eastRoad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.5, 0.12, 95)), mats.asphaltRoad);
  eastRoad.position.set(58, 0.03, 0);
  eastRoad.receiveShadow = enableShadows;
  root.add(eastRoad);

  // Decorative low white perimeter fence along the south front
  const wallSegGeo = trackGeo(new THREE.BoxGeometry(10, 1.25, 0.55));
  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.95, 1.85, 0.95));
  const pillarCapGeo = trackGeo(new THREE.ConeGeometry(0.7, 0.65, 4));
  for (const wx of [-33, -18, -6.5, 6.5, 18, 33]) {
    const wall = new THREE.Mesh(wallSegGeo, mats.whitePlaster);
    wall.position.set(wx, 0.62, 36.2);
    wall.castShadow = enableShadows;
    wall.receiveShadow = enableShadows;
    root.add(wall);
  }
  for (const px of [-38, -28, -20, -8, -5, 5, 8, 20, 28, 38]) {
    const pil = new THREE.Mesh(pillarGeo, mats.whitePlaster);
    pil.position.set(px, 0.92, 36.2);
    pil.castShadow = enableShadows;
    root.add(pil);
    const cap = new THREE.Mesh(pillarCapGeo, mats.roofRed);
    cap.position.set(px, 2.2, 36.2);
    cap.rotation.y = Math.PI / 4;
    root.add(cap);
  }

  // =========================================================================
  // 2. SOUTH ZONE (ด้านหน้า - ทิศใต้: ถนนเถินบุรี, ประตูโขง, ป้ายโรงเรียน, ป้ายวัด)
  // =========================================================================

  // --- A. ถนนเถินบุรี (Thoen Buri Road) ---
  const roadGroup = new THREE.Group();
  const roadSurf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(150, 0.14, 11.5)), mats.asphaltRoad);
  roadSurf.position.set(0, 0.04, 44);
  roadSurf.receiveShadow = enableShadows;
  roadGroup.add(roadSurf);

  const swGeo = trackGeo(new THREE.BoxGeometry(150, 0.22, 2.1));
  const swNorth = new THREE.Mesh(swGeo, mats.sidewalk);
  swNorth.position.set(0, 0.09, 37.6);
  swNorth.receiveShadow = enableShadows;
  roadGroup.add(swNorth);

  const swSouth = new THREE.Mesh(swGeo, mats.sidewalk);
  swSouth.position.set(0, 0.09, 50.4);
  swSouth.receiveShadow = enableShadows;
  roadGroup.add(swSouth);

  const dashMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6, flatShading: true }),
  );
  const dashGeo = trackGeo(new THREE.BoxGeometry(3.4, 0.03, 0.28));
  for (let dx = -68; dx <= 68; dx += 7.5) {
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.position.set(dx, 0.12, 44);
    roadGroup.add(dash);
  }

  const zebraMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7, flatShading: true }),
  );
  const zebraGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.03, 9.2));
  for (let zx = -3.6; zx <= 3.6; zx += 1.8) {
    const stripe = new THREE.Mesh(zebraGeo, zebraMat);
    stripe.position.set(zx, 0.12, 44);
    roadGroup.add(stripe);
  }

  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.18, 5.4, 6));
  const armGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.14, 1.6));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.28, 6, 5));
  for (const lx of [-50, -30, -10, 10, 30, 50]) {
    const lampN = new THREE.Group();
    const poleN = new THREE.Mesh(poleGeo, mats.lampPostDark);
    poleN.position.y = 2.7;
    poleN.castShadow = enableShadows;
    lampN.add(poleN);
    const armN = new THREE.Mesh(armGeo, mats.lampPostDark);
    armN.position.set(0, 5.3, 0.7);
    lampN.add(armN);
    const bulbN = new THREE.Mesh(bulbGeo, mats.streetLampBulb);
    bulbN.position.set(0, 5.1, 1.35);
    lampN.add(bulbN);
    lampN.position.set(lx, 0.1, 37.5);
    roadGroup.add(lampN);

    if (Math.abs(lx) === 10 || Math.abs(lx) === 30 || Math.abs(lx) === 50) {
      addNightLight(roadGroup, lx, 4.8, 39.2, 0xffcc66, 18, 22);
    }

    const lampS = new THREE.Group();
    const poleS = new THREE.Mesh(poleGeo, mats.lampPostDark);
    poleS.position.y = 2.7;
    lampS.add(poleS);
    const armS = new THREE.Mesh(armGeo, mats.lampPostDark);
    armS.position.set(0, 5.3, -0.7);
    lampS.add(armS);
    const bulbS = new THREE.Mesh(bulbGeo, mats.streetLampBulb);
    bulbS.position.set(0, 5.1, -1.35);
    lampS.add(bulbS);
    lampS.position.set(lx, 0.1, 50.5);
    roadGroup.add(lampS);
  }

  const makeCuteVehicle = (bodyHex: number, isSongthaew: boolean) => {
    const v = new THREE.Group();
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.4, metalness: 0.15, flatShading: true }),
    );
    const wheelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, flatShading: true }),
    );
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(isSongthaew ? 3.8 : 2.9, 0.85, 1.65)), bodyMat);
    base.position.y = 0.65;
    base.castShadow = enableShadows;
    v.add(base);

    const cabin = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isSongthaew ? 2.4 : 1.5, 0.72, 1.45)),
      isSongthaew ? mats.whitePlaster : mats.coolWindow,
    );
    cabin.position.set(isSongthaew ? -0.35 : -0.1, 1.38, 0);
    cabin.castShadow = enableShadows;
    v.add(cabin);

    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.25, 8));
    wheelGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [
      [-1.05, 0.85],
      [1.05, 0.85],
      [-1.05, -0.85],
      [1.05, -0.85],
    ]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.34, wz);
      v.add(w);
    }

    const hlGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.2, 0.3));
    for (const hz of [-0.48, 0.48]) {
      const hl = new THREE.Mesh(hlGeo, mats.streetLampBulb);
      hl.position.set(isSongthaew ? 1.92 : 1.47, 0.68, hz);
      v.add(hl);
    }
    return v;
  };

  const songthaew = makeCuteVehicle(0xfbbf24, true);
  songthaew.position.set(-28, 0.12, 41.3);
  roadGroup.add(songthaew);
  vehicles.push({ group: songthaew, speed: 5.5, direction: 1, laneZ: 41.3, minX: -66, maxX: 66 });

  const carMint = makeCuteVehicle(0x38bdf8, false);
  carMint.position.set(35, 0.12, 46.7);
  carMint.rotation.y = Math.PI;
  roadGroup.add(carMint);
  vehicles.push({ group: carMint, speed: 7.2, direction: -1, laneZ: 46.7, minX: -66, maxX: 66 });

  tagGroupForLocation(roadGroup, 'road-thoenburi');
  root.add(roadGroup);
  clickTargets.set('road-thoenburi', roadGroup);

  // --- B. ประตูโขง (Pratu Khong) ---
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, 32);

  for (const side of [-1, 1]) {
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.0, 2.8)), mats.stoneBase);
    plinth.position.set(side * 3.8, 0.5, 0);
    plinth.castShadow = enableShadows;
    gateGroup.add(plinth);

    const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 5.2, 2.2)), mats.whitePlaster);
    pier.position.set(side * 3.8, 3.6, 0);
    pier.castShadow = enableShadows;
    gateGroup.add(pier);

    const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.35, 2.4)), mats.goldLeaf);
    trim.position.set(side * 3.8, 5.9, 0);
    gateGroup.add(trim);

    const lantern = createLantern(mats, geometries, 1.15);
    lantern.position.set(side * 2.5, 4.6, 1.1);
    gateGroup.add(lantern);
  }

  const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 1.6, 2.4)), mats.whitePlaster);
  lintel.position.set(0, 6.8, 0);
  lintel.castShadow = enableShadows;
  gateGroup.add(lintel);

  const goldArch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 0.45, 2.55)), mats.goldLeaf);
  goldArch.position.set(0, 6.2, 0);
  gateGroup.add(goldArch);

  const gateRoof1 = createGableRoof(11.4, 3.8, 2.6, mats.roofRed, mats.goldLeaf, mats.goldLeaf, geometries, true);
  gateRoof1.position.set(0, 7.6, 0);
  gateGroup.add(gateRoof1);

  const gateRoof2 = createGableRoof(7.2, 2.8, 2.2, mats.roofRed, mats.creamWall, mats.goldLeaf, geometries, true);
  gateRoof2.position.set(0, 9.2, 0);
  gateGroup.add(gateRoof2);

  const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.45, 2.2, 6)), mats.goldLeaf);
  spire.position.set(0, 12.1, 0);
  gateGroup.add(spire);

  addNightLight(gateGroup, 0, 5.8, 1.6, 0xffb347, 24, 20);
  tagGroupForLocation(gateGroup, 'pratu-khong');
  root.add(gateGroup);
  clickTargets.set('pratu-khong', gateGroup);

  // --- Side Golden Arches (ซุ้มประตู #23 on left & right of signs) ---
  for (const ax of [-24, 24]) {
    const sideGate = new THREE.Group();
    sideGate.position.set(ax, 0, 34);
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 4.2, 0.9)), mats.whitePlaster);
      p.position.set(s * 2.2, 2.1, 0);
      p.castShadow = enableShadows;
      sideGate.add(p);
    }
    const archTop = createGableRoof(6.2, 1.8, 2.2, mats.goldLeaf, mats.creamWall, mats.goldLeaf, geometries, true);
    archTop.position.y = 4.2;
    sideGate.add(archTop);
    root.add(sideGate);
  }

  // --- C. ป้ายโรงเรียน (-13, 34) & D. ป้ายวัด (+13, 34) ---
  const buildSignBoard = (
    locId: string,
    x: number,
    z: number,
    signMat: THREE.Material,
    frameMat: THREE.Material,
  ) => {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);

    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 0.8, 1.8)), mats.stoneBase);
    base.position.y = 0.4;
    base.castShadow = enableShadows;
    base.receiveShadow = enableShadows;
    sg.add(base);

    const backing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 2.5, 0.5)), frameMat);
    backing.position.y = 2.1;
    backing.castShadow = enableShadows;
    sg.add(backing);

    const faceFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.9, 2.2)), signMat);
    faceFront.position.set(0, 2.1, 0.27);
    sg.add(faceFront);

    const faceBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.9, 2.2)), signMat);
    faceBack.position.set(0, 2.1, -0.27);
    faceBack.rotation.y = Math.PI;
    sg.add(faceBack);

    const capRoof = createGableRoof(6.8, 1.2, 0.9, frameMat, mats.goldLeaf, mats.goldLeaf, geometries, false);
    capRoof.position.set(0, 3.35, 0);
    sg.add(capRoof);

    for (const sx of [-3.4, 3.4]) {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 2.5, 6)), mats.whitePlaster);
      post.position.set(sx, 1.25, 0);
      sg.add(post);
      const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 6, 5)), mats.lanternGlow);
      orb.position.set(sx, 2.6, 0);
      sg.add(orb);
    }

    addNightLight(sg, 0, 2.8, 1.8, 0xffd166, 14, 14);
    tagGroupForLocation(sg, locId);
    root.add(sg);
    clickTargets.set(locId, sg);
  };

  buildSignBoard('sign-school', -13, 34, mats.signBoardSchoolMat, mats.roofBlue);
  buildSignBoard('sign-temple', 13, 34, mats.signBoardTempleMat, mats.roofRed);

  // =========================================================================
  // 3. CENTER ZONE (โซนกลาง: วิหารวัดล้อมแรด, หอธรรม (หอไตร) ธรรมเจดีย์, โรงอาหาร)
  // =========================================================================

  // --- E. วิหารวัดล้อมแรด (Centerpiece at 0, 0, 5) ---
  const viharnGroup = new THREE.Group();
  viharnGroup.position.set(0, 0, 5);

  const vBase1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.6, 0.9, 23)), mats.stoneBase);
  vBase1.position.y = 0.45;
  vBase1.castShadow = enableShadows;
  vBase1.receiveShadow = enableShadows;
  viharnGroup.add(vBase1);

  const vBase2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.4, 0.9, 20.6)), mats.whitePlaster);
  vBase2.position.y = 1.35;
  vBase2.castShadow = enableShadows;
  vBase2.receiveShadow = enableShadows;
  viharnGroup.add(vBase2);

  // Front Naga Staircase
  const stairBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 1.6, 3.8)), mats.stoneBase);
  stairBlock.position.set(0, 0.8, 11.8);
  viharnGroup.add(stairBlock);

  for (const side of [-1, 1]) {
    const nagaBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.65, 4.4)), mats.emeraldTrim);
    nagaBody.position.set(side * 2.15, 1.35, 11.7);
    nagaBody.rotation.x = 0.32;
    viharnGroup.add(nagaBody);

    const nagaHead = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.55, 1.3, 5)), mats.goldLeaf);
    nagaHead.position.set(side * 2.15, 1.4, 13.9);
    nagaHead.rotation.x = -0.35;
    viharnGroup.add(nagaHead);
  }

  const vBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.8, 5.2, 16.8)), mats.creamWall);
  vBody.position.y = 4.4;
  vBody.castShadow = enableShadows;
  vBody.receiveShadow = enableShadows;
  viharnGroup.add(vBody);

  const vColGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 5.4, 8));
  for (let cz = -8.0; cz <= 8.0; cz += 3.2) {
    for (const cx of [-6.3, 6.3]) {
      const col = new THREE.Mesh(vColGeo, mats.pillarRed);
      col.position.set(cx, 4.5, cz);
      col.castShadow = enableShadows;
      viharnGroup.add(col);
    }
  }

  const portal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 4.0, 0.5)), mats.goldLeaf);
  portal.position.set(0, 3.8, 8.45);
  viharnGroup.add(portal);

  const portalGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 3.2, 0.55)), mats.warmWindow);
  portalGlow.position.set(0, 3.5, 8.48);
  viharnGroup.add(portalGlow);

  const vWinGeo = trackGeo(new THREE.BoxGeometry(0.25, 2.2, 1.3));
  for (let wz = -5.8; wz <= 5.8; wz += 2.9) {
    for (const wx of [-5.92, 5.92]) {
      const win = new THREE.Mesh(vWinGeo, mats.warmWindow);
      win.position.set(wx, 4.5, wz);
      viharnGroup.add(win);
    }
  }

  // Sweeping 3-tier Lanna Roof
  const vRoof1 = createGableRoof(15.2, 19.8, 3.4, mats.roofRed, mats.goldLeaf, mats.goldLeaf, geometries, true);
  vRoof1.position.y = 7.0;
  viharnGroup.add(vRoof1);

  const vRoof2 = createGableRoof(11.6, 15.8, 3.0, mats.roofRed, mats.goldLeaf, mats.goldLeaf, geometries, true);
  vRoof2.position.y = 9.0;
  viharnGroup.add(vRoof2);

  const vRoof3 = createGableRoof(7.8, 10.8, 2.6, mats.roofRed, mats.emeraldTrim, mats.goldLeaf, geometries, true);
  vRoof3.position.y = 11.0;
  viharnGroup.add(vRoof3);

  for (const lx of [-3.2, 3.2]) {
    const lan = createLantern(mats, geometries, 1.25);
    lan.position.set(lx, 5.8, 9.2);
    viharnGroup.add(lan);
  }

  addNightLight(viharnGroup, 0, 5.5, 10.0, 0xffb74d, 28, 26);
  addNightLight(viharnGroup, 0, 5.5, 0, 0xffa726, 22, 24);
  tagGroupForLocation(viharnGroup, 'viharn');
  root.add(viharnGroup);
  clickTargets.set('viharn', viharnGroup);

  // --- F. หอธรรม (หอไตร) ธรรมเจดีย์ (White Lanna Chedi Scripture Hall at 17, 0, -11) ---
  const hoThamGroup = new THREE.Group();
  hoThamGroup.position.set(17, 0, -11);

  // Stepped square white Chedi base
  const htPlinth1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 1.1, 9.6)), mats.stoneBase);
  htPlinth1.position.y = 0.55;
  htPlinth1.castShadow = enableShadows;
  htPlinth1.receiveShadow = enableShadows;
  hoThamGroup.add(htPlinth1);

  const htPlinth2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 2.8, 7.6)), mats.whitePlaster);
  htPlinth2.position.y = 2.5;
  htPlinth2.castShadow = enableShadows;
  hoThamGroup.add(htPlinth2);

  // Corner miniature stupa finials on base terrace
  for (const cx of [-3.2, 3.2]) {
    for (const cz of [-3.2, 3.2]) {
      const mini = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.42, 1.5, 6)), mats.goldLeaf);
      mini.position.set(cx, 4.6, cz);
      hoThamGroup.add(mini);
    }
  }

  // Scripture sanctuary chamber with glowing arched niches on 4 sides
  const htChamber = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.4, 3.2, 5.4)), mats.whitePlaster);
  htChamber.position.y = 5.5;
  htChamber.castShadow = enableShadows;
  hoThamGroup.add(htChamber);

  for (const side of [-1, 1]) {
    const winZ = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 1.9, 0.2)), mats.warmWindow);
    winZ.position.set(0, 5.4, side * 2.75);
    hoThamGroup.add(winZ);

    const winX = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 1.9, 1.4)), mats.warmWindow);
    winX.position.set(side * 2.75, 5.4, 0);
    hoThamGroup.add(winX);
  }

  // White Lanna Bell-shaped Chedi spire + Gold Umbrella (Chatra)
  const htBell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 2.5, 2.8, 8)), mats.whitePlaster);
  htBell.position.y = 8.5;
  htBell.castShadow = enableShadows;
  hoThamGroup.add(htBell);

  const htSpire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.1, 4.2, 8)), mats.goldLeaf);
  htSpire.position.y = 12.0;
  htSpire.castShadow = enableShadows;
  hoThamGroup.add(htSpire);

  addNightLight(hoThamGroup, 0, 5.5, 4.2, 0xffcc66, 22, 20);
  addNightLight(hoThamGroup, 0, 10.5, 0, 0xffd166, 16, 16);
  tagGroupForLocation(hoThamGroup, 'ho-tham');
  root.add(hoThamGroup);
  clickTargets.set('ho-tham', hoThamGroup);

  // --- G. โรงอาหาร-กุฏิกรรมฐาน (Top Center along Thanon Ratcha-Uthit at 0, 0, -33) ---
  const canteenGroup = new THREE.Group();
  canteenGroup.position.set(0, 0, -33);

  const cFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 0.45, 9.6)), mats.courtyardPaving);
  cFloor.position.y = 0.22;
  cFloor.receiveShadow = enableShadows;
  canteenGroup.add(cFloor);

  const counterWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(21, 3.4, 2.2)), mats.creamWall);
  counterWall.position.set(0, 2.1, -3.1);
  counterWall.castShadow = enableShadows;
  canteenGroup.add(counterWall);

  const counterGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 1.2, 0.25)), mats.warmWindow);
  counterGlow.position.set(0, 2.2, -1.95);
  canteenGroup.add(counterGlow);

  const cColGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.22, 4.0, 6));
  for (const cx of [-10.5, -5.2, 0, 5.2, 10.5]) {
    for (const cz of [-3.8, 3.8]) {
      const col = new THREE.Mesh(cColGeo, mats.whitePlaster);
      col.position.set(cx, 2.3, cz);
      col.castShadow = enableShadows;
      canteenGroup.add(col);
    }
  }

  const tableGeo = trackGeo(new THREE.BoxGeometry(2.8, 0.16, 1.1));
  const benchGeo = trackGeo(new THREE.BoxGeometry(2.8, 0.14, 0.45));
  for (const tx of [-7.5, -2.5, 2.5, 7.5]) {
    for (const tz of [0.2, 2.3]) {
      const tbl = new THREE.Mesh(tableGeo, mats.roofOrange);
      tbl.position.set(tx, 1.15, tz);
      canteenGroup.add(tbl);
      const b1 = new THREE.Mesh(benchGeo, mats.teakWood);
      b1.position.set(tx, 0.78, tz - 0.7);
      canteenGroup.add(b1);
      const b2 = new THREE.Mesh(benchGeo, mats.teakWood);
      b2.position.set(tx, 0.78, tz + 0.7);
      canteenGroup.add(b2);
    }
  }

  const cRoof = createGableRoof(11.4, 25.6, 3.0, mats.roofTerracotta, mats.creamWall, mats.goldLeaf, geometries, false);
  cRoof.rotation.y = Math.PI / 2;
  cRoof.position.y = 4.3;
  canteenGroup.add(cRoof);

  for (const lx of [-7, 0, 7]) {
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 6, 5)), mats.lanternGlow);
    bulb.position.set(lx, 3.9, 1.0);
    canteenGroup.add(bulb);
  }
  addNightLight(canteenGroup, 0, 3.8, 1.4, 0xffd57e, 24, 22);
  tagGroupForLocation(canteenGroup, 'canteen');
  root.add(canteenGroup);
  clickTargets.set('canteen', canteenGroup);

  // =========================================================================
  // 4. WEST ZONE (โซนซ้าย: โรงเรียนศรีสุนทรฯ, อุโบสถ, ห้องสมุด, ศาลาญานสิริ)
  // =========================================================================

  // --- H. โรงเรียนศรีสุนทรสีลวิสุทธิ์ (Oriented N-S along West side at -41, 0, 1) ---
  const schoolGroup = new THREE.Group();
  schoolGroup.position.set(-41, 0, 1);

  // Assembly courtyard & Thai Flagpole to the East (-33, -14 in world => local +8, -15)
  const courtyard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13, 0.16, 18)), mats.courtyardPaving);
  courtyard.position.set(8.5, 0.08, -7);
  courtyard.receiveShadow = enableShadows;
  schoolGroup.add(courtyard);

  const poleBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.3, 0.6, 6)), mats.whitePlaster);
  poleBase.position.set(8.5, 0.35, -14.5);
  schoolGroup.add(poleBase);

  const flagPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 11.5, 6)), mats.whitePlaster);
  flagPole.position.set(8.5, 6.0, -14.5);
  flagPole.castShadow = enableShadows;
  schoolGroup.add(flagPole);

  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 256;
  flagCanvas.height = 160;
  const fctx = flagCanvas.getContext('2d')!;
  fctx.fillStyle = '#dc2626';
  fctx.fillRect(0, 0, 256, 26);
  fctx.fillStyle = '#ffffff';
  fctx.fillRect(0, 26, 256, 26);
  fctx.fillStyle = '#1d4ed8';
  fctx.fillRect(0, 52, 256, 56);
  fctx.fillStyle = '#ffffff';
  fctx.fillRect(0, 108, 256, 26);
  fctx.fillStyle = '#dc2626';
  fctx.fillRect(0, 134, 256, 26);
  const flagTex = new THREE.CanvasTexture(flagCanvas);
  flagTex.colorSpace = THREE.SRGBColorSpace;
  const flagMat = trackMat(new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.7 }));
  const flagGeo = trackGeo(new THREE.PlaneGeometry(2.4, 1.5, 6, 1));
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(9.75, 10.6, -14.5);
  schoolGroup.add(flagMesh);

  // Main 2-story School Building oriented N-S (rotated +90 deg so front faces East)
  const schoolBuildingBody = new THREE.Group();
  schoolBuildingBody.rotation.y = Math.PI / 2;

  const sPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20, 0.5, 8.8)), mats.stoneBase);
  sPlinth.position.y = 0.25;
  sPlinth.receiveShadow = enableShadows;
  schoolBuildingBody.add(sPlinth);

  const sBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.6, 6.8, 7.2)), mats.creamWall);
  sBody.position.y = 3.9;
  sBody.castShadow = enableShadows;
  sBody.receiveShadow = enableShadows;
  schoolBuildingBody.add(sBody);

  const balconySlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.0, 0.3, 1.4)), mats.whitePlaster);
  balconySlab.position.set(0, 3.8, 4.1);
  schoolBuildingBody.add(balconySlab);

  const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.8, 0.75, 0.18)), mats.roofBlue);
  rail.position.set(0, 4.3, 4.7);
  schoolBuildingBody.add(rail);

  const portico = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 7.0, 2.0)), mats.whitePlaster);
  portico.position.set(0, 4.0, 4.2);
  portico.castShadow = enableShadows;
  schoolBuildingBody.add(portico);

  const bannerMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.6, 1.7)), mats.schoolBannerMat);
  bannerMesh.position.set(0, 6.1, 5.24);
  schoolBuildingBody.add(bannerMesh);

  const sWinGeo = trackGeo(new THREE.BoxGeometry(1.9, 1.6, 0.2));
  for (const wx of [-7.2, -4.4, 4.4, 7.2]) {
    for (const wy of [2.1, 5.5]) {
      const winF = new THREE.Mesh(sWinGeo, mats.coolWindow);
      winF.position.set(wx, wy, 3.65);
      schoolBuildingBody.add(winF);

      const winB = new THREE.Mesh(sWinGeo, mats.coolWindow);
      winB.position.set(wx, wy, -3.65);
      schoolBuildingBody.add(winB);
    }
  }

  const sRoof = createGableRoof(9.6, 20.4, 3.0, mats.roofBlue, mats.creamWall, mats.goldLeaf, geometries, false);
  sRoof.rotation.y = Math.PI / 2;
  sRoof.position.y = 7.3;
  schoolBuildingBody.add(sRoof);

  const porticoRoof = createGableRoof(5.8, 3.0, 1.6, mats.roofBlue, mats.goldLeaf, mats.goldLeaf, geometries, false);
  porticoRoof.position.set(0, 7.4, 4.2);
  schoolBuildingBody.add(porticoRoof);

  schoolGroup.add(schoolBuildingBody);

  addNightLight(schoolGroup, 5.5, 4.8, -4, 0xffdf91, 22, 22);
  addNightLight(schoolGroup, 5.5, 4.8, 4, 0xffdf91, 22, 22);
  tagGroupForLocation(schoolGroup, 'school-building');
  root.add(schoolGroup);
  clickTargets.set('school-building', schoolGroup);

  // --- I. อุโบสถ (Lower-left at -41, 0, 19, angled diagonally toward center) ---
  const ubosotGroup = new THREE.Group();
  ubosotGroup.position.set(-41, 0, 19);
  ubosotGroup.rotation.y = Math.PI * 0.22;

  const uWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.5, 0.8, 0.4)), mats.whitePlaster);
  for (const wz of [-8.8, 8.8]) {
    const w = uWall.clone();
    w.position.set(0, 0.4, wz);
    ubosotGroup.add(w);
  }
  const uSideWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.8, 18.0)), mats.whitePlaster);
  for (const wx of [-7.25, 7.25]) {
    const w = uSideWall.clone();
    w.position.set(wx, 0.4, 0);
    ubosotGroup.add(w);
  }

  const semaPedGeo = trackGeo(new THREE.BoxGeometry(0.8, 1.1, 0.8));
  const semaLeafGeo = trackGeo(new THREE.ConeGeometry(0.28, 0.8, 4));
  for (const sx of [-5.6, 0, 5.6]) {
    for (const sz of [-6.8, 6.8]) {
      if (sx === 0 && sz === 6.8) continue;
      const ped = new THREE.Mesh(semaPedGeo, mats.whitePlaster);
      ped.position.set(sx, 0.55, sz);
      ubosotGroup.add(ped);
      const leaf = new THREE.Mesh(semaLeafGeo, mats.goldLeaf);
      leaf.position.set(sx, 1.35, sz);
      ubosotGroup.add(leaf);
    }
  }

  const uBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 1.2, 13.4)), mats.stoneBase);
  uBase.position.y = 0.6;
  uBase.castShadow = enableShadows;
  ubosotGroup.add(uBase);

  const uBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 4.0, 10.6)), mats.whitePlaster);
  uBody.position.y = 3.2;
  uBody.castShadow = enableShadows;
  ubosotGroup.add(uBody);

  const uDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 2.8, 0.3)), mats.goldLeaf);
  uDoor.position.set(0, 2.8, 5.35);
  ubosotGroup.add(uDoor);

  for (const wz of [-3.0, 0, 3.0]) {
    for (const wx of [-3.85, 3.85]) {
      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 1.6, 0.9)), mats.warmWindow);
      win.position.set(wx, 3.3, wz);
      ubosotGroup.add(win);
    }
  }

  const uRoof1 = createGableRoof(10.2, 12.8, 2.6, mats.roofRed, mats.goldLeaf, mats.goldLeaf, geometries, true);
  uRoof1.position.y = 5.2;
  ubosotGroup.add(uRoof1);

  const uRoof2 = createGableRoof(7.0, 9.2, 2.2, mats.roofRed, mats.emeraldTrim, mats.goldLeaf, geometries, true);
  uRoof2.position.y = 6.9;
  ubosotGroup.add(uRoof2);

  addNightLight(ubosotGroup, 0, 4.2, 6.5, 0xffb347, 22, 20);
  tagGroupForLocation(ubosotGroup, 'ubosot');
  root.add(ubosotGroup);
  clickTargets.set('ubosot', ubosotGroup);

  // --- J. ห้องสมุด (Bottom-left corner at -48, 0, 32) ---
  const libGroup = new THREE.Group();
  libGroup.position.set(-48, 0, 32);

  const libDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.2, 0.45, 7.6)), mats.teakWood);
  libDeck.position.y = 0.22;
  libDeck.receiveShadow = enableShadows;
  libGroup.add(libDeck);

  const libBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.0, 3.5, 5.8)), mats.creamWall);
  libBody.position.set(0, 2.2, -0.3);
  libBody.castShadow = enableShadows;
  libGroup.add(libBody);

  const libGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 2.2, 0.25)), mats.warmWindow);
  libGlass.position.set(0, 2.1, 2.65);
  libGroup.add(libGlass);

  const bookColors = [0xef4444, 0xf59e0b, 0x3b82f6, 0x10b981];
  bookColors.forEach((hex, idx) => {
    const bMat = trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5, flatShading: true }));
    const bk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.5, 0.3)), bMat);
    bk.position.set(-1.3 + idx * 0.9, 3.65, 2.7);
    libGroup.add(bk);
  });

  const libRoof = createGableRoof(7.6, 9.6, 2.3, mats.roofTeal, mats.roofOrange, mats.goldLeaf, geometries, false);
  libRoof.rotation.y = Math.PI / 2;
  libRoof.position.set(0, 3.95, -0.3);
  libGroup.add(libRoof);

  addNightLight(libGroup, 0, 2.8, 3.6, 0xffd27d, 18, 18);
  tagGroupForLocation(libGroup, 'library');
  root.add(libGroup);
  clickTargets.set('library', libGroup);

  // --- K. ศาลาญานสิริ (Top-left at -29, 0, -31) ---
  const salaYanGroup = new THREE.Group();
  salaYanGroup.position.set(-29, 0, -31);

  const syBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 0.75, 11.2)), mats.stoneBase);
  syBase.position.y = 0.37;
  syBase.receiveShadow = enableShadows;
  salaYanGroup.add(syBase);

  const syColGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 3.8, 8));
  for (const cx of [-6.4, -2.1, 2.1, 6.4]) {
    for (const cz of [-4.4, 4.4]) {
      const col = new THREE.Mesh(syColGeo, mats.whitePlaster);
      col.position.set(cx, 2.65, cz);
      col.castShadow = enableShadows;
      salaYanGroup.add(col);
    }
  }

  const syRoof1 = createGableRoof(12.2, 16.4, 2.4, mats.roofOrange, mats.goldLeaf, mats.goldLeaf, geometries, true);
  syRoof1.rotation.y = Math.PI / 2;
  syRoof1.position.y = 4.55;
  salaYanGroup.add(syRoof1);

  const syRoof2 = createGableRoof(8.2, 11.4, 2.0, mats.roofOrange, mats.creamWall, mats.goldLeaf, geometries, true);
  syRoof2.rotation.y = Math.PI / 2;
  syRoof2.position.y = 6.2;
  salaYanGroup.add(syRoof2);

  const syLantern = createLantern(mats, geometries, 1.3);
  syLantern.position.set(0, 3.7, 0);
  salaYanGroup.add(syLantern);

  addNightLight(salaYanGroup, 0, 3.5, 0, 0xffbe55, 20, 18);
  tagGroupForLocation(salaYanGroup, 'sala-yansiri');
  root.add(salaYanGroup);
  clickTargets.set('sala-yansiri', salaYanGroup);

  // =========================================================================
  // 5. EAST ZONE (โซนขวา: กุฏิพระภิกษุสามเณร, ศาลาเศรษฐีวรรณ, หอระฆัง, หอกลอง)
  // =========================================================================

  // --- L. หอระฆัง (Bottom-right at 40, 0, 27) ---
  const bellGroup = new THREE.Group();
  bellGroup.position.set(40, 0, 27);

  const btTier1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 3.4, 5.2)), mats.whitePlaster);
  btTier1.position.y = 1.7;
  btTier1.castShadow = enableShadows;
  bellGroup.add(btTier1);

  const btCornice1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 0.4, 5.8)), mats.goldLeaf);
  btCornice1.position.y = 3.5;
  bellGroup.add(btCornice1);

  const btTier2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 3.0, 4.2)), mats.creamWall);
  btTier2.position.y = 5.1;
  btTier2.castShadow = enableShadows;
  bellGroup.add(btTier2);

  const btDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.35, 4.6)), mats.goldLeaf);
  btDeck.position.y = 6.75;
  bellGroup.add(btDeck);

  for (const bx of [-1.6, 1.6]) {
    for (const bz of [-1.6, 1.6]) {
      const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 3.1, 6)), mats.pillarRed);
      p.position.set(bx, 8.45, bz);
      p.castShadow = enableShadows;
      bellGroup.add(p);
    }
  }

  const bellBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.78, 1.35, 10)), mats.bronzeBell);
  bellBody.position.set(0, 8.5, 0);
  bellGroup.add(bellBody);

  const btRoof = createGableRoof(5.2, 5.2, 2.2, mats.roofRed, mats.goldLeaf, mats.goldLeaf, geometries, true);
  btRoof.position.y = 10.0;
  bellGroup.add(btRoof);

  const btSpire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.4, 1.8, 6)), mats.goldLeaf);
  btSpire.position.y = 12.9;
  bellGroup.add(btSpire);

  addNightLight(bellGroup, 0, 8.6, 0, 0xffd166, 22, 18);
  tagGroupForLocation(bellGroup, 'bell-tower');
  root.add(bellGroup);
  clickTargets.set('bell-tower', bellGroup);

  // --- M. หอกลอง (Right next to Bell Tower at 48, 0, 27) ---
  const drumGroup = new THREE.Group();
  drumGroup.position.set(48, 0, 27);

  const dtBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 3.6, 5.0)), mats.whitePlaster);
  dtBase.position.y = 1.8;
  dtBase.castShadow = enableShadows;
  drumGroup.add(dtBase);

  const dtDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.4, 0.4, 5.4)), mats.teakWood);
  dtDeck.position.y = 3.8;
  drumGroup.add(dtDeck);

  for (const dx of [-1.9, 1.9]) {
    for (const dz of [-1.9, 1.9]) {
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 3.2, 6)), mats.teakWood);
      col.position.set(dx, 5.6, dz);
      col.castShadow = enableShadows;
      drumGroup.add(col);
    }
  }

  const drumGeo = trackGeo(new THREE.CylinderGeometry(0.82, 0.82, 2.0, 12));
  drumGeo.rotateZ(Math.PI / 2);
  const drumMesh = new THREE.Mesh(drumGeo, mats.roofRed);
  drumMesh.position.set(0, 5.3, 0);
  drumGroup.add(drumMesh);

  const drumHeadGeo = trackGeo(new THREE.CylinderGeometry(0.84, 0.84, 0.15, 12));
  drumHeadGeo.rotateZ(Math.PI / 2);
  for (const hx of [-1.0, 1.0]) {
    const head = new THREE.Mesh(drumHeadGeo, mats.creamWall);
    head.position.set(hx, 5.3, 0);
    drumGroup.add(head);
  }

  const dtRoof1 = createGableRoof(6.2, 6.2, 2.1, mats.roofRed, mats.goldLeaf, mats.goldLeaf, geometries, true);
  dtRoof1.position.y = 7.2;
  drumGroup.add(dtRoof1);

  const dtRoof2 = createGableRoof(4.0, 4.2, 1.7, mats.roofRed, mats.creamWall, mats.goldLeaf, geometries, true);
  dtRoof2.position.y = 8.7;
  drumGroup.add(dtRoof2);

  addNightLight(drumGroup, 0, 6.0, 0, 0xffbe55, 20, 18);
  tagGroupForLocation(drumGroup, 'drum-tower');
  root.add(drumGroup);
  clickTargets.set('drum-tower', drumGroup);

  // --- N. ศาลาเศรษฐีวรรณ (Middle-right N-S along East road at 39, 0, 10) ---
  const salaSetthiGroup = new THREE.Group();
  salaSetthiGroup.position.set(39, 0, 10);

  const ssBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.2, 0.9, 18.0)), mats.stoneBase);
  ssBase.position.y = 0.45;
  ssBase.castShadow = enableShadows;
  ssBase.receiveShadow = enableShadows;
  salaSetthiGroup.add(ssBase);

  const ssBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.0, 4.3, 15.2)), mats.creamWall);
  ssBody.position.y = 3.05;
  ssBody.castShadow = enableShadows;
  salaSetthiGroup.add(ssBody);

  for (let sz = -7.0; sz <= 7.0; sz += 3.5) {
    for (const sx of [-5.4, 5.4]) {
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 4.5, 8)), mats.whitePlaster);
      col.position.set(sx, 3.15, sz);
      col.castShadow = enableShadows;
      salaSetthiGroup.add(col);
    }
  }

  for (let wz = -4.5; wz <= 4.5; wz += 3.0) {
    for (const wx of [-5.04, 5.04]) {
      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 2.0, 1.4)), mats.warmWindow);
      win.position.set(wx, 3.2, wz);
      salaSetthiGroup.add(win);
    }
  }

  const ssRoof1 = createGableRoof(12.6, 17.6, 2.8, mats.roofRed, mats.goldLeaf, mats.goldLeaf, geometries, true);
  ssRoof1.position.y = 5.2;
  salaSetthiGroup.add(ssRoof1);

  const ssRoof2 = createGableRoof(8.8, 12.8, 2.4, mats.roofTerracotta, mats.creamWall, mats.goldLeaf, geometries, true);
  ssRoof2.position.y = 7.2;
  salaSetthiGroup.add(ssRoof2);

  addNightLight(salaSetthiGroup, 0, 4.2, 0, 0xffcc66, 24, 22);
  tagGroupForLocation(salaSetthiGroup, 'sala-setthiwan');
  root.add(salaSetthiGroup);
  clickTargets.set('sala-setthiwan', salaSetthiGroup);

  // --- O. กุฏิพระภิกษุสามเณร (Top-right cluster at 37, 0, -26) ---
  const kutiGroup = new THREE.Group();
  kutiGroup.position.set(37, 0, -26);

  const buildSingleKuti = (kx: number, kz: number, rotY = 0) => {
    const k = new THREE.Group();
    k.position.set(kx, 0, kz);
    k.rotation.y = rotY;

    for (const px of [-2.8, 2.8]) {
      for (const pz of [-2.2, 2.2]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 1.6, 0.55)), mats.whitePlaster);
        post.position.set(px, 0.8, pz);
        post.castShadow = enableShadows;
        k.add(post);
      }
    }

    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.35, 6.2)), mats.darkWood);
    deck.position.y = 1.65;
    deck.castShadow = enableShadows;
    k.add(deck);

    const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 2.8, 5.0)), mats.teakWood);
    cabin.position.y = 3.2;
    cabin.castShadow = enableShadows;
    k.add(cabin);

    for (const wx of [-1.5, 1.5]) {
      const winF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 1.25, 0.2)), mats.warmWindow);
      winF.position.set(wx, 3.25, 2.55);
      k.add(winF);

      const winB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 1.25, 0.2)), mats.warmWindow);
      winB.position.set(wx, 3.25, -2.55);
      k.add(winB);
    }

    const kRoof = createGableRoof(6.6, 7.6, 2.1, mats.roofTerracotta, mats.creamWall, mats.goldLeaf, geometries, false);
    kRoof.rotation.y = Math.PI / 2;
    kRoof.position.y = 4.6;
    k.add(kRoof);

    return k;
  };

  kutiGroup.add(buildSingleKuti(-3.2, -4.2, 0));
  kutiGroup.add(buildSingleKuti(7.2, -3.5, Math.PI / 2));

  // Well (บ่อน้ำ) beside Kuti
  const wellRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.25, 0.9, 8)), mats.stoneBase);
  wellRim.position.set(1.8, 0.45, 2.5);
  kutiGroup.add(wellRim);
  const wellWater = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.92, 0.92, 0.7, 8)), mats.pondWater);
  wellWater.position.set(1.8, 0.5, 2.5);
  kutiGroup.add(wellWater);

  addNightLight(kutiGroup, -3, 3.5, -3, 0xffb347, 18, 18);
  addNightLight(kutiGroup, 6, 3.5, -2, 0xffb347, 18, 18);
  tagGroupForLocation(kutiGroup, 'kuti');
  root.add(kutiGroup);
  clickTargets.set('kuti', kutiGroup);

  // =========================================================================
  // 6. MAP-ACCURATE SUPPORTING LANDMARKS FROM THE PHOTO
  // =========================================================================

  // 1) อนุสาวรีย์แรด (Rhino Monument near Library at -39, 0, 31)
  const rhinoGroup = new THREE.Group();
  rhinoGroup.position.set(-39, 0, 31.5);
  const rPed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.9, 2.2)), mats.stoneBase);
  rPed.position.y = 0.45;
  rhinoGroup.add(rPed);
  const rBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7, flatShading: true }));
  const rBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 1.1, 1.05)), rBodyMat);
  rBody.position.set(0, 1.65, 0);
  rBody.castShadow = enableShadows;
  rhinoGroup.add(rBody);
  const rHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.85, 0.8)), rBodyMat);
  rHead.position.set(1.1, 1.75, 0);
  rhinoGroup.add(rHead);
  const rHorn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.55, 5)), mats.creamWall);
  rHorn.position.set(1.42, 2.25, 0);
  rHorn.rotation.z = -0.35;
  rhinoGroup.add(rHorn);
  for (const [lx, lz] of [[-0.6, 0.35], [0.6, 0.35], [-0.6, -0.35], [0.6, -0.35]]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.6, 0.32)), rBodyMat);
    leg.position.set(lx, 1.05, lz);
    rhinoGroup.add(leg);
  }
  root.add(rhinoGroup);

  // 2) เจ้าแม่กวนอิม (Guanyin Shrine Statue at -16, 0, -8)
  const guanyin = new THREE.Group();
  guanyin.position.set(-16, 0, -8);
  const gBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.6, 1.9, 0.9, 8)), mats.lotusPink);
  gBase.position.y = 0.45;
  guanyin.add(gBase);
  const gRobe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 1.05, 3.6, 8)), mats.whitePlaster);
  gRobe.position.y = 2.7;
  gRobe.castShadow = enableShadows;
  guanyin.add(gRobe);
  const gHead = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.52, 1)), mats.whitePlaster);
  gHead.position.y = 4.85;
  guanyin.add(gHead);
  const gHalo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.85, 0.08, 6, 12)), mats.goldLeaf);
  gHalo.position.set(0, 4.9, -0.2);
  guanyin.add(gHalo);
  root.add(guanyin);

  // 3) ต้นโพธิ์ใหญ่ (Sacred Bodhi Tree at -17, 0, -28)
  const bodhi = new THREE.Group();
  bodhi.position.set(-17, 0, -28);
  const bRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.8, 0.65, 8)), mats.whitePlaster);
  bRing.position.y = 0.32;
  bodhi.add(bRing);
  const bTrunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.9, 4.2, 7)), mats.trunkBrown);
  bTrunk.position.y = 2.4;
  bTrunk.castShadow = enableShadows;
  bodhi.add(bTrunk);
  for (const [cx, cy, cz, cr] of [[0, 5.6, 0, 2.8], [-1.7, 4.9, 1.1, 1.9], [1.8, 5.0, -0.9, 2.0], [0.4, 5.1, 1.6, 1.8]]) {
    const crMesh = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(cr, 0)), mats.foliageEmerald);
    crMesh.position.set(cx, cy, cz);
    crMesh.castShadow = enableShadows;
    bodhi.add(crMesh);
  }
  root.add(bodhi);

  // 4) ศาลาพักผ่อน (Cute Round Rest Pavilions)
  for (const [rx, rz] of [[-22, 9], [-22, -16], [-11, -24], [13, -27]]) {
    const rest = new THREE.Group();
    rest.position.set(rx, 0, rz);
    const rf = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.3, 2.4, 0.4, 8)), mats.stoneBase);
    rf.position.y = 0.2;
    rest.add(rf);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 2.4, 6)), mats.teakWood);
      p.position.set(Math.cos(a) * 1.75, 1.4, Math.sin(a) * 1.75);
      rest.add(p);
    }
    const rRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.8, 1.8, 8)), mats.darkWood);
    rRoof.position.y = 3.5;
    rRoof.castShadow = enableShadows;
    rest.add(rRoof);
    root.add(rest);
  }

  // 5) Supporting buildings on West & East margins (สำนักงานการศึกษา, อาคารรถไฟ, หอฉันท์, กุฏิเจ้าอาวาส, พิพิธภัณฑ์, ป้อมยาม)
  const addMiniBuilding = (x: number, z: number, w: number, h: number, dLen: number, wallM: THREE.Material, roofM: THREE.Material, rotY = 0) => {
    const mg = new THREE.Group();
    mg.position.set(x, 0, z);
    mg.rotation.y = rotY;
    const b = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, dLen)), wallM);
    b.position.y = h / 2;
    b.castShadow = enableShadows;
    mg.add(b);
    const rf = createGableRoof(w + 1.2, dLen + 1.2, 1.6, roofM, mats.creamWall, mats.goldLeaf, geometries, false);
    rf.position.y = h;
    mg.add(rf);
    root.add(mg);
  };

  // West margin: สำนักงานการศึกษา & อาคารรถไฟอนุสรณ์
  addMiniBuilding(-47, -14, 4.4, 2.8, 7.5, mats.teakWood, mats.roofTerracotta);
  addMiniBuilding(-47, -26, 4.4, 2.8, 9.5, mats.darkWood, mats.roofRed);
  // East margin: หอฉันท์, กุฏิเจ้าอาวาส, ห้องพิพิธภัณฑ์, ป้อมยาม
  addMiniBuilding(32, -16, 8.2, 3.0, 5.2, mats.teakWood, mats.roofTerracotta);
  addMiniBuilding(42, -9, 4.6, 3.0, 6.2, mats.roofRed, mats.goldLeaf);
  addMiniBuilding(44, -2, 5.6, 3.0, 4.8, mats.creamWall, mats.roofBlue);
  addMiniBuilding(49, 34.5, 3.4, 2.6, 3.0, mats.whitePlaster, mats.roofBlue);

  // =========================================================================
  // 7. INSTANCED LOW-POLY TREES
  // =========================================================================
  const treeCoords: Array<[number, number, number, boolean]> = [
    [-51, 23, 1.0, true],
    [-32, 27, 0.95, false],
    [-22, 29, 1.0, true],
    [22, 29, 1.05, true],
    [32, 27, 1.0, false],
    [29, 8, 0.95, true],
    [29, -4, 0.95, false],
    [51, -12, 1.1, false],
    [51, -34, 1.1, true],
    [-51, -34, 1.1, false],
    [-22, -39, 0.95, true],
    [16, -39, 0.95, false],
    [25, -37, 1.05, true],
  ];

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.44, 2.8, 6));
  const crownGeo1 = trackGeo(new THREE.IcosahedronGeometry(1.65, 0));
  const crownGeo2 = trackGeo(new THREE.IcosahedronGeometry(1.15, 0));

  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.trunkBrown, treeCoords.length);
  trunkInst.castShadow = enableShadows;

  const greenCount = treeCoords.filter((t) => !t[3]).length;
  const yellowCount = treeCoords.filter((t) => t[3]).length;

  const greenInst1 = new THREE.InstancedMesh(crownGeo1, mats.foliageGreen, greenCount);
  const greenInst2 = new THREE.InstancedMesh(crownGeo2, mats.foliageEmerald, greenCount);
  greenInst1.castShadow = enableShadows;
  greenInst2.castShadow = enableShadows;

  const yellowInst1 = new THREE.InstancedMesh(crownGeo1, mats.foliageYellow, yellowCount);
  const yellowInst2 = new THREE.InstancedMesh(crownGeo2, mats.foliageGreen, yellowCount);
  yellowInst1.castShadow = enableShadows;

  const dummy = new THREE.Object3D();
  let gIdx = 0;
  let yIdx = 0;

  treeCoords.forEach(([tx, tz, sc, isYellow], idx) => {
    dummy.position.set(tx, 1.4 * sc, tz);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    if (isYellow) {
      dummy.position.set(tx, 3.4 * sc, tz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      yellowInst1.setMatrixAt(yIdx, dummy.matrix);

      dummy.position.set(tx + 0.65 * sc, 4.35 * sc, tz - 0.4 * sc);
      dummy.scale.setScalar(sc * 0.9);
      dummy.updateMatrix();
      yellowInst2.setMatrixAt(yIdx, dummy.matrix);
      yIdx++;
    } else {
      dummy.position.set(tx, 3.5 * sc, tz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      greenInst1.setMatrixAt(gIdx, dummy.matrix);

      dummy.position.set(tx - 0.55 * sc, 4.45 * sc, tz + 0.4 * sc);
      dummy.scale.setScalar(sc * 0.9);
      dummy.updateMatrix();
      greenInst2.setMatrixAt(gIdx, dummy.matrix);
      gIdx++;
    }
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  greenInst1.instanceMatrix.needsUpdate = true;
  greenInst2.instanceMatrix.needsUpdate = true;
  yellowInst1.instanceMatrix.needsUpdate = true;
  yellowInst2.instanceMatrix.needsUpdate = true;

  trunkInst.computeBoundingSphere();
  greenInst1.computeBoundingSphere();
  greenInst2.computeBoundingSphere();
  yellowInst1.computeBoundingSphere();
  yellowInst2.computeBoundingSphere();

  root.add(trunkInst, greenInst1, greenInst2, yellowInst1, yellowInst2);

  return {
    root,
    clickTargets,
    nightPointLights,
    vehicles,
    flagMesh,
    lotusPondRipples,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      extraMaterials.forEach((m) => m.dispose());
    },
  };
}
