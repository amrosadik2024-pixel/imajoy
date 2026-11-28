import { useEffect, useState } from 'react';
import { Sparkles, Swords, ShieldCheck, ArrowRight, X, Crown, User } from 'lucide-react';
import type { MatchRoom, Language } from '../types/game.ts';
import type { Translations } from '../i18n/translations.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { soundEngine } from '../utils/sound.ts';

interface MatchFoundScreenProps {
  match: MatchRoom;
  myId: string;
  onStartMatch: () => void;
  onLeaveMatch: () => void;
  lang: Language;
  t: Translations;
}

export function MatchFoundScreen({
  match,
  myId,
  onStartMatch,
  onLeaveMatch,
  lang,
  t,
}: MatchFoundScreenProps) {
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    soundEngine.playRoundWin();
    const timer = setTimeout(() => setPulse(true), 150);
    return () => clearTimeout(timer);
  }, []);

  const me = match.players.find((p) => p.id === myId) || match.players[0];
  const opponent = match.players.find((p) => p.id !== myId) || match.players[1] || match.players[0];

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-slate-900 via-sky-950 to-emerald-950 flex flex-col justify-between p-4 sm:p-8 text-white relative overflow-hidden select-none">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-sky-500/20 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none animate-pulse delay-700" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between max-w-2xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <BrandLogo className="text-xl" />
          <span className="text-slate-400">·</span>
          <span className="text-xs font-semibold text-emerald-400 tracking-wide uppercase">
            Matchmaking 1v1
          </span>
        </div>

        <button
          type="button"
          onClick={onLeaveMatch}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-slate-300 hover:text-white transition-all cursor-pointer backdrop-blur-md"
        >
          <X className="w-3.5 h-3.5" />
          <span>{t.cancelLabel}</span>
        </button>
      </header>

      {/* Center Match Banner Card */}
      <div className="relative z-10 max-w-xl mx-auto w-full my-auto py-6">
        <div
          className={`transition-all duration-700 transform ${
            pulse ? 'scale-100 opacity-100 translate-y-0' : 'scale-90 opacity-0 translate-y-4'
          }`}
        >
          {/* Header Title */}
          <div className="text-center space-y-2 mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold tracking-wide shadow-lg shadow-emerald-500/10 animate-bounce">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>{t.matchFoundTitle}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-white tracking-tight drop-shadow-md">
              {t.matchFoundSub}
            </h1>
          </div>

          {/* VS Matchup Card */}
          <div className="bg-slate-900/80 border border-white/15 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6 relative">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              {/* Player 1 (You) */}
              <div className="flex flex-col items-center text-center p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-emerald-500/40 transition-all shadow-inner group">
                <div className="relative mb-3">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-emerald-600 to-sky-500 flex items-center justify-center font-display font-black text-2xl sm:text-3xl text-white shadow-lg ring-4 ring-emerald-400/30">
                    {me.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-md bg-emerald-500 text-slate-950 font-bold text-[10px] tracking-wider uppercase shadow-md">
                    {t.youTag}
                  </span>
                </div>
                <h3 className="font-display font-bold text-lg text-white truncate max-w-[180px]">
                  {me.name}
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 mt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t.accountVerifiedBadge}</span>
                </span>
              </div>

              {/* VS Emblem Badge in between */}
              <div className="hidden sm:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-slate-950 border-2 border-pink-500/80 items-center justify-center shadow-xl shadow-pink-500/30 z-20 group">
                <div className="w-full h-full rounded-full flex items-center justify-center bg-gradient-to-br from-pink-600 to-rose-700 animate-pulse">
                  <Swords className="w-6 h-6 text-white rotate-45" />
                </div>
              </div>

              {/* Player 2 (Opponent) */}
              <div className="flex flex-col items-center text-center p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-sky-500/40 transition-all shadow-inner group">
                <div className="relative mb-3">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-pink-600 to-purple-600 flex items-center justify-center font-display font-black text-2xl sm:text-3xl text-white shadow-lg ring-4 ring-pink-400/30">
                    {opponent.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-md bg-sky-400 text-slate-950 font-bold text-[10px] tracking-wider uppercase shadow-md">
                    1v1
                  </span>
                </div>
                <h3 className="font-display font-bold text-lg text-white truncate max-w-[180px]">
                  {opponent.name}
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 mt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                  <span>{t.accountVerifiedBadge}</span>
                </span>
              </div>
            </div>

            {/* Action Button: Start Playing */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playRoundWin();
                  onStartMatch();
                }}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 hover:from-emerald-400 hover:to-sky-400 text-slate-950 font-display font-black text-base sm:text-lg tracking-wide transition-all shadow-xl shadow-emerald-500/25 hover:shadow-emerald-500/40 cursor-pointer flex items-center justify-center gap-3 transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <span>{t.matchStartBtn}</span>
                <ArrowRight className="w-5 h-5 rtl:rotate-180" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <footer className="relative z-10 text-center text-xs text-slate-400 py-2">
        <p>IMAJOY · Multi-Game Platform</p>
      </footer>
    </div>
  );
}
