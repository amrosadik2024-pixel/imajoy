import { useState } from 'react';
import {
  ArrowLeft,
  Castle,
  Check,
  HelpCircle,
  Lock,
  Play,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  ButtleColorId,
  ButtleDifficulty,
  ButtleGridSize,
  Language,
  MatchRoom,
  VoiceControlProps,
} from '../types/game.ts';
import { BUTTLE_COLOR_PALETTE } from '../utils/buttleConfig.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { ButtleRulesModal } from './ButtleRulesModal.tsx';
import { ProfileMenu } from './ProfileMenu.tsx';

interface ButtleSetupScreenProps {
  match: MatchRoom;
  myId: string;
  onSelectColor: (colorId: ButtleColorId) => void;
  onConfig: (cfg: { difficulty?: ButtleDifficulty; gridSize?: ButtleGridSize }) => void;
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

export function ButtleSetupScreen({
  match,
  myId,
  onSelectColor,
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
}: ButtleSetupScreenProps) {
  const [rulesOpen, setRulesOpen] = useState(false);

  const buttleState = match.buttleState;
  const me = match.players.find((p) => p.id === myId) || match.players[0];
  const otherPlayers = match.players.filter((p) => p.id !== myId);
  const orderedPlayers = [me, ...otherPlayers];
  const hasBot = match.players.some((p) => p.isBot);
  const isGroupMatch = match.players.length > 2;

  const myButtle = buttleState?.players.find((p) => p.id === myId);
  const myColorId = myButtle?.colorId || 'emerald';
  const difficulty: ButtleDifficulty = buttleState?.difficulty || 'medium';
  const gridSize: ButtleGridSize = buttleState?.gridSize || 6;
  const gridSizes: ButtleGridSize[] = [6, 7, 8];

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-display text-xs sm:text-sm font-bold text-slate-700 truncate">
              IMAJOY Buttle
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
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-700 transition-colors cursor-pointer"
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
              canUseMic={!isGroupMatch && !hasBot}
              onExit={onLeaveMatch}
              exitLabel={t.backToGames}
              t={t}
            />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-3 sm:px-6 py-3 sm:py-4 flex flex-col justify-between gap-2.5">
        {/* Live Preview Castles */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-4">
          {orderedPlayers.map((pl, idx) => {
            const isSelf = pl.id === me.id;
            const plButtle = buttleState?.players.find((bp) => bp.id === pl.id);
            const fallbackColors: ButtleColorId[] = ['emerald', 'pink', 'sky', 'yellow'];
            const colorId = plButtle?.colorId || fallbackColors[idx % fallbackColors.length];
            const colorHex =
              plButtle?.colorHex ||
              BUTTLE_COLOR_PALETTE.find((c) => c.id === colorId)?.hex ||
              '#10B981';

            return (
              <div
                key={pl.id}
                className="bg-white border border-slate-200 rounded-2xl p-2 space-y-1"
              >
                <div className="w-full h-22 sm:h-28 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                  <div
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-white shadow-sm"
                    style={{ backgroundColor: colorHex }}
                  >
                    <Castle className="w-7 h-7 sm:w-8 sm:h-8" />
                  </div>
                </div>
                <div className="text-center">
                  <p
                    className="text-[11px] font-bold truncate"
                    style={{ color: colorHex }}
                  >
                    {pl.isBot ? (
                      <span className="inline-flex items-center gap-1">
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
                    {t.buttleColorNames[colorId]}
                  </p>
                </div>
              </div>
            );
          })}
        </section>

        {/* Color Picker Grid (Matches SetupScreen 3D object picker grid) */}
        <section className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-bold text-slate-800">
              {t.buttleChooseColorLabel}
            </p>
            <span className="text-[11px] font-bold text-emerald-700">
              {isGroupMatch
                ? match.players.length === 3
                  ? t.buttleMode3pLabel
                  : `${match.players.length} Pemain`
                : t.buttleImajoyColorsBadge}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
            {BUTTLE_COLOR_PALETTE.map((c) => {
              const isMine = myColorId === c.id;
              const isTaken = match.players.some(
                (p) =>
                  p.id !== myId &&
                  !p.isBot &&
                  buttleState?.players.find((bp) => bp.id === p.id)?.colorId === c.id,
              );

              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={isTaken}
                  onClick={() => {
                    soundEngine.playSelectPiece();
                    onSelectColor(c.id);
                  }}
                  className={`relative rounded-xl border p-2 flex flex-col items-center gap-1 transition-all min-h-[68px] ${
                    isMine
                      ? 'border-2 border-emerald-500 bg-emerald-50 cursor-pointer'
                      : isTaken
                        ? 'border-pink-200 bg-pink-50/50 opacity-55 cursor-not-allowed'
                        : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-sky-400 cursor-pointer'
                  }`}
                >
                  <div
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl shadow-xs border-2 border-white flex items-center justify-center text-white"
                    style={{ backgroundColor: c.hex }}
                  >
                    <Castle className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <span className="text-[10px] sm:text-xs font-semibold text-slate-800 truncate w-full text-center">
                    {t.buttleColorNames[c.id]}
                  </span>

                  {isMine && (
                    <span className="absolute top-1 end-1 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                  {isTaken && (
                    <span className="absolute top-1 end-1 w-4 h-4 rounded-full bg-pink-500 text-white flex items-center justify-center">
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Bottom Config + Play Card (Matches SetupScreen bottom card, 2 players only) */}
        <section className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-bold text-slate-800 shrink-0">
              {t.boardSize}
            </span>
            <div className="grid grid-cols-3 gap-2 flex-1 max-w-[230px]">
              {gridSizes.map((size) => {
                const active = gridSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onConfig({ gridSize: size });
                    }}
                    className={`py-2 px-2 rounded-xl border font-mono-num text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      active
                        ? 'border-2 border-sky-600 bg-sky-50 text-sky-900'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    {size}×{size}
                  </button>
                );
              })}
            </div>
          </div>

          {hasBot && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-slate-800 shrink-0">
                {t.buttleBotDifficultyLabel}
              </span>
              <div className="grid grid-cols-3 gap-2 flex-1 max-w-[230px]">
                {(
                  [
                    { id: 'easy', label: t.buttleDifficultyEasy },
                    { id: 'medium', label: t.buttleDifficultyMedium },
                    { id: 'hard', label: t.buttleDifficultyHard },
                  ] as const
                ).map((d) => {
                  const active = difficulty === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onConfig({ difficulty: d.id });
                      }}
                      className={`py-2 px-2 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-2 border-sky-600 bg-sky-50 text-sky-900'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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

      <ButtleRulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} t={t} />
    </div>
  );
}
