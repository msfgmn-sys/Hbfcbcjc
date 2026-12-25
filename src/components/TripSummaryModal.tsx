import { CheckCircle2, Map, Play } from 'lucide-react';
import type { Language } from '../game/storage';
import type { TransitRoute } from '../game/worldData';
import { getCopy } from '../game/i18n';

interface TripSummaryModalProps {
  language: Language;
  route: TransitRoute;
  baseFare: number;
  passengerBonus: number;
  safetyBonus: number;
  total: number;
  onDriveAgain: () => void;
  onOpenMap: () => void;
}

export function TripSummaryModal({
  language,
  route,
  baseFare,
  passengerBonus,
  safetyBonus,
  total,
  onDriveAgain,
  onOpenMap,
}: TripSummaryModalProps) {
  const t = getCopy(language);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 11, 22, 0.86)' }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-6 flex flex-col gap-5 text-center"
        style={{ backgroundColor: '#0f172a', border: '1px solid rgba(16,185,129,0.5)' }}
      >
        <div className="flex flex-col items-center gap-2">
          <CheckCircle2 className="w-12 h-12 text-emerald-400" />
          <h2 className="text-2xl font-extrabold text-white">{t.tripComplete}</h2>
          <p className="text-sm text-slate-300 font-semibold">
            {language === 'ar' ? route.nameAr : route.nameEn}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 text-sm border-y border-slate-800 py-4 tabular-nums">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">{t.baseFare}</span>
            <span className="font-bold text-white">+{baseFare} {t.money}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">{t.passengerBonus}</span>
            <span className="font-bold text-white">+{passengerBonus} {t.money}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">{t.safetyBonus}</span>
            <span className="font-bold text-emerald-400">+{safetyBonus} {t.money}</span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-base">
            <span className="font-bold text-amber-300">{t.totalEarned}</span>
            <span className="font-display font-extrabold text-amber-400 text-xl">
              +{total} {t.money}
            </span>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onDriveAgain}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-extrabold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            {t.nextTrip}
          </button>
          <button
            type="button"
            onClick={onOpenMap}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
          >
            <Map className="w-4 h-4 text-amber-300" />
            {t.chooseAnotherRoute}
          </button>
        </div>
      </div>
    </div>
  );
}
