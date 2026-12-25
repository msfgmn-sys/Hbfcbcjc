import { X, Navigation } from 'lucide-react';
import {
  LOCATIONS,
  RAILWAY_POINTS,
  ROADS,
  SUEZ_CANAL_POINTS,
  SWEETWATER_CANAL_POINTS,
  TRANSIT_ROUTES,
  WORLD_BOUNDS,
} from '../game/worldData';
import type { Language } from '../game/storage';
import { getCopy } from '../game/i18n';

interface RouteMapModalProps {
  language: Language;
  activeRouteId: string;
  playerX: number;
  playerZ: number;
  onSelectRoute: (routeId: string) => void;
  onClose: () => void;
}

export function RouteMapModal({
  language,
  activeRouteId,
  playerX,
  playerZ,
  onSelectRoute,
  onClose,
}: RouteMapModalProps) {
  const t = getCopy(language);
  const spanX = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
  const spanZ = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;
  const sx = (x: number) => ((x - WORLD_BOUNDS.minX) / spanX) * 520 + 20;
  const sy = (z: number) => ((z - WORLD_BOUNDS.minZ) / spanZ) * 320 + 20;

  const activeRoute = TRANSIT_ROUTES.find((r) => r.id === activeRouteId) ?? TRANSIT_ROUTES[0];
  const poly = (pts: { x: number; z: number }[]) => pts.map((p) => `${sx(p.x)},${sy(p.z)}`).join(' ');

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6"
      style={{ backgroundColor: 'rgba(6, 11, 22, 0.86)' }}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] rounded-2xl flex flex-col overflow-hidden"
        style={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.16)' }}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Navigation className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-extrabold text-white">{t.routeMap}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1.35fr_1fr] gap-4 p-4 overflow-y-auto">
          {/* Interactive SVG Map of Ismailia Governorate */}
          <div className="rounded-xl p-2 bg-slate-950 border border-slate-800 flex flex-col gap-2">
            <svg viewBox="0 0 560 360" className="w-full h-auto block rounded-lg">
              <rect x="0" y="0" width="560" height="360" fill="#162133" />
              {/* Green agricultural belt hint */}
              <ellipse cx="195" cy="185" rx="140" ry="62" fill="#1d3828" opacity="0.7" />
              {/* Great Bitter Lake */}
              <circle cx={sx(665)} cy={sy(710)} r="46" fill="#0e4f6e" opacity="0.85" />
              {/* Lake Timsah */}
              <circle cx={sx(505)} cy={sy(75)} r="24" fill="#0e4f6e" opacity="0.85" />

              {/* Suez Canal */}
              <polyline points={poly(SUEZ_CANAL_POINTS)} fill="none" stroke="#0284c7" strokeWidth="14" strokeLinecap="round" />
              {/* Sweetwater Canal */}
              <polyline points={poly(SWEETWATER_CANAL_POINTS)} fill="none" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
              {/* Railway */}
              <polyline points={poly(RAILWAY_POINTS)} fill="none" stroke="#94a3b8" strokeWidth="2.2" strokeDasharray="6 5" />

              {/* Roads */}
              {ROADS.map((r) => (
                <polyline
                  key={r.id}
                  points={poly(r.points)}
                  fill="none"
                  stroke={r.surface === 'bridge' ? '#fbbf24' : r.surface === 'highway' ? '#64748b' : '#475569'}
                  strokeWidth={r.surface === 'highway' ? 6 : 4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}

              {/* Active route highlight */}
              <line
                x1={sx(LOCATIONS.find((l) => l.id === activeRoute.from)!.x)}
                y1={sy(LOCATIONS.find((l) => l.id === activeRoute.from)!.z)}
                x2={sx(LOCATIONS.find((l) => l.id === activeRoute.to)!.x)}
                y2={sy(LOCATIONS.find((l) => l.id === activeRoute.to)!.z)}
                stroke="#10b981"
                strokeWidth="3.5"
                strokeDasharray="7 5"
              />

              {/* All 10 Ismailia Locations */}
              {LOCATIONS.map((loc) => {
                const isFrom = loc.id === activeRoute.from;
                const isTo = loc.id === activeRoute.to;
                return (
                  <g key={loc.id}>
                    <circle
                      cx={sx(loc.x)}
                      cy={sy(loc.z)}
                      r={isTo ? 8 : isFrom ? 7 : loc.type === 'city' ? 6 : 4.5}
                      fill={isTo ? '#10b981' : isFrom ? '#fbbf24' : '#f8fafc'}
                      stroke="#0b1220"
                      strokeWidth="2"
                    />
                    <text
                      x={sx(loc.x)}
                      y={sy(loc.z) - 11}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="11"
                      fontWeight="700"
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
                    >
                      {language === 'ar' ? loc.nameAr : loc.nameEn}
                    </text>
                  </g>
                );
              })}

              {/* Player Position */}
              <circle cx={sx(playerX)} cy={sy(playerZ)} r="6" fill="#fbbf24" stroke="#ffffff" strokeWidth="2" />
            </svg>
            <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-300 px-2 pb-1">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-1.5 bg-sky-500 inline-block rounded" />
                {t.suezCanal}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-1 bg-sky-300 inline-block rounded" />
                {t.sweetwaterCanal}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-slate-400 inline-block" />
                {t.railway}
              </span>
            </div>
          </div>

          {/* Route list */}
          <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
            {TRANSIT_ROUTES.map((route) => {
              const isActive = route.id === activeRouteId;
              const diffLabel = route.difficulty === 'easy' ? t.easy : route.difficulty === 'medium' ? t.medium : t.hard;
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => onSelectRoute(route.id)}
                  className={`flex flex-col gap-1.5 p-3 rounded-xl text-start transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-emerald-950/60 border border-emerald-500'
                      : 'bg-slate-900 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-white">
                      {language === 'ar' ? route.nameAr : route.nameEn}
                    </span>
                    <span className="text-xs font-display font-bold text-amber-300 tabular-nums whitespace-nowrap">
                      {route.baseFareEgp} {t.money}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>{route.distanceKm} {t.distance}</span>
                    <span>·</span>
                    <span>{route.maxPassengers} {t.passengers}</span>
                    <span>·</span>
                    <span>{diffLabel}</span>
                    {isActive && (
                      <>
                        <span>·</span>
                        <span className="text-emerald-400 font-bold">{t.activeRoute}</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
