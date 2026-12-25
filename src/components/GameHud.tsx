import { useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Fuel,
  Lightbulb,
  Map as MapIcon,
  Pause,
  Users,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import type { HudSnapshot } from '../game/engine';
import type { GearMode } from '../game/physics';
import type { Language, SteeringMode } from '../game/storage';
import { getCopy } from '../game/i18n';
import { Minimap } from './Minimap';

interface GameHudProps {
  hud: HudSnapshot;
  moneyEgp: number;
  language: Language;
  steeringMode: SteeringMode;
  muted: boolean;
  onTouchSteer: (val: number) => void;
  onTouchThrottle: (val: number) => void;
  onTouchBrake: (val: number) => void;
  onSetGear: (gear: GearMode) => void;
  onToggleLeftSignal: () => void;
  onToggleRightSignal: () => void;
  onToggleHeadlights: () => void;
  onHorn: () => void;
  onCycleCamera: () => void;
  onRefuel: () => void;
  onOpenMap: () => void;
  onOpenGarage: () => void;
  onOpenPause: () => void;
  onToggleMute: () => void;
}

export function GameHud({
  hud,
  moneyEgp,
  language,
  steeringMode,
  muted,
  onTouchSteer,
  onTouchThrottle,
  onTouchBrake,
  onSetGear,
  onToggleLeftSignal,
  onToggleRightSignal,
  onToggleHeadlights,
  onHorn,
  onCycleCamera,
  onRefuel,
  onOpenMap,
  onOpenGarage,
  onOpenPause,
  onToggleMute,
}: GameHudProps) {
  const t = getCopy(language);
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const [wheelAngle, setWheelAngle] = useState(0);
  const dragPointerId = useRef<number | null>(null);

  const updateWheelFromEvent = (clientX: number, clientY: number) => {
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    // Intuitive horizontal drag / radial turn clamped cleanly
    const steer = Math.max(-1, Math.min(1, dx / (rect.width * 0.42)));
    const deg = steer * 95 + dy * 0;
    setWheelAngle(deg);
    onTouchSteer(steer);
  };

  const resetWheel = () => {
    dragPointerId.current = null;
    setWheelAngle(0);
    onTouchSteer(0);
  };

  const fuelPct = Math.max(0, Math.min(100, (hud.fuel / Math.max(1, hud.maxFuel)) * 100));
  const condPct = Math.max(0, Math.min(100, hud.condition));
  const targetName = language === 'ar' ? hud.targetNameAr : hud.targetNameEn;
  const camLabel = hud.cameraMode === 'cockpit' ? t.camCockpit : hud.cameraMode === 'far' ? t.camFar : t.camChase;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top perimeter bar — compact so center stays open */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Start: Minimap + Quick utilities */}
        <div className="flex items-start gap-2">
          <Minimap
            playerX={hud.playerX}
            playerZ={hud.playerZ}
            headingDeg={hud.headingDeg}
            targetX={hud.targetX}
            targetZ={hud.targetZ}
            onClick={onOpenMap}
          />
          <div className="flex flex-col gap-1.5 pointer-events-auto">
            <div
              className="flex items-center gap-3 px-3 py-1.5 rounded-lg text-xs font-bold tabular-nums"
              style={{ backgroundColor: 'rgba(12, 19, 32, 0.84)', border: '1px solid rgba(255,255,255,0.14)' }}
            >
              <span className="text-amber-400 font-display text-sm">{moneyEgp.toLocaleString()} {t.money}</span>
              <span className="text-slate-500">·</span>
              <span className="flex items-center gap-1 text-emerald-300">
                <Users className="w-3.5 h-3.5" />
                {hud.passengers}/{hud.maxPassengers}
              </span>
            </div>
            <div
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold"
              style={{ backgroundColor: 'rgba(12, 19, 32, 0.84)', border: '1px solid rgba(255,255,255,0.14)' }}
            >
              <span className={hud.lowFuel ? 'text-rose-400' : 'text-amber-300'}>
                {t.fuel} {Math.round(fuelPct)}%
              </span>
              <div className="w-14 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className={`h-full ${hud.lowFuel ? 'bg-rose-500' : 'bg-amber-400'}`}
                  style={{ width: `${fuelPct}%` }}
                />
              </div>
              <span className="text-sky-300">{t.condition} {Math.round(condPct)}%</span>
            </div>
          </div>
        </div>

        {/* Top-Center: Destination & distance */}
        <div
          className="hidden sm:flex flex-col items-center px-4 py-1.5 rounded-xl"
          style={{ backgroundColor: 'rgba(12, 19, 32, 0.86)', border: '1px solid rgba(16,185,129,0.45)' }}
        >
          <span className="text-[11px] text-emerald-300 font-semibold">{t.headTo}</span>
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <span>{targetName}</span>
            <span className="text-amber-300 font-display tabular-nums">
              {hud.distanceToTargetM} m
            </span>
          </div>
        </div>

        {/* Top-End: Utility icon buttons */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleCamera();
            }}
            aria-label={t.camera}
            className="flex items-center gap-1 px-2.5 h-10 rounded-lg text-xs font-bold text-slate-100 hover:text-amber-300 cursor-pointer"
            style={{ backgroundColor: 'rgba(12, 19, 32, 0.84)', border: '1px solid rgba(255,255,255,0.16)' }}
          >
            <Camera className="w-4 h-4" />
            <span className="hidden md:inline whitespace-nowrap">{camLabel}</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMap();
            }}
            aria-label={t.routeMap}
            className="w-10 h-10 flex items-center justify-center rounded-lg text-emerald-300 hover:bg-slate-800 cursor-pointer"
            style={{ backgroundColor: 'rgba(12, 19, 32, 0.84)', border: '1px solid rgba(255,255,255,0.16)' }}
          >
            <MapIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenGarage();
            }}
            aria-label={t.garage}
            className="w-10 h-10 flex items-center justify-center rounded-lg text-sky-300 hover:bg-slate-800 cursor-pointer"
            style={{ backgroundColor: 'rgba(12, 19, 32, 0.84)', border: '1px solid rgba(255,255,255,0.16)' }}
          >
            <Wrench className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={t.sound}
            className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 cursor-pointer"
            style={{ backgroundColor: 'rgba(12, 19, 32, 0.84)', border: '1px solid rgba(255,255,255,0.16)' }}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPause();
            }}
            aria-label={t.paused}
            className="w-10 h-10 flex items-center justify-center rounded-lg text-amber-300 hover:bg-slate-800 cursor-pointer"
            style={{ backgroundColor: 'rgba(12, 19, 32, 0.84)', border: '1px solid rgba(255,255,255,0.16)' }}
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Contextual banners (Refuel / Notices / Low Fuel) */}
      <div className="flex flex-col items-center gap-2 pointer-events-none">
        {hud.notice && (
          <div
            className="px-4 py-1.5 rounded-lg text-xs font-bold text-amber-200"
            style={{ backgroundColor: 'rgba(12, 19, 32, 0.9)', border: '1px solid rgba(251,191,36,0.45)' }}
          >
            {hud.notice}
          </div>
        )}
        {hud.nearFuelStation && (
          <button
            type="button"
            onClick={onRefuel}
            className="pointer-events-auto flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-lg cursor-pointer"
          >
            <Fuel className="w-4 h-4" />
            <span>{t.refuelPrompt}</span>
          </button>
        )}
        {hud.lowFuel && !hud.nearFuelStation && (
          <div
            className="px-3.5 py-1 rounded-lg text-xs font-bold text-rose-200"
            style={{ backgroundColor: 'rgba(127, 29, 29, 0.86)' }}
          >
            {t.lowFuelWarning}
          </div>
        )}
      </div>

      {/* Bottom driving controls (Landscape touch-friendly) */}
      <div className="flex items-end justify-between gap-3" dir="ltr">
        {/* Bottom-Left: Steering Wheel OR Arrow buttons + Turn Signals + Horn */}
        <div className="flex flex-col gap-2 pointer-events-auto">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleLeftSignal();
              }}
              aria-label="Left Signal"
              className={`w-10 h-9 flex items-center justify-center rounded-lg cursor-pointer transition-colors ${
                hud.turnSignal === 'left' ? 'bg-amber-400 text-slate-950' : 'text-slate-200'
              }`}
              style={
                hud.turnSignal === 'left'
                  ? undefined
                  : { backgroundColor: 'rgba(12, 19, 32, 0.82)', border: '1px solid rgba(255,255,255,0.16)' }
              }
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleRightSignal();
              }}
              aria-label="Right Signal"
              className={`w-10 h-9 flex items-center justify-center rounded-lg cursor-pointer transition-colors ${
                hud.turnSignal === 'right' ? 'bg-amber-400 text-slate-950' : 'text-slate-200'
              }`}
              style={
                hud.turnSignal === 'right'
                  ? undefined
                  : { backgroundColor: 'rgba(12, 19, 32, 0.82)', border: '1px solid rgba(255,255,255,0.16)' }
              }
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onHorn();
              }}
              className="px-3 h-9 rounded-lg text-xs font-bold text-amber-300 active:scale-95 cursor-pointer"
              style={{ backgroundColor: 'rgba(12, 19, 32, 0.82)', border: '1px solid rgba(251,191,36,0.35)' }}
            >
              {t.horn}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleHeadlights();
              }}
              aria-label={t.lights}
              className={`w-10 h-9 flex items-center justify-center rounded-lg cursor-pointer transition-colors ${
                hud.headlightsOn ? 'bg-sky-400 text-slate-950' : 'text-slate-200'
              }`}
              style={
                hud.headlightsOn
                  ? undefined
                  : { backgroundColor: 'rgba(12, 19, 32, 0.82)', border: '1px solid rgba(255,255,255,0.16)' }
              }
            >
              <Lightbulb className="w-4 h-4" />
            </button>
          </div>

          {steeringMode === 'wheel' ? (
            <div
              ref={wheelRef}
              onPointerDown={(e) => {
                dragPointerId.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateWheelFromEvent(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (dragPointerId.current === e.pointerId) {
                  updateWheelFromEvent(e.clientX, e.clientY);
                }
              }}
              onPointerUp={resetWheel}
              onPointerCancel={resetWheel}
              aria-label="Steering Wheel"
              className="w-[116px] h-[116px] sm:w-[132px] sm:h-[132px] rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
              style={{
                backgroundColor: 'rgba(12, 19, 32, 0.45)',
                border: '2px solid rgba(255,255,255,0.16)',
              }}
            >
              <svg
                viewBox="0 0 120 120"
                className="w-full h-full"
                style={{ transform: `rotate(${wheelAngle}deg)` }}
              >
                <circle cx="60" cy="60" r="46" fill="none" stroke="#1f2937" strokeWidth="14" />
                <circle cx="60" cy="60" r="46" fill="none" stroke="#475569" strokeWidth="3" strokeDasharray="18 28" />
                {/* Top amber center stripe */}
                <rect x="56" y="7" width="8" height="14" rx="2" fill="#f59e0b" />
                {/* Spokes */}
                <path d="M18 60 L102 60 M60 60 L60 104" stroke="#334155" strokeWidth="11" strokeLinecap="round" />
                {/* Hub */}
                <circle cx="60" cy="60" r="15" fill="#0f172a" stroke="#94a3b8" strokeWidth="2.5" />
                <text
                  x="60"
                  y="64"
                  textAnchor="middle"
                  fill="#fbbf24"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="Chakra Petch, sans-serif"
                >
                  MG
                </text>
              </svg>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onPointerDown={() => onTouchSteer(-1)}
                onPointerUp={() => onTouchSteer(0)}
                onPointerLeave={() => onTouchSteer(0)}
                onPointerCancel={() => onTouchSteer(0)}
                aria-label="Steer Left"
                className="w-16 h-16 flex items-center justify-center rounded-2xl text-white active:bg-amber-400 active:text-slate-950"
                style={{ backgroundColor: 'rgba(12, 19, 32, 0.85)', border: '1.5px solid rgba(255,255,255,0.2)' }}
              >
                <ChevronLeft className="w-8 h-8" />
              </button>
              <button
                type="button"
                onPointerDown={() => onTouchSteer(1)}
                onPointerUp={() => onTouchSteer(0)}
                onPointerLeave={() => onTouchSteer(0)}
                onPointerCancel={() => onTouchSteer(0)}
                aria-label="Steer Right"
                className="w-16 h-16 flex items-center justify-center rounded-2xl text-white active:bg-amber-400 active:text-slate-950"
                style={{ backgroundColor: 'rgba(12, 19, 32, 0.85)', border: '1.5px solid rgba(255,255,255,0.2)' }}
              >
                <ChevronRight className="w-8 h-8" />
              </button>
            </div>
          )}
        </div>

        {/* Bottom-Center: Digital Speedometer */}
        <div
          className="flex flex-col items-center px-5 py-2 rounded-2xl mb-1"
          style={{ backgroundColor: 'rgba(12, 19, 32, 0.86)', border: '1px solid rgba(255,255,255,0.16)' }}
        >
          <span
            data-testid="speed-value"
            className="font-display text-3xl sm:text-4xl font-bold leading-none text-white tabular-nums"
          >
            {hud.speedKmh}
          </span>
          <div className="flex items-center gap-2 text-[10px] font-bold tracking-wide text-slate-300 mt-0.5">
            <span>{t.kmh}</span>
            <span className="text-amber-400">{hud.gear}</span>
          </div>
        </div>

        {/* Bottom-Right: Gear selector + Brake & Gas pedals */}
        <div className="flex items-end gap-2.5 pointer-events-auto">
          <div
            className="flex flex-col gap-1 p-1 rounded-xl"
            style={{ backgroundColor: 'rgba(12, 19, 32, 0.84)', border: '1px solid rgba(255,255,255,0.16)' }}
          >
            {(['D', 'N', 'R'] as GearMode[]).map((g) => (
              <button
                key={g}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSetGear(g);
                }}
                className={`w-9 h-9 rounded-lg font-display font-bold text-sm cursor-pointer transition-colors ${
                  hud.gear === g
                    ? g === 'R'
                      ? 'bg-rose-500 text-white'
                      : 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          {/* Brake pedal */}
          <button
            type="button"
            onPointerDown={() => onTouchBrake(1)}
            onPointerUp={() => onTouchBrake(0)}
            onPointerLeave={() => onTouchBrake(0)}
            onPointerCancel={() => onTouchBrake(0)}
            className="w-16 h-20 sm:w-[70px] sm:h-24 rounded-xl flex flex-col items-center justify-end pb-2 text-xs font-extrabold text-rose-100 active:scale-95 transition-transform cursor-pointer"
            style={{
              background: 'linear-gradient(180deg, rgba(153,27,27,0.85) 0%, rgba(69,10,10,0.94) 100%)',
              border: '1.5px solid rgba(248,113,113,0.45)',
            }}
          >
            {t.brake}
          </button>

          {/* Gas pedal */}
          <button
            type="button"
            onPointerDown={() => onTouchThrottle(1)}
            onPointerUp={() => onTouchThrottle(0)}
            onPointerLeave={() => onTouchThrottle(0)}
            onPointerCancel={() => onTouchThrottle(0)}
            className="w-16 h-24 sm:w-[74px] sm:h-28 rounded-xl flex flex-col items-center justify-end pb-2 text-xs font-extrabold text-emerald-950 active:scale-95 transition-transform cursor-pointer"
            style={{
              background: 'linear-gradient(180deg, rgba(52,211,153,0.94) 0%, rgba(5,150,105,0.96) 100%)',
              border: '1.5px solid rgba(167,243,208,0.65)',
            }}
          >
            {t.gas}
          </button>
        </div>
      </div>
    </div>
  );
}
