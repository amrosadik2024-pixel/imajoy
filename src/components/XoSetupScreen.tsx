import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Grid3X3,
  HelpCircle,
  Infinity as InfinityIcon,
  Play,
  Sparkles,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  Language,
  MatchRoom,
  RoundCount,
  VoiceControlProps,
  XoMode,
} from '../types/game.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { ProfileMenu } from './ProfileMenu.tsx';
import { XoRulesModal } from './XoRulesModal.tsx';

interface XoSetupScreenProps {
  match: MatchRoom;
  myId: string;
  onConfig: (cfg: { mode?: XoMode; rounds?: RoundCount }) => void;
  onStart: () => void;
  onLeaveMatch: () => void;
  muted: boolean;
  onToggleMute: () => void;
  motionEnabled: boolean;
  onToggleMotion: () => void;
  voice: VoiceControlProps;
  lang: Language;
  onToggleLang: () => void;
  t: Translations;
}

export function XoSetupScreen({
  match,
  myId,
  onConfig,
  onStart,
  onLeaveMatch,
  muted,
  onToggleMute,
  motionEnabled,
  onToggleMotion,
  voice,
  lang,
  onToggleLang,
  t,
}: XoSetupScreenProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const p1 = match.players[0];
  const me = match.players.find((p) => p.id === myId) || p1;
  const opponent = match.players.find((p) => p.id !== myId) || match.players[1];
  const currentMode: XoMode = match.xoState?.mode || 'infinite';
  const roundOptions: RoundCount[] = [3, 5, 7];

  const mySymbol = me.id === p1.id ? 'X' : 'O';
  const oppSymbol = opponent.id === p1.id ? 'X' : 'O';

  const modeLabelMap: Record<XoMode, string> = {
    infinite: t.xoModeInfiniteTitle,
    mega: t.xoModeMegaTitle,
    classic: t.xoModeClassicTitle,
  };

  const modes: Array<{
    id: XoMode;
    title: string;
    desc: string;
    icon: typeof InfinityIcon;
    badge: string;
  }> = [
    {
      id: 'infinite',
      title: t.xoModeInfiniteTitle,
      desc: t.xoModeInfiniteDesc,
      icon: InfinityIcon,
      badge: '3×3 ∞',
    },
    {
      id: 'mega',
      title: t.xoModeMegaTitle,
      desc: t.xoModeMegaDesc,
      icon: Grid3X3,
      badge: '5×5',
    },
    {
      id: 'classic',
      title: t.xoModeClassicTitle,
      desc: t.xoModeClassicDesc,
      icon: Sparkles,
      badge: '3×3',
    },
  ];

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-display text-xs sm:text-sm font-bold text-slate-700 truncate">
              XO
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setRulesOpen(true);
              }}
              aria-label={t.cardsRulesBtn}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-purple-50 border border-purple-200 hover:bg-purple-100 text-purple-700 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onLeaveMatch}
              aria-label={t.backToGames}
              className="inline-flex items-center gap-1 px-2.5 h-9 rounded-xl bg-white border border-slate-200 hover:bg-pink-50 hover:border-pink-200 text-xs font-semibold text-slate-700 hover:text-pink-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              <span>{t.backToGames}</span>
            </button>

            <ProfileMenu
              playerName={me.name}
              lang={lang}
              onToggleLang={onToggleLang}
              motionEnabled={motionEnabled}
              onToggleMotion={onToggleMotion}
              muted={muted}
              onToggleMute={onToggleMute}
              voice={voice}
              canUseMic={!opponent.isBot}
              onExit={onLeaveMatch}
              exitLabel={t.backToGames}
              t={t}
            />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-3 sm:px-6 py-3 sm:py-4 flex flex-col justify-between gap-2.5">
        {/* Live Preview Pair (Matches SetupScreen top pair) */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-2 space-y-1">
            <div className="w-full h-22 sm:h-28 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
              <span
                className={`font-display font-black text-5xl sm:text-6xl leading-none ${
                  mySymbol === 'X' ? 'text-emerald-600' : 'text-pink-600'
                }`}
              >
                {mySymbol}
              </span>
            </div>
            <div className="text-center">
              <p
                className={`text-[11px] font-bold truncate ${
                  mySymbol === 'X' ? 'text-emerald-700' : 'text-pink-600'
                }`}
              >
                {me.name} ({t.youTag})
              </p>
              <p className="text-xs font-bold text-slate-900 truncate">
                {modeLabelMap[currentMode]}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-2 space-y-1">
            <div className="w-full h-22 sm:h-28 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
              <span
                className={`font-display font-black text-5xl sm:text-6xl leading-none ${
                  oppSymbol === 'X' ? 'text-emerald-600' : 'text-pink-600'
                }`}
              >
                {oppSymbol}
              </span>
            </div>
            <div className="text-center">
              <p
                className={`text-[11px] font-bold truncate ${
                  oppSymbol === 'X' ? 'text-emerald-700' : 'text-pink-600'
                }`}
              >
                {opponent.isBot ? (
                  <span className="inline-flex items-center gap-1">
                    <span>Bot</span>
                    <BrandLogo />
                  </span>
                ) : (
                  opponent.name
                )}
              </p>
              <p className="text-xs font-bold text-slate-900 truncate">
                {modeLabelMap[currentMode]}
              </p>
            </div>
          </div>
        </section>

        {/* Middle Mode Grid (Matches SetupScreen 3D object picker card) */}
        <section className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-2.5">
          <p className="text-xs sm:text-sm font-bold text-slate-800">
            {t.xoChooseModeLabel}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {modes.map((m) => {
              const Icon = m.icon;
              const active = currentMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playSelectPiece();
                    onConfig({ mode: m.id });
                  }}
                  className={`relative rounded-xl border p-3 flex sm:flex-col items-center sm:text-center gap-2.5 sm:gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'border-2 border-emerald-500 bg-emerald-50'
                      : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-sky-400'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-purple-700 shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1 text-start sm:text-center">
                    <p className="text-xs font-extrabold text-slate-900">
                      {m.title}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono-num">
                      {m.badge}
                    </p>
                  </div>
                  {active && (
                    <span className="sm:absolute sm:top-1.5 sm:end-1.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Bottom Rounds + Play Card (Matches SetupScreen bottom card) */}
        <section className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-bold text-slate-800 shrink-0">
              {t.roundsCountLabel}
            </span>
            <div className="grid grid-cols-3 gap-2 flex-1 max-w-[230px]">
              {roundOptions.map((r) => {
                const active = match.maxRounds === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onConfig({ rounds: r });
                    }}
                    className={`py-2 px-2 rounded-xl border font-mono-num text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-2 border-pink-500 bg-pink-50 text-pink-900'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    {t.roundsUnit(r)}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playRoundWin();
              onStart();
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-base shadow-sm transition-all cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{t.playNow}</span>
          </button>
        </section>
      </main>

      <XoRulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} t={t} />
    </div>
  );
}
