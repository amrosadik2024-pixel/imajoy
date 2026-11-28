import { BrickWall, Coins, Shield, Swords, X } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import { soundEngine } from '../utils/sound.ts';

interface ButtleRulesModalProps {
  open: boolean;
  onClose: () => void;
  t: Translations;
}

export function ButtleRulesModal({ open, onClose, t }: ButtleRulesModalProps) {
  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60"
    >
      <div className="w-full max-w-lg max-h-[86vh] flex flex-col bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
              <Swords className="w-5 h-5" />
            </div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              {t.buttleRulesTitle}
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
          <p className="text-slate-600">{t.buttleRulesIntro}</p>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
            <h3 className="font-display font-bold text-slate-900 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-sky-600 shrink-0" />
              <span>{t.buttleRulesMapTitle}</span>
            </h3>
            <p>{t.buttleRulesMapBody}</p>
          </div>

          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-1">
            <h3 className="font-display font-bold text-emerald-900 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t.buttleRulesEconomyTitle}</span>
            </h3>
            <p className="text-emerald-950">{t.buttleRulesEconomyBody}</p>
          </div>

          <div className="rounded-2xl bg-pink-50 border border-pink-200 p-3.5 space-y-1">
            <h3 className="font-display font-bold text-pink-900 flex items-center gap-1.5">
              <Swords className="w-4 h-4 text-pink-600 shrink-0" />
              <span>{t.buttleRulesCombatTitle}</span>
            </h3>
            <p className="text-pink-950">{t.buttleRulesCombatBody}</p>
          </div>

          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 space-y-1">
            <h3 className="font-display font-bold text-amber-900 flex items-center gap-1.5">
              <BrickWall className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{t.buttleRulesDefenseTitle}</span>
            </h3>
            <p className="text-amber-950">{t.buttleRulesDefenseBody}</p>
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
