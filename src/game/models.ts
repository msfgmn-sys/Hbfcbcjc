import * as THREE from 'three';
import type { LiverySpec, VehicleSpec } from './worldData';
import type { ProceduralTexturePack } from './textures';
import { createArabicSignTexture } from './textures';

export interface HeroVehicleRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  exteriorGroup: THREE.Group;
  wheels: THREE.Object3D[];
  frontWheelPivots: THREE.Object3D[];
  headlightMeshes: THREE.Mesh[];
  brakeLightMeshes: THREE.Mesh[];
  leftBlinkers: THREE.Mesh[];
  rightBlinkers: THREE.Mesh[];
  headlightBeamLeft: THREE.SpotLight | null;
  headlightBeamRight: THREE.SpotLight | null;
  cockpitGroup: THREE.Group;
  steeringWheel: THREE.Object3D;
  gearStick: THREE.Object3D;
}

/** Build a rich multi-part Egyptian microbus (HiAce / Sprinter / King Long / Van) facing -Z */
export function buildHeroMicrobus(
  spec: VehicleSpec,
  livery: LiverySpec,
  textures: ProceduralTexturePack,
  allowSpotlights: boolean,
): HeroVehicleRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const exteriorGroup = new THREE.Group();
  bodyGroup.add(exteriorGroup);
  root.add(bodyGroup);

  const W = spec.width;
  const L = spec.length;
  const H = spec.height;
  const wheelR = 0.36;

  // Soft contact shadow directly underneath
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const shadowDisc = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.42, L * 1.28), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.04;
  root.add(shadowDisc);

  // Materials with realistic roughness/metalness contrast
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: livery.bodyColor,
    roughness: 0.32,
    metalness: 0.14,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
  });
  const stripeMat = new THREE.MeshPhysicalMaterial({
    color: livery.stripeColor,
    roughness: 0.3,
    metalness: 0.18,
    clearcoat: 0.65,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: livery.accentColor,
    roughness: 0.4,
    metalness: 0.25,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1e2229,
    roughness: 0.82,
    metalness: 0.12,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    roughness: 0.18,
    metalness: 0.92,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x162432,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.68,
    clearcoat: 1.0,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x191b1f,
    roughness: 0.92,
    metalness: 0.05,
  });

  // 1. Lower chassis & skirts
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 0.38, L - 0.18), darkTrimMat);
  chassis.position.set(0, wheelR + 0.14, 0);
  chassis.castShadow = true;
  exteriorGroup.add(chassis);

  // 2. Main microbus body lower shell
  const lowerH = H * 0.44;
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(W, lowerH, L), bodyMat);
  lowerBody.position.set(0, wheelR + 0.22 + lowerH * 0.5, 0);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  exteriorGroup.add(lowerBody);

  // Iconic Egyptian painted racing/line stripe along both sides
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, 0.2, L * 0.94), stripeMat);
  stripe.position.set(0, wheelR + 0.22 + lowerH * 0.58, 0.02);
  exteriorGroup.add(stripe);

  const thinAccent = new THREE.Mesh(new THREE.BoxGeometry(W + 0.035, 0.055, L * 0.94), accentMat);
  thinAccent.position.set(0, wheelR + 0.22 + lowerH * 0.34, 0.02);
  exteriorGroup.add(thinAccent);

  // 3. Upper cabin shell
  const upperH = H * 0.42;
  const upperLen = spec.style === 'sprinter' ? L * 0.88 : L * 0.95;
  const upperZ = spec.style === 'sprinter' ? 0.2 : 0.06;
  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(W * 0.97, upperH, upperLen), bodyMat);
  upperBody.position.set(0, wheelR + 0.2 + lowerH + upperH * 0.48, upperZ);
  upperBody.castShadow = true;
  exteriorGroup.add(upperBody);

  // 4. Windshield (angled front glass) + rear window + passenger side windows
  const wsH = upperH * 0.86;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, wsH, 0.08), glassMat);
  windshield.position.set(0, wheelR + 0.2 + lowerH + upperH * 0.46, -L * 0.485 + (spec.style === 'sprinter' ? 0.42 : 0.02));
  windshield.rotation.x = spec.style === 'sprinter' ? -0.32 : -0.18;
  exteriorGroup.add(windshield);

  const sideWinLen = upperLen * 0.82;
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(W * 0.985, upperH * 0.62, sideWinLen), glassMat);
  sideWin.position.set(0, wheelR + 0.2 + lowerH + upperH * 0.46, upperZ + 0.04);
  exteriorGroup.add(sideWin);

  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(W * 0.78, upperH * 0.56, 0.08), glassMat);
  rearWin.position.set(0, wheelR + 0.2 + lowerH + upperH * 0.46, L * 0.5 - 0.04);
  exteriorGroup.add(rearWin);

  // Destination plaque on front upper windshield (الإسماعيلية)
  const plaqueTex = createArabicSignTexture('الإسماعيلية', 'القصاصين · أبو صوير', '#0b3b75', '#fbbf24');
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 0.56, 0.2),
    new THREE.MeshBasicMaterial({ map: plaqueTex }),
  );
  plaque.position.set(0, wheelR + 0.2 + lowerH + upperH * 0.82, -L * 0.495 + (spec.style === 'sprinter' ? 0.34 : 0));
  plaque.rotation.y = Math.PI;
  exteriorGroup.add(plaque);

  // 5. Roof cap & authentic Egyptian luggage rack (شبكة سقف)
  const roofY = wheelR + 0.2 + lowerH + upperH;
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, 0.14, upperLen * 0.96), bodyMat);
  roofCap.position.set(0, roofY, upperZ);
  exteriorGroup.add(roofCap);

  const rackMat = chromeMat;
  const rackRailL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, upperLen * 0.56), rackMat);
  rackRailL.position.set(-W * 0.36, roofY + 0.12, upperZ + 0.3);
  const rackRailR = rackRailL.clone();
  rackRailR.position.x = W * 0.36;
  exteriorGroup.add(rackRailL, rackRailR);
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.72, 0.04, 0.05), rackMat);
    bar.position.set(0, roofY + 0.14, upperZ + 0.3 + i * (upperLen * 0.12));
    exteriorGroup.add(bar);
  }
  // Small tied Egyptian travel bag / spare wheel on roof rack
  const roofBag = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.26, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 }),
  );
  roofBag.position.set(-0.22, roofY + 0.22, upperZ + 0.55);
  exteriorGroup.add(roofBag);

  // 6. Front nose/hood, chrome grille, bumpers
  if (spec.style === 'sprinter') {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, lowerH * 0.65, 0.55), bodyMat);
    hood.position.set(0, wheelR + 0.22 + lowerH * 0.38, -L * 0.48);
    hood.rotation.x = 0.25;
    exteriorGroup.add(hood);
  }
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.26, 0.24), darkTrimMat);
  frontBumper.position.set(0, wheelR + 0.18, -L * 0.5 - 0.04);
  exteriorGroup.add(frontBumper);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.24, 0.22), darkTrimMat);
  rearBumper.position.set(0, wheelR + 0.18, L * 0.5 + 0.03);
  exteriorGroup.add(rearBumper);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.28, 0.08), chromeMat);
  grille.position.set(0, wheelR + 0.48, -L * 0.51);
  exteriorGroup.add(grille);

  // Egyptian green/white license plate front & rear
  const plateTex = createArabicSignTexture('ط س م ٧٤٢', undefined, '#f8fafc', '#15803d');
  const plateFront = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.18),
    new THREE.MeshBasicMaterial({ map: plateTex }),
  );
  plateFront.position.set(0, wheelR + 0.2, -L * 0.5 - 0.165);
  plateFront.rotation.y = Math.PI;
  exteriorGroup.add(plateFront);
  const plateRear = plateFront.clone();
  plateRear.position.set(0, wheelR + 0.22, L * 0.5 + 0.145);
  plateRear.rotation.y = 0;
  exteriorGroup.add(plateRear);

  // 7. Side mirrors (left & right)
  const mirrorArmGeo = new THREE.BoxGeometry(0.28, 0.06, 0.06);
  const mirrorCaseGeo = new THREE.BoxGeometry(0.16, 0.28, 0.12);
  const mirrorArmL = new THREE.Mesh(mirrorArmGeo, darkTrimMat);
  mirrorArmL.position.set(-W * 0.54, wheelR + lowerH + 0.48, -L * 0.38);
  const mirrorL = new THREE.Mesh(mirrorCaseGeo, darkTrimMat);
  mirrorL.position.set(-W * 0.65, wheelR + lowerH + 0.48, -L * 0.38);
  const mirrorArmR = mirrorArmL.clone();
  mirrorArmR.position.x = W * 0.54;
  const mirrorR = mirrorL.clone();
  mirrorR.position.x = W * 0.65;
  exteriorGroup.add(mirrorArmL, mirrorL, mirrorArmR, mirrorR);

  // 8. Headlights, brake lights & amber turn signals
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xfff0aa,
    emissiveIntensity: 0.4,
    roughness: 0.12,
  });
  const headlightMeshes: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.08), hlMat.clone());
    hl.position.set(sx * W * 0.36, wheelR + 0.52, -L * 0.505);
    bodyGroup.add(hl);
    headlightMeshes.push(hl);
  }

  const blMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const brakeLightMeshes: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.38, 0.08), blMat.clone());
    bl.position.set(sx * W * 0.4, wheelR + 0.56, L * 0.505);
    bodyGroup.add(bl);
    brakeLightMeshes.push(bl);
  }

  const leftBlinkers: THREE.Mesh[] = [];
  const rightBlinkers: THREE.Mesh[] = [];
  const blinkGeo = new THREE.BoxGeometry(0.16, 0.12, 0.08);
  const mkBlink = (x: number, y: number, z: number) => {
    const m = new THREE.Mesh(
      blinkGeo,
      new THREE.MeshStandardMaterial({ color: 0x92400e, emissive: 0xf59e0b, emissiveIntensity: 0 }),
    );
    m.position.set(x, y, z);
    bodyGroup.add(m);
    return m;
  };
  leftBlinkers.push(mkBlink(-W * 0.45, wheelR + 0.36, -L * 0.505), mkBlink(-W * 0.45, wheelR + 0.32, L * 0.505));
  rightBlinkers.push(mkBlink(W * 0.45, wheelR + 0.36, -L * 0.505), mkBlink(W * 0.45, wheelR + 0.32, L * 0.505));

  // Optional headlights SpotLights (disabled on software WebGL for speed)
  let headlightBeamLeft: THREE.SpotLight | null = null;
  let headlightBeamRight: THREE.SpotLight | null = null;
  if (allowSpotlights) {
    headlightBeamLeft = new THREE.SpotLight(0xfff1c4, 0, 52, Math.PI / 5, 0.55, 1.4);
    headlightBeamLeft.position.set(-W * 0.35, wheelR + 0.55, -L * 0.52);
    headlightBeamLeft.target.position.set(-W * 0.3, 0, -L * 0.5 - 24);
    bodyGroup.add(headlightBeamLeft, headlightBeamLeft.target);

    headlightBeamRight = new THREE.SpotLight(0xfff1c4, 0, 52, Math.PI / 5, 0.55, 1.4);
    headlightBeamRight.position.set(W * 0.35, wheelR + 0.55, -L * 0.52);
    headlightBeamRight.target.position.set(W * 0.3, 0, -L * 0.5 - 24);
    bodyGroup.add(headlightBeamRight, headlightBeamRight.target);
  }

  // 9. Four rotating wheels with chrome rims
  const wheels: THREE.Object3D[] = [];
  const frontWheelPivots: THREE.Object3D[] = [];
  const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.28, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.62, wheelR * 0.62, 0.3, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const wheelZFront = -L * 0.32;
  const wheelZRear = L * 0.31;
  const wheelX = W * 0.5 - 0.08;

  for (const [wx, wz, isFront] of [
    [-wheelX, wheelZFront, true],
    [wheelX, wheelZFront, true],
    [-wheelX, wheelZRear, false],
    [wheelX, wheelZRear, false],
  ] as [number, number, boolean][]) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wheelR, wz);
    const wheelMesh = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    wheelMesh.add(tire, rim);
    pivot.add(wheelMesh);
    root.add(pivot);
    wheels.push(wheelMesh);
    if (isFront) frontWheelPivots.push(pivot);
  }

  // 10. Detailed 1st-person cockpit rig (visible in cockpit camera!)
  const cockpitGroup = new THREE.Group();
  cockpitGroup.visible = false;
  bodyGroup.add(cockpitGroup);

  const dashMat = new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.78, metalness: 0.08 });
  const dash = new THREE.Mesh(new THREE.BoxGeometry(W * 1.1, 0.42, 0.56), dashMat);
  dash.position.set(0, 1.32, -L * 0.31);
  cockpitGroup.add(dash);

  // Roof eyebrow & A-pillars framing the wide clear windshield view
  const roofBar = new THREE.Mesh(new THREE.BoxGeometry(W * 1.1, 0.16, 0.2), dashMat);
  roofBar.position.set(0, 2.28, -L * 0.36);
  cockpitGroup.add(roofBar);

  const pillarGeo = new THREE.BoxGeometry(0.1, 1.05, 0.1);
  const pilL = new THREE.Mesh(pillarGeo, dashMat);
  pilL.position.set(-W * 0.49, 1.82, -L * 0.34);
  pilL.rotation.x = -0.1;
  const pilR = pilL.clone();
  pilR.position.x = W * 0.49;
  cockpitGroup.add(pilL, pilR);

  // Side mirror housings visible in cockpit
  const mGlassMat = new THREE.MeshStandardMaterial({ color: 0x8ea6be, roughness: 0.08, metalness: 0.85 });
  const smL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.06), dashMat);
  smL.position.set(-W * 0.62, 1.68, -L * 0.33);
  const smR = smL.clone();
  smR.position.x = W * 0.62;
  cockpitGroup.add(smL, smR);

  // Steering wheel (driver on left side for Egypt LHD!)
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.36, 1.54, -L * 0.24);
  steeringWheel.rotation.x = -0.45;
  const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 10, 24), dashMat);
  const swSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.045, 0.03), darkTrimMat);
  const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 12), chromeMat);
  swHub.rotation.x = Math.PI / 2;
  steeringWheel.add(swRim, swSpoke, swHub);
  cockpitGroup.add(steeringWheel);

  // Gear shifter on center console
  const gearStick = new THREE.Group();
  gearStick.position.set(0.08, 1.28, -L * 0.26);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 8), chromeMat);
  shaft.position.y = 0.16;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), accentMat);
  knob.position.y = 0.33;
  gearStick.add(shaft, knob);
  cockpitGroup.add(gearStick);

  // Rearview mirror with Egyptian hanging tassel
  const rvFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.04), darkTrimMat);
  rvFrame.position.set(0.04, 2.15, -L * 0.34);
  const rvGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.075), mGlassMat);
  rvGlass.position.set(0.04, 2.15, -L * 0.318);
  const tassel = new THREE.Mesh(
    new THREE.ConeGeometry(0.035, 0.11, 8),
    new THREE.MeshStandardMaterial({ color: livery.accentColor, roughness: 0.8 }),
  );
  tassel.position.set(0.04, 2.02, -L * 0.34);
  cockpitGroup.add(rvFrame, rvGlass, tassel);

  return {
    root,
    bodyGroup,
    exteriorGroup,
    wheels,
    frontWheelPivots,
    headlightMeshes,
    brakeLightMeshes,
    leftBlinkers,
    rightBlinkers,
    headlightBeamLeft,
    headlightBeamRight,
    cockpitGroup,
    steeringWheel,
    gearStick,
  };
}

/** Build AI traffic vehicle (sedan, taxi, microbus, truck, bus) facing -Z */
export function buildTrafficVehicle(
  kind: 'sedan' | 'taxi' | 'truck' | 'bus' | 'microbus',
  textures: ProceduralTexturePack,
): THREE.Group {
  const g = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(kind === 'bus' || kind === 'truck' ? 3.2 : 2.3, kind === 'bus' || kind === 'truck' ? 8.8 : 4.6),
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false, opacity: 0.55 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  g.add(shadow);

  const glassMat = new THREE.MeshStandardMaterial({ color: 0x162230, roughness: 0.15, metalness: 0.25 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.92 });
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff8d6, emissive: 0xffe699, emissiveIntensity: 0.5 });
  const blMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0xef4444, emissiveIntensity: 0.4 });

  const addWheel = (x: number, y: number, z: number, r = 0.34) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.26, 12), tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    g.add(w);
  };

  if (kind === 'sedan' || kind === 'taxi') {
    const colors = [0xd1d5db, 0x9ca3af, 0x7f1d1d, 0x1e3a8a, 0x2d4a3e, 0xe7dfd1];
    const bodyColor = kind === 'taxi' ? 0x111827 : colors[Math.floor(Math.random() * colors.length)];
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.38, metalness: 0.28 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.62, 4.1), bodyMat);
    base.position.y = 0.62;
    base.castShadow = true;
    g.add(base);

    const roofMat = kind === 'taxi' ? new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }) : bodyMat;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.58, 2.05), roofMat);
    cabin.position.set(0, 1.18, 0.12);
    g.add(cabin);

    if (kind === 'taxi') {
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.18), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.4 }));
      sign.position.set(0, 1.54, 0.05);
      g.add(sign);
    }

    const win = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.36, 1.6), glassMat);
    win.position.set(0, 1.16, 0.1);
    g.add(win);

    addWheel(-0.88, 0.32, -1.25);
    addWheel(0.88, 0.32, -1.25);
    addWheel(-0.88, 0.32, 1.25);
    addWheel(0.88, 0.32, 1.25);
    for (const sx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), hlMat);
      hl.position.set(sx, 0.68, -2.06);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), blMat);
      bl.position.set(sx, 0.68, 2.06);
      g.add(hl, bl);
    }
  } else if (kind === 'microbus') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.62, 4.7), new THREE.MeshStandardMaterial({ color: 0xf4f5f6, roughness: 0.38 }));
    body.position.y = 1.18;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.99, 0.2, 4.4), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 }));
    stripe.position.y = 1.04;
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.56, 3.8), glassMat);
    win.position.set(0, 1.56, 0.05);
    g.add(body, stripe, win);
    addWheel(-0.92, 0.35, -1.5);
    addWheel(0.92, 0.35, -1.5);
    addWheel(-0.92, 0.35, 1.45);
    addWheel(0.92, 0.35, 1.45);
  } else if (kind === 'truck') {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.1, 2.2), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 }));
    cab.position.set(0, 1.45, -2.5);
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.4, 5.4), new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.72 }));
    cargo.position.set(0, 1.8, 1.3);
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.7, 0.1), glassMat);
    win.position.set(0, 1.9, -3.61);
    g.add(cab, cargo, win);
    addWheel(-1.12, 0.46, -2.5, 0.46);
    addWheel(1.12, 0.46, -2.5, 0.46);
    addWheel(-1.12, 0.46, 0.6, 0.46);
    addWheel(1.12, 0.46, 0.6, 0.46);
    addWheel(-1.12, 0.46, 2.9, 0.46);
    addWheel(1.12, 0.46, 2.9, 0.46);
  } else {
    // Public bus (أتوبيس شرق الدلتا)
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.45, 8.2), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }));
    body.position.y = 1.65;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.55, 8.15), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 }));
    stripe.position.y = 1.15;
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.49, 0.9, 7.2), glassMat);
    win.position.y = 2.05;
    g.add(body, stripe, win);
    addWheel(-1.18, 0.46, -2.7, 0.46);
    addWheel(1.18, 0.46, -2.7, 0.46);
    addWheel(-1.18, 0.46, 2.5, 0.46);
    addWheel(1.18, 0.46, 2.5, 0.46);
  }

  return g;
}

/** Build Egyptian National Railways locomotive + passenger carriages */
export function buildEgyptianTrain(): THREE.Group {
  const train = new THREE.Group();
  const locoMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.25 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const carMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.42, metalness: 0.18 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 });

  const loco = new THREE.Group();
  const locoBody = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.2, 12.5), locoMat);
  locoBody.position.y = 2.1;
  const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.65, 12.6), yellowMat);
  noseStripe.position.y = 1.3;
  const cabWin = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.9, 0.2), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.15 }));
  cabWin.position.set(0, 2.7, -6.25);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfff8d6, emissive: 0xffe488, emissiveIntensity: 1.5 }));
  lamp.position.set(0, 3.3, -6.25);
  loco.add(locoBody, noseStripe, cabWin, lamp);
  train.add(loco);

  for (let i = 1; i <= 3; i++) {
    const car = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.0, 13.5), carMat);
    hull.position.y = 2.05;
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.35, 13.52), yellowMat);
    band.position.y = 1.55;
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 12.4), darkMat);
    bogie.position.y = 0.45;
    car.add(hull, band, bogie);
    car.position.z = i * 14.8;
    train.add(car);
  }
  return train;
}

/** Build iconic Egyptian Date Palm tree */
export function buildDatePalm(heightScale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6b2e, roughness: 0.8, side: THREE.DoubleSide });
  const trunkH = 7.5 * heightScale;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, trunkH, 7), trunkMat);
  trunk.position.y = trunkH * 0.5;
  trunk.rotation.z = (Math.random() - 0.5) * 0.14;
  trunk.castShadow = true;
  g.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(Math.sin(-trunk.rotation.z) * trunkH * 0.5, trunkH, 0);
  const frondGeo = new THREE.ConeGeometry(0.45, 3.6 * heightScale, 4);
  frondGeo.translate(0, 1.6 * heightScale, 0);
  for (let i = 0; i < 8; i++) {
    const f = new THREE.Mesh(frondGeo, leafMat);
    f.rotation.y = (i / 8) * Math.PI * 2;
    f.rotation.z = 1.1 + (i % 2) * 0.25;
    crown.add(f);
  }
  g.add(crown);
  return g;
}

/** Build Egyptian Mosque with dome & minaret landmark */
export function buildMosque(): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xece3ce, roughness: 0.82 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5, metalness: 0.12 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.85 });

  const hall = new THREE.Mesh(new THREE.BoxGeometry(16, 8, 14), wallMat);
  hall.position.y = 4;
  hall.castShadow = true;
  g.add(hall);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(4.2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.position.y = 8;
  g.add(dome);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.2, 8), goldMat);
  spire.position.y = 13.0;
  g.add(spire);

  const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 22, 10), wallMat);
  minaret.position.set(7.5, 11, -5.5);
  minaret.castShadow = true;
  g.add(minaret);

  const minCap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 10), domeMat);
  minCap.position.set(7.5, 24.0, -5.5);
  g.add(minCap);

  return g;
}

/** Build Egyptian Gas Station (محطة وقود / بنزينة) */
export function buildGasStation(nameAr: string): THREE.Group {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.18, 12),
    new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.9 }),
  );
  pad.position.y = 0.09;
  g.add(pad);

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.55 });
  for (const sx of [-6.5, 6.5]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.4, 0.7), pillarMat);
    p.position.set(sx, 2.7, 0);
    g.add(p);
  }
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(16.5, 0.95, 9.5),
    new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.42 }),
  );
  canopy.position.y = 5.4;
  canopy.castShadow = true;
  g.add(canopy);

  const signTex = createArabicSignTexture(nameAr, 'وقود · زيت · صيانة', '#b45309', '#fef08a');
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const signSide = new THREE.MeshStandardMaterial({ color: 0xb45309 });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 2.1, 0.25),
    [signSide, signSide, signSide, signSide, signMat, signMat],
  );
  sign.position.set(0, 6.3, 4.8);
  g.add(sign);

  // Fuel pumps
  const pumpMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  for (const px of [-2.4, 2.4]) {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.8, 0.65), pumpMat);
    pump.position.set(px, 1.0, 0);
    g.add(pump);
  }
  return g;
}

/** Build Microbus Station shelter (موقف الميكروباص) with waiting passengers */
export function buildMicrobusStop(nameAr: string): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.5 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0f5c3e, roughness: 0.45 });

  for (const sx of [-4.2, 4.2]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 8), metalMat);
    p.position.set(sx, 1.8, -2.0);
    g.add(p);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.25, 3.8), roofMat);
  roof.position.set(0, 3.6, -1.2);
  roof.castShadow = true;
  g.add(roof);

  const bannerTex = createArabicSignTexture(nameAr, 'موقف ميكروباص', '#065f46', '#fbbf24');
  const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x065f46 });
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 1.5, 0.22),
    [sideMat, sideMat, sideMat, sideMat, bannerMat, bannerMat],
  );
  banner.position.set(0, 4.45, -1.2);
  g.add(banner);

  // 3 Waiting Egyptian commuters
  const shirtColors = [0x1d4ed8, 0xf59e0b, 0x991b1b];
  for (let i = 0; i < 3; i++) {
    const p = buildPedestrian(shirtColors[i]);
    p.position.set(-2.5 + i * 2.3, 0, -0.8);
    g.add(p);
  }
  return g;
}

/** Build grounded simple pedestrian figure */
export function buildPedestrian(shirtColor: number): THREE.Group {
  const g = new THREE.Group();
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.85, 6), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }));
  legs.position.y = 0.42;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.24), new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.82 }));
  torso.position.y = 1.1;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshStandardMaterial({ color: 0xd6a57a, roughness: 0.7 }));
  head.position.y = 1.56;
  g.add(legs, torso, head);
  return g;
}

/** Build Egyptian Arabic highway direction sign */
export function buildRoadSign(titleAr: string, subAr: string): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.75 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 5.2, 8), poleMat);
  pole.position.y = 2.6;
  g.add(pole);

  const tex = createArabicSignTexture(titleAr, subAr);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.85, 0.14),
    new THREE.MeshBasicMaterial({ map: tex }),
  );
  board.position.set(0, 4.9, 0);
  g.add(board);
  return g;
}

/** Build Railway Crossing Gate (مزلقان قطار) */
export function buildRailwayCrossingGate(): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.6, 8), postMat);
  post.position.y = 1.8;
  g.add(post);

  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.18, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }),
  );
  bar.position.set(3.2, 2.2, 0);
  bar.rotation.z = 0.55; // Open barrier tilted up safely
  g.add(bar);

  const warn = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.9 }),
  );
  warn.position.set(0, 3.7, 0);
  g.add(warn);
  return g;
}
