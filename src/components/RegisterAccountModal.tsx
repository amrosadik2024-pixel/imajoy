import { useEffect, useState } from 'react';
import {
  CloudCog,
  Crown,
  Mail,
  UserCheck,
  X,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type { UserAccountSummary } from '../types/game.ts';
import { signInWithGoogleEmailPicker } from '../utils/firebaseAuth.ts';

interface RegisterAccountModalProps {
  open: boolean;
  initialName: string;
  onClose: () => void;
  onVerifyToken?: (token: string) => Promise<void>;
  onGoogleAuthenticated: (
    account: UserAccountSummary,
    restoredBackup: boolean,
  ) => void;
  t: Translations;
}

export function RegisterAccountModal({
  open,
  initialName,
  onClose,
  onGoogleAuthenticated,
  t,
}: RegisterAccountModalProps) {
  const [name, setName] = useState(initialName);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(initialName);
      setError('');
      setGoogleLoading(false);
    }
  }, [open, initialName]);

  if (!open) return null;

  const handleGooglePick = async () => {
    setError('');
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
        if (data.code === 'BLOCKED') {
          setError(t.registerBlockedError);
        } else {
          setError(t.googleAuthFailedError);
        }
        return;
      }
      onGoogleAuthenticated(
        data.account as UserAccountSummary,
        Boolean(data.restoredBackup),
      );
      onClose();
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        setError(t.googlePopupBlockedError);
      } else if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        setError('');
      } else {
        setError(t.googleAuthFailedError);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-account-title"
    >
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
              <Mail className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2
                id="register-account-title"
                className="text-base font-bold text-slate-900"
              >
                {t.registerAccountTitle}
              </h2>
              <p className="text-xs text-slate-500">
                {t.registerAccountSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-start gap-2 text-xs text-slate-700">
              <UserCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{t.registerBenefitAutoName}</span>
            </div>
            <div className="flex items-start gap-2 text-xs text-slate-700">
              <Crown className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>{t.registerBenefitPlusPlan}</span>
            </div>
            <div className="flex items-start gap-2 text-xs text-slate-700">
              <CloudCog className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <span>{t.registerBenefitBackup}</span>
            </div>
          </div>

          {/* Player's Name Field ABOVE the Email Button */}
          <div className="space-y-1.5">
            <label
              htmlFor="reg-account-name"
              className="block text-xs font-semibold text-slate-700"
            >
              {t.accountNameLabel}
            </label>
            <input
              id="reg-account-name"
              type="text"
              maxLength={28}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder={t.accountNamePlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
            />
          </div>

          {/* Single Google Email Button for Registering New or Signing In */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={googleLoading}
              onClick={() => void handleGooglePick()}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-300 hover:border-sky-400 text-slate-800 text-sm font-bold shadow-xs transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 48 48"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>
                {googleLoading ? t.googleConnectingBtn : t.googleContinueBtn}
              </span>
            </button>
            <p className="text-[11px] text-slate-500 text-center leading-relaxed">
              {t.googleNoCodeHint}
            </p>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-pink-50 border border-pink-200 text-xs font-semibold text-pink-700 leading-relaxed">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
