import * as THREE from 'three';

export interface SceneMaterialRig {
  // Architectural materials
  creamWall: THREE.MeshStandardMaterial;
  whitePlaster: THREE.MeshStandardMaterial;
  stoneBase: THREE.MeshStandardMaterial;
  teakWood: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  goldLeaf: THREE.MeshStandardMaterial;
  bronzeBell: THREE.MeshStandardMaterial;
  roofRed: THREE.MeshStandardMaterial;
  roofTerracotta: THREE.MeshStandardMaterial;
  roofBlue: THREE.MeshStandardMaterial;
  roofTeal: THREE.MeshStandardMaterial;
  roofOrange: THREE.MeshStandardMaterial;
  emeraldTrim: THREE.MeshStandardMaterial;
  pillarRed: THREE.MeshStandardMaterial;
  pondWater: THREE.MeshStandardMaterial;
  grassMain: THREE.MeshStandardMaterial;
  grassLight: THREE.MeshStandardMaterial;
  pathPaving: THREE.MeshStandardMaterial;
  courtyardPaving: THREE.MeshStandardMaterial;
  asphaltRoad: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  lampPostDark: THREE.MeshStandardMaterial;
  trunkBrown: THREE.MeshStandardMaterial;
  foliageGreen: THREE.MeshStandardMaterial;
  foliageEmerald: THREE.MeshStandardMaterial;
  foliageYellow: THREE.MeshStandardMaterial;
  lotusPink: THREE.MeshStandardMaterial;

  // Dynamic Night-Glowing Materials
  warmWindow: THREE.MeshStandardMaterial;
  coolWindow: THREE.MeshStandardMaterial;
  lanternGlow: THREE.MeshStandardMaterial;
  streetLampBulb: THREE.MeshStandardMaterial;
  signBoardSchoolMat: THREE.MeshStandardMaterial;
  signBoardTempleMat: THREE.MeshStandardMaterial;
  schoolBannerMat: THREE.MeshStandardMaterial;

  // Helpers to update day/night factor (0 = full day, 1 = full night)
  updateNightFactor: (nightFactor: number) => void;
  dispose: () => void;
}

function createThaiSignTexture(
  title: string,
  subtitle: string,
  bgStart: string,
  bgEnd: string,
  borderHex: string,
  textHex: string,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 384);
  grad.addColorStop(0, bgStart);
  grad.addColorStop(1, bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 384);

  // Outer golden border
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 18;
  ctx.strokeRect(20, 20, 984, 344);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.strokeRect(40, 40, 944, 304);

  // Decorative Lanna emblem diamond
  ctx.fillStyle = borderHex;
  ctx.beginPath();
  ctx.moveTo(512, 56);
  ctx.lineTo(532, 76);
  ctx.lineTo(512, 96);
  ctx.lineTo(492, 76);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 66px "Prompt", "Sarabun", sans-serif';
  ctx.fillText(title, 512, 185);

  ctx.fillStyle = accentHex;
  ctx.font = '500 36px "Prompt", "Sarabun", sans-serif';
  ctx.fillText(subtitle, 512, 276);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createSceneMaterialRig(maxAnisotropy: number): SceneMaterialRig {
  const allMaterials: THREE.Material[] = [];
  const allTextures: THREE.Texture[] = [];

  const reg = <T extends THREE.Material>(m: T): T => {
    allMaterials.push(m);
    return m;
  };

  const creamWall = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfff6e5,
      roughness: 0.82,
      metalness: 0.02,
      flatShading: true,
    }),
  );

  const whitePlaster = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.78,
      metalness: 0.02,
      flatShading: true,
    }),
  );

  const stoneBase = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd6d3d1,
      roughness: 0.9,
      metalness: 0.04,
      flatShading: true,
    }),
  );

  const teakWood = reg(
    new THREE.MeshStandardMaterial({
      color: 0x9a5b2d,
      roughness: 0.75,
      metalness: 0.05,
      flatShading: true,
    }),
  );

  const darkWood = reg(
    new THREE.MeshStandardMaterial({
      color: 0x5c3419,
      roughness: 0.8,
      metalness: 0.05,
      flatShading: true,
    }),
  );

  const goldLeaf = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.25,
      metalness: 0.85,
      flatShading: true,
    }),
  );

  const bronzeBell = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.28,
      metalness: 0.82,
      flatShading: true,
    }),
  );

  const roofRed = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc2362b,
      roughness: 0.55,
      metalness: 0.08,
      flatShading: true,
    }),
  );

  const roofTerracotta = reg(
    new THREE.MeshStandardMaterial({
      color: 0xe06d3b,
      roughness: 0.6,
      metalness: 0.05,
      flatShading: true,
    }),
  );

  const roofBlue = reg(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.48,
      metalness: 0.12,
      flatShading: true,
    }),
  );

  const roofTeal = reg(
    new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      roughness: 0.52,
      metalness: 0.08,
      flatShading: true,
    }),
  );

  const roofOrange = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.52,
      metalness: 0.1,
      flatShading: true,
    }),
  );

  const emeraldTrim = reg(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.4,
      metalness: 0.22,
      flatShading: true,
    }),
  );

  const pillarRed = reg(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.5,
      metalness: 0.1,
      flatShading: true,
    }),
  );

  const pondWater = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.15,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.88,
      flatShading: true,
    }),
  );

  const grassMain = reg(
    new THREE.MeshStandardMaterial({
      color: 0x7bc96f,
      roughness: 0.92,
      metalness: 0.0,
      flatShading: true,
    }),
  );

  const grassLight = reg(
    new THREE.MeshStandardMaterial({
      color: 0x93d97e,
      roughness: 0.9,
      metalness: 0.0,
      flatShading: true,
    }),
  );

  const pathPaving = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf1e3c6,
      roughness: 0.85,
      metalness: 0.02,
      flatShading: true,
    }),
  );

  const courtyardPaving = reg(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.84,
      metalness: 0.04,
      flatShading: true,
    }),
  );

  const asphaltRoad = reg(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.88,
      metalness: 0.05,
      flatShading: true,
    }),
  );

  const sidewalk = reg(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.86,
      metalness: 0.02,
      flatShading: true,
    }),
  );

  const lampPostDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.65,
      flatShading: true,
    }),
  );

  const trunkBrown = reg(
    new THREE.MeshStandardMaterial({
      color: 0x7c4a2d,
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true,
    }),
  );

  const foliageGreen = reg(
    new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      roughness: 0.82,
      metalness: 0.02,
      flatShading: true,
    }),
  );

  const foliageEmerald = reg(
    new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      roughness: 0.82,
      metalness: 0.02,
      flatShading: true,
    }),
  );

  const foliageYellow = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.72,
      metalness: 0.02,
      flatShading: true,
    }),
  );

  const lotusPink = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      roughness: 0.65,
      metalness: 0.05,
      flatShading: true,
    }),
  );

  // Night-glowing windows and lanterns
  const warmWindow = reg(
    new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.25,
      metalness: 0.2,
      emissive: new THREE.Color(0xffb347),
      emissiveIntensity: 0.0,
      flatShading: true,
    }),
  );

  const coolWindow = reg(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.22,
      metalness: 0.25,
      emissive: new THREE.Color(0xffe082),
      emissiveIntensity: 0.0,
      flatShading: true,
    }),
  );

  const lanternGlow = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.35,
      metalness: 0.05,
      emissive: new THREE.Color(0xff9f1c),
      emissiveIntensity: 0.15,
      flatShading: true,
    }),
  );

  const streetLampBulb = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      roughness: 0.3,
      metalness: 0.1,
      emissive: new THREE.Color(0xffd166),
      emissiveIntensity: 0.1,
      flatShading: true,
    }),
  );

  const schoolTex = createThaiSignTexture(
    'โรงเรียนศรีสุนทรสีลวิสุทธิ์',
    'SRISUNTHORN SILAWISUT SCHOOL',
    '#1e3a8a',
    '#1d4ed8',
    '#fbbf24',
    '#ffffff',
    '#fde68a',
    maxAnisotropy,
  );
  allTextures.push(schoolTex);

  const templeTex = createThaiSignTexture(
    'วัดล้อมแรด',
    'อำเภอเถิน · จังหวัดลำปาง',
    '#7f1d1d',
    '#b91c1c',
    '#fbbf24',
    '#ffffff',
    '#fde68a',
    maxAnisotropy,
  );
  allTextures.push(templeTex);

  const bannerTex = createThaiSignTexture(
    'โรงเรียนศรีสุนทรสีลวิสุทธิ์',
    'อาคารเรียนเฉลิมพระเกียรติ',
    '#1d4ed8',
    '#2563eb',
    '#facc15',
    '#ffffff',
    '#fef08a',
    maxAnisotropy,
  );
  allTextures.push(bannerTex);

  const signBoardSchoolMat = reg(
    new THREE.MeshStandardMaterial({
      map: schoolTex,
      roughness: 0.45,
      metalness: 0.1,
      emissiveMap: schoolTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.0,
    }),
  );

  const signBoardTempleMat = reg(
    new THREE.MeshStandardMaterial({
      map: templeTex,
      roughness: 0.45,
      metalness: 0.1,
      emissiveMap: templeTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.0,
    }),
  );

  const schoolBannerMat = reg(
    new THREE.MeshStandardMaterial({
      map: bannerTex,
      roughness: 0.5,
      metalness: 0.08,
      emissiveMap: bannerTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.0,
    }),
  );

  const dayWinColor = new THREE.Color(0x93c5fd);
  const nightWinColor = new THREE.Color(0xffdfa0);
  const dayCoolColor = new THREE.Color(0xbae6fd);
  const nightCoolColor = new THREE.Color(0xffe8a3);

  function updateNightFactor(nightFactor: number) {
    const n = THREE.MathUtils.clamp(nightFactor, 0, 1);

    warmWindow.color.copy(dayWinColor).lerp(nightWinColor, n);
    warmWindow.emissiveIntensity = n * 2.2;

    coolWindow.color.copy(dayCoolColor).lerp(nightCoolColor, n);
    coolWindow.emissiveIntensity = n * 1.9;

    lanternGlow.emissiveIntensity = 0.15 + n * 2.8;
    streetLampBulb.emissiveIntensity = 0.1 + n * 3.4;

    signBoardSchoolMat.emissiveIntensity = n * 0.65;
    signBoardTempleMat.emissiveIntensity = n * 0.65;
    schoolBannerMat.emissiveIntensity = n * 0.55;
  }

  function dispose() {
    allMaterials.forEach((m) => m.dispose());
    allTextures.forEach((t) => t.dispose());
  }

  return {
    creamWall,
    whitePlaster,
    stoneBase,
    teakWood,
    darkWood,
    goldLeaf,
    bronzeBell,
    roofRed,
    roofTerracotta,
    roofBlue,
    roofTeal,
    roofOrange,
    emeraldTrim,
    pillarRed,
    pondWater,
    grassMain,
    grassLight,
    pathPaving,
    courtyardPaving,
    asphaltRoad,
    sidewalk,
    lampPostDark,
    trunkBrown,
    foliageGreen,
    foliageEmerald,
    foliageYellow,
    lotusPink,
    warmWindow,
    coolWindow,
    lanternGlow,
    streetLampBulb,
    signBoardSchoolMat,
    signBoardTempleMat,
    schoolBannerMat,
    updateNightFactor,
    dispose,
  };
}
