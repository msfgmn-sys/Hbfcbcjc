import { Map, Wrench, Play, Globe } from 'lucide-react';
import type { Language } from '../game/storage';
import { getCopy } from '../game/i18n';

interface TitleScreenProps {
  language: Language;
  moneyEgp: number;
  onStart: () => void;
  onOpenGarage: () => void;
  onOpenMap: () => void;
  onToggleLanguage: () => void;
}

export function TitleScreen({
  language,
  moneyEgp,
  onStart,
  onOpenGarage,
  onOpenMap,
  onToggleLanguage,
}: TitleScreenProps) {
  const t = getCopy(language);
  const isRtl = language === 'ar';

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 pointer-events-none"
      style={{
        background: isRtl
          ? 'linear-gradient(255deg, rgba(8,14,26,0.82) 0%, rgba(8,14,26,0.42) 44%, rgba(8,14,26,0.06) 100%)'
          : 'linear-gradient(105deg, rgba(8,14,26,0.82) 0%, rgba(8,14,26,0.42) 44%, rgba(8,14,26,0.06) 100%)',
      }}
    >
      {/* Top row: Language switch & wallet */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-sm font-semibold text-amber-300 pointer-events-auto">
          <span className="font-display tracking-wide text-lg tabular-nums">
            {moneyEgp.toLocaleString()} {t.money}
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleLanguage}
          aria-label={t.language}
          className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold text-slate-100 transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.78)', border: '1px solid rgba(255,255,255,0.16)' }}
        >
          <Globe className="w-4 h-4 text-amber-400" />
          <span className="whitespace-nowrap">{language === 'ar' ? 'English' : 'العربية'}</span>
        </button>
      </div>

      {/* Main focal lockup anchored on calm side leaving center/right microbus hero clear */}
      <div
        className={`flex flex-col gap-5 max-w-md ${isRtl ? 'items-start text-right' : 'items-start text-left'}`}
      >
        {/* Custom inline SVG brand emblem: MODY GAMES */}
        <div className="flex flex-col gap-1.5">
          <svg
            viewBox="0 0 360 88"
            className="w-[270px] sm:w-[340px] h-auto"
            role="img"
            aria-label="MODY GAMES"
          >
            <defs>
              <linearGradient id="modyGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="55%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            {/* Stylized Egyptian road / stripe crest */}
            <path d="M6 70 L354 70 L340 78 L18 78 Z" fill="#0f766e" />
            <path d="M40 73 L110 73 L106 76 L38 76 Z" fill="#fde68a" />
            <path d="M140 73 L220 73 L216 76 L136 76 Z" fill="#fde68a" />
            <path d="M250 73 L320 73 L316 76 L246 76 Z" fill="#fde68a" />
            <text
              x="180"
              y="54"
              textAnchor="middle"
              fill="url(#modyGold)"
              stroke="#0b1220"
              strokeWidth="4"
              paintOrder="stroke fill"
              style={{
                fontFamily: '"Chakra Petch", sans-serif',
                fontWeight: 700,
                fontSize: '49px',
                letterSpacing: '3px',
              }}
            >
              MODY GAMES
            </text>
          </svg>
          <p className="text-base sm:text-lg font-bold text-slate-100 drop-shadow">
            {t.subtitle}
          </p>
        </div>

        {/* Actions (max 3 clear actions) */}
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pointer-events-auto">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl text-base font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-300 active:scale-[0.98] transition-all cursor-pointer shadow-lg"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            <span className="whitespace-nowrap">{t.start}</span>
          </button>

          <button
            type="button"
            onClick={onOpenMap}
            className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-bold text-slate-100 hover:text-amber-300 transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.84)', border: '1px solid rgba(255,255,255,0.18)' }}
          >
            <Map className="w-4 h-4 text-emerald-400" />
            <span className="whitespace-nowrap">{t.routeMap}</span>
          </button>

          <button
            type="button"
            onClick={onOpenGarage}
            className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-bold text-slate-100 hover:text-amber-300 transition-colors cursor-pointer"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.84)', border: '1px solid rgba(255,255,255,0.18)' }}
          >
            <Wrench className="w-4 h-4 text-sky-400" />
            <span className="whitespace-nowrap">{t.garage}</span>
          </button>
        </div>
      </div>

      {/* Bottom clean single-line controls hint + Developer credit */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
        <span className="hidden sm:inline opacity-95">{t.controlsHint}</span>
        <span className="font-display tracking-wide text-amber-300 font-bold">
          {t.developer}
        </span>
      </div>
    </div>
  );
}
