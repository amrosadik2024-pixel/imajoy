import { Download, Smartphone, X, ExternalLink, Copy, Check, CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Translations } from '../i18n/translations.ts';
import { copyTextToClipboard } from '../utils/clipboard.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';

interface AndroidInstallModalProps {
  open: boolean;
  onClose: () => void;
  t: Translations;
  isInstallable: boolean;
  isIOS: boolean;
  hasDownloadedApk: boolean;
  onNativeInstall: () => Promise<boolean>;
  onMarkDownloaded: () => void;
}

export function AndroidInstallModal({
  open,
  onClose,
  t,
  isInstallable,
  isIOS,
  hasDownloadedApk,
  onNativeInstall,
  onMarkDownloaded,
}: AndroidInstallModalProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [showManualHint, setShowManualHint] = useState(false);

  useEffect(() => {
    if (open) {
      setShowManualHint(false);
    }
  }, [open]);

  if (!open) return null;

  const handleCopyUrl = async () => {
    soundEngine.playClick();
    const ok = await copyTextToClipboard(window.location.origin);
    if (ok) {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const handleInstallClick = async () => {
    soundEngine.playClick();
    if (isInstallable) {
      const ok = await onNativeInstall();
      if (ok) {
        onClose();
        return;
      }
    }
    setShowManualHint(true);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55"
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-1.5 flex-wrap">
                <BrandLogo className="text-lg" />
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span>APK</span>
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label={t.close}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          {t.apkModalDesc}
        </p>

        {/* Always visible on ALL phones & browsers */}
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm shadow-sm transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{t.apkDirectInstallBtn}</span>
        </button>

        {showManualHint && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3 text-xs font-medium text-amber-950">
            {t.apkManualPromptNote}
          </div>
        )}

        <div
          className={`border rounded-2xl p-3.5 space-y-1.5 text-xs text-slate-700 transition-colors ${
            showManualHint
              ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-200'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <p className="font-bold text-slate-900">
            {isIOS ? t.apkIosStepsTitle : t.apkChromeStepsTitle}
          </p>
          <p>{isIOS ? t.apkIosStep1 : t.apkChromeStep1}</p>
          <p>{isIOS ? t.apkIosStep2 : t.apkChromeStep2}</p>
        </div>

        <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3.5 space-y-2.5 text-xs text-sky-950">
          <div>
            <p className="font-bold">{t.apkFileNoteTitle}</p>
            <p className="text-sky-800 mt-0.5">{t.apkFileNoteBody}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white border border-sky-200 text-sky-800 font-semibold cursor-pointer whitespace-nowrap"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUrl ? t.linkCopied : t.copyLink}</span>
            </button>
            <a
              href={`https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(
                typeof window !== 'undefined' ? window.location.origin : '',
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onMarkDownloaded()}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold whitespace-nowrap"
            >
              <span>{t.openPwabuilder}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {!hasDownloadedApk && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onMarkDownloaded();
              onClose();
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{t.apkAlreadyInstalledBtn}</span>
          </button>
        )}
      </div>
    </div>
  );
}
