import { X, Sparkles, BookOpen, ShieldAlert } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import { soundEngine } from '../utils/sound.ts';

interface UnoRulesModalProps {
  open: boolean;
  onClose: () => void;
  t: Translations;
}

export function UnoRulesModal({ open, onClose, t }: UnoRulesModalProps) {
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
            <div className="w-9 h-9 rounded-xl bg-red-600 text-amber-300 font-display font-black italic text-xs flex items-center justify-center shrink-0 shadow-xs">
              UNO
            </div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              {t.unoRulesTitle}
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

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <p className="text-slate-600">{t.unoRulesIntro}</p>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5">
            <h3 className="font-display font-bold text-slate-900 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-sky-600 shrink-0" />
              <span>{t.unoRulesSetupTitle}</span>
            </h3>
            <p>{t.unoRulesSetupBody}</p>
          </div>

          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 space-y-1.5">
            <h3 className="font-display font-bold text-amber-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{t.unoRulesTwoPlayerTitle}</span>
            </h3>
            <p className="text-amber-950">{t.unoRulesTwoPlayerBody}</p>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
            <h3 className="font-display font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
              <span>{t.unoRulesActionsTitle}</span>
            </h3>
            <ul className="space-y-1.5 list-disc ps-4">
              <li>{t.unoRulesDrawRule}</li>
              <li>{t.unoRulesWd4Rule}</li>
              <li>{t.unoRulesUnoShoutRule}</li>
            </ul>
          </div>

          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2">
            <h3 className="font-display font-bold text-emerald-900">
              {t.unoRulesScoringTitle}
            </h3>
            <div className="divide-y divide-emerald-200/70 text-xs">
              <div className="py-1.5 flex items-center justify-between gap-2">
                <span>{t.unoNumberPtsRule}</span>
                <span className="font-mono-num font-bold text-emerald-800">0 – 9</span>
              </div>
              <div className="py-1.5 flex items-center justify-between gap-2">
                <span>{t.unoActionPtsRule}</span>
                <span className="font-mono-num font-bold text-emerald-800">20 pts</span>
              </div>
              <div className="py-1.5 flex items-center justify-between gap-2">
                <span>{t.unoWildPtsRule}</span>
                <span className="font-mono-num font-bold text-emerald-800">50 pts</span>
              </div>
            </div>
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
