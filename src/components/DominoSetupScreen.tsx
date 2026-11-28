import React, { useState } from 'react';
import { ArrowLeft, Play, HelpCircle, Check } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  MatchRoom,
  Language,
  DominoMode,
  DominoDifficulty,
  DominoTargetScore,
  VoiceControlProps,
} from '../types/game.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { ProfileMenu } from './ProfileMenu.tsx';
import { DominoRulesModal } from './DominoRulesModal.tsx';
import { Domino3DTile } from './Domino3DTile.tsx';
import { soundEngine } from '../utils/sound.ts';

interface DominoSetupScreenProps {
  match: MatchRoom;
  myId: string;
  onConfig: (cfg: {
    mode?: DominoMode;
    difficulty?: DominoDifficulty;
    targetScore?: DominoTargetScore;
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

export const DominoSetupScreen: React.FC<DominoSetupScreenProps> = ({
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
}) => {
  const [rulesOpen, setRulesOpen] = useState(false);

  const dominoState = match.dominoState;
  const currentMode = dominoState?.mode || 'draw';
  const currentDiff = dominoState?.difficulty || 'medium';
  const targetScore = dominoState?.targetScore || 100;

  const me = match.players.find((p) => p.id === myId) || match.players[0];
  const otherPlayers = match.players.filter((p) => p.id !== myId);
  const hasBot = match.players.some((p) => p.isBot);
  const isGroupMatch = match.players.length > 2;
  const orderedPlayers = [me, ...otherPlayers];
  const demoTiles = [
    { id: 'p1-demo', left: 6, right: 6 },
    { id: 'p2-demo', left: 5, right: 4 },
    { id: 'p3-demo', left: 4, right: 3 },
    { id: 'p4-demo', left: 3, right: 2 },
  ];

  const scoreOptions: DominoTargetScore[] = [50, 100, 150];
  const diffOptions: DominoDifficulty[] = ['easy', 'medium', 'hard'];

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col select-none">
      {/* Header - exactly identical to The Square SetupScreen */}
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-display text-xs sm:text-sm font-bold text-slate-700 truncate">
              {t.dominoTitle}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setRulesOpen(true);
              }}
              title={t.dominoRulesTitle}
              className="inline-flex items-center gap-1 px-2.5 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
              <span>{t.cardsRulesBtn}</span>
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
              canUseMic={!isGroupMatch && !hasBot}
              onExit={onLeaveMatch}
              exitLabel={t.backToGames}
              t={t}
            />
          </div>
        </div>
      </header>

      {/* Main setup layout matching The Square */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-3 sm:px-6 py-3 sm:py-4 flex flex-col justify-between gap-3">
        {/* Live 3D Domino Tile Preview Cards */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-4">
          {orderedPlayers.map((pl, idx) => {
            const isSelf = pl.id === me.id;
            const roleColor =
              pl.colorRole === 'pink'
                ? 'text-pink-600'
                : pl.colorRole === 'sky'
                  ? 'text-sky-700'
                  : pl.colorRole === 'amber'
                    ? 'text-amber-700'
                    : 'text-emerald-700';
            const demoTile = demoTiles[idx % demoTiles.length];
            const initialTiles = match.players.length >= 4 ? 5 : 7;

            return (
              <div
                key={pl.id}
                className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2 flex flex-col items-center shadow-xs"
              >
                <div className="w-full h-24 sm:h-28 rounded-xl bg-gradient-to-b from-slate-50 to-[#F4F7F9] border border-slate-100 flex items-center justify-center p-2">
                  <div
                    className={`transform ${
                      idx % 2 === 0 ? '-rotate-6' : 'rotate-6'
                    } hover:rotate-0 transition-transform duration-300`}
                  >
                    <Domino3DTile tile={demoTile} size="md" isPlayable />
                  </div>
                </div>
                <div className="text-center w-full">
                  <p className={`text-[11px] font-bold truncate ${roleColor}`}>
                    {pl.isBot ? (
                      <span className="inline-flex items-center gap-1 justify-center">
                        <span>Bot</span>
                        <BrandLogo />
                      </span>
                    ) : isSelf ? (
                      `${pl.name} (${t.youTag})`
                    ) : (
                      pl.name
                    )}
                  </p>
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {initialTiles} Ubin Awal · {pl.isBot ? t.botBadge : t.readyToPlay}
                  </p>
                </div>
              </div>
            );
          })}
        </section>

        {/* Mode Selector */}
        <section className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-2 shadow-xs">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">
            {t.dominoModeLabel}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onConfig({ mode: 'draw' });
              }}
              className={`p-3 rounded-xl border-2 text-start transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                currentMode === 'draw'
                  ? 'border-emerald-500 bg-emerald-50/50 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-xs sm:text-sm text-slate-900">
                  {t.dominoModeDraw}
                </span>
                {currentMode === 'draw' && (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-slate-500 leading-tight">
                Tarik ubin dari boneyard hingga menemukan yang cocok.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onConfig({ mode: 'block' });
              }}
              className={`p-3 rounded-xl border-2 text-start transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                currentMode === 'block'
                  ? 'border-emerald-500 bg-emerald-50/50 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-xs sm:text-sm text-slate-900">
                  {t.dominoModeBlock}
                </span>
                {currentMode === 'block' && (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-slate-500 leading-tight">
                Tanpa boneyard; langsung lewati giliran jika terkunci.
              </p>
            </button>
          </div>
        </section>

        {/* Target Score Selector */}
        <section className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-2 shadow-xs">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">
            {t.dominoTargetScoreLabel}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {scoreOptions.map((score) => {
              const active = targetScore === score;
              return (
                <button
                  key={score}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onConfig({ targetScore: score });
                  }}
                  className={`h-10 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    active
                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span>{score} Pts</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bot Difficulty (if bot is in match) */}
        {hasBot && (
          <section className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-2 shadow-xs">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">
              {t.buttleBotDifficultyLabel}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {diffOptions.map((diff) => {
                const active = currentDiff === diff;
                const label =
                  diff === 'easy'
                    ? t.buttleDifficultyEasy
                    : diff === 'medium'
                    ? t.buttleDifficultyMedium
                    : t.buttleDifficultyHard;
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onConfig({ difficulty: diff });
                    }}
                    className={`h-9 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      active
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Start Game Action Bar */}
        <section className="pt-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.playRoundWin();
              onStart();
            }}
            className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-base font-bold flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{t.playNow}</span>
          </button>
        </section>
      </main>

      <DominoRulesModal
        isOpen={rulesOpen}
        onClose={() => setRulesOpen(false)}
        t={t}
      />
    </div>
  );
};
