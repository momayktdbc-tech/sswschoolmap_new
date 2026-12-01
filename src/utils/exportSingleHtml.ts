import { CAMPUS_LOCATIONS, OVERVIEW_CAMERA, ZONE_META } from '../data/locations';

export function downloadStandaloneSingleHtml(): void {
  const locationsJson = JSON.stringify(CAMPUS_LOCATIONS);
  const zonesJson = JSON.stringify(ZONE_META);
  const overviewJson = JSON.stringify(OVERVIEW_CAMERA);

  const html = `<!doctype html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>แผนที่ 3 มิติ โรงเรียนศรีสุนทรสีลวิสุทธิ์ · วัดล้อมแรด</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; font-family: "Prompt", system-ui, sans-serif; background: #0f172a; }
    #canvas-wrap { position: fixed; inset: 0; }
    #labels-layer { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 10; }
    .floating-label {
      position: absolute; top: 0; left: 0; pointer-events: auto; cursor: pointer;
      display: inline-flex; align-items: center; gap: 6px;
      padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: 600;
      color: #0f172a; background: rgba(255,255,255,0.92); border: 1.5px solid rgba(15,23,42,0.12);
      box-shadow: 0 4px 12px rgba(15,23,42,0.16); white-space: nowrap;
      transition: background 0.15s, color 0.15s, border-color 0.15s;
    }
    .floating-label:hover, .floating-label.active {
      background: #1d4ed8; color: #ffffff; border-color: #fbbf24;
    }
    .floating-label .dot { width: 8px; height: 8px; border-radius: 9999px; flex-shrink: 0; }
    .topbar {
      position: fixed; top: 14px; left: 14px; right: 14px; z-index: 20; pointer-events: none;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
    }
    .card {
      pointer-events: auto; background: rgba(255,255,255,0.92); color: #0f172a;
      border: 1px solid rgba(15,23,42,0.1); border-radius: 14px;
      box-shadow: 0 10px 28px rgba(15,23,42,0.14);
    }
    body.night .card { background: rgba(15,23,42,0.9); color: #f8fafc; border-color: rgba(255,255,255,0.14); }
    body.night .floating-label { background: rgba(15,23,42,0.9); color: #f8fafc; border-color: rgba(255,255,255,0.2); }
    body.night .floating-label.active, body.night .floating-label:hover { background: #f59e0b; color: #0f172a; }
    .left-menu {
      position: fixed; top: 76px; left: 14px; bottom: 18px; width: 256px; z-index: 20;
      display: flex; flex-direction: column; padding: 12px; overflow: hidden;
    }
    .left-list { overflow-y: auto; flex: 1; margin-top: 8px; padding-right: 4px; }
    .zone-title { font-size: 11px; font-weight: 700; opacity: 0.65; margin: 10px 0 4px 6px; }
    .loc-btn {
      width: 100%; text-align: left; border: none; background: transparent; color: inherit;
      padding: 7px 10px; border-radius: 9px; font-size: 13px; font-family: inherit; cursor: pointer;
      display: flex; align-items: center; gap: 8px;
    }
    .loc-btn:hover { background: rgba(59,130,246,0.12); }
    .loc-btn.active { background: #2563eb; color: #ffffff; font-weight: 600; }
    .right-panel {
      position: fixed; top: 76px; right: 14px; width: 224px; z-index: 20; padding: 14px;
    }
    .btn-primary {
      border: none; cursor: pointer; font-family: inherit; font-weight: 600; font-size: 12px;
      padding: 8px 14px; border-radius: 10px; background: #2563eb; color: #ffffff;
    }
    .btn-toggle-row { display: flex; gap: 6px; margin-top: 10px; }
    .btn-seg {
      flex: 1; border: 1px solid rgba(148,163,184,0.35); background: transparent; color: inherit;
      border-radius: 8px; padding: 6px 8px; font-size: 12px; font-family: inherit; cursor: pointer;
    }
    .btn-seg.active { background: #f59e0b; color: #0f172a; border-color: #f59e0b; font-weight: 600; }
    .info-box {
      position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); z-index: 20;
      width: min(460px, 90vw); padding: 14px 16px; display: none;
    }
    .info-box.open { display: block; }
    @media (max-width: 768px) {
      .left-menu { width: 200px; top: 70px; }
      .right-panel { width: 175px; top: 70px; }
    }
  </style>
  <script type="importmap">
    {
      "imports": {
        "three": "https://unpkg.com/three@0.170.0/build/three.module.js",
        "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/"
      }
    }
  </script>
</head>
<body>
  <div id="canvas-wrap"></div>
  <div id="labels-layer"></div>

  <div class="topbar">
    <div class="card" style="padding: 10px 16px;">
      <div style="font-weight:700; font-size:15px;">โรงเรียนศรีสุนทรสีลวิสุทธิ์</div>
      <div style="font-size:12px; opacity:0.7;">แผนที่ 3 มิติ วัดล้อมแรด · อ.เถิน จ.ลำปาง</div>
    </div>
    <button id="overview-btn" class="btn-primary">มุมมองภาพรวม</button>
  </div>

  <aside class="card left-menu">
    <div style="font-weight:700; font-size:13px; padding: 2px 6px;">สถานที่ภายในแผนที่</div>
    <div id="left-list" class="left-list"></div>
  </aside>

  <aside class="card right-panel">
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <span style="font-weight:700; font-size:13px;">เวลาจำลอง</span>
      <span id="time-readout" style="font-size:13px; font-weight:600; font-variant-numeric:tabular-nums;">10:30 น.</span>
    </div>
    <input id="time-slider" type="range" min="6" max="23.5" step="0.25" value="10.5" style="width:100%; margin-top:10px;" />
    <div class="btn-toggle-row">
      <button id="btn-day" class="btn-seg active">กลางวัน</button>
      <button id="btn-sunset" class="btn-seg">พลบค่ำ</button>
      <button id="btn-night" class="btn-seg">กลางคืน</button>
    </div>
    <div id="light-hint" style="font-size:11px; opacity:0.7; margin-top:8px;">แสงธรรมชาติยามสาย</div>
  </aside>

  <div id="info-box" class="card info-box">
    <div style="display:flex; justify-content:space-between; align-items:start; gap:10px;">
      <div>
        <div id="info-zone" style="font-size:11px; font-weight:600; opacity:0.7;"></div>
        <div id="info-title" style="font-size:16px; font-weight:700; margin-top:2px;"></div>
      </div>
      <button id="info-close" style="border:none; background:transparent; color:inherit; cursor:pointer; font-size:16px;">✕</button>
    </div>
    <p id="info-desc" style="font-size:12.5px; line-height:1.55; opacity:0.85; margin-top:6px;"></p>
  </div>

  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

    const LOCATIONS = ${locationsJson};
    const ZONES = ${zonesJson};
    const OVERVIEW = ${overviewJson};

    const wrap = document.getElementById('canvas-wrap');
    const labelsLayer = document.getElementById('labels-layer');
    const leftList = document.getElementById('left-list');
    const timeSlider = document.getElementById('time-slider');
    const timeReadout = document.getElementById('time-readout');
    const lightHint = document.getElementById('light-hint');

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(window.innerWidth, window.innerHeight);
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87cefa);
    scene.fog = new THREE.FogExp2(0x87cefa, 0.003);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 500);
    camera.position.set(...OVERVIEW.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OVERVIEW.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.minDistance = 12;
    controls.maxDistance = 145;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;

    const hemi = new THREE.HemisphereLight(0xbae6fd, 0x65a30d, 0.78);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff5d6, 1.55);
    sun.position.set(45, 70, 42);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const d = 72;
    sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
    sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
    sun.shadow.camera.far = 210;
    scene.add(sun);

    const m = (hex, rough = 0.75, metal = 0.05) => new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal, flatShading: true });
    const cream = m(0xfff6e5, 0.82), white = m(0xf8fafc, 0.78), stone = m(0xd6d3d1, 0.9), teak = m(0x9a5b2d, 0.75);
    const gold = m(0xfbbf24, 0.25, 0.85), redRoof = m(0xc2362b, 0.55, 0.08), blueRoof = m(0x2563eb, 0.48, 0.12);
    const tealRoof = m(0x0d9488, 0.52), orangeRoof = m(0xf59e0b, 0.52), terraRoof = m(0xe06d3b, 0.6);
    const grass = m(0x7bc96f, 0.92, 0), pathMat = m(0xf1e3c6, 0.85, 0), roadMat = m(0x334155, 0.88, 0.05);
    const winMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.25, emissive: new THREE.Color(0xffb347), emissiveIntensity: 0, flatShading: true });
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.3, emissive: new THREE.Color(0xffd166), emissiveIntensity: 0.1, flatShading: true });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(340, 300), m(0x93d97e, 0.9, 0));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.15; ground.receiveShadow = true;
    scene.add(ground);
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(128, 0.25, 92), grass);
    lawn.position.set(0, -0.12, -2); lawn.receiveShadow = true; scene.add(lawn);

    const addPath = (x, z, w, dp) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, dp), pathMat);
      p.position.set(x, 0.02, z); p.receiveShadow = true; scene.add(p);
    };
    addPath(0, 12, 6.4, 54); addPath(0, 25, 58, 4.2); addPath(-20, 6, 36, 3.8); addPath(18, -2, 34, 3.8); addPath(-34, -4, 4, 54); addPath(30, 2, 3.8, 56);

    const road = new THREE.Mesh(new THREE.BoxGeometry(150, 0.14, 11.5), roadMat);
    road.position.set(0, 0.04, 44); road.receiveShadow = true; scene.add(road);
    const northRoad = new THREE.Mesh(new THREE.BoxGeometry(132, 0.12, 7.5), roadMat);
    northRoad.position.set(0, 0.03, -44); scene.add(northRoad);
    const westRoad = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.12, 95), roadMat);
    westRoad.position.set(-58, 0.03, 0); scene.add(westRoad);
    const eastRoad = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.12, 95), roadMat);
    eastRoad.position.set(58, 0.03, 0); scene.add(eastRoad);

    const nightLights = [];
    const addNL = (x, y, z, maxI) => {
      const pl = new THREE.PointLight(0xffcc66, 0, 22, 1.6);
      pl.position.set(x, y, z); pl.userData.maxI = maxI;
      scene.add(pl); nightLights.push(pl);
    };

    for (const lx of [-50, -30, -10, 10, 30, 50]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 5.4, 6), m(0x1e293b, 0.5, 0.6));
      pole.position.set(lx, 2.7, 37.5); scene.add(pole);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5), bulbMat);
      bulb.position.set(lx, 5.2, 38.6); scene.add(bulb);
      if (Math.abs(lx) === 10 || Math.abs(lx) === 30) addNL(lx, 5, 39, 18);
    }

    function gable(w, dp, h, rMat, gMat) {
      const s = new THREE.Shape(); s.moveTo(-w/2, 0); s.lineTo(w/2, 0); s.lineTo(0, h); s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: dp, bevelEnabled: false });
      geo.translate(0, 0, -dp/2);
      const grp = new THREE.Group();
      const mesh = new THREE.Mesh(geo, rMat); mesh.castShadow = true; grp.add(mesh);
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, dp + 0.3), gMat);
      ridge.position.y = h; grp.add(ridge);
      return grp;
    }

    function makeBuilding(x, z, w, h, dLen, wallMat, roofMat, tiers = 1, rotY = 0) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 0.8, dLen + 1.6), stone);
      base.position.y = 0.4; base.castShadow = true; base.receiveShadow = true; g.add(base);
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, dLen), wallMat);
      body.position.y = 0.8 + h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
      const winF = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, h * 0.4, dLen + 0.14), winMat);
      winF.position.y = 0.8 + h * 0.55; g.add(winF);
      for (let t = 0; t < tiers; t++) {
        const sc = 1 - t * 0.26;
        const rf = gable((w + 2.4) * sc, (dLen + 2.4) * sc, 2.8 * sc, roofMat, gold);
        rf.position.y = 0.8 + h + t * 1.7;
        g.add(rf);
      }
      addNL(x, h + 1.5, z + dLen * 0.4, 22);
      scene.add(g);
    }

    makeBuilding(0, 32, 8, 5.2, 2.4, white, redRoof, 2); // Pratu Khong
    makeBuilding(-13, 34, 5.6, 2.6, 1.0, blueRoof, gold, 1); // School Sign
    makeBuilding(13, 34, 5.6, 2.6, 1.0, redRoof, gold, 1); // Temple Sign
    makeBuilding(0, 5, 11.8, 5.4, 16.8, cream, redRoof, 3); // Viharn
    makeBuilding(0, -33, 21, 3.8, 9.0, cream, terraRoof, 1); // Canteen
    makeBuilding(-41, 1, 18.6, 6.8, 7.2, cream, blueRoof, 1, Math.PI / 2); // School N-S
    makeBuilding(-41, 19, 7.6, 4.0, 10.6, white, redRoof, 2, Math.PI * 0.22); // Ubosot
    makeBuilding(-48, 32, 8.0, 3.5, 5.8, cream, tealRoof, 1); // Library
    makeBuilding(-29, -31, 14.0, 4.2, 10.0, white, orangeRoof, 2); // Sala Yan Siri
    makeBuilding(40, 27, 4.8, 8.2, 4.8, white, redRoof, 2); // Bell Tower
    makeBuilding(48, 27, 4.8, 6.5, 4.8, teak, redRoof, 2); // Drum Tower
    makeBuilding(39, 10, 10.0, 4.5, 15.2, cream, redRoof, 2); // Sala Setthi Wan
    makeBuilding(37, -26, 13, 3.4, 9, teak, terraRoof, 1); // Kuti

    // White Lanna Chedi Ho Tham (17, 0, -11)
    const htGrp = new THREE.Group(); htGrp.position.set(17, 0, -11);
    const htB = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.6, 7.6), white); htB.position.y = 1.8; htGrp.add(htB);
    const htC = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.0, 5.2), white); htC.position.y = 5.1; htGrp.add(htC);
    const htW = new THREE.Mesh(new THREE.BoxGeometry(5.3, 1.6, 1.5), winMat); htW.position.y = 5.1; htGrp.add(htW);
    const htSp = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5.2, 8), gold); htSp.position.y = 9.2; htGrp.add(htSp);
    addNL(17, 5.5, -7, 22); scene.add(htGrp);

    // Trees
    const treeLocs = [[-51,23],[-32,27],[-22,29],[22,29],[32,27],[29,8],[51,-12],[51,-34],[-51,-34],[-22,-39],[16,-39]];
    for (const [tx, tz] of treeLocs) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 2.8, 6), m(0x7c4a2d, 0.9));
      tr.position.set(tx, 1.4, tz); tr.castShadow = true; scene.add(tr);
      const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 0), m(0x4ade80, 0.8));
      cr.position.set(tx, 3.6, tz); cr.castShadow = true; scene.add(cr);
    }

    // Labels & Left Menu
    const labelMap = new Map();
    const btnMap = new Map();
    let activeId = null;
    let flying = false;
    const flyPos = new THREE.Vector3(...OVERVIEW.position);
    const flyTgt = new THREE.Vector3(...OVERVIEW.target);

    function selectLocation(id) {
      activeId = id;
      const loc = LOCATIONS.find(l => l.id === id);
      if (!loc) return;
      flyPos.set(...loc.cameraPosition);
      flyTgt.set(...loc.cameraTarget);
      flying = true;
      btnMap.forEach((b, k) => b.classList.toggle('active', k === id));
      labelMap.forEach((l, k) => l.classList.toggle('active', k === id));
      document.getElementById('info-zone').textContent = loc.zoneLabel;
      document.getElementById('info-title').textContent = loc.name;
      document.getElementById('info-desc').textContent = loc.description;
      document.getElementById('info-box').classList.add('open');
    }

    Object.entries(ZONES).sort((a, b) => a[1].order - b[1].order).forEach(([zKey, zMeta]) => {
      const zTitle = document.createElement('div');
      zTitle.className = 'zone-title';
      zTitle.textContent = zMeta.label;
      leftList.appendChild(zTitle);
      LOCATIONS.filter(l => l.zone === zKey).forEach(loc => {
        const btn = document.createElement('button');
        btn.className = 'loc-btn';
        btn.innerHTML = '<span style="width:8px;height:8px;border-radius:999px;background:' + loc.accentHex + ';flex-shrink:0;"></span><span>' + loc.shortName + '</span>';
        btn.onclick = () => selectLocation(loc.id);
        leftList.appendChild(btn);
        btnMap.set(loc.id, btn);

        const lbl = document.createElement('button');
        lbl.className = 'floating-label';
        lbl.innerHTML = '<span class="dot" style="background:' + loc.accentHex + '"></span><span>' + loc.name + '</span>';
        lbl.onclick = () => selectLocation(loc.id);
        labelsLayer.appendChild(lbl);
        labelMap.set(loc.id, lbl);
      });
    });

    document.getElementById('overview-btn').onclick = () => {
      activeId = null;
      flyPos.set(...OVERVIEW.position);
      flyTgt.set(...OVERVIEW.target);
      flying = true;
      btnMap.forEach(b => b.classList.remove('active'));
      labelMap.forEach(l => l.classList.remove('active'));
      document.getElementById('info-box').classList.remove('open');
    };
    document.getElementById('info-close').onclick = () => document.getElementById('info-box').classList.remove('open');
    controls.addEventListener('start', () => { flying = false; });

    let currentHour = 10.5, targetHour = 10.5;
    function setHour(h) {
      targetHour = h;
      timeSlider.value = String(h);
      const hh = Math.floor(h);
      const mm = Math.round((h - hh) * 60);
      timeReadout.textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ' น.';
      document.body.classList.toggle('night', h >= 18.2 || h < 6.5);
      document.getElementById('btn-day').classList.toggle('active', h >= 8 && h < 16.5);
      document.getElementById('btn-sunset').classList.toggle('active', h >= 16.5 && h < 19);
      document.getElementById('btn-night').classList.toggle('active', h >= 19 || h < 7);
      lightHint.textContent = (h >= 18 || h < 6.5) ? 'ไฟอาคารและไฟถนนเปิดสว่าง' : 'แสงธรรมชาติกลางวัน';
    }
    timeSlider.oninput = (e) => setHour(parseFloat(e.target.value));
    document.getElementById('btn-day').onclick = () => setHour(11);
    document.getElementById('btn-sunset').onclick = () => setHour(17.75);
    document.getElementById('btn-night').onclick = () => setHour(20.5);

    const dayCol = new THREE.Color(0x87cefa), sunsetCol = new THREE.Color(0xfb923c), nightCol = new THREE.Color(0x0b132b), tmpCol = new THREE.Color();
    const proj = new THREE.Vector3();
    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1);
      currentHour = THREE.MathUtils.damp(currentHour, targetHour, 7, dt);

      let nf = 0;
      if (currentHour >= 17 && currentHour < 19.2) nf = THREE.MathUtils.smoothstep(currentHour, 17, 19.2);
      else if (currentHour >= 19.2 || currentHour < 6) nf = 1;
      else if (currentHour < 7.8) nf = 1 - THREE.MathUtils.smoothstep(currentHour, 6, 7.8);

      if (currentHour >= 16.5 && currentHour < 18.2) tmpCol.copy(dayCol).lerp(sunsetCol, (currentHour - 16.5) / 1.7);
      else if (currentHour >= 18.2 && currentHour < 20) tmpCol.copy(sunsetCol).lerp(nightCol, (currentHour - 18.2) / 1.8);
      else if (currentHour >= 20 || currentHour < 6) tmpCol.copy(nightCol);
      else tmpCol.copy(dayCol);

      scene.background.copy(tmpCol);
      scene.fog.color.copy(tmpCol);
      sun.intensity = THREE.MathUtils.lerp(1.6, 0.3, nf);
      hemi.intensity = THREE.MathUtils.lerp(0.8, 0.3, nf);
      winMat.emissiveIntensity = nf * 2.2;
      bulbMat.emissiveIntensity = 0.1 + nf * 3.2;
      nightLights.forEach(pl => { pl.intensity = pl.userData.maxI * THREE.MathUtils.smoothstep(nf, 0.25, 0.9); });

      if (flying) {
        camera.position.lerp(flyPos, 1 - Math.exp(-5 * dt));
        controls.target.lerp(flyTgt, 1 - Math.exp(-6 * dt));
        if (camera.position.distanceTo(flyPos) < 0.2) flying = false;
      }
      controls.update();
      renderer.render(scene, camera);

      LOCATIONS.forEach(loc => {
        const el = labelMap.get(loc.id);
        if (!el) return;
        proj.set(loc.position[0], loc.position[1] + loc.labelOffsetY, loc.position[2]).project(camera);
        if (proj.z > 1) { el.style.opacity = '0'; return; }
        el.style.opacity = '1';
        const sx = (proj.x * 0.5 + 0.5) * window.innerWidth;
        const sy = (-proj.y * 0.5 + 0.5) * window.innerHeight;
        el.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0) translate(-50%,-100%)';
      });
    }
    animate();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'school-map-3d-srisunthorn.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
