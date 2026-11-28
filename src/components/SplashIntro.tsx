import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';
import wallpaperSrc from '../assets/images/imajoy_intro_wallpaper_1795860283294.jpg';

interface SplashIntroProps {
  onDone: () => void;
}

type SplashPhase = 'logo' | 'wallpaper' | 'emotions' | 'exiting';

const EMOTION_BUBBLES = [
  { emoji: '💖', left: '12%', delay: '0ms' },
  { emoji: '🥳', left: '24%', delay: '90ms' },
  { emoji: '🎮', left: '37%', delay: '160ms' },
  { emoji: '✨', left: '50%', delay: '60ms' },
  { emoji: '🚗', left: '63%', delay: '190ms' },
  { emoji: '😍', left: '76%', delay: '120ms' },
  { emoji: '🏆', left: '88%', delay: '220ms' },
];

export function SplashIntro({ onDone }: SplashIntroProps) {
  const [phase, setPhase] = useState<SplashPhase>('logo');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const tWallpaper = setTimeout(() => setPhase('wallpaper'), 1050);
    const tEmotions = setTimeout(() => setPhase('emotions'), 3300);
    const tExit = setTimeout(() => setPhase('exiting'), 4600);
    const tDone = setTimeout(() => onDone(), 5050);

    return () => {
      clearTimeout(tWallpaper);
      clearTimeout(tEmotions);
      clearTimeout(tExit);
      clearTimeout(tDone);
    };
  }, [onDone]);

  const handleSkip = () => {
    setPhase('exiting');
    setTimeout(onDone, 220);
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden select-none transition-opacity duration-400 ${
        phase === 'exiting' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Stage 1: Square Logo Appears First */}
      {phase === 'logo' && (
        <div className="absolute inset-0 bg-[#F4F7F9] flex flex-col items-center justify-center p-6">
          <div className="animate-splash-logo flex flex-col items-center gap-4">
            <svg
              width="124"
              height="124"
              viewBox="0 0 512 512"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="IMAJOY"
              className="drop-shadow-xl"
            >
              <rect width="512" height="512" rx="112" fill="#0F172A" />
              <rect x="96" y="96" width="144" height="144" rx="34" fill="#10B981" />
              <rect x="272" y="96" width="144" height="144" rx="34" fill="#0EA5E9" />
              <rect x="96" y="272" width="144" height="144" rx="34" fill="#EC4899" />
              <rect x="272" y="272" width="144" height="144" rx="34" fill="#F8FAFC" />
            </svg>
          </div>
        </div>
      )}

      {/* Stage 2 & 3: Colorful Wallpaper + 3-Language Credits + Bottom Message & Emotions */}
      {phase !== 'logo' && (
        <>
          {/* Wallpaper Image with Fallback Gradient */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-emerald-100 via-white to-pink-100"
          >
            {!imgFailed && (
              <img
                src={wallpaperSrc}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover animate-splash-up"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-white/75 via-white/82 to-white/90 backdrop-blur-[2px]" />
          </div>

          {/* Top Bar: Subtle Square Emblem + Quick Continue */}
          <div className="relative z-10 w-full max-w-4xl mx-auto px-5 pt-5 flex items-center justify-between">
            <svg
              width="34"
              height="34"
              viewBox="0 0 512 512"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="drop-shadow-xs"
            >
              <rect width="512" height="512" rx="112" fill="#0F172A" />
              <rect x="96" y="96" width="144" height="144" rx="34" fill="#10B981" />
              <rect x="272" y="96" width="144" height="144" rx="34" fill="#0EA5E9" />
              <rect x="96" y="272" width="144" height="144" rx="34" fill="#EC4899" />
              <rect x="272" y="272" width="144" height="144" rx="34" fill="#F8FAFC" />
            </svg>

            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white border border-slate-200 text-xs font-bold text-slate-700 shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Lanjut · دخول</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </div>

          {/* Centerpiece: IMAJOY + MADE BY AMR ALSHEHARI in Arabic First, Indo Second, English Last */}
          <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
            <div className="animate-splash-up max-w-xl w-full space-y-6">
              <div className="space-y-2">
                <h1 className="text-5xl sm:text-6xl tracking-tight drop-shadow-xs">
                  <BrandLogo />
                </h1>
                <div className="mx-auto w-24 h-1.5 rounded-full bg-gradient-to-r from-emerald-500 via-sky-500 to-pink-500" />
              </div>

              <div className="space-y-3 py-2">
                {/* 1. Arabic First */}
                <p
                  dir="rtl"
                  className="text-xl sm:text-2xl font-extrabold text-emerald-700 tracking-tight"
                >
                  صُنع بواسطة عمرو الشهاري
                </p>

                {/* 2. Indonesian Second */}
                <p
                  dir="ltr"
                  className="text-lg sm:text-xl font-bold text-sky-700 tracking-tight"
                >
                  Dibuat oleh Amr Alshehari
                </p>

                {/* 3. English Last */}
                <p
                  dir="ltr"
                  className="text-base sm:text-lg font-bold text-pink-600 tracking-wide uppercase"
                >
                  Made by Amr Alshehari
                </p>
              </div>
            </div>
          </main>

          {/* Bottom of Page: Enjoy playing with your pasangan and friends + Emotions before disappearing */}
          <footer className="relative z-10 w-full px-5 pb-8 pt-4 text-center">
            {phase === 'emotions' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-16 h-28 overflow-hidden"
              >
                {EMOTION_BUBBLES.map((item, idx) => (
                  <span
                    key={idx}
                    style={{
                      left: item.left,
                      animationDelay: item.delay,
                    }}
                    className="absolute bottom-2 text-2xl sm:text-3xl animate-emotion-float"
                  >
                    {item.emoji}
                  </span>
                ))}
              </div>
            )}

            <div className="relative inline-flex flex-col items-center gap-1.5 px-5 py-3 rounded-2xl bg-white/85 border border-slate-200/90 shadow-sm">
              <p className="text-sm sm:text-base font-bold bg-gradient-to-r from-emerald-600 via-sky-600 to-pink-600 bg-clip-text text-transparent">
                Enjoy playing with your pasangan and friends
              </p>
              <div className="flex items-center justify-center gap-2 text-lg sm:text-xl" aria-hidden="true">
                <span>💖</span>
                <span>🎮</span>
                <span>🥳</span>
                <span>✨</span>
                <span>🏆</span>
              </div>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}
