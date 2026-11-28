import { HelpCircle, ShieldCheck, Sparkles, Star, X } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import { soundEngine } from '../utils/sound.ts';

interface LudoRulesModalProps {
  open: boolean;
  onClose: () => void;
  t: Translations;
}

export function LudoRulesModal({ open, onClose, t }: LudoRulesModalProps) {
  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
    >
      <div className="w-full max-w-lg max-h-[86vh] flex flex-col bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <HelpCircle className="w-5 h-5" />
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
              {t.ludoRulesTitle}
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

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-sm text-slate-700 leading-relaxed">
          <p className="text-slate-600">{t.ludoRulesIntro}</p>

          <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1">
            <div className="flex items-center gap-2 font-display font-bold text-emerald-900">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t.ludoRulesCardsTitle}</span>
            </div>
            <p className="text-xs sm:text-sm text-emerald-950/80">
              {t.ludoRulesCardsBody}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-1">
            <div className="flex items-center gap-2 font-display font-bold text-sky-900">
              <Star className="w-4 h-4 text-sky-600 shrink-0" />
              <span>{t.ludoRulesMoveTitle}</span>
            </div>
            <p className="text-xs sm:text-sm text-sky-950/80">
              {t.ludoRulesMoveBody}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1">
            <div className="flex items-center gap-2 font-display font-bold text-amber-900">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{t.ludoRulesSafeTitle}</span>
            </div>
            <p className="text-xs sm:text-sm text-amber-950/80">
              {t.ludoRulesSafeBody}
            </p>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
