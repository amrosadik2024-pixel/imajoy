import { useState } from 'react';
import { X, Crown, Trophy, Calendar } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  Language,
  MatchHistoryEntry,
  PlayerLeaderboardStat,
} from '../types/game.ts';
import { soundEngine } from '../utils/sound.ts';
import { BrandLogo } from './BrandLogo.tsx';

interface ScoreboardModalProps {
  open: boolean;
  onClose: () => void;
  history: MatchHistoryEntry[];
  leaderboard: PlayerLeaderboardStat[];
  snapshots: Record<string, string>;
  lang: Language;
  t: Translations;
}

export function ScoreboardModal({
  open,
  onClose,
  history,
  leaderboard,
  snapshots,
  lang,
  t,
}: ScoreboardModalProps) {
  const [tab, setTab] = useState<'riwayat' | 'klasemen'>('riwayat');

  if (!open) return null;

  const getObjectName = (id: string) => t.objectNames[id] || id;

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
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
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600">
              <Trophy className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-1.5">
              <span>{t.scoreboard}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <BrandLogo className="text-lg sm:text-xl" />
            </h2>
          </div>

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

        <div className="px-4 sm:px-5 pt-3 flex items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTab('riwayat');
              }}
              className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'riwayat'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.historyTab(history.length)}
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTab('klasemen');
              }}
              className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'klasemen'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.leaderboardTab(leaderboard.length)}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === 'riwayat' ? (
            history.length === 0 ? (
              <div className="py-10 text-center space-y-1.5">
                <p className="font-display text-base font-semibold text-slate-700">
                  {t.noHistory}
                </p>
                <p className="text-xs sm:text-sm text-slate-500">{t.noHistorySub}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Calendar className="w-3.5 h-3.5 text-sky-600" />
                        <span>{formatDate(item.playedAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">
                          {item.gameName === 'UNO'
                            ? 'UNO'
                            : item.gameName === 'Domino'
                              ? 'Domino'
                              : item.gameName === 'Ludo 3D'
                                ? 'Ludo 3D'
                                : item.gameName === 'Perang Kerajaan' ||
                                    item.gameName === 'Kingdom Siege 3D' ||
                                    item.gameName === 'Perang Kerajaan 3D'
                                  ? t.kingdomTitle
                                  : item.gameName === 'IMAJOY Buttle'
                                    ? `IMAJOY Buttle · ${item.boardSize || 6}×${item.boardSize || 6}`
                                    : item.gameName === 'Connect 4'
                                      ? `Connect 4 · ${item.boardSize === 8 ? '8×7' : '7×6'}`
                                      : item.gameName === 'XO'
                                        ? `XO · ${item.boardSize}×${item.boardSize}`
                                        : item.gameName === 'CARDS' || !item.boardSize
                                          ? 'CARDS'
                                          : t.boardLabel(item.boardSize)}
                        </span>
                      </div>

                      {item.playersSummary && item.playersSummary.length > 2 ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {item.playersSummary.map((ps, pIdx) => {
                            const roleColors = [
                              'text-emerald-700 bg-emerald-50 border-emerald-200',
                              'text-pink-700 bg-pink-50 border-pink-200',
                              'text-sky-700 bg-sky-50 border-sky-200',
                              'text-amber-700 bg-amber-50 border-amber-200',
                            ];
                            const cls = roleColors[pIdx % roleColors.length];
                            return (
                              <span
                                key={`${item.id}-${ps.name}-${pIdx}`}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-bold ${cls}`}
                              >
                                <span className="truncate max-w-[110px]">{ps.name}</span>
                                <span className="font-mono-num text-slate-900 bg-white px-1.5 py-0.5 rounded-md border border-slate-200">
                                  {ps.score}
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="flex items-center gap-1.5">
                            {snapshots[item.player1ObjectId] ? (
                              <img
                                src={snapshots[item.player1ObjectId]}
                                alt={getObjectName(item.player1ObjectId)}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 object-contain"
                              />
                            ) : item.player1ObjectId === 'domino-tile' ? (
                              <span className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center text-xs">
                                🎲
                              </span>
                            ) : item.player1ObjectId === 'uno-red' ? (
                              <span className="w-7 h-7 rounded-lg bg-red-600 text-amber-300 font-display font-black italic text-[9px] flex items-center justify-center">
                                UNO
                              </span>
                            ) : item.player1ObjectId === 'xo-x' ? (
                              <span className="w-7 h-7 rounded-lg bg-purple-100 border border-purple-200 text-purple-700 font-display font-black text-xs flex items-center justify-center">
                                X
                              </span>
                            ) : item.player1ObjectId === 'connect4-red' ? (
                              <span className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
                                <span className="w-4 h-4 rounded-full bg-red-500 border border-white/60" />
                              </span>
                            ) : item.player1ObjectId.startsWith('buttle-') ? (
                              <span className="w-7 h-7 rounded-lg bg-slate-900 border border-amber-400 text-amber-300 font-display font-black text-[10px] flex items-center justify-center">
                                ⚔
                              </span>
                            ) : item.player1ObjectId.startsWith('ludo-') ? (
                              <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 p-1 grid grid-cols-2 gap-0.5">
                                <span className="bg-red-500 rounded-[1px]" />
                                <span className="bg-emerald-500 rounded-[1px]" />
                                <span className="bg-sky-500 rounded-[1px]" />
                                <span className="bg-amber-400 rounded-[1px]" />
                              </span>
                            ) : item.player1ObjectId.startsWith('kw-') ? (
                              <span className="w-7 h-7 rounded-lg bg-rose-600 border border-rose-300 text-amber-200 font-display font-black text-xs flex items-center justify-center">
                                🏰
                              </span>
                            ) : (
                              <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-sm font-bold text-slate-900">
                                ♠
                              </span>
                            )}
                            <span className="text-sm font-semibold text-emerald-700">
                              {item.player1Name}
                            </span>
                          </div>

                          <span className="font-mono-num text-base font-bold text-slate-900 px-2 py-0.5 rounded-lg bg-white border border-slate-200">
                            {item.player1Score} - {item.player2Score}
                          </span>

                          <div className="flex items-center gap-1.5">
                            {snapshots[item.player2ObjectId] ? (
                              <img
                                src={snapshots[item.player2ObjectId]}
                                alt={getObjectName(item.player2ObjectId)}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 rounded-lg bg-pink-50 border border-pink-200 object-contain"
                              />
                            ) : item.player2ObjectId === 'uno-blue' ? (
                              <span className="w-7 h-7 rounded-lg bg-blue-600 text-amber-300 font-display font-black italic text-[9px] flex items-center justify-center">
                                UNO
                              </span>
                            ) : item.player2ObjectId === 'xo-o' ? (
                              <span className="w-7 h-7 rounded-lg bg-pink-100 border border-pink-200 text-pink-700 font-display font-black text-xs flex items-center justify-center">
                                O
                              </span>
                            ) : item.player2ObjectId === 'connect4-yellow' ? (
                              <span className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
                                <span className="w-4 h-4 rounded-full bg-yellow-400 border border-white/60" />
                              </span>
                            ) : item.player2ObjectId.startsWith('buttle-') ? (
                              <span className="w-7 h-7 rounded-lg bg-slate-900 border border-amber-400 text-amber-300 font-display font-black text-[10px] flex items-center justify-center">
                                ⚔
                              </span>
                            ) : item.player2ObjectId.startsWith('ludo-') ? (
                              <span className="w-7 h-7 rounded-lg bg-pink-50 border border-pink-200 p-1 grid grid-cols-2 gap-0.5">
                                <span className="bg-red-500 rounded-[1px]" />
                                <span className="bg-emerald-500 rounded-[1px]" />
                                <span className="bg-sky-500 rounded-[1px]" />
                                <span className="bg-amber-400 rounded-[1px]" />
                              </span>
                            ) : item.player2ObjectId.startsWith('kw-') ? (
                              <span className="w-7 h-7 rounded-lg bg-rose-600 border border-rose-300 text-amber-200 font-display font-black text-xs flex items-center justify-center">
                                🏰
                              </span>
                            ) : (
                              <span className="w-7 h-7 rounded-lg bg-pink-50 border border-pink-200 flex items-center justify-center text-sm font-bold text-red-600">
                                ♥
                              </span>
                            )}
                            <span className="text-sm font-semibold text-pink-700">
                              {item.player2Name}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 shrink-0">
                      <Crown className="w-4 h-4 text-amber-500" />
                      <div>
                        <p className="text-[10px] font-medium text-slate-500">
                          {t.kingLabel}
                        </p>
                        <p className="text-xs font-bold text-slate-900">
                          {item.kingName === 'Seri' ? t.cardsTieWinner : item.kingName}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : leaderboard.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="font-display text-base font-semibold text-slate-700">
                {t.noLeaderboard}
              </p>
              <p className="text-xs sm:text-sm text-slate-500">
                {t.noLeaderboardSub}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2.5 pe-3 text-start">{t.rankCol}</th>
                    <th className="py-2.5 px-3 text-start">{t.playerCol}</th>
                    <th className="py-2.5 px-3 text-end">{t.kingCol}</th>
                    <th className="py-2.5 px-3 text-end">{t.roundsWonCol}</th>
                    <th className="py-2.5 ps-3 text-end">{t.playedCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {leaderboard.map((row, idx) => (
                    <tr key={row.name} className="hover:bg-slate-50">
                      <td className="py-2.5 pe-3 font-mono-num font-bold text-slate-700">
                        #{idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {row.name}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono-num font-bold text-emerald-700">
                        {row.matchesWon}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono-num text-sky-700">
                        {row.roundsWon}
                      </td>
                      <td className="py-2.5 ps-3 text-end font-mono-num text-slate-600">
                        {row.matchesPlayed}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
