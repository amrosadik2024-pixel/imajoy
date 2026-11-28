import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AudioLines,
  Check,
  CheckCircle2,
  Crown,
  Headphones,
  Languages,
  LogOut,
  Mail,
  Mic,
  MicOff,
  Move,
  Pencil,
  Shield,
  User,
  UserX,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAccount } from '../context/AccountContext.tsx';
import type { Translations } from '../i18n/translations.ts';
import type { Language, VoiceControlProps } from '../types/game.ts';

interface ProfileMenuProps {
  playerName?: string;
  lang: Language;
  onToggleLang: () => void;
  motionEnabled: boolean;
  onToggleMotion: () => void;
  muted: boolean;
  onToggleMute: () => void;
  voice?: VoiceControlProps;
  canUseMic?: boolean;
  onExit?: () => void;
  exitLabel?: string;
  t: Translations;
  showLang?: boolean;
  showSound?: boolean;
}

export function ProfileMenu({
  playerName,
  lang,
  onToggleLang,
  motionEnabled,
  onToggleMotion,
  muted,
  onToggleMute,
  voice,
  canUseMic = false,
  onExit,
  exitLabel,
  t,
  showLang = true,
  showSound = true,
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const {
    account,
    openRegisterModal,
    openAdminModal,
    signOutAccount,
    renamePlayer,
  } = useAccount();

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const micActive = Boolean(canUseMic && voice?.micEnabled);
  const displayName = account?.verified ? account.name : playerName;

  const handleStartEditName = () => {
    setDraftName(displayName || '');
    setEditingName(true);
  };

  const handleSubmitRename = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim();
    if (!cleaned || savingName) return;
    setSavingName(true);
    const ok = await renamePlayer(cleaned);
    setSavingName(false);
    if (ok) {
      setEditingName(false);
    }
  };

  const planLabel = account?.verified
    ? account.planDuration === 'forever'
      ? t.accountPremiumForever
      : account.plan === 'premium' && account.planDuration === '3m'
        ? t.accountPremium3m
        : account.plan === 'premium'
          ? t.accountPremium1m
          : t.accountFreePlan
    : null;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t.profileMenuLabel}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
          open || micActive
            ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
            : account?.isAdmin
              ? 'border-sky-300 bg-sky-50 text-sky-700 hover:bg-sky-100'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-sky-50 hover:text-sky-800'
        }`}
      >
        <User className="w-4 h-4" />
        {(micActive || account?.verified) && (
          <span
            aria-hidden="true"
            className={`absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
              micActive
                ? 'bg-emerald-500'
                : account?.isAdmin
                  ? 'bg-sky-600'
                  : 'bg-emerald-500'
            }`}
          />
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute end-0 mt-2 w-68 bg-white border border-slate-200 rounded-2xl shadow-xl p-1.5 z-50 space-y-1"
        >
          {displayName && (
            <div className="px-3 py-2 border-b border-slate-100 space-y-1.5">
              {editingName ? (
                <form
                  onSubmit={(e) => void handleSubmitRename(e)}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    maxLength={28}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder={t.enterNamePlaceholder}
                    autoFocus
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                  <button
                    type="submit"
                    disabled={savingName || !draftName.trim()}
                    aria-label={t.saveNameBtn}
                    className="w-7 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={savingName}
                    onClick={() => setEditingName(false)}
                    aria-label={t.cancelLabel}
                    className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {displayName}
                      </span>
                      {account?.verified && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      )}
                    </div>
                    {account?.verified && (
                      <div
                        className="text-[11px] text-slate-500 truncate"
                        dir="ltr"
                      >
                        {account.email}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleStartEditName}
                    title={t.changeNameBtn}
                    aria-label={t.changeNameBtn}
                    className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-emerald-700 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {account?.verified && (
                <div className="flex flex-wrap items-center gap-1">
                  {account.isAdmin && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[10px] font-bold">
                      <Shield className="w-2.5 h-2.5" />
                      {t.accountAdminBadge}
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                      account.plan === 'premium'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {account.plan === 'premium' && (
                      <Crown className="w-2.5 h-2.5" />
                    )}
                    {planLabel}
                  </span>
                </div>
              )}

              {account?.verified && (
                <div className="text-[10px] font-medium text-slate-500">
                  {t.accountBackupInfo(
                    account.statsBackup.matchesPlayed,
                    account.statsBackup.matchesWon,
                  )}
                </div>
              )}
            </div>
          )}

          {/* Register Now (Email) */}
          {!account?.verified && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                openRegisterModal();
              }}
              className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs font-bold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald-600" />
                <span>{t.registerNowBtn}</span>
              </span>
            </button>
          )}

          {/* Admin Panel Tab (Admin Only) */}
          {account?.isAdmin && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                openAdminModal();
              }}
              className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs font-bold bg-sky-50 text-sky-800 hover:bg-sky-100 cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Shield className="w-4 h-4 text-sky-600" />
                <span>{t.adminPanelTabBtn}</span>
              </span>
            </button>
          )}

          {/* 1. Mikrofon */}
          <button
            type="button"
            role="menuitem"
            disabled={!canUseMic || !voice}
            onClick={() => {
              if (canUseMic && voice) {
                voice.onToggleMic();
              }
            }}
            className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs font-semibold transition-colors ${
              !canUseMic || !voice
                ? 'text-slate-400 cursor-not-allowed'
                : micActive
                  ? 'bg-emerald-50 text-emerald-800 cursor-pointer'
                  : 'text-slate-700 hover:bg-slate-50 cursor-pointer'
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              {micActive ? (
                voice?.isSelfSpeaking ? (
                  <AudioLines className="w-4 h-4 text-emerald-600 animate-pulse" />
                ) : (
                  <Mic className="w-4 h-4 text-emerald-600" />
                )
              ) : (
                <MicOff className="w-4 h-4" />
              )}
              <span>{t.micLabel}</span>
            </span>
            <span className="text-[11px] font-bold">
              {!canUseMic || !voice
                ? t.micOnlyMatch
                : micActive
                  ? t.onState
                  : t.offState}
            </span>
          </button>

          {canUseMic && voice?.remoteMicEnabled && (
            <button
              type="button"
              role="menuitem"
              onClick={() => voice.onToggleSpeakerMute()}
              className="w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                {voice.speakerMuted ? (
                  <VolumeX className="w-4 h-4 text-pink-600" />
                ) : (
                  <Headphones className="w-4 h-4 text-sky-600" />
                )}
                <span>
                  {voice.speakerMuted
                    ? t.speakerUnmuteLabel
                    : t.speakerMuteLabel}
                </span>
              </span>
            </button>
          )}

          {/* 2. Gerakan */}
          <button
            type="button"
            role="menuitem"
            onClick={() => onToggleMotion()}
            className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-2.5">
              <Move
                className={`w-4 h-4 ${
                  motionEnabled ? 'text-sky-600' : 'text-slate-400'
                }`}
              />
              <span>{t.motionLabel}</span>
            </span>
            <span
              className={`text-[11px] font-bold ${
                motionEnabled ? 'text-sky-700' : 'text-slate-400'
              }`}
            >
              {motionEnabled ? t.onState : t.offState}
            </span>
          </button>

          {/* Suara Efek */}
          {showSound && (
            <button
              type="button"
              role="menuitem"
              onClick={() => onToggleMute()}
              className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                {muted ? (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-600" />
                )}
                <span>{t.soundLabel}</span>
              </span>
              <span
                className={`text-[11px] font-bold ${
                  !muted ? 'text-emerald-700' : 'text-slate-400'
                }`}
              >
                {!muted ? t.onState : t.offState}
              </span>
            </button>
          )}

          {/* 3. Bahasa */}
          {showLang && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onToggleLang();
                setOpen(false);
              }}
              className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                <Languages className="w-4 h-4 text-sky-600" />
                <span>{t.languageLabel}</span>
              </span>
              <span className="text-[11px] font-bold text-sky-700">
                {lang === 'id' ? 'ID → العربية' : 'العربية → ID'}
              </span>
            </button>
          )}

          {/* Sign out email account */}
          {account?.verified && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                signOutAccount();
              }}
              className="w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
            >
              <UserX className="w-4 h-4 text-slate-500" />
              <span>{t.accountSignOutBtn}</span>
            </button>
          )}

          {/* 4. Keluar */}
          {onExit && (
            <div className="pt-1 border-t border-slate-100">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onExit();
                }}
                className="w-full px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-xs font-bold text-pink-600 hover:bg-pink-50 cursor-pointer transition-colors"
              >
                <LogOut className="w-4 h-4 rtl:rotate-180" />
                <span>{exitLabel || t.leave}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

