import { Grid3X3, Infinity as InfinityIcon, Sparkles, X } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import { soundEngine } from '../utils/sound.ts';

interface XoRulesModalProps {
  open: boolean;
  onClose: () => void;
  t: Translations;
}

export function XoRulesModal({ open, onClose, t }: XoRulesModalProps) {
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
            <div className="w-9 h-9 rounded-xl bg-purple-600 text-white font-display font-black text-sm flex items-center justify-center shrink-0">
              XO
            </div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              {t.xoRulesTitle}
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
          <p className="text-slate-600">{t.xoRulesIntro}</p>

          <div className="rounded-2xl bg-purple-50 border border-purple-200 p-3.5 space-y-1">
            <h3 className="font-display font-bold text-purple-900 flex items-center gap-1.5">
              <InfinityIcon className="w-4 h-4 text-purple-600 shrink-0" />
              <span>{t.xoModeInfiniteTitle}</span>
            </h3>
            <p className="text-purple-950">{t.xoModeInfiniteDesc}</p>
          </div>

          <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3.5 space-y-1">
            <h3 className="font-display font-bold text-sky-900 flex items-center gap-1.5">
              <Grid3X3 className="w-4 h-4 text-sky-600 shrink-0" />
              <span>{t.xoModeMegaTitle}</span>
            </h3>
            <p className="text-sky-950">{t.xoModeMegaDesc}</p>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
            <h3 className="font-display font-bold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t.xoModeClassicTitle}</span>
            </h3>
            <p>{t.xoModeClassicDesc}</p>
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
