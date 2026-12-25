import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  FUEL_STATIONS,
  LIVERIES,
  LOCATIONS,
  LOCATION_BY_ID,
  RAILWAY_CROSSINGS,
  RAILWAY_POINTS,
  ROADS,
  SPEED_BUMPS,
  SUEZ_CANAL_POINTS,
  SWEETWATER_CANAL_POINTS,
  TRANSIT_ROUTES,
  VEHICLES,
  getPolylineLength,
  samplePolyline,
  type FuelStation,
  type RoadSegment,
  type TransitRoute,
  type Vec2,
} from './worldData';
import {
  clampDt,
  computeNearestRoadPoint,
  createInitialVehicleState,
  formatSpeedKmh,
  getEffectiveFuelCapacity,
  stepVehicle,
  type ControlInput,
  type GearMode,
  type TurnSignal,
  type UpgradeLevels,
  type VehiclePhysicsState,
} from './physics';
import { createProceduralTextures, type ProceduralTexturePack } from './textures';
import {
  buildDatePalm,
  buildEgyptianTrain,
  buildGasStation,
  buildHeroMicrobus,
  buildMicrobusStop,
  buildMosque,
  buildPedestrian,
  buildRailwayCrossingGate,
  buildRoadSign,
  buildTrafficVehicle,
  type HeroVehicleRig,
} from './models';
import { SoundEngine } from './audio';
import type { GraphicsQuality, TimeOfDay, WeatherMode } from './storage';

export type CameraMode = 'chase' | 'cockpit' | 'far';
export type GamePhase = 'title' | 'playing' | 'paused';

export interface HudSnapshot {
  speedKmh: number;
  rpm: number;
  gear: GearMode;
  fuel: number;
  maxFuel: number;
  condition: number;
  passengers: number;
  maxPassengers: number;
  routeId: string;
  targetNameAr: string;
  targetNameEn: string;
  distanceToTargetM: number;
  headingDeg: number;
  playerX: number;
  playerZ: number;
  targetX: number;
  targetZ: number;
  turnSignal: TurnSignal;
  headlightsOn: boolean;
  cameraMode: CameraMode;
  nearFuelStation: FuelStation | null;
  nearStationStop: boolean;
  lowFuel: boolean;
  crashesThisTrip: number;
  notice: string | null;
}

export interface TripCompleteEvent {
  route: TransitRoute;
  passengersDelivered: number;
  crashes: number;
  conditionRemaining: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onTripComplete: (ev: TripCompleteEvent) => void;
}

interface TrafficAgent {
  mesh: THREE.Group;
  road: RoadSegment;
  t: number;
  dir: 1 | -1;
  speedMs: number;
  laneOffset: number;
  length: number;
  x: number;
  z: number;
}

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _lookAt = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class IsmailiaEngine {
  private mount: HTMLDivElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTexturePack;
  private sound = new SoundEngine();

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fog!: THREE.FogExp2;
  private lampBulbs: THREE.MeshStandardMaterial[] = [];

  private heroRig!: HeroVehicleRig;
  private activeVehicleId = 'hiace_classic';
  private activeLiveryId = 'ismailia_blue';
  private activeUpgrades: UpgradeLevels = { engine: 0, brakes: 0, tank: 0 };

  private state: VehiclePhysicsState;
  private phase: GamePhase = 'title';
  private cameraMode: CameraMode = 'chase';
  private headlightsOn = false;
  private turnSignal: TurnSignal = 'none';
  private timeOfDay: TimeOfDay = 'day';
  private weather: WeatherMode = 'clear';
  private graphics: GraphicsQuality = 'medium';

  private activeRoute: TransitRoute = TRANSIT_ROUTES[0];
  private passengers = 10;
  private crashesThisTrip = 0;
  private notice: string | null = null;
  private noticeTimer = 0;
  private lastCrashAudioTime = 0;

  private traffic: TrafficAgent[] = [];
  private trainGroup!: THREE.Group;
  private trainT = 0.25;
  private trainLen = getPolylineLength(RAILWAY_POINTS);
  private targetBeacon!: THREE.Group;
  private targetRing!: THREE.Mesh;
  private rainPoints: THREE.Points | null = null;
  private dustPoints: THREE.Points | null = null;

  // Input states
  private keys = new Set<string>();
  private touchInput: ControlInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };

  // Loop tracking
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private titleAngle = -2.18;
  private blinkTimer = 0;
  private blinkOn = false;
  private hudAccum = 0;
  private cameraInitialized = false;
  private shakeTrauma = 0;
  private resizeObserver: ResizeObserver;

  constructor(
    mount: HTMLDivElement,
    callbacks: EngineCallbacks,
    initial: {
      vehicleId: string;
      liveryId: string;
      upgrades: UpgradeLevels;
      fuel: number;
      condition: number;
      routeId: string;
      timeOfDay: TimeOfDay;
      weather: WeatherMode;
      graphics: GraphicsQuality;
      muted: boolean;
    },
  ) {
    this.mount = mount;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.activeVehicleId = initial.vehicleId;
    this.activeLiveryId = initial.liveryId;
    this.activeUpgrades = { ...initial.upgrades };
    this.timeOfDay = initial.timeOfDay;
    this.weather = initial.weather;
    this.graphics = initial.graphics;
    this.sound.setMuted(initial.muted);

    this.activeRoute = TRANSIT_ROUTES.find((r) => r.id === initial.routeId) ?? TRANSIT_ROUTES[0];
    const startLoc = LOCATION_BY_ID[this.activeRoute.from];
    const spec = VEHICLES.find((v) => v.id === this.activeVehicleId) ?? VEHICLES[0];
    this.passengers = Math.max(6, Math.min(spec.seatCount, Math.round(this.activeRoute.maxPassengers * 0.78)));
    this.state = createInitialVehicleState(
      startLoc.stopX,
      startLoc.stopZ,
      startLoc.stopHeading,
      Math.max(5, initial.fuel),
      Math.max(20, initial.condition),
    );

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.graphics !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const dprCap = this.graphics === 'low' ? 1 : this.graphics === 'medium' ? 1.5 : 2;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, dprCap));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.graphics !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, mount.clientWidth || window.innerWidth);
    const h = Math.max(1, mount.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'game-canvas');
    mount.appendChild(this.renderer.domElement);

    // WebGL context safety
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    // Scene & Camera
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.25, 1300);

    // Mandatory RoomEnvironment PBR reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Procedural Textures
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    // Build World
    this.buildLighting();
    this.buildTerrainAndWater();
    this.buildRoadNetwork();
    this.buildRailway();
    this.buildTownsAndProps();
    this.buildTargetBeacon();
    this.buildTraffic();
    this.buildWeatherParticles();
    this.rebuildHeroVehicle();
    this.applyEnvironmentMood();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleBlur);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(mount);

    this.lastTime = performance.now();
    this.emitHud();
    this.tick();
  }

  private buildLighting(): void {
    this.fog = new THREE.FogExp2(0xcde2f2, 0.00145);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0x8ec0e6);

    this.hemiLight = new THREE.HemisphereLight(0xbbe1fa, 0xb89668, 0.88);
    this.hemiLight.position.set(0, 120, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d0, 1.85);
    this.sunLight.position.set(-110, 150, 90);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    const d = 95;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 380;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight, this.sunLight.target);
  }

  private createRibbonMesh(points: Vec2[], width: number, y: number, material: THREE.Material, uvLengthFactor = 18): THREE.Mesh {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    let accLen = 0;
    const hw = width * 0.5;

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (i > 0) {
        accLen += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z);
      }
      let tx = 0;
      let tz = 0;
      if (i < points.length - 1) {
        tx += points[i + 1].x - p.x;
        tz += points[i + 1].z - p.z;
      }
      if (i > 0) {
        tx += p.x - points[i - 1].x;
        tz += p.z - points[i - 1].z;
      }
      const len = Math.hypot(tx, tz) || 1;
      tx /= len;
      tz /= len;
      const nx = -tz;
      const nz = tx;

      // Elevation for the Suez Canal arch bridge at Qantara
      let elev = y;
      if (width < 20 && p.z >= -560 && p.z <= -518 && p.x >= 355 && p.x <= 625) {
        const t = (p.x - 355) / (625 - 355);
        elev = y + Math.sin(t * Math.PI) * 9.5;
      }

      positions.push(p.x - nx * hw, elev, p.z - nz * hw);
      positions.push(p.x + nx * hw, elev, p.z + nz * hw);
      normals.push(0, 1, 0, 0, 1, 0);
      uvs.push(0, accLen / uvLengthFactor, 1, accLen / uvLengthFactor);

      if (i < points.length - 1) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, material);
    mesh.receiveShadow = true;
    return mesh;
  }

  private buildTerrainAndWater(): void {
    // Expansive desert base extending far into horizon fog
    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(3400, 3400),
      new THREE.MeshStandardMaterial({
        map: this.textures.groundDesert,
        roughness: 0.94,
        metalness: 0.0,
      }),
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // Egyptian agricultural green strips flanking the Sweetwater Canal & highway
    const farmMat = new THREE.MeshStandardMaterial({
      map: this.textures.farmPatch,
      roughness: 0.9,
      metalness: 0.0,
    });
    const farmAreas: [number, number, number, number][] = [
      [-480, 96, 420, 108],
      [-120, 98, 320, 102],
      [150, 92, 220, 98],
      [-430, -142, 290, 82],
      [130, -138, 260, 80],
      [220, 210, 118, 240],
      [212, 510, 108, 230],
      [230, -340, 128, 250],
    ];
    for (const [fx, fz, fw, fd] of farmAreas) {
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(fw, fd), farmMat);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(fx, 0.025, fz);
      patch.receiveShadow = true;
      this.scene.add(patch);
    }

    // Suez Canal + Lake Timsah + Great Bitter Lake
    const waterMat = new THREE.MeshPhysicalMaterial({
      map: this.textures.water,
      color: 0xffffff,
      roughness: 0.14,
      metalness: 0.25,
      clearcoat: 0.85,
      side: THREE.DoubleSide,
    });
    const suezMesh = this.createRibbonMesh(SUEZ_CANAL_POINTS, 76, 0.05, waterMat, 55);
    this.scene.add(suezMesh);

    const timsah = new THREE.Mesh(new THREE.CircleGeometry(118, 28), waterMat);
    timsah.rotation.x = -Math.PI / 2;
    timsah.position.set(505, 0.06, 75);
    this.scene.add(timsah);

    const bitterLake = new THREE.Mesh(new THREE.CircleGeometry(240, 32), waterMat);
    bitterLake.rotation.x = -Math.PI / 2;
    bitterLake.position.set(665, 0.06, 710);
    this.scene.add(bitterLake);

    // Ismailia Sweetwater Canal
    const sweetMesh = this.createRibbonMesh(SWEETWATER_CANAL_POINTS, 22, 0.05, waterMat, 30);
    this.scene.add(sweetMesh);
  }

  private buildRoadNetwork(): void {
    const hwMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphaltHighway,
      bumpMap: this.textures.asphaltBump,
      bumpScale: 0.06,
      roughness: 0.84,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const ruMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphaltRural,
      bumpMap: this.textures.asphaltBump,
      bumpScale: 0.08,
      roughness: 0.9,
      metalness: 0.03,
      side: THREE.DoubleSide,
    });

    for (const road of ROADS) {
      let pts = road.points;
      if (road.surface === 'bridge') {
        // Subdivide Qantara bridge for smooth arch curvature
        pts = [];
        for (let i = 0; i <= 16; i++) {
          const t = i / 16;
          pts.push({
            x: 335 + (645 - 335) * t,
            z: -540 + (-535 - -540) * t,
          });
        }
        // Bridge steel arch pylons (iconic Suez Canal Peace Bridge silhouette!)
        const pylonMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.55 });
        for (const px of [415, 565]) {
          for (const pz of [-548, -530]) {
            const pylon = new THREE.Mesh(new THREE.BoxGeometry(3.2, 46, 3.2), pylonMat);
            pylon.position.set(px, 23, pz);
            this.scene.add(pylon);
          }
          const cross = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.8, 22), pylonMat);
          cross.position.set(px, 42, -539);
          this.scene.add(cross);
        }
      }
      const mesh = this.createRibbonMesh(pts, road.width, 0.12, road.surface === 'rural' ? ruMat : hwMat, 18);
      this.scene.add(mesh);
    }

    // Speed Bumps (مطبات صناعية)
    const bumpMat = new THREE.MeshStandardMaterial({
      map: this.textures.speedBump,
      roughness: 0.78,
    });
    for (const b of SPEED_BUMPS) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.width, 0.16, 1.5), bumpMat);
      m.position.set(b.x, 0.15, b.z);
      m.rotation.y = b.heading;
      this.scene.add(m);
    }
  }

  private buildRailway(): void {
    const bedMat = new THREE.MeshStandardMaterial({ color: 0x5c5346, roughness: 0.95 });
    const railBed = this.createRibbonMesh(RAILWAY_POINTS, 4.4, 0.11, bedMat, 10);
    this.scene.add(railBed);

    const railMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.35, metalness: 0.85 });
    const samples = 110;
    for (let i = 0; i < samples; i++) {
      const p0 = samplePolyline(RAILWAY_POINTS, i / samples);
      const p1 = samplePolyline(RAILWAY_POINTS, (i + 1) / samples);
      const len = Math.hypot(p1.x - p0.x, p1.z - p0.z);
      const angle = Math.atan2(-p0.tx, -p0.tz);
      const railGroup = new THREE.Group();
      railGroup.position.set((p0.x + p1.x) * 0.5, 0.22, (p0.z + p1.z) * 0.5);
      railGroup.rotation.y = angle;
      for (const sx of [-0.72, 0.72]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, len + 0.3), railMat);
        rail.position.x = sx;
        railGroup.add(rail);
      }
      this.scene.add(railGroup);
    }

    // Crossing gates
    for (const c of RAILWAY_CROSSINGS) {
      const gate = buildRailwayCrossingGate();
      gate.position.set(c.x, 0, c.z);
      gate.rotation.y = c.heading;
      this.scene.add(gate);
    }

    // Egyptian Train
    this.trainGroup = buildEgyptianTrain();
    this.scene.add(this.trainGroup);
  }

  private buildTownsAndProps(): void {
    const facadeMats = this.textures.buildingFacades.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.82,
          metalness: 0.04,
        }),
    );
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xc2b29a, roughness: 0.92 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.65 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffc857,
      emissiveIntensity: 0.15,
    });
    this.lampBulbs.push(bulbMat);

    // Build each Ismailia location
    for (const loc of LOCATIONS) {
      // Microbus station shelter
      const stop = buildMicrobusStop(loc.nameAr);
      stop.position.set(loc.stopX, 0, loc.stopZ + 9.5);
      this.scene.add(stop);

      // Arabic entrance sign
      const sign = buildRoadSign(loc.nameAr, loc.landmarkAr);
      sign.position.set(loc.x - 16, 0, loc.z - 12);
      sign.rotation.y = -Math.PI / 2;
      this.scene.add(sign);

      // Mosque landmark in every city/town
      if (loc.type !== 'village') {
        const mosque = buildMosque();
        mosque.position.set(loc.x + 26, 0, loc.z - 34);
        this.scene.add(mosque);
      }

      // Egyptian apartment buildings cluster around town (kept safely clear of roads)
      const count = loc.type === 'city' ? 14 : loc.type === 'town' ? 8 : 5;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + 0.3;
        const dist = 30 + (i % 3) * 18;
        const bx = loc.x + Math.cos(angle) * dist;
        const bz = loc.z + Math.sin(angle) * dist;
        const nearRoad = computeNearestRoadPoint(bx, bz);
        if (nearRoad.distance < nearRoad.road.width * 0.5 + 11) continue;

        const w = 10 + (i % 3) * 3;
        const d = 10 + ((i + 1) % 2) * 3;
        const h = 11 + (i % 4) * 3.8;
        const fMat = facadeMats[i % facadeMats.length];
        const bldg = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          [fMat, fMat, roofMat, roofMat, fMat, fMat],
        );
        bldg.position.set(bx, h * 0.5, bz);
        bldg.rotation.y = Math.round(angle * 2) * (Math.PI / 4);
        bldg.castShadow = true;
        bldg.receiveShadow = true;
        this.scene.add(bldg);
      }

      // A couple of commuters on the sidewalk
      for (let p = 0; p < 2; p++) {
        const ped = buildPedestrian(p === 0 ? 0x0f766e : 0x7c2d12);
        ped.position.set(loc.stopX + (p === 0 ? -7 : 8), 0, loc.stopZ + 8.5);
        this.scene.add(ped);
      }
    }

    // Gas stations (بنزينة)
    for (const fs of FUEL_STATIONS) {
      const station = buildGasStation(fs.nameAr);
      station.position.set(fs.x, 0, fs.z);
      station.rotation.y = fs.heading + Math.PI / 2;
      this.scene.add(station);
    }

    // Palms lining the main Ismailia–Qassassin corridor and canal banks
    const palmSpots: Vec2[] = [];
    for (let x = -720; x <= 380; x += 48) {
      palmSpots.push({ x: x + (Math.sin(x) * 8), z: 22 });
      if (x % 96 === 0) palmSpots.push({ x, z: 126 });
    }
    for (let z = -500; z <= 640; z += 56) {
      palmSpots.push({ x: 344, z });
    }
    for (let i = 0; i < palmSpots.length; i++) {
      const p = palmSpots[i];
      if (computeNearestRoadPoint(p.x, p.z).distance < 10.5) continue;
      const palm = buildDatePalm(0.85 + (i % 4) * 0.14);
      palm.position.set(p.x, 0, p.z);
      this.scene.add(palm);
    }

    // Street lamps along the highway
    for (let x = -640; x <= 300; x += 72) {
      const lamp = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 7.6, 6), poleMat);
      post.position.y = 3.8;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.4), poleMat);
      arm.position.set(0, 7.5, -1.0);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.9), bulbMat);
      bulb.position.set(0, 7.36, -2.0);
      lamp.add(post, arm, bulb);
      lamp.position.set(x, 0, -19.5);
      lamp.rotation.y = Math.PI;
      this.scene.add(lamp);
    }

    // Extra Arabic highway directional signs along main stretch
    const extraSigns: [number, number, number, string, string][] = [
      [-155, 0, -21, 'أبو صوير ← الإسماعيلية', '٢٨ كم'],
      [115, 0, -21, 'الإسماعيلية · القنطرة · فايد', 'طريق الإسماعيلية'],
      [325, 0, -90, 'القنطرة غرب ← سيناء', 'شمالاً'],
      [318, 0, 120, 'سرابيوم ← فايد', 'البحيرات المرة'],
    ];
    for (const [sx, sy, sz, t, sub] of extraSigns) {
      const s = buildRoadSign(t, sub);
      s.position.set(sx, sy, sz);
      s.rotation.y = -Math.PI / 2;
      this.scene.add(s);
    }
  }

  private buildTargetBeacon(): void {
    this.targetBeacon = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(4.2, 5.2, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    this.targetRing = new THREE.Mesh(ringGeo, ringMat);
    this.targetRing.position.y = 0.22;

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 2.2, 46, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.position.y = 23;
    this.targetBeacon.add(this.targetRing, beam);
    this.scene.add(this.targetBeacon);
    this.positionTargetBeacon();
  }

  private positionTargetBeacon(): void {
    const dest = LOCATION_BY_ID[this.activeRoute.to];
    this.targetBeacon.position.set(dest.stopX, 0, dest.stopZ);
  }

  private buildTraffic(): void {
    const kinds: ('sedan' | 'taxi' | 'truck' | 'bus' | 'microbus')[] = [
      'sedan',
      'taxi',
      'microbus',
      'sedan',
      'truck',
      'taxi',
      'bus',
      'sedan',
    ];
    const mainRoads = ROADS.filter((r) => r.surface !== 'bridge');
    const count = 16;
    for (let i = 0; i < count; i++) {
      const road = mainRoads[i % mainRoads.length];
      const kind = kinds[i % kinds.length];
      const mesh = buildTrafficVehicle(kind, this.textures);
      this.scene.add(mesh);
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const t = (i * 0.173 + 0.12) % 0.92;
      const speedMs = kind === 'truck' || kind === 'bus' ? 11 + (i % 4) : 14 + (i % 6) * 1.4;
      this.traffic.push({
        mesh,
        road,
        t,
        dir,
        speedMs,
        laneOffset: 3.1,
        length: kind === 'bus' || kind === 'truck' ? 8.2 : 4.4,
        x: 0,
        z: 0,
      });
    }
  }

  private buildWeatherParticles(): void {
    // Rain particles
    const rainCount = this.isSoftwareGl ? 200 : 750;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 90;
      rainPos[i * 3 + 1] = Math.random() * 34;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0xcbe4ff, size: 0.25, transparent: true, opacity: 0.72 }),
    );
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    // Sandstorm dust particles
    const dustCount = this.isSoftwareGl ? 120 : 420;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 80;
      dustPos[i * 3 + 1] = 0.6 + Math.random() * 14;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    this.dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ color: 0xd9b382, size: 0.75, transparent: true, opacity: 0.42 }),
    );
    this.dustPoints.visible = false;
    this.scene.add(this.dustPoints);
  }

  public rebuildHeroVehicle(): void {
    if (this.heroRig) {
      this.scene.remove(this.heroRig.root);
    }
    const spec = VEHICLES.find((v) => v.id === this.activeVehicleId) ?? VEHICLES[0];
    const livery = LIVERIES.find((l) => l.id === this.activeLiveryId) ?? LIVERIES[0];
    this.heroRig = buildHeroMicrobus(spec, livery, this.textures, !this.isSoftwareGl);
    this.heroRig.root.position.set(this.state.x, this.state.y, this.state.z);
    this.heroRig.root.rotation.y = this.state.heading;
    this.heroRig.cockpitGroup.visible = this.cameraMode === 'cockpit';
    this.scene.add(this.heroRig.root);
    this.updateHeadlightsVisual();
  }

  private applyEnvironmentMood(): void {
    let sky = 0x7cb7e5;
    let fogColor = 0xc5dff2;
    let fogDensity = 0.0014;
    let sunColor = 0xfff0cc;
    let sunIntensity = 1.9;
    let sunPos: [number, number, number] = [-110, 150, 90];
    let hemiSky = 0xbbe1fa;
    let hemiGround = 0xb89668;
    let hemiIntensity = 0.9;
    let lampGlow = 0.1;

    if (this.timeOfDay === 'sunset') {
      sky = 0xd97d4d;
      fogColor = 0xdca075;
      fogDensity = 0.0018;
      sunColor = 0xffb36b;
      sunIntensity = 1.65;
      sunPos = [-160, 42, 60];
      hemiSky = 0xf4a261;
      hemiGround = 0x5c4033;
      hemiIntensity = 0.72;
      lampGlow = 1.1;
    } else if (this.timeOfDay === 'night') {
      sky = 0x0b162a;
      fogColor = 0x0e1c36;
      fogDensity = 0.0022;
      sunColor = 0x8fb3e8;
      sunIntensity = 0.55;
      sunPos = [80, 110, -70];
      hemiSky = 0x1e3a5f;
      hemiGround = 0x111827;
      hemiIntensity = 0.42;
      lampGlow = 2.4;
      this.headlightsOn = true;
    }

    if (this.weather === 'cloudy') {
      fogDensity += 0.0011;
      sunIntensity *= 0.68;
      sky = this.timeOfDay === 'night' ? sky : 0x8b9db0;
      fogColor = this.timeOfDay === 'night' ? fogColor : 0x9fb0c2;
    } else if (this.weather === 'sandstorm') {
      fogDensity = 0.0046;
      fogColor = this.timeOfDay === 'night' ? 0x3b2f21 : 0xcfa978;
      sky = fogColor;
      sunIntensity *= 0.75;
    } else if (this.weather === 'rain') {
      fogDensity = 0.0034;
      sky = this.timeOfDay === 'night' ? 0x081120 : 0x5f7185;
      fogColor = sky;
      sunIntensity *= 0.55;
    }

    this.scene.background = new THREE.Color(sky);
    this.fog.color.setHex(fogColor);
    this.fog.density = fogDensity;
    this.sunLight.color.setHex(sunColor);
    this.sunLight.intensity = sunIntensity;
    this.sunLight.position.set(...sunPos);
    this.hemiLight.color.setHex(hemiSky);
    this.hemiLight.groundColor.setHex(hemiGround);
    this.hemiLight.intensity = hemiIntensity;

    for (const mat of this.lampBulbs) {
      mat.emissiveIntensity = lampGlow;
    }
    if (this.rainPoints) this.rainPoints.visible = this.weather === 'rain';
    if (this.dustPoints) this.dustPoints.visible = this.weather === 'sandstorm';
    this.updateHeadlightsVisual();
  }

  private updateHeadlightsVisual(): void {
    if (!this.heroRig) return;
    const inten = this.headlightsOn ? 2.4 : 0.28;
    for (const m of this.heroRig.headlightMeshes) {
      (m.material as THREE.MeshStandardMaterial).emissiveIntensity = inten;
    }
    if (this.heroRig.headlightBeamLeft) {
      this.heroRig.headlightBeamLeft.intensity = this.headlightsOn ? 28 : 0;
    }
    if (this.heroRig.headlightBeamRight) {
      this.heroRig.headlightBeamRight.intensity = this.headlightsOn ? 28 : 0;
    }
  }

  // --- Public API called by React UI ---

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase === 'playing') {
      this.sound.unlock();
      this.keys.clear();
      this.touchInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
    }
  }

  public setTouchInput(partial: Partial<ControlInput>): void {
    this.touchInput = { ...this.touchInput, ...partial };
  }

  public setGear(gear: GearMode): void {
    this.state.gear = gear;
    this.emitHud();
  }

  public toggleHeadlights(): void {
    this.headlightsOn = !this.headlightsOn;
    this.updateHeadlightsVisual();
    this.emitHud();
  }

  public setTurnSignal(sig: TurnSignal): void {
    this.turnSignal = this.turnSignal === sig ? 'none' : sig;
    this.emitHud();
  }

  public cycleCamera(): void {
    const order: CameraMode[] = ['chase', 'cockpit', 'far'];
    const idx = order.indexOf(this.cameraMode);
    this.cameraMode = order[(idx + 1) % order.length];
    if (this.heroRig) {
      const isCockpit = this.cameraMode === 'cockpit';
      this.heroRig.cockpitGroup.visible = isCockpit;
      this.heroRig.exteriorGroup.visible = !isCockpit;
    }
    this.cameraInitialized = false;
    this.emitHud();
  }

  public triggerHorn(): void {
    this.sound.playHorn();
  }

  public setMuted(muted: boolean): void {
    this.sound.setMuted(muted);
  }

  public setEnvironment(timeOfDay: TimeOfDay, weather: WeatherMode, graphics: GraphicsQuality): void {
    this.timeOfDay = timeOfDay;
    this.weather = weather;
    this.graphics = graphics;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, graphics === 'low' ? 1 : graphics === 'medium' ? 1.5 : 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && graphics !== 'low';
    this.applyEnvironmentMood();
  }

  public applyVehicleConfig(vehicleId: string, liveryId: string, upgrades: UpgradeLevels): void {
    this.activeVehicleId = vehicleId;
    this.activeLiveryId = liveryId;
    this.activeUpgrades = { ...upgrades };
    this.rebuildHeroVehicle();
    this.emitHud();
  }

  public setFuelAndCondition(fuel: number, condition: number): void {
    this.state.fuel = fuel;
    this.state.condition = condition;
    this.emitHud();
  }

  public selectRoute(routeId: string, teleportToStart = true): void {
    const route = TRANSIT_ROUTES.find((r) => r.id === routeId) ?? TRANSIT_ROUTES[0];
    this.activeRoute = route;
    const spec = VEHICLES.find((v) => v.id === this.activeVehicleId) ?? VEHICLES[0];
    this.passengers = Math.max(6, Math.min(spec.seatCount, Math.round(route.maxPassengers * 0.85)));
    this.crashesThisTrip = 0;
    if (teleportToStart) {
      const startLoc = LOCATION_BY_ID[route.from];
      this.state.x = startLoc.stopX;
      this.state.z = startLoc.stopZ;
      this.state.y = 0;
      this.state.heading = startLoc.stopHeading;
      this.state.speed = 0;
      this.state.gear = 'D';
      this.cameraInitialized = false;
    }
    this.positionTargetBeacon();
    this.emitHud();
  }

  public resetPosition(): void {
    const road = computeNearestRoadPoint(this.state.x, this.state.z);
    this.state.x = road.closestX;
    this.state.z = road.closestZ;
    this.state.speed = 0;
    this.state.heading = Math.atan2(-road.tangentX, -road.tangentZ);
    this.cameraInitialized = false;
  }

  public getVehicleState(): { fuel: number; condition: number } {
    return { fuel: this.state.fuel, condition: this.state.condition };
  }

  public showNotice(msg: string, duration = 2.6): void {
    this.notice = msg;
    this.noticeTimer = duration;
    this.emitHud();
  }

  // --- Input handlers ---

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);
    if (this.phase !== 'playing') return;
    if (code === 'KeyH') this.triggerHorn();
    if (code === 'KeyL') this.toggleHeadlights();
    if (code === 'KeyC') this.cycleCamera();
    if (code === 'KeyQ') this.setTurnSignal('left');
    if (code === 'KeyE') this.setTurnSignal('right');
    if (code === 'KeyR') this.setGear(this.state.gear === 'R' ? 'D' : 'R');
    if (code === 'Digit1') this.setGear('D');
    if (code === 'Digit2') this.setGear('N');
    if (code === 'Digit3') this.setGear('R');
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.touchInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
  };

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.mount.clientWidth || window.innerWidth);
    const h = Math.max(1, this.mount.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  // --- Simulation & Render Loop ---

  private gatherInput(): ControlInput {
    let throttle = this.touchInput.throttle;
    let brake = this.touchInput.brake;
    let steer = this.touchInput.steer;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) throttle = Math.max(throttle, 1);
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) brake = Math.max(brake, 1);
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) steer -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) steer += 1;

    return {
      throttle: Math.min(1, throttle),
      brake: Math.min(1, brake),
      steer: Math.max(-1, Math.min(1, steer)),
      handbrake: Boolean(this.touchInput.handbrake || this.keys.has('Space')),
    };
  }

  private stepSimulation(dt: number): void {
    const spec = VEHICLES.find((v) => v.id === this.activeVehicleId) ?? VEHICLES[0];

    // Animate canal water slightly
    this.textures.water.offset.y = (this.textures.water.offset.y + dt * 0.04) % 1;

    // Animate Egyptian Train along railway line
    this.trainT = (this.trainT + (dt * 24) / this.trainLen) % 1;
    const tp = samplePolyline(RAILWAY_POINTS, this.trainT);
    this.trainGroup.position.set(tp.x, 0.16, tp.z);
    this.trainGroup.rotation.y = Math.atan2(-tp.tx, -tp.tz);

    // Animate AI Egyptian traffic
    for (let i = 0; i < this.traffic.length; i++) {
      const a = this.traffic[i];
      const len = getPolylineLength(a.road.points) || 100;
      a.t += (a.dir * a.speedMs * dt) / len;
      if (a.t > 0.96) {
        a.t = 0.96;
        a.dir = -1;
      } else if (a.t < 0.04) {
        a.t = 0.04;
        a.dir = 1;
      }
      const sp = samplePolyline(a.road.points, a.t);
      const tx = sp.tx * a.dir;
      const tz = sp.tz * a.dir;
      const rx = -tz;
      const rz = tx;
      a.x = sp.x + rx * a.laneOffset;
      a.z = sp.z + rz * a.laneOffset;
      a.mesh.position.set(a.x, 0.08, a.z);
      a.mesh.rotation.y = Math.atan2(-tx, -tz);

      // Simple collision check against player while playing
      if (this.phase === 'playing') {
        const dist = Math.hypot(this.state.x - a.x, this.state.z - a.z);
        if (dist < (a.length * 0.42 + spec.length * 0.35) && Math.abs(this.state.y) < 2) {
          const pushX = (this.state.x - a.x) / (dist || 1);
          const pushZ = (this.state.z - a.z) / (dist || 1);
          this.state.x += pushX * 0.9;
          this.state.z += pushZ * 0.9;
          const impact = Math.abs(this.state.speed);
          this.state.speed *= -0.35;
          if (impact > 2.5) {
            this.crashesThisTrip += 1;
            this.state.condition = Math.max(0, this.state.condition - Math.min(12, impact * 0.55));
            this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.55);
            const now = performance.now();
            if (now - this.lastCrashAudioTime > 450) {
              this.lastCrashAudioTime = now;
              this.sound.playCrash(Math.min(1, impact / 18));
            }
          }
        }
      }
    }

    // Weather particles follow player
    if (this.rainPoints?.visible) {
      const pos = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * 28;
        if (y < 0) y = 32;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
      this.rainPoints.position.set(this.state.x, 0, this.state.z);
    }
    if (this.dustPoints?.visible) {
      this.dustPoints.position.set(
        this.state.x + Math.sin(performance.now() * 0.0007) * 6,
        0,
        this.state.z + Math.cos(performance.now() * 0.0005) * 6,
      );
    }

    // Target beacon gentle rotation
    if (this.targetBeacon) {
      this.targetRing.rotation.z += dt * 1.4;
    }

    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.notice = null;
    }

    if (this.phase === 'playing') {
      const input = this.gatherInput();
      const nearest = computeNearestRoadPoint(this.state.x, this.state.z);
      const surface = nearest.onRoad ? nearest.road.surface : 'offroad';
      const { hitBump, speedKmh } = stepVehicle(
        this.state,
        input,
        spec,
        this.activeUpgrades,
        dt,
        surface,
      );
      if (hitBump) {
        this.sound.playBump();
        this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.25);
      }

      this.sound.updateEngine(this.state.rpm, speedKmh, true);

      // Brake lights visual
      for (const bl of this.heroRig.brakeLightMeshes) {
        (bl.material as THREE.MeshStandardMaterial).emissiveIntensity = input.brake > 0.1 ? 2.2 : 0.22;
      }

      // Check destination arrival
      const dest = LOCATION_BY_ID[this.activeRoute.to];
      const distToDest = Math.hypot(this.state.x - dest.stopX, this.state.z - dest.stopZ);
      if (distToDest < 13 && speedKmh < 24) {
        this.sound.playFareChime();
        const completed = this.activeRoute;
        const delivered = this.passengers;
        const crashes = this.crashesThisTrip;
        const cond = Math.round(this.state.condition);
        this.state.speed = 0;
        this.crashesThisTrip = 0;
        this.callbacks.onTripComplete({
          route: completed,
          passengersDelivered: delivered,
          crashes,
          conditionRemaining: cond,
        });
      }
    } else {
      this.sound.updateEngine(0.15, 0, false);
    }

    // Turn signal blink cycle
    if (this.turnSignal !== 'none') {
      this.blinkTimer += dt;
      if (this.blinkTimer >= 0.44) {
        this.blinkTimer = 0;
        this.blinkOn = !this.blinkOn;
        if (this.phase === 'playing') this.sound.playBlinkerTick(this.blinkOn);
      }
    } else {
      this.blinkOn = false;
      this.blinkTimer = 0;
    }
    const leftActive = this.blinkOn && (this.turnSignal === 'left' || this.turnSignal === 'hazard');
    const rightActive = this.blinkOn && (this.turnSignal === 'right' || this.turnSignal === 'hazard');
    for (const m of this.heroRig.leftBlinkers) {
      (m.material as THREE.MeshStandardMaterial).emissiveIntensity = leftActive ? 2.4 : 0;
    }
    for (const m of this.heroRig.rightBlinkers) {
      (m.material as THREE.MeshStandardMaterial).emissiveIntensity = rightActive ? 2.4 : 0;
    }

    // Sync hero 3D mesh transforms
    this.heroRig.root.position.set(this.state.x, this.state.y, this.state.z);
    this.heroRig.root.rotation.y = this.state.heading;
    this.heroRig.bodyGroup.position.y = this.state.bounceOffset * 0.12;
    this.heroRig.bodyGroup.rotation.x = this.state.pitch;
    this.heroRig.bodyGroup.rotation.z = this.state.roll;
    for (const w of this.heroRig.wheels) {
      w.rotation.x = -this.state.wheelRotation;
    }
    for (const p of this.heroRig.frontWheelPivots) {
      p.rotation.y = -this.state.steerAngle * 0.42;
    }
    this.heroRig.steeringWheel.rotation.z = -this.state.steerAngle * 1.9;
    this.heroRig.gearStick.rotation.x = this.state.gear === 'D' ? -0.25 : this.state.gear === 'R' ? 0.28 : 0;

    // Keep shadow camera centered around player
    this.sunLight.target.position.set(this.state.x, 0, this.state.z);
    if (this.timeOfDay === 'day') {
      this.sunLight.position.set(this.state.x - 100, 140, this.state.z + 80);
    } else if (this.timeOfDay === 'sunset') {
      this.sunLight.position.set(this.state.x - 140, 42, this.state.z + 55);
    } else {
      this.sunLight.position.set(this.state.x + 80, 100, this.state.z - 60);
    }

    this.updateCamera(dt);
  }

  private updateCamera(dt: number): void {
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.8);
    const shake = this.shakeTrauma * this.shakeTrauma * 0.35;

    if (this.phase === 'title') {
      this.titleAngle += dt * 0.18;
      const dist = 13.5;
      _camPos.set(
        this.state.x + Math.sin(this.titleAngle) * dist,
        this.state.y + 4.8 + Math.sin(this.titleAngle * 0.5) * 0.8,
        this.state.z + Math.cos(this.titleAngle) * dist,
      );
      _lookAt.set(this.state.x, this.state.y + 1.5, this.state.z);
      this.camera.position.lerp(_camPos, Math.min(1, dt * 4));
      this.camera.lookAt(_lookAt);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 54, 4, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    const fx = -Math.sin(this.state.heading);
    const fz = -Math.cos(this.state.heading);
    const rx = Math.cos(this.state.heading);
    const rz = -Math.sin(this.state.heading);

    if (this.cameraMode === 'cockpit') {
      _camTarget.set(
        this.state.x - rx * 0.36 + fx * 0.55,
        this.state.y + 1.88 + this.state.bounceOffset * 0.08,
        this.state.z - rz * 0.36 + fz * 0.55,
      );
      _lookAt.set(
        _camTarget.x + fx * 30,
        this.state.y + 1.52,
        _camTarget.z + fz * 30,
      );
      this.camera.position.copy(_camTarget);
      if (shake > 0.001) {
        this.camera.position.x += (Math.random() - 0.5) * shake;
        this.camera.position.y += (Math.random() - 0.5) * shake;
      }
      this.camera.lookAt(_lookAt);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 68 + Math.abs(this.state.speed) * 0.25, 5, dt);
      this.camera.updateProjectionMatrix();
      this.cameraInitialized = true;
      return;
    }

    const back = this.cameraMode === 'far' ? 14.5 : 9.4;
    const up = this.cameraMode === 'far' ? 7.2 : 4.2;
    _camTarget.set(
      this.state.x - fx * back + rx * 0.0,
      this.state.y + up,
      this.state.z - fz * back,
    );
    _lookAt.set(
      this.state.x + fx * 9,
      this.state.y + 1.6,
      this.state.z + fz * 9,
    );

    if (!this.cameraInitialized) {
      this.camera.position.copy(_camTarget);
      this.cameraInitialized = true;
    } else {
      const k = 1 - Math.exp(-7.5 * dt);
      this.camera.position.lerp(_camTarget, k);
    }
    if (shake > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake;
    }
    this.camera.lookAt(_lookAt);
    const targetFov = 60 + Math.min(12, Math.abs(this.state.speed) * 0.4);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4, dt);
    this.camera.updateProjectionMatrix();
  }

  private emitHud(): void {
    const spec = VEHICLES.find((v) => v.id === this.activeVehicleId) ?? VEHICLES[0];
    const dest = LOCATION_BY_ID[this.activeRoute.to];
    const maxFuel = getEffectiveFuelCapacity(spec, this.activeUpgrades);
    let nearFuelStation: FuelStation | null = null;
    for (const fs of FUEL_STATIONS) {
      if (Math.hypot(this.state.x - fs.x, this.state.z - fs.z) < 22) {
        nearFuelStation = fs;
        break;
      }
    }
    const distToTargetM = Math.round(Math.hypot(this.state.x - dest.stopX, this.state.z - dest.stopZ));
    this.callbacks.onHudUpdate({
      speedKmh: formatSpeedKmh(this.state.speed),
      rpm: this.state.rpm,
      gear: this.state.gear,
      fuel: this.state.fuel,
      maxFuel,
      condition: this.state.condition,
      passengers: this.passengers,
      maxPassengers: spec.seatCount,
      routeId: this.activeRoute.id,
      targetNameAr: dest.nameAr,
      targetNameEn: dest.nameEn,
      distanceToTargetM: distToTargetM,
      headingDeg: Math.round((-this.state.heading * 180) / Math.PI),
      playerX: this.state.x,
      playerZ: this.state.z,
      targetX: dest.stopX,
      targetZ: dest.stopZ,
      turnSignal: this.turnSignal,
      headlightsOn: this.headlightsOn,
      cameraMode: this.cameraMode,
      nearFuelStation,
      nearStationStop: distToTargetM < 30,
      lowFuel: this.state.fuel / maxFuel < 0.22,
      crashesThisTrip: this.crashesThisTrip,
      notice: this.notice,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = clampDt((now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.phase !== 'paused') {
      this.stepSimulation(dt || 0.016);
    }

    this.renderer.render(this.scene, this.camera);

    this.hudAccum += dt;
    if (this.hudAccum >= 0.1) {
      this.hudAccum = 0;
      this.emitHud();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleBlur);
    this.sound.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.mount) {
      this.mount.removeChild(this.renderer.domElement);
    }
  }
}
