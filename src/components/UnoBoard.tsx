import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  AudioLines,
  Bot,
  Crown,
  Flame,
  Headphones,
  HelpCircle,
  Layers,
  Mic,
  MicOff,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  VolumeX,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  MatchRoom,
  UnoCard,
  UnoColor,
  VoiceControlProps,
} from '../types/game.ts';
import { isUnoCardPlayable, UNO_COLORS } from '../utils/unoRules.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { UnoCardView } from './UnoCardView.tsx';
import { UnoRulesModal } from './UnoRulesModal.tsx';

interface UnoBoardProps {
  match: MatchRoom;
  myId: string;
  onPlayCard: (cardId: string, chosenColor?: UnoColor) => void;
  onDrawCard: () => void;
  onPassTurn: () => void;
  onPickColor: (color: UnoColor) => void;
  onShoutUno: () => void;
  onCatchUno: () => void;
  onRespondWd4: (choice: 'accept' | 'challenge') => void;
  onReplay: () => void;
  onLeaveMatch: () => void;
  voice: VoiceControlProps;
  t: Translations;
}

const COLOR_DOT_CLASSES: Record<UnoColor, string> = {
  red: 'bg-[#DC2626] border-red-300',
  yellow: 'bg-[#FACC15] border-yellow-200',
  green: 'bg-[#16A34A] border-emerald-300',
  blue: 'bg-[#2563EB] border-sky-300',
};

const COLOR_BUTTON_CLASSES: Record<UnoColor, string> = {
  red: 'bg-[#DC2626] hover:bg-red-700 text-white border-red-400',
  yellow: 'bg-[#FACC15] hover:bg-yellow-500 text-slate-900 border-yellow-300',
  green: 'bg-[#16A34A] hover:bg-green-700 text-white border-emerald-400',
  blue: 'bg-[#2563EB] hover:bg-blue-700 text-white border-sky-400',
};

export function UnoBoard({
  match,
  myId,
  onPlayCard,
  onDrawCard,
  onPassTurn,
  onPickColor,
  onShoutUno,
  onCatchUno,
  onRespondWd4,
  onReplay,
  onLeaveMatch,
  voice,
  t,
}: UnoBoardProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [pendingWildCard, setPendingWildCard] = useState<UnoCard | null>(null);

  const unoState = match.unoState;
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
  const isGroupMatch = match.players.length > 2;
  const canUseVoice = !isGroupMatch && !opponents.some((p) => p.isBot);

  const isMyTurn = match.turnPlayerId === myId && match.phase === 'PLAYING';
  const currentTurnPlayer =
    match.players.find((p) => p.id === match.turnPlayerId) || p1;

  useEffect(() => {
    setPendingWildCard(null);
  }, [match.turnPlayerId, match.phase, unoState?.discardTop?.id]);

  if (!unoState) return null;

  const myHand = unoState.myHand;
  const discardTop = unoState.discardTop;
  const activeColor = unoState.activeColor;
  const awaitingMyInitialColor = unoState.awaitingColorChoiceBy === myId;
  const pendingDrawn = unoState.pendingDrawnCard;
  const pendingWd4ForMe =
    unoState.pendingWd4 && unoState.pendingWd4.targetId === myId
      ? unoState.pendingWd4
      : null;

  const canActNormally =
    isMyTurn &&
    !unoState.awaitingColorChoiceBy &&
    !unoState.pendingWd4 &&
    !pendingDrawn;

  const isCardCurrentlyPlayable = (card: UnoCard) => {
    if (!isMyTurn || unoState.awaitingColorChoiceBy || unoState.pendingWd4) {
      return false;
    }
    if (pendingDrawn) {
      return card.id === pendingDrawn.id;
    }
    return isUnoCardPlayable(card, discardTop, activeColor);
  };

  const handleCardTap = (card: UnoCard) => {
    if (!isCardCurrentlyPlayable(card)) return;
    soundEngine.playSelectPiece();
    if (card.color === 'wild') {
      setPendingWildCard(card);
    } else {
      onPlayCard(card.id);
    }
  };

  const getUnoHandCount = (playerId: string) => {
    const meta = unoState.playersMeta?.find((m) => m.id === playerId);
    if (meta) return meta.handCount;
    if (playerId === myId) return myHand.length;
    return unoState.opponentHandCount;
  };

  const canShoutUno =
    match.phase === 'PLAYING' &&
    myHand.length <= 2 &&
    !unoState.unoCalledBy.includes(myId);

  const iCalledUno = unoState.unoCalledBy.includes(myId) && myHand.length <= 2;
  const opponentHandCount = getUnoHandCount(opponent.id);
  const opponentCalledUno =
    unoState.unoCalledBy.includes(opponent.id) && opponentHandCount <= 2;
  const canCatchOpponent =
    match.phase === 'PLAYING' && unoState.unoVulnerablePlayerId === opponent.id;

  const renderLastAction = () => {
    const la = unoState.lastAction;
    if (!la) return null;
    switch (la.type) {
      case 'play':
        return t.unoLastPlay(la.playerName);
      case 'draw':
        return t.unoLastDraw(la.playerName);
      case 'pass':
        return t.unoLastPass(la.playerName);
      case 'uno':
        return t.unoLastShout(la.playerName);
      case 'catch': {
        const target =
          match.players.find((p) => p.id !== la.playerId)?.name || opponent.name;
        return t.unoLastCatch(la.playerName, target);
      }
      case 'wd4_accept':
        return t.unoLastWd4Accept(la.playerName);
      case 'wd4_challenge_win': {
        const bluffer =
          match.players.find((p) => p.id !== la.playerId)?.name || opponent.name;
        return t.unoLastWd4Win(la.playerName, bluffer);
      }
      case 'wd4_challenge_lose':
        return t.unoLastWd4Lose(la.playerName);
      case 'start_color':
        return t.unoLastStartColor(
          la.playerName,
          la.chosenColor ? t.unoColors[la.chosenColor] : '',
        );
      default:
        return null;
    }
  };

  const breakdown = unoState.scoreBreakdown;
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
            <span className="inline-flex items-center gap-1.5 truncate">
              <span className="px-1.5 py-0.5 rounded-md bg-red-600 text-amber-300 font-display font-black italic text-[11px] leading-none">
                UNO
              </span>
              <span className="font-mono-num text-slate-500 text-xs">
                {t.deckLabel}: {unoState.deckCount}
              </span>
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
              className="w-9 h-9 rounded-xl bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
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
        {/* Top Opponents Bar + Hidden UNO Cards */}
        <section className="space-y-1.5">
          {opponents.length <= 1 ? (
            <>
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
                      opponent.name.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {opponent.name}
                      </p>
                      {opponentCalledUno && (
                        <span className="px-1.5 py-0.5 rounded-md bg-red-600 text-amber-300 font-display font-black italic text-[10px]">
                          UNO!
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono-num">
                      {t.unoCardsLeft(opponentHandCount)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {canCatchOpponent && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playRuleNotice();
                        onCatchUno();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-extrabold shadow-sm cursor-pointer animate-pulse"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{t.unoCatchBtn}</span>
                    </button>
                  )}

                  {canUseVoice && (
                    <div className="flex items-center gap-1">
                      {voice.remoteMicEnabled ? (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-lg ${
                            voice.isRemoteSpeaking
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <AudioLines className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <MicOff className="w-3.5 h-3.5 text-slate-300" />
                      )}
                      <button
                        type="button"
                        onClick={voice.onToggleSpeakerMute}
                        aria-label={
                          voice.speakerMuted ? t.speakerUnmuteLabel : t.speakerMuteLabel
                        }
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${
                          voice.speakerMuted
                            ? 'bg-pink-50 border-pink-200 text-pink-600'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {voice.speakerMuted ? (
                          <VolumeX className="w-3.5 h-3.5" />
                        ) : (
                          <Headphones className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Face-down Opponent Hand Fan */}
              <div className="flex items-center justify-center -space-x-3 rtl:space-x-reverse min-h-[54px] overflow-x-auto py-0.5">
                {Array.from({ length: Math.min(opponentHandCount, 12) }).map((_, idx) => (
                  <div key={idx} className="shrink-0">
                    <UnoCardView faceDown size="xs" />
                  </div>
                ))}
                {opponentHandCount > 12 && (
                  <span className="ms-4 px-2 py-0.5 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-mono-num font-bold">
                    +{opponentHandCount - 12}
                  </span>
                )}
              </div>
            </>
          ) : (
            <div
              className={`grid gap-2 ${
                opponents.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
              }`}
            >
              {opponents.map((opp) => {
                const oppCount = getUnoHandCount(opp.id);
                const oppTurn =
                  match.turnPlayerId === opp.id && match.phase === 'PLAYING';
                const oppCalled =
                  unoState.unoCalledBy.includes(opp.id) && oppCount <= 2;
                const oppVulnerable =
                  match.phase === 'PLAYING' &&
                  unoState.unoVulnerablePlayerId === opp.id;
                const badgeBg = opp.isBot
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
                      oppTurn ? 'border-pink-500 shadow-xs' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div
                          className={`w-6 h-6 rounded-md flex items-center justify-center font-display font-bold text-[10px] text-white shrink-0 ${badgeBg}`}
                        >
                          {opp.isBot ? (
                            <Bot className="w-3.5 h-3.5" />
                          ) : (
                            opp.name.slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {opp.name}
                        </p>
                      </div>
                      {oppCalled ? (
                        <span className="px-1.5 py-0.5 rounded bg-red-600 text-amber-300 font-display font-black italic text-[9px] shrink-0">
                          UNO!
                        </span>
                      ) : oppTurn ? (
                        <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse shrink-0" />
                      ) : null}
                    </div>

                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono-num">
                      <span className="font-bold text-slate-800">
                        {t.unoCardsLeft(oppCount)}
                      </span>
                      <span className="text-slate-500 font-bold">
                        {opp.score} Pts
                      </span>
                    </div>

                    {oppVulnerable && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playRuleNotice();
                          onCatchUno();
                        }}
                        className="w-full mt-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-amber-400 hover:bg-amber-500 text-slate-950 text-[10px] font-extrabold cursor-pointer animate-pulse"
                      >
                        <AlertTriangle className="w-3 h-3" />
                        <span>{t.unoCatchBtn}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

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
        </section>

        {/* Center UNO Felt Table */}
        <section className="flex-1 bg-emerald-900 rounded-3xl border-4 border-emerald-950/70 shadow-inner p-3.5 sm:p-5 flex flex-col justify-between gap-3">
          {/* Top info row: Active Color + Direction (for 3-4p) + Last Action */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex items-center gap-2 bg-emerald-950/60 px-3 py-1 rounded-xl border border-emerald-700/60">
                <span className="text-[11px] font-bold text-emerald-200">
                  {t.unoActiveColorLabel}:
                </span>
                <span
                  className={`w-3.5 h-3.5 rounded-full border ${COLOR_DOT_CLASSES[activeColor]}`}
                />
                <span className="text-xs font-extrabold text-white">
                  {t.unoColors[activeColor]}
                </span>
              </div>

              {isGroupMatch && (
                <div className="inline-flex items-center gap-1 bg-emerald-950/60 px-2.5 py-1 rounded-xl border border-emerald-700/60 text-[11px] font-bold text-emerald-100">
                  {(unoState.playDirection ?? 1) === 1 ? (
                    <>
                      <RotateCw className="w-3.5 h-3.5 text-amber-300" />
                      <span>{t.unoDirectionClockwise}</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                      <span>{t.unoDirectionCounter}</span>
                    </>
                  )}
                </div>
              )}
            </div>

            {renderLastAction() && (
              <span className="text-[11px] font-semibold text-amber-200 bg-emerald-950/60 px-2.5 py-1 rounded-xl border border-emerald-700/50 truncate max-w-full">
                {renderLastAction()}
              </span>
            )}
          </div>

          {/* Center Draw Pile & Discard Pile */}
          <div className="flex items-center justify-center gap-6 sm:gap-10 py-2">
            <div className="flex flex-col items-center gap-1.5">
              <UnoCardView
                faceDown
                size="lg"
                onClick={canActNormally ? () => {
                  soundEngine.playSelectPiece();
                  onDrawCard();
                } : undefined}
                disabled={!canActNormally}
                ariaLabel={t.unoDrawBtn}
              />
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelectPiece();
                  onDrawCard();
                }}
                disabled={!canActNormally}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                  canActNormally
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer shadow-sm'
                    : 'bg-emerald-950/50 text-emerald-300/60 cursor-default'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>{t.unoDrawBtn}</span>
              </button>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <UnoCardView
                card={discardTop}
                size="lg"
                activeColor={activeColor}
              />
              <span className="text-[11px] font-mono-num text-emerald-200 font-semibold">
                {t.unoColors[activeColor]}
              </span>
            </div>
          </div>

          {/* Dynamic Prompts Inside Table */}
          {awaitingMyInitialColor && (
            <div className="bg-emerald-950/80 border border-amber-400/60 rounded-2xl p-3 space-y-2 text-center">
              <p className="text-xs font-bold text-amber-200">{t.unoPickColorTitle}</p>
              <div className="grid grid-cols-4 gap-2">
                {UNO_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onPickColor(color);
                    }}
                    className={`py-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-transform active:scale-95 ${COLOR_BUTTON_CLASSES[color]}`}
                  >
                    {t.unoColors[color]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {pendingDrawn && isMyTurn && !pendingWildCard && (
            <div className="bg-emerald-950/85 border border-amber-300/60 rounded-2xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <UnoCardView card={pendingDrawn} size="sm" playable />
                <p className="text-xs font-semibold text-white max-w-xs">
                  {t.unoDrawnPrompt}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    if (pendingDrawn.color === 'wild') {
                      setPendingWildCard(pendingDrawn);
                    } else {
                      onPlayCard(pendingDrawn.id);
                    }
                  }}
                  className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors"
                >
                  {t.unoPlayDrawnBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onPassTurn();
                  }}
                  className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  {t.unoPassBtn}
                </button>
              </div>
            </div>
          )}

          {pendingWd4ForMe && (
            <div className="bg-red-950/90 border-2 border-amber-400 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <h3 className="font-display font-extrabold text-sm">
                  {t.unoWd4PromptTitle}
                </h3>
              </div>
              <p className="text-xs text-red-100 leading-relaxed">
                {t.unoWd4PromptBody(
                  match.players.find((p) => p.id === pendingWd4ForMe.playedById)
                    ?.name || opponent.name,
                  t.unoColors[pendingWd4ForMe.previousColor],
                )}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onRespondWd4('accept');
                  }}
                  className="py-2.5 px-3 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-extrabold cursor-pointer transition-colors"
                >
                  {t.unoAcceptWd4Btn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playRuleNotice();
                    onRespondWd4('challenge');
                  }}
                  className="py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors"
                >
                  {t.unoChallengeWd4Btn}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Bottom Private Hand + UNO Shout Button + Player Bar */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-bold shrink-0 ${
                  isMyTurn
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>
                  {isMyTurn
                    ? t.yourTurnShort
                    : t.waitingPlayerTurn(currentTurnPlayer.name)}
                </span>
              </span>
              <span className="text-[11px] text-slate-500 truncate hidden sm:inline">
                {t.unoTapPlayHint}
              </span>
            </div>

            {canShoutUno ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playRoundWin();
                  onShoutUno();
                }}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-red-600 hover:bg-red-700 text-amber-300 font-display font-black italic text-xs shadow-md cursor-pointer animate-bounce shrink-0"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{t.unoShoutBtn}</span>
              </button>
            ) : iCalledUno ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 text-[11px] font-extrabold shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{t.unoShoutedBadge}</span>
              </span>
            ) : (
              <span className="text-[11px] text-slate-500 font-mono-num shrink-0">
                {t.unoCardsLeft(myHand.length)}
              </span>
            )}
          </div>

          {/* Private Hand Cards */}
          <div className="bg-white rounded-2xl border border-slate-200 p-2.5 sm:p-3">
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
              {myHand.map((card) => {
                const playable = isCardCurrentlyPlayable(card);
                return (
                  <UnoCardView
                    key={card.id}
                    card={card}
                    size="md"
                    playable={playable}
                    dimmed={isMyTurn && !playable && !pendingWd4ForMe && !awaitingMyInitialColor}
                    disabled={!playable}
                    onClick={() => handleCardTap(card)}
                  />
                );
              })}
            </div>
          </div>

          {/* Bottom Player Bar */}
          <div
            className={`bg-white rounded-2xl px-3 py-2 border-2 transition-all flex items-center justify-between gap-2 ${
              isMyTurn ? 'border-emerald-500 shadow-sm' : 'border-slate-200'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                {me.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                  {me.name} <span className="text-slate-400 font-normal">({t.youTag})</span>
                </p>
                <p className="text-[11px] text-slate-500 font-mono-num">
                  {t.unoCardsLeft(myHand.length)}
                </p>
              </div>
            </div>

            {canUseVoice && (
              <button
                type="button"
                onClick={voice.onToggleMic}
                aria-label={voice.micEnabled ? t.micOnLabel : t.micOffLabel}
                aria-pressed={voice.micEnabled}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[36px] px-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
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
                <span>{voice.micEnabled ? t.micOnLabel : t.micLabel}</span>
              </button>
            )}
          </div>
        </section>
      </main>

      {/* Wild Color Choice Modal */}
      {pendingWildCard && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingWildCard(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55"
        >
          <div className="w-full max-w-xs bg-white border border-slate-200 rounded-3xl shadow-2xl p-5 space-y-4 text-center">
            <div className="flex justify-center">
              <UnoCardView card={pendingWildCard} size="md" />
            </div>
            <h3 className="font-display text-base font-extrabold text-slate-900">
              {t.unoPickColorTitle}
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {UNO_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    const cardId = pendingWildCard.id;
                    setPendingWildCard(null);
                    onPlayCard(cardId, color);
                  }}
                  className={`py-3 rounded-xl border text-sm font-extrabold cursor-pointer transition-transform active:scale-95 ${COLOR_BUTTON_CLASSES[color]}`}
                >
                  {t.unoColors[color]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPendingWildCard(null)}
              className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {t.cancelLabel}
            </button>
          </div>
        </div>
      )}

      {/* Official UNO End-of-Game Scorecard Modal */}
      {match.phase === 'MATCH_OVER' && breakdown && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/55">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white border-2 border-slate-200 rounded-3xl shadow-2xl p-5 sm:p-6 space-y-4">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center">
                <Crown className="w-7 h-7 text-amber-500" />
              </div>
              <p className="text-xs font-bold text-amber-600">{t.kingBadge}</p>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                {winner ? t.matchWinner(winner.name) : t.cardsTieWinner}
              </h2>
              {match.players.length <= 2 ? (
                <p className="font-mono-num text-base font-bold text-slate-700">
                  {p1.name} <span className="text-emerald-600">{p1.score}</span> –{' '}
                  <span className="text-pink-600">{p2.score}</span> {p2.name}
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

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">{t.unoNumberPtsRule}</span>
                <span className="font-mono-num font-bold text-slate-900">
                  +{breakdown.numberPoints}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">{t.unoActionPtsRule}</span>
                <span className="font-mono-num font-bold text-slate-900">
                  +{breakdown.actionPoints}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">{t.unoWildPtsRule}</span>
                <span className="font-mono-num font-bold text-slate-900">
                  +{breakdown.wildPoints}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm">
                <span className="font-display font-bold text-slate-900">
                  {t.totalPointsLabel}
                </span>
                <span className="font-mono-num font-extrabold text-emerald-700">
                  {breakdown.totalPoints} pts
                </span>
              </div>
            </div>

            {breakdown.loserCards.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-500 text-center">
                  {t.unoCardsLeft(breakdown.loserRemainingCount)}
                </p>
                <div className="flex flex-wrap justify-center gap-1">
                  {breakdown.loserCards.map((c) => (
                    <UnoCardView key={c.id} card={c} size="xs" />
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={onReplay}
                className="flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.replay}</span>
              </button>
              <button
                type="button"
                onClick={onLeaveMatch}
                className="flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                <span>{t.backToGames}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <UnoRulesModal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        t={t}
      />
    </div>
  );
}
