import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMPUS_LOCATIONS,
  OVERVIEW_CAMERA,
  type CampusLocation,
} from '../data/locations';
import { buildCampusScene } from './buildings';
import { createSceneMaterialRig } from './materials';

// Pre-allocated math helpers (Zero GC in render loop)
const _projVec = new THREE.Vector3();
const _dayColor = new THREE.Color(0x87cefa);
const _noonColor = new THREE.Color(0x7dd3fc);
const _sunsetColor = new THREE.Color(0xfb923c);
const _duskColor = new THREE.Color(0x4c1d95);
const _nightColor = new THREE.Color(0x0b132b);
const _skyColor = new THREE.Color();

const _sunDayColor = new THREE.Color(0xfff5d6);
const _sunSunsetColor = new THREE.Color(0xff8c42);
const _moonColor = new THREE.Color(0xa5b4fc);
const _keyColor = new THREE.Color();

const _hemiDaySky = new THREE.Color(0xbae6fd);
const _hemiDayGround = new THREE.Color(0x65a30d);
const _hemiNightSky = new THREE.Color(0x1e293b);
const _hemiNightGround = new THREE.Color(0x0f172a);

export interface EngineCallbacks {
  onSelectLocation: (locId: string | null) => void;
  onWebGLContextLost?: () => void;
}

export class SchoolMapEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;

  private matRig: ReturnType<typeof createSceneMaterialRig>;
  private campus: ReturnType<typeof buildCampusScene>;
  private envRT: THREE.WebGLRenderTarget;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  private starsPoints: THREE.Points;
  private starsMat: THREE.PointsMaterial;
  private sunMesh: THREE.Mesh;
  private moonMesh: THREE.Mesh;
  private cloudsGroup: THREE.Group;

  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  // Smooth camera transition state
  private isFlying = false;
  private flyCamTargetPos = new THREE.Vector3(...OVERVIEW_CAMERA.position);
  private flyLookTarget = new THREE.Vector3(...OVERVIEW_CAMERA.target);

  // Time of day (0 - 24h)
  private currentHour = 10.5;
  private targetHour = 10.5;

  // Registered floating label DOM elements by location id
  private labelElements = new Map<string, HTMLElement>();
  private locationMap = new Map<string, CampusLocation>();
  private callbacks: EngineCallbacks;

  private pointerDownPos = { x: 0, y: 0 };
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    for (const loc of CAMPUS_LOCATIONS) {
      this.locationMap.set(loc.id, loc);
    }

    // 1. Detect software WebGL (SwiftShader / llvmpipe / WARP)
    this.isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Initialize Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 3. Scene & Fog & Environment
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87cefa);
    this.scene.fog = new THREE.FogExp2(0x87cefa, 0.0032);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.7;
    pmremGenerator.dispose();

    // 4. Camera & OrbitControls (360° smooth orbit, pan, zoom)
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 500);
    this.camera.position.set(...OVERVIEW_CAMERA.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...OVERVIEW_CAMERA.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.065;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 145;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.update();

    // Cancel camera fly-to immediately if user interacts
    this.controls.addEventListener('start', () => {
      this.isFlying = false;
    });

    // 5. Three-Point + Hemisphere Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x65a30d, 0.75);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff5d6, 1.55);
    this.keyLight.position.set(45, 70, 42);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 210;
    const d = 72;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    this.rimLight.position.set(-45, 35, -50);
    this.scene.add(this.rimLight);

    // 6. Celestial Bodies (Sun, Moon, Stars, Low-Poly Clouds)
    const sunGeo = new THREE.IcosahedronGeometry(4.2, 1);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xfde047, fog: false });
    this.sunMesh = new THREE.Mesh(sunGeo, sunMat);
    this.scene.add(this.sunMesh);

    const moonGeo = new THREE.IcosahedronGeometry(3.2, 1);
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3, fog: false });
    this.moonMesh = new THREE.Mesh(moonGeo, moonMat);
    this.scene.add(this.moonMesh);

    const starCount = 340;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 175 + Math.random() * 25;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) + 15;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starsGeo = new THREE.BufferGeometry();
    starsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    this.starsMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.4,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    this.starsPoints = new THREE.Points(starsGeo, this.starsMat);
    this.scene.add(this.starsPoints);

    // Cute Low-Poly Fluffy Clouds
    this.cloudsGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    });
    const puffGeo = new THREE.IcosahedronGeometry(1, 0);
    const cloudSpots: Array<[number, number, number, number]> = [
      [-65, 42, -45, 3.2],
      [-20, 48, -68, 3.8],
      [35, 44, -55, 3.0],
      [70, 40, 15, 2.8],
      [-72, 38, 22, 2.9],
    ];
    for (const [cx, cy, cz, sc] of cloudSpots) {
      const c = new THREE.Group();
      for (const [ox, oy, oz, os] of [
        [0, 0, 0, 1.4],
        [-1.3, -0.3, 0.2, 1.0],
        [1.3, -0.25, -0.2, 1.05],
        [0.4, 0.6, 0.1, 0.95],
      ]) {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set(ox * sc, oy * sc, oz * sc);
        puff.scale.setScalar(os * sc);
        c.add(puff);
      }
      c.position.set(cx, cy, cz);
      this.cloudsGroup.add(c);
    }
    this.scene.add(this.cloudsGroup);

    // 7. Materials & Low-Poly Campus Geometry
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.matRig = createSceneMaterialRig(maxAnisotropy);
    this.campus = buildCampusScene(this.matRig, !this.isSoftwareGl);
    this.scene.add(this.campus.root);

    // Pre-compile shaders on hardware GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.applyTimeOfDay(this.currentHour);

    // 8. Event Listeners
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    // Start loop
    this.startLoop();
  }

  public registerLabelElement(id: string, el: HTMLElement | null) {
    if (el) {
      this.labelElements.set(id, el);
    } else {
      this.labelElements.delete(id);
    }
  }

  public setTimeOfDay(hour: number) {
    this.targetHour = THREE.MathUtils.clamp(hour, 0, 24);
  }

  public flyToLocation(locationId: string) {
    const loc = this.locationMap.get(locationId);
    if (!loc) return;
    this.flyCamTargetPos.set(...loc.cameraPosition);
    this.flyLookTarget.set(...loc.cameraTarget);
    this.isFlying = true;
  }

  public flyToOverview() {
    this.flyCamTargetPos.set(...OVERVIEW_CAMERA.position);
    this.flyLookTarget.set(...OVERVIEW_CAMERA.target);
    this.isFlying = true;
  }

  private applyTimeOfDay(hour: number) {
    // Compute daylight elevation (6:00 sunrise -> 12:30 zenith -> 18:30 sunset)
    // Night factor: 0 during bright day, smoothly 1 during night
    let nightFactor = 0;
    if (hour < 6.0 || hour >= 19.2) {
      nightFactor = 1;
    } else if (hour >= 6.0 && hour < 7.8) {
      nightFactor = 1 - THREE.MathUtils.smoothstep(hour, 6.0, 7.8);
    } else if (hour >= 17.0 && hour < 19.2) {
      nightFactor = THREE.MathUtils.smoothstep(hour, 17.0, 19.2);
    }

    // Sky color interpolation
    if (hour < 5.5 || hour >= 19.8) {
      _skyColor.copy(_nightColor);
    } else if (hour < 7.2) {
      const t = (hour - 5.5) / 1.7;
      _skyColor.copy(_nightColor).lerp(_sunsetColor, t);
    } else if (hour < 9.0) {
      const t = (hour - 7.2) / 1.8;
      _skyColor.copy(_sunsetColor).lerp(_dayColor, t);
    } else if (hour < 16.5) {
      const t = Math.sin(((hour - 9.0) / 7.5) * Math.PI);
      _skyColor.copy(_dayColor).lerp(_noonColor, t);
    } else if (hour < 18.2) {
      const t = (hour - 16.5) / 1.7;
      _skyColor.copy(_dayColor).lerp(_sunsetColor, t);
    } else {
      const t = (hour - 18.2) / 1.6;
      _skyColor.copy(_sunsetColor).lerp(_duskColor, Math.min(t * 1.4, 1)).lerp(_nightColor, t);
    }

    (this.scene.background as THREE.Color).copy(_skyColor);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(_skyColor);
      this.scene.fog.density = THREE.MathUtils.lerp(0.0028, 0.0044, nightFactor);
    }

    // Sun & Moon Arc Position
    const sunAngle = ((hour - 6) / 12) * Math.PI; // 0 at 6am, PI at 6pm
    const sunX = -Math.cos(sunAngle) * 110;
    const sunY = Math.sin(sunAngle) * 95;
    const sunZ = -35;
    this.sunMesh.position.set(sunX, sunY, sunZ);
    this.sunMesh.visible = sunY > -6;

    const moonAngle = sunAngle + Math.PI;
    const moonX = -Math.cos(moonAngle) * 105;
    const moonY = Math.sin(moonAngle) * 85;
    this.moonMesh.position.set(moonX, moonY, -40);
    this.moonMesh.visible = moonY > -5;

    // Key light tracks sun during day, moon during night
    if (nightFactor < 0.75) {
      this.keyLight.position.set(
        THREE.MathUtils.clamp(sunX * 0.65, -75, 75),
        Math.max(sunY * 0.8, 18),
        36,
      );
      const sunsetMix =
        hour >= 16.5 && hour < 19.0
          ? THREE.MathUtils.smoothstep(hour, 16.5, 18.2)
          : hour >= 6.0 && hour < 8.0
            ? 1 - THREE.MathUtils.smoothstep(hour, 6.0, 8.0)
            : 0;
      _keyColor.copy(_sunDayColor).lerp(_sunSunsetColor, sunsetMix);
      this.keyLight.color.copy(_keyColor);
      this.keyLight.intensity = THREE.MathUtils.lerp(1.65, 0.35, nightFactor);
    } else {
      this.keyLight.position.set(
        THREE.MathUtils.clamp(moonX * 0.5, -60, 60),
        Math.max(moonY * 0.7, 25),
        -25,
      );
      this.keyLight.color.copy(_moonColor);
      this.keyLight.intensity = 0.42;
    }

    // Hemisphere & Environment intensity
    this.hemiLight.color.copy(_hemiDaySky).lerp(_hemiNightSky, nightFactor);
    this.hemiLight.groundColor.copy(_hemiDayGround).lerp(_hemiNightGround, nightFactor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.8, 0.32, nightFactor);
    this.rimLight.intensity = THREE.MathUtils.lerp(0.45, 0.22, nightFactor);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.75, 0.25, nightFactor);

    // Stars & Clouds visibility
    this.starsMat.opacity = THREE.MathUtils.smoothstep(nightFactor, 0.4, 1.0) * 0.92;
    this.cloudsGroup.visible = nightFactor < 0.9;

    // Building Windows, Lanterns & Street Lamp Glow
    this.matRig.updateNightFactor(nightFactor);

    // Night PointLights inside buildings & street lamps
    const lightBoost = THREE.MathUtils.smoothstep(nightFactor, 0.25, 0.9);
    for (const pl of this.campus.nightPointLights) {
      const maxI = (pl.userData.maxIntensity as number) || 18;
      pl.intensity = maxI * lightBoost;
    }
  }

  private updateFloatingLabels() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    for (const [id, el] of this.labelElements) {
      const loc = this.locationMap.get(id);
      if (!loc) continue;

      _projVec.set(
        loc.position[0],
        loc.position[1] + loc.labelOffsetY,
        loc.position[2],
      );
      _projVec.project(this.camera);

      // Hide if behind camera
      if (_projVec.z > 1) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      const x = (_projVec.x * 0.5 + 0.5) * width;
      const y = (-_projVec.y * 0.5 + 0.5) * height;

      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (sync && state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;

      const delta = Math.min(this.clock.getDelta(), 0.1);
      const elapsed = this.clock.getElapsedTime();

      // Smooth time of day transition
      if (Math.abs(this.currentHour - this.targetHour) > 0.005) {
        this.currentHour = THREE.MathUtils.damp(this.currentHour, this.targetHour, 7, delta);
        this.applyTimeOfDay(this.currentHour);
      }

      // Smooth camera fly-to
      if (this.isFlying) {
        this.camera.position.x = THREE.MathUtils.damp(
          this.camera.position.x,
          this.flyCamTargetPos.x,
          5.5,
          delta,
        );
        this.camera.position.y = THREE.MathUtils.damp(
          this.camera.position.y,
          this.flyCamTargetPos.y,
          5.5,
          delta,
        );
        this.camera.position.z = THREE.MathUtils.damp(
          this.camera.position.z,
          this.flyCamTargetPos.z,
          5.5,
          delta,
        );

        this.controls.target.x = THREE.MathUtils.damp(
          this.controls.target.x,
          this.flyLookTarget.x,
          6.5,
          delta,
        );
        this.controls.target.y = THREE.MathUtils.damp(
          this.controls.target.y,
          this.flyLookTarget.y,
          6.5,
          delta,
        );
        this.controls.target.z = THREE.MathUtils.damp(
          this.controls.target.z,
          this.flyLookTarget.z,
          6.5,
          delta,
        );

        if (
          this.camera.position.distanceTo(this.flyCamTargetPos) < 0.25 &&
          this.controls.target.distanceTo(this.flyLookTarget) < 0.15
        ) {
          this.isFlying = false;
        }
      }

      // Animate vehicles along Thoen Buri Road
      for (const v of this.campus.vehicles) {
        v.group.position.x += v.speed * v.direction * delta;
        if (v.direction === 1 && v.group.position.x > v.maxX) {
          v.group.position.x = v.minX;
        } else if (v.direction === -1 && v.group.position.x < v.minX) {
          v.group.position.x = v.maxX;
        }
      }

      // Gentle cloud drift
      this.cloudsGroup.children.forEach((cloud, i) => {
        cloud.position.x += (0.5 + i * 0.12) * delta;
        if (cloud.position.x > 95) cloud.position.x = -95;
      });

      // Gentle flag wave
      const flagPos = this.campus.flagMesh.geometry.attributes.position;
      for (let i = 0; i < flagPos.count; i++) {
        const x = flagPos.getX(i);
        const normX = (x + 1.2) / 2.4;
        flagPos.setZ(i, Math.sin(elapsed * 4.5 - normX * 4.2) * 0.18 * normX);
      }
      flagPos.needsUpdate = true;

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.updateFloatingLabels();

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return; // Ignore drags

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const targets = Array.from(this.campus.clickTargets.values());
    const hits = this.raycaster.intersectObjects(targets, true);

    if (hits.length > 0) {
      const locId = hits[0].object.userData.locationId as string | undefined;
      if (locId && this.locationMap.has(locId)) {
        this.flyToLocation(locId);
        this.callbacks.onSelectLocation(locId);
      }
    }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebGLContextLost?.();
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.controls.dispose();
    this.campus.dispose();
    this.matRig.dispose();
    this.envRT.dispose();
    this.starsPoints.geometry.dispose();
    this.starsMat.dispose();
    this.sunMesh.geometry.dispose();
    (this.sunMesh.material as THREE.Material).dispose();
    this.moonMesh.geometry.dispose();
    (this.moonMesh.material as THREE.Material).dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
