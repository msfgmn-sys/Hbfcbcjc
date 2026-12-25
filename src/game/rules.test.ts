import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOCATIONS,
  TRANSIT_ROUTES,
  VEHICLES,
  areAllLocationsConnected,
} from './worldData';
import {
  calculateTripReward,
  clampDt,
  computeNearestRoadPoint,
  createInitialVehicleState,
  isInSuezCanalWater,
  stepVehicle,
} from './physics';

test('Ismailia road graph includes all 10 required locations and is fully connected', () => {
  assert.equal(LOCATIONS.length, 10);
  const ids = new Set(LOCATIONS.map((l) => l.id));
  for (const required of [
    'tal_kebir',
    'mahsama',
    'qassassin_old',
    'qassassin_new',
    'abu_suweir',
    'ismailia',
    'qantara_west',
    'qantara_east',
    'serapeum',
    'fayed',
  ]) {
    assert.ok(ids.has(required as never), `Missing location ${required}`);
  }
  assert.equal(areAllLocationsConnected(), true);
});

test('clampDt bounds invalid and excessive deltas', () => {
  assert.equal(clampDt(-1), 0);
  assert.equal(clampDt(NaN), 0);
  assert.equal(clampDt(0.5), 0.05);
  assert.equal(clampDt(0.016), 0.016);
});

test('vehicle accelerates forward in D, reverses in R, and burns fuel', () => {
  const hiace = VEHICLES[0];
  const upgrades = { engine: 0, brakes: 0, tank: 0 };
  const st = createInitialVehicleState(-195, -10, -Math.PI / 2, 60, 100);
  const initialX = st.x;
  const initialFuel = st.fuel;

  for (let i = 0; i < 60; i++) {
    stepVehicle(st, { throttle: 1, brake: 0, steer: 0 }, hiace, upgrades, 0.016, 'highway');
  }
  assert.ok(st.speed > 5, 'Vehicle should accelerate forward in D');
  assert.ok(st.x > initialX, 'Heading -PI/2 should move East (+X)');
  assert.ok(st.fuel < initialFuel, 'Driving should consume fuel');

  st.speed = 0;
  st.gear = 'R';
  for (let i = 0; i < 40; i++) {
    stepVehicle(st, { throttle: 1, brake: 0, steer: 0 }, hiace, upgrades, 0.016, 'highway');
  }
  assert.ok(st.speed < -2, 'Vehicle should reverse in R');
});

test('steering left increases heading and steering right decreases heading', () => {
  const hiace = VEHICLES[0];
  const upgrades = { engine: 0, brakes: 0, tank: 0 };
  const leftState = createInitialVehicleState(-100, -10, 0, 60, 100);
  leftState.speed = 12;
  const rightState = createInitialVehicleState(-100, -10, 0, 60, 100);
  rightState.speed = 12;

  for (let i = 0; i < 25; i++) {
    stepVehicle(leftState, { throttle: 0.5, brake: 0, steer: -1 }, hiace, upgrades, 0.016, 'highway');
    stepVehicle(rightState, { throttle: 0.5, brake: 0, steer: 1 }, hiace, upgrades, 0.016, 'highway');
  }
  assert.ok(leftState.heading > 0, 'Left steer should increase yaw heading');
  assert.ok(rightState.heading < 0, 'Right steer should decrease yaw heading');
});

test('Qantara bridge allows crossing Suez Canal while open water blocks vehicles', () => {
  assert.equal(isInSuezCanalWater(475, -538), false, 'Qantara bridge deck must be drivable');
  assert.equal(isInSuezCanalWater(468, 220), true, 'Open Suez Canal water must block driving');
  assert.equal(isInSuezCanalWater(520, 75), true, 'Lake Timsah must block driving');
  assert.equal(isInSuezCanalWater(600, 650), true, 'Great Bitter Lake must block driving');
});

test('nearest road detection recognizes main highway and offroad', () => {
  const onHw = computeNearestRoadPoint(-80, -10);
  assert.equal(onHw.onRoad, true);
  assert.equal(onHw.road.surface, 'highway');

  const off = computeNearestRoadPoint(-80, 500);
  assert.equal(off.onRoad, false);
});

test('calculateTripReward rewards safe driving and passenger bonus', () => {
  const route = TRANSIT_ROUTES[0];
  const hiace = VEHICLES[0];
  const safe = calculateTripReward(route, hiace, 12, 0, 100);
  const crashed = calculateTripReward(route, hiace, 12, 3, 60);
  assert.ok(safe.safetyBonus > 0);
  assert.equal(crashed.safetyBonus, 0);
  assert.ok(safe.total > crashed.total);
});
