import { BellRing, Check, Users, X } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type { GameInvite } from '../types/game.ts';

interface PushInviteBannerProps {
  invite: GameInvite | null;
  onAccept: (inviteId: string) => void;
  onDecline: (inviteId: string) => void;
  t: Translations;
}

export function PushInviteBanner({
  invite,
  onAccept,
  onDecline,
  t,
}: PushInviteBannerProps) {
  if (!invite) return null;

  const isGroup = Boolean(invite.isGroup && invite.groupMemberNames?.length);

  return (
    <div
      role="alertdialog"
      aria-live="assertive"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[min(94vw,420px)] bg-white border-2 border-pink-400 rounded-2xl shadow-xl p-3.5"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
          {isGroup ? <Users className="w-5 h-5" /> : <BellRing className="w-5 h-5" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold text-pink-600">
            {t.inviteBannerTitle}
          </p>
          <p className="font-display text-base font-bold text-slate-900 truncate">
            {isGroup
              ? t.groupBannerBody(invite.fromName, invite.groupMemberNames!.length)
              : t.inviteBannerBody(invite.fromName)}
          </p>
          {isGroup && (
            <p className="text-[11px] text-slate-600 truncate mt-0.5">
              {invite.groupMemberNames!.join(' · ')}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 mt-3">
        <button
          type="button"
          onClick={() => onAccept(invite.id)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Check className="w-4 h-4" />
          <span>{t.accept}</span>
        </button>
        <button
          type="button"
          onClick={() => onDecline(invite.id)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-pink-50 text-slate-700 hover:text-pink-700 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <X className="w-4 h-4" />
          <span>{t.decline}</span>
        </button>
      </div>
    </div>
  );
}

