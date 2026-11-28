import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Castle,
  Grid3X3,
  HelpCircle,
  Lock,
  Play,
  Search,
  Spade,
  Swords,
  Users,
  X,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  GameId,
  Language,
  MatchRoom,
  VoiceControlProps,
} from '../types/game.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';
import { ButtleRulesModal } from './ButtleRulesModal.tsx';
import { CardsRulesModal } from './CardsRulesModal.tsx';
import { Connect4RulesModal } from './Connect4RulesModal.tsx';
import { ProfileMenu } from './ProfileMenu.tsx';
import { UnoRulesModal } from './UnoRulesModal.tsx';
import { XoRulesModal } from './XoRulesModal.tsx';
import { DominoRulesModal } from './DominoRulesModal.tsx';
import { LudoRulesModal } from './LudoRulesModal.tsx';
import { KingdomWarRulesModal } from './KingdomWarRulesModal.tsx';
import { LombaRulesModal } from './LombaRulesModal.tsx';
import { getLombaCarLogoSnapshot } from '../three/lombaSnapshots.ts';

interface GameSelectScreenProps {
  match: MatchRoom;
  myId: string;
  onSelectGame: (gameId: GameId) => void;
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

export function GameSelectScreen({
  match,
  myId,
  onSelectGame,
  onLeaveMatch,
  muted,
  onToggleMute,
  motionEnabled,
  onToggleMotion,
  voice,
  lang,
  onToggleLang,
  t,
}: GameSelectScreenProps) {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [unoRulesOpen, setUnoRulesOpen] = useState(false);
  const [xoRulesOpen, setXoRulesOpen] = useState(false);
  const [connect4RulesOpen, setConnect4RulesOpen] = useState(false);
  const [buttleRulesOpen, setButtleRulesOpen] = useState(false);
  const [dominoRulesOpen, setDominoRulesOpen] = useState(false);
  const [ludoRulesOpen, setLudoRulesOpen] = useState(false);
  const [kingdomRulesOpen, setKingdomRulesOpen] = useState(false);
  const [lombaRulesOpen, setLombaRulesOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const lombaCarLogo = useMemo(() => getLombaCarLogoSnapshot(), []);

  const me = match.players.find((p) => p.id === myId) || match.players[0];
  const otherPlayers = match.players.filter((p) => p.id !== myId);
  const opponent = otherPlayers[0] || match.players[1] || match.players[0];
  const isGroupMatch = match.players.length > 2;
  const isThreePlayers = match.players.length === 3;

  const query = searchQuery.trim().toLowerCase();
  const visibleGameIds = useMemo(() => {
    if (!query) {
      return new Set<GameId>([
        'the-square',
        'cards',
        'uno',
        'xo',
        'imajoy-buttle',
        'connect4',
        'domino',
        'ludo',
        'kingdom-war',
        'lomba-imajoy',
      ]);
    }
    const gamesList: { id: GameId; text: string }[] = [
      {
        id: 'the-square',
        text: `the square kotak bidak papan 3d ${t.roundsPlayersMeta} ${t.theSquareDesc} مربع`,
      },
      {
        id: 'cards',
        text: `cards kartu remi deck ${t.cardsTitle} ${t.cardsMeta} ${t.cardsDesc} ورق كوتشينة`,
      },
      {
        id: 'uno',
        text: `uno kartu warna angka ${t.unoTitle} ${t.unoMeta} ${t.unoDesc} أونو`,
      },
      {
        id: 'xo',
        text: `xo tic tac toe tictactoe x o ${t.xoTitle} ${t.xoMeta} ${t.xoDesc} إكس أو`,
      },
      {
        id: 'imajoy-buttle',
        text: `imajoy buttle battle perang kastil castle rts strategi pasukan ${t.buttleTitle} ${t.buttleMeta} ${t.buttleDesc} حرب قلعة معركة`,
      },
      {
        id: 'connect4',
        text: `connect4 connect 4 empat keping disc sejajar ${t.connect4Title} ${t.connect4Meta} ${t.connect4Desc} أربعة`,
      },
      {
        id: 'domino',
        text: `domino dominoes gaple gartjok balak ubin tile pip batu ${t.dominoTitle} ${t.dominoMeta} ${t.dominoDesc} دومينو`,
      },
      {
        id: 'ludo',
        text: `ludo 3d halal kartu bidak warna ${t.ludoTitle} ${t.ludoMeta} ${t.ludoDesc} لودو بطاقات`,
      },
      {
        id: 'kingdom-war',
        text: `kingdom siege war perang kerajaan 3d kastil rial prajurit panah ketapel pasukan sungai bukit kolaborasi ${t.kingdomTitle} ${t.kingdomMeta} ${t.kingdomDesc} حرب الممالك قلعة رماة منجنيق`,
      },
      {
        id: 'lomba-imajoy',
        text: `lomba imajoy balap mobil formula 3d car racing track rudal rocket oli ${t.lombaTitle} ${t.lombaMeta} ${t.lombaDesc} سباق إيماجوي سيارات فورمولا صاروخ`,
      },
    ];

    const matched = gamesList.filter((g) => g.text.toLowerCase().includes(query));
    return new Set<GameId>(matched.map((g) => g.id));
  }, [query, t]);

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="text-lg shrink-0" />
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-xs sm:text-sm font-semibold text-sky-700 truncate inline-flex items-center gap-1">
              {isGroupMatch ? (
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">
                    {match.players.map((p) => p.name).join(' · ')}
                  </span>
                </span>
              ) : (
                <>
                  <span>{me.name} vs</span>
                  {opponent.isBot ? (
                    <span className="inline-flex items-center gap-1">
                      <span>Bot</span>
                      <BrandLogo />
                    </span>
                  ) : (
                    <span>{opponent.name}</span>
                  )}
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onLeaveMatch}
              aria-label={t.leave}
              className="inline-flex items-center gap-1 px-2.5 h-9 rounded-xl bg-white border border-slate-200 hover:bg-pink-50 hover:border-pink-200 text-xs font-semibold text-slate-700 hover:text-pink-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              <span>{t.leave}</span>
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
              canUseMic={!isGroupMatch && !otherPlayers.some((p) => p.isBot)}
              onExit={onLeaveMatch}
              exitLabel={t.leave}
              t={t}
            />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 flex flex-col justify-center gap-5">
        <div className="text-center space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            {t.chooseGame}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">{t.firstClickStarts}</p>
        </div>

        {/* Search Bar */}
        <div className="relative max-w-md mx-auto w-full">
          <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchGamePlaceholder}
            className="w-full ps-10 pe-10 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-xs transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute end-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {visibleGameIds.size === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3 max-w-md mx-auto my-4 shadow-xs w-full">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Search className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {t.noGamesFound}
            </p>
            <p className="text-xs text-slate-500 truncate max-w-xs mx-auto">
              &ldquo;{searchQuery}&rdquo;
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t.resetSearch}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleGameIds.has('the-square') && (
              <button
                type="button"
                disabled={isGroupMatch}
                onClick={() => !isGroupMatch && onSelectGame('the-square')}
                className={`group text-start bg-white border-2 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between gap-4 ${
                  isGroupMatch
                    ? 'border-slate-200 opacity-55 cursor-not-allowed grayscale-[30%]'
                    : 'border-emerald-500 hover:border-emerald-600 cursor-pointer'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Grid3X3 className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold text-emerald-700 text-end">
                      {isGroupMatch ? t.twoPlayersOnlyBadge : t.roundsPlayersMeta}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-display text-2xl font-extrabold text-slate-900">
                      The Square
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1">
                      {t.theSquareDesc}
                    </p>
                  </div>
                </div>

                <div
                  className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl text-white text-sm font-bold transition-colors ${
                    isGroupMatch
                      ? 'bg-slate-400'
                      : 'bg-emerald-600 group-hover:bg-emerald-700'
                  }`}
                >
                  {isGroupMatch ? (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>{t.twoPlayersOnlyHint}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>{t.chooseTheSquare}</span>
                    </>
                  )}
                </div>
              </button>
            )}

            {visibleGameIds.has('cards') && (
              <div className="relative bg-white border-2 border-sky-500 rounded-2xl p-5 shadow-sm hover:border-sky-600 transition-all flex flex-col justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setRulesOpen(true);
                  }}
                  aria-label={t.cardsRulesBtn}
                  title={t.cardsRulesBtn}
                  className="absolute top-3.5 end-3.5 w-8 h-8 rounded-xl bg-sky-50 border border-sky-200 hover:bg-sky-100 text-sky-700 flex items-center justify-center cursor-pointer transition-colors z-10"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onSelectGame('cards')}
                  className="group text-start flex-1 flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pe-9">
                      <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                        <Spade className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-bold text-sky-700">
                        {isGroupMatch ? t.multiPlayerCountMeta(2, 4) : t.cardsMeta}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-slate-900">
                        {t.cardsTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        {t.cardsDesc}
                      </p>
                    </div>
                  </div>

                  <div className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-sky-600 group-hover:bg-sky-700 text-white text-sm font-bold transition-colors">
                    <Play className="w-4 h-4 fill-current" />
                    <span>{t.chooseCards}</span>
                  </div>
                </button>
              </div>
            )}

            {visibleGameIds.has('uno') && (
              <div className="relative bg-white border-2 border-red-500 rounded-2xl p-5 shadow-sm hover:border-red-600 transition-all flex flex-col justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setUnoRulesOpen(true);
                  }}
                  aria-label={t.cardsRulesBtn}
                  title={t.cardsRulesBtn}
                  className="absolute top-3.5 end-3.5 w-8 h-8 rounded-xl bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 flex items-center justify-center cursor-pointer transition-colors z-10"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onSelectGame('uno')}
                  className="group text-start flex-1 flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pe-9">
                      <div className="w-11 h-11 rounded-xl bg-red-600 text-amber-300 font-display font-black italic text-sm flex items-center justify-center shrink-0 shadow-xs">
                        UNO
                      </div>
                      <span className="text-xs font-bold text-red-700">
                        {isGroupMatch ? t.multiPlayerCountMeta(2, 4) : t.unoMeta}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-slate-900">
                        {t.unoTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        {t.unoDesc}
                      </p>
                    </div>
                  </div>

                  <div className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-600 group-hover:bg-red-700 text-white text-sm font-bold transition-colors">
                    <Play className="w-4 h-4 fill-current" />
                    <span>{t.chooseUno}</span>
                  </div>
                </button>
              </div>
            )}

            {/* XO Card */}
            {visibleGameIds.has('xo') && (
              <div
                className={`relative bg-white border-2 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between gap-4 ${
                  isGroupMatch
                    ? 'border-slate-200 opacity-55 grayscale-[30%]'
                    : 'border-purple-500 hover:border-purple-600'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setXoRulesOpen(true);
                  }}
                  aria-label={t.cardsRulesBtn}
                  title={t.cardsRulesBtn}
                  className="absolute top-3.5 end-3.5 w-8 h-8 rounded-xl bg-purple-50 border border-purple-200 hover:bg-purple-100 text-purple-700 flex items-center justify-center cursor-pointer transition-colors z-10"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={isGroupMatch}
                  onClick={() => !isGroupMatch && onSelectGame('xo')}
                  className={`group text-start flex-1 flex flex-col justify-between gap-4 ${
                    isGroupMatch ? 'cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pe-9">
                      <div className="w-11 h-11 rounded-xl bg-purple-600 text-white font-display font-black text-base flex items-center justify-center shrink-0 shadow-xs">
                        XO
                      </div>
                      <span className="text-xs font-bold text-purple-700">
                        {isGroupMatch ? t.twoPlayersOnlyBadge : t.xoMeta}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-slate-900">
                        {t.xoTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        {t.xoDesc}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl text-white text-sm font-bold transition-colors ${
                      isGroupMatch
                        ? 'bg-slate-400'
                        : 'bg-purple-600 group-hover:bg-purple-700'
                    }`}
                  >
                    {isGroupMatch ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>{t.twoPlayersOnlyHint}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        <span>{t.chooseXo}</span>
                      </>
                    )}
                  </div>
                </button>
              </div>
            )}

            {/* IMAJOY Buttle Card */}
            {visibleGameIds.has('imajoy-buttle') && (
              <div className="relative bg-white border-2 border-amber-500 rounded-2xl p-5 shadow-sm hover:border-amber-600 transition-all flex flex-col justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setButtleRulesOpen(true);
                  }}
                  aria-label={t.cardsRulesBtn}
                  title={t.cardsRulesBtn}
                  className="absolute top-3.5 end-3.5 w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-700 flex items-center justify-center cursor-pointer transition-colors z-10"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onSelectGame('imajoy-buttle')}
                  className="group text-start flex-1 flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pe-9">
                      <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <Swords className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-bold text-amber-700">
                        {t.buttleMeta}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-slate-900">
                        {t.buttleTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        {t.buttleDesc}
                      </p>
                    </div>
                  </div>

                  <div className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 group-hover:bg-amber-600 text-white text-sm font-bold transition-colors">
                    <Play className="w-4 h-4 fill-current" />
                    <span>{t.chooseButtle}</span>
                  </div>
                </button>
              </div>
            )}

            {/* Connect 4 Card */}
            {visibleGameIds.has('connect4') && (
              <div
                className={`relative bg-white border-2 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between gap-4 ${
                  isGroupMatch
                    ? 'border-slate-200 opacity-55 grayscale-[30%]'
                    : 'border-blue-600 hover:border-blue-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setConnect4RulesOpen(true);
                  }}
                  aria-label={t.cardsRulesBtn}
                  title={t.cardsRulesBtn}
                  className="absolute top-3.5 end-3.5 w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 flex items-center justify-center cursor-pointer transition-colors z-10"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={isGroupMatch}
                  onClick={() => !isGroupMatch && onSelectGame('connect4')}
                  className={`group text-start flex-1 flex flex-col justify-between gap-4 ${
                    isGroupMatch ? 'cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pe-9">
                      <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center gap-0.5 shrink-0 shadow-xs">
                        <span className="w-3.5 h-3.5 rounded-full bg-red-500 border border-white/70" />
                        <span className="w-3.5 h-3.5 rounded-full bg-yellow-400 border border-white/70" />
                      </div>
                      <span className="text-xs font-bold text-blue-700">
                        {isGroupMatch ? t.twoPlayersOnlyBadge : t.connect4Meta}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-slate-900">
                        {t.connect4Title}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        {t.connect4Desc}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl text-white text-sm font-bold transition-colors ${
                      isGroupMatch
                        ? 'bg-slate-400'
                        : 'bg-blue-600 group-hover:bg-blue-700'
                    }`}
                  >
                    {isGroupMatch ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>{t.twoPlayersOnlyHint}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        <span>{t.chooseConnect4}</span>
                      </>
                    )}
                  </div>
                </button>
              </div>
            )}

            {/* Domino Card */}
            {visibleGameIds.has('domino') && (
              <div className="relative bg-white border-2 border-amber-600 rounded-2xl p-5 shadow-sm hover:border-amber-700 transition-all flex flex-col justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setDominoRulesOpen(true);
                  }}
                  aria-label={t.cardsRulesBtn}
                  title={t.cardsRulesBtn}
                  className="absolute top-3.5 end-3.5 w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-700 flex items-center justify-center cursor-pointer transition-colors z-10"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onSelectGame('domino')}
                  className="group text-start flex-1 flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pe-9">
                      <div className="w-11 h-11 rounded-xl bg-amber-600 text-white font-display font-black text-lg flex items-center justify-center shrink-0 shadow-xs">
                        🎲
                      </div>
                      <span className="text-xs font-bold text-amber-700">
                        {isGroupMatch ? t.multiPlayerCountMeta(2, 4) : t.dominoMeta}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-slate-900">
                        {t.dominoTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        {t.dominoDesc}
                      </p>
                    </div>
                  </div>

                  <div className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-600 group-hover:bg-amber-700 text-white text-sm font-bold transition-colors">
                    <Play className="w-4 h-4 fill-current" />
                    <span>{t.chooseDomino}</span>
                  </div>
                </button>
              </div>
            )}

            {/* Halal Ludo 3D Card */}
            {visibleGameIds.has('ludo') && (
              <div className="relative bg-white border-2 border-emerald-500 rounded-2xl p-5 shadow-sm hover:border-emerald-600 transition-all flex flex-col justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setLudoRulesOpen(true);
                  }}
                  aria-label={t.cardsRulesBtn}
                  title={t.cardsRulesBtn}
                  className="absolute top-3.5 end-3.5 w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-700 flex items-center justify-center cursor-pointer transition-colors z-10"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onSelectGame('ludo')}
                  className="group text-start flex-1 flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pe-9">
                      <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-200 p-1.5 grid grid-cols-2 gap-1 shrink-0 shadow-xs">
                        <span className="rounded-xs bg-red-500" />
                        <span className="rounded-xs bg-emerald-500" />
                        <span className="rounded-xs bg-sky-500" />
                        <span className="rounded-xs bg-amber-400" />
                      </div>
                      <span className="text-xs font-bold text-emerald-700">
                        {isGroupMatch ? t.multiPlayerCountMeta(2, 4) : t.ludoMeta}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-slate-900">
                        {t.ludoTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        {t.ludoDesc}
                      </p>
                    </div>
                  </div>

                  <div className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 group-hover:bg-emerald-700 text-white text-sm font-bold transition-colors">
                    <Play className="w-4 h-4 fill-current" />
                    <span>{t.chooseLudo}</span>
                  </div>
                </button>
              </div>
            )}

            {/* Kingdom Siege 3D Card (2 or 4 players ONLY) */}
            {visibleGameIds.has('kingdom-war') && (
              <div
                className={`relative bg-white border-2 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between gap-4 ${
                  isThreePlayers
                    ? 'border-slate-200 opacity-55 grayscale-[30%]'
                    : 'border-rose-500 hover:border-rose-600'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setKingdomRulesOpen(true);
                  }}
                  aria-label={t.cardsRulesBtn}
                  title={t.cardsRulesBtn}
                  className="absolute top-3.5 end-3.5 w-8 h-8 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 flex items-center justify-center cursor-pointer transition-colors z-10"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={isThreePlayers}
                  onClick={() => !isThreePlayers && onSelectGame('kingdom-war')}
                  className={`group text-start flex-1 flex flex-col justify-between gap-4 ${
                    isThreePlayers ? 'cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pe-9">
                      <div className="w-11 h-11 rounded-xl bg-rose-600 text-amber-200 flex items-center justify-center shrink-0 shadow-xs">
                        <Castle className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-bold text-rose-700">
                        {isThreePlayers ? t.kingdomTwoOrFourBadge : t.kingdomMeta}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-slate-900">
                        {t.kingdomTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        {t.kingdomDesc}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl text-white text-sm font-bold transition-colors ${
                      isThreePlayers
                        ? 'bg-slate-400'
                        : 'bg-rose-600 group-hover:bg-rose-700'
                    }`}
                  >
                    {isThreePlayers ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>{t.kingdomTwoOrFourHint}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        <span>{t.chooseKingdom}</span>
                      </>
                    )}
                  </div>
                </button>
              </div>
            )}

            {/* LOMBA IMAJOY 3D Formula Racing Card */}
            {visibleGameIds.has('lomba-imajoy') && (
              <div className="relative bg-white border-2 border-rose-600 rounded-2xl p-5 shadow-sm hover:border-rose-700 transition-all flex flex-col justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setLombaRulesOpen(true);
                  }}
                  aria-label={t.lombaRulesBtn}
                  title={t.lombaRulesBtn}
                  className="absolute top-3.5 end-3.5 w-8 h-8 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 flex items-center justify-center cursor-pointer transition-colors z-10"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onSelectGame('lomba-imajoy')}
                  className="group text-start flex-1 flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pe-9">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 shadow-xs overflow-hidden p-0.5">
                        {lombaCarLogo ? (
                          <img
                            src={lombaCarLogo}
                            alt="Lomba IMAJOY 3D Car"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span className="text-xl">🏎️</span>
                        )}
                      </div>
                      <span className="text-xs font-bold text-rose-700">
                        {isGroupMatch ? t.multiPlayerCountMeta(2, 4) : t.lombaMeta}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-slate-900">
                        {t.lombaTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        {t.lombaDesc}
                      </p>
                    </div>
                  </div>

                  <div className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-rose-600 group-hover:bg-rose-700 text-white text-sm font-bold transition-colors">
                    <Play className="w-4 h-4 fill-current" />
                    <span>{t.chooseLomba}</span>
                  </div>
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      <CardsRulesModal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        t={t}
      />

      <UnoRulesModal
        open={unoRulesOpen}
        onClose={() => setUnoRulesOpen(false)}
        t={t}
      />

      <XoRulesModal
        open={xoRulesOpen}
        onClose={() => setXoRulesOpen(false)}
        t={t}
      />

      <Connect4RulesModal
        open={connect4RulesOpen}
        onClose={() => setConnect4RulesOpen(false)}
        t={t}
      />

      <ButtleRulesModal
        open={buttleRulesOpen}
        onClose={() => setButtleRulesOpen(false)}
        t={t}
      />

      <DominoRulesModal
        isOpen={dominoRulesOpen}
        onClose={() => setDominoRulesOpen(false)}
        t={t}
      />

      <LudoRulesModal
        open={ludoRulesOpen}
        onClose={() => setLudoRulesOpen(false)}
        t={t}
      />

      <KingdomWarRulesModal
        open={kingdomRulesOpen}
        onClose={() => setKingdomRulesOpen(false)}
        t={t}
      />

      <LombaRulesModal
        open={lombaRulesOpen}
        onClose={() => setLombaRulesOpen(false)}
        t={t}
      />
    </div>
  );
}
