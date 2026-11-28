import { useEffect, useState, type FormEvent } from 'react';
import {
  Users,
  ArrowRight,
  Download,
  Languages,
  Volume2,
  VolumeX,
  CheckCircle2,
  Mail,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type { Language, UserAccountSummary } from '../types/game.ts';
import {
  signInWithGoogleEmailPicker,
  signOutFirebaseClient,
} from '../utils/firebaseAuth.ts';
import { BrandLogo } from './BrandLogo.tsx';

interface EntryScreenProps {
  initialName: string;
  verifiedAccountEmail?: string | null;
  onJoin: (name: string) => void;
  onGoogleLogin: (
    account: UserAccountSummary,
    restoredBackup: boolean,
  ) => void;
  onOpenInstallModal: () => void;
  isInstalled: boolean;
  muted: boolean;
  onToggleMute: () => void;
  connected: boolean;
  lang: Language;
  onToggleLang: () => void;
  t: Translations;
}

export function EntryScreen({
  initialName,
  verifiedAccountEmail,
  onJoin,
  onGoogleLogin,
  onOpenInstallModal,
  isInstalled,
  muted,
  onToggleMute,
  connected,
  lang,
  onToggleLang,
  t,
}: EntryScreenProps) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (initialName && !name.trim()) {
      setName(initialName);
    }
  }, [initialName, name]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t.enterNameError);
      return;
    }
    setError('');
    onJoin(trimmed);
  };

  const handleSelectEmail = async () => {
    setEmailError('');
    setGoogleLoading(true);
    try {
      const { idToken, displayName } = await signInWithGoogleEmailPicker();
      const chosenName = name.trim() || displayName;
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'IMAJOY',
        },
        body: JSON.stringify({ idToken, name: chosenName, mode: 'register' }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.account) {
        await signOutFirebaseClient();
        if (data.code === 'BLOCKED') {
          setEmailError(t.registerBlockedError);
        } else {
          setEmailError(t.googleAuthFailedError);
        }
        return;
      }
      onGoogleLogin(
        data.account as UserAccountSummary,
        Boolean(data.restoredBackup),
      );
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        setEmailError(t.googlePopupBlockedError);
      } else if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        setEmailError('');
      } else {
        setEmailError(t.googleAuthFailedError);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between bg-[#F4F7F9] relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 rounded-full bg-emerald-200/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-20 w-72 h-72 rounded-full bg-sky-200/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-pink-200/35 blur-3xl"
      />

      <header className="relative z-10 w-full max-w-4xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
          <svg
            width="30"
            height="30"
            viewBox="0 0 36 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <rect width="36" height="36" rx="10" fill="#0F172A" />
            <rect x="7" y="7" width="9" height="9" rx="2.5" fill="#10B981" />
            <rect x="20" y="7" width="9" height="9" rx="2.5" fill="#0EA5E9" />
            <rect x="7" y="20" width="9" height="9" rx="2.5" fill="#EC4899" />
            <rect x="20" y="20" width="9" height="9" rx="2.5" fill="#F8FAFC" />
          </svg>
          <BrandLogo className="text-lg" />
        </div>

        <div className="flex items-center gap-1.5">
          {!isInstalled && (
            <button
              type="button"
              onClick={onOpenInstallModal}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.installApkBtn}</span>
              <span className="sm:hidden">APK</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleLang}
            title={t.languageLabel}
            aria-label={t.languageLabel}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5 text-sky-600" />
            <span className="hidden sm:inline">{lang === 'id' ? 'العربية' : 'Indonesia'}</span>
            <span className="sm:hidden">{lang === 'id' ? 'AR' : 'ID'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={t.soundLabel}
            aria-label={muted ? `${t.soundLabel}: ${t.offState}` : `${t.soundLabel}: ${t.onState}`}
            aria-pressed={!muted}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors shrink-0 cursor-pointer ${
              muted
                ? 'bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-600'
                : 'bg-white border-slate-200 text-emerald-600 hover:bg-emerald-50'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-4">
        <div className="w-full max-w-md space-y-5">
          <div className="text-center space-y-2">
            <h1>
              <BrandLogo className="text-4xl sm:text-5xl" />
            </h1>
            <p className="text-sm sm:text-base text-slate-600">{t.tagline}</p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
          >
            <div className="space-y-1.5">
              {verifiedAccountEmail && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="truncate">{t.accountAutoNameNote}</div>
                    <div className="text-[11px] text-emerald-700 truncate" dir="ltr">
                      {verifiedAccountEmail}
                    </div>
                  </div>
                </div>
              )}
              <label
                htmlFor="player-name-input"
                className="block text-sm font-semibold text-slate-800"
              >
                {t.enterNameLabel}
              </label>
              <input
                id="player-name-input"
                type="text"
                maxLength={28}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder={t.enterNamePlaceholder}
                autoFocus
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-400 text-base font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
              />
              {error && (
                <p className="text-xs font-medium text-pink-600">{error}</p>
              )}
            </div>

            {/* Optional Email Sign-In (Registered Emails Only) under Player Name */}
            <div className="pt-1 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">
                  {t.entrySelectEmailLabel}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                {t.entrySelectEmailSub}
              </p>
              <button
                type="button"
                disabled={googleLoading || !connected}
                onClick={() => void handleSelectEmail()}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-300 hover:border-sky-400 text-slate-800 text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Mail className="w-4 h-4 text-sky-600 shrink-0" />
                <span>
                  {googleLoading ? t.entryEmailCheckingBtn : t.entrySelectEmailBtn}
                </span>
              </button>
              {emailError && (
                <p className="text-xs font-semibold text-pink-600 leading-relaxed">
                  {emailError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={!connected || googleLoading}
              className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-semibold text-base shadow-sm transition-all cursor-pointer whitespace-nowrap"
            >
              <Users className="w-5 h-5" />
              <span>{connected ? t.enterButton : t.connecting}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </form>
        </div>
      </main>

      <div className="h-4" />
    </div>
  );
}
