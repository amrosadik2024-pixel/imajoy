import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  AudioLines,
  Bomb,
  Bot,
  BrickWall,
  Coins,
  Crown,
  Flame,
  Headphones,
  HelpCircle,
  Mic,
  MicOff,
  RotateCcw,
  Shield,
  Skull,
  Swords,
  Video,
  VolumeX,
  X,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  ButtleTrapKind,
  MatchRoom,
  VoiceControlProps,
} from '../types/game.ts';
import {
  BUTTLE_CONFIG,
  getUpgradeCapBonus,
  getUpgradeCost,
} from '../utils/buttleConfig.ts';
import { getTileAt } from '../utils/buttleMap.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { ButtleArena3D } from './ButtleArena3D.tsx';
import { ButtleRulesModal } from './ButtleRulesModal.tsx';

interface ButtleBoardProps {
  match: MatchRoom;
  myId: string;
  onAttack: (
    soldiers: number,
    leavePerCapture: number,
    path: Array<{ row: number; col: number }>,
  ) => void;
  onUpgrade: () => void;
  onPlaceDefense: (kind: ButtleTrapKind, row: number, col: number) => void;
  onRebuild: () => void;
  onReplay: () => void;
  onLeaveMatch: () => void;
  voice: VoiceControlProps;
  t: Translations;
}

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function ButtleBoard({
  match,
  myId,
  onAttack,
  onUpgrade,
  onPlaceDefense,
  onRebuild,
  onReplay,
  onLeaveMatch,
  voice,
  t,
}: ButtleBoardProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [sendPercent, setSendPercent] = useState<number>(100);
  const [leavePerCapture, setLeavePerCapture] = useState<number>(1);
  const [placeMode, setPlaceMode] = useState<ButtleTrapKind | null>(null);
  const [resetCameraTrigger, setResetCameraTrigger] = useState<number>(0);
  const [riyalPulse, setRiyalPulse] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const prevRiyalsRef = useRef<number | null>(null);
  const burnCuePlayedRef = useRef<boolean>(false);
  const seenEventIdsRef = useRef<Set<string> | null>(null);
  const prevTileOwnersRef = useRef<Array<string | null> | null>(null);
  const lastCombatSfxRef = useRef<number>(0);
  const lastCaptureSfxRef = useRef<number>(0);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const buttle = match.buttleState;
  const hasHumanOpponent = match.players.some((p) => p.id !== myId && !p.isBot);
  const canUseVoice = match.players.length === 2 && hasHumanOpponent;

  const myPlayer = useMemo(
    () => buttle?.players.find((p) => p.id === myId) || null,
    [buttle, myId],
  );

  // Flash Riyals counter whenever captured square adds directly to counter
  useEffect(() => {
    if (!myPlayer) return;
    if (prevRiyalsRef.current !== null && myPlayer.riyals > prevRiyalsRef.current) {
      setRiyalPulse(true);
      const timer = setTimeout(() => setRiyalPulse(false), 450);
      prevRiyalsRef.current = myPlayer.riyals;
      return () => clearTimeout(timer);
    }
    prevRiyalsRef.current = myPlayer.riyals;
  }, [myPlayer?.riyals]);

  // Play clash, combat hit, and castle burn sounds from live server events
  useEffect(() => {
    if (!buttle) return;
    if (!seenEventIdsRef.current) {
      seenEventIdsRef.current = new Set(buttle.events.map((ev) => ev.id));
      return;
    }
    const seen = seenEventIdsRef.current;
    const now = performance.now();
    for (const ev of buttle.events) {
      if (seen.has(ev.id)) continue;
      seen.add(ev.id);
      if (ev.kind === 'burn') {
        soundEngine.playButtleCastleBurn();
      } else if (ev.kind === 'landmine_boom') {
        soundEngine.playButtleLandmineBoom();
      } else if (ev.kind === 'fort_siege') {
        soundEngine.playButtleArrowVolley();
      } else if (ev.kind === 'clash') {
        if (now - lastCombatSfxRef.current > 140) {
          lastCombatSfxRef.current = now;
          soundEngine.playButtleClash();
        }
      } else if (ev.kind === 'combat') {
        if (now - lastCombatSfxRef.current > 140) {
          lastCombatSfxRef.current = now;
          soundEngine.playButtleCombatHit();
        }
      }
    }
    if (seen.size > 120) {
      seenEventIdsRef.current = new Set(buttle.events.map((ev) => ev.id));
    }
  }, [buttle?.events]);

  // Play capture chime when tiles are newly claimed by your forces
  useEffect(() => {
    if (!buttle) return;
    const owners = buttle.tiles.map((tile) => tile.ownerId);
    if (!prevTileOwnersRef.current) {
      prevTileOwnersRef.current = owners;
      return;
    }
    const prev = prevTileOwnersRef.current;
    let capturedNeutral = false;
    let capturedEnemy = false;
    for (let i = 0; i < buttle.tiles.length; i++) {
      const tile = buttle.tiles[i];
      if (tile.type === 'castle') continue;
      if (prev[i] !== tile.ownerId && tile.ownerId === myId) {
        if (prev[i] === null) capturedNeutral = true;
        else capturedEnemy = true;
      }
    }
    prevTileOwnersRef.current = owners;
    if (capturedEnemy || capturedNeutral) {
      const now = performance.now();
      if (now - lastCaptureSfxRef.current > 130) {
        lastCaptureSfxRef.current = now;
        soundEngine.playButtleCapture(capturedEnemy);
      }
    }
  }, [buttle?.tiles, myId]);

  useEffect(() => {
    if (buttle?.burningCastle && !burnCuePlayedRef.current) {
      burnCuePlayedRef.current = true;
      if (myPlayer && buttle.burningCastle.slot === myPlayer.slot) {
        soundEngine.playButtleDefeat();
      }
    } else if (!buttle?.burningCastle) {
      burnCuePlayedRef.current = false;
    }
  }, [buttle?.burningCastle, myPlayer?.slot]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const showBriefFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setFeedbackMsg(null), 2200);
  };

  if (!buttle) return null;

  const upgradeCost = myPlayer ? getUpgradeCost(myPlayer.level) : 999;
  const upgradeBonus = myPlayer ? getUpgradeCapBonus(myPlayer.level) : 0;
  const isMaxLevel = (myPlayer?.level || 0) >= BUTTLE_CONFIG.MAX_UPGRADE_LEVEL;
  const canUpgrade =
    Boolean(myPlayer?.alive) && !isMaxLevel && (myPlayer?.riyals || 0) >= upgradeCost;

  const handleEmpowerCastle = () => {
    if (!myPlayer || !myPlayer.alive) return;
    if (isMaxLevel) {
      soundEngine.playRuleNotice();
      showBriefFeedback(t.buttleMaxLevelLabel);
      return;
    }
    if (myPlayer.riyals < upgradeCost) {
      soundEngine.playRuleNotice();
      showBriefFeedback(`${upgradeCost}﷼`);
      return;
    }
    soundEngine.playButtleUpgrade();
    onUpgrade();
  };

  const handleDispatchPath = (path: Array<{ row: number; col: number }>) => {
    if (match.phase !== 'PLAYING' || !myPlayer?.alive || path.length < 2) return;
    const startTile = getTileAt(buttle.tiles, path[0].row, path[0].col);
    if (!startTile || startTile.ownerId !== myId) return;

    const avail =
      startTile.type === 'castle' ? myPlayer.soldiers : startTile.garrison;
    if (avail < 1) {
      soundEngine.playRuleNotice();
      return;
    }

    const soldiersToSend = Math.max(
      1,
      Math.min(avail, Math.round((avail * sendPercent) / 100)),
    );
    soundEngine.playButtleMarch();
    onAttack(soldiersToSend, leavePerCapture, path);
  };

  const canBuyLandmine =
    Boolean(myPlayer?.alive) &&
    match.phase === 'PLAYING' &&
    (myPlayer?.riyals || 0) >= BUTTLE_CONFIG.LANDMINE_COST;
  const canBuyFort =
    Boolean(myPlayer?.alive) &&
    match.phase === 'PLAYING' &&
    (myPlayer?.riyals || 0) >= BUTTLE_CONFIG.FORTIFICATION_COST;

  const handleTogglePlaceMode = (kind: ButtleTrapKind) => {
    if (!myPlayer || !myPlayer.alive || match.phase !== 'PLAYING') return;
    const cost =
      kind === 'landmine'
        ? BUTTLE_CONFIG.LANDMINE_COST
        : BUTTLE_CONFIG.FORTIFICATION_COST;
    if (myPlayer.riyals < cost) {
      soundEngine.playRuleNotice();
      showBriefFeedback(`${cost}﷼`);
      return;
    }
    soundEngine.playClick();
    setPlaceMode((prev) => (prev === kind ? null : kind));
  };

  const handlePlaceDefenseTile = (row: number, col: number) => {
    if (!placeMode || !myPlayer?.alive || match.phase !== 'PLAYING') return;
    const tile = getTileAt(buttle.tiles, row, col);
    if (!tile || tile.type === 'castle' || tile.type === 'blocked') {
      soundEngine.playRuleNotice();
      return;
    }
    if (tile.traps?.some((tr) => tr.ownerId === myId)) {
      soundEngine.playRuleNotice();
      return;
    }
    soundEngine.playButtlePlaceTrap(placeMode);
    onPlaceDefense(placeMode, row, col);
    setPlaceMode(null);
  };

  const winner = buttle.players.find((p) => p.slot === buttle.winnerSlot) || null;

  return (
    <div className="h-[100dvh] w-full relative overflow-hidden bg-white text-slate-900 select-none">
      {/* Full-Screen 3D White Arena (rotatable & interactive everywhere) */}
      <div className="absolute inset-0 z-0">
        <ButtleArena3D
          buttle={buttle}
          phase={match.phase}
          myId={myId}
          placeMode={placeMode}
          resetCameraTrigger={resetCameraTrigger}
          onDispatchPath={handleDispatchPath}
          onPlaceDefenseTile={handlePlaceDefenseTile}
          onLongPressCastle={handleEmpowerCastle}
          onShortTapMyCastle={() => showBriefFeedback(t.buttleDrawPathHint)}
          t={t}
        />
      </div>

      {/* Slim Floating Top HUD (pointer-events-none wrapper so board dragging passes through gaps) */}
      <header className="pointer-events-none absolute top-0 inset-x-0 z-10 p-2 sm:px-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-1.5">
          {/* Brand + Players Status */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center gap-1.5 bg-white/95 border border-slate-200 rounded-xl px-2 py-1 shadow-xs">
              <BrandLogo className="text-sm sm:text-base shrink-0" />
              <span className="text-slate-300 text-xs" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-display font-extrabold text-[11px] sm:text-xs text-slate-900">
                <Swords className="w-3 h-3 text-amber-500 shrink-0" />
                <span>Buttle</span>
              </span>
              <span className="text-slate-300 text-xs" aria-hidden="true">·</span>
              <span className="font-mono-num text-[11px] font-bold text-slate-500">
                {formatDuration(buttle.elapsedMs)}
              </span>
            </div>

            {buttle.players.map((pl) => (
              <div
                key={pl.id}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2 py-1 bg-white/95 shadow-xs ${
                  pl.id === myId ? 'border-slate-400' : 'border-slate-200'
                } ${!pl.alive ? 'opacity-45' : ''}`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                  style={{ backgroundColor: pl.colorHex }}
                />
                <span className="text-[11px] font-extrabold text-slate-900 max-w-[72px] sm:max-w-[100px] truncate inline-flex items-center gap-0.5">
                  {pl.isBot && <Bot className="w-3 h-3 text-sky-600 shrink-0" />}
                  <span className="truncate">{pl.name}</span>
                </span>
                <span className="text-[10px] font-mono-num font-bold text-slate-500">
                  Lv.{pl.level} · {pl.soldiers}/{pl.capacity}
                </span>
                {pl.alive ? (
                  <span
                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border font-mono-num text-[10px] font-black transition-transform ${
                      pl.id === myId && riyalPulse
                        ? 'scale-110 bg-amber-400 border-amber-500 text-slate-950'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                  >
                    <Coins className="w-2.5 h-2.5 text-amber-600" />
                    <span>{pl.riyals}﷼</span>
                  </span>
                ) : (
                  <Skull className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                )}
              </div>
            ))}
          </div>

          {/* Right Utility Buttons */}
          <div className="pointer-events-auto flex items-center gap-1">
            {canUseVoice && (
              <>
                <button
                  type="button"
                  onClick={voice.onToggleMic}
                  aria-label={voice.micEnabled ? t.micOnLabel : t.micOffLabel}
                  className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border text-[10px] font-bold cursor-pointer shadow-xs ${
                    voice.micEnabled
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'bg-white/95 border-slate-200 text-slate-700'
                  }`}
                >
                  {voice.isSelfSpeaking ? (
                    <AudioLines className="w-3.5 h-3.5" />
                  ) : voice.micEnabled ? (
                    <Mic className="w-3.5 h-3.5" />
                  ) : (
                    <MicOff className="w-3.5 h-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={
                    voice.autoplayBlocked
                      ? voice.onUnlockAudio
                      : voice.onToggleSpeakerMute
                  }
                  aria-label={t.speakerMuteLabel}
                  className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border cursor-pointer shadow-xs ${
                    voice.speakerMuted
                      ? 'bg-pink-50 border-pink-300 text-pink-700'
                      : 'bg-white/95 border-slate-200 text-slate-700'
                  }`}
                >
                  {voice.speakerMuted ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Headphones className="w-3.5 h-3.5" />
                  )}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setRulesOpen(true);
              }}
              aria-label={t.cardsRulesBtn}
              className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white/95 border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer shadow-xs"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onLeaveMatch}
              aria-label={t.backToGames}
              className="inline-flex items-center gap-1 px-2 h-7 rounded-lg bg-white/95 border border-slate-200 hover:bg-pink-50 hover:border-pink-300 text-[11px] font-bold text-slate-700 hover:text-pink-700 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            >
              <ArrowLeft className="w-3 h-3 rtl:rotate-180" />
              <span>{t.backToGames}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Brief Non-Blocking Feedback, Burning Castle Finale Banner, or Spectator Banner */}
      {buttle.burningCastle && match.phase === 'PLAYING' && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-10 px-3.5 py-1.5 rounded-xl bg-orange-600 border-2 border-amber-200 text-white text-xs font-extrabold shadow-lg inline-flex items-center gap-1.5 whitespace-nowrap">
          <Flame className="w-4 h-4 text-amber-200 shrink-0" />
          <span>
            {t.buttleBurningCastleBanner(Math.max(1, Math.ceil(buttle.burningCastle.remainingMs / 1000)))}
          </span>
        </div>
      )}

      {!buttle.burningCastle && myPlayer && !myPlayer.alive && match.phase === 'PLAYING' && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold shadow-md">
          {t.buttleSpectatorBanner}
        </div>
      )}

      {placeMode && myPlayer?.alive && match.phase === 'PLAYING' && !buttle.burningCastle && (
        <div className="pointer-events-auto absolute top-14 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-xl bg-slate-900 text-white text-[11px] font-bold shadow-lg inline-flex items-center gap-2 whitespace-nowrap border border-white/15">
          {placeMode === 'landmine' ? (
            <Bomb className="w-3.5 h-3.5 text-red-400 shrink-0" />
          ) : (
            <BrickWall className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          )}
          <span>
            {placeMode === 'landmine' ? t.buttlePlaceMineHint : t.buttlePlaceFortHint}
          </span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setPlaceMode(null);
            }}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-white/15 hover:bg-white/25 text-[10px] font-extrabold cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>{t.buttleCancelPlaceBtn}</span>
          </button>
        </div>
      )}

      {feedbackMsg && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold shadow-md">
          {feedbackMsg}
        </div>
      )}

      {/* Tiny Compact Floating Bottom Bar (no Kirim button; press-drag-release dispatches automatically) */}
      <div className="pointer-events-none absolute bottom-2.5 inset-x-0 z-10 flex justify-center px-2">
        <div className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-1 bg-white/95 border border-slate-200 rounded-xl px-1.5 py-1 shadow-sm">
          {/* Tiny Send % Selector */}
          <div className="inline-flex items-center gap-0.5 bg-slate-100 rounded-lg p-0.5">
            <span className="px-1 text-[10px] font-bold text-slate-500 whitespace-nowrap">
              {t.buttleSendSoldiersLabel}
            </span>
            {[25, 50, 100].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setSendPercent(pct);
                }}
                className={`px-1.5 h-6 rounded-md text-[10px] font-mono-num font-bold cursor-pointer transition-colors ${
                  sendPercent === pct
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-slate-700 hover:bg-slate-200'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>

          {/* Tiny Leave Garrison Selector */}
          <div className="inline-flex items-center gap-0.5 bg-slate-100 rounded-lg p-0.5">
            <span className="px-1 text-[10px] font-bold text-slate-500 inline-flex items-center gap-0.5 whitespace-nowrap">
              <Shield className="w-2.5 h-2.5 text-slate-500" />
              <span>{t.buttleLeaveGarrisonLabel}</span>
            </span>
            {[0, 1, 3, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setLeavePerCapture(n);
                }}
                className={`px-1.5 h-6 rounded-md text-[10px] font-mono-num font-bold cursor-pointer transition-colors ${
                  leavePerCapture === n
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-white text-slate-700 hover:bg-slate-200'
                }`}
              >
                {n}
              </button>
            ))}
          </div>

          {/* Tiny Upgrade Button */}
          {isMaxLevel ? (
            <span className="px-2 h-6 inline-flex items-center rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold whitespace-nowrap">
              {t.buttleMaxLevelLabel}
            </span>
          ) : (
            <button
              type="button"
              disabled={!canUpgrade}
              onClick={handleEmpowerCastle}
              className={`inline-flex items-center gap-1 px-2 h-6 rounded-lg text-[10px] font-extrabold whitespace-nowrap transition-colors ${
                canUpgrade
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
              }`}
            >
              <ArrowUpCircle className="w-3 h-3 shrink-0" />
              <span>{t.buttleUpgradeBtn(upgradeCost, upgradeBonus)}</span>
            </button>
          )}

          {/* Tiny Landmine (5 Riyals) & Fortification (10 Riyals) Buttons */}
          <button
            type="button"
            disabled={!canBuyLandmine && placeMode !== 'landmine'}
            onClick={() => handleTogglePlaceMode('landmine')}
            className={`inline-flex items-center gap-1 px-2 h-6 rounded-lg text-[10px] font-extrabold whitespace-nowrap transition-colors ${
              placeMode === 'landmine'
                ? 'bg-red-600 text-white ring-2 ring-red-300 cursor-pointer'
                : canBuyLandmine
                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
          >
            <Bomb className="w-3 h-3 shrink-0" />
            <span>{t.buttleLandmineBtn(BUTTLE_CONFIG.LANDMINE_COST)}</span>
          </button>

          <button
            type="button"
            disabled={!canBuyFort && placeMode !== 'fortification'}
            onClick={() => handleTogglePlaceMode('fortification')}
            className={`inline-flex items-center gap-1 px-2 h-6 rounded-lg text-[10px] font-extrabold whitespace-nowrap transition-colors ${
              placeMode === 'fortification'
                ? 'bg-sky-600 text-white ring-2 ring-sky-300 cursor-pointer'
                : canBuyFort
                  ? 'bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 cursor-pointer'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
          >
            <BrickWall className="w-3 h-3 shrink-0" />
            <span>{t.buttleFortBtn(BUTTLE_CONFIG.FORTIFICATION_COST)}</span>
          </button>

          {/* Tiny Reset Camera Button */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setResetCameraTrigger((n) => n + 1);
            }}
            className="inline-flex items-center gap-1 px-2 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[10px] font-bold text-slate-700 cursor-pointer whitespace-nowrap"
          >
            <Video className="w-3 h-3" />
            <span>{t.buttleResetViewLabel}</span>
          </button>
        </div>
      </div>

      {/* Match Over Detailed Victory Stats Modal */}
      {match.phase === 'MATCH_OVER' && winner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="w-full max-w-lg bg-white text-slate-900 border border-slate-200 rounded-3xl shadow-2xl p-5 sm:p-6 space-y-4">
            <div className="text-center space-y-2">
              <div
                className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-white shadow-md"
                style={{ backgroundColor: winner.colorHex }}
              >
                <Crown className="w-7 h-7" />
              </div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                {t.matchWinner(winner.name)}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-600">
                {t.buttleWinByElimination}
              </p>
              <p className="text-xs font-mono-num font-bold text-slate-500">
                {t.buttleStatDuration}: {formatDuration(buttle.elapsedMs)}
              </p>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {buttle.players.map((pl) => (
                <div
                  key={pl.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: pl.colorHex }}
                      />
                      <span className="font-display text-sm font-extrabold text-slate-900">
                        {pl.name}
                      </span>
                    </div>
                    {pl.slot === buttle.winnerSlot && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-lg">
                        <Crown className="w-3 h-3" />
                        <span>{t.winnerLabel}</span>
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                    <div className="bg-white rounded-xl p-1.5 border border-slate-200">
                      <p className="text-slate-500">{t.buttleStatTiles}</p>
                      <p className="font-mono-num font-extrabold text-slate-900">
                        {pl.stats.tilesCaptured}
                      </p>
                    </div>
                    <div className="bg-white rounded-xl p-1.5 border border-slate-200">
                      <p className="text-slate-500">{t.buttleStatSent}</p>
                      <p className="font-mono-num font-extrabold text-emerald-700">
                        {pl.stats.soldiersSent}
                      </p>
                    </div>
                    <div className="bg-white rounded-xl p-1.5 border border-slate-200">
                      <p className="text-slate-500">{t.buttleStatLost}</p>
                      <p className="font-mono-num font-extrabold text-rose-600">
                        {pl.stats.soldiersLost}
                      </p>
                    </div>
                    <div className="bg-white rounded-xl p-1.5 border border-slate-200">
                      <p className="text-slate-500">{t.buttleStatRiyals}</p>
                      <p className="font-mono-num font-extrabold text-amber-700">
                        {pl.stats.totalRiyalsEarned}﷼
                      </p>
                    </div>
                    <div className="bg-white rounded-xl p-1.5 border border-slate-200 col-span-2">
                      <p className="text-slate-500">{t.buttleStatBurned}</p>
                      <p className="font-mono-num font-extrabold text-slate-900 inline-flex items-center gap-1 justify-center">
                        <Flame className="w-3 h-3 text-orange-500" />
                        <span>{pl.stats.castlesDestroyed}</span>
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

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
        </div>
      )}

      {/* Player Eliminated / Spectating Banner with Rebuild Button */}
      {match.phase === 'PLAYING' && myPlayer && !myPlayer.alive && (
        <div className="absolute bottom-20 inset-x-4 z-20 flex justify-center pointer-events-auto">
          <div className="max-w-md w-full bg-slate-900/95 text-white border border-slate-700 rounded-2xl shadow-2xl p-4 flex flex-col sm:flex-row items-center gap-3 backdrop-blur-md">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
              <Skull className="w-5 h-5" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h3 className="font-display text-sm font-extrabold text-white">
                {t.buttleCastleDestroyedTitle}
              </h3>
              <p className="text-[11px] text-slate-300">
                {t.buttleCastleDestroyedSub}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onRebuild();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.buttleRebuildCastleBtn}</span>
            </button>
          </div>
        </div>
      )}

      <ButtleRulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} t={t} />
    </div>
  );
}
