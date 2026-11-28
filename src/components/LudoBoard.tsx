import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Crown,
  HelpCircle,
  RotateCw,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  Language,
  LudoCardSlot,
  MatchRoom,
  VoiceControlProps,
} from '../types/game.ts';
import { LUDO_COLOR_THEME } from '../utils/ludoRules.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { LudoArena3D } from './LudoArena3D.tsx';
import { LudoRulesModal } from './LudoRulesModal.tsx';
import { ProfileMenu } from './ProfileMenu.tsx';

interface LudoBoardProps {
  match: MatchRoom;
  myId: string;
  onPickCard: (slotIndex: number) => void;
  onMoveToken: (tokenIndex: number) => void;
  onReplay: () => void;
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

function PipPattern({ value, colorHex }: { value: number; colorHex: string }) {
  // 3x3 mini pip grid positions for 1..6 (like domino/number dots, purely on square card face)
  const activeDots = new Set<number>();
  if (value === 1) activeDots.add(4);
  else if (value === 2) [0, 8].forEach((n) => activeDots.add(n));
  else if (value === 3) [0, 4, 8].forEach((n) => activeDots.add(n));
  else if (value === 4) [0, 2, 6, 8].forEach((n) => activeDots.add(n));
  else if (value === 5) [0, 2, 4, 6, 8].forEach((n) => activeDots.add(n));
  else if (value === 6) [0, 2, 3, 5, 6, 8].forEach((n) => activeDots.add(n));

  return (
    <div className="grid grid-cols-3 gap-0.5 w-5 h-5" aria-hidden="true">
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className="w-1 h-1 rounded-full transition-opacity"
          style={{
            backgroundColor: colorHex,
            opacity: activeDots.has(idx) ? 0.9 : 0,
          }}
        />
      ))}
    </div>
  );
}

interface HalalSquareCardProps {
  card: LudoCardSlot;
  canClick: boolean;
  accentHex: string;
  shuffling: boolean;
  onClick: () => void;
}

function HalalSquareCard({
  card,
  canClick,
  accentHex,
  shuffling,
  onClick,
}: HalalSquareCardProps) {
  return (
    <div
      className={`w-11 h-11 sm:w-12 sm:h-12 shrink-0 flex items-center justify-center transition-transform duration-300 ${
        shuffling ? '-translate-y-1' : 'translate-y-0'
      }`}
    >
      <button
        type="button"
        disabled={!canClick || card.flipped}
        onClick={onClick}
        aria-label={card.flipped && card.value ? `${card.value}` : 'IMAJOY Card'}
        className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl select-none transition-transform duration-150 ${
          canClick && !card.flipped
            ? 'cursor-pointer hover:-translate-y-0.5 active:scale-95'
            : 'cursor-default'
        }`}
        style={{ perspective: '600px' }}
      >
        <div
          className="relative w-full h-full rounded-xl transition-transform duration-300"
          style={{
            transformStyle: 'preserve-3d',
            transform: card.flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          }}
        >
          {/* Card Back: IMAJOY Logo */}
          <div
            style={{
              backfaceVisibility: 'hidden',
              borderColor: canClick ? accentHex : '#CBD5E1',
            }}
            className={`absolute inset-0 rounded-xl bg-white border-2 shadow-sm flex flex-col items-center justify-center overflow-hidden ${
              canClick ? 'ring-2 ring-offset-1 ring-emerald-400/70' : 'opacity-90'
            }`}
          >
            <div className="w-full h-full bg-gradient-to-br from-slate-50 via-white to-emerald-50/70 flex flex-col items-center justify-center p-0.5">
              <span
                dir="ltr"
                className="font-display font-black tracking-tighter text-[9px] sm:text-[10px] leading-none"
              >
                <span className="text-emerald-600">IM</span>
                <span className="text-pink-500">A</span>
                <span className="text-sky-500">JO</span>
                <span className="text-pink-500">Y</span>
              </span>
              <span className="mt-1 w-4 h-0.5 rounded-full bg-gradient-to-r from-emerald-500 via-pink-500 to-sky-500" />
            </div>
          </div>

          {/* Card Front: Revealed Value (1-6) */}
          <div
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              borderColor: accentHex,
            }}
            className="absolute inset-0 rounded-xl bg-white border-2 shadow-md flex flex-col items-center justify-center gap-0.5"
          >
            <span
              className="font-display font-black text-base sm:text-lg leading-none tabular-nums"
              style={{ color: accentHex }}
            >
              {card.value ?? '?'}
            </span>
            {card.value ? (
              <PipPattern value={card.value} colorHex={accentHex} />
            ) : null}
          </div>
        </div>
      </button>
    </div>
  );
}

export function LudoBoard({
  match,
  myId,
  onPickCard,
  onMoveToken,
  onReplay,
  onLeaveMatch,
  muted,
  onToggleMute,
  motionEnabled,
  onToggleMotion,
  voice,
  lang,
  onToggleLang,
  t,
}: LudoBoardProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [rotateStepTrigger, setRotateStepTrigger] = useState(0);
  const [shufflingAnim, setShufflingAnim] = useState(false);

  const ludo = match.ludoState;
  const prevNonceRef = useRef<number>(ludo?.shuffleNonce ?? 0);
  const prevDrawnRef = useRef<number | null>(ludo?.drawnValue ?? null);
  const prevActionRef = useRef<string>('');
  const prevPhaseRef = useRef<string>(match.phase);

  // Trigger visual card shuffle pulse & sound whenever shuffleNonce increments
  useEffect(() => {
    if (!ludo) return;
    if (ludo.shuffleNonce !== prevNonceRef.current) {
      prevNonceRef.current = ludo.shuffleNonce;
      setShufflingAnim(true);
      soundEngine.playLudoCardShuffle();
      const timer = setTimeout(() => setShufflingAnim(false), 380);
      return () => clearTimeout(timer);
    }
  }, [ludo?.shuffleNonce]);

  // Trigger sound effects on card flip, capture, home finish, win
  useEffect(() => {
    if (!ludo) return;
    if (ludo.drawnValue !== null && ludo.drawnValue !== prevDrawnRef.current) {
      soundEngine.playLudoCardFlip(ludo.drawnValue);
    }
    prevDrawnRef.current = ludo.drawnValue;

    const actionSig = JSON.stringify(ludo.lastAction || null);
    if (actionSig !== prevActionRef.current && ludo.lastAction) {
      prevActionRef.current = actionSig;
      if (ludo.lastAction.type === 'move') {
        if (ludo.lastAction.capturedNames && ludo.lastAction.capturedNames.length > 0) {
          soundEngine.playLudoCapture();
        } else if (ludo.lastAction.reachedHome) {
          soundEngine.playLudoHome();
        } else {
          soundEngine.playLudoHop(ludo.lastAction.cardValue || 1);
        }
      } else if (ludo.lastAction.type === 'no_moves' || ludo.lastAction.type === 'three_sixes') {
        soundEngine.playRuleNotice();
      }
    }

    if (match.phase === 'MATCH_OVER' && prevPhaseRef.current !== 'MATCH_OVER') {
      soundEngine.playLudoWin();
    }
    prevPhaseRef.current = match.phase;
  }, [ludo, match.phase]);

  if (!ludo) return null;

  const me = ludo.players.find((p) => p.id === myId) || ludo.players[0];
  const turnPlayer =
    ludo.players.find((p) => p.id === match.turnPlayerId) || ludo.players[0];
  const isMyTurn = match.phase === 'PLAYING' && match.turnPlayerId === myId;
  const canDrawCard = isMyTurn && ludo.phaseStep === 'draw';
  const canMoveToken = isMyTurn && ludo.phaseStep === 'move';
  const activeTheme = LUDO_COLOR_THEME[turnPlayer.color];
  const winnerPlayer = ludo.winnerId
    ? ludo.players.find((p) => p.id === ludo.winnerId) || null
    : null;

  let statusText = '';
  if (shufflingAnim) {
    statusText = t.ludoShufflingLabel;
  } else if (canDrawCard) {
    statusText = t.ludoTapCardHint;
  } else if (canMoveToken) {
    statusText = t.ludoPickTokenHint;
  } else if (ludo.phaseStep === 'draw') {
    statusText = t.ludoWaitCardHint(turnPlayer.name);
  } else {
    statusText = t.ludoWaitMoveHint(turnPlayer.name);
  }

  let noticeBanner: string | null = null;
  if (ludo.lastAction) {
    if (ludo.lastAction.type === 'no_moves' && ludo.lastAction.cardValue) {
      noticeBanner = t.ludoNoMovesNotice(
        ludo.lastAction.playerName,
        ludo.lastAction.cardValue,
      );
    } else if (ludo.lastAction.type === 'three_sixes') {
      noticeBanner = t.ludoThreeSixesNotice(ludo.lastAction.playerName);
    } else if (
      ludo.lastAction.capturedNames &&
      ludo.lastAction.capturedNames.length > 0
    ) {
      noticeBanner = t.ludoCaptureNotice(
        ludo.lastAction.playerName,
        ludo.lastAction.capturedNames.join(', '),
      );
    } else if (ludo.lastAction.reachedHome) {
      noticeBanner = t.ludoReachedHomeNotice(ludo.lastAction.playerName);
    }
  }

  return (
    <div className="h-[100dvh] w-full bg-[#F4F7F9] flex flex-col overflow-hidden">
      {/* Slim Header */}
      <header className="bg-white border-b border-slate-200 px-2.5 sm:px-5 py-2 shrink-0">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-display text-xs sm:text-sm font-bold text-slate-800 truncate">
              {t.ludoTitle}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setRotateStepTrigger((n) => n + 1);
              }}
              aria-label="Rotate board"
              title="Rotate 90°"
              className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setRulesOpen(true);
              }}
              aria-label={t.cardsRulesBtn}
              className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-700 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={t.soundLabel}
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-slate-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-600" />
              )}
            </button>

            <button
              type="button"
              onClick={onLeaveMatch}
              aria-label={t.backToGames}
              className="inline-flex items-center gap-1 px-2.5 h-8 sm:h-9 rounded-xl bg-white border border-slate-200 hover:bg-pink-50 hover:border-pink-200 text-xs font-semibold text-slate-700 hover:text-pink-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              <span className="hidden xs:inline sm:inline">{t.backToGames}</span>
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
              canUseMic={
                ludo.players.length === 2 && !ludo.players.some((p) => p.isBot)
              }
              onExit={onLeaveMatch}
              exitLabel={t.backToGames}
              t={t}
            />
          </div>
        </div>
      </header>

      {/* Compact 2-4 Player Strip */}
      <div className="bg-white/95 border-b border-slate-200 px-2 sm:px-4 py-1.5 shrink-0">
        <div
          className={`max-w-5xl mx-auto grid gap-1.5 sm:gap-2 ${
            ludo.players.length === 2
              ? 'grid-cols-2'
              : ludo.players.length === 3
                ? 'grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          {ludo.players.map((pl) => {
            const theme = LUDO_COLOR_THEME[pl.color];
            const active =
              match.phase === 'PLAYING' && match.turnPlayerId === pl.id;
            const isSelf = pl.id === myId;

            return (
              <div
                key={pl.id}
                className={`flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-xl border transition-all min-w-0 ${
                  active
                    ? 'bg-white shadow-xs border-2'
                    : 'bg-slate-50/70 border-slate-200 opacity-85'
                }`}
                style={{
                  borderColor: active ? theme.hex : undefined,
                }}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-white shadow-2xs"
                    style={{ backgroundColor: theme.hex }}
                  />
                  <span className="text-[11px] sm:text-xs font-bold text-slate-900 truncate">
                    {pl.name}
                    {isSelf ? ` (${t.youTag})` : ''}
                  </span>
                </div>

                {/* 4 mini token progress dots */}
                <div className="flex items-center gap-0.5 shrink-0" title={`${pl.finishedCount}/4`}>
                  {[0, 1, 2, 3].map((dotIdx) => {
                    const done = dotIdx < pl.finishedCount;
                    return (
                      <span
                        key={dotIdx}
                        className="w-2 h-2 rounded-full border"
                        style={{
                          backgroundColor: done ? theme.hex : '#FFFFFF',
                          borderColor: theme.hex,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Fixed-Tilt 3D Board Viewport (Local Horizontal Turn Only) */}
      <main className="relative flex-1 min-h-0 w-full">
        <LudoArena3D
          ludo={ludo}
          myId={myId}
          turnPlayerId={match.turnPlayerId}
          rotateStepTrigger={rotateStepTrigger}
          onSelectToken={onMoveToken}
        />

        {/* Floating Subtle Action Notice */}
        {noticeBanner && (
          <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-xl bg-white border border-slate-200 shadow-sm text-[11px] sm:text-xs font-bold text-slate-800 whitespace-nowrap max-w-[92vw] truncate">
            {noticeBanner}
          </div>
        )}
      </main>

      {/* Bottom Compact Halal 4-Card Dock (Fixed height so WebGL never resizes/flashes) */}
      <footer className="bg-white border-t border-slate-200 px-2.5 sm:px-5 py-2 shrink-0 min-h-[96px] sm:min-h-[68px] flex items-center">
        <div className="max-w-4xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          {/* Status + Turn Indicator */}
          <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto justify-center sm:justify-start h-6">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: activeTheme.hex }}
            />
            <span className="text-xs sm:text-sm font-bold text-slate-800 truncate">
              {statusText}
            </span>
            {ludo.drawnValue !== null && (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-black text-white shrink-0 tabular-nums"
                style={{ backgroundColor: activeTheme.hex }}
              >
                {ludo.drawnValue}
              </span>
            )}
            {ludo.lastAction?.bonusTurn && ludo.phaseStep === 'draw' && (
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 text-[11px] font-bold shrink-0">
                <Sparkles className="w-3 h-3" />
                <span>{t.ludoBonusTurnNotice}</span>
              </span>
            )}
          </div>

          {/* 4 Small Square Flipping Cards + Fixed-width Shuffle Indicator slot */}
          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-1 sm:gap-1.5 shrink-0 justify-center mx-auto"
              aria-label="Halal Ludo Cards"
            >
              {[0, 1, 2, 3].map((pos) => {
                const card = ludo.cards.find((c) => c.visualPos === pos);
                if (!card) return <div key={pos} className="w-11 h-11" />;
                return (
                  <HalalSquareCard
                    key={card.cardId}
                    card={card}
                    canClick={canDrawCard}
                    accentHex={activeTheme.hex}
                    shuffling={shufflingAnim}
                    onClick={() => canDrawCard && onPickCard(card.slotIndex)}
                  />
                );
              })}
            </div>

            <div className="w-4 h-4 flex items-center justify-center shrink-0">
              {shufflingAnim && (
                <Shuffle className="w-4 h-4 text-emerald-600 animate-spin" />
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Match Over Modal */}
      {match.phase === 'MATCH_OVER' && winnerPlayer && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl space-y-5 text-center">
            <div className="space-y-2">
              <div
                className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center text-white shadow-md"
                style={{
                  backgroundColor: LUDO_COLOR_THEME[winnerPlayer.color].hex,
                }}
              >
                <Crown className="w-7 h-7" />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
                {t.kingBadge}
              </p>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                {t.matchWinner(winnerPlayer.name)}
              </h2>
            </div>

            <div className="space-y-2 text-start">
              {ludo.players.map((pl) => {
                const theme = LUDO_COLOR_THEME[pl.color];
                const isWinner = pl.id === winnerPlayer.id;
                return (
                  <div
                    key={pl.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl border ${
                      isWinner
                        ? 'bg-amber-50/70 border-amber-300'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: theme.hex }}
                      />
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {pl.name}
                      </span>
                      {isWinner && (
                        <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 shrink-0 tabular-nums">
                      <span>
                        {t.ludoFinishedStat}: {pl.finishedCount}/4
                      </span>
                      <span>
                        {t.ludoCapturesStat}: {pl.captures}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onLeaveMatch}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold transition-colors cursor-pointer"
              >
                {t.backToGames}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onReplay();
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors cursor-pointer"
              >
                {t.replay}
              </button>
            </div>
          </div>
        </div>
      )}

      <LudoRulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} t={t} />
    </div>
  );
}
