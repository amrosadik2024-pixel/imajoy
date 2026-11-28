import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  AudioLines,
  CheckCircle2,
  Crown,
  Headphones,
  Mic,
  MicOff,
  RotateCcw,
  Trophy,
  VolumeX,
  AlertCircle,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import { ThreeTurntable } from '../three/ThreeTurntable.tsx';
import type {
  BoardPiece,
  MatchRoom,
  VoiceControlProps,
} from '../types/game.ts';
import { BrandLogo } from './BrandLogo.tsx';

interface TheSquareBoardProps {
  match: MatchRoom;
  myId: string;
  snapshots: Record<string, string>;
  onMovePiece: (pieceId: string, toRow: number, toCol: number) => void;
  onNextRound: () => void;
  onReplay: () => void;
  onLeaveMatch: () => void;
  voice: VoiceControlProps;
  t: Translations;
}

export function TheSquareBoard({
  match,
  myId,
  snapshots,
  onMovePiece,
  onNextRound,
  onReplay,
  onLeaveMatch,
  voice,
  t,
}: TheSquareBoardProps) {
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);

  const p1 = match.players[0];
  const p2 = match.players[1];
  const me = match.players.find((p) => p.id === myId) || p1;
  const opponent = match.players.find((p) => p.id !== myId) || p2;

  const flipView = myId === p1.id;

  const isMyTurn = match.turnPlayerId === myId && match.phase === 'PLAYING';
  const currentTurnPlayer =
    match.players.find((p) => p.id === match.turnPlayerId) || p1;

  useEffect(() => {
    setSelectedPieceId(null);
  }, [match.turnPlayerId, match.currentRound, match.phase]);

  const getObjectName = (id: string | null) =>
    id ? t.objectNames[id] || id : '';

  const countMoved = (playerId: string) =>
    match.pieces.filter((p) => p.ownerId === playerId && p.hasMoved).length;

  const isWinningCell = (row: number, col: number) =>
    match.lastWinningCells.some((c) => c.row === row && c.col === col);

  const pieceAt = (row: number, col: number): BoardPiece | undefined =>
    match.pieces.find((p) => p.row === row && p.col === col);

  const handleCellClick = (boardRow: number, boardCol: number) => {
    if (!isMyTurn) return;

    const existing = pieceAt(boardRow, boardCol);
    if (existing) {
      if (existing.ownerId === myId) {
        setSelectedPieceId(existing.id === selectedPieceId ? null : existing.id);
      }
      return;
    }

    if (selectedPieceId) {
      onMovePiece(selectedPieceId, boardRow, boardCol);
      setSelectedPieceId(null);
    }
  };

  const king = match.kingId
    ? match.players.find((p) => p.id === match.kingId) || p1
    : null;
  const roundWinner = match.lastRoundWinnerId
    ? match.players.find((p) => p.id === match.lastRoundWinnerId) || p1
    : null;

  const boardGapClass =
    match.boardSize === 3
      ? 'gap-2.5 p-2.5'
      : match.boardSize === 5
        ? 'gap-1.5 p-2'
        : 'gap-1 p-1.5';

  const localizedRuleNotice = match.ruleNoticeData
    ? t.ruleNeedMoveAll(
        match.ruleNoticeData.playerName,
        match.ruleNoticeData.movedCount,
        match.ruleNoticeData.totalCount,
      )
    : match.ruleNotice;

  const renderPlayerBar = (player: typeof me, isSelf: boolean) => {
    const isTurn = match.turnPlayerId === player.id && match.phase === 'PLAYING';
    const isGreen = player.colorRole === 'green';
    const isSpeaking = isSelf ? voice.isSelfSpeaking : voice.isRemoteSpeaking;
    const hasMicOn = isSelf ? voice.micEnabled : voice.remoteMicEnabled;

    return (
      <div
        className={`w-full max-w-[440px] bg-white rounded-2xl px-3 py-2 border-2 transition-all flex items-center justify-between gap-2 ${
          isTurn
            ? isGreen
              ? 'border-emerald-500 shadow-sm'
              : 'border-pink-500 shadow-sm'
            : 'border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`relative w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
              isGreen
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-pink-50 border-pink-200'
            } ${
              isSpeaking
                ? isGreen
                  ? 'ring-2 ring-emerald-400'
                  : 'ring-2 ring-pink-400'
                : ''
            }`}
          >
            {player.selectedObjectId && snapshots[player.selectedObjectId] && (
              <img
                src={snapshots[player.selectedObjectId]}
                alt={getObjectName(player.selectedObjectId)}
                referrerPolicy="no-referrer"
                className="w-7 h-7 object-contain"
              />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                {player.isBot ? (
                  <span className="inline-flex items-center gap-1">
                    <span>Bot</span>
                    <BrandLogo />
                  </span>
                ) : (
                  player.name
                )}{' '}
                {isSelf ? `(${t.youTag})` : ''}
              </p>
              {!isSelf && hasMicOn && (
                <span
                  aria-label={t.micOnLabel}
                  className={`inline-flex items-center shrink-0 ${
                    isSpeaking ? 'text-emerald-600' : 'text-sky-600'
                  }`}
                >
                  {isSpeaking ? (
                    <AudioLines className="w-3.5 h-3.5 animate-pulse" />
                  ) : (
                    <Mic className="w-3.5 h-3.5" />
                  )}
                </span>
              )}
            </div>
            <p
              className={`text-[11px] font-medium font-mono-num ${
                isGreen ? 'text-emerald-700' : 'text-pink-600'
              }`}
            >
              {t.movedProgress(countMoved(player.id), match.boardSize)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isTurn && (
            <span
              className={`text-[11px] font-bold ${
                isGreen ? 'text-emerald-700' : 'text-pink-600'
              }`}
            >
              {isSelf ? t.yourTurnShort : t.turnShort}
            </span>
          )}

          {isSelf && !opponent.isBot ? (
            <button
              type="button"
              onClick={voice.onToggleMic}
              aria-label={voice.micEnabled ? t.micOnLabel : t.micOffLabel}
              aria-pressed={voice.micEnabled}
              className={`inline-flex items-center justify-center gap-1 min-h-[38px] px-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                voice.micEnabled
                  ? voice.isSelfSpeaking
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                    : 'bg-emerald-50 border-emerald-400 text-emerald-800'
                  : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-sky-50 hover:text-sky-800'
              }`}
            >
              {voice.micEnabled ? (
                voice.isSelfSpeaking ? (
                  <AudioLines className="w-4 h-4 animate-pulse" />
                ) : (
                  <Mic className="w-4 h-4" />
                )
              ) : (
                <MicOff className="w-4 h-4" />
              )}
              <span>{t.micLabel}</span>
            </button>
          ) : (
            !isSelf &&
            !opponent.isBot &&
            voice.remoteMicEnabled && (
              <button
                type="button"
                onClick={voice.onToggleSpeakerMute}
                aria-label={
                  voice.speakerMuted ? t.speakerUnmuteLabel : t.speakerMuteLabel
                }
                aria-pressed={!voice.speakerMuted}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer ${
                  voice.speakerMuted
                    ? 'bg-pink-50 border-pink-200 text-pink-600'
                    : 'bg-sky-50 border-sky-200 text-sky-700'
                }`}
              >
                {voice.speakerMuted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Headphones className="w-4 h-4" />
                )}
              </button>
            )
          )}

          <span
            className={`font-mono-num text-xl font-extrabold px-2.5 py-0.5 rounded-lg bg-slate-50 border border-slate-200 ${
              isGreen ? 'text-emerald-600' : 'text-pink-600'
            }`}
          >
            {player.score}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-800 font-mono-num min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300 shrink-0" aria-hidden="true">·</span>
            <span className="truncate">
              The Square · {t.roundCounter(match.currentRound, match.maxRounds)} ·{' '}
              {match.boardSize}×{match.boardSize}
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
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-3 sm:px-6 py-2.5 flex flex-col items-center justify-center gap-2.5">
        {renderPlayerBar(opponent, false)}

        {voice.autoplayBlocked && voice.remoteMicEnabled && !voice.speakerMuted && (
          <button
            type="button"
            onClick={voice.onUnlockAudio}
            className="w-full max-w-[440px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <Headphones className="w-4 h-4" />
            <span>{t.voiceTapToHear}</span>
          </button>
        )}

        {match.phase === 'PLAYING' && localizedRuleNotice && (
          <div className="w-full max-w-[440px] inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-medium">
            <AlertCircle className="w-4 h-4 text-sky-600 shrink-0" />
            <span>{localizedRuleNotice}</span>
          </div>
        )}

        <div
          dir="ltr"
          className={`w-[min(92vw,52dvh,430px)] aspect-square bg-white border-2 border-slate-200 rounded-2xl sm:rounded-3xl shadow-sm grid ${boardGapClass}`}
          style={{
            gridTemplateColumns: `repeat(${match.boardSize}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${match.boardSize}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: match.boardSize * match.boardSize }).map((_, idx) => {
            const viewRow = Math.floor(idx / match.boardSize);
            const viewCol = idx % match.boardSize;
            const boardRow = flipView ? match.boardSize - 1 - viewRow : viewRow;
            const boardCol = flipView ? match.boardSize - 1 - viewCol : viewCol;

            const piece = pieceAt(boardRow, boardCol);
            const isSelected = piece?.id === selectedPieceId;
            const isDestinationHint = Boolean(selectedPieceId && !piece && isMyTurn);
            const isWin = isWinningCell(boardRow, boardCol);
            const isCheckerAlt = (viewRow + viewCol) % 2 === 1;

            const owner = piece
              ? match.players.find((p) => p.id === piece.ownerId)
              : null;
            const isGreenOwner = owner?.colorRole === 'green';
            const snap =
              owner?.selectedObjectId ? snapshots[owner.selectedObjectId] : '';
            const canSelectPiece = Boolean(
              piece && piece.ownerId === myId && isMyTurn,
            );

            return (
              <button
                key={`${viewRow}-${viewCol}`}
                type="button"
                onClick={() => handleCellClick(boardRow, boardCol)}
                disabled={!canSelectPiece && !isDestinationHint}
                aria-label={`${viewRow + 1}-${viewCol + 1}`}
                className={`relative rounded-lg sm:rounded-xl border flex items-center justify-center transition-transform duration-150 ${
                  isWin
                    ? 'bg-emerald-100 border-2 border-emerald-500 scale-[1.03]'
                    : isSelected
                      ? 'bg-sky-100 border-2 border-sky-600 scale-105 shadow-md z-10 cursor-pointer'
                      : isDestinationHint
                        ? 'bg-sky-50/80 border-dashed border-sky-400 hover:bg-sky-100 cursor-pointer'
                        : isCheckerAlt
                          ? 'bg-slate-50 border-slate-200/80'
                          : 'bg-white border-slate-200/80'
                } ${canSelectPiece ? 'cursor-pointer' : ''}`}
              >
                {piece && owner ? (
                  <div className="relative w-full h-full p-0.5 sm:p-1 flex items-center justify-center">
                    <div
                      className={`w-full h-full rounded-md sm:rounded-lg flex items-center justify-center border ${
                        isGreenOwner
                          ? 'bg-emerald-50/90 border-emerald-300'
                          : 'bg-pink-50/90 border-pink-300'
                      }`}
                    >
                      {snap ? (
                        <img
                          src={snap}
                          alt={getObjectName(owner.selectedObjectId)}
                          referrerPolicy="no-referrer"
                          className="w-[82%] h-[82%] object-contain select-none pointer-events-none"
                        />
                      ) : (
                        <div
                          className={`w-4 h-4 rounded-full ${
                            isGreenOwner ? 'bg-emerald-500' : 'bg-pink-500'
                          }`}
                        />
                      )}
                    </div>

                    <span
                      className={`absolute -top-1 -right-1 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full flex items-center justify-center text-[9px] font-bold ${
                        piece.hasMoved
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-600 border border-white'
                      }`}
                    >
                      {piece.hasMoved ? <CheckCircle2 className="w-2.5 h-2.5" /> : '•'}
                    </span>
                  </div>
                ) : isDestinationHint ? (
                  <span className="w-2 h-2 rounded-full bg-sky-400/75" />
                ) : null}
              </button>
            );
          })}
        </div>

        {renderPlayerBar(me, true)}

        {match.phase === 'PLAYING' && (
          <p className="text-[11px] font-medium text-slate-500 text-center">
            {isMyTurn
              ? selectedPieceId
                ? t.tapEmptyHint
                : t.tapObjectHint
              : t.waitingPlayerTurn(currentTurnPlayer.name)}
          </p>
        )}
      </main>

      {match.phase === 'ROUND_OVER' && roundWinner && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/55">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <Trophy className="w-6 h-6" />
            </div>

            <div>
              <p className="text-xs font-bold text-sky-700">
                {t.roundTitle(match.currentRound)}
              </p>
              <h2 className="font-display text-xl font-extrabold text-slate-900 mt-0.5">
                {t.roundWinner(roundWinner.name)}
              </h2>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex items-center justify-around">
              <div>
                <p className="text-xs font-semibold text-emerald-700">{p1.name}</p>
                <p className="font-mono-num text-2xl font-extrabold text-slate-900">
                  {p1.score}
                </p>
              </div>
              <span className="font-display text-lg font-bold text-slate-400">-</span>
              <div>
                <p className="text-xs font-semibold text-pink-600">{p2.name}</p>
                <p className="font-mono-num text-2xl font-extrabold text-slate-900">
                  {p2.score}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={onNextRound}
                className="w-full py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-base transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.nextRound(match.currentRound + 1)}
              </button>
              <button
                type="button"
                onClick={onLeaveMatch}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-pink-50 text-slate-700 hover:text-pink-700 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                <span>{t.leave}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {match.phase === 'MATCH_OVER' && king && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
              <Crown className="w-4 h-4 text-amber-500" />
              <span>{t.kingBadge}</span>
            </div>

            <div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                {t.matchWinner(king.name)}
              </h2>
              <p className="text-sm font-mono-num font-bold text-slate-600 mt-0.5">
                {t.scoreLabel(p1.score, p2.score)}
              </p>
            </div>

            <div className="max-w-[180px] mx-auto">
              <ThreeTurntable
                objectId={king.selectedObjectId}
                accentHex={king.colorRole === 'green' ? '#10B981' : '#EC4899'}
                sizeClass="w-full h-32"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.replay}</span>
              </button>
              <button
                type="button"
                onClick={onLeaveMatch}
                className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-slate-100 hover:bg-pink-50 text-slate-800 hover:text-pink-700 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                <span>{t.backToGames}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
