import React from 'react';
import { X, HelpCircle } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';

interface DominoRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  t: Translations;
}

export const DominoRulesModal: React.FC<DominoRulesModalProps> = ({
  isOpen,
  onClose,
  t,
}) => {
  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-lg rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl text-slate-900 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 font-bold text-xl">
              🎲
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                {t.dominoRulesTitle}
              </h3>
              <p className="text-xs text-slate-500">28 Ubin Domino Double-Six</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5 text-slate-600 text-sm leading-relaxed">
          <p className="font-medium text-slate-800">{t.dominoRulesIntro}</p>

          <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 space-y-3">
            <div className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mt-0.5">
                1
              </span>
              <div>
                <strong className="text-slate-900 block text-xs uppercase tracking-wide">
                  Tujuan Permainan
                </strong>
                <p className="text-xs text-slate-600 mt-0.5">{t.dominoRulesGoal}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mt-0.5">
                2
              </span>
              <div>
                <strong className="text-slate-900 block text-xs uppercase tracking-wide">
                  Mencocokkan Ubin
                </strong>
                <p className="text-xs text-slate-600 mt-0.5">{t.dominoRulesPlay}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mt-0.5">
                3
              </span>
              <div>
                <strong className="text-slate-900 block text-xs uppercase tracking-wide">
                  Boneyard (Mode Tarik)
                </strong>
                <p className="text-xs text-slate-600 mt-0.5">{t.dominoRulesDraw}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mt-0.5">
                4
              </span>
              <div>
                <strong className="text-slate-900 block text-xs uppercase tracking-wide">
                  Penghitungan Poin
                </strong>
                <p className="text-xs text-slate-600 mt-0.5">{t.dominoRulesScore}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 text-sm transition-colors cursor-pointer shadow-sm"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
