import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Columns3,
  Grid,
  HelpCircle,
  Play,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  Connect4BoardVariant,
  Connect4Difficulty,
  Language,
  MatchRoom,
  RoundCount,
  VoiceControlProps,
} from '../types/game.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { Connect4RulesModal } from './Connect4RulesModal.tsx';
import { ProfileMenu } from './ProfileMenu.tsx';

interface Connect4SetupScreenProps {
  match: MatchRoom;
  myId: string;
  onConfig: (cfg: {
    variant?: Connect4BoardVariant;
    difficulty?: Connect4Difficulty;
    rounds?: RoundCount;
  }) => void;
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

export function Connect4SetupScreen({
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
}: Connect4SetupScreenProps) {
  const [rulesOpen, setRulesOpen] = useState(false);

  const p1 = match.players[0];
  const me = match.players.find((p) => p.id === myId) || p1;
  const opponent = match.players.find((p) => p.id !== myId) || match.players[1];
  const currentVariant: Connect4BoardVariant =
    match.connect4State?.variant || 'classic';
  const currentDifficulty: Connect4Difficulty =
    match.connect4State?.difficulty || 'medium';
  const roundOptions: RoundCount[] = [3, 5, 7];

  const myIsRed = me.id === p1.id;
  const oppIsRed = opponent.id === p1.id;

  const variants: Array<{
    id: Connect4BoardVariant;
    title: string;
    badge: string;
    icon: typeof Columns3;
  }> = [
    {
      id: 'classic',
      title: t.connect4VariantClassic,
      badge: '7×6',
      icon: Columns3,
    },
    {
      id: 'wide',
      title: t.connect4VariantWide,
      badge: '8×7',
      icon: Grid,
    },
  ];

  const difficulties: Array<{ id: Connect4Difficulty; label: string }> = [
    { id: 'easy', label: t.buttleDifficultyEasy },
    { id: 'medium', label: t.buttleDifficultyMedium },
    { id: 'hard', label: t.buttleDifficultyHard },
  ];

  const variantLabel =
    currentVariant === 'wide' ? t.connect4VariantWide : t.connect4VariantClassic;

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-display text-xs sm:text-sm font-bold text-slate-700 truncate">
              {t.connect4Title}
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
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 transition-colors cursor-pointer"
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
        {/* Top Live Preview Pair (Matches SetupScreen & XoSetupScreen) */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-2 space-y-1">
            <div className="w-full h-22 sm:h-28 rounded-xl bg-blue-700 border border-blue-800 flex items-center justify-center shadow-inner">
              <div
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full shadow-md border-4 ${
                  myIsRed
                    ? 'bg-red-500 border-red-700 ring-2 ring-red-300/60'
                    : 'bg-yellow-400 border-yellow-600 ring-2 ring-yellow-200/70'
                }`}
              />
            </div>
            <div className="text-center">
              <p
                className={`text-[11px] font-bold truncate ${
                  myIsRed ? 'text-red-600' : 'text-amber-600'
                }`}
              >
                {me.name} ({t.youTag})
              </p>
              <p className="text-xs font-bold text-slate-900 truncate">
                {myIsRed ? t.connect4DiscRed : t.connect4DiscYellow}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-2 space-y-1">
            <div className="w-full h-22 sm:h-28 rounded-xl bg-blue-700 border border-blue-800 flex items-center justify-center shadow-inner">
              <div
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full shadow-md border-4 ${
                  oppIsRed
                    ? 'bg-red-500 border-red-700 ring-2 ring-red-300/60'
                    : 'bg-yellow-400 border-yellow-600 ring-2 ring-yellow-200/70'
                }`}
              />
            </div>
            <div className="text-center">
              <p
                className={`text-[11px] font-bold truncate ${
                  oppIsRed ? 'text-red-600' : 'text-amber-600'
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
                {oppIsRed ? t.connect4DiscRed : t.connect4DiscYellow}
              </p>
            </div>
          </div>
        </section>

        {/* Middle Board Variant + Bot Difficulty Card */}
        <section className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-bold text-slate-800">
              {t.connect4VariantLabel}
            </p>
            <span className="text-xs font-mono-num font-bold text-blue-700">
              {variantLabel}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {variants.map((v) => {
              const Icon = v.icon;
              const active = currentVariant === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playSelectPiece();
                    onConfig({ variant: v.id });
                  }}
                  className={`relative rounded-xl border p-3 flex items-center gap-2.5 transition-all cursor-pointer ${
                    active
                      ? 'border-2 border-blue-600 bg-blue-50'
                      : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-blue-400'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-blue-700 shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1 text-start">
                    <p className="text-xs font-extrabold text-slate-900 truncate">
                      {v.title}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono-num">
                      {v.badge}
                    </p>
                  </div>
                  {active && (
                    <span className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {opponent.isBot && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <span className="text-xs sm:text-sm font-bold text-slate-800 shrink-0">
                {t.buttleBotDifficultyLabel}
              </span>
              <div className="grid grid-cols-3 gap-2 flex-1 max-w-[250px]">
                {difficulties.map((d) => {
                  const active = currentDifficulty === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onConfig({ difficulty: d.id });
                      }}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-2 border-blue-600 bg-blue-50 text-blue-900'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Bottom Rounds + Play Card */}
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
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-bold text-base shadow-sm transition-all cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{t.playNow}</span>
          </button>
        </section>
      </main>

      <Connect4RulesModal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        t={t}
      />
    </div>
  );
}
