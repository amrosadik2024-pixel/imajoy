import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  HelpCircle,
  Play,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  MatchRoom,
  DominoTile,
  VoiceControlProps,
} from '../types/game.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { DominoRulesModal } from './DominoRulesModal.tsx';
import { Domino3DTile } from './Domino3DTile.tsx';
import { DominoBoardChain } from './DominoBoardChain.tsx';
import {
  getPlayableHandMoves,
  getPlayableMovesForTile,
  getHandPipSum,
} from '../utils/dominoRules.ts';
import { soundEngine } from '../utils/sound.ts';

interface DominoBoardProps {
  match: MatchRoom;
  myId: string;
  onPlayTile: (tileId: string, side: 'left' | 'right') => void;
  onDrawTile: () => void;
  onPassTurn: () => void;
  onNextRound: () => void;
  onReplay: () => void;
  onLeaveMatch: () => void;
  voice: VoiceControlProps;
  t: Translations;
}

export const DominoBoard: React.FC<DominoBoardProps> = ({
  match,
  myId,
  onPlayTile,
  onDrawTile,
  onPassTurn,
  onNextRound,
  onReplay,
  onLeaveMatch,
  voice,
  t,
}) => {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [selectedTile, setSelectedTile] = useState<DominoTile | null>(null);

  const dominoState = match.dominoState;
  if (!dominoState) {
    return (
      <div className="min-h-[100dvh] bg-[#F4F7F9] flex items-center justify-center text-slate-700 font-semibold">
        Memuat status Domino...
      </div>
    );
  }

  const p1 = match.players[0];
  const p2 = match.players[1] || p1;
  const me = match.players.find((p) => p.id === myId) || p1;
  const myIndex = Math.max(
    0,
    match.players.findIndex((p) => p.id === me.id),
  );
  const opponents = (() => {
    const list = [];
    for (let i = 1; i < match.players.length; i++) {
      list.push(match.players[(myIndex + i) % match.players.length]);
    }
    return list;
  })();
  const opponent = opponents[0] || p2;
  const turnPlayer =
    match.players.find((p) => p.id === match.turnPlayerId) || p1;

  const isMyTurn = match.turnPlayerId === myId && match.phase === 'PLAYING';
  const myHand = dominoState.myHand || [];
  const leftEnd = dominoState.leftEnd;
  const rightEnd = dominoState.rightEnd;
  const boardChain = dominoState.boardChain || [];
  const boneyardCount = dominoState.boneyardCount;
  const scoreBreakdown = dominoState.scoreBreakdown;

  const getPlayerTileCount = (playerId: string) => {
    if (playerId === myId) return myHand.length;
    const meta = dominoState.playersMeta?.find((m) => m.id === playerId);
    if (meta) return meta.handCount;
    return dominoState.opponentHandCount;
  };

  const playableMoves = getPlayableHandMoves(myHand, leftEnd, rightEnd);
  const playableTileIds = new Set(playableMoves.map((m) => m.tile.id));
  const hasAnyPlayable = playableMoves.length > 0;

  const handleTileClick = (tile: DominoTile) => {
    if (!isMyTurn) return;
    if (!playableTileIds.has(tile.id)) {
      soundEngine.playClick();
      return;
    }

    const res = getPlayableMovesForTile(tile, leftEnd, rightEnd);
    if (!res.canPlay) return;

    if (leftEnd === null && rightEnd === null) {
      soundEngine.playDominoPlace(tile.left === tile.right);
      onPlayTile(tile.id, 'left');
      setSelectedTile(null);
      return;
    }

    if (res.canLeft && !res.canRight) {
      soundEngine.playDominoPlace(tile.left === tile.right);
      onPlayTile(tile.id, 'left');
      setSelectedTile(null);
    } else if (res.canRight && !res.canLeft) {
      soundEngine.playDominoPlace(tile.left === tile.right);
      onPlayTile(tile.id, 'right');
      setSelectedTile(null);
    } else {
      // Both ends playable: select tile to prompt side choice
      soundEngine.playSelectPiece();
      setSelectedTile(selectedTile?.id === tile.id ? null : tile);
    }
  };

  const handleChooseSide = (side: 'left' | 'right') => {
    if (!selectedTile) return;
    soundEngine.playDominoPlace(selectedTile.left === selectedTile.right);
    onPlayTile(selectedTile.id, side);
    setSelectedTile(null);
  };

  const renderPlayerBar = (player: typeof me, isSelf: boolean) => {
    const isTurn = match.turnPlayerId === player.id && match.phase === 'PLAYING';
    const isGreen = player.colorRole === 'green';
    const isSky = player.colorRole === 'sky';
    const isAmber = player.colorRole === 'amber';
    const isSpeaking = isSelf ? voice.isSelfSpeaking : voice.isRemoteSpeaking;
    const tileCount = getPlayerTileCount(player.id);

    const turnBorder = isGreen
      ? 'border-emerald-500 shadow-xs'
      : isSky
        ? 'border-sky-500 shadow-xs'
        : isAmber
          ? 'border-amber-500 shadow-xs'
          : 'border-pink-500 shadow-xs';
    const iconBoxCls = isGreen
      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
      : isSky
        ? 'bg-sky-50 border-sky-200 text-sky-700'
        : isAmber
          ? 'bg-amber-50 border-amber-200 text-amber-700'
          : 'bg-pink-50 border-pink-200 text-pink-700';

    return (
      <div
        className={`w-full max-w-4xl lg:max-w-5xl bg-white rounded-2xl px-3 sm:px-4 py-2 border-2 transition-all flex items-center justify-between gap-2 shadow-2xs ${
          isTurn ? turnBorder : 'border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`relative w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${iconBoxCls} ${
              isSpeaking
                ? isGreen
                  ? 'ring-2 ring-emerald-400'
                  : 'ring-2 ring-pink-400'
                : ''
            }`}
          >
            <span className="text-base font-bold">🎲</span>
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
                )}
              </p>
              {isSelf && (
                <span className="text-[10px] font-semibold text-slate-500 shrink-0">
                  ({t.youTag})
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              {tileCount} Ubin {isSelf && `· ${getHandPipSum(myHand)} Pip`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 font-mono-num font-bold text-xs sm:text-sm text-slate-900">
            {player.score}{' '}
            <span className="text-[10px] text-slate-500 font-normal">
              / {dominoState.targetScore} Pts
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col select-none">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-display text-xs sm:text-sm font-bold text-slate-700 truncate">
              {t.dominoTitle}
            </span>
            <span className="text-slate-300 hidden sm:inline" aria-hidden="true">·</span>
            <span className="text-xs text-slate-500 hidden sm:inline font-medium">
              {dominoState.mode === 'draw' ? t.dominoModeDraw : t.dominoModeBlock}
            </span>
            <span className="text-slate-300 hidden md:inline" aria-hidden="true">·</span>
            <span className="text-xs text-slate-500 hidden md:inline font-mono-num">
              Boneyard: {boneyardCount} · Ronde {match.currentRound}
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
          </div>
        </div>
      </header>

      {/* Main Game Screen */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-2 sm:px-6 py-2 sm:py-3 flex flex-col justify-between items-center gap-2 sm:gap-3">
        {/* Opponents Info Bar / Multi-Player Grid */}
        {opponents.length <= 1 ? (
          renderPlayerBar(opponent, false)
        ) : (
          <div
            className={`w-full max-w-4xl lg:max-w-5xl grid gap-1.5 ${
              opponents.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
            }`}
          >
            {opponents.map((opp) => {
              const isTurn =
                match.turnPlayerId === opp.id && match.phase === 'PLAYING';
              const tileCount = getPlayerTileCount(opp.id);
              const roleBorder =
                opp.colorRole === 'sky'
                  ? 'border-sky-500'
                  : opp.colorRole === 'amber'
                    ? 'border-amber-500'
                    : opp.colorRole === 'green'
                      ? 'border-emerald-500'
                      : 'border-pink-500';
              return (
                <div
                  key={opp.id}
                  className={`bg-white rounded-2xl px-2.5 py-1.5 border-2 transition-all flex flex-col justify-between gap-1 shadow-2xs ${
                    isTurn ? `${roleBorder} shadow-xs` : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 min-w-0">
                    <p className="text-[11px] font-bold text-slate-900 truncate">
                      {opp.name}
                    </p>
                    {isTurn && (
                      <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono-num">
                    <span className="text-slate-500">{tileCount} Ubin</span>
                    <span className="font-bold text-slate-900">{opp.score} Pts</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Central Arena Table Surface - Large Green Felt Table (pure table, zero clutter words) */}
        <section
          onClick={() => setSelectedTile(null)}
          className="w-full max-w-4xl lg:max-w-5xl flex-1 min-h-[340px] sm:min-h-[420px] lg:min-h-[500px] max-h-[640px] bg-[#0A4728] bg-gradient-to-b from-[#0F5C38] via-[#0A4728] to-[#07361E] border-[5px] sm:border-[8px] border-[#162E22] ring-1 ring-amber-500/20 shadow-[inset_0_4px_24px_rgba(0,0,0,0.5),0_12px_32px_rgba(0,0,0,0.18)] rounded-3xl p-2 sm:p-5 flex flex-col items-center justify-center relative overflow-hidden"
        >
          <DominoBoardChain
            boardChain={boardChain}
            leftEnd={leftEnd}
            rightEnd={rightEnd}
            selectedTile={selectedTile}
            isMyTurn={isMyTurn}
            onChooseSide={handleChooseSide}
            onEmptyTableClick={() => setSelectedTile(null)}
          />
        </section>

        {/* Action Controls & Turn Status (outside the table) */}
        <div className="w-full max-w-4xl lg:max-w-5xl flex items-center justify-between gap-2 px-1">
          <div
            className={`flex-1 text-xs sm:text-sm font-semibold rounded-xl px-3 py-2 flex items-center gap-2 ${
              isMyTurn
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-slate-50 border border-slate-200 text-slate-600'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isMyTurn ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
              }`}
            />
            <span className="truncate">
              {isMyTurn
                ? hasAnyPlayable
                  ? selectedTile
                    ? 'Pilih ujung meja (← atau →) untuk meletakkan ubin'
                    : 'Giliranmu · Pilih ubin untuk dimainkan'
                  : 'Tidak ada ubin yang cocok'
                : `Giliran ${turnPlayer.name}...`}
            </span>
          </div>

          {/* Draw or Pass Button when blocked */}
          {isMyTurn && !hasAnyPlayable && (
            <div className="flex items-center gap-1.5 shrink-0">
              {dominoState.mode === 'draw' && boneyardCount > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playDominoDraw();
                    onDrawTile();
                  }}
                  className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
                >
                  <span>{t.dominoDrawBtn}</span>
                  <span className="text-[10px] opacity-80 font-mono">
                    ({boneyardCount})
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playDominoPass();
                    onPassTurn();
                  }}
                  className="h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                >
                  {t.dominoPassBtn}
                </button>
              )}
            </div>
          )}
        </div>

        {/* My Player Info Bar */}
        {renderPlayerBar(me, true)}

        {/* Player Hand Tray (Ubin Box) - Vertical Dominoes with ample space */}
        <section className="w-full max-w-4xl lg:max-w-5xl bg-white border-2 border-slate-200/90 rounded-2xl p-2.5 sm:p-3.5 shadow-sm space-y-1.5 border-b-4 border-slate-300">
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span className="font-bold text-slate-800">
              Ubin di Tanganmu ({myHand.length})
            </span>
            <span className="font-medium text-slate-500">
              Total Pip: <strong className="text-slate-800">{getHandPipSum(myHand)}</strong>
            </span>
          </div>

          <div className="flex items-center justify-start sm:justify-center gap-2.5 sm:gap-3.5 overflow-x-auto py-2 px-1 min-h-[110px] sm:min-h-[135px]">
            {myHand.map((tile) => {
              const isPlayable = isMyTurn && playableTileIds.has(tile.id);
              const isSelected = selectedTile?.id === tile.id;
              return (
                <div key={tile.id} className="shrink-0">
                  <Domino3DTile
                    tile={tile}
                    orientation="vertical"
                    isPlayable={isPlayable}
                    isSelected={isSelected}
                    disabled={!isMyTurn}
                    onClick={() => handleTileClick(tile)}
                    size="md"
                  />
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Round Over / Match Over Modal - identically styled like The Square */}
      {(match.phase === 'ROUND_OVER' || match.phase === 'MATCH_OVER') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-sm rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-2xl text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-xs">
              {match.phase === 'MATCH_OVER' ? (
                <Crown className="w-9 h-9" />
              ) : (
                <Trophy className="w-9 h-9" />
              )}
            </div>

            <div className="space-y-1">
              <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                {match.phase === 'MATCH_OVER' ? t.kingBadge : t.roundTitle(match.currentRound)}
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-black text-slate-900">
                {match.phase === 'MATCH_OVER'
                  ? t.dominoMatchWinner(
                      match.players.find((p) => p.id === match.kingId)?.name || 'Pemain',
                      match.players.find((p) => p.id === match.kingId)?.score || 0,
                    )
                  : scoreBreakdown
                  ? t.dominoRoundWinner(scoreBreakdown.winnerName, scoreBreakdown.totalPointsAwarded)
                  : 'Ronde Selesai!'}
              </h2>
            </div>

            {/* Score Breakdown Box */}
            {scoreBreakdown && (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 text-left text-xs space-y-2">
                <p className="font-bold text-slate-800">{t.dominoScoreBreakdownTitle}</p>
                {scoreBreakdown.opponentsBreakdown &&
                scoreBreakdown.opponentsBreakdown.length > 1 ? (
                  <div className="space-y-1">
                    {scoreBreakdown.opponentsBreakdown.map((ob) => (
                      <div key={ob.id} className="flex justify-between text-slate-600">
                        <span className="truncate pe-2">Sisa ubin {ob.name}:</span>
                        <span className="font-mono font-bold text-slate-800 shrink-0">
                          {ob.remainingTiles.length} ubin ({ob.pipSum} Pip)
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex justify-between text-slate-600">
                    <span>Sisa ubin {scoreBreakdown.loserName}:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {scoreBreakdown.loserRemainingTiles.length} ubin
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>{t.dominoPipSumLabel(scoreBreakdown.pipSum)}</span>
                  <span className="font-mono font-bold text-emerald-700">
                    +{scoreBreakdown.totalPointsAwarded} Pts
                  </span>
                </div>
                <div className="border-t border-slate-200 pt-1.5 flex flex-wrap justify-between gap-1 font-bold text-slate-900">
                  <span>Total Skor Saat Ini:</span>
                  <span className="text-end">
                    {match.players.map((p) => `${p.name}: ${p.score}`).join(' | ')}
                  </span>
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-col gap-2">
              {match.phase === 'ROUND_OVER' ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onNextRound();
                  }}
                  className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors cursor-pointer shadow-sm flex items-center justify-center gap-1.5"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{t.nextRound(match.currentRound + 1)}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onReplay();
                  }}
                  className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors cursor-pointer shadow-sm flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.replay}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onLeaveMatch}
                className="w-full h-10 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                {t.backToGames}
              </button>
            </div>
          </div>
        </div>
      )}

      <DominoRulesModal
        isOpen={rulesOpen}
        onClose={() => setRulesOpen(false)}
        t={t}
      />
    </div>
  );
};
