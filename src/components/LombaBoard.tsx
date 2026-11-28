import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  Language,
  LombaClientState,
  MatchRoom,
  VoiceControlProps,
} from '../types/game.ts';
import { soundEngine } from '../utils/sound.ts';
import { LombaArena3D, type LombaLiveTelemetry } from './LombaArena3D.tsx';
import { LOMBA_TRACKS, type LombaTrackDef } from '../utils/lombaConfig.ts';

interface LombaBoardProps {
  match: MatchRoom;
  myId: string;
  onSendInput: (input: { throttle: number; steer: number }) => void;
  onFireRocket: () => void;
  onDropTrap: () => void;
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

const EMPTY_LOMBA_STATE: LombaClientState = {
  trackId: 1,
  phaseStep: 'racing',
  countdownSec: 0,
  raceElapsedMs: 0,
  players: [],
  rockets: [],
  traps: [],
  bonusCrates: [],
  fxEvents: [],
  winnerId: null,
  winnerName: null,
  finishOrder: [],
};

export function LombaBoard({
  match,
  myId,
  onSendInput,
  onFireRocket,
  onDropTrap,
  onReplay,
  onLeaveMatch,
  muted,
  onToggleMute,
  lang,
}: LombaBoardProps) {
  const isArabic = lang === 'ar';

  const latestState: LombaClientState = match.lombaState || EMPTY_LOMBA_STATE;

  // Mutable refs read at full 60-120fps inside LombaArena3D without causing React re-renders
  const serverSnapRef = useRef<{ state: LombaClientState; receivedAt: number }>({
    state: latestState,
    receivedAt: performance.now(),
  });
  const myInputRef = useRef<{ throttle: number; steer: number }>({
    throttle: 0,
    steer: 0,
  });

  const [activeThrottle, setActiveThrottle] = useState(0); // 1 = gas, -1 = brake, 0 = coast
  const [activeSteer, setActiveSteer] = useState(0); // -1 = left, 1 = right, 0 = straight
  const [hudTelemetry, setHudTelemetry] = useState<LombaLiveTelemetry>({
    speed: 0,
    progress: 0,
    boostTimer: 0,
    spinTimer: 0,
  });

  myInputRef.current.throttle = activeThrottle;
  myInputRef.current.steer = activeSteer;

  const seenFxIdsRef = useRef<Set<string>>(new Set());
  const lastCountdownIntRef = useRef<number | null>(null);
  const finishedSoundPlayedRef = useRef(false);

  // Sync incoming authoritative server snapshots cleanly + trigger SFX
  useEffect(() => {
    if (!match.lombaState) return;
    const incoming = match.lombaState;
    serverSnapRef.current = {
      state: incoming,
      receivedAt: performance.now(),
    };

    // Countdown F1 lights beeps
    if (incoming.phaseStep === 'countdown') {
      const sec = Math.max(1, Math.ceil(incoming.countdownSec));
      if (lastCountdownIntRef.current !== sec) {
        lastCountdownIntRef.current = sec;
        soundEngine.playLombaCountdownBeep(false);
      }
      finishedSoundPlayedRef.current = false;
    } else if (incoming.phaseStep === 'racing' && lastCountdownIntRef.current !== 0) {
      lastCountdownIntRef.current = 0;
      soundEngine.playLombaCountdownBeep(true);
    }

    // Play positional FX sounds once per FX ID
    for (const fx of incoming.fxEvents) {
      if (!seenFxIdsRef.current.has(fx.id)) {
        seenFxIdsRef.current.add(fx.id);
        if (fx.targetPlayerId === myId) {
          if (fx.kind === 'boost') soundEngine.playLombaBoost();
          else if (fx.kind === 'crate_pickup') soundEngine.playLombaPickup();
          else if (fx.kind === 'rocket_hit') soundEngine.playLombaImpact();
          else if (fx.kind === 'oil_slip') soundEngine.playLombaSkid();
        } else if (fx.kind === 'rocket_hit') {
          soundEngine.playLombaImpact();
        }
      }
    }
    if (seenFxIdsRef.current.size > 120) {
      seenFxIdsRef.current.clear();
    }
  }, [match.lombaState, myId]);

  const myPlayer =
    latestState.players.find((p) => p.id === myId) || latestState.players[0] || null;

  const raceFinished =
    match.phase === 'MATCH_OVER' ||
    latestState.phaseStep === 'finished' ||
    Boolean(myPlayer && myPlayer.finished);

  // Engine synthesizer & finish fanfare
  useEffect(() => {
    if (raceFinished) {
      soundEngine.stopLombaEngine();
      if (!finishedSoundPlayedRef.current) {
        finishedSoundPlayedRef.current = true;
        soundEngine.playLombaFinish();
      }
      return;
    }

    const isEngineActive = latestState.phaseStep === 'racing' && !muted;
    soundEngine.updateLombaEngine(
      hudTelemetry.speed,
      hudTelemetry.boostTimer > 0,
      isEngineActive,
    );
  }, [
    hudTelemetry.speed,
    hudTelemetry.boostTimer,
    latestState.phaseStep,
    raceFinished,
    muted,
  ]);

  useEffect(() => {
    return () => {
      soundEngine.stopLombaEngine();
    };
  }, []);

  const trackDef: LombaTrackDef =
    LOMBA_TRACKS.find((t) => t.id === latestState.trackId) || LOMBA_TRACKS[0];

  // Transmit inputs on change to server
  const onSendInputRef = useRef(onSendInput);
  onSendInputRef.current = onSendInput;

  useEffect(() => {
    onSendInputRef.current({ throttle: activeThrottle, steer: activeSteer });
  }, [activeThrottle, activeSteer]);

  const handleRocketClick = useCallback(() => {
    const cur = serverSnapRef.current.state;
    const p = cur.players.find((pl) => pl.id === myId);
    if (!p || p.rockets <= 0 || p.finished || cur.phaseStep !== 'racing') return;
    soundEngine.playLombaRocket();
    onFireRocket();
  }, [myId, onFireRocket]);

  const handleTrapClick = useCallback(() => {
    const cur = serverSnapRef.current.state;
    const p = cur.players.find((pl) => pl.id === myId);
    if (!p || p.traps <= 0 || p.finished || cur.phaseStep !== 'racing') return;
    soundEngine.playLombaTrap();
    onDropTrap();
  }, [myId, onDropTrap]);

  const rocketActionRef = useRef(handleRocketClick);
  rocketActionRef.current = handleRocketClick;
  const trapActionRef = useRef(handleTrapClick);
  trapActionRef.current = handleTrapClick;

  // Keyboard bindings: W/S/A/D, Arrow keys, Space/1 (Rocket), Shift/B/2 (Trap)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        setActiveThrottle(1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        setActiveThrottle(-1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setActiveSteer(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setActiveSteer(1);
      } else if (e.key === ' ' || e.key === '1') {
        e.preventDefault();
        rocketActionRef.current();
      } else if (e.key === 'Shift' || e.key === 'b' || e.key === 'B' || e.key === '2') {
        e.preventDefault();
        trapActionRef.current();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        setActiveThrottle((prev) => (prev === 1 ? 0 : prev));
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        setActiveThrottle((prev) => (prev === -1 ? 0 : prev));
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setActiveSteer((prev) => (prev === -1 ? 0 : prev));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setActiveSteer((prev) => (prev === 1 ? 0 : prev));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const formatLapTime = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSec / 60);
    const seconds = totalSec % 60;
    const centis = Math.floor((ms % 1000) / 10);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(
      centis,
    ).padStart(2, '0')}`;
  };

  const liveProgress = Math.max(hudTelemetry.progress, myPlayer?.progress || 0);
  const progressPct = Math.min(100, Math.floor(liveProgress * 100));
  const currentSpeed = Math.round(
    latestState.phaseStep === 'racing' ? hudTelemetry.speed : myPlayer?.speed || 0,
  );
  const currentRank = myPlayer?.rank || 1;
  const isBoosting = hudTelemetry.boostTimer > 0 || (myPlayer?.boostTimer || 0) > 0;
  const isSpinning = hudTelemetry.spinTimer > 0 || (myPlayer?.spinTimer || 0) > 0;

  return (
    <div className="fixed inset-0 w-full h-[100dvh] bg-slate-950 text-white overflow-hidden select-none touch-none">
      {/* Smooth 60-120fps 3D Three.js Racing Arena */}
      <div className="absolute inset-0 z-0">
        <LombaArena3D
          trackId={latestState.trackId}
          serverSnapRef={serverSnapRef}
          myId={myId}
          myInputRef={myInputRef}
          onTelemetry={setHudTelemetry}
        />
      </div>

      {/* Boost Vignette Overlay */}
      {isBoosting && !raceFinished && (
        <div
          className="absolute inset-0 z-[5] pointer-events-none transition-opacity duration-200"
          style={{
            boxShadow: 'inset 0 0 90px rgba(251, 191, 36, 0.35)',
          }}
        />
      )}

      {/* Screen Left / Right Click / Touch Steering Zones (Always LTR: Left=Left, Right=Right; arrows hidden on handphones) */}
      <div dir="ltr" className="absolute inset-0 z-10 grid grid-cols-2 pointer-events-auto">
        <div
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            setActiveSteer(-1);
          }}
          onPointerUp={() => setActiveSteer((prev) => (prev === -1 ? 0 : prev))}
          onPointerCancel={() => setActiveSteer((prev) => (prev === -1 ? 0 : prev))}
          aria-label={isArabic ? 'انحراف لليسار' : 'Belok Kiri'}
          className="h-full w-full flex items-center justify-start ps-6 cursor-pointer active:bg-sky-500/10 transition-colors"
        >
          {/* Arrows visible only on laptop/desktop (hidden on handphones) */}
          <span
            className={`hidden md:inline-flex w-12 h-12 rounded-full items-center justify-center border-2 text-2xl font-black transition-all ${
              activeSteer === -1
                ? 'bg-sky-500/80 border-white text-white scale-110'
                : 'bg-slate-950/55 border-white/25 text-white/65 hover:text-white'
            }`}
          >
            ◀
          </span>
        </div>

        <div
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            setActiveSteer(1);
          }}
          onPointerUp={() => setActiveSteer((prev) => (prev === 1 ? 0 : prev))}
          onPointerCancel={() => setActiveSteer((prev) => (prev === 1 ? 0 : prev))}
          aria-label={isArabic ? 'انحراف لليمين' : 'Belok Kanan'}
          className="h-full w-full flex items-center justify-end pe-6 cursor-pointer active:bg-sky-500/10 transition-colors"
        >
          {/* Arrows visible only on laptop/desktop (hidden on handphones) */}
          <span
            className={`hidden md:inline-flex w-12 h-12 rounded-full items-center justify-center border-2 text-2xl font-black transition-all ${
              activeSteer === 1
                ? 'bg-sky-500/80 border-white text-white scale-110'
                : 'bg-slate-950/55 border-white/25 text-white/65 hover:text-white'
            }`}
          >
            ▶
          </span>
        </div>
      </div>

      {/* Top HUD Bar */}
      <div className="absolute top-0 inset-x-0 z-20 p-3 sm:p-4 pointer-events-none">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onLeaveMatch}
              className="p-2 rounded-xl bg-slate-950/85 border border-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
              aria-label={isArabic ? 'رجوع' : 'Kembali'}
            >
              <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
            </button>
            <div className="bg-slate-950/85 border border-white/15 rounded-xl px-3 py-1.5 hidden sm:block">
              <span className="block text-[10px] text-slate-400 font-bold tracking-wider">
                #{trackDef.id}
              </span>
              <span className="text-xs font-black text-white">
                {isArabic ? trackDef.nameAr : trackDef.nameId}
              </span>
            </div>
          </div>

          {/* Central Track Progress Bar */}
          <div className="flex-1 max-w-xs sm:max-w-md bg-slate-950/85 border border-white/15 rounded-2xl p-2 px-3 flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px] font-mono font-bold text-slate-300">
              <span>{formatLapTime(latestState.raceElapsedMs)}</span>
              <span className="text-amber-400 tabular-nums">{progressPct}%</span>
            </div>
            <div className="relative w-full h-2 rounded-full bg-slate-800 overflow-hidden border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-all duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Rank Badge & Mute Toggle */}
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="bg-slate-950/85 border border-white/15 rounded-xl px-3 py-1 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              <div className="leading-tight">
                <span className="text-[10px] text-slate-400 font-semibold block">
                  {isArabic ? 'المركز' : 'Pos'}
                </span>
                <span className="text-sm font-black text-white tabular-nums">
                  {currentRank} / {latestState.players.length || 2}
                </span>
              </div>
            </div>

            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onToggleMute}
              className="p-2 rounded-xl bg-slate-950/85 border border-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
              aria-label={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? (
                <VolumeX className="w-5 h-5 text-rose-400" />
              ) : (
                <Volume2 className="w-5 h-5 text-emerald-400" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* F1 Starting Lights & Countdown Overlay */}
      {latestState.phaseStep === 'countdown' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/45 pointer-events-none">
          <div className="bg-slate-900/95 border border-white/20 rounded-3xl px-8 py-6 flex flex-col items-center gap-3 shadow-2xl">
            <div className="flex items-center gap-3">
              {[3, 2, 1].map((n) => {
                const lit = Math.ceil(latestState.countdownSec) <= n;
                return (
                  <span
                    key={n}
                    className={`w-6 h-6 rounded-full border-2 ${
                      lit
                        ? 'bg-rose-500 border-rose-200 shadow-[0_0_16px_rgba(244,63,94,0.9)]'
                        : 'bg-slate-800 border-slate-700'
                    }`}
                  />
                );
              })}
            </div>
            <span className="font-black text-6xl sm:text-8xl text-amber-400 tabular-nums leading-none">
              {Math.max(1, Math.ceil(latestState.countdownSec))}
            </span>
            <p className="text-sm sm:text-lg font-black text-white tracking-wider">
              {isArabic ? 'استعد للانطلاق!' : 'BERSIAP!'}
            </p>
          </div>
        </div>
      )}

      {/* Speed Boost & Spin Alerts */}
      <div className="absolute top-20 inset-x-0 z-20 flex flex-col items-center gap-2 pointer-events-none">
        {isBoosting && (
          <div className="px-4 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black text-xs tracking-wider shadow-lg flex items-center gap-1.5">
            <Zap className="w-4 h-4 fill-current" />
            <span>{isArabic ? 'توربو نيترو!' : 'TURBO BOOST!'}</span>
          </div>
        )}
        {isSpinning && (
          <div className="px-4 py-1.5 rounded-lg bg-rose-600 text-white font-black text-xs tracking-wider shadow-lg flex items-center gap-1.5">
            <Flame className="w-4 h-4 fill-current" />
            <span>{isArabic ? 'انزلاق!' : 'SPIN OUT!'}</span>
          </div>
        )}
      </div>

      {/* Bottom Cockpit Controls Deck (ALWAYS LTR: Brake on LEFT, Accelerator on RIGHT for all languages) */}
      <div dir="ltr" className="absolute bottom-4 inset-x-3 sm:inset-x-4 z-20 pointer-events-none">
        <div className="max-w-4xl mx-auto flex items-end justify-between gap-2 sm:gap-4">
          {/* LEFT SIDE ALWAYS: Brake Pedal & Rear Oil Trap */}
          <div className="flex items-end gap-2 sm:gap-3 pointer-events-auto">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture?.(e.pointerId);
                setActiveThrottle(-1);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                setActiveThrottle((prev) => (prev === -1 ? 0 : prev));
              }}
              onPointerCancel={(e) => {
                e.stopPropagation();
                setActiveThrottle((prev) => (prev === -1 ? 0 : prev));
              }}
              className={`w-16 sm:w-20 h-24 sm:h-28 rounded-2xl border-2 transition-transform flex flex-col items-center justify-between p-2 shadow-xl cursor-pointer ${
                activeThrottle === -1
                  ? 'bg-rose-700 border-white translate-y-1 shadow-inner'
                  : 'bg-rose-950/90 hover:bg-rose-900 border-rose-500/80'
              }`}
            >
              <div className="w-full flex justify-center py-1 border-b border-rose-400/30">
                <span className="text-[10px] font-black tracking-wider text-rose-200">
                  {isArabic ? 'فرامل' : 'REM'}
                </span>
              </div>
              <div className="space-y-0.5 text-center py-1">
                <span className="block text-xl">🛑</span>
                <span className="text-[10px] font-mono font-bold text-rose-200">
                  BRAKE
                </span>
              </div>
              <div className="w-full h-1.5 bg-rose-400/40 rounded-full" />
            </button>

            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                handleTrapClick();
              }}
              disabled={!myPlayer || myPlayer.traps <= 0}
              className={`w-14 sm:w-16 h-14 sm:h-16 rounded-2xl border-2 transition-transform flex flex-col items-center justify-center gap-0.5 shadow-lg ${
                myPlayer && myPlayer.traps > 0
                  ? 'bg-amber-600 hover:bg-amber-500 border-amber-300 text-white cursor-pointer active:scale-95'
                  : 'bg-slate-900/90 border-slate-700 text-slate-500 cursor-not-allowed opacity-60'
              }`}
              title={isArabic ? 'فخ زيت خلفي' : 'Ranjau Oli Belakang'}
            >
              <span className="text-xl">🛢️</span>
              <span className="text-[10px] font-extrabold tabular-nums">
                x{myPlayer?.traps ?? 0}
              </span>
            </button>
          </div>

          {/* Central Speedometer HUD */}
          <div className="bg-slate-950/90 border border-white/20 rounded-2xl px-4 sm:px-5 py-2 flex flex-col items-center justify-center shadow-2xl pointer-events-auto">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl sm:text-4xl font-mono font-black text-white tabular-nums tracking-tight">
                {currentSpeed}
              </span>
              <span className="text-[11px] font-black text-rose-500 tracking-wider">
                KM/H
              </span>
            </div>
            <div className="w-20 sm:w-28 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1 border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-sky-400 via-amber-400 to-rose-500 transition-all duration-75"
                style={{ width: `${Math.min(100, (currentSpeed / 290) * 100)}%` }}
              />
            </div>
          </div>

          {/* RIGHT SIDE ALWAYS: Front Rocket & Accelerator (Gas) Pedal */}
          <div className="flex items-end gap-2 sm:gap-3 pointer-events-auto">
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                handleRocketClick();
              }}
              disabled={!myPlayer || myPlayer.rockets <= 0}
              className={`w-14 sm:w-16 h-14 sm:h-16 rounded-2xl border-2 transition-transform flex flex-col items-center justify-center gap-0.5 shadow-lg ${
                myPlayer && myPlayer.rockets > 0
                  ? 'bg-rose-600 hover:bg-rose-500 border-rose-300 text-white cursor-pointer active:scale-95'
                  : 'bg-slate-900/90 border-slate-700 text-slate-500 cursor-not-allowed opacity-60'
              }`}
              title={isArabic ? 'صاروخ أمامي' : 'Rudal Depan'}
            >
              <span className="text-xl">🚀</span>
              <span className="text-[10px] font-extrabold tabular-nums">
                x{myPlayer?.rockets ?? 0}
              </span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture?.(e.pointerId);
                setActiveThrottle(1);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                setActiveThrottle((prev) => (prev === 1 ? 0 : prev));
              }}
              onPointerCancel={(e) => {
                e.stopPropagation();
                setActiveThrottle((prev) => (prev === 1 ? 0 : prev));
              }}
              className={`w-20 sm:w-24 h-28 sm:h-32 rounded-2xl border-2 transition-transform flex flex-col items-center justify-between p-2 shadow-2xl cursor-pointer ${
                activeThrottle === 1
                  ? 'bg-emerald-600 border-white translate-y-1.5 shadow-inner'
                  : 'bg-emerald-950/90 hover:bg-emerald-900 border-emerald-500/80'
              }`}
            >
              <div className="w-full flex justify-center py-1 border-b border-emerald-400/30">
                <span className="text-[10px] font-black tracking-wider text-emerald-200">
                  {isArabic ? 'دواسة السرعة' : 'PEDAL GAS'}
                </span>
              </div>
              <div className="space-y-0.5 text-center py-1">
                <span className="block text-2xl sm:text-3xl">🏎️</span>
                <span className="text-[10px] font-mono font-bold text-emerald-200">
                  GAS
                </span>
              </div>
              <div className="w-full h-2 bg-emerald-400/50 rounded-full" />
            </button>
          </div>
        </div>
      </div>

      {/* Race Finished / Victory Podium Modal */}
      {raceFinished && (
        <div className="absolute inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white text-slate-900 border border-slate-200 rounded-3xl p-6 shadow-2xl flex flex-col items-center text-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 border border-amber-200 text-amber-600 flex items-center justify-center shadow-sm">
              <Trophy className="w-9 h-9" />
            </div>

            <div>
              <h2 className="text-2xl font-black text-slate-900">
                {isArabic ? '🏁 انتهى السباق! 🏁' : '🏁 BALAPAN SELESAI! 🏁'}
              </h2>
              <p className="text-xs text-slate-600 mt-1 font-semibold">
                {latestState.winnerName
                  ? isArabic
                    ? `الفائز بالمركز الأول: ${latestState.winnerName}`
                    : `Juara Pertama: ${latestState.winnerName}`
                  : isArabic
                  ? 'نتائج السباق النهائية'
                  : 'Hasil Akhir Perlombaan'}
              </p>
            </div>

            <div className="w-full bg-slate-50 rounded-2xl p-3 border border-slate-200 space-y-2">
              {latestState.players
                .slice()
                .sort((a, b) => a.rank - b.rank)
                .map((p) => {
                  const isMe = p.id === myId;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between p-2.5 rounded-xl border ${
                        isMe
                          ? 'bg-rose-50 border-rose-300 text-slate-900 font-bold'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${
                            p.rank === 1
                              ? 'bg-amber-400 text-slate-950'
                              : p.rank === 2
                              ? 'bg-slate-300 text-slate-950'
                              : p.rank === 3
                              ? 'bg-amber-700 text-white'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {p.rank}
                        </span>
                        <div
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: p.colorHex }}
                        />
                        <span className="text-xs font-extrabold truncate max-w-[140px]">
                          {p.name} {isMe && (isArabic ? '(أنت)' : '(Anda)')}
                        </span>
                      </div>

                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {p.finishTimeMs
                          ? formatLapTime(p.finishTimeMs)
                          : `${Math.min(99, Math.floor(p.progress * 100))}%`}
                      </span>
                    </div>
                  );
                })}
            </div>

            <div className="w-full flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onReplay}
                className="flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-black text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isArabic ? 'سباق جديد' : 'Balapan Ulang'}</span>
              </button>

              <button
                type="button"
                onClick={onLeaveMatch}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm cursor-pointer"
              >
                <span>{isArabic ? 'الخروج' : 'Keluar'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
