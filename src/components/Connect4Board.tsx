import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowDown,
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
import { getDropRow } from '../utils/connect4Rules.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { Connect4RulesModal } from './Connect4RulesModal.tsx';

interface Connect4BoardProps {
  match: MatchRoom;
  myId: string;
  onDrop: (col: number) => void;
  onNextRound: () => void;
  onReplay: () => void;
  onLeaveMatch: () => void;
  voice: VoiceControlProps;
  t: Translations;
}

export function Connect4Board({
  match,
  myId,
  onDrop,
  onNextRound,
  onReplay,
  onLeaveMatch,
  voice,
  t,
}: Connect4BoardProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const lastMoveKeyRef = useRef<string | null>(null);
  const prevPhaseRef = useRef<string>(match.phase);

  const c4 = match.connect4State;
  const p1 = match.players[0];
  const p2 = match.players[1];
  const opponent = match.players.find((p) => p.id !== myId) || p2;

  useEffect(() => {
    if (!c4) return;
    if (!c4.lastMove) {
      lastMoveKeyRef.current = null;
      return;
    }
    const key = `${match.currentRound}-${c4.lastMove.row}-${c4.lastMove.col}-${c4.lastMove.playerId}`;
    if (key !== lastMoveKeyRef.current) {
      lastMoveKeyRef.current = key;
      soundEngine.playConnect4Drop(c4.lastMove.row, c4.rows);
    }
  }, [c4?.lastMove, c4?.rows, match.currentRound]);

  useEffect(() => {
    if (!c4) return;
    if (match.phase === 'ROUND_OVER' && prevPhaseRef.current !== 'ROUND_OVER') {
      if (c4.isDraw) {
        soundEngine.playConnect4Draw();
      } else {
        soundEngine.playConnect4Win();
      }
    }
    prevPhaseRef.current = match.phase;
  }, [match.phase, c4?.isDraw]);

  if (!c4) return null;

  const { cols, rows, board, winningIndices, isDraw, lastMove } = c4;
  const isMyTurn = match.phase === 'PLAYING' && match.turnPlayerId === myId;
  const currentTurnPlayer =
    match.players.find((p) => p.id === match.turnPlayerId) || p1;

  const winSet = new Set(winningIndices);
  const roundWinner = match.lastRoundWinnerId
    ? match.players.find((p) => p.id === match.lastRoundWinnerId) || null
    : null;
  const kingPlayer = match.kingId
    ? match.players.find((p) => p.id === match.kingId) || null
    : null;

  const myIsP1 = myId === p1.id;

  const colTargetRow = (col: number) =>
    getDropRow(board, cols, rows, col);

  const handleColumnClick = (col: number) => {
    if (!isMyTurn) return;
    if (colTargetRow(col) === null) return;
    onDrop(col);
  };

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col">
      {/* Streamlined in-game header */}
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold text-slate-800 min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300 shrink-0" aria-hidden="true">·</span>
            <span className="px-1.5 py-0.5 rounded-md bg-blue-600 text-white font-display font-black text-[11px] leading-none whitespace-nowrap">
              {t.connect4Title}
            </span>
            <span className="font-mono-num text-xs text-slate-600 truncate">
              {t.roundCounter(match.currentRound, match.maxRounds)} · {cols}×{rows}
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
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-3 sm:px-5 py-3 sm:py-4 flex flex-col justify-between gap-2.5">
        {/* Players Score HUD */}
        <section className="grid grid-cols-2 gap-2.5">
          {[p1, p2].map((pl, idx) => {
            const isActiveTurn =
              match.phase === 'PLAYING' && match.turnPlayerId === pl.id;
            const isRed = idx === 0;
            const isSelf = pl.id === myId;
            return (
              <div
                key={pl.id}
                className={`rounded-2xl border p-2.5 bg-white flex items-center justify-between gap-2 transition-all ${
                  isActiveTurn
                    ? isRed
                      ? 'border-2 border-red-500 shadow-sm'
                      : 'border-2 border-yellow-500 shadow-sm'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-full border-2 shrink-0 shadow-xs ${
                      isRed
                        ? 'bg-red-500 border-red-700'
                        : 'bg-yellow-400 border-yellow-600'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate flex items-center gap-1">
                      {pl.isBot && (
                        <Bot className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      )}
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

        {/* Status Text */}
        <div className="text-center">
          <p className="text-xs sm:text-sm font-bold text-slate-800">
            {match.phase === 'PLAYING'
              ? isMyTurn
                ? t.connect4TapColHint
                : t.waitingPlayerTurn(currentTurnPlayer.name)
              : isDraw
                ? t.connect4RoundDraw
                : roundWinner
                  ? t.roundWinner(roundWinner.name)
                  : ''}
          </p>
        </div>

        {/* Interactive Slotted Connect 4 Rack */}
        <section className="flex-1 flex flex-col items-center justify-center">
          <div className="w-full max-w-[440px]">
            {/* Drop Preview Column Arrows */}
            <div
              className="grid gap-1.5 sm:gap-2 px-2.5 sm:px-3 pb-1.5"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: cols }, (_, c) => {
                const canDrop = isMyTurn && colTargetRow(c) !== null;
                const hovered = hoverCol === c && canDrop;
                return (
                  <button
                    key={c}
                    type="button"
                    disabled={!canDrop}
                    onMouseEnter={() => setHoverCol(c)}
                    onMouseLeave={() => setHoverCol(null)}
                    onClick={() => handleColumnClick(c)}
                    aria-label={`Column ${c + 1}`}
                    className={`h-8 sm:h-9 rounded-xl flex items-center justify-center transition-all ${
                      canDrop
                        ? hovered
                          ? 'bg-blue-100 scale-105 cursor-pointer'
                          : 'hover:bg-blue-50 cursor-pointer'
                        : 'opacity-25 cursor-default'
                    }`}
                  >
                    {hovered ? (
                      <span
                        className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 shadow-sm ${
                          myIsP1
                            ? 'bg-red-500 border-red-700'
                            : 'bg-yellow-400 border-yellow-600'
                        }`}
                      />
                    ) : (
                      <ArrowDown
                        className={`w-4 h-4 ${
                          canDrop ? 'text-blue-600' : 'text-slate-300'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Main Royal Blue Slotted Frame */}
            <div className="bg-blue-700 border-4 border-blue-800 rounded-3xl p-2.5 sm:p-3 shadow-lg">
              <div
                className="grid gap-1.5 sm:gap-2"
                style={{
                  gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: rows }, (_, r) =>
                  Array.from({ length: cols }, (__, c) => {
                    const idx = r * cols + c;
                    const ownerId = board[idx];
                    const isRed = ownerId === p1.id;
                    const isYellow = ownerId === p2.id;
                    const isWinCell = winSet.has(idx);
                    const isNewest =
                      lastMove !== null &&
                      lastMove.row === r &&
                      lastMove.col === c;
                    const canClick = isMyTurn && colTargetRow(c) !== null;
                    const isColHovered = hoverCol === c && canClick;
                    const dropOffsetPct = -(r + 1.4) * 115;

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={!canClick}
                        onMouseEnter={() => setHoverCol(c)}
                        onMouseLeave={() => setHoverCol(null)}
                        onClick={() => handleColumnClick(c)}
                        aria-label={`Row ${r + 1} Column ${c + 1}`}
                        className={`relative aspect-square rounded-full flex items-center justify-center transition-colors select-none p-0.5 ${
                          canClick ? 'cursor-pointer' : 'cursor-default'
                        } ${
                          isColHovered
                            ? 'bg-blue-200 shadow-inner'
                            : 'bg-[#F4F7F9] shadow-inner'
                        }`}
                      >
                        {ownerId && (
                          <div
                            key={`${match.currentRound}-${idx}-${ownerId}`}
                            style={
                              isNewest
                                ? ({
                                    '--drop-start': `${dropOffsetPct}%`,
                                  } as CSSProperties)
                                : undefined
                            }
                            className={`w-full h-full rounded-full border-[3px] shadow-sm transition-transform ${
                              isNewest ? 'animate-connect4-drop' : ''
                            } ${
                              isRed
                                ? 'bg-red-500 border-red-700'
                                : isYellow
                                  ? 'bg-yellow-400 border-yellow-600'
                                  : ''
                            } ${
                              isWinCell
                                ? 'ring-4 ring-white scale-105 shadow-md'
                                : ''
                            }`}
                          >
                            <div
                              className={`w-full h-full rounded-full border border-white/35 ${
                                isWinCell ? 'bg-white/20' : ''
                              }`}
                            />
                          </div>
                        )}
                      </button>
                    );
                  }),
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Microphone + Round / Match Over Controls */}
        <section className="space-y-2.5">
          {!opponent.isBot && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={voice.onToggleMic}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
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
                {voice.isSelfSpeaking && <AudioLines className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={
                  voice.autoplayBlocked
                    ? voice.onUnlockAudio
                    : voice.onToggleSpeakerMute
                }
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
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
            <div className="bg-white border-2 border-blue-300 rounded-2xl p-4 text-center space-y-3 shadow-sm">
              <div className="flex items-center justify-center gap-2 text-blue-800 font-display font-extrabold text-base sm:text-lg">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <span>
                  {isDraw
                    ? t.connect4RoundDraw
                    : t.roundWinner(roundWinner?.name || '')}
                </span>
              </div>
              <button
                type="button"
                onClick={onNextRound}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-bold text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap"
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
                  className="py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold cursor-pointer whitespace-nowrap"
                >
                  {t.backToGames}
                </button>
                <button
                  type="button"
                  onClick={onReplay}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.replay}</span>
                </button>
              </div>
            </div>
          )}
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
