import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Bot,
  Crown,
  Headphones,
  HelpCircle,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  VolumeX,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type { MatchRoom, VoiceControlProps } from '../types/game.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { XoRulesModal } from './XoRulesModal.tsx';

interface XoBoardProps {
  match: MatchRoom;
  myId: string;
  onMove: (cellIndex: number) => void;
  onNextRound: () => void;
  onReplay: () => void;
  onLeaveMatch: () => void;
  voice: VoiceControlProps;
  t: Translations;
}

export function XoBoard({
  match,
  myId,
  onMove,
  onNextRound,
  onReplay,
  onLeaveMatch,
  voice,
  t,
}: XoBoardProps) {
  const [rulesOpen, setRulesOpen] = useState(false);

  const xoState = match.xoState;
  const p1 = match.players[0];
  const p2 = match.players[1];
  const me = match.players.find((p) => p.id === myId) || p1;
  const opponent = match.players.find((p) => p.id !== myId) || p2;

  if (!xoState) return null;

  const isMyTurn = match.phase === 'PLAYING' && match.turnPlayerId === myId;
  const currentTurnPlayer =
    match.players.find((p) => p.id === match.turnPlayerId) || p1;

  // Player 1 plays X (emerald), Player 2 plays O (pink)
  const p1Oldest =
    xoState.mode === 'infinite' && (xoState.markQueues[p1.id]?.length || 0) >= 3
      ? xoState.markQueues[p1.id][0]
      : null;
  const p2Oldest =
    xoState.mode === 'infinite' && (xoState.markQueues[p2.id]?.length || 0) >= 3
      ? xoState.markQueues[p2.id][0]
      : null;

  const winSet = new Set(xoState.winningIndices);
  const roundWinner = match.lastRoundWinnerId
    ? match.players.find((p) => p.id === match.lastRoundWinnerId) || null
    : null;
  const kingPlayer = match.kingId
    ? match.players.find((p) => p.id === match.kingId) || null
    : null;

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col">
      {/* Streamlined in-game header: IMAJOY + XO info + ? + Keluar ONLY */}
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold text-slate-800 min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300 shrink-0" aria-hidden="true">·</span>
            <span className="px-1.5 py-0.5 rounded-md bg-purple-600 text-white font-display font-black text-[11px] leading-none">
              XO
            </span>
            <span className="font-mono-num text-xs text-slate-600 truncate">
              {t.roundCounter(match.currentRound, match.maxRounds)} · {xoState.gridSize}×
              {xoState.gridSize}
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
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-3 sm:px-5 py-4 flex flex-col justify-between gap-3">
        {/* Players Score + Voice HUD */}
        <section className="grid grid-cols-2 gap-2.5">
          {[p1, p2].map((pl, idx) => {
            const isActiveTurn =
              match.phase === 'PLAYING' && match.turnPlayerId === pl.id;
            const isX = idx === 0;
            const isSelf = pl.id === myId;
            return (
              <div
                key={pl.id}
                className={`rounded-2xl border p-2.5 bg-white flex items-center justify-between gap-2 transition-all ${
                  isActiveTurn
                    ? isX
                      ? 'border-2 border-emerald-500 shadow-sm'
                      : 'border-2 border-pink-500 shadow-sm'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-xl font-display font-black text-base flex items-center justify-center shrink-0 ${
                      isX
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-pink-100 text-pink-600'
                    }`}
                  >
                    {isX ? 'X' : 'O'}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate flex items-center gap-1">
                      {pl.isBot && <Bot className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
                      <span className="truncate">{pl.name}</span>
                      {isSelf && (
                        <span className="text-[10px] text-slate-400 font-semibold">
                          ({t.youTag})
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500">
                      {isActiveTurn
                        ? isSelf
                          ? t.yourTurnShort
                          : t.turnShort
                        : `${t.scoreShort}: ${pl.score}`}
                    </p>
                  </div>
                </div>

                <span className="font-mono-num text-lg font-extrabold text-slate-900 px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200">
                  {pl.score}
                </span>
              </div>
            );
          })}
        </section>

        {/* Status / Hint */}
        <div className="text-center space-y-0.5">
          <p className="text-xs sm:text-sm font-bold text-slate-800">
            {match.phase === 'PLAYING'
              ? isMyTurn
                ? t.xoTapCellHint
                : t.waitingPlayerTurn(currentTurnPlayer.name)
              : xoState.isDraw
                ? t.xoRoundDraw
                : roundWinner
                  ? t.roundWinner(roundWinner.name)
                  : ''}
          </p>
          {xoState.mode === 'infinite' && match.phase === 'PLAYING' && (
            <p className="text-[11px] text-purple-700 font-medium">
              {t.xoInfiniteFadeHint}
            </p>
          )}
        </div>

        {/* Interactive XO Grid */}
        <section className="flex-1 flex items-center justify-center">
          <div
            className={`w-full max-w-[360px] aspect-square bg-white border-2 border-slate-200 rounded-3xl p-3 sm:p-4 shadow-sm grid gap-2 sm:gap-2.5 ${
              xoState.gridSize === 5 ? 'grid-cols-5' : 'grid-cols-3'
            }`}
          >
            {xoState.board.map((ownerId, idx) => {
              const isX = ownerId === p1.id;
              const isO = ownerId === p2.id;
              const isWinningCell = winSet.has(idx);
              const isFadingOldest = idx === p1Oldest || idx === p2Oldest;
              const canClick =
                match.phase === 'PLAYING' && isMyTurn && ownerId === null;
              const isLastPlayed = xoState.lastPlayedIndex === idx;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!canClick}
                  onClick={() => {
                    soundEngine.playSelectPiece();
                    onMove(idx);
                  }}
                  className={`relative rounded-2xl border flex items-center justify-center transition-all select-none ${
                    isWinningCell
                      ? 'border-2 border-amber-400 bg-amber-50 shadow-sm scale-[1.02]'
                      : ownerId
                        ? isX
                          ? 'border-emerald-200 bg-emerald-50/70'
                          : 'border-pink-200 bg-pink-50/70'
                        : canClick
                          ? 'border-slate-200 bg-slate-50 hover:bg-purple-50 hover:border-purple-300 cursor-pointer active:scale-95'
                          : 'border-slate-200 bg-slate-50/60 cursor-default'
                  } ${isLastPlayed && !isWinningCell ? 'ring-2 ring-sky-300' : ''}`}
                >
                  {ownerId && (
                    <span
                      className={`font-display font-black leading-none transition-opacity ${
                        xoState.gridSize === 5 ? 'text-2xl sm:text-3xl' : 'text-4xl sm:text-5xl'
                      } ${isX ? 'text-emerald-600' : 'text-pink-600'} ${
                        isFadingOldest && match.phase === 'PLAYING'
                          ? 'opacity-40 animate-pulse'
                          : 'opacity-100'
                      }`}
                    >
                      {isX ? 'X' : isO ? 'O' : ''}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Bottom Microphone Controls + Round / Match Over Controls */}
        <section className="space-y-2.5">
          {!opponent.isBot && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={voice.onToggleMic}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  voice.micEnabled
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {voice.micEnabled ? (
                  <Mic className="w-3.5 h-3.5" />
                ) : (
                  <MicOff className="w-3.5 h-3.5" />
                )}
                <span>{voice.micEnabled ? t.micOnLabel : t.micOffLabel}</span>
                {voice.isSelfSpeaking && <AudioLines className="w-3.5 h-3.5 animate-pulse" />}
              </button>

              <button
                type="button"
                onClick={
                  voice.autoplayBlocked ? voice.onUnlockAudio : voice.onToggleSpeakerMute
                }
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  voice.speakerMuted
                    ? 'bg-pink-50 border-pink-200 text-pink-700'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {voice.speakerMuted ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Headphones className="w-3.5 h-3.5" />
                )}
                <span>
                  {voice.autoplayBlocked
                    ? t.voiceTapToHear
                    : voice.speakerMuted
                      ? t.speakerUnmuteLabel
                      : t.speakerMuteLabel}
                </span>
              </button>
            </div>
          )}

          {match.phase === 'ROUND_OVER' && (
            <div className="bg-white border-2 border-purple-300 rounded-2xl p-4 text-center space-y-3 shadow-sm">
              <div className="flex items-center justify-center gap-2 text-purple-800 font-display font-extrabold text-base sm:text-lg">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <span>
                  {xoState.isDraw
                    ? t.xoRoundDraw
                    : t.roundWinner(roundWinner?.name || '')}
                </span>
              </div>
              <button
                type="button"
                onClick={onNextRound}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-display font-bold text-sm sm:text-base transition-colors cursor-pointer"
              >
                <span>{t.nextRound(match.currentRound + 1)}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          )}

          {match.phase === 'MATCH_OVER' && (
            <div className="bg-white border-2 border-amber-300 rounded-2xl p-4 sm:p-5 text-center space-y-3 shadow-md">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100 text-amber-900 text-xs font-extrabold">
                <Crown className="w-4 h-4 text-amber-600" />
                <span>{t.kingBadge}</span>
              </div>
              <h3 className="font-display text-xl font-extrabold text-slate-900">
                {kingPlayer ? t.matchWinner(kingPlayer.name) : t.cardsTieWinner}
              </h3>
              <p className="font-mono-num text-sm font-bold text-slate-600">
                {t.scoreLabel(p1.score, p2.score)}
              </p>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onLeaveMatch}
                  className="py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  {t.backToGames}
                </button>
                <button
                  type="button"
                  onClick={onReplay}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.replay}</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      <XoRulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} t={t} />
    </div>
  );
}
