import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  HelpCircle,
  Lock,
  Play,
  Sparkles,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  Language,
  LudoColorId,
  LudoDifficulty,
  MatchRoom,
  VoiceControlProps,
} from '../types/game.ts';
import {
  LUDO_COLORS,
  LUDO_COLOR_THEME,
  getDefaultLudoColors,
} from '../utils/ludoRules.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { LudoRulesModal } from './LudoRulesModal.tsx';
import { ProfileMenu } from './ProfileMenu.tsx';

interface LudoSetupScreenProps {
  match: MatchRoom;
  myId: string;
  onSelectColor: (color: LudoColorId) => void;
  onConfig: (cfg: { difficulty?: LudoDifficulty }) => void;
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

function PawnBadgeSvg({ colorHex }: { colorHex: string }) {
  return (
    <svg viewBox="0 0 36 44" className="w-8 h-9 drop-shadow-xs" aria-hidden="true">
      <circle cx="18" cy="11" r="7.5" fill={colorHex} stroke="#FFFFFF" strokeWidth="2" />
      <path
        d="M11 20 C11 17 25 17 25 20 L28 36 C28 38.5 8 38.5 8 36 Z"
        fill={colorHex}
        stroke="#FFFFFF"
        strokeWidth="2"
      />
      <rect x="7" y="35" width="22" height="5" rx="2.5" fill="#FDE68A" />
    </svg>
  );
}

export function LudoSetupScreen({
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
}: LudoSetupScreenProps) {
  const [rulesOpen, setRulesOpen] = useState(false);

  const ludoState = match.ludoState;
  const me = match.players.find((p) => p.id === myId) || match.players[0];
  const otherPlayers = match.players.filter((p) => p.id !== myId);
  const orderedPlayers = [me, ...otherPlayers];
  const hasBot = match.players.some((p) => p.isBot);
  const isGroupMatch = match.players.length > 2;

  const defaults = getDefaultLudoColors(match.players.length);
  const myLudo = ludoState?.players.find((lp) => lp.id === myId);
  const myColor: LudoColorId = myLudo?.color || defaults[0];
  const difficulty: LudoDifficulty = ludoState?.difficulty || 'medium';

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-display text-xs sm:text-sm font-bold text-slate-700 truncate">
              {t.ludoSetupTitle}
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

      <main className="flex-1 max-w-3xl w-full mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col justify-between gap-3">
        {/* Player Roster Cards */}
        <section
          className={`grid gap-2.5 sm:gap-3 ${
            orderedPlayers.length === 2
              ? 'grid-cols-2'
              : orderedPlayers.length === 3
                ? 'grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          {orderedPlayers.map((pl, idx) => {
            const isSelf = pl.id === me.id;
            const lp = ludoState?.players.find((item) => item.id === pl.id);
            const colorId: LudoColorId = lp?.color || defaults[idx % defaults.length];
            const theme = LUDO_COLOR_THEME[colorId];

            return (
              <div
                key={pl.id}
                className="bg-white border border-slate-200 rounded-2xl p-2.5 space-y-1.5 shadow-2xs"
              >
                <div
                  className="w-full h-16 sm:h-20 rounded-xl border flex items-center justify-center"
                  style={{
                    backgroundColor: theme.lightHex,
                    borderColor: theme.hex + '44',
                  }}
                >
                  <PawnBadgeSvg colorHex={theme.hex} />
                </div>
                <div className="text-center">
                  <p
                    className="text-[11px] font-bold truncate"
                    style={{ color: theme.darkHex }}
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
                    {t.ludoColorNames[colorId]}
                  </p>
                </div>
              </div>
            );
          })}
        </section>

        {/* Color Selector Grid */}
        <section className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-bold text-slate-800">
              {t.ludoChooseColorLabel}
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.ludoHalalBadge}</span>
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {LUDO_COLORS.map((colorId) => {
              const theme = LUDO_COLOR_THEME[colorId];
              const isMine = myColor === colorId;
              const isTaken = match.players.some(
                (p) =>
                  p.id !== myId &&
                  !p.isBot &&
                  ludoState?.players.find((lp) => lp.id === p.id)?.color === colorId,
              );

              return (
                <button
                  key={colorId}
                  type="button"
                  disabled={isTaken}
                  onClick={() => {
                    soundEngine.playSelectPiece();
                    onSelectColor(colorId);
                  }}
                  className={`relative rounded-xl border p-2.5 flex flex-col items-center gap-1.5 transition-all min-h-[76px] ${
                    isMine
                      ? 'border-2 border-emerald-500 bg-emerald-50 cursor-pointer'
                      : isTaken
                        ? 'border-pink-200 bg-pink-50/50 opacity-55 cursor-not-allowed'
                        : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-sky-400 cursor-pointer'
                  }`}
                >
                  <div
                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl shadow-xs border-2 border-white flex items-center justify-center"
                    style={{ backgroundColor: theme.hex }}
                  >
                    <PawnBadgeSvg colorHex="#FFFFFF" />
                  </div>
                  <span className="text-[11px] sm:text-xs font-bold text-slate-800 truncate w-full text-center">
                    {t.ludoColorNames[colorId]}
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

        {/* Bottom Bot Difficulty + Start Button */}
        <section className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-3">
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

      <LudoRulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} t={t} />
    </div>
  );
}
