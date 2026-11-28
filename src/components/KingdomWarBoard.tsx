import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Castle,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Crown,
  Flame,
  GitMerge,
  Handshake,
  HelpCircle,
  MapPin,
  Minus,
  Move,
  Navigation,
  Plus,
  RotateCcw,
  RotateCw,
  Shield,
  ShoppingBag,
  Swords,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import archerImg from '../assets/images/unit_archer_1795776701591.jpg';
import armoredImg from '../assets/images/unit_armored_1795776701359.jpg';
import catapultImg from '../assets/images/unit_catapult_1795776701646.jpg';
import warriorImg from '../assets/images/unit_warrior_1795776700674.jpg';
import type { Translations } from '../i18n/translations.ts';
import type {
  KingdomWarBattalion,
  KingdomWarPoint,
  KingdomWarUnitType,
  Language,
  MatchRoom,
  VoiceControlProps,
} from '../types/game.ts';
import {
  KINGDOM_COLOR_THEME,
  KINGDOM_UNIT_SPECS,
  clampPointToAllowedPrepZones,
  ensurePointOutsideCastleKeep,
  formatRialAmount,
} from '../utils/kingdomWarRules.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';
import {
  type KingdomCameraDrive,
  KingdomWarArena3D,
} from './KingdomWarArena3D.tsx';
import { KingdomWarRulesModal } from './KingdomWarRulesModal.tsx';
import { ProfileMenu } from './ProfileMenu.tsx';

interface KingdomWarBoardProps {
  match: MatchRoom;
  myId: string;
  onBuyUnit: (
    unitType: KingdomWarUnitType,
    half: boolean,
    spawnPoint?: KingdomWarPoint,
  ) => void;
  onSetStaging: (targetPlayerId: string) => void;
  onMergeBattalions: (sourceId: string, targetId: string) => void;
  onOfferCollab: (targetPlayerId: string) => void;
  onRespondCollab: (offerId: string, accept: boolean) => void;
  onReadyForBattle: () => void;
  onIssuePath: (battalionId: string, waypoints: KingdomWarPoint[]) => void;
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

const UNIT_ORDER: KingdomWarUnitType[] = [
  'warrior',
  'armored',
  'archer',
  'catapult',
];

const UNIT_PORTRAITS: Record<KingdomWarUnitType, string> = {
  warrior: warriorImg,
  armored: armoredImg,
  archer: archerImg,
  catapult: catapultImg,
};

function UnitFallbackIcon({ unitType }: { unitType: KingdomWarUnitType }) {
  if (unitType === 'warrior') return <Swords className="w-5 h-5 text-rose-600" />;
  if (unitType === 'armored') return <Shield className="w-5 h-5 text-slate-700" />;
  if (unitType === 'archer') return <Crosshair className="w-5 h-5 text-emerald-600" />;
  return <Flame className="w-5 h-5 text-amber-600" />;
}

function formatTimerClock(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function KingdomWarBoard({
  match,
  myId,
  onBuyUnit,
  onSetStaging,
  onMergeBattalions,
  onOfferCollab,
  onRespondCollab,
  onReadyForBattle,
  onIssuePath,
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
}: KingdomWarBoardProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [selectedBattalionId, setSelectedBattalionId] = useState<string | null>(
    null,
  );
  const [drawModeActive, setDrawModeActive] = useState(false);
  const [cameraNavMode, setCameraNavMode] = useState<'orbit' | 'pan'>('orbit');
  const [shopExpanded, setShopExpanded] = useState(true);
  const [placementPoint, setPlacementPoint] = useState<KingdomWarPoint | null>(
    null,
  );
  const [imgFailed, setImgFailed] = useState<Partial<Record<KingdomWarUnitType, boolean>>>({});
  const [mergeSourceId, setMergeSourceId] = useState<string | null>(null);
  const [inspectedCastleId, setInspectedCastleId] = useState<string | null>(
    null,
  );
  const [focusRequest, setFocusRequest] = useState<{
    x: number;
    z: number;
    seq: number;
  } | null>(null);
  const [zoomStepRequest, setZoomStepRequest] = useState<{
    delta: number;
    seq: number;
  } | null>(null);

  const cameraDriveRef = useRef<KingdomCameraDrive>({
    panRight: 0,
    panForward: 0,
    rotateYaw: 0,
    minHoldUntil: 0,
  });
  const driveStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const kw = match.kingdomWarState;
  const prevPhaseStepRef = useRef(kw?.phaseStep);
  const seenSfxIdsRef = useRef<Set<string>>(new Set());

  // Initialize default placement pin near player's castle on Prep start
  useEffect(() => {
    if (!kw) return;
    if (kw.phaseStep === 'prep') {
      const mePl = kw.players.find((p) => p.id === myId);
      if (mePl && !placementPoint) {
        const dirX = mePl.castleX < 0 ? 1 : -1;
        const dirZ = mePl.castleZ < 0 ? 1 : -1;
        const initPin = ensurePointOutsideCastleKeep(
          clampPointToAllowedPrepZones(
            { x: mePl.castleX + dirX * 9, z: mePl.castleZ + dirZ * 9 },
            mePl,
            kw.players,
          ),
          mePl,
          kw.players,
        );
        setPlacementPoint(initPin);
      }
    }
  }, [kw?.phaseStep, myId]);

  useEffect(() => {
    return () => {
      if (driveStopTimerRef.current) clearTimeout(driveStopTimerRef.current);
    };
  }, []);

  // Sound cues for borders opening and live combat FX
  useEffect(() => {
    if (!kw) return;
    if (
      prevPhaseStepRef.current === 'prep' &&
      kw.phaseStep === 'battle'
    ) {
      soundEngine.playKingdomHorn();
      setInspectedCastleId(null);
      setMergeSourceId(null);
    }
    prevPhaseStepRef.current = kw.phaseStep;

    let playedArrow = false;
    let playedCatapult = false;
    let playedSword = false;
    let playedBurn = false;
    for (const ev of kw.fxEvents) {
      if (seenSfxIdsRef.current.has(ev.id)) continue;
      seenSfxIdsRef.current.add(ev.id);
      if (ev.kind === 'arrow' && !playedArrow) {
        soundEngine.playKingdomArrow();
        playedArrow = true;
      } else if (ev.kind === 'catapult' && !playedCatapult) {
        soundEngine.playKingdomCatapult();
        playedCatapult = true;
      } else if ((ev.kind === 'clash' || ev.kind === 'castle_hit') && !playedSword) {
        soundEngine.playKingdomSword();
        playedSword = true;
      } else if (ev.kind === 'castle_burn' && !playedBurn) {
        soundEngine.playKingdomCastleFall();
        playedBurn = true;
      }
    }
    if (seenSfxIdsRef.current.size > 400) {
      const keep = new Set(kw.fxEvents.map((e) => e.id));
      for (const id of seenSfxIdsRef.current) {
        if (!keep.has(id)) seenSfxIdsRef.current.delete(id);
      }
    }
  }, [kw]);

  if (!kw) return null;

  const me = kw.players.find((p) => p.id === myId) || kw.players[0];
  const ally = me.allyId
    ? kw.players.find((p) => p.id === me.allyId) || null
    : null;
  const myTheme = KINGDOM_COLOR_THEME[me.color];
  const isPrep = kw.phaseStep === 'prep';
  const isFourPlayer = kw.players.length === 4;

  const myBattalions = kw.battalions.filter((b) => b.ownerId === myId);
  const selectedBattalion: KingdomWarBattalion | null =
    myBattalions.find((b) => b.id === selectedBattalionId) || null;

  const incomingOffer = kw.collabOffers.find((o) => o.toId === myId) || null;
  const outgoingOfferIds = new Set(
    kw.collabOffers.filter((o) => o.fromId === myId).map((o) => o.toId),
  );

  const inspectedPlayer = inspectedCastleId
    ? kw.players.find((p) => p.id === inspectedCastleId) || null
    : null;

  // Can merge if selected battalion has another friendly/allied battalion of same unitType during Prep
  const mergeCandidates = selectedBattalion
    ? kw.battalions.filter(
        (b) =>
          b.id !== selectedBattalion.id &&
          b.teamId === me.teamId &&
          b.unitType === selectedBattalion.unitType,
      )
    : [];

  const startCameraDrive = (
    panRight: number,
    panForward: number,
    rotateYaw: number,
  ) => {
    if (driveStopTimerRef.current) {
      clearTimeout(driveStopTimerRef.current);
      driveStopTimerRef.current = null;
    }
    cameraDriveRef.current = {
      panRight,
      panForward,
      rotateYaw,
      minHoldUntil: performance.now() + 135,
    };
  };

  const stopCameraDrive = () => {
    const remaining = Math.max(
      0,
      cameraDriveRef.current.minHoldUntil - performance.now(),
    );
    if (remaining > 0) {
      if (driveStopTimerRef.current) clearTimeout(driveStopTimerRef.current);
      driveStopTimerRef.current = setTimeout(() => {
        cameraDriveRef.current.panRight = 0;
        cameraDriveRef.current.panForward = 0;
        cameraDriveRef.current.rotateYaw = 0;
      }, remaining);
    } else {
      cameraDriveRef.current.panRight = 0;
      cameraDriveRef.current.panForward = 0;
      cameraDriveRef.current.rotateYaw = 0;
    }
  };

  const handleSelectBattalion = (batId: string | null) => {
    if (mergeSourceId && batId && batId !== mergeSourceId) {
      const src = myBattalions.find((b) => b.id === mergeSourceId);
      const dst = kw.battalions.find((b) => b.id === batId);
      if (
        src &&
        dst &&
        src.teamId === dst.teamId &&
        src.unitType === dst.unitType
      ) {
        soundEngine.playClick();
        onMergeBattalions(src.id, dst.id);
        setMergeSourceId(null);
        setSelectedBattalionId(dst.id);
        return;
      }
    }
    setMergeSourceId(null);
    setSelectedBattalionId((prev) => (prev === batId ? null : batId));
    setInspectedCastleId(null);
  };

  const handleCastleClick = (targetPlayerId: string) => {
    const targetPlayer = kw.players.find((p) => p.id === targetPlayerId);
    if (!targetPlayer) return;

    if (isPrep) {
      if (targetPlayerId !== myId && isFourPlayer) {
        soundEngine.playClick();
        setInspectedCastleId(targetPlayerId);
      } else {
        setFocusRequest((prev) => ({
          x: targetPlayer.castleX,
          z: targetPlayer.castleZ,
          seq: (prev?.seq ?? 0) + 1,
        }));
      }
      return;
    }

    // In Battle: if a battalion is selected, send it toward clicked castle (defend own/ally or siege enemy!)
    if (selectedBattalion) {
      soundEngine.playClick();
      const offsetTowardsCenterX = targetPlayer.castleX < 0 ? 5 : -5;
      const offsetTowardsCenterZ = targetPlayer.castleZ < 0 ? 5 : -5;
      onIssuePath(selectedBattalion.id, [
        {
          x: targetPlayer.castleX + offsetTowardsCenterX,
          z: targetPlayer.castleZ + offsetTowardsCenterZ,
        },
      ]);
    } else {
      setFocusRequest((prev) => ({
        x: targetPlayer.castleX,
        z: targetPlayer.castleZ,
        seq: (prev?.seq ?? 0) + 1,
      }));
    }
  };

  return (
    <div className="h-[100dvh] w-full bg-[#DAE8EF] flex flex-col overflow-hidden">
      {/* Compact Header */}
      <header className="bg-white border-b border-slate-200 px-2.5 sm:px-5 py-2 shrink-0 z-20">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-display text-xs sm:text-sm font-bold text-slate-900 truncate">
              {t.kingdomTitle}
            </span>
            <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-bold tabular-nums text-slate-700">
              <Timer className="w-3.5 h-3.5 text-amber-600" />
              <span>
                {isPrep
                  ? `${t.kingdomPrepPhaseBadge} · ${formatTimerClock(kw.prepRemainingMs)}`
                  : `${t.kingdomBattlePhaseBadge} · ${formatTimerClock(kw.battleElapsedMs)}`}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="sm:hidden inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-[11px] font-bold text-slate-800 tabular-nums">
              <Timer className="w-3 h-3 text-amber-600" />
              {isPrep
                ? formatTimerClock(kw.prepRemainingMs)
                : formatTimerClock(kw.battleElapsedMs)}
            </span>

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
              <span className="hidden sm:inline">{t.backToGames}</span>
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
                kw.players.length === 2 && !kw.players.some((p) => p.isBot)
              }
              onExit={onLeaveMatch}
              exitLabel={t.backToGames}
              t={t}
            />
          </div>
        </div>
      </header>

      {/* Player Castles & Teams Strip */}
      <div className="bg-white/95 border-b border-slate-200 px-2 sm:px-4 py-1.5 shrink-0 z-20">
        <div
          className={`max-w-6xl mx-auto grid gap-1.5 sm:gap-2 ${
            kw.players.length === 2
              ? 'grid-cols-2'
              : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          {kw.players.map((pl) => {
            const theme = KINGDOM_COLOR_THEME[pl.color];
            const isSelf = pl.id === myId;
            const isAlly = pl.teamId === me.teamId && !isSelf;
            const hpPct = Math.max(
              0,
              Math.round((pl.castleHp / pl.castleMaxHp) * 100),
            );

            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => handleCastleClick(pl.id)}
                className={`flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl border text-start transition-colors cursor-pointer min-w-0 ${
                  !pl.alive
                    ? 'bg-slate-100 border-slate-200 opacity-55'
                    : isSelf || isAlly
                      ? 'bg-white border-slate-300 hover:bg-slate-50'
                      : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Castle
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: theme.hex }}
                  />
                  <span className="text-[11px] sm:text-xs font-bold text-slate-900 truncate">
                    {pl.name}
                    {isSelf ? ` (${t.youTag})` : isAlly ? ' · ★' : ''}
                  </span>
                </div>
                <span
                  className={`text-[11px] font-bold tabular-nums shrink-0 ${
                    hpPct > 50
                      ? 'text-emerald-700'
                      : hpPct > 25
                        ? 'text-amber-700'
                        : 'text-rose-700'
                  }`}
                >
                  {Math.max(0, Math.round(pl.castleHp))} HP
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Open-Land Battlefield */}
      <main className="relative flex-1 min-h-0 w-full">
        <KingdomWarArena3D
          kingdom={kw}
          myId={myId}
          selectedBattalionId={selectedBattalionId}
          drawModeActive={drawModeActive}
          cameraNavMode={cameraNavMode}
          placementPoint={placementPoint}
          cameraDriveRef={cameraDriveRef}
          focusRequest={focusRequest}
          zoomStepRequest={zoomStepRequest}
          onSelectBattalion={handleSelectBattalion}
          onSetPlacementPoint={(pt) => {
            soundEngine.playClick();
            setPlacementPoint(pt);
          }}
          onIssuePath={(batId, wps) => {
            soundEngine.playClick();
            onIssuePath(batId, wps);
            setDrawModeActive(false);
          }}
          onCastleClick={handleCastleClick}
        />

        {/* Floating Subtle Action Hint / Notice */}
        {(kw.lastNotice || (isPrep && isFourPlayer && !ally)) && (
          <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-10 px-3 py-1.5 rounded-xl bg-white/95 border border-slate-200 shadow-sm text-[11px] sm:text-xs font-semibold text-slate-800 max-w-[78vw] truncate">
            {kw.lastNotice || t.kingdomClickCastlePrepHint}
          </div>
        )}

        {/* Full Camera Controls Pod (Pan Up/Down/Left/Right, Orbit vs Pan Drag Mode, Rotate, Zoom, Quick Focus) */}
        <div className="absolute top-2.5 end-2.5 z-10 flex flex-col items-end gap-1.5 select-none">
          {/* Drag Mode Switch: Orbit vs Pan */}
          <div className="inline-flex items-center p-0.5 rounded-xl bg-white/95 border border-slate-200 shadow-sm">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setCameraNavMode('orbit');
              }}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-colors cursor-pointer ${
                cameraNavMode === 'orbit'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <RotateCw className="w-3 h-3" />
              <span>{t.kingdomNavOrbitBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setCameraNavMode('pan');
              }}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-colors cursor-pointer ${
                cameraNavMode === 'pan'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Move className="w-3 h-3" />
              <span>{t.kingdomNavPanBtn}</span>
            </button>
          </div>

          {/* Directional Pan D-Pad (Up/Down/Left/Right + Center Map) */}
          <div className="bg-white/95 border border-slate-200 rounded-2xl p-1 shadow-sm grid grid-cols-3 gap-0.5 w-[104px]">
            <div />
            <button
              type="button"
              aria-label="Pan Up"
              onPointerDown={() => startCameraDrive(0, 1, 0)}
              onPointerUp={stopCameraDrive}
              onPointerLeave={stopCameraDrive}
              onPointerCancel={stopCameraDrive}
              className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 active:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <div />

            <button
              type="button"
              aria-label="Pan Left"
              onPointerDown={() => startCameraDrive(-1, 0, 0)}
              onPointerUp={stopCameraDrive}
              onPointerLeave={stopCameraDrive}
              onPointerCancel={stopCameraDrive}
              className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 active:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label={t.kingdomCenterMapBtn}
              title={t.kingdomCenterMapBtn}
              onClick={() => {
                soundEngine.playClick();
                setFocusRequest((prev) => ({
                  x: 0,
                  z: 0,
                  seq: (prev?.seq ?? 0) + 1,
                }));
              }}
              className="w-8 h-8 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 flex items-center justify-center cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Pan Right"
              onPointerDown={() => startCameraDrive(1, 0, 0)}
              onPointerUp={stopCameraDrive}
              onPointerLeave={stopCameraDrive}
              onPointerCancel={stopCameraDrive}
              className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 active:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              aria-label="Rotate Left"
              onPointerDown={() => startCameraDrive(0, 0, 1)}
              onPointerUp={stopCameraDrive}
              onPointerLeave={stopCameraDrive}
              onPointerCancel={stopCameraDrive}
              className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 active:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Pan Down"
              onPointerDown={() => startCameraDrive(0, -1, 0)}
              onPointerUp={stopCameraDrive}
              onPointerLeave={stopCameraDrive}
              onPointerCancel={stopCameraDrive}
              className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 active:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Rotate Right"
              onPointerDown={() => startCameraDrive(0, 0, -1)}
              onPointerUp={stopCameraDrive}
              onPointerLeave={stopCameraDrive}
              onPointerCancel={stopCameraDrive}
              className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 active:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Zoom + Focus My Castle Row */}
          <div className="bg-white/95 border border-slate-200 rounded-xl p-1 shadow-sm flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setFocusRequest((prev) => ({
                  x: me.castleX,
                  z: me.castleZ,
                  seq: (prev?.seq ?? 0) + 1,
                }));
              }}
              title={t.kingdomMyCastleBtn}
              aria-label={t.kingdomMyCastleBtn}
              className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Castle className="w-3.5 h-3.5" style={{ color: myTheme.hex }} />
            </button>
            <button
              type="button"
              onClick={() =>
                setZoomStepRequest((prev) => ({
                  delta: -14,
                  seq: (prev?.seq ?? 0) + 1,
                }))
              }
              aria-label="Zoom in"
              className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setZoomStepRequest((prev) => ({
                  delta: 14,
                  seq: (prev?.seq ?? 0) + 1,
                }))
              }
              aria-label="Zoom out"
              className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4-Player Castle Inspection Popup: Offer Collaboration */}
        {isPrep &&
          isFourPlayer &&
          inspectedPlayer &&
          inspectedPlayer.id !== myId && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(360px,92vw)] bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-4 h-4 rounded-full shrink-0"
                  style={{
                    backgroundColor:
                      KINGDOM_COLOR_THEME[inspectedPlayer.color].hex,
                  }}
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {inspectedPlayer.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {inspectedPlayer.allyId === myId
                      ? t.kingdomAlliedWithLabel(inspectedPlayer.name)
                      : t.kingdomColorNames[inspectedPlayer.color]}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!me.allyId && !inspectedPlayer.allyId && (
                  <button
                    type="button"
                    disabled={outgoingOfferIds.has(inspectedPlayer.id)}
                    onClick={() => {
                      soundEngine.playClick();
                      onOfferCollab(inspectedPlayer.id);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                      outgoingOfferIds.has(inspectedPlayer.id)
                        ? 'bg-slate-100 text-slate-500 cursor-default'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                    }`}
                  >
                    <Handshake className="w-3.5 h-3.5" />
                    <span>
                      {outgoingOfferIds.has(inspectedPlayer.id)
                        ? t.kingdomCollabSentBadge
                        : t.kingdomOfferCollabBtn}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInspectedCastleId(null)}
                  aria-label={t.close}
                  className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

        {/* Incoming Collaboration Offer Modal */}
        {isPrep && incomingOffer && (
          <div className="absolute top-12 left-1/2 -translate-x-1/2 z-30 w-[min(380px,92vw)] bg-white border-2 border-emerald-500 rounded-2xl p-4 shadow-2xl space-y-3">
            <div className="flex items-center gap-2">
              <Handshake className="w-5 h-5 text-emerald-600 shrink-0" />
              <h3 className="font-display text-sm font-extrabold text-slate-900">
                {t.kingdomCollabPromptTitle}
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t.kingdomCollabPromptBody(incomingOffer.fromName)}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onRespondCollab(incomingOffer.id, false);
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                {t.decline}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playKingdomBuy();
                  onRespondCollab(incomingOffer.id, true);
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                {t.accept}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Tactical Dock: IMAJOY-Styled Weapon Shop OR Battle Command */}
      <footer className="bg-white border-t border-slate-200 shadow-[0_-6px_24px_rgba(15,23,42,0.06)] px-2.5 sm:px-4 py-2 shrink-0 z-20">
        {isPrep ? (
          <div className="max-w-6xl mx-auto space-y-2">
            {/* Top Bar: Rial Budget + Custom Placement Pin Status + Ally/Merge + Collapse + Ready */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-extrabold tabular-nums">
                  <span>{formatRialAmount(me.rial)}﷼</span>
                  <span className="font-semibold text-amber-700">
                    {t.kingdomRialLabel}
                  </span>
                </div>

                {/* Custom Placement Spot Control */}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedBattalionId(null);
                    if (placementPoint) {
                      setFocusRequest((prev) => ({
                        x: placementPoint.x,
                        z: placementPoint.z,
                        seq: (prev?.seq ?? 0) + 1,
                      }));
                    }
                  }}
                  title={t.kingdomTapMapPlaceHint}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    !selectedBattalionId
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{t.kingdomDropSpotLabel}:</span>
                  <span className="tabular-nums">
                    {placementPoint
                      ? `(${Math.round(placementPoint.x)}, ${Math.round(placementPoint.z)})`
                      : t.kingdomAutoSpotLabel}
                  </span>
                </button>

                {ally && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      const nextTargetId =
                        me.stagingTargetPlayerId === ally.id ? me.id : ally.id;
                      onSetStaging(nextTargetId);
                      const nextPl =
                        nextTargetId === ally.id ? ally : me;
                      const dirX = nextPl.castleX < 0 ? 1 : -1;
                      const dirZ = nextPl.castleZ < 0 ? 1 : -1;
                      const shifted = ensurePointOutsideCastleKeep(
                        clampPointToAllowedPrepZones(
                          {
                            x: nextPl.castleX + dirX * 9,
                            z: nextPl.castleZ + dirZ * 9,
                          },
                          me,
                          kw.players,
                        ),
                        me,
                        kw.players,
                      );
                      setPlacementPoint(shifted);
                      setFocusRequest((prev) => ({
                        x: shifted.x,
                        z: shifted.z,
                        seq: (prev?.seq ?? 0) + 1,
                      }));
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Handshake className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      {me.stagingTargetPlayerId === ally.id
                        ? t.kingdomStagingAllyBtn(ally.name)
                        : t.kingdomStagingMineBtn}
                    </span>
                  </button>
                )}

                {selectedBattalion && mergeCandidates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setMergeSourceId((prev) =>
                        prev === selectedBattalion.id ? null : selectedBattalion.id,
                      );
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      mergeSourceId === selectedBattalion.id
                        ? 'bg-sky-600 text-white'
                        : 'bg-sky-50 border border-sky-200 text-sky-800 hover:bg-sky-100'
                    }`}
                  >
                    <GitMerge className="w-3.5 h-3.5" />
                    <span>
                      {mergeSourceId === selectedBattalion.id
                        ? t.kingdomMergeHint
                        : t.kingdomMergeBtn}
                    </span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setShopExpanded((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {shopExpanded ? t.kingdomHideShopBtn : t.kingdomShowShopBtn}
                  </span>
                  {shopExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  disabled={me.readyForBattle}
                  onClick={() => {
                    soundEngine.playClick();
                    onReadyForBattle();
                  }}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap ${
                    me.readyForBattle
                      ? 'bg-slate-200 text-slate-600 cursor-default'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-xs'
                  }`}
                >
                  {me.readyForBattle
                    ? t.kingdomReadyDoneBtn
                    : t.kingdomReadyBtn}
                </button>
              </div>
            </div>

            {/* Subtle Instruction Line */}
            {shopExpanded && (
              <>
                <p className="hidden sm:block text-[11px] text-slate-500">
                  {t.kingdomShopSubtitle}
                </p>

                {/* 4 Clean Unit & Weapon Cards with Studio Portraits */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
                  {UNIT_ORDER.map((uType) => {
                    const spec = KINGDOM_UNIT_SPECS[uType];
                    const canFull = me.rial >= spec.fullCost;
                    const canHalf = me.rial >= spec.halfCost;
                    const failed = Boolean(imgFailed[uType]);

                    return (
                      <div
                        key={uType}
                        className="rounded-2xl border border-slate-200 bg-white hover:border-slate-300 p-2 sm:p-2.5 shadow-2xs flex flex-col justify-between gap-2 transition-colors"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
                            {failed ? (
                              <UnitFallbackIcon unitType={uType} />
                            ) : (
                              <img
                                src={UNIT_PORTRAITS[uType]}
                                alt={t.kingdomUnitNames[uType]}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setImgFailed((prev) => ({
                                    ...prev,
                                    [uType]: true,
                                  }))
                                }
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-display text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                                {t.kingdomUnitNames[uType]}
                              </span>
                              <span className="text-[10px] sm:text-[11px] font-bold text-emerald-700 tabular-nums shrink-0">
                                {spec.rangeMeters >= 10
                                  ? `${spec.rangeMeters}m`
                                  : 'Melee'}
                              </span>
                            </div>
                            <p className="text-[10px] sm:text-[11px] text-slate-600 line-clamp-2 leading-snug mt-0.5">
                              {t.kingdomUnitPowerSummary[uType]}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            disabled={!canFull}
                            onClick={() => {
                              soundEngine.playKingdomBuy();
                              setSelectedBattalionId(null);
                              onBuyUnit(
                                uType,
                                false,
                                placementPoint || undefined,
                              );
                            }}
                            className={`py-1.5 px-2 rounded-xl text-[11px] font-bold tabular-nums transition-colors ${
                              canFull
                                ? 'bg-slate-900 hover:bg-slate-800 text-white cursor-pointer'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {t.kingdomFullBtn(
                              spec.fullCount,
                              formatRialAmount(spec.fullCost),
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={!canHalf}
                            onClick={() => {
                              soundEngine.playKingdomBuy();
                              setSelectedBattalionId(null);
                              onBuyUnit(
                                uType,
                                true,
                                placementPoint || undefined,
                              );
                            }}
                            className={`py-1.5 px-2 rounded-xl text-[11px] font-bold tabular-nums transition-colors ${
                              canHalf
                                ? 'bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-800 cursor-pointer'
                                : 'bg-slate-50 border border-slate-100 text-slate-300 cursor-not-allowed'
                            }`}
                          >
                            {t.kingdomHalfBtn(
                              spec.halfCount,
                              formatRialAmount(spec.halfCost),
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        ) : (
          /* Live Battle Command Footer */
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            {/* Quick Battalion Selector Chips (for effortless mobile/laptop control) */}
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5">
              {myBattalions.length === 0 ? (
                <span className="text-xs font-semibold text-slate-500">
                  {t.buttleSpectatorBanner}
                </span>
              ) : (
                myBattalions.map((bat) => {
                  const sel = bat.id === selectedBattalionId;
                  return (
                    <button
                      key={bat.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSelectedBattalionId(bat.id);
                        setFocusRequest((prev) => ({
                          x: bat.x,
                          z: bat.z,
                          seq: (prev?.seq ?? 0) + 1,
                        }));
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        sel
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                      }`}
                    >
                      <span>{t.kingdomUnitNames[bat.unitType]}</span>
                      <span className="tabular-nums opacity-80">
                        ({bat.count})
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedBattalion ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setDrawModeActive((v) => !v);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      drawModeActive
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                    }`}
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>
                      {drawModeActive
                        ? t.kingdomDrawingActiveBtn
                        : t.kingdomDrawPathBtn}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onIssuePath(selectedBattalion.id, [
                        {
                          x: me.castleX + (me.castleX < 0 ? 7 : -7),
                          z: me.castleZ + (me.castleZ < 0 ? 7 : -7),
                        },
                      ]);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>{t.kingdomReturnCastleBtn}</span>
                  </button>
                </>
              ) : (
                <p className="text-[11px] sm:text-xs text-slate-500 truncate max-w-md">
                  {t.kingdomDrawHint}
                </p>
              )}
            </div>
          </div>
        )}
      </footer>

      {/* Match Over Modal */}
      {match.phase === 'MATCH_OVER' && kw.phaseStep === 'ended' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/55">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl space-y-5 text-center">
            <div className="space-y-2">
              <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-amber-500 text-white shadow-md">
                <Crown className="w-7 h-7" />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
                {t.kingBadge}
              </p>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                {t.matchWinner(kw.winnerNames.join(' & ') || me.name)}
              </h2>
            </div>

            <div className="space-y-2 text-start">
              {kw.players.map((pl) => {
                const theme = KINGDOM_COLOR_THEME[pl.color];
                const isWin = pl.teamId === kw.winnerTeamId;
                return (
                  <div
                    key={pl.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl border ${
                      isWin
                        ? 'bg-amber-50/80 border-amber-300'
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
                      {isWin && (
                        <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 shrink-0 tabular-nums">
                      <span>
                        {t.kingdomStatKills}: {pl.kills}
                      </span>
                      <span>{Math.round(pl.damageDealt)} dmg</span>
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

      <KingdomWarRulesModal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        t={t}
      />
    </div>
  );
}
