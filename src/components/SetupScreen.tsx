import { ArrowLeft, Check, Lock, Play } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import { ThreeTurntable } from '../three/ThreeTurntable.tsx';
import {
  OBJECTS_3D,
  type BoardSize,
  type Language,
  type MatchRoom,
  type RoundCount,
  type VoiceControlProps,
} from '../types/game.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { ProfileMenu } from './ProfileMenu.tsx';

interface SetupScreenProps {
  match: MatchRoom;
  myId: string;
  snapshots: Record<string, string>;
  onSelectObject: (objectId: string) => void;
  onSelectSize: (size: BoardSize) => void;
  onSelectRounds: (rounds: RoundCount) => void;
  onStartPlay: () => void;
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

export function SetupScreen({
  match,
  myId,
  snapshots,
  onSelectObject,
  onSelectSize,
  onSelectRounds,
  onStartPlay,
  onLeaveMatch,
  muted,
  onToggleMute,
  motionEnabled,
  onToggleMotion,
  voice,
  lang,
  onToggleLang,
  t,
}: SetupScreenProps) {
  const me = match.players.find((p) => p.id === myId) || match.players[0];
  const opponent = match.players.find((p) => p.id !== myId) || match.players[1];
  const bothReady = Boolean(me.selectedObjectId && opponent.selectedObjectId);

  const getObjLabel = (id: string | null) =>
    id ? t.objectNames[id] || id : null;

  const myObjName = getObjLabel(me.selectedObjectId);
  const oppObjName = getObjLabel(opponent.selectedObjectId);

  const sizes: BoardSize[] = [3, 5, 7];
  const roundOptions: RoundCount[] = [3, 5, 7];

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-display text-xs sm:text-sm font-bold text-slate-700 truncate">
              The Square
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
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
        {/* Live 3D Preview Pair */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-2 space-y-1">
            <ThreeTurntable
              objectId={me.selectedObjectId}
              accentHex={me.colorRole === 'green' ? '#10B981' : '#EC4899'}
              sizeClass="w-full h-22 sm:h-28"
              emptyText={t.chooseObject}
            />
            <div className="text-center">
              <p
                className={`text-[11px] font-bold truncate ${
                  me.colorRole === 'green' ? 'text-emerald-700' : 'text-pink-600'
                }`}
              >
                {me.name} ({t.youTag})
              </p>
              <p className="text-xs font-bold text-slate-900 truncate">
                {myObjName || t.chooseObject}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-2 space-y-1">
            <ThreeTurntable
              objectId={opponent.selectedObjectId}
              accentHex={opponent.colorRole === 'green' ? '#10B981' : '#EC4899'}
              sizeClass="w-full h-22 sm:h-28"
              emptyText={t.choosing}
            />
            <div className="text-center">
              <p
                className={`text-[11px] font-bold truncate ${
                  opponent.colorRole === 'green' ? 'text-emerald-700' : 'text-pink-600'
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
                {oppObjName || t.choosing}
              </p>
            </div>
          </div>
        </section>

        {/* 10 3D Objects Grid */}
        <section className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-2">
          <p className="text-xs sm:text-sm font-bold text-slate-800">
            {t.pickOne3D}
          </p>

          <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
            {OBJECTS_3D.map((obj) => {
              const isMine = me.selectedObjectId === obj.id;
              const isTaken = opponent.selectedObjectId === obj.id;
              const snap = snapshots[obj.id];
              const label = t.objectNames[obj.id] || obj.name;

              return (
                <button
                  key={obj.id}
                  type="button"
                  disabled={isTaken}
                  onClick={() => onSelectObject(obj.id)}
                  className={`relative rounded-xl border p-1.5 sm:p-2 flex flex-col items-center gap-1 transition-all min-h-[64px] ${
                    isMine
                      ? 'border-2 border-emerald-500 bg-emerald-50 cursor-pointer'
                      : isTaken
                        ? 'border-pink-200 bg-pink-50/50 opacity-55 cursor-not-allowed'
                        : 'border-slate-200 bg-slate-50/70 hover:bg-white hover:border-sky-400 cursor-pointer'
                  }`}
                >
                  <div className="w-9 h-9 sm:w-12 sm:h-12 flex items-center justify-center">
                    {snap ? (
                      <img
                        src={snap}
                        alt={label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div
                        className="w-7 h-7 rounded-lg"
                        style={{ backgroundColor: obj.accentHex }}
                      />
                    )}
                  </div>
                  <span className="text-[10px] sm:text-xs font-semibold text-slate-800 truncate w-full text-center">
                    {label}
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

        {/* Board Size + Rounds (3, 5, 7) + Play */}
        <section className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-bold text-slate-800 shrink-0">
              {t.boardSize}
            </span>
            <div className="grid grid-cols-3 gap-2 flex-1 max-w-[230px]">
              {sizes.map((size) => {
                const active = match.boardSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => onSelectSize(size)}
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
                    onClick={() => onSelectRounds(r)}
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
            disabled={!bothReady}
            onClick={onStartPlay}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-display font-bold text-base shadow-sm transition-all cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{bothReady ? t.playNow : t.waitingObjects}</span>
          </button>
        </section>
      </main>
    </div>
  );
}
