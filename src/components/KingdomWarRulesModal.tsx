import { Shield, Swords, Users, X, Map as MapIcon } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';

interface KingdomWarRulesModalProps {
  open: boolean;
  onClose: () => void;
  t: Translations;
}

export function KingdomWarRulesModal({
  open,
  onClose,
  t,
}: KingdomWarRulesModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Swords className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-extrabold text-slate-900 truncate">
              {t.kingdomRulesTitle}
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
          <p className="text-slate-600">{t.kingdomRulesIntro}</p>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Users className="w-4 h-4 text-emerald-600 shrink-0" />
              <h3>{t.kingdomRulesCollabTitle}</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              {t.kingdomRulesCollabBody}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Shield className="w-4 h-4 text-sky-600 shrink-0" />
              <h3>{t.kingdomRulesUnitsTitle}</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              {t.kingdomRulesUnitsBody}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <MapIcon className="w-4 h-4 text-amber-600 shrink-0" />
              <h3>{t.kingdomRulesMapTitle}</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              {t.kingdomRulesMapBody}
            </p>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer transition-colors"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
