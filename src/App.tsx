import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AndroidInstallModal } from './components/AndroidInstallModal.tsx';
import { ButtleBoard } from './components/ButtleBoard.tsx';
import { ButtleSetupScreen } from './components/ButtleSetupScreen.tsx';
import { CardsBoard } from './components/CardsBoard.tsx';
import { Connect4Board } from './components/Connect4Board.tsx';
import { Connect4SetupScreen } from './components/Connect4SetupScreen.tsx';
import { EntryScreen } from './components/EntryScreen.tsx';
import { GameSelectScreen } from './components/GameSelectScreen.tsx';
import { LiveCompetitionsModal } from './components/LiveCompetitionsModal.tsx';
import { LobbyScreen } from './components/LobbyScreen.tsx';
import { PushInviteBanner } from './components/PushInviteBanner.tsx';
import { ScoreboardModal } from './components/ScoreboardModal.tsx';
import { SetupScreen } from './components/SetupScreen.tsx';
import { TheSquareBoard } from './components/TheSquareBoard.tsx';
import { UnoBoard } from './components/UnoBoard.tsx';
import { XoBoard } from './components/XoBoard.tsx';
import { XoSetupScreen } from './components/XoSetupScreen.tsx';
import { usePWAInstall } from './hooks/usePWAInstall.ts';
import { useVoiceChat } from './hooks/useVoiceChat.ts';
import { getTranslations } from './i18n/translations.ts';
import { getObjectSnapshots } from './three/objectSnapshots.ts';
import { DominoBoard } from './components/DominoBoard.tsx';
import { DominoSetupScreen } from './components/DominoSetupScreen.tsx';
import { LudoBoard } from './components/LudoBoard.tsx';
import { LudoSetupScreen } from './components/LudoSetupScreen.tsx';
import { KingdomWarBoard } from './components/KingdomWarBoard.tsx';
import { KingdomWarSetupScreen } from './components/KingdomWarSetupScreen.tsx';
import { LombaBoard } from './components/LombaBoard.tsx';
import { LombaSetupScreen } from './components/LombaSetupScreen.tsx';
import { RegisterAccountModal } from './components/RegisterAccountModal.tsx';
import { AdminPanelModal } from './components/AdminPanelModal.tsx';
import { SplashIntro } from './components/SplashIntro.tsx';
import { BrandLogo } from './components/BrandLogo.tsx';
import { MatchFoundScreen } from './components/MatchFoundScreen.tsx';
import { AccountContext } from './context/AccountContext.tsx';
import {
  persistAccountToFirestore,
  fetchAccountFromFirestore,
  testFirestoreConnection,
} from './utils/firestoreStore.ts';
import type {
  BoardSize,
  ButtleColorId,
  ButtleDifficulty,
  ButtleGridSize,
  ButtleTrapKind,
  Connect4BoardVariant,
  Connect4Difficulty,
  DominoMode,
  DominoDifficulty,
  DominoTargetScore,
  GameId,
  GameInvite,
  GroupInviteState,
  KingdomWarColorId,
  KingdomWarDifficulty,
  KingdomWarPoint,
  KingdomWarUnitType,
  Language,
  LiveCompetitionEntry,
  LobbyPlayer,
  LombaColorId,
  LombaTrackId,
  LudoColorId,
  LudoDifficulty,
  MatchHistoryEntry,
  MatchRoom,
  PlayerLeaderboardStat,
  RoundCount,
  UnoColor,
  UserAccountSummary,
  VoiceControlProps,
  XoMode,
} from './types/game.ts';
import { soundEngine } from './utils/sound.ts';
import { signOutFirebaseClient } from './utils/firebaseAuth.ts';

const STORAGE_ID_KEY = 'imajoy_player_id';
const STORAGE_NAME_KEY = 'imajoy_player_name';
const STORAGE_LANG_KEY = 'imajoy_lang';
const STORAGE_MOTION_KEY = 'imajoy_motion';
const STORAGE_MUTED_KEY = 'imajoy_muted';
const STORAGE_KNOWN_ACCOUNT_KEY = 'imajoy_known_account';

function readKnownAccountHint(): {
  name: string;
  email: string;
  account?: UserAccountSummary;
} | null {
  try {
    const raw = localStorage.getItem(STORAGE_KNOWN_ACCOUNT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.email === 'string' && parsed.email.trim()) {
      return {
        name: typeof parsed.name === 'string' ? parsed.name.trim() : '',
        email: parsed.email.trim(),
        account: parsed.account || undefined,
      };
    }
  } catch {
    // ignore
  }
  return null;
}

function writeKnownAccountHint(acc: UserAccountSummary | null): void {
  try {
    if (acc && acc.verified && !acc.blocked) {
      localStorage.setItem(
        STORAGE_KNOWN_ACCOUNT_KEY,
        JSON.stringify({ name: acc.name, email: acc.email, account: acc }),
      );
    }
  } catch {
    // ignore
  }
}

function clearKnownAccountHint(): void {
  try {
    localStorage.removeItem(STORAGE_KNOWN_ACCOUNT_KEY);
  } catch {
    // ignore
  }
}

export default function App() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [lang, setLang] = useState<Language>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_LANG_KEY);
      return stored === 'ar' ? 'ar' : 'id';
    } catch {
      return 'id';
    }
  });

  const [motionEnabled, setMotionEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_MOTION_KEY) !== 'off';
    } catch {
      return true;
    }
  });

  const t = useMemo(() => getTranslations(lang), [lang]);
  const {
    isInstallable,
    isInstalled,
    hasDownloadedApk,
    isIOS,
    install,
    markDownloaded,
  } = usePWAInstall();
  const pendingApkPromptAfterJoinRef = useRef(false);
  const hasDownloadedApkRef = useRef(hasDownloadedApk);
  hasDownloadedApkRef.current = hasDownloadedApk;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.motion = motionEnabled ? 'on' : 'off';
    try {
      localStorage.setItem(STORAGE_MOTION_KEY, motionEnabled ? 'on' : 'off');
    } catch {
      // ignore
    }
  }, [motionEnabled]);

  const [connected, setConnected] = useState(false);
  const [me, setMe] = useState<LobbyPlayer | null>(null);
  const [savedName, setSavedName] = useState<string>(() => {
    try {
      return (
        sessionStorage.getItem(STORAGE_NAME_KEY) ||
        readKnownAccountHint()?.name ||
        ''
      );
    } catch {
      return '';
    }
  });

  const [lobbyPlayers, setLobbyPlayers] = useState<LobbyPlayer[]>([]);
  const [incomingInvite, setIncomingInvite] = useState<GameInvite | null>(null);
  const [sentInvite, setSentInvite] = useState<GameInvite | null>(null);
  const [groupInvite, setGroupInvite] = useState<GroupInviteState | null>(null);
  const [match, setMatch] = useState<MatchRoom | null>(null);

  const [history, setHistory] = useState<MatchHistoryEntry[]>([]);
  const [leaderboard, setLeaderboard] = useState<PlayerLeaderboardStat[]>([]);
  const [liveCompetitions, setLiveCompetitions] = useState<LiveCompetitionEntry[]>([]);
  const [scoreboardOpen, setScoreboardOpen] = useState(false);
  const [competitionsOpen, setCompetitionsOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [account, setAccount] = useState<UserAccountSummary | null>(() => {
    return readKnownAccountHint()?.account || null;
  });
  const [authChecked, setAuthChecked] = useState(false);
  const [hasKnownAccount, setHasKnownAccount] = useState<boolean>(() =>
    Boolean(readKnownAccountHint()),
  );
  const [showSplash, setShowSplash] = useState(true);
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const explicitLogoutRef = useRef(false);
  const autoJoinedRef = useRef(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_MUTED_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    soundEngine.muted = muted;
    try {
      localStorage.setItem(STORAGE_MUTED_KEY, muted ? '1' : '0');
    } catch {
      // ignore
    }
  }, [muted]);

  const [notifPermission, setNotifPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const snapshots = useMemo(() => getObjectSnapshots(), []);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  }, []);

  const sendWs = useCallback((payload: unknown) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const voice = useVoiceChat({
    matchId: match && match.players.length === 2 ? match.id : null,
    isPolite: Boolean(match && me && match.players[1]?.id === me.id),
    sendWs,
    onError: showToast,
    micErrorText: t.micPermissionError,
  });

  const handleVoiceWsMessageRef = useRef(voice.handleVoiceWsMessage);
  handleVoiceWsMessageRef.current = voice.handleVoiceWsMessage;

  const voiceControlProps: VoiceControlProps = useMemo(
    () => ({
      micEnabled: voice.micEnabled,
      remoteMicEnabled: voice.remoteMicEnabled,
      speakerMuted: voice.speakerMuted,
      isSelfSpeaking: voice.isSelfSpeaking,
      isRemoteSpeaking: voice.isRemoteSpeaking,
      autoplayBlocked: voice.autoplayBlocked,
      onToggleMic: voice.toggleMic,
      onToggleSpeakerMute: voice.toggleSpeakerMute,
      onUnlockAudio: voice.unlockAudio,
    }),
    [
      voice.micEnabled,
      voice.remoteMicEnabled,
      voice.speakerMuted,
      voice.isSelfSpeaking,
      voice.isRemoteSpeaking,
      voice.autoplayBlocked,
      voice.toggleMic,
      voice.toggleSpeakerMute,
      voice.unlockAudio,
    ],
  );

  const prevMatchPhaseRef = useRef<string | null>(null);
  const prevRuleNoticeRef = useRef<string | null>(null);
  const tDeclineRef = useRef(t.decline);
  tDeclineRef.current = t.decline;

  const tAccountStringsRef = useRef({
    emailVerifiedSuccess: t.emailVerifiedSuccess,
    emailVerifiedAdminSuccess: t.emailVerifiedAdminSuccess,
    emailVerifiedBackupRestored: t.emailVerifiedBackupRestored,
    emailVerifyFailed: t.emailVerifyFailed,
    accountBlockedNotice: t.accountBlockedNotice,
  });
  tAccountStringsRef.current = {
    emailVerifiedSuccess: t.emailVerifiedSuccess,
    emailVerifiedAdminSuccess: t.emailVerifiedAdminSuccess,
    emailVerifiedBackupRestored: t.emailVerifiedBackupRestored,
    emailVerifyFailed: t.emailVerifyFailed,
    accountBlockedNotice: t.accountBlockedNotice,
  };

  const verifyEmailToken = useCallback(
    async (token: string) => {
      try {
        const res = await fetch('/api/auth/verify', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'IMAJOY',
          },
          body: JSON.stringify({ token }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok || !data.account) {
          if (data.code === 'BLOCKED') {
            showToast(tAccountStringsRef.current.accountBlockedNotice);
          } else {
            showToast(tAccountStringsRef.current.emailVerifyFailed);
          }
          return;
        }
        const verifiedAcc = data.account as UserAccountSummary;
        setAccount(verifiedAcc);
        writeKnownAccountHint(verifiedAcc);
        void persistAccountToFirestore(verifiedAcc);
        setHasKnownAccount(true);
        setSavedName(verifiedAcc.name);
        explicitLogoutRef.current = false;
        autoJoinedRef.current = false;
        try {
          sessionStorage.setItem(STORAGE_NAME_KEY, verifiedAcc.name);
        } catch {
          // ignore
        }

        if (verifiedAcc.isAdmin) {
          showToast(tAccountStringsRef.current.emailVerifiedAdminSuccess);
        } else if (data.restoredBackup) {
          showToast(tAccountStringsRef.current.emailVerifiedBackupRestored);
        } else {
          showToast(
            tAccountStringsRef.current.emailVerifiedSuccess(verifiedAcc.name),
          );
        }

        // Reconnect WS so server binds verified session cookie onto WebSocket
        const currentWs = wsRef.current;
        if (currentWs && currentWs.readyState === WebSocket.OPEN) {
          currentWs.close();
        }
      } catch {
        showToast(tAccountStringsRef.current.emailVerifyFailed);
      } finally {
        setAuthChecked(true);
      }
    },
    [showToast],
  );

  const handleGoogleAuthenticated = useCallback(
    (verifiedAcc: UserAccountSummary, restoredBackup: boolean) => {
      setAccount(verifiedAcc);
      writeKnownAccountHint(verifiedAcc);
      void persistAccountToFirestore(verifiedAcc);
      setHasKnownAccount(true);
      setSavedName(verifiedAcc.name);
      explicitLogoutRef.current = false;
      autoJoinedRef.current = false;
      setAuthChecked(true);
      try {
        sessionStorage.setItem(STORAGE_NAME_KEY, verifiedAcc.name);
      } catch {
        // ignore
      }

      if (verifiedAcc.isAdmin) {
        showToast(tAccountStringsRef.current.emailVerifiedAdminSuccess);
      } else if (restoredBackup) {
        showToast(tAccountStringsRef.current.emailVerifiedBackupRestored);
      } else {
        showToast(
          tAccountStringsRef.current.emailVerifiedSuccess(verifiedAcc.name),
        );
      }

      const currentWs = wsRef.current;
      if (currentWs && currentWs.readyState === WebSocket.OPEN) {
        currentWs.close();
      }
    },
    [showToast],
  );

  useEffect(() => {
    void testFirestoreConnection();
    const params = new URLSearchParams(window.location.search);
    const verifyToken = params.get('verifyToken');
    if (verifyToken) {
      params.delete('verifyToken');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
      void verifyEmailToken(verifyToken);
    } else {
      fetch('/api/auth/me', { credentials: 'same-origin' })
        .then((r) => r.json())
        .then(async (data) => {
          if (data.blocked) {
            setAccount(null);
            clearKnownAccountHint();
            setHasKnownAccount(false);
            showToast(tAccountStringsRef.current.accountBlockedNotice);
            return;
          }
          if (data.account) {
            const acc = data.account as UserAccountSummary;
            setAccount(acc);
            writeKnownAccountHint(acc);
            setHasKnownAccount(true);
            setSavedName(acc.name);
            void persistAccountToFirestore(acc);
            try {
              sessionStorage.setItem(STORAGE_NAME_KEY, acc.name);
            } catch {
              // ignore
            }
          } else {
            // Not authenticated on current session. Check local persistent store.
            const hint = readKnownAccountHint();
            if (hint && hint.email) {
              try {
                const restoreRes = await fetch('/api/auth/restore', {
                  method: 'POST',
                  credentials: 'same-origin',
                  headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'IMAJOY',
                  },
                  body: JSON.stringify({ email: hint.email, name: hint.name }),
                });
                const restoreData = await restoreRes.json();
                if (restoreData.ok && restoreData.account) {
                  const restored = restoreData.account as UserAccountSummary;
                  setAccount(restored);
                  writeKnownAccountHint(restored);
                  setHasKnownAccount(true);
                  setSavedName(restored.name);
                  void persistAccountToFirestore(restored);
                  try {
                    sessionStorage.setItem(STORAGE_NAME_KEY, restored.name);
                  } catch {
                    // ignore
                  }
                  return;
                }
              } catch {
                // ignore
              }

              // Firestore fallback
              try {
                const firestoreAcc = await fetchAccountFromFirestore(hint.email);
                if (firestoreAcc && !firestoreAcc.blocked) {
                  const syncRes = await fetch('/api/auth/restore', {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: {
                      'Content-Type': 'application/json',
                      'X-Requested-With': 'IMAJOY',
                    },
                    body: JSON.stringify({
                      email: firestoreAcc.email,
                      name: firestoreAcc.name,
                      isAdmin: firestoreAcc.isAdmin,
                      plan: firestoreAcc.plan,
                      planExpiresAt: firestoreAcc.planExpiresAt,
                    }),
                  });
                  const syncData = await syncRes.json();
                  if (syncData.ok && syncData.account) {
                    const restored = syncData.account as UserAccountSummary;
                    setAccount(restored);
                    writeKnownAccountHint(restored);
                    setHasKnownAccount(true);
                    setSavedName(restored.name);
                    return;
                  }
                }
              } catch {
                // ignore
              }

              // Keep local session active
              if (hint.account) {
                setAccount(hint.account);
                setHasKnownAccount(true);
                setSavedName(hint.account.name);
              }
            } else {
              setHasKnownAccount(false);
            }
          }
        })
        .catch(() => {
          const hint = readKnownAccountHint();
          if (hint && hint.account) {
            setAccount(hint.account);
            setHasKnownAccount(true);
            setSavedName(hint.account.name);
          }
        })
        .finally(() => {
          setAuthChecked(true);
        });
    }

    fetch('/api/history')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.history)) setHistory(data.history);
        if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard);
      })
      .catch(() => {});
    fetch('/api/competitions')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.competitions)) setLiveCompetitions(data.competitions);
      })
      .catch(() => {});
  }, [showToast, verifyEmailToken]);

  useEffect(() => {
    if (
      connected &&
      !me &&
      account?.verified &&
      !account.blocked &&
      !explicitLogoutRef.current &&
      !autoJoinedRef.current
    ) {
      autoJoinedRef.current = true;
      let existingId: string | undefined;
      try {
        existingId = sessionStorage.getItem(STORAGE_ID_KEY) || undefined;
        sessionStorage.setItem(STORAGE_NAME_KEY, account.name);
      } catch {
        existingId = undefined;
      }
      sendWs({
        type: 'player:join',
        name: account.name,
        playerId: existingId,
      });
    }
  }, [connected, me, account, sendWs]);

  useEffect(() => {
    let unmounted = false;

    const connect = () => {
      if (unmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      const connectTimeout = setTimeout(() => {
        if (ws.readyState === WebSocket.CONNECTING) {
          try {
            ws.close();
          } catch {
            // ignore
          }
        }
      }, 8000);

      ws.onopen = () => {
        clearTimeout(connectTimeout);
        if (unmounted) return;
        setConnected(true);
        try {
          const existingName = sessionStorage.getItem(STORAGE_NAME_KEY);
          const existingId = sessionStorage.getItem(STORAGE_ID_KEY);
          if (existingName) {
            ws.send(
              JSON.stringify({
                type: 'player:join',
                name: existingName,
                playerId: existingId || undefined,
              }),
            );
          }
        } catch {
          // ignore
        }
      };

      ws.onmessage = (event) => {
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(event.data);
        } catch {
          return;
        }

        const msgType = typeof data.type === 'string' ? data.type : '';

        switch (msgType) {
          case 'player:welcome': {
            const p = data.player as LobbyPlayer;
            setMe(p);
            setSavedName(p.name);
            try {
              sessionStorage.setItem(STORAGE_ID_KEY, p.id);
              sessionStorage.setItem(STORAGE_NAME_KEY, p.name);
            } catch {
              // ignore
            }
            if (pendingApkPromptAfterJoinRef.current) {
              pendingApkPromptAfterJoinRef.current = false;
              if (!hasDownloadedApkRef.current) {
                setInstallModalOpen(true);
              }
            }
            break;
          }

          case 'lobby:update': {
            if (Array.isArray(data.players)) {
              setLobbyPlayers(data.players as LobbyPlayer[]);
            }
            break;
          }

          case 'history:update': {
            if (Array.isArray(data.history)) {
              setHistory(data.history as MatchHistoryEntry[]);
            }
            if (Array.isArray(data.leaderboard)) {
              setLeaderboard(data.leaderboard as PlayerLeaderboardStat[]);
            }
            break;
          }

          case 'competitions:update': {
            if (Array.isArray(data.competitions)) {
              setLiveCompetitions(data.competitions as LiveCompetitionEntry[]);
            }
            break;
          }

          case 'invite:sent': {
            const inv = data.invite as GameInvite;
            setSentInvite(inv);
            soundEngine.playClick();
            break;
          }

          case 'group_invite:state': {
            const gInv = (data.groupInvite as GroupInviteState | null) || null;
            setGroupInvite(gInv);
            if (gInv) {
              setSentInvite(null);
            }
            break;
          }

          case 'invite:received': {
            const inv = data.invite as GameInvite;
            setIncomingInvite(inv);
            soundEngine.playInviteNotification();
            if (
              typeof window !== 'undefined' &&
              'Notification' in window &&
              Notification.permission === 'granted'
            ) {
              try {
                new Notification('IMAJOY', {
                  body: `${inv.fromName} -> IMAJOY`,
                });
              } catch {
                // ignore
              }
            }
            break;
          }

          case 'invite:declined': {
            const byName = typeof data.byName === 'string' ? data.byName : 'Pemain';
            setSentInvite(null);
            setGroupInvite(null);
            showToast(`${byName} (${tDeclineRef.current})`);
            break;
          }

          case 'invite:cancelled': {
            const inviteId = typeof data.inviteId === 'string' ? data.inviteId : '';
            setSentInvite((prev) => (prev && (!inviteId || prev.id === inviteId) ? null : prev));
            setIncomingInvite((prev) =>
              prev && (!inviteId || prev.id === inviteId) ? null : prev,
            );
            setGroupInvite((prev) =>
              prev && (!inviteId || prev.id === inviteId) ? null : prev,
            );
            break;
          }

          case 'match:joined':
          case 'match:state': {
            const nextMatch = data.match as MatchRoom;
            setIncomingInvite(null);
            setSentInvite(null);
            setGroupInvite(null);
            setMatch(nextMatch);

            if (
              nextMatch.phase === 'ROUND_OVER' &&
              prevMatchPhaseRef.current !== 'ROUND_OVER'
            ) {
              if (nextMatch.selectedGame !== 'connect4') {
                soundEngine.playRoundWin();
              }
            } else if (
              nextMatch.phase === 'MATCH_OVER' &&
              prevMatchPhaseRef.current !== 'MATCH_OVER'
            ) {
              soundEngine.playKingFanfare();
            } else if (
              nextMatch.ruleNotice &&
              nextMatch.ruleNotice !== prevRuleNoticeRef.current
            ) {
              soundEngine.playRuleNotice();
            } else if (
              msgType === 'match:state' &&
              nextMatch.phase === 'PLAYING' &&
              nextMatch.selectedGame !== 'imajoy-buttle' &&
              nextMatch.selectedGame !== 'connect4' &&
              nextMatch.selectedGame !== 'kingdom-war'
            ) {
              soundEngine.playMovePiece();
            }

            prevMatchPhaseRef.current = nextMatch.phase;
            prevRuleNoticeRef.current = nextMatch.ruleNotice;
            break;
          }

          case 'match:left': {
            setMatch(null);
            prevMatchPhaseRef.current = null;
            prevRuleNoticeRef.current = null;
            break;
          }

          case 'match:opponent_left': {
            const msg =
              typeof data.message === 'string'
                ? data.message
                : 'Lawan keluar.';
            setMatch(null);
            prevMatchPhaseRef.current = null;
            prevRuleNoticeRef.current = null;
            showToast(msg);
            break;
          }

          case 'voice:signal':
          case 'voice:state': {
            void handleVoiceWsMessageRef.current(msgType, data);
            break;
          }

          case 'account:sync': {
            if (data.account && typeof data.account === 'object') {
              const synced = data.account as UserAccountSummary;
              setAccount(synced);
              writeKnownAccountHint(synced);
              void persistAccountToFirestore(synced);
              setSavedName(synced.name);
              try {
                sessionStorage.setItem(STORAGE_NAME_KEY, synced.name);
              } catch {
                // ignore
              }
            }
            break;
          }

          case 'account:blocked': {
            setAccount(null);
            clearKnownAccountHint();
            setHasKnownAccount(false);
            setAdminModalOpen(false);
            setRegisterModalOpen(false);
            setMe(null);
            setMatch(null);
            explicitLogoutRef.current = true;
            try {
              sessionStorage.removeItem(STORAGE_ID_KEY);
              sessionStorage.removeItem(STORAGE_NAME_KEY);
            } catch {
              // ignore
            }
            showToast(tAccountStringsRef.current.accountBlockedNotice);
            break;
          }

          case 'account:deleted': {
            setAccount(null);
            clearKnownAccountHint();
            setHasKnownAccount(false);
            setAdminModalOpen(false);
            break;
          }

          case 'error': {
            if (typeof data.message === 'string') {
              showToast(data.message);
            }
            break;
          }

          default:
            break;
        }
      };

      ws.onerror = () => {
        clearTimeout(connectTimeout);
        try {
          ws.close();
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        clearTimeout(connectTimeout);
        if (unmounted) return;
        setConnected(false);
        reconnectTimerRef.current = setTimeout(connect, 1500);
      };
    };

    connect();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [showToast]);

  const handleToggleLang = () => {
    soundEngine.playClick();
    setLang((prev) => (prev === 'id' ? 'ar' : 'id'));
  };

  const handleJoin = (name: string) => {
    soundEngine.playClick();
    explicitLogoutRef.current = false;
    if (!hasDownloadedApkRef.current) {
      pendingApkPromptAfterJoinRef.current = true;
    }
    let existingId: string | undefined;
    try {
      existingId = sessionStorage.getItem(STORAGE_ID_KEY) || undefined;
    } catch {
      existingId = undefined;
    }
    sendWs({ type: 'player:join', name, playerId: existingId });
  };

  const handleLogout = () => {
    soundEngine.playClick();
    explicitLogoutRef.current = true;
    autoJoinedRef.current = false;
    try {
      sessionStorage.removeItem(STORAGE_ID_KEY);
      sessionStorage.removeItem(STORAGE_NAME_KEY);
    } catch {
      // ignore
    }
    setMe(null);
    setMatch(null);
    setSentInvite(null);
    setGroupInvite(null);
    setIncomingInvite(null);
    sendWs({ type: 'player:logout' });
  };

  const handleSignOutAccount = useCallback(async () => {
    soundEngine.playClick();
    await signOutFirebaseClient();
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-Requested-With': 'IMAJOY' },
      });
    } catch {
      // ignore
    }
    setAccount(null);
    clearKnownAccountHint();
    setHasKnownAccount(false);
    setAdminModalOpen(false);
    explicitLogoutRef.current = true;
    autoJoinedRef.current = false;
    try {
      sessionStorage.removeItem(STORAGE_ID_KEY);
      sessionStorage.removeItem(STORAGE_NAME_KEY);
    } catch {
      // ignore
    }
    setMe(null);
    setMatch(null);
    setSavedName('');
    sendWs({ type: 'player:logout' });
  }, [sendWs]);

  const tRenameRef = useRef({
    renameSuccessToast: t.renameSuccessToast,
    renameErrorToast: t.renameErrorToast,
  });
  tRenameRef.current = {
    renameSuccessToast: t.renameSuccessToast,
    renameErrorToast: t.renameErrorToast,
  };

  const handleRenamePlayer = useCallback(
    async (rawName: string): Promise<boolean> => {
      const cleanName = rawName.replace(/\s+/g, ' ').trim().slice(0, 28);
      if (!cleanName) {
        showToast(tRenameRef.current.renameErrorToast);
        return false;
      }

      if (account?.verified) {
        try {
          const res = await fetch('/api/account/name', {
            method: 'PATCH',
            credentials: 'same-origin',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'IMAJOY',
            },
            body: JSON.stringify({ name: cleanName }),
          });
          const data = await res.json();
          if (!res.ok || !data.ok || !data.account) {
            showToast(tRenameRef.current.renameErrorToast);
            return false;
          }
          const updatedAcc = data.account as UserAccountSummary;
          setAccount(updatedAcc);
          writeKnownAccountHint(updatedAcc);
          void persistAccountToFirestore(updatedAcc);
          setSavedName(updatedAcc.name);
          setMe((prev) =>
            prev ? { ...prev, name: updatedAcc.name } : prev,
          );
          try {
            sessionStorage.setItem(STORAGE_NAME_KEY, updatedAcc.name);
          } catch {
            // ignore
          }
          soundEngine.playClick();
          showToast(tRenameRef.current.renameSuccessToast(updatedAcc.name));
          return true;
        } catch {
          showToast(tRenameRef.current.renameErrorToast);
          return false;
        }
      }

      setSavedName(cleanName);
      setMe((prev) => (prev ? { ...prev, name: cleanName } : prev));
      try {
        sessionStorage.setItem(STORAGE_NAME_KEY, cleanName);
      } catch {
        // ignore
      }
      sendWs({ type: 'player:rename', name: cleanName });
      soundEngine.playClick();
      showToast(tRenameRef.current.renameSuccessToast(cleanName));
      return true;
    },
    [account, sendWs, showToast],
  );

  const accountContextValue = useMemo(
    () => ({
      account,
      openRegisterModal: () => setRegisterModalOpen(true),
      openAdminModal: () => setAdminModalOpen(true),
      signOutAccount: () => {
        void handleSignOutAccount();
      },
      renamePlayer: handleRenamePlayer,
    }),
    [account, handleSignOutAccount, handleRenamePlayer],
  );

  const handleSendInvite = (targetId: string) => {
    soundEngine.playClick();
    sendWs({ type: 'invite:send', targetId });
  };

  const handleSendGroupInvite = (targetIds: string[]) => {
    soundEngine.playClick();
    sendWs({ type: 'invite:send_group', targetIds });
  };

  const handleCancelInvite = (inviteId: string) => {
    soundEngine.playClick();
    setSentInvite(null);
    sendWs({ type: 'invite:cancel', inviteId });
  };

  const handleCancelGroupInvite = (inviteId: string) => {
    soundEngine.playClick();
    setGroupInvite(null);
    sendWs({ type: 'group_invite:cancel', inviteId });
  };

  const handleRespondInvite = (inviteId: string, accept: boolean) => {
    soundEngine.playClick();
    setIncomingInvite(null);
    sendWs({ type: 'invite:respond', inviteId, accept });
  };

  const handleSelectGame = (gameId: GameId) => {
    if (!match) return;
    soundEngine.playClick();
    sendWs({ type: 'match:select_game', matchId: match.id, gameId });
  };

  const handleSelectObject = (objectId: string) => {
    if (!match) return;
    soundEngine.playSelectPiece();
    sendWs({ type: 'match:select_object', matchId: match.id, objectId });
  };

  const handleSelectSize = (size: BoardSize) => {
    if (!match) return;
    soundEngine.playClick();
    sendWs({ type: 'match:select_size', matchId: match.id, size });
  };

  const handleSelectRounds = (rounds: RoundCount) => {
    if (!match) return;
    soundEngine.playClick();
    sendWs({ type: 'match:select_rounds', matchId: match.id, rounds });
  };

  const handleStartPlay = () => {
    if (!match) return;
    soundEngine.playRoundWin();
    sendWs({ type: 'match:start_play', matchId: match.id });
  };

  const handleMovePiece = (pieceId: string, toRow: number, toCol: number) => {
    if (!match) return;
    sendWs({ type: 'match:move_piece', matchId: match.id, pieceId, toRow, toCol });
  };

  const handlePlayCard = (
    action: 'capture' | 'build' | 'trail',
    cardId: string,
    targetGroupIds: string[],
  ) => {
    if (!match) return;
    sendWs({
      type: 'cards:play',
      matchId: match.id,
      action,
      cardId,
      targetGroupIds,
    });
  };

  const handleUnoPlayCard = (cardId: string, chosenColor?: UnoColor) => {
    if (!match) return;
    sendWs({ type: 'uno:play', matchId: match.id, cardId, chosenColor });
  };

  const handleUnoDrawCard = () => {
    if (!match) return;
    sendWs({ type: 'uno:draw', matchId: match.id });
  };

  const handleUnoPassTurn = () => {
    if (!match) return;
    sendWs({ type: 'uno:pass', matchId: match.id });
  };

  const handleUnoPickColor = (color: UnoColor) => {
    if (!match) return;
    sendWs({ type: 'uno:pick_color', matchId: match.id, color });
  };

  const handleUnoShout = () => {
    if (!match) return;
    sendWs({ type: 'uno:shout_uno', matchId: match.id });
  };

  const handleUnoCatch = () => {
    if (!match) return;
    sendWs({ type: 'uno:catch_uno', matchId: match.id });
  };

  const handleUnoRespondWd4 = (choice: 'accept' | 'challenge') => {
    if (!match) return;
    sendWs({ type: 'uno:respond_wd4', matchId: match.id, choice });
  };

  const handleXoConfig = (cfg: { mode?: XoMode; rounds?: RoundCount }) => {
    if (!match) return;
    sendWs({ type: 'xo:config', matchId: match.id, ...cfg });
  };

  const handleXoStart = () => {
    if (!match) return;
    sendWs({ type: 'xo:start', matchId: match.id });
  };

  const handleXoMove = (cellIndex: number) => {
    if (!match) return;
    sendWs({ type: 'xo:move', matchId: match.id, cellIndex });
  };

  const handleConnect4Config = (cfg: {
    variant?: Connect4BoardVariant;
    difficulty?: Connect4Difficulty;
    rounds?: RoundCount;
  }) => {
    if (!match) return;
    sendWs({ type: 'connect4:config', matchId: match.id, ...cfg });
  };

  const handleConnect4Start = () => {
    if (!match) return;
    sendWs({ type: 'connect4:start', matchId: match.id });
  };

  const handleConnect4Drop = (col: number) => {
    if (!match) return;
    sendWs({ type: 'connect4:drop', matchId: match.id, col });
  };

  const handleButtleSelectColor = (colorId: ButtleColorId) => {
    if (!match) return;
    sendWs({ type: 'buttle:select_color', matchId: match.id, colorId });
  };

  const handleButtleConfig = (cfg: {
    difficulty?: ButtleDifficulty;
    gridSize?: ButtleGridSize;
  }) => {
    if (!match) return;
    sendWs({ type: 'buttle:config', matchId: match.id, ...cfg });
  };

  const handleButtleStart = () => {
    if (!match) return;
    sendWs({ type: 'buttle:start', matchId: match.id });
  };

  const handleButtleAttack = (
    soldiers: number,
    leavePerCapture: number,
    path: Array<{ row: number; col: number }>,
  ) => {
    if (!match) return;
    sendWs({
      type: 'buttle:attack',
      matchId: match.id,
      soldiers,
      leavePerCapture,
      path,
    });
  };

  const handleButtleUpgrade = () => {
    if (!match) return;
    sendWs({ type: 'buttle:upgrade', matchId: match.id });
  };

  const handleButtlePlaceDefense = (
    kind: ButtleTrapKind,
    row: number,
    col: number,
  ) => {
    if (!match) return;
    sendWs({ type: 'buttle:place_defense', matchId: match.id, kind, row, col });
  };

  const handleButtleRebuild = () => {
    if (!match) return;
    sendWs({ type: 'buttle:rebuild', matchId: match.id });
  };

  const handleDominoConfig = (cfg: {
    mode?: DominoMode;
    difficulty?: DominoDifficulty;
    targetScore?: DominoTargetScore;
  }) => {
    if (!match) return;
    sendWs({ type: 'domino:config', matchId: match.id, ...cfg });
  };

  const handleDominoStart = () => {
    if (!match) return;
    sendWs({ type: 'domino:start', matchId: match.id });
  };

  const handleDominoPlay = (tileId: string, side: 'left' | 'right') => {
    if (!match) return;
    sendWs({ type: 'domino:play', matchId: match.id, tileId, side });
  };

  const handleDominoDraw = () => {
    if (!match) return;
    sendWs({ type: 'domino:draw', matchId: match.id });
  };

  const handleDominoPass = () => {
    if (!match) return;
    sendWs({ type: 'domino:pass', matchId: match.id });
  };

  const handleLudoSelectColor = (color: LudoColorId) => {
    if (!match) return;
    sendWs({ type: 'ludo:select_color', matchId: match.id, color });
  };

  const handleLudoConfig = (cfg: { difficulty?: LudoDifficulty }) => {
    if (!match) return;
    sendWs({ type: 'ludo:config', matchId: match.id, ...cfg });
  };

  const handleLudoStart = () => {
    if (!match) return;
    sendWs({ type: 'ludo:start', matchId: match.id });
  };

  const handleLudoPickCard = (slotIndex: number) => {
    if (!match) return;
    sendWs({ type: 'ludo:pick_card', matchId: match.id, slotIndex });
  };

  const handleLudoMoveToken = (tokenIndex: number) => {
    if (!match) return;
    sendWs({ type: 'ludo:move_token', matchId: match.id, tokenIndex });
  };

  const handleKingdomSelectColor = (color: KingdomWarColorId) => {
    if (!match) return;
    sendWs({ type: 'kingdom:select_color', matchId: match.id, color });
  };

  const handleKingdomConfig = (cfg: { difficulty: KingdomWarDifficulty }) => {
    if (!match) return;
    sendWs({ type: 'kingdom:config', matchId: match.id, ...cfg });
  };

  const handleKingdomStart = () => {
    if (!match) return;
    sendWs({ type: 'kingdom:start', matchId: match.id });
  };

  const handleKingdomBuyUnit = (
    unitType: KingdomWarUnitType,
    half: boolean,
    spawnPoint?: KingdomWarPoint,
  ) => {
    if (!match) return;
    sendWs({
      type: 'kingdom:buy_unit',
      matchId: match.id,
      unitType,
      half,
      ...(spawnPoint ? { spawnPoint } : {}),
    });
  };

  const handleKingdomSetStaging = (targetPlayerId: string) => {
    if (!match) return;
    sendWs({ type: 'kingdom:set_staging', matchId: match.id, targetPlayerId });
  };

  const handleKingdomMerge = (sourceId: string, targetId: string) => {
    if (!match) return;
    sendWs({ type: 'kingdom:merge', matchId: match.id, sourceId, targetId });
  };

  const handleKingdomOfferCollab = (targetPlayerId: string) => {
    if (!match) return;
    sendWs({ type: 'kingdom:offer_collab', matchId: match.id, targetPlayerId });
  };

  const handleKingdomRespondCollab = (offerId: string, accept: boolean) => {
    if (!match) return;
    sendWs({ type: 'kingdom:respond_collab', matchId: match.id, offerId, accept });
  };

  const handleKingdomReady = () => {
    if (!match) return;
    sendWs({ type: 'kingdom:ready', matchId: match.id });
  };

  const handleKingdomMoveArmy = (
    battalionId: string,
    waypoints: KingdomWarPoint[],
  ) => {
    if (!match) return;
    sendWs({
      type: 'kingdom:move_army',
      matchId: match.id,
      battalionId,
      waypoints,
    });
  };

  const handleLombaSelectColor = (color: LombaColorId) => {
    if (!match) return;
    sendWs({ type: 'lomba:select_color', matchId: match.id, color });
  };

  const handleLombaSelectTrack = (trackId: LombaTrackId) => {
    if (!match) return;
    sendWs({ type: 'lomba:select_track', matchId: match.id, trackId });
  };

  const handleLombaStart = () => {
    if (!match) return;
    sendWs({ type: 'lomba:start', matchId: match.id });
  };

  const matchIdRef = useRef<string | null>(null);
  matchIdRef.current = match?.id || null;

  const handleLombaInput = useCallback(
    (input: { throttle: number; steer: number }) => {
      if (!matchIdRef.current) return;
      sendWs({
        type: 'lomba:input',
        matchId: matchIdRef.current,
        throttle: input.throttle,
        steer: input.steer,
      });
    },
    [sendWs],
  );

  const handleLombaFireRocket = useCallback(() => {
    if (!matchIdRef.current) return;
    sendWs({ type: 'lomba:fire_rocket', matchId: matchIdRef.current });
  }, [sendWs]);

  const handleLombaDropTrap = useCallback(() => {
    if (!matchIdRef.current) return;
    sendWs({ type: 'lomba:drop_trap', matchId: matchIdRef.current });
  }, [sendWs]);

  const handleNextRound = () => {
    if (!match) return;
    soundEngine.playClick();
    sendWs({ type: 'match:next_round', matchId: match.id });
  };

  const handleReplay = () => {
    if (!match) return;
    soundEngine.playClick();
    sendWs({ type: 'match:replay', matchId: match.id });
  };

  const handleBackToGames = () => {
    if (!match) return;
    soundEngine.playClick();
    sendWs({ type: 'match:back_to_games', matchId: match.id });
  };

  const handleLeaveMatch = () => {
    if (!match) return;
    soundEngine.playClick();
    sendWs({ type: 'match:leave', matchId: match.id });
  };

  const handleToggleMute = () => {
    const next = !muted;
    soundEngine.muted = next;
    setMuted(next);
    if (!next) {
      soundEngine.playClick();
    }
  };

  const handleToggleMotion = () => {
    soundEngine.playClick();
    setMotionEnabled((prev) => !prev);
  };

  const handleOpenScoreboard = () => {
    soundEngine.playClick();
    setScoreboardOpen(true);
  };

  const handleOpenCompetitions = () => {
    soundEngine.playClick();
    setCompetitionsOpen(true);
  };

  const handleOpenInstallModal = () => {
    soundEngine.playClick();
    setInstallModalOpen(true);
  };

  const handleRequestNotifPermission = async () => {
    soundEngine.playClick();
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
    } catch {
      // ignore
    }
  };

  const hideEntryForRegisteredSession = Boolean(
    !explicitLogoutRef.current &&
      (!authChecked || account?.verified || hasKnownAccount),
  );

  let activeScreen = null;

  if (!me) {
    if (hideEntryForRegisteredSession) {
      activeScreen = (
        <div className="min-h-[100dvh] w-full bg-[#F4F7F9] flex flex-col items-center justify-center p-6 text-center gap-4">
          <BrandLogo className="text-4xl" />
          <div className="w-7 h-7 rounded-full border-3 border-emerald-500 border-t-transparent animate-spin" />
          <p className="text-sm font-semibold text-slate-600">
            {t.entryRestoringSession}
          </p>
        </div>
      );
    } else {
      activeScreen = (
        <EntryScreen
          initialName={savedName || (account?.verified ? account.name : '')}
          verifiedAccountEmail={account?.verified ? account.email : null}
          onJoin={handleJoin}
          onGoogleLogin={handleGoogleAuthenticated}
          onOpenInstallModal={handleOpenInstallModal}
          isInstalled={isInstalled}
          muted={muted}
          onToggleMute={handleToggleMute}
          connected={connected}
          lang={lang}
          onToggleLang={handleToggleLang}
          t={t}
        />
      );
    }
  } else if (match) {
    if (match.phase === 'MATCHMAKING_FOUND') {
      activeScreen = (
        <MatchFoundScreen
          match={match}
          myId={me.id}
          onStartMatch={() => {
            sendWs({ type: 'matchmaking:start', matchId: match.id });
          }}
          onLeaveMatch={handleLeaveMatch}
          lang={lang}
          t={t}
        />
      );
    } else if (match.phase === 'GAME_SELECT') {
      activeScreen = (
        <GameSelectScreen
          match={match}
          myId={me.id}
          onSelectGame={handleSelectGame}
          onLeaveMatch={handleLeaveMatch}
          muted={muted}
          onToggleMute={handleToggleMute}
          motionEnabled={motionEnabled}
          onToggleMotion={handleToggleMotion}
          voice={voiceControlProps}
          lang={lang}
          onToggleLang={handleToggleLang}
          t={t}
        />
      );
    } else if (match.phase === 'SETUP') {
      if (match.selectedGame === 'xo') {
        activeScreen = (
          <XoSetupScreen
            match={match}
            myId={me.id}
            onConfig={handleXoConfig}
            onStart={handleXoStart}
            onLeaveMatch={handleBackToGames}
            muted={muted}
            onToggleMute={handleToggleMute}
            motionEnabled={motionEnabled}
            onToggleMotion={handleToggleMotion}
            voice={voiceControlProps}
            lang={lang}
            onToggleLang={handleToggleLang}
            t={t}
          />
        );
      } else if (match.selectedGame === 'connect4') {
        activeScreen = (
          <Connect4SetupScreen
            match={match}
            myId={me.id}
            onConfig={handleConnect4Config}
            onStart={handleConnect4Start}
            onLeaveMatch={handleBackToGames}
            muted={muted}
            onToggleMute={handleToggleMute}
            motionEnabled={motionEnabled}
            onToggleMotion={handleToggleMotion}
            voice={voiceControlProps}
            lang={lang}
            onToggleLang={handleToggleLang}
            t={t}
          />
        );
      } else if (match.selectedGame === 'domino') {
        activeScreen = (
          <DominoSetupScreen
            match={match}
            myId={me.id}
            onConfig={handleDominoConfig}
            onStart={handleDominoStart}
            onLeaveMatch={handleBackToGames}
            muted={muted}
            onToggleMute={handleToggleMute}
            motionEnabled={motionEnabled}
            onToggleMotion={handleToggleMotion}
            voice={voiceControlProps}
            lang={lang}
            onToggleLang={handleToggleLang}
            t={t}
          />
        );
      } else if (match.selectedGame === 'imajoy-buttle') {
        activeScreen = (
          <ButtleSetupScreen
            match={match}
            myId={me.id}
            onSelectColor={handleButtleSelectColor}
            onConfig={handleButtleConfig}
            onStart={handleButtleStart}
            onLeaveMatch={handleBackToGames}
            muted={muted}
            onToggleMute={handleToggleMute}
            motionEnabled={motionEnabled}
            onToggleMotion={handleToggleMotion}
            voice={voiceControlProps}
            lang={lang}
            onToggleLang={handleToggleLang}
            t={t}
          />
        );
      } else if (match.selectedGame === 'ludo') {
        activeScreen = (
          <LudoSetupScreen
            match={match}
            myId={me.id}
            onSelectColor={handleLudoSelectColor}
            onConfig={handleLudoConfig}
            onStart={handleLudoStart}
            onLeaveMatch={handleBackToGames}
            muted={muted}
            onToggleMute={handleToggleMute}
            motionEnabled={motionEnabled}
            onToggleMotion={handleToggleMotion}
            voice={voiceControlProps}
            lang={lang}
            onToggleLang={handleToggleLang}
            t={t}
          />
        );
      } else if (match.selectedGame === 'kingdom-war') {
        activeScreen = (
          <KingdomWarSetupScreen
            match={match}
            myId={me.id}
            onSelectColor={handleKingdomSelectColor}
            onUpdateConfig={handleKingdomConfig}
            onStartGame={handleKingdomStart}
            onLeaveMatch={handleBackToGames}
            muted={muted}
            onToggleMute={handleToggleMute}
            motionEnabled={motionEnabled}
            onToggleMotion={handleToggleMotion}
            voice={voiceControlProps}
            lang={lang}
            onToggleLang={handleToggleLang}
            t={t}
          />
        );
      } else if (match.selectedGame === 'lomba-imajoy') {
        activeScreen = (
          <LombaSetupScreen
            match={match}
            myId={me.id}
            onSelectColor={handleLombaSelectColor}
            onSelectTrack={handleLombaSelectTrack}
            onStartGame={handleLombaStart}
            onLeaveMatch={handleBackToGames}
            muted={muted}
            onToggleMute={handleToggleMute}
            motionEnabled={motionEnabled}
            onToggleMotion={handleToggleMotion}
            voice={voiceControlProps}
            lang={lang}
            onToggleLang={handleToggleLang}
            t={t}
          />
        );
      } else {
        activeScreen = (
          <SetupScreen
            match={match}
            myId={me.id}
            snapshots={snapshots}
            onSelectObject={handleSelectObject}
            onSelectSize={handleSelectSize}
            onSelectRounds={handleSelectRounds}
            onStartPlay={handleStartPlay}
            onLeaveMatch={handleBackToGames}
            muted={muted}
            onToggleMute={handleToggleMute}
            motionEnabled={motionEnabled}
            onToggleMotion={handleToggleMotion}
            voice={voiceControlProps}
            lang={lang}
            onToggleLang={handleToggleLang}
            t={t}
          />
        );
      }
    } else if (match.selectedGame === 'cards') {
      activeScreen = (
        <CardsBoard
          match={match}
          myId={me.id}
          onPlayCard={handlePlayCard}
          onReplay={handleReplay}
          onLeaveMatch={handleBackToGames}
          voice={voiceControlProps}
          t={t}
        />
      );
    } else if (match.selectedGame === 'uno') {
      activeScreen = (
        <UnoBoard
          match={match}
          myId={me.id}
          onPlayCard={handleUnoPlayCard}
          onDrawCard={handleUnoDrawCard}
          onPassTurn={handleUnoPassTurn}
          onPickColor={handleUnoPickColor}
          onShoutUno={handleUnoShout}
          onCatchUno={handleUnoCatch}
          onRespondWd4={handleUnoRespondWd4}
          onReplay={handleReplay}
          onLeaveMatch={handleBackToGames}
          voice={voiceControlProps}
          t={t}
        />
      );
    } else if (match.selectedGame === 'xo') {
      activeScreen = (
        <XoBoard
          match={match}
          myId={me.id}
          onMove={handleXoMove}
          onNextRound={handleNextRound}
          onReplay={handleReplay}
          onLeaveMatch={handleBackToGames}
          voice={voiceControlProps}
          t={t}
        />
      );
    } else if (match.selectedGame === 'connect4') {
      activeScreen = (
        <Connect4Board
          match={match}
          myId={me.id}
          onDrop={handleConnect4Drop}
          onNextRound={handleNextRound}
          onReplay={handleReplay}
          onLeaveMatch={handleBackToGames}
          voice={voiceControlProps}
          t={t}
        />
      );
    } else if (match.selectedGame === 'domino') {
      activeScreen = (
        <DominoBoard
          match={match}
          myId={me.id}
          onPlayTile={handleDominoPlay}
          onDrawTile={handleDominoDraw}
          onPassTurn={handleDominoPass}
          onNextRound={handleNextRound}
          onReplay={handleReplay}
          onLeaveMatch={handleBackToGames}
          voice={voiceControlProps}
          t={t}
        />
      );
    } else if (match.selectedGame === 'imajoy-buttle') {
      activeScreen = (
        <ButtleBoard
          match={match}
          myId={me.id}
          onAttack={handleButtleAttack}
          onUpgrade={handleButtleUpgrade}
          onPlaceDefense={handleButtlePlaceDefense}
          onRebuild={handleButtleRebuild}
          onReplay={handleReplay}
          onLeaveMatch={handleBackToGames}
          voice={voiceControlProps}
          t={t}
        />
      );
    } else if (match.selectedGame === 'ludo') {
      activeScreen = (
        <LudoBoard
          match={match}
          myId={me.id}
          onPickCard={handleLudoPickCard}
          onMoveToken={handleLudoMoveToken}
          onReplay={handleReplay}
          onLeaveMatch={handleBackToGames}
          muted={muted}
          onToggleMute={handleToggleMute}
          motionEnabled={motionEnabled}
          onToggleMotion={handleToggleMotion}
          voice={voiceControlProps}
          lang={lang}
          onToggleLang={handleToggleLang}
          t={t}
        />
      );
    } else if (match.selectedGame === 'kingdom-war') {
      activeScreen = (
        <KingdomWarBoard
          match={match}
          myId={me.id}
          onBuyUnit={handleKingdomBuyUnit}
          onSetStaging={handleKingdomSetStaging}
          onMergeBattalions={handleKingdomMerge}
          onOfferCollab={handleKingdomOfferCollab}
          onRespondCollab={handleKingdomRespondCollab}
          onReadyForBattle={handleKingdomReady}
          onIssuePath={handleKingdomMoveArmy}
          onReplay={handleReplay}
          onLeaveMatch={handleBackToGames}
          muted={muted}
          onToggleMute={handleToggleMute}
          motionEnabled={motionEnabled}
          onToggleMotion={handleToggleMotion}
          voice={voiceControlProps}
          lang={lang}
          onToggleLang={handleToggleLang}
          t={t}
        />
      );
    } else if (match.selectedGame === 'lomba-imajoy') {
      activeScreen = (
        <LombaBoard
          match={match}
          myId={me.id}
          onSendInput={handleLombaInput}
          onFireRocket={handleLombaFireRocket}
          onDropTrap={handleLombaDropTrap}
          onReplay={handleReplay}
          onLeaveMatch={handleBackToGames}
          muted={muted}
          onToggleMute={handleToggleMute}
          motionEnabled={motionEnabled}
          onToggleMotion={handleToggleMotion}
          voice={voiceControlProps}
          lang={lang}
          onToggleLang={handleToggleLang}
          t={t}
        />
      );
    } else {
      activeScreen = (
        <TheSquareBoard
          match={match}
          myId={me.id}
          snapshots={snapshots}
          onMovePiece={handleMovePiece}
          onNextRound={handleNextRound}
          onReplay={handleReplay}
          onLeaveMatch={handleBackToGames}
          voice={voiceControlProps}
          t={t}
        />
      );
    }
  } else {
    activeScreen = (
      <LobbyScreen
        me={me}
        players={lobbyPlayers}
        sentInvite={sentInvite}
        groupInvite={groupInvite}
        onSendInvite={handleSendInvite}
        onSendGroupInvite={handleSendGroupInvite}
        onCancelInvite={handleCancelInvite}
        onCancelGroupInvite={handleCancelGroupInvite}
        onLogout={handleLogout}
        onOpenScoreboard={handleOpenScoreboard}
        onOpenCompetitions={handleOpenCompetitions}
        liveCount={liveCompetitions.length}
        onOpenInstallModal={handleOpenInstallModal}
        isInstalled={isInstalled}
        muted={muted}
        onToggleMute={handleToggleMute}
        motionEnabled={motionEnabled}
        onToggleMotion={handleToggleMotion}
        notifPermission={notifPermission}
        onRequestNotifPermission={handleRequestNotifPermission}
        lang={lang}
        onToggleLang={handleToggleLang}
        onStartMatchmaking={() => sendWs({ type: 'matchmaking:join' })}
        onCancelMatchmaking={() => sendWs({ type: 'matchmaking:leave' })}
        onToast={showToast}
        t={t}
      />
    );
  }

  return (
    <AccountContext.Provider value={accountContextValue}>
      <audio ref={voice.remoteAudioRef} autoPlay playsInline className="hidden" />
      {showSplash && <SplashIntro onDone={() => setShowSplash(false)} />}
      {activeScreen}

      <PushInviteBanner
        invite={incomingInvite}
        onAccept={(id) => handleRespondInvite(id, true)}
        onDecline={(id) => handleRespondInvite(id, false)}
        t={t}
      />

      <ScoreboardModal
        open={scoreboardOpen}
        onClose={() => setScoreboardOpen(false)}
        history={history}
        leaderboard={leaderboard}
        snapshots={snapshots}
        lang={lang}
        t={t}
      />

      <LiveCompetitionsModal
        open={competitionsOpen}
        onClose={() => setCompetitionsOpen(false)}
        competitions={liveCompetitions}
        history={history}
        t={t}
      />

      <AndroidInstallModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        t={t}
        isInstallable={isInstallable}
        isIOS={isIOS}
        hasDownloadedApk={hasDownloadedApk}
        onNativeInstall={install}
        onMarkDownloaded={markDownloaded}
      />

      <RegisterAccountModal
        open={registerModalOpen}
        initialName={me?.name || savedName || account?.name || ''}
        onClose={() => setRegisterModalOpen(false)}
        onVerifyToken={verifyEmailToken}
        onGoogleAuthenticated={handleGoogleAuthenticated}
        t={t}
      />

      {account?.isAdmin && (
        <AdminPanelModal
          open={adminModalOpen}
          currentEmail={account.email}
          lang={lang}
          onClose={() => setAdminModalOpen(false)}
          onNotify={showToast}
          t={t}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-slate-900 text-white text-sm font-medium shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </AccountContext.Provider>
  );
}
