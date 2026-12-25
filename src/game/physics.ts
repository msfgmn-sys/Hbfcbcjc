import {
  ROADS,
  SPEED_BUMPS,
  SUEZ_CANAL_POINTS,
  WORLD_BOUNDS,
  type RoadSegment,
  type TransitRoute,
  type Vec2,
  type VehicleSpec,
} from './worldData';

export type GearMode = 'D' | 'N' | 'R';
export type TurnSignal = 'none' | 'left' | 'right' | 'hazard';

export interface VehiclePhysicsState {
  x: number;
  y: number;
  z: number;
  heading: number; // radians; 0 = -Z, +PI/2 = -X (left), -PI/2 = +X (right/east)
  speed: number; // m/s signed (positive forward, negative reverse)
  steerAngle: number; // radians (-1..1 normalized input)
  gear: GearMode;
  rpm: number; // 0.15..1.0 normalized
  wheelRotation: number;
  pitch: number; // visual body dive/squat + bump pitch
  roll: number; // visual body roll in corners
  bounceOffset: number;
  bounceVel: number;
  fuel: number; // liters
  condition: number; // 0..100
  lastBumpId: string | null;
}

export interface ControlInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 (left) .. +1 (right)
  handbrake?: boolean;
}

export interface UpgradeLevels {
  engine: number; // 0..3
  brakes: number; // 0..3
  tank: number; // 0..3
}

export interface NearestRoadResult {
  distance: number;
  road: RoadSegment;
  closestX: number;
  closestZ: number;
  tangentX: number;
  tangentZ: number;
  onRoad: boolean;
}

export function clampDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt <= 0) return 0;
  return Math.min(rawDt, 0.05);
}

export function getEffectiveMaxSpeedMs(vehicle: VehicleSpec, upgrades: UpgradeLevels): number {
  const bonus = 1 + upgrades.engine * 0.07;
  return (vehicle.maxSpeedKmh * bonus) / 3.6;
}

export function getEffectiveFuelCapacity(vehicle: VehicleSpec, upgrades: UpgradeLevels): number {
  return Math.round(vehicle.fuelCapacity * (1 + upgrades.tank * 0.18));
}

export function computeUpgradeCost(base: number, currentLevel: number): number {
  return Math.round(base * Math.pow(1.65, currentLevel));
}

export function closestPointOnSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): { x: number; z: number; dist: number; tx: number; tz: number } {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 0.0001) {
    return { x: ax, z: az, dist: Math.hypot(px - ax, pz - az), tx: 1, tz: 0 };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const cx = ax + dx * t;
  const cz = az + dz * t;
  const len = Math.sqrt(lenSq);
  return { x: cx, z: cz, dist: Math.hypot(px - cx, pz - cz), tx: dx / len, tz: dz / len };
}

export function computeNearestRoadPoint(x: number, z: number): NearestRoadResult {
  let bestDist = Infinity;
  let bestRoad = ROADS[0];
  let bestX = x;
  let bestZ = z;
  let bestTx = 1;
  let bestTz = 0;

  for (let i = 0; i < ROADS.length; i++) {
    const road = ROADS[i];
    const pts = road.points;
    for (let j = 0; j < pts.length - 1; j++) {
      const hit = closestPointOnSegment(x, z, pts[j].x, pts[j].z, pts[j + 1].x, pts[j + 1].z);
      if (hit.dist < bestDist) {
        bestDist = hit.dist;
        bestRoad = road;
        bestX = hit.x;
        bestZ = hit.z;
        bestTx = hit.tx;
        bestTz = hit.tz;
      }
    }
  }

  return {
    distance: bestDist,
    road: bestRoad,
    closestX: bestX,
    closestZ: bestZ,
    tangentX: bestTx,
    tangentZ: bestTz,
    onRoad: bestDist <= bestRoad.width * 0.5 + 2.2,
  };
}

export function distanceToPolyline(x: number, z: number, pts: Vec2[]): number {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const hit = closestPointOnSegment(x, z, pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z);
    if (hit.dist < best) best = hit.dist;
  }
  return best;
}

/** Check if a position is inside the Suez Canal water (excluding the Qantara bridge) */
export function isInSuezCanalWater(x: number, z: number): boolean {
  // Bridge spans around z = -538 between x = 355 and x = 625
  if (z >= -554 && z <= -522 && x >= 335 && x <= 645) return false;
  // Great Bitter Lake east of Fayed
  if (x > 425 && z > 495) return true;
  // Lake Timsah east of Ismailia
  if (x > 410 && x < 580 && z > -25 && z < 160) return true;
  return distanceToPolyline(x, z, SUEZ_CANAL_POINTS) < 34;
}

export function stepVehicle(
  state: VehiclePhysicsState,
  input: ControlInput,
  vehicle: VehicleSpec,
  upgrades: UpgradeLevels,
  rawDt: number,
  surface: 'highway' | 'city' | 'rural' | 'bridge' | 'offroad' = 'highway',
): { hitBump: boolean; speedKmh: number } {
  const dt = clampDt(rawDt);
  if (dt <= 0) return { hitBump: false, speedKmh: Math.round(Math.abs(state.speed) * 3.6) };

  const maxSpeedMs = getEffectiveMaxSpeedMs(vehicle, upgrades);
  const maxReverseMs = 8.5;
  const accelPower = vehicle.acceleration * (1 + upgrades.engine * 0.11);
  const brakePower = vehicle.braking * (1 + upgrades.brakes * 0.14);

  const surfaceGrip =
    surface === 'offroad' ? 0.62 : surface === 'rural' ? 0.88 : surface === 'bridge' ? 0.96 : 1.0;
  const surfaceDrag =
    surface === 'offroad' ? 2.4 : surface === 'rural' ? 0.55 : 0.36;

  const hasFuel = state.fuel > 0.05;
  const healthFactor = state.condition < 20 ? 0.72 : 1.0;

  // Smooth steering angle with speed-sensitive reduction for realistic weight
  const steerTarget = Math.max(-1, Math.min(1, input.steer));
  const steerRate = 6.5;
  state.steerAngle += (steerTarget - state.steerAngle) * Math.min(1, steerRate * dt);

  let accel = 0;

  if (state.gear === 'D') {
    if (input.throttle > 0 && hasFuel) {
      const speedRatio = Math.max(0, state.speed / maxSpeedMs);
      const torqueCurve = Math.max(0.18, 1 - speedRatio * 0.82);
      accel += accelPower * torqueCurve * input.throttle * healthFactor;
    }
    if (input.brake > 0) {
      if (state.speed > 0.4) {
        accel -= brakePower * input.brake * surfaceGrip;
      } else {
        state.speed = 0;
      }
    }
  } else if (state.gear === 'R') {
    if (input.throttle > 0 && hasFuel) {
      const revRatio = Math.max(0, -state.speed / maxReverseMs);
      accel -= accelPower * 0.65 * Math.max(0.2, 1 - revRatio * 0.8) * input.throttle;
    }
    if (input.brake > 0) {
      if (state.speed < -0.4) {
        accel += brakePower * input.brake * surfaceGrip;
      } else {
        state.speed = 0;
      }
    }
  } else {
    // Neutral: only brake/coast
    if (input.brake > 0) {
      const dir = Math.sign(state.speed);
      accel -= dir * Math.min(Math.abs(state.speed) / dt, brakePower * input.brake * surfaceGrip);
    }
  }

  if (input.handbrake) {
    const dir = Math.sign(state.speed);
    accel -= dir * Math.min(Math.abs(state.speed) / dt, brakePower * 1.15);
  }

  // Rolling resistance + aerodynamic drag
  const aeroDrag = 0.0085 * state.speed * Math.abs(state.speed);
  const rolling = state.speed * surfaceDrag;
  state.speed += (accel - aeroDrag - rolling) * dt;

  // Natural stop threshold when barely crawling without throttle
  if (input.throttle < 0.05 && Math.abs(state.speed) < 0.18) {
    state.speed = 0;
  }

  // Clamp speed limits
  if (state.gear === 'D') {
    state.speed = Math.max(-0.5, Math.min(maxSpeedMs, state.speed));
  } else if (state.gear === 'R') {
    state.speed = Math.max(-maxReverseMs, Math.min(0.5, state.speed));
  } else {
    state.speed = Math.max(-maxReverseMs, Math.min(maxSpeedMs, state.speed));
  }

  // Steering angular velocity: stronger at moderate speed, calmer at highway speed
  const absSpeed = Math.abs(state.speed);
  const speedTurnFactor = Math.min(1, absSpeed / 5.5) * (1 - Math.min(0.45, absSpeed / (maxSpeedMs * 1.65)));
  const maxTurnRate = 1.48 * vehicle.handling * surfaceGrip;
  const reverseSign = state.speed < -0.1 ? -1 : 1;
  // steer > 0 = RIGHT (decrease heading), steer < 0 = LEFT (increase heading)
  state.heading -= state.steerAngle * maxTurnRate * speedTurnFactor * reverseSign * dt;

  // Move along heading vector (-sin(h), -cos(h))
  const fx = -Math.sin(state.heading);
  const fz = -Math.cos(state.heading);
  const nextX = state.x + fx * state.speed * dt;
  const nextZ = state.z + fz * state.speed * dt;

  // World bounds & Suez Canal guardrail
  if (
    nextX >= WORLD_BOUNDS.minX &&
    nextX <= WORLD_BOUNDS.maxX &&
    nextZ >= WORLD_BOUNDS.minZ &&
    nextZ <= WORLD_BOUNDS.maxZ &&
    !isInSuezCanalWater(nextX, nextZ)
  ) {
    state.x = nextX;
    state.z = nextZ;
  } else {
    state.speed *= -0.2;
  }

  // Bridge elevation (Qantara East / West Suez Canal arch bridge)
  if (state.z >= -560 && state.z <= -518 && state.x >= 355 && state.x <= 625) {
    const t = (state.x - 355) / (625 - 355);
    state.y = Math.sin(t * Math.PI) * 9.5;
  } else {
    state.y += (0 - state.y) * Math.min(1, 8 * dt);
  }

  // Check speed bumps (مطبات صناعية)
  let hitBump = false;
  for (let i = 0; i < SPEED_BUMPS.length; i++) {
    const b = SPEED_BUMPS[i];
    const d = Math.hypot(state.x - b.x, state.z - b.z);
    if (d < 4.2 && absSpeed > 2.2) {
      if (state.lastBumpId !== b.id) {
        state.lastBumpId = b.id;
        hitBump = true;
        const jolt = Math.min(1.0, absSpeed / 16);
        state.bounceVel += 1.6 + jolt * 2.2;
        if (absSpeed > 13.5) {
          state.condition = Math.max(0, state.condition - jolt * 2.5);
        }
      }
    } else if (state.lastBumpId === b.id && d > 6.5) {
      state.lastBumpId = null;
    }
  }

  // Spring-damper suspension bounce
  const springK = 36;
  const springD = 7.5;
  state.bounceVel += (-springK * state.bounceOffset - springD * state.bounceVel) * dt;
  state.bounceOffset += state.bounceVel * dt;

  // Body pitch (nose up on accel, dive on brake) & roll in turns
  const targetPitch = Math.max(-0.045, Math.min(0.045, accel * 0.0032));
  const targetRoll = Math.max(-0.065, Math.min(0.065, state.steerAngle * Math.min(1, absSpeed / 18) * 0.06));
  state.pitch += (targetPitch - state.pitch) * Math.min(1, 7 * dt);
  state.roll += (targetRoll - state.roll) * Math.min(1, 7 * dt);

  // Wheel rotation
  state.wheelRotation += (state.speed * dt) / 0.36;

  // Normalized engine RPM (for audio + tachometer)
  const gearBand = (absSpeed * 3.6) % 32;
  const rpmTarget =
    state.gear === 'N'
      ? 0.16 + input.throttle * 0.65
      : Math.min(1.0, 0.2 + (gearBand / 32) * 0.62 + input.throttle * 0.18 + (absSpeed / maxSpeedMs) * 0.16);
  state.rpm += (rpmTarget - state.rpm) * Math.min(1, 9 * dt);

  // Realistic fuel consumption (liters per second scaled for engaging gameplay)
  if (hasFuel) {
    const idleBurn = 0.008;
    const throttleBurn = input.throttle * (state.gear === 'N' ? 0.02 : 0.095);
    const speedBurn = (absSpeed / maxSpeedMs) * 0.035;
    state.fuel = Math.max(0, state.fuel - (idleBurn + throttleBurn + speedBurn) * dt);
  }

  return { hitBump, speedKmh: Math.round(absSpeed * 3.6) };
}

export function calculateTripReward(
  route: TransitRoute,
  vehicle: VehicleSpec,
  passengersDelivered: number,
  crashes: number,
  conditionRemaining: number,
): { baseFare: number; safetyBonus: number; passengerBonus: number; total: number } {
  const baseFare = Math.round(route.baseFareEgp * vehicle.fareMultiplier);
  const passengerBonus = Math.round(passengersDelivered * 14 * vehicle.fareMultiplier);
  const safetyBonus = crashes === 0 ? Math.round(baseFare * 0.25) : conditionRemaining > 80 ? Math.round(baseFare * 0.1) : 0;
  return {
    baseFare,
    safetyBonus,
    passengerBonus,
    total: baseFare + passengerBonus + safetyBonus,
  };
}

export function formatSpeedKmh(speedMs: number): number {
  return Math.max(0, Math.round(Math.abs(speedMs) * 3.6));
}

export function createInitialVehicleState(x: number, z: number, heading: number, fuel: number, condition: number): VehiclePhysicsState {
  return {
    x,
    y: 0,
    z,
    heading,
    speed: 0,
    steerAngle: 0,
    gear: 'D',
    rpm: 0.18,
    wheelRotation: 0,
    pitch: 0,
    roll: 0,
    bounceOffset: 0,
    bounceVel: 0,
    fuel,
    condition,
    lastBumpId: null,
  };
}
