import { BookOpen, X } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import { soundEngine } from '../utils/sound.ts';

interface CardsRulesModalProps {
  open: boolean;
  onClose: () => void;
  t: Translations;
}

export function CardsRulesModal({ open, onClose, t }: CardsRulesModalProps) {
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
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              {t.cardsRulesTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label={t.close}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <p className="text-slate-800 font-medium">{t.cardsRulesIntro}</p>

          <div className="space-y-1.5 bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
            <h3 className="font-display font-bold text-slate-900 text-sm">
              {t.cardsRulesSetupTitle}
            </h3>
            <p>{t.cardsRulesSetupBody}</p>
          </div>

          <div className="space-y-2 bg-sky-50/60 border border-sky-200 rounded-2xl p-3.5">
            <h3 className="font-display font-bold text-sky-950 text-sm">
              {t.cardsRulesActionsTitle}
            </h3>
            <ul className="space-y-1.5">
              <li>• {t.cardsRulesCapture}</li>
              <li>• {t.cardsRulesBuild}</li>
              <li>• {t.cardsRulesTrail}</li>
            </ul>
          </div>

          <div className="space-y-2 bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5">
            <h3 className="font-display font-bold text-emerald-950 text-sm">
              {t.cardsRulesScoringTitle}
            </h3>
            <div className="grid grid-cols-2 gap-1.5 text-xs font-semibold">
              <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-emerald-100">
                <span>{t.mostCardsRule}</span>
                <span className="font-mono-num text-emerald-700">+3</span>
              </div>
              <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-emerald-100">
                <span>{t.bigCassinoRule}</span>
                <span className="font-mono-num text-emerald-700">+2</span>
              </div>
              <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-emerald-100">
                <span>{t.mostSpadesRule}</span>
                <span className="font-mono-num text-emerald-700">+1</span>
              </div>
              <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-emerald-100">
                <span>{t.littleCassinoRule}</span>
                <span className="font-mono-num text-emerald-700">+1</span>
              </div>
              <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-emerald-100">
                <span>{t.acesRule}</span>
                <span className="font-mono-num text-emerald-700">+1</span>
              </div>
              <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-emerald-100">
                <span>{t.sweepsRule}</span>
                <span className="font-mono-num text-emerald-700">+1</span>
              </div>
            </div>
            <p className="text-[11px] text-emerald-900 pt-1">{t.cardsRulesEndNote}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
