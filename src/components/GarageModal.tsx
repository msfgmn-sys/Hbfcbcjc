import { X, Fuel, Wrench, Check } from 'lucide-react';
import { LIVERIES, VEHICLES } from '../game/worldData';
import { computeUpgradeCost, getEffectiveFuelCapacity, type UpgradeLevels } from '../game/physics';
import type { Language, SaveData } from '../game/storage';
import { getVehicleUpgrades } from '../game/storage';
import { getCopy } from '../game/i18n';

interface GarageModalProps {
  save: SaveData;
  currentFuel: number;
  currentCondition: number;
  language: Language;
  onBuyOrSelectVehicle: (vehicleId: string) => void;
  onSelectLivery: (liveryId: string) => void;
  onUpgrade: (part: keyof UpgradeLevels) => void;
  onRefuel: () => void;
  onRepair: () => void;
  onClose: () => void;
}

export function GarageModal({
  save,
  currentFuel,
  currentCondition,
  language,
  onBuyOrSelectVehicle,
  onSelectLivery,
  onUpgrade,
  onRefuel,
  onRepair,
  onClose,
}: GarageModalProps) {
  const t = getCopy(language);
  const activeVehicle = VEHICLES.find((v) => v.id === save.activeVehicleId) ?? VEHICLES[0];
  const upgrades = getVehicleUpgrades(save, activeVehicle.id);
  const maxFuel = getEffectiveFuelCapacity(activeVehicle, upgrades);

  const upgradeItems: { key: keyof UpgradeLevels; label: string; baseCost: number }[] = [
    { key: 'engine', label: t.engine, baseCost: 220 },
    { key: 'brakes', label: t.brakes, baseCost: 180 },
    { key: 'tank', label: t.tank, baseCost: 200 },
  ];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6"
      style={{ backgroundColor: 'rgba(6, 11, 22, 0.86)' }}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] rounded-2xl flex flex-col overflow-hidden"
        style={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.16)' }}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-extrabold text-white">{t.garage}</h2>
            <span className="font-display font-bold text-amber-400 tabular-nums text-sm">
              {save.moneyEgp.toLocaleString()} {t.money}
            </span>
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

        <div className="p-4 overflow-y-auto flex flex-col gap-5">
          {/* Quick Maintenance & Fuel */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onRefuel}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              <Fuel className="w-4 h-4" />
              <span>
                {t.refuel} ({Math.round(currentFuel)}/{maxFuel}L) · 40 {t.money}
              </span>
            </button>
            <button
              type="button"
              onClick={onRepair}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-sky-500 text-slate-950 hover:bg-sky-400 cursor-pointer"
            >
              <Wrench className="w-4 h-4" />
              <span>
                {t.repair} ({Math.round(currentCondition)}%) · 60 {t.money}
              </span>
            </button>
          </div>

          {/* Vehicle Fleet Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {VEHICLES.map((v) => {
              const owned = save.ownedVehicles.includes(v.id);
              const active = save.activeVehicleId === v.id;
              return (
                <div
                  key={v.id}
                  className={`p-3.5 rounded-xl flex flex-col gap-2 ${
                    active ? 'bg-slate-800/90 border border-amber-400' : 'bg-slate-900 border border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white text-sm">
                      {language === 'ar' ? v.nameAr : v.nameEn}
                    </span>
                    {active && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums">
                    <span>{v.maxSpeedKmh} {t.kmh}</span>
                    <span>·</span>
                    <span>{v.seatCount} {t.passengers}</span>
                    <span>·</span>
                    <span>×{v.fareMultiplier.toFixed(2)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onBuyOrSelectVehicle(v.id)}
                    className={`mt-1 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                      active
                        ? 'bg-amber-400 text-slate-950'
                        : owned
                          ? 'bg-slate-700 hover:bg-slate-600 text-white'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    }`}
                  >
                    {active ? t.selected : owned ? t.select : `${t.buy} · ${v.price.toLocaleString()} ${t.money}`}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Paint Liveries */}
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-bold text-slate-200">{t.paint}</h3>
            <div className="flex flex-wrap gap-2.5">
              {LIVERIES.map((liv) => {
                const selected = save.activeLiveryId === liv.id;
                return (
                  <button
                    key={liv.id}
                    type="button"
                    onClick={() => onSelectLivery(liv.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      selected
                        ? 'bg-slate-800 border border-amber-400 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-white/25 shrink-0"
                      style={{ background: liv.cssSwatch }}
                    />
                    <span className="whitespace-nowrap">{language === 'ar' ? liv.nameAr : liv.nameEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upgrades */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {upgradeItems.map((u) => {
              const lvl = upgrades[u.key];
              const max = lvl >= 3;
              const cost = computeUpgradeCost(u.baseCost, lvl);
              return (
                <div key={u.key} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{u.label}</span>
                    <span className="text-xs font-display font-bold text-amber-400 tabular-nums">{lvl}/3</span>
                  </div>
                  <div className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className={`h-1.5 flex-1 rounded-full ${i < lvl ? 'bg-amber-400' : 'bg-slate-700'}`} />
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={max}
                    onClick={() => onUpgrade(u.key)}
                    className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                      max
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                    }`}
                  >
                    {max ? t.maxLevel : `${t.upgrade} · ${cost} ${t.money}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
