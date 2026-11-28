import { useState } from 'react';
import {
  Search,
  Send,
  Trophy,
  Copy,
  Check,
  Bell,
  Users,
  Download,
  Bot,
  Swords,
  X,
  Clock,
  Gamepad2,
  User,
  Sparkles,
  ShieldCheck,
  Mail,
  Crown,
  LogOut,
  Edit3,
  Grid3X3,
  Spade,
  Castle,
  Volume2,
  VolumeX,
  Languages,
  Shield,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type {
  GameInvite,
  GroupInviteState,
  Language,
  LobbyPlayer,
} from '../types/game.ts';
import { copyTextToClipboard } from '../utils/clipboard.ts';
import { soundEngine } from '../utils/sound.ts';
import { useAccount } from '../context/AccountContext.tsx';
import { BrandLogo } from './BrandLogo.tsx';
import { ProfileMenu } from './ProfileMenu.tsx';
import { AdminPanelModal } from './AdminPanelModal.tsx';

interface LobbyScreenProps {
  me: LobbyPlayer;
  players: LobbyPlayer[];
  sentInvite: GameInvite | null;
  groupInvite: GroupInviteState | null;
  onSendInvite: (targetId: string) => void;
  onSendGroupInvite: (targetIds: string[]) => void;
  onCancelInvite: (inviteId: string) => void;
  onCancelGroupInvite: (inviteId: string) => void;
  onLogout: () => void;
  onOpenScoreboard: () => void;
  onOpenCompetitions: () => void;
  liveCount: number;
  onOpenInstallModal: () => void;
  isInstalled: boolean;
  muted: boolean;
  onToggleMute: () => void;
  motionEnabled: boolean;
  onToggleMotion: () => void;
  notifPermission: NotificationPermission | 'unsupported';
  onRequestNotifPermission: () => void;
  lang: Language;
  onToggleLang: () => void;
  onStartMatchmaking: () => void;
  onCancelMatchmaking: () => void;
  onToast: (msg: string) => void;
  t: Translations;
}

type LobbyTab = 'waiting' | 'games' | 'find' | 'profile' | 'admin';

export function LobbyScreen({
  me,
  players,
  sentInvite,
  groupInvite,
  onSendInvite,
  onSendGroupInvite,
  onCancelInvite,
  onCancelGroupInvite,
  onLogout,
  onOpenScoreboard,
  onOpenCompetitions,
  liveCount,
  onOpenInstallModal,
  isInstalled,
  muted,
  onToggleMute,
  motionEnabled,
  onToggleMotion,
  notifPermission,
  onRequestNotifPermission,
  lang,
  onToggleLang,
  onStartMatchmaking,
  onCancelMatchmaking,
  onToast,
  t,
}: LobbyScreenProps) {
  const [activeTab, setActiveTab] = useState<LobbyTab>('waiting');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [groupSelectMode, setGroupSelectMode] = useState(false);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSearchingMatch, setIsSearchingMatch] = useState(false);

  const [isEditingName, setIsEditingName] = useState(false);
  const [newNameInput, setNewNameInput] = useState(me.name);

  const { account, openRegisterModal, openAdminModal, signOutAccount, renamePlayer } = useAccount();

  const otherPlayers = players.filter((p) => p.id !== me.id);
  const filteredPlayers = otherPlayers.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  const handleCopyLink = async () => {
    soundEngine.playClick();
    const ok = await copyTextToClipboard(window.location.href);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const toggleGroupMode = () => {
    soundEngine.playClick();
    setSelectedPlayerId(null);
    setSelectedGroupIds([]);
    setGroupSelectMode((prev) => !prev);
  };

  const toggleGroupPlayer = (playerId: string, isWaiting: boolean) => {
    if (!isWaiting) return;
    soundEngine.playClick();
    setSelectedGroupIds((prev) => {
      if (prev.includes(playerId)) {
        return prev.filter((id) => id !== playerId);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, playerId];
    });
  };

  const handleSubmitGroupInvite = () => {
    if (selectedGroupIds.length === 0) return;
    onSendGroupInvite(selectedGroupIds);
    setGroupSelectMode(false);
    setSelectedGroupIds([]);
  };

  const handleSelectTab = (tab: LobbyTab) => {
    soundEngine.playClick();
    if (activeTab === 'find' && tab !== 'find' && isSearchingMatch) {
      setIsSearchingMatch(false);
      onCancelMatchmaking();
    }
    setActiveTab(tab);
  };

  const handleGamePlayClick = () => {
    soundEngine.playClick();
    onToast(t.gamesFindPartnerFirstNotice);
    handleSelectTab('waiting');
  };

  const handleToggleFindMatch = () => {
    soundEngine.playClick();
    if (!account?.verified) {
      onToast(t.findPartnerRestricted);
      return;
    }
    if (isSearchingMatch) {
      setIsSearchingMatch(false);
      onCancelMatchmaking();
    } else {
      setIsSearchingMatch(true);
      onStartMatchmaking();
      onToast(t.findPartnerSearching);
    }
  };

  const handleSaveRename = async () => {
    const ok = await renamePlayer(newNameInput);
    if (ok) {
      setIsEditingName(false);
    }
  };

  const acceptedMembersCount = groupInvite
    ? 1 + groupInvite.members.filter((m) => m.status === 'accepted').length
    : 0;
  const totalGroupCount = groupInvite ? 1 + groupInvite.members.length : 0;

  const gamesList = [
    { id: 'the-square', name: 'The Square', desc: t.theSquareDesc, icon: Grid3X3, color: 'emerald' },
    { id: 'cards', name: t.cardsTitle, desc: t.cardsDesc, icon: Spade, color: 'sky' },
    { id: 'uno', name: t.unoTitle, desc: t.unoDesc, icon: () => <span className="font-display font-black text-sm">UNO</span>, color: 'red' },
    { id: 'xo', name: t.xoTitle, desc: t.xoDesc, icon: () => <span className="font-display font-black text-sm">XO</span>, color: 'purple' },
    { id: 'imajoy-buttle', name: t.buttleTitle, desc: t.buttleDesc, icon: Swords, color: 'amber' },
    { id: 'connect4', name: t.connect4Title, desc: t.connect4Desc, icon: Users, color: 'blue' },
    { id: 'domino', name: t.dominoTitle, desc: t.dominoDesc, icon: () => <span className="text-lg">🎲</span>, color: 'amber' },
    { id: 'ludo', name: t.ludoTitle, desc: t.ludoDesc, icon: () => <span className="text-lg">🎯</span>, color: 'emerald' },
    { id: 'kingdom-war', name: t.kingdomTitle, desc: t.kingdomDesc, icon: Castle, color: 'rose' },
    { id: 'lomba-imajoy', name: t.lombaTitle, desc: t.lombaDesc, icon: () => <span className="text-lg">🏎️</span>, color: 'rose' },
  ];

  return (
    <div className="min-h-[100dvh] bg-[#F4F7F9] flex flex-col pb-20 sm:pb-6">
      <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-3 sticky top-0 z-30">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo className="text-lg shrink-0" />
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-sm font-bold text-emerald-700 truncate">
              {me.name}
            </span>
            {account?.verified && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                <ShieldCheck className="w-3 h-3" />
                <span>{t.accountVerifiedBadge}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenScoreboard}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-3.5 h-3.5 text-pink-500" />
              <span>{t.scoreShort}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCompetitions}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Swords className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t.liveBtnShort}</span>
              {liveCount > 0 && (
                <span className="px-1.5 rounded-md bg-emerald-600 text-white font-mono-num text-[10px] font-bold">
                  {liveCount}
                </span>
              )}
            </button>

            <ProfileMenu
              playerName={me.name}
              lang={lang}
              onToggleLang={onToggleLang}
              motionEnabled={motionEnabled}
              onToggleMotion={onToggleMotion}
              muted={muted}
              onToggleMute={onToggleMute}
              canUseMic={false}
              onExit={account?.verified ? undefined : onLogout}
              exitLabel={t.leave}
              t={t}
            />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-3 sm:px-6 py-4 space-y-3">
        {/* TAB 1: WAITING LIST */}
        {activeTab === 'waiting' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedLink ? t.linkCopied : t.copyLink}</span>
              </button>

              <button
                type="button"
                onClick={toggleGroupMode}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                  groupSelectMode
                    ? 'bg-pink-600 hover:bg-pink-700 text-white border-pink-600 shadow-xs'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-xs'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>{groupSelectMode ? t.cancelLabel : t.groupButton}</span>
              </button>

              {!isInstalled && (
                <button
                  type="button"
                  onClick={onOpenInstallModal}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>APK</span>
                </button>
              )}

              {notifPermission === 'default' && (
                <button
                  type="button"
                  onClick={onRequestNotifPermission}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Bell className="w-4 h-4" />
                  <span>{t.notifications}</span>
                </button>
              )}
            </div>

            {sentInvite && !groupInvite && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-sm text-emerald-900 font-medium">
                <span className="truncate">{t.waitingInvite(sentInvite.toName)}</span>
                <button
                  type="button"
                  onClick={() => onCancelInvite(sentInvite.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-200 hover:bg-pink-50 hover:border-pink-200 text-xs font-semibold text-slate-700 hover:text-pink-700 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{t.cancelLabel}</span>
                </button>
              </div>
            )}

            {groupInvite && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-emerald-900 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-emerald-600" />
                      <span>{t.groupWaitingTitle}</span>
                    </p>
                    <p className="text-[11px] font-medium text-emerald-700">
                      {t.groupWaitingSub(acceptedMembersCount, totalGroupCount)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCancelGroupInvite(groupInvite.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-emerald-200 hover:bg-pink-50 hover:border-pink-200 text-xs font-semibold text-slate-700 hover:text-pink-700 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{t.cancelLabel}</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-xs font-semibold text-emerald-800">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{groupInvite.hostName}</span>
                    <span className="text-[10px] text-emerald-600">({t.groupReadyBadge})</span>
                  </span>
                  {groupInvite.members.map((m) => (
                    <span
                      key={m.id}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border text-xs font-semibold ${
                        m.status === 'accepted'
                          ? 'border-emerald-300 text-emerald-800'
                          : 'border-amber-200 text-amber-800'
                      }`}
                    >
                      {m.status === 'accepted' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                      )}
                      <span>{m.name}</span>
                      <span className="text-[10px] opacity-80">
                        ({m.status === 'accepted' ? t.groupReadyBadge : t.groupPendingBadge})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {groupSelectMode && (
              <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs sm:text-sm font-bold text-sky-900">
                    {t.groupSelectTitle}
                  </p>
                  <p className="text-xs text-sky-700">
                    {t.groupSelectHint(selectedGroupIds.length, 3)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={selectedGroupIds.length === 0}
                    onClick={handleSubmitGroupInvite}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{t.groupSendInviteBtn(selectedGroupIds.length)}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h1 className="font-display text-base sm:text-lg font-bold text-slate-900">
                  {t.waitingList}
                </h1>
                <span className="text-xs font-semibold text-slate-500 font-mono-num">
                  {t.onlineCount(otherPlayers.filter((p) => !p.isBot).length)}
                </span>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
                />
              </div>

              {filteredPlayers.length === 0 ? (
                <div className="py-10 px-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center space-y-1.5">
                  <Users className="w-7 h-7 text-sky-500 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">
                    {otherPlayers.length === 0 ? t.noOtherPlayers : t.nameNotFound}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredPlayers.map((player) => {
                    const isSelected = selectedPlayerId === player.id;
                    const isGroupChecked = selectedGroupIds.includes(player.id);
                    const isWaiting = player.status === 'waiting';
                    const alreadyInvited = sentInvite?.toId === player.id;
                    const disableGroupPick =
                      !isWaiting || (!isGroupChecked && selectedGroupIds.length >= 3);

                    return (
                      <div
                        key={player.id}
                        className={`rounded-xl border transition-all ${
                          groupSelectMode
                            ? isGroupChecked
                              ? 'border-emerald-500 bg-emerald-50/50'
                              : 'border-slate-200 bg-white'
                            : isSelected
                              ? 'border-pink-400 bg-pink-50/40'
                              : 'border-slate-200 bg-white'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={groupSelectMode && disableGroupPick}
                          onClick={() => {
                            if (groupSelectMode) {
                              toggleGroupPlayer(player.id, isWaiting);
                            } else {
                              setSelectedPlayerId(isSelected ? null : player.id);
                            }
                          }}
                          className={`w-full px-3.5 py-3 flex items-center justify-between gap-3 text-start ${
                            groupSelectMode && disableGroupPick
                              ? 'opacity-50 cursor-not-allowed'
                              : 'cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-lg flex items-center justify-center font-display font-bold text-sm text-white shrink-0 ${
                                player.isBot
                                  ? 'bg-emerald-600'
                                  : isWaiting
                                    ? 'bg-sky-600'
                                    : 'bg-slate-400'
                              }`}
                            >
                              {player.isBot ? (
                                <Bot className="w-5 h-5" />
                              ) : (
                                player.name.charAt(0).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <p className="text-sm font-bold text-slate-900 truncate">
                                  {player.isBot ? (
                                    <span className="inline-flex items-center gap-1">
                                      <span>Bot</span>
                                      <BrandLogo />
                                    </span>
                                  ) : (
                                    player.name
                                  )}
                                </p>
                              </div>
                              <p className="text-[11px] text-slate-500">
                                {player.isBot
                                  ? t.botReadySubtitle
                                  : isWaiting
                                    ? t.readyToPlay
                                    : t.inGame}
                              </p>
                            </div>
                          </div>

                          {groupSelectMode ? (
                            <span
                              className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${
                                isGroupChecked
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {isGroupChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-sky-700 shrink-0">
                              {isSelected ? t.close : t.select}
                            </span>
                          )}
                        </button>

                        {!groupSelectMode && isSelected && (
                          <div className="px-3.5 pb-3 pt-2 flex items-center justify-between gap-3 border-t border-pink-200/70">
                            <p className="text-xs sm:text-sm font-medium text-slate-800">
                              {isWaiting ? t.inviteThisPerson : t.playingNow}
                            </p>
                            <button
                              type="button"
                              disabled={!isWaiting || alreadyInvited}
                              onClick={() => onSendInvite(player.id)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{alreadyInvited ? t.invited : t.invite}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: GAMES */}
        {activeTab === 'games' && (
          <div className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center space-y-1">
              <h2 className="font-display text-base font-bold text-amber-900">
                {t.chooseGame}
              </h2>
              <p className="text-xs text-amber-700">
                {t.gamesFindPartnerFirstNotice}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {gamesList.map((game) => {
                const IconComponent = game.icon;
                return (
                  <div
                    key={game.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:border-sky-500 transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                          {game.id === 'uno' ? (
                            <span className="font-display font-black text-xs">UNO</span>
                          ) : game.id === 'xo' ? (
                            <span className="font-display font-black text-xs">XO</span>
                          ) : game.id === 'domino' ? (
                            <span className="text-base">🎲</span>
                          ) : game.id === 'ludo' ? (
                            <span className="text-base">🎯</span>
                          ) : game.id === 'lomba-imajoy' ? (
                            <span className="text-base">🏎️</span>
                          ) : game.id === 'the-square' ? (
                            <Grid3X3 className="w-5 h-5" />
                          ) : game.id === 'cards' ? (
                            <Spade className="w-5 h-5" />
                          ) : game.id === 'imajoy-buttle' ? (
                            <Swords className="w-5 h-5" />
                          ) : game.id === 'connect4' ? (
                            <Users className="w-5 h-5" />
                          ) : game.id === 'kingdom-war' ? (
                            <Castle className="w-5 h-5" />
                          ) : (
                            <Gamepad2 className="w-5 h-5" />
                          )}
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                          IMAJOY 3D
                        </span>
                      </div>
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-slate-900">
                          {game.name}
                        </h3>
                        <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                          {game.desc}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGamePlayClick}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{t.playNow}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: FIND A PARTNER */}
        {activeTab === 'find' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-5 shadow-sm max-w-md mx-auto my-6">
            <div className="w-16 h-16 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center mx-auto shadow-xs">
              <Sparkles className={`w-8 h-8 ${isSearchingMatch ? 'animate-spin text-pink-600' : ''}`} />
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                {t.findPartnerHeader}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                {account?.verified ? t.findPartnerSub : t.findPartnerRestricted}
              </p>
            </div>

            {account?.verified ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleToggleFindMatch}
                  className={`w-full py-3.5 rounded-xl text-white text-sm font-bold transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 ${
                    isSearchingMatch
                      ? 'bg-pink-600 hover:bg-pink-700 animate-pulse'
                      : 'bg-sky-600 hover:bg-sky-700'
                  }`}
                >
                  <Users className="w-5 h-5" />
                  <span>{isSearchingMatch ? t.findPartnerSearching : t.findPartnerStartBtn}</span>
                </button>
                {isSearchingMatch && (
                  <p className="text-xs text-slate-400">
                    Menunggu pemain online lain masuk ke pencarian...
                  </p>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={openRegisterModal}
                className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
              >
                <Mail className="w-4 h-4" />
                <span>{t.findPartnerRegisterBtn}</span>
              </button>
            )}
          </div>
        )}

        {/* TAB 4: PROFILE */}
        {activeTab === 'profile' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white font-display font-bold text-xl flex items-center justify-center shadow-xs">
                  {me.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {me.name}
                    </h2>
                    {account?.verified && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        <ShieldCheck className="w-3 h-3" />
                        <span>{t.accountVerifiedBadge}</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {account?.email || 'Tamu (Guest)'}
                  </p>
                </div>
              </div>

              {account?.isAdmin && (
                <button
                  type="button"
                  onClick={openAdminModal}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>{t.adminPanelTabBtn}</span>
                </button>
              )}
            </div>

            {/* Rename Section */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Edit3 className="w-4 h-4 text-sky-600" />
                  <span>{t.changeNameBtn}</span>
                </span>
                {!isEditingName && (
                  <button
                    type="button"
                    onClick={() => setIsEditingName(true)}
                    className="text-xs font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
                  >
                    Edit
                  </button>
                )}
              </div>

              {isEditingName ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newNameInput}
                    onChange={(e) => setNewNameInput(e.target.value)}
                    maxLength={28}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    onClick={handleSaveRename}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    {t.saveNameBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewNameInput(me.name);
                      setIsEditingName(false);
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {t.cancelLabel}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-600 font-medium">
                  {me.name}
                </p>
              )}
            </div>

            {/* Account Status / Plan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 space-y-1">
                <p className="text-[11px] font-bold text-sky-800 uppercase tracking-wider">
                  Status Akun
                </p>
                <p className="text-xs font-bold text-sky-900">
                  {account?.verified ? t.accountVerifiedBadge : 'Belum Verifikasi Email'}
                </p>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-1">
                <p className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                  Bantuan Paket
                </p>
                <p className="text-xs font-bold text-emerald-900">
                  {account?.plan === 'premium' ? t.accountPremiumForever : t.accountFreePlan}
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center gap-2">
              {!account?.verified && (
                <button
                  type="button"
                  onClick={openRegisterModal}
                  className="w-full sm:flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Mail className="w-4 h-4" />
                  <span>{t.registerNowBtn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={account?.verified ? signOutAccount : onLogout}
                className="w-full sm:flex-1 py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-200 text-pink-700 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                <span>{account?.verified ? t.accountSignOutBtn : t.leave}</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* MOBILE / DESKTOP BOTTOM NAVIGATION TABS BAR */}
      <nav aria-label="Lobby Navigation" className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-3 py-2 z-40 shadow-lg">
        <div className="max-w-md mx-auto grid grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => handleSelectTab('waiting')}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'waiting'
                ? 'text-emerald-700 bg-emerald-50 font-bold'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 font-medium'
            }`}
          >
            <Users className="w-5 h-5 mb-0.5" />
            <span className="text-[11px] truncate">{t.tabWaiting}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectTab('games')}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'games'
                ? 'text-emerald-700 bg-emerald-50 font-bold'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 font-medium'
            }`}
          >
            <Gamepad2 className="w-5 h-5 mb-0.5" />
            <span className="text-[11px] truncate">{t.tabGames}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectTab('find')}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'find'
                ? 'text-emerald-700 bg-emerald-50 font-bold'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 font-medium'
            }`}
          >
            <Sparkles className="w-5 h-5 mb-0.5" />
            <span className="text-[11px] truncate">{t.tabFind}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectTab('profile')}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'profile'
                ? 'text-emerald-700 bg-emerald-50 font-bold'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 font-medium'
            }`}
          >
            <User className="w-5 h-5 mb-0.5" />
            <span className="text-[11px] truncate">{t.tabProfile}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
