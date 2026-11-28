import { Flag, Rocket, Sparkles, X, Zap } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';

interface LombaRulesModalProps {
  open: boolean;
  onClose: () => void;
  t: Translations;
}

export function LombaRulesModal({
  open,
  onClose,
  t,
}: LombaRulesModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 text-lg">
              🏎️
            </div>
            <h2 className="font-display text-lg font-extrabold text-slate-900 truncate">
              {t.lombaRulesTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-sm text-slate-700 leading-relaxed">
          <p className="text-slate-600">{t.lombaRulesIntro}</p>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Sparkles className="w-4 h-4 text-rose-600 shrink-0" />
              <h3>{t.lombaRulesTracksTitle}</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              {t.lombaRulesTracksBody}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Zap className="w-4 h-4 text-amber-500 shrink-0" />
              <h3>{t.lombaRulesControlsTitle}</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              {t.lombaRulesControlsBody}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Rocket className="w-4 h-4 text-rose-600 shrink-0" />
              <h3>{t.lombaRulesWeaponsTitle}</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              {t.lombaRulesWeaponsBody}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Flag className="w-4 h-4 text-emerald-600 shrink-0" />
              <h3>{t.lombaRulesVictoryTitle}</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              {t.lombaRulesVictoryBody}
            </p>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 text-center">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer transition-colors"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
