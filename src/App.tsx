import { useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { IsmailiaEngine, type HudSnapshot, type TripCompleteEvent } from './game/engine';
import {
  calculateTripReward,
  computeUpgradeCost,
  getEffectiveFuelCapacity,
  type UpgradeLevels,
} from './game/physics';
import {
  getVehicleUpgrades,
  loadSaveData,
  persistSaveData,
  type GameSettings,
  type SaveData,
} from './game/storage';
import { MISSIONS, TRANSIT_ROUTES, VEHICLES, type TransitRoute } from './game/worldData';
import { getCopy } from './game/i18n';
import { TitleScreen } from './components/TitleScreen';
import { GameHud } from './components/GameHud';
import { RouteMapModal } from './components/RouteMapModal';
import { GarageModal } from './components/GarageModal';
import { SettingsPauseModal } from './components/SettingsPauseModal';
import { TripSummaryModal } from './components/TripSummaryModal';

type OverlayModal = 'none' | 'map' | 'garage' | 'pause' | 'trip_summary';

interface TripSummaryState {
  route: TransitRoute;
  baseFare: number;
  passengerBonus: number;
  safetyBonus: number;
  total: number;
}

const INITIAL_HUD: HudSnapshot = {
  speedKmh: 0,
  rpm: 0.18,
  gear: 'D',
  fuel: 65,
  maxFuel: 70,
  condition: 100,
  passengers: 11,
  maxPassengers: 14,
  routeId: 'qassassin_ismailia',
  targetNameAr: 'الإسماعيلية',
  targetNameEn: 'Ismailia',
  distanceToTargetM: 500,
  headingDeg: 90,
  playerX: -195,
  playerZ: 2,
  targetX: 292,
  targetZ: 3,
  turnSignal: 'none',
  headlightsOn: false,
  cameraMode: 'chase',
  nearFuelStation: null,
  nearStationStop: false,
  lowFuel: false,
  crashesThisTrip: 0,
  notice: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<IsmailiaEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const saveRef = useRef(save);
  saveRef.current = save;

  const [screen, setScreen] = useState<'title' | 'playing'>(() => {
    try {
      return new URLSearchParams(window.location.search).get('autostart') === '1' ? 'playing' : 'title';
    } catch {
      return 'title';
    }
  });
  const [modal, setModal] = useState<OverlayModal>('none');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [tripSummary, setTripSummary] = useState<TripSummaryState | null>(null);

  const lang = save.settings.language;
  const t = getCopy(lang);

  // Sync HTML dir/lang & document.body.dataset.state
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    document.body.dataset.state =
      modal !== 'none' ? (modal === 'trip_summary' ? 'gameover' : 'paused') : screen;
  }, [screen, modal]);

  // Persist save changes
  useEffect(() => {
    persistSaveData(save);
  }, [save]);

  const updateSave = (updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      saveRef.current = next;
      return next;
    });
  };

  // Mount Three.js engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const initSave = saveRef.current;
    const engine = new IsmailiaEngine(
      el,
      {
        onHudUpdate: (snap) => {
          setHud(snap);
        },
        onTripComplete: (ev: TripCompleteEvent) => {
          const cur = saveRef.current;
          const vSpec = VEHICLES.find((v) => v.id === cur.activeVehicleId) ?? VEHICLES[0];
          const reward = calculateTripReward(
            ev.route,
            vSpec,
            ev.passengersDelivered,
            ev.crashes,
            ev.conditionRemaining,
          );
          const vState = engine.getVehicleState();
          updateSave((prev) => ({
            ...prev,
            moneyEgp: prev.moneyEgp + reward.total,
            completedTrips: prev.completedTrips + 1,
            totalPassengers: prev.totalPassengers + ev.passengersDelivered,
            totalEarnings: prev.totalEarnings + reward.total,
            fuel: vState.fuel,
            condition: vState.condition,
            completedRouteIds: prev.completedRouteIds.includes(ev.route.id)
              ? prev.completedRouteIds
              : [...prev.completedRouteIds, ev.route.id],
          }));
          setTripSummary({ route: ev.route, ...reward });
          setModal('trip_summary');
          engine.setPhase('paused');
        },
      },
      {
        vehicleId: initSave.activeVehicleId,
        liveryId: initSave.activeLiveryId,
        upgrades: getVehicleUpgrades(initSave, initSave.activeVehicleId),
        fuel: initSave.fuel,
        condition: initSave.condition,
        routeId: initSave.activeRouteId,
        timeOfDay: initSave.settings.timeOfDay,
        weather: initSave.settings.weather,
        graphics: initSave.settings.graphics,
        muted: initSave.settings.muted,
      },
    );
    engineRef.current = engine;
    if (screen === 'playing') {
      engine.setPhase('playing');
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global keyboard shortcuts (Enter/Space on Title, Escape/P for Pause)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screen === 'title' && modal === 'none' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleStart();
      } else if (screen === 'playing' && (e.code === 'Escape' || e.code === 'KeyP')) {
        e.preventDefault();
        if (modal === 'none') {
          setModal('pause');
          engineRef.current?.setPhase('paused');
        } else if (modal !== 'trip_summary') {
          setModal('none');
          engineRef.current?.setPhase('playing');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, modal]);

  const handleStart = () => {
    setScreen('playing');
    setModal('none');
    engineRef.current?.setPhase('playing');
  };

  const handleCloseModal = () => {
    setModal('none');
    engineRef.current?.setPhase(screen === 'playing' ? 'playing' : 'title');
  };

  const handleSelectRoute = (routeId: string) => {
    updateSave((prev) => ({ ...prev, activeRouteId: routeId }));
    engineRef.current?.selectRoute(routeId, true);
    setScreen('playing');
    setModal('none');
    engineRef.current?.setPhase('playing');
  };

  const handleBuyOrSelectVehicle = (vehicleId: string) => {
    const spec = VEHICLES.find((v) => v.id === vehicleId);
    if (!spec) return;
    const cur = saveRef.current;
    if (!cur.ownedVehicles.includes(vehicleId)) {
      if (cur.moneyEgp < spec.price) {
        engineRef.current?.showNotice(t.notEnoughMoney);
        return;
      }
      updateSave((prev) => ({
        ...prev,
        moneyEgp: prev.moneyEgp - spec.price,
        ownedVehicles: [...prev.ownedVehicles, vehicleId],
        activeVehicleId: vehicleId,
      }));
    } else {
      updateSave((prev) => ({ ...prev, activeVehicleId: vehicleId }));
    }
    const upgrades = getVehicleUpgrades(saveRef.current, vehicleId);
    engineRef.current?.applyVehicleConfig(vehicleId, saveRef.current.activeLiveryId, upgrades);
  };

  const handleSelectLivery = (liveryId: string) => {
    updateSave((prev) => ({ ...prev, activeLiveryId: liveryId }));
    const cur = saveRef.current;
    engineRef.current?.applyVehicleConfig(cur.activeVehicleId, liveryId, getVehicleUpgrades(cur, cur.activeVehicleId));
  };

  const handleUpgrade = (part: keyof UpgradeLevels) => {
    const cur = saveRef.current;
    const upgrades = getVehicleUpgrades(cur, cur.activeVehicleId);
    if (upgrades[part] >= 3) return;
    const base = part === 'engine' ? 220 : part === 'brakes' ? 180 : 200;
    const cost = computeUpgradeCost(base, upgrades[part]);
    if (cur.moneyEgp < cost) {
      engineRef.current?.showNotice(t.notEnoughMoney);
      return;
    }
    const nextUpgrades: UpgradeLevels = { ...upgrades, [part]: upgrades[part] + 1 };
    updateSave((prev) => ({
      ...prev,
      moneyEgp: prev.moneyEgp - cost,
      upgrades: { ...prev.upgrades, [prev.activeVehicleId]: nextUpgrades },
    }));
    engineRef.current?.applyVehicleConfig(cur.activeVehicleId, cur.activeLiveryId, nextUpgrades);
  };

  const handleRefuel = () => {
    const cur = saveRef.current;
    if (cur.moneyEgp < 40) {
      engineRef.current?.showNotice(t.notEnoughMoney);
      return;
    }
    const spec = VEHICLES.find((v) => v.id === cur.activeVehicleId) ?? VEHICLES[0];
    const maxFuel = getEffectiveFuelCapacity(spec, getVehicleUpgrades(cur, spec.id));
    updateSave((prev) => ({ ...prev, moneyEgp: prev.moneyEgp - 40, fuel: maxFuel }));
    engineRef.current?.setFuelAndCondition(maxFuel, engineRef.current.getVehicleState().condition);
    engineRef.current?.showNotice(t.refueled);
  };

  const handleRepair = () => {
    const cur = saveRef.current;
    if (cur.moneyEgp < 60) {
      engineRef.current?.showNotice(t.notEnoughMoney);
      return;
    }
    updateSave((prev) => ({ ...prev, moneyEgp: prev.moneyEgp - 60, condition: 100 }));
    engineRef.current?.setFuelAndCondition(engineRef.current.getVehicleState().fuel, 100);
    engineRef.current?.showNotice(t.repaired);
  };

  const handleUpdateSettings = (partial: Partial<GameSettings>) => {
    updateSave((prev) => {
      const settings = { ...prev.settings, ...partial };
      engineRef.current?.setEnvironment(settings.timeOfDay, settings.weather, settings.graphics);
      engineRef.current?.setMuted(settings.muted);
      return { ...prev, settings };
    });
  };

  const handleClaimMission = (missionId: string) => {
    const mission = MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;
    updateSave((prev) => {
      if (prev.claimedMissionIds.includes(missionId)) return prev;
      return {
        ...prev,
        moneyEgp: prev.moneyEgp + mission.rewardEgp,
        claimedMissionIds: [...prev.claimedMissionIds, missionId],
      };
    });
  };

  const handleDriveAgain = () => {
    const curIdx = TRANSIT_ROUTES.findIndex((r) => r.id === saveRef.current.activeRouteId);
    const nextRoute = TRANSIT_ROUTES[(curIdx + 1) % TRANSIT_ROUTES.length];
    handleSelectRoute(nextRoute.id);
  };

  return (
    <main className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full" />

      {/* Title Screen */}
      {screen === 'title' && modal === 'none' && (
        <TitleScreen
          language={lang}
          moneyEgp={save.moneyEgp}
          onStart={handleStart}
          onOpenGarage={() => {
            setModal('garage');
            engineRef.current?.setPhase('paused');
          }}
          onOpenMap={() => {
            setModal('map');
            engineRef.current?.setPhase('paused');
          }}
          onToggleLanguage={() =>
            handleUpdateSettings({ language: lang === 'ar' ? 'en' : 'ar' })
          }
        />
      )}

      {/* Active Playing HUD */}
      {screen === 'playing' && modal === 'none' && (
        <GameHud
          hud={hud}
          moneyEgp={save.moneyEgp}
          language={lang}
          steeringMode={save.settings.steeringMode}
          muted={save.settings.muted}
          onTouchSteer={(val) => engineRef.current?.setTouchInput({ steer: val })}
          onTouchThrottle={(val) => engineRef.current?.setTouchInput({ throttle: val })}
          onTouchBrake={(val) => engineRef.current?.setTouchInput({ brake: val })}
          onSetGear={(gear) => engineRef.current?.setGear(gear)}
          onToggleLeftSignal={() => engineRef.current?.setTurnSignal('left')}
          onToggleRightSignal={() => engineRef.current?.setTurnSignal('right')}
          onToggleHeadlights={() => engineRef.current?.toggleHeadlights()}
          onHorn={() => engineRef.current?.triggerHorn()}
          onCycleCamera={() => engineRef.current?.cycleCamera()}
          onRefuel={handleRefuel}
          onOpenMap={() => {
            setModal('map');
            engineRef.current?.setPhase('paused');
          }}
          onOpenGarage={() => {
            setModal('garage');
            engineRef.current?.setPhase('paused');
          }}
          onOpenPause={() => {
            setModal('pause');
            engineRef.current?.setPhase('paused');
          }}
          onToggleMute={() => handleUpdateSettings({ muted: !save.settings.muted })}
        />
      )}

      {/* Modals */}
      {modal === 'map' && (
        <RouteMapModal
          language={lang}
          activeRouteId={save.activeRouteId}
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          onSelectRoute={handleSelectRoute}
          onClose={handleCloseModal}
        />
      )}

      {modal === 'garage' && (
        <GarageModal
          save={save}
          currentFuel={hud.fuel}
          currentCondition={hud.condition}
          language={lang}
          onBuyOrSelectVehicle={handleBuyOrSelectVehicle}
          onSelectLivery={handleSelectLivery}
          onUpgrade={handleUpgrade}
          onRefuel={handleRefuel}
          onRepair={handleRepair}
          onClose={handleCloseModal}
        />
      )}

      {modal === 'pause' && (
        <SettingsPauseModal
          save={save}
          onResume={handleCloseModal}
          onRestartPosition={() => {
            engineRef.current?.resetPosition();
            handleCloseModal();
          }}
          onBackToTitle={() => {
            setModal('none');
            setScreen('title');
            engineRef.current?.setPhase('title');
          }}
          onUpdateSettings={handleUpdateSettings}
          onClaimMission={handleClaimMission}
        />
      )}

      {modal === 'trip_summary' && tripSummary && (
        <TripSummaryModal
          language={lang}
          route={tripSummary.route}
          baseFare={tripSummary.baseFare}
          passengerBonus={tripSummary.passengerBonus}
          safetyBonus={tripSummary.safetyBonus}
          total={tripSummary.total}
          onDriveAgain={handleDriveAgain}
          onOpenMap={() => setModal('map')}
        />
      )}

      {/* Portrait Mobile Orientation Tip (hidden automatically on landscape/desktop) */}
      <div className="portrait-rotate-hint hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 items-center gap-2 px-4 py-2 rounded-xl bg-slate-900/95 border border-amber-400/50 text-amber-200 text-xs font-bold whitespace-nowrap">
        <RotateCw className="w-4 h-4" />
        <span>{t.rotateHint}</span>
      </div>
    </main>
  );
}
