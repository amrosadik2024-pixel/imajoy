import { useState } from 'react';
import { ArrowLeft, Check, HelpCircle, Play, Swords } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  KingdomWarColorId,
  KingdomWarDifficulty,
  Language,
  MatchRoom,
  VoiceControlProps,
} from '../types/game.ts';
import {
  KINGDOM_COLORS,
  KINGDOM_COLOR_THEME,
} from '../utils/kingdomWarRules.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { KingdomWarRulesModal } from './KingdomWarRulesModal.tsx';
import { ProfileMenu } from './ProfileMenu.tsx';

interface KingdomWarSetupScreenProps {
  match: MatchRoom;
  myId: string;
  onSelectColor: (color: KingdomWarColorId) => void;
  onUpdateConfig: (cfg: { difficulty: KingdomWarDifficulty }) => void;
  onStartGame: () => void;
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

export function KingdomWarSetupScreen({
  match,
  myId,
  onSelectColor,
  onUpdateConfig,
  onStartGame,
  onLeaveMatch,
  muted,
  onToggleMute,
  motionEnabled,
  onToggleMotion,
  voice,
  lang,
  onToggleLang,
  t,
}: KingdomWarSetupScreenProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const kw = match.kingdomWarState;
  if (!kw) return null;

  const me = kw.players.find((p) => p.id === myId) || kw.players[0];
  const hasBot = kw.players.some((p) => p.isBot);

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="text-lg shrink-0" />
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="text-xs sm:text-sm font-bold text-slate-800 truncate">
              {t.kingdomSetupTitle}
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
              canUseMic={kw.players.length === 2 && !hasBot}
              onExit={onLeaveMatch}
              exitLabel={t.backToGames}
              t={t}
            />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-6 flex flex-col justify-center gap-5">
        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Swords className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                {t.kingdomTitle}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                {kw.players.length} {t.playerCol} · 200 {t.kingdomRialLabel}
              </p>
            </div>
          </div>

          {/* Player Color Pickers */}
          <div className="space-y-3">
            <p className="text-xs font-bold text-slate-700">
              {t.kingdomChooseColorLabel}
            </p>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {KINGDOM_COLORS.map((colorId) => {
                const theme = KINGDOM_COLOR_THEME[colorId];
                const takenBy = kw.players.find((p) => p.color === colorId);
                const isMine = takenBy?.id === myId;
                const takenByOther = Boolean(takenBy && !isMine);

                return (
                  <button
                    key={colorId}
                    type="button"
                    disabled={takenByOther}
                    onClick={() => {
                      if (!takenByOther) {
                        soundEngine.playClick();
                        onSelectColor(colorId);
                      }
                    }}
                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border-2 transition-all ${
                      isMine
                        ? 'bg-slate-50 shadow-xs scale-[1.03] cursor-default'
                        : takenByOther
                          ? 'bg-slate-50 border-slate-200 opacity-45 cursor-not-allowed'
                          : 'bg-white border-slate-200 hover:border-slate-400 cursor-pointer'
                    }`}
                    style={{
                      borderColor: isMine ? theme.hex : undefined,
                    }}
                  >
                    <span
                      className="w-8 h-8 rounded-xl shadow-xs flex items-center justify-center text-white"
                      style={{ backgroundColor: theme.hex }}
                    >
                      {isMine && <Check className="w-4 h-4 stroke-[3]" />}
                    </span>
                    <span className="text-[11px] font-bold text-slate-800 truncate max-w-full">
                      {t.kingdomColorNames[colorId]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Assigned Kingdom Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {kw.players.map((pl) => {
              const theme = KINGDOM_COLOR_THEME[pl.color];
              const isSelf = pl.id === myId;
              return (
                <div
                  key={pl.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-4 h-4 rounded-full shrink-0 border border-white shadow-2xs"
                      style={{ backgroundColor: theme.hex }}
                    />
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {pl.name}
                      {isSelf ? ` (${t.youTag})` : ''}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-600 shrink-0">
                    {t.kingdomColorNames[pl.color]}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Bot Difficulty when playing with Bot */}
          {hasBot && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">
                {t.buttleBotDifficultyLabel}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['easy', 'medium', 'hard'] as KingdomWarDifficulty[]).map(
                  (diff) => {
                    const active = kw.difficulty === diff;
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
                          onUpdateConfig({ difficulty: diff });
                        }}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  },
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              soundEngine.playKingdomHorn();
              onStartGame();
            }}
            className="w-full py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display text-base font-extrabold shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{t.kingdomStartBtn}</span>
          </button>
        </div>
      </main>

      <KingdomWarRulesModal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        t={t}
      />
    </div>
  );
}
