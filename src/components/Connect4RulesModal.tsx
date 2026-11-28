import { ArrowDown, Columns3, Sparkles, X } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import { soundEngine } from '../utils/sound.ts';

interface Connect4RulesModalProps {
  open: boolean;
  onClose: () => void;
  t: Translations;
}

export function Connect4RulesModal({
  open,
  onClose,
  t,
}: Connect4RulesModalProps) {
  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55"
    >
      <div className="w-full max-w-lg max-h-[86vh] flex flex-col bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center gap-0.5 shrink-0 shadow-xs">
              <span className="w-3 h-3 rounded-full bg-red-500 border border-white/60" />
              <span className="w-3 h-3 rounded-full bg-yellow-400 border border-white/60" />
            </div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              {t.connect4RulesTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label={t.close}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <p className="text-slate-600">{t.connect4RulesIntro}</p>

          <div className="rounded-2xl bg-blue-50 border border-blue-200 p-3.5 space-y-1">
            <h3 className="font-display font-bold text-blue-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
              <span>{t.connect4RulesGoalTitle}</span>
            </h3>
            <p className="text-blue-950">{t.connect4RulesGoalDesc}</p>
          </div>

          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 space-y-1">
            <h3 className="font-display font-bold text-amber-900 flex items-center gap-1.5">
              <ArrowDown className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{t.connect4RulesDropTitle}</span>
            </h3>
            <p className="text-amber-950">{t.connect4RulesDropDesc}</p>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
            <h3 className="font-display font-bold text-slate-900 flex items-center gap-1.5">
              <Columns3 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t.connect4RulesModesTitle}</span>
            </h3>
            <p>{t.connect4RulesModesDesc}</p>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
