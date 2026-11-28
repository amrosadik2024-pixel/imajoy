import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowLeft, Check, Flag, Play, ShieldAlert, Sparkles } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  Language,
  LombaColorId,
  LombaTrackId,
  MatchRoom,
  VoiceControlProps,
} from '../types/game.ts';
import { soundEngine } from '../utils/sound.ts';
import { LOMBA_COLORS, LOMBA_TRACKS } from '../utils/lombaConfig.ts';
import { createFormulaCar3D } from '../three/formulaCar3D.ts';
import { getLombaTrackSnapshots } from '../three/lombaSnapshots.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { ProfileMenu } from './ProfileMenu.tsx';

interface LombaSetupScreenProps {
  match: MatchRoom;
  myId: string;
  onSelectColor: (color: LombaColorId) => void;
  onSelectTrack: (trackId: LombaTrackId) => void;
  onStartGame: () => void;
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

export function LombaSetupScreen({
  match,
  myId,
  onSelectColor,
  onSelectTrack,
  onStartGame,
  onLeaveMatch,
  muted,
  onToggleMute,
  motionEnabled,
  onToggleMotion,
  voice,
  lang,
  onToggleLang,
  t,
}: LombaSetupScreenProps) {
  const isArabic = lang === 'ar';
  const isHost = match.players[0]?.id === myId;
  const me = match.players.find((p) => p.id === myId) || match.players[0];

  const [selectedColor, setSelectedColor] = useState<LombaColorId>('red');
  const [selectedTrackId, setSelectedTrackId] = useState<LombaTrackId>(
    (match.lombaState?.trackId as LombaTrackId) || 1,
  );

  const previewMountRef = useRef<HTMLDivElement>(null);
  const trackPhotos = useMemo(() => getLombaTrackSnapshots(), []);

  useEffect(() => {
    const myState = match.lombaState?.players.find((p) => p.id === myId);
    if (myState?.color) {
      setSelectedColor(myState.color);
    }
    if (match.lombaState?.trackId) {
      setSelectedTrackId(match.lombaState.trackId);
    }
  }, [match.lombaState, myId]);

  useEffect(() => {
    const container = previewMountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, alpha: true });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    const width = container.clientWidth || 260;
    const height = container.clientHeight || 176;
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(2.75, 1.6, 3.35);
    camera.lookAt(0, 0.35, 0.1);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const ambientLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.15);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
    keyLight.position.set(5, 8, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-5, 4, -4);
    scene.add(rimLight);

    const car = createFormulaCar3D(selectedColor);
    scene.add(car);

    let frameId = 0;
    let lastTime = performance.now();

    function animate() {
      const now = performance.now();
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      if (motionEnabled) {
        car.rotation.y += 0.9 * dt;
      } else {
        car.rotation.y = 0.55;
      }
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        frameId = window.setTimeout(() => {
          animate();
        }, 80);
      } else {
        frameId = requestAnimationFrame(animate);
      }
    }
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      car.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, [selectedColor, motionEnabled]);

  const handlePickColor = (color: LombaColorId) => {
    setSelectedColor(color);
    soundEngine.playClick();
    onSelectColor(color);
  };

  const handlePickTrack = (trackId: LombaTrackId) => {
    if (!isHost) return;
    setSelectedTrackId(trackId);
    soundEngine.playClick();
    onSelectTrack(trackId);
  };

  const colorList: LombaColorId[] = ['red', 'blue', 'green', 'pink'];

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] text-slate-900 flex flex-col select-none">
      {/* Clean White Top Header matching IMAJOY */}
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-2.5 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="text-base sm:text-lg shrink-0" />
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-display text-xs sm:text-sm font-extrabold text-rose-600 truncate">
              {isArabic ? 'سباق إيماجوي' : 'LOMBA IMAJOY'}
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

            <ProfileMenu
              playerName={me.name}
              lang={lang}
              onToggleLang={onToggleLang}
              motionEnabled={motionEnabled}
              onToggleMotion={onToggleMotion}
              muted={muted}
              onToggleMute={onToggleMute}
              voice={voice}
              canUseMic={match.players.length === 2 && !match.players.some((p) => p.isBot)}
              onExit={onLeaveMatch}
              exitLabel={t.backToGames}
              t={t}
            />
          </div>
        </div>
      </header>

      {/* Main White Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-3 sm:p-5 flex flex-col gap-4">
        {/* Top Row: Live 3D Car Studio + 4 Colors Picker */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-center shadow-xs">
            <div
              ref={previewMountRef}
              className="w-full h-40 rounded-xl bg-gradient-to-b from-slate-50 to-slate-100 border border-slate-200/80 flex items-center justify-center overflow-hidden"
            />
            <span className="text-xs font-extrabold text-slate-800 mt-2">
              {isArabic
                ? LOMBA_COLORS[selectedColor].nameAr
                : LOMBA_COLORS[selectedColor].nameId}
            </span>
          </div>

          <div className="md:col-span-2 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-rose-500" />
                <span>
                  {isArabic ? 'اختر لون سيارتك' : 'Pilih Warna Mobil'}
                </span>
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {colorList.map((cId) => {
                const colorDef = LOMBA_COLORS[cId];
                const isSelected = selectedColor === cId;
                return (
                  <button
                    key={cId}
                    type="button"
                    onClick={() => handlePickColor(cId)}
                    className={`relative p-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center gap-2 ${
                      isSelected
                        ? 'border-rose-500 bg-rose-50/70 shadow-sm'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute top-1.5 end-1.5 w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                    <div
                      className="w-8 h-8 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: colorDef.hex }}
                    />
                    <span className="text-xs font-bold text-slate-800">
                      {isArabic ? colorDef.nameAr : colorDef.nameId}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Racers in Room */}
            <div className="bg-slate-50 rounded-xl p-2.5 px-3 border border-slate-200/80 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 font-semibold">
                {isArabic ? 'المتسابقون:' : 'Pembalap:'}
              </span>
              {match.players.map((p, idx) => {
                const pState = match.lombaState?.players.find((lp) => lp.id === p.id);
                const swatchHex = pState?.colorHex || '#EF4444';
                return (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-xs font-semibold text-slate-800 border border-slate-200 shadow-2xs"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: swatchHex }}
                    />
                    <span>
                      {p.name} {p.id === myId && (isArabic ? '(أنت)' : '(Anda)')}
                    </span>
                    {idx === 0 && (
                      <span className="text-[10px] text-amber-600 font-bold">
                        {isArabic ? 'المضيف' : 'Host'}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        {/* 10 Tracks Photo Grid (Photo + Small Name only) */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Flag className="w-4 h-4 text-rose-500" />
              <span>
                {isArabic ? 'اختر حلبة السباق (10 حلبات)' : 'Pilih Sirkuit (10 Lintasan)'}
              </span>
            </h2>
            {!isHost && (
              <span className="text-xs font-semibold text-amber-600 flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                {isArabic ? 'المضيف يحدد الحلبة' : 'Host memilih sirkuit'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {LOMBA_TRACKS.map((track) => {
              const isSelected = selectedTrackId === track.id;
              const photoUrl = trackPhotos[track.id];
              return (
                <button
                  key={track.id}
                  type="button"
                  disabled={!isHost}
                  onClick={() => handlePickTrack(track.id)}
                  className={`group rounded-xl border-2 overflow-hidden transition-all flex flex-col bg-white ${
                    isSelected
                      ? 'border-rose-500 ring-2 ring-rose-500/20 shadow-md'
                      : 'border-slate-200 hover:border-slate-300'
                  } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <div className="relative w-full aspect-video bg-slate-100 overflow-hidden">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt={isArabic ? track.nameAr : track.nameId}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                        #{track.id}
                      </div>
                    )}
                    <span className="absolute top-1.5 start-1.5 px-1.5 py-0.5 rounded-md bg-white/90 text-slate-800 font-mono text-[10px] font-bold shadow-2xs">
                      #{track.id}
                    </span>
                    {isSelected && (
                      <span className="absolute top-1.5 end-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-sm">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <div className="px-2 py-2 text-center bg-white">
                    <span className="block text-xs font-extrabold text-slate-900 truncate">
                      {isArabic ? track.nameAr : track.nameId}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Start Button */}
        <div className="flex items-center justify-end gap-3 pt-1">
          {isHost ? (
            <button
              type="button"
              onClick={onStartGame}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-black text-base shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{isArabic ? 'ابدأ السباق!' : 'Mulai Balapan!'}</span>
            </button>
          ) : (
            <div className="w-full text-center py-3 text-sm text-slate-500 font-semibold flex items-center justify-center gap-2 bg-white border border-slate-200 rounded-xl">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              <span>
                {isArabic
                  ? 'في انتظار المضيف لبدء السباق...'
                  : 'Menunggu host memulai balapan...'}
              </span>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
