import { useMemo } from 'react';
import { Bot, Crown, Grid3X3, Radio, Spade, Swords, X } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  LiveCompetitionEntry,
  MatchHistoryEntry,
} from '../types/game.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';

interface LiveCompetitionsModalProps {
  open: boolean;
  onClose: () => void;
  competitions: LiveCompetitionEntry[];
  history: MatchHistoryEntry[];
  t: Translations;
}

interface PairGroup {
  key: string;
  playerNames: string[];
  games: MatchHistoryEntry[];
}

export function LiveCompetitionsModal({
  open,
  onClose,
  competitions,
  history,
  t,
}: LiveCompetitionsModalProps) {
  const pairGroups = useMemo<PairGroup[]>(() => {
    const map = new Map<string, PairGroup>();
    for (const item of history) {
      const names =
        item.playersSummary && item.playersSummary.length > 0
          ? item.playersSummary.map((ps) => ps.name.trim())
          : [item.player1Name.trim(), item.player2Name.trim()];
      const sortedKeys = [...names].sort((x, y) =>
        x.toLowerCase().localeCompare(y.toLowerCase()),
      );
      const key = sortedKeys.map((n) => n.toLowerCase()).join('::');
      let group = map.get(key);
      if (!group) {
        group = {
          key,
          playerNames: names,
          games: [],
        };
        map.set(key, group);
      }
      if (group.games.length < 12) {
        group.games.push(item);
      }
    }
    return Array.from(map.values()).slice(0, 15);
  }, [history]);

  if (!open) return null;

  const renderGameBadge = (gameName: string | null) => {
    if (gameName === 'uno' || gameName === 'UNO') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-red-600 text-amber-300 font-display font-black italic text-[11px]">
          UNO
        </span>
      );
    }
    if (gameName === 'cards' || gameName === 'CARDS') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-100 text-sky-800 border border-sky-200 font-display font-bold text-[11px]">
          <Spade className="w-3 h-3" />
          <span>CARDS</span>
        </span>
      );
    }
    if (gameName === 'xo' || gameName === 'XO') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-purple-600 text-white font-display font-black text-[11px]">
          XO
        </span>
      );
    }
    if (gameName === 'connect4' || gameName === 'Connect 4') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-600 text-white font-display font-black text-[11px]">
          Connect 4
        </span>
      );
    }
    if (gameName === 'imajoy-buttle' || gameName === 'IMAJOY Buttle') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900 text-amber-300 border border-amber-400 font-display font-bold text-[11px]">
          <Swords className="w-3 h-3" />
          <span>IMAJOY Buttle</span>
        </span>
      );
    }
    if (gameName === 'domino' || gameName === 'Domino') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-600 text-white font-display font-black text-[11px]">
          🎲 Domino
        </span>
      );
    }
    if (gameName === 'ludo' || gameName === 'Ludo 3D') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-display font-bold text-[11px]">
          <span className="grid grid-cols-2 gap-0.5 w-2.5 h-2.5" aria-hidden="true">
            <span className="bg-red-500 rounded-[1px]" />
            <span className="bg-emerald-500 rounded-[1px]" />
            <span className="bg-sky-500 rounded-[1px]" />
            <span className="bg-amber-400 rounded-[1px]" />
          </span>
          <span>Ludo 3D</span>
        </span>
      );
    }
    if (
      gameName === 'kingdom-war' ||
      gameName === 'Perang Kerajaan' ||
      gameName === 'Kingdom Siege 3D' ||
      gameName === 'Perang Kerajaan 3D'
    ) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-600 text-amber-100 border border-rose-400 font-display font-bold text-[11px]">
          <Swords className="w-3 h-3" />
          <span>{t.kingdomTitle}</span>
        </span>
      );
    }
    if (
      gameName === 'lomba-imajoy' ||
      gameName === 'LOMBA IMAJOY' ||
      gameName === 'Lomba IMAJOY'
    ) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900 text-rose-400 border border-rose-500 font-display font-bold text-[11px]">
          <span>🏎️</span>
          <span>{t.lombaTitle}</span>
        </span>
      );
    }
    if (gameName === 'the-square' || gameName === 'The Square') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 font-display font-bold text-[11px]">
          <Grid3X3 className="w-3 h-3" />
          <span>The Square</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-[11px]">
        {t.choosingGameLabel}
      </span>
    );
  };

  const renderPhaseLabel = (comp: LiveCompetitionEntry) => {
    if (comp.phase === 'GAME_SELECT') return t.choosingGameLabel;
    if (comp.phase === 'SETUP') return t.setupGameLabel;
    if (comp.phase === 'MATCH_OVER') return t.finishedGameLabel;
    return t.playingGameLabel;
  };

  const renderProgressMeta = (comp: LiveCompetitionEntry) => {
    if (comp.selectedGame === 'the-square' && comp.phase !== 'GAME_SELECT') {
      if (comp.phase === 'SETUP') return `${comp.boardSize}×${comp.boardSize}`;
      return `${t.roundCounter(comp.currentRound, comp.maxRounds)} · ${comp.boardSize}×${comp.boardSize}`;
    }
    if (comp.selectedGame === 'xo' && comp.phase !== 'GAME_SELECT') {
      const sz = comp.xoMode === 'mega' ? '5×5' : '3×3';
      if (comp.phase === 'SETUP') return sz;
      return `${t.roundCounter(comp.currentRound, comp.maxRounds)} · ${sz}`;
    }
    if (comp.selectedGame === 'connect4' && comp.phase !== 'GAME_SELECT') {
      const sz = comp.connect4Variant === 'wide' ? '8×7' : '7×6';
      if (comp.phase === 'SETUP') return sz;
      return `${t.roundCounter(comp.currentRound, comp.maxRounds)} · ${sz}`;
    }
    if (comp.selectedGame === 'imajoy-buttle') {
      const sz = comp.buttleGridSize || 6;
      return `3D · ${sz}×${sz} RTS`;
    }
    if (comp.selectedGame === 'cards' && comp.dealNumber) {
      return t.cardsDealCounter(comp.dealNumber);
    }
    if (comp.selectedGame === 'domino') {
      return `${comp.dominoMode === 'block' ? 'Block' : 'Draw'} · Boneyard: ${comp.dominoBoneyardCount ?? 14}`;
    }
    if (comp.selectedGame === 'kingdom-war') {
      return t.kingdomTitle;
    }
    if (comp.selectedGame === 'lomba-imajoy') {
      return t.lombaTitle;
    }
    return null;
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
    >
      <div className="w-full max-w-2xl max-h-[86vh] flex flex-col bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
              <Swords className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                <span>{t.liveCompetitionsTitle}</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <BrandLogo className="text-base sm:text-xl" />
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold font-mono-num">
              <span
                className={`w-2 h-2 rounded-full ${
                  competitions.length > 0
                    ? 'bg-emerald-500 animate-pulse'
                    : 'bg-slate-300'
                }`}
              />
              <span>{t.livePlayersBadge(competitions.length)}</span>
            </span>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              aria-label={t.close}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Active Competitions Right Now */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-600" />
              <h3 className="font-display text-sm font-extrabold text-slate-800">
                {t.liveNowSection}
              </h3>
            </div>

            {competitions.length === 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 text-center space-y-1">
                <p className="font-display text-sm sm:text-base font-semibold text-slate-700">
                  {t.noLiveCompetitions}
                </p>
                <p className="text-xs sm:text-sm text-slate-500">
                  {t.noLiveCompetitionsSub}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {competitions.map((comp) => {
                  const meta = renderProgressMeta(comp);
                  return (
                    <div
                      key={comp.id}
                      className="p-3.5 sm:p-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/30 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          {renderGameBadge(comp.selectedGame)}
                          {meta && (
                            <span className="text-xs font-mono-num font-semibold text-slate-600">
                              {meta}
                            </span>
                          )}
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${
                            comp.phase === 'MATCH_OVER'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          {renderPhaseLabel(comp)}
                        </span>
                      </div>

                      {/* Who vs Who */}
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border border-slate-200 px-3 py-2.5">
                        {comp.playersSummary && comp.playersSummary.length > 2 ? (
                          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                            {comp.playersSummary.map((ps, idx) => {
                              const roleColors = [
                                'text-emerald-700',
                                'text-pink-700',
                                'text-sky-700',
                                'text-amber-700',
                              ];
                              const countStat =
                                comp.selectedGame === 'uno' &&
                                comp.phase === 'PLAYING' &&
                                typeof ps.cardsLeft === 'number'
                                  ? `${ps.cardsLeft}🎴`
                                  : comp.selectedGame === 'domino' &&
                                      comp.phase === 'PLAYING' &&
                                      typeof ps.tilesLeft === 'number'
                                    ? `${ps.tilesLeft}🎲`
                                    : `${ps.score}`;
                              return (
                                <span
                                  key={`${comp.id}-${ps.name}-${idx}`}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold"
                                >
                                  {ps.isBot && <Bot className="w-3 h-3 text-emerald-600" />}
                                  <span className={roleColors[idx % roleColors.length]}>
                                    {ps.name}
                                  </span>
                                  <span className="font-mono-num text-slate-900">
                                    {countStat}
                                  </span>
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 flex-wrap min-w-0">
                            <span className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700">
                              {comp.player1IsBot && <Bot className="w-3.5 h-3.5" />}
                              <span>{comp.player1Name}</span>
                            </span>

                            {comp.selectedGame === 'uno' &&
                            comp.phase === 'PLAYING' &&
                            typeof comp.player1CardsLeft === 'number' &&
                            typeof comp.player2CardsLeft === 'number' ? (
                              <span className="font-mono-num text-xs font-extrabold text-slate-800 px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200">
                                {comp.player1CardsLeft} vs {comp.player2CardsLeft}
                              </span>
                            ) : (
                              <span className="font-mono-num text-sm font-extrabold text-slate-900 px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200">
                                {comp.player1Score} - {comp.player2Score}
                              </span>
                            )}

                            <span className="inline-flex items-center gap-1 text-sm font-bold text-pink-700">
                              {comp.player2IsBot && <Bot className="w-3.5 h-3.5" />}
                              <span>{comp.player2Name}</span>
                            </span>
                          </div>
                        )}

                        {comp.winnerName ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
                            <Crown className="w-3.5 h-3.5 text-amber-500" />
                            <span>
                              {t.winnerLabel}:{' '}
                              {comp.winnerName === 'Seri'
                                ? t.cardsTieWinner
                                : comp.winnerName}
                            </span>
                          </div>
                        ) : comp.phase === 'PLAYING' ? (
                          <span className="text-[11px] font-semibold text-sky-700">
                            {t.waitingPlayerTurn(comp.turnPlayerName)}
                          </span>
                        ) : null}
                      </div>

                      {/* Past Games Played Together by This Pair */}
                      {comp.pastGames.length > 0 && (
                        <div className="bg-white/90 border border-slate-200 rounded-xl p-2.5 space-y-1.5">
                          <p className="text-[11px] font-bold text-slate-500">
                            {t.gamesPlayedTogether}
                          </p>
                          <div className="space-y-1">
                            {comp.pastGames.map((pg) => (
                              <div
                                key={pg.id}
                                className="flex flex-wrap items-center justify-between gap-2 text-xs py-1 border-b last:border-b-0 border-slate-100"
                              >
                                <div className="flex items-center gap-2">
                                  {renderGameBadge(pg.gameName)}
                                  <span className="font-mono-num text-slate-600 font-semibold">
                                    {pg.playersSummary && pg.playersSummary.length > 2
                                      ? pg.playersSummary
                                          .map((ps) => `${ps.name}: ${ps.score}`)
                                          .join(' · ')
                                      : `${pg.player1Score} - ${pg.player2Score}`}
                                  </span>
                                </div>
                                <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                                  <Crown className="w-3 h-3 text-amber-500" />
                                  <span>
                                    {pg.kingName === 'Seri'
                                      ? t.cardsTieWinner
                                      : pg.kingName}
                                  </span>
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Winners Across Different Games Played by Each Pair */}
          {pairGroups.length > 0 && (
            <section className="space-y-2.5 pt-2 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500" />
                <h3 className="font-display text-sm font-extrabold text-slate-800">
                  {t.allGameWinnersSection}
                </h3>
              </div>

              <div className="space-y-2.5">
                {pairGroups.map((group) => (
                  <div
                    key={group.key}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900">
                      {group.playerNames.map((pname, idx) => {
                        const cols = [
                          'text-emerald-700',
                          'text-pink-700',
                          'text-sky-700',
                          'text-amber-700',
                        ];
                        return (
                          <span key={`${group.key}-${pname}-${idx}`} className="inline-flex items-center gap-1.5">
                            {idx > 0 && (
                              <span className="text-slate-400 text-xs">vs</span>
                            )}
                            <span className={cols[idx % cols.length]}>{pname}</span>
                          </span>
                        );
                      })}
                    </div>

                    <div className="space-y-1">
                      {group.games.map((g) => (
                        <div
                          key={g.id}
                          className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            {renderGameBadge(g.gameName)}
                            <span className="font-mono-num text-slate-700 font-semibold">
                              {g.playersSummary && g.playersSummary.length > 2
                                ? g.playersSummary
                                    .map((ps) => `${ps.name} ${ps.score}`)
                                    .join(' · ')
                                : `${g.player1Name} ${g.player1Score} - ${g.player2Score} ${g.player2Name}`}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                            <Crown className="w-3.5 h-3.5 text-amber-500" />
                            <span>
                              {g.kingName === 'Seri' ? t.cardsTieWinner : g.kingName}
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
