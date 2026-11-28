import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  AudioLines,
  Bot,
  Check,
  Crown,
  Hand,
  Headphones,
  HelpCircle,
  Layers,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  VolumeX,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  CardTableGroup,
  MatchRoom,
  VoiceControlProps,
} from '../types/game.ts';
import {
  canCaptureGroups,
  canPlayerTrail,
  computeBuildTarget,
  findBestCaptureSuggestion,
} from '../utils/cassinoRules.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { CardsRulesModal } from './CardsRulesModal.tsx';
import { PlayingCardView } from './PlayingCardView.tsx';

interface CardsBoardProps {
  match: MatchRoom;
  myId: string;
  onPlayCard: (
    action: 'capture' | 'build' | 'trail',
    cardId: string,
    targetGroupIds: string[],
  ) => void;
  onReplay: () => void;
  onLeaveMatch: () => void;
  voice: VoiceControlProps;
  t: Translations;
}

export function CardsBoard({
  match,
  myId,
  onPlayCard,
  onReplay,
  onLeaveMatch,
  voice,
  t,
}: CardsBoardProps) {
  const [selectedHandCardId, setSelectedHandCardId] = useState<string | null>(null);
  const [selectedTableIds, setSelectedTableIds] = useState<string[]>([]);
  const [rulesOpen, setRulesOpen] = useState(false);

  const cardsState = match.cardsState;
  const p1 = match.players[0];
  const p2 = match.players[1] || p1;
  const me = match.players.find((p) => p.id === myId) || p1;
  const myIndex = Math.max(
    0,
    match.players.findIndex((p) => p.id === me.id),
  );
  const opponents = useMemo(() => {
    const list = [];
    for (let i = 1; i < match.players.length; i++) {
      list.push(match.players[(myIndex + i) % match.players.length]);
    }
    return list;
  }, [match.players, myIndex]);
  const opponent = opponents[0] || p2;
  const isGroupMatch = match.players.length > 2;
  const canUseVoice = !isGroupMatch && !opponents.some((p) => p.isBot);
  const totalDeals =
    match.players.length >= 4 ? 3 : match.players.length === 3 ? 4 : 6;

  const isMyTurn = match.turnPlayerId === myId && match.phase === 'PLAYING';
  const currentTurnPlayer =
    match.players.find((p) => p.id === match.turnPlayerId) || p1;

  const getPlayerMeta = (playerId: string) => {
    const meta = cardsState?.playersMeta?.find((m) => m.id === playerId);
    if (meta) return meta;
    if (playerId === myId) {
      return {
        id: playerId,
        handCount: cardsState?.myHand?.length || 0,
        capturedCount: cardsState?.myCapturedCount || 0,
        sweeps: cardsState?.mySweeps || 0,
      };
    }
    return {
      id: playerId,
      handCount: cardsState?.opponentHandCount || 0,
      capturedCount: cardsState?.opponentCapturedCount || 0,
      sweeps: cardsState?.opponentSweeps || 0,
    };
  };

  useEffect(() => {
    setSelectedHandCardId(null);
    setSelectedTableIds([]);
  }, [match.turnPlayerId, match.phase, cardsState?.dealNumber]);

  const myHand = cardsState?.myHand || [];
  const tableGroups = cardsState?.tableGroups || [];

  const selectedHandCard = useMemo(
    () => myHand.find((c) => c.id === selectedHandCardId) || null,
    [myHand, selectedHandCardId],
  );

  const selectedTableGroups = useMemo(
    () =>
      selectedTableIds
        .map((id) => tableGroups.find((g) => g.id === id))
        .filter((g): g is CardTableGroup => Boolean(g)),
    [selectedTableIds, tableGroups],
  );

  const canCaptureNow = useMemo(() => {
    if (!isMyTurn || !selectedHandCard) return false;
    return canCaptureGroups(selectedHandCard, selectedTableGroups);
  }, [isMyTurn, selectedHandCard, selectedTableGroups]);

  const buildTarget = useMemo(() => {
    if (!isMyTurn || !selectedHandCard) return null;
    return computeBuildTarget(
      selectedHandCard,
      selectedTableGroups,
      myHand,
      tableGroups,
      myId,
    );
  }, [isMyTurn, selectedHandCard, selectedTableGroups, myHand, tableGroups, myId]);

  const canTrailNow = useMemo(() => {
    if (!isMyTurn || !selectedHandCard) return false;
    return canPlayerTrail(myId, tableGroups);
  }, [isMyTurn, selectedHandCard, myId, tableGroups]);

  const suggestedGroupIds = useMemo(() => {
    if (!isMyTurn || !selectedHandCard) return [];
    return findBestCaptureSuggestion(selectedHandCard, tableGroups);
  }, [isMyTurn, selectedHandCard, tableGroups]);

  const toggleTableGroup = (groupId: string) => {
    if (!isMyTurn) return;
    soundEngine.playSelectPiece();
    setSelectedTableIds((prev) =>
      prev.includes(groupId)
        ? prev.filter((id) => id !== groupId)
        : [...prev, groupId],
    );
  };

  const handleSelectHandCard = (cardId: string) => {
    if (!isMyTurn) return;
    soundEngine.playSelectPiece();
    setSelectedHandCardId((prev) => (prev === cardId ? null : cardId));
    setSelectedTableIds([]);
  };

  const handleSmartPick = () => {
    if (suggestedGroupIds.length === 0) return;
    soundEngine.playClick();
    setSelectedTableIds(suggestedGroupIds);
  };

  const renderLastActionText = () => {
    const la = cardsState?.lastAction;
    if (!la) return null;
    if (la.action === 'sweep') return t.lastActionSweep(la.playerName);
    if (la.action === 'capture') return t.lastActionCapture(la.playerName);
    if (la.action === 'build') return t.lastActionBuild(la.playerName, la.buildValue || 0);
    return t.lastActionTrail(la.playerName);
  };

  const breakdown = cardsState?.scoreBreakdown || null;
  const winner = match.kingId
    ? match.players.find((p) => p.id === match.kingId) || null
    : null;

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold text-slate-800 min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300 shrink-0" aria-hidden="true">·</span>
            <span className="truncate font-mono-num">
              CARDS ·{' '}
              {totalDeals === 6
                ? t.cardsDealCounter(cardsState?.dealNumber || 1)
                : t
                    .cardsDealCounter(cardsState?.dealNumber || 1)
                    .replace('/6', `/${totalDeals}`)}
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
              title={t.cardsRulesBtn}
              className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-700 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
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

      <main className="flex-1 max-w-5xl w-full mx-auto px-2 sm:px-6 py-2.5 flex flex-col justify-between gap-2.5">
        {/* Top Opponents Bar + Hidden Face-Down Hands */}
        <section className="space-y-1.5">
          {opponents.length <= 1 ? (
            <div
              className={`bg-white rounded-2xl px-3 py-2 border-2 transition-all flex items-center justify-between gap-2 ${
                match.turnPlayerId === opponent.id && match.phase === 'PLAYING'
                  ? 'border-pink-500 shadow-sm'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center font-display font-bold text-xs text-white shrink-0 ${
                    opponent.isBot ? 'bg-emerald-600' : 'bg-pink-600'
                  }`}
                >
                  {opponent.isBot ? (
                    <Bot className="w-4 h-4" />
                  ) : (
                    opponent.name.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {opponent.isBot ? (
                        <span className="inline-flex items-center gap-1">
                          <span>Bot</span>
                          <BrandLogo />
                        </span>
                      ) : (
                        opponent.name
                      )}
                    </p>
                    {canUseVoice && voice.remoteMicEnabled && (
                      <span
                        className={`inline-flex items-center ${
                          voice.isRemoteSpeaking ? 'text-emerald-600' : 'text-sky-600'
                        }`}
                      >
                        {voice.isRemoteSpeaking ? (
                          <AudioLines className="w-3.5 h-3.5 animate-pulse" />
                        ) : (
                          <Mic className="w-3.5 h-3.5" />
                        )}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-medium text-slate-500 font-mono-num">
                    {t.collectedLabel}: {getPlayerMeta(opponent.id).capturedCount} ·{' '}
                    {t.sweepsLabel}: {getPlayerMeta(opponent.id).sweeps}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {match.turnPlayerId === opponent.id && match.phase === 'PLAYING' && (
                  <span className="text-[11px] font-bold text-pink-600">
                    {t.turnShort}
                  </span>
                )}
                {canUseVoice && voice.remoteMicEnabled && (
                  <button
                    type="button"
                    onClick={voice.onToggleSpeakerMute}
                    aria-label={
                      voice.speakerMuted ? t.speakerUnmuteLabel : t.speakerMuteLabel
                    }
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${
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
                )}
                <div className="flex items-center -space-x-2 rtl:space-x-reverse">
                  {Array.from({ length: getPlayerMeta(opponent.id).handCount }).map(
                    (_, idx) => (
                      <PlayingCardView key={idx} faceDown size="xs" />
                    ),
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div
              className={`grid gap-2 ${
                opponents.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
              }`}
            >
              {opponents.map((opp) => {
                const meta = getPlayerMeta(opp.id);
                const isTurn =
                  match.turnPlayerId === opp.id && match.phase === 'PLAYING';
                const badgeBg =
                  opp.isBot
                    ? 'bg-emerald-600'
                    : opp.colorRole === 'sky'
                      ? 'bg-sky-600'
                      : opp.colorRole === 'amber'
                        ? 'bg-amber-600'
                        : opp.colorRole === 'green'
                          ? 'bg-emerald-600'
                          : 'bg-pink-600';

                return (
                  <div
                    key={opp.id}
                    className={`bg-white rounded-2xl px-2.5 sm:px-3 py-2 border-2 transition-all flex flex-col justify-between gap-1 shadow-2xs ${
                      isTurn ? 'border-pink-500 shadow-xs' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div
                          className={`w-6 h-6 rounded-md flex items-center justify-center font-display font-bold text-[10px] text-white shrink-0 ${badgeBg}`}
                        >
                          {opp.isBot ? (
                            <Bot className="w-3.5 h-3.5" />
                          ) : (
                            opp.name.charAt(0).toUpperCase()
                          )}
                        </div>
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {opp.name}
                        </p>
                      </div>
                      {isTurn && (
                        <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse shrink-0" />
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono-num">
                      <span className="text-slate-800 font-bold">
                        {t.unoCardsLeft(meta.handCount)}
                      </span>
                      <span className="text-slate-500 truncate text-[9px] sm:text-[10px]">
                        {meta.capturedCount} Dapat · {meta.sweeps} Sapu
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {canUseVoice && voice.autoplayBlocked && voice.remoteMicEnabled && !voice.speakerMuted && (
          <button
            type="button"
            onClick={voice.onUnlockAudio}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <Headphones className="w-4 h-4" />
            <span>{t.voiceTapToHear}</span>
          </button>
        )}

        {/* Center Felt Card Table */}
        <section className="flex-1 min-h-[210px] rounded-3xl bg-[#0F5132] border-4 border-[#1B4332] shadow-inner p-3 sm:p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2 text-emerald-100/90 text-xs">
            <div className="flex items-center gap-2">
              <div className="relative">
                <PlayingCardView faceDown size="xs" />
                <span className="absolute -bottom-1 -end-1 px-1.5 py-0.5 rounded-md bg-slate-900 text-white font-mono-num text-[10px] font-bold border border-emerald-400">
                  {cardsState?.deckCount ?? 0}
                </span>
              </div>
              <span className="font-semibold text-emerald-50">
                {t.deckLabel}
              </span>
            </div>

            {cardsState?.lastAction && (
              <div className="flex items-center gap-1.5 text-end min-w-0">
                <span className="text-[11px] sm:text-xs font-semibold text-emerald-100 truncate">
                  {renderLastActionText()}
                </span>
                <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-white text-slate-900 shrink-0">
                  {cardsState.lastAction.playedCard.rank}
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 py-2">
            {tableGroups.length === 0 ? (
              <p className="text-xs sm:text-sm font-medium text-emerald-200/75">
                {t.tableCardsLabel}
              </p>
            ) : (
              tableGroups.map((grp) => {
                const isSelected = selectedTableIds.includes(grp.id);
                const isSuggested =
                  !canCaptureNow && suggestedGroupIds.includes(grp.id);

                if (grp.buildValue !== null) {
                  const ownerIsMe = grp.ownerId === myId;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => toggleTableGroup(grp.id)}
                      disabled={!isMyTurn}
                      className={`relative p-1.5 rounded-2xl border-2 transition-transform duration-150 cursor-pointer ${
                        isSelected
                          ? 'border-sky-400 bg-sky-900/50 -translate-y-1 shadow-lg'
                          : isSuggested
                            ? 'border-emerald-300 bg-emerald-800/60'
                            : 'border-amber-300/70 bg-emerald-950/50'
                      }`}
                    >
                      <div className="flex items-center -space-x-6 rtl:space-x-reverse">
                        {grp.cards.map((c) => (
                          <PlayingCardView key={c.id} card={c} size="sm" />
                        ))}
                      </div>
                      <span
                        className={`mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold font-mono-num text-white ${
                          ownerIsMe ? 'bg-emerald-600' : 'bg-pink-600'
                        }`}
                      >
                        <Layers className="w-2.5 h-2.5" />
                        <span>{t.buildTag(grp.buildValue)}</span>
                      </span>
                    </button>
                  );
                }

                const card = grp.cards[0];
                if (!card) return null;

                return (
                  <PlayingCardView
                    key={grp.id}
                    card={card}
                    size="md"
                    selected={isSelected}
                    highlighted={isSuggested}
                    onClick={isMyTurn ? () => toggleTableGroup(grp.id) : undefined}
                  />
                );
              })
            )}
          </div>

          <p className="text-center text-[11px] font-medium text-emerald-100/80">
            {isMyTurn
              ? selectedHandCard
                ? t.selectTableHint
                : t.selectHandHint
              : t.waitingPlayerTurn(currentTurnPlayer.name)}
          </p>
        </section>

        {/* Bottom Player Actions + Private Hand + Status Bar */}
        <section className="space-y-2">
          {isMyTurn && selectedHandCard && (
            <div className="bg-white border border-slate-200 rounded-2xl p-2 flex flex-wrap items-center justify-center gap-1.5 shadow-sm">
              <button
                type="button"
                disabled={!canCaptureNow}
                onClick={() => {
                  soundEngine.playSelectPiece();
                  onPlayCard('capture', selectedHandCard.id, selectedTableIds);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t.captureAction}</span>
              </button>

              {buildTarget !== null && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelectPiece();
                    onPlayCard('build', selectedHandCard.id, selectedTableIds);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{t.buildAction(buildTarget)}</span>
                </button>
              )}

              <button
                type="button"
                disabled={!canTrailNow}
                onClick={() => {
                  soundEngine.playMovePiece();
                  onPlayCard('trail', selectedHandCard.id, []);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Hand className="w-3.5 h-3.5" />
                <span>{t.trailAction}</span>
              </button>

              {suggestedGroupIds.length > 0 && !canCaptureNow && (
                <button
                  type="button"
                  onClick={handleSmartPick}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.smartPickAction}</span>
                </button>
              )}

              {selectedTableIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTableIds([])}
                  className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {t.clearSelect}
                </button>
              )}

              {!canTrailNow && (
                <p className="w-full text-center text-[11px] font-medium text-amber-700">
                  {t.buildLockHint}
                </p>
              )}
            </div>
          )}

          {/* Player's Own Hand at Bottom */}
          <div className="flex items-center justify-center gap-2 sm:gap-3 py-1">
            {myHand.map((card) => (
              <PlayingCardView
                key={card.id}
                card={card}
                size="lg"
                selected={selectedHandCardId === card.id}
                onClick={isMyTurn ? () => handleSelectHandCard(card.id) : undefined}
              />
            ))}
          </div>

          {/* Bottom Player Bar */}
          <div
            className={`bg-white rounded-2xl px-3 py-2 border-2 transition-all flex items-center justify-between gap-2 ${
              isMyTurn ? 'border-emerald-500 shadow-sm' : 'border-slate-200'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-display font-bold text-xs shrink-0">
                {me.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                  {me.name} ({t.youTag})
                </p>
                <p className="text-[11px] font-medium text-emerald-700 font-mono-num">
                  {t.collectedLabel}: {cardsState?.myCapturedCount || 0} ·{' '}
                  {t.sweepsLabel}: {cardsState?.mySweeps || 0}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isMyTurn && (
                <span className="text-[11px] font-bold text-emerald-700">
                  {t.yourTurnShort}
                </span>
              )}
              {canUseVoice && (
                <button
                  type="button"
                  onClick={voice.onToggleMic}
                  aria-label={voice.micEnabled ? t.micOnLabel : t.micOffLabel}
                  aria-pressed={voice.micEnabled}
                  className={`inline-flex items-center justify-center gap-1 min-h-[36px] px-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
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
              )}
            </div>
          </div>
        </section>
      </main>

      <CardsRulesModal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        t={t}
      />

      {match.phase === 'MATCH_OVER' && breakdown && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                <Crown className="w-4 h-4 text-amber-500" />
                <span>CARDS</span>
              </div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 pt-1">
                {winner ? t.matchWinner(winner.name) : t.cardsTieWinner}
              </h2>
              {match.players.length <= 2 ? (
                <p className="font-mono-num text-base font-extrabold text-slate-700">
                  {t.scoreLabel(p1.score, p2.score)}
                </p>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  {match.players.map((pl) => (
                    <span
                      key={pl.id}
                      className="px-2.5 py-0.5 rounded-lg bg-slate-100 border border-slate-200 font-mono-num text-xs font-bold text-slate-800"
                    >
                      {pl.name}: {pl.score}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="py-1 pe-2 text-start font-bold text-slate-500" />
                    {match.players.map((pl) => {
                      const colCls =
                        pl.colorRole === 'pink'
                          ? 'text-pink-600'
                          : pl.colorRole === 'sky'
                            ? 'text-sky-700'
                            : pl.colorRole === 'amber'
                              ? 'text-amber-700'
                              : 'text-emerald-700';
                      return (
                        <th
                          key={pl.id}
                          className={`py-1 px-1.5 text-end font-bold truncate max-w-[74px] ${colCls}`}
                        >
                          {pl.name}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  <tr>
                    <td className="py-1.5 pe-2 text-slate-700">{t.mostCardsRule}</td>
                    {match.players.map((pl) => (
                      <td key={pl.id} className="py-1.5 px-1.5 font-mono-num font-bold text-end whitespace-nowrap">
                        +{breakdown[pl.id]?.mostCardsPts || 0}{' '}
                        <span className="text-[10px] text-slate-400 font-normal">
                          ({breakdown[pl.id]?.totalCards || 0})
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pe-2 text-slate-700">{t.mostSpadesRule}</td>
                    {match.players.map((pl) => (
                      <td key={pl.id} className="py-1.5 px-1.5 font-mono-num font-bold text-end whitespace-nowrap">
                        +{breakdown[pl.id]?.mostSpadesPts || 0}{' '}
                        <span className="text-[10px] text-slate-400 font-normal">
                          ({breakdown[pl.id]?.spadesCount || 0})
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pe-2 text-slate-700">{t.bigCassinoRule}</td>
                    {match.players.map((pl) => (
                      <td key={pl.id} className="py-1.5 px-1.5 font-mono-num font-bold text-end">
                        +{breakdown[pl.id]?.bigCassinoPts || 0}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pe-2 text-slate-700">{t.littleCassinoRule}</td>
                    {match.players.map((pl) => (
                      <td key={pl.id} className="py-1.5 px-1.5 font-mono-num font-bold text-end">
                        +{breakdown[pl.id]?.littleCassinoPts || 0}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pe-2 text-slate-700">{t.acesRule}</td>
                    {match.players.map((pl) => (
                      <td key={pl.id} className="py-1.5 px-1.5 font-mono-num font-bold text-end">
                        +{breakdown[pl.id]?.acesPts || 0}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-1.5 pe-2 text-slate-700">{t.sweepsRule}</td>
                    {match.players.map((pl) => (
                      <td key={pl.id} className="py-1.5 px-1.5 font-mono-num font-bold text-end">
                        +{breakdown[pl.id]?.sweepsPts || 0}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t-2 border-slate-200">
                    <td className="pt-2 pe-2 font-display font-extrabold text-slate-900 text-sm">
                      {t.totalPointsLabel}
                    </td>
                    {match.players.map((pl) => {
                      const colCls =
                        pl.colorRole === 'pink'
                          ? 'text-pink-600'
                          : pl.colorRole === 'sky'
                            ? 'text-sky-700'
                            : pl.colorRole === 'amber'
                              ? 'text-amber-700'
                              : 'text-emerald-700';
                      return (
                        <td
                          key={pl.id}
                          className={`pt-2 px-1.5 font-mono-num font-extrabold text-base text-end ${colCls}`}
                        >
                          {breakdown[pl.id]?.totalPoints || 0}
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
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
