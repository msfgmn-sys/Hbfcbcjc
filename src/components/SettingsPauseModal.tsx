import { useState } from 'react';
import { X, Play, RotateCcw, Home, Trophy, Sliders } from 'lucide-react';
import { MISSIONS } from '../game/worldData';
import type { GameSettings, GraphicsQuality, SaveData, SteeringMode, TimeOfDay, WeatherMode } from '../game/storage';
import { getCopy } from '../game/i18n';

interface SettingsPauseModalProps {
  save: SaveData;
  onResume: () => void;
  onRestartPosition: () => void;
  onBackToTitle: () => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onClaimMission: (missionId: string) => void;
}

export function SettingsPauseModal({
  save,
  onResume,
  onRestartPosition,
  onBackToTitle,
  onUpdateSettings,
  onClaimMission,
}: SettingsPauseModalProps) {
  const [tab, setTab] = useState<'settings' | 'missions'>('settings');
  const s = save.settings;
  const t = getCopy(s.language);

  const getProgress = (metric: 'trips' | 'passengers' | 'earnings' | 'routes') => {
    if (metric === 'trips') return save.completedTrips;
    if (metric === 'passengers') return save.totalPassengers;
    if (metric === 'earnings') return save.totalEarnings;
    return save.completedRouteIds.length;
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6"
      style={{ backgroundColor: 'rgba(6, 11, 22, 0.86)' }}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] rounded-2xl flex flex-col overflow-hidden"
        style={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.16)' }}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-extrabold text-white">{t.paused}</h2>
            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg">
              <button
                type="button"
                onClick={() => setTab('settings')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                  tab === 'settings' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                {t.settings}
              </button>
              <button
                type="button"
                onClick={() => setTab('missions')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                  tab === 'missions' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                {t.missions}
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onResume}
            aria-label={t.close}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex flex-col gap-4">
          {tab === 'settings' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
              {/* Language */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-slate-400">{t.language}</span>
                <div className="flex gap-1.5">
                  {(['ar', 'en'] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => onUpdateSettings({ language: lang })}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                        s.language === lang ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      {lang === 'ar' ? 'العربية' : 'English'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Steering mode */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-slate-400">{t.controls}</span>
                <div className="flex gap-1.5">
                  {(['wheel', 'buttons'] as SteeringMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onUpdateSettings({ steeringMode: mode })}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                        s.steeringMode === mode ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      {mode === 'wheel' ? t.wheel : t.buttons}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time of Day */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-slate-400">{t.timeOfDay}</span>
                <div className="flex gap-1.5">
                  {(['day', 'sunset', 'night'] as TimeOfDay[]).map((tod) => (
                    <button
                      key={tod}
                      type="button"
                      onClick={() => onUpdateSettings({ timeOfDay: tod })}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                        s.timeOfDay === tod ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      {tod === 'day' ? t.day : tod === 'sunset' ? t.sunset : t.night}
                    </button>
                  ))}
                </div>
              </div>

              {/* Graphics */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-slate-400">{t.graphics}</span>
                <div className="flex gap-1.5">
                  {(['low', 'medium', 'high'] as GraphicsQuality[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => onUpdateSettings({ graphics: g })}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                        s.graphics === g ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      {g === 'low' ? t.low : g === 'medium' ? t.mid : t.high}
                    </button>
                  ))}
                </div>
              </div>

              {/* Weather */}
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="text-xs font-bold text-slate-400">{t.weather}</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['clear', 'cloudy', 'sandstorm', 'rain'] as WeatherMode[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onUpdateSettings({ weather: w })}
                      className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                        s.weather === w ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      {w === 'clear' ? t.clear : w === 'cloudy' ? t.cloudy : w === 'sandstorm' ? t.sandstorm : t.rain}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {MISSIONS.map((m) => {
                const progress = Math.min(m.target, getProgress(m.metric));
                const done = progress >= m.target;
                const claimed = save.claimedMissionIds.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-bold text-sm text-white">
                        {s.language === 'ar' ? m.titleAr : m.titleEn}
                      </span>
                      <span className="text-xs text-slate-400">
                        {s.language === 'ar' ? m.descAr : m.descEn}
                      </span>
                      <span className="text-xs font-display text-amber-300 tabular-nums mt-0.5">
                        {progress}/{m.target} · +{m.rewardEgp} {t.money}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!done || claimed}
                      onClick={() => onClaimMission(m.id)}
                      className={`px-3 py-2 rounded-lg text-xs font-bold shrink-0 cursor-pointer ${
                        claimed
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          : done
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {claimed ? t.claimed : done ? t.claim : t.inProgress}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Bottom navigation actions */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onResume}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-extrabold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              {t.resume}
            </button>
            <button
              type="button"
              onClick={onRestartPosition}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold bg-slate-800 text-white hover:bg-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t.restart}
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              {t.backTitle}
            </button>
          </div>
          <div className="text-center text-[11px] text-slate-500 font-display">{t.developer}</div>
        </div>
      </div>
    </div>
  );
}
