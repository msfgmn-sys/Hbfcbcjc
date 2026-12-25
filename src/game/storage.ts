import type { UpgradeLevels } from './physics';

export type Language = 'ar' | 'en';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type TimeOfDay = 'day' | 'sunset' | 'night';
export type WeatherMode = 'clear' | 'cloudy' | 'sandstorm' | 'rain';
export type SteeringMode = 'wheel' | 'buttons';

export interface GameSettings {
  language: Language;
  graphics: GraphicsQuality;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  steeringMode: SteeringMode;
  muted: boolean;
}

export interface SaveData {
  moneyEgp: number;
  ownedVehicles: string[];
  activeVehicleId: string;
  activeLiveryId: string;
  upgrades: Record<string, UpgradeLevels>;
  fuel: number;
  condition: number;
  completedTrips: number;
  totalPassengers: number;
  totalEarnings: number;
  completedRouteIds: string[];
  claimedMissionIds: string[];
  activeRouteId: string;
  settings: GameSettings;
}

const STORAGE_KEY = 'mody_games_ismailia_save_v1';

export function getDefaultSaveData(): SaveData {
  return {
    moneyEgp: 450,
    ownedVehicles: ['hiace_classic'],
    activeVehicleId: 'hiace_classic',
    activeLiveryId: 'ismailia_blue',
    upgrades: {
      hiace_classic: { engine: 0, brakes: 0, tank: 0 },
    },
    fuel: 65,
    condition: 100,
    completedTrips: 0,
    totalPassengers: 0,
    totalEarnings: 0,
    completedRouteIds: [],
    claimedMissionIds: [],
    activeRouteId: 'qassassin_ismailia',
    settings: {
      language: 'ar',
      graphics: 'medium',
      timeOfDay: 'day',
      weather: 'clear',
      steeringMode: 'wheel',
      muted: false,
    },
  };
}

export function loadSaveData(): SaveData {
  const defaults = getDefaultSaveData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...defaults,
      ...parsed,
      ownedVehicles: Array.isArray(parsed.ownedVehicles) && parsed.ownedVehicles.length > 0
        ? parsed.ownedVehicles
        : defaults.ownedVehicles,
      upgrades: { ...defaults.upgrades, ...(parsed.upgrades ?? {}) },
      completedRouteIds: Array.isArray(parsed.completedRouteIds) ? parsed.completedRouteIds : [],
      claimedMissionIds: Array.isArray(parsed.claimedMissionIds) ? parsed.claimedMissionIds : [],
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return defaults;
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getVehicleUpgrades(data: SaveData, vehicleId: string): UpgradeLevels {
  return data.upgrades[vehicleId] ?? { engine: 0, brakes: 0, tank: 0 };
}
