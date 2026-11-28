import { useCallback, useEffect, useRef, useState } from 'react';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export type VoiceStatus = 'idle' | 'connecting' | 'connected';

interface UseVoiceChatOptions {
  matchId: string | null;
  isPolite: boolean;
  sendWs: (payload: unknown) => void;
  onError: (msg: string) => void;
  micErrorText: string;
}

interface VoiceSignalPayload {
  type: 'description' | 'candidate';
  description?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

function createVoiceActivityMonitor(
  stream: MediaStream,
  onSpeakingChange: (speaking: boolean) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return () => {};

  let ctx: AudioContext | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let lastSpeaking = false;

  try {
    ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const data = new Uint8Array(analyser.frequencyBinCount);
    timer = setInterval(() => {
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        sum += data[i];
      }
      const avg = sum / data.length;
      const speaking = avg > 14;
      if (speaking !== lastSpeaking) {
        lastSpeaking = speaking;
        onSpeakingChange(speaking);
      }
    }, 120);
  } catch {
    return () => {};
  }

  return () => {
    if (timer) clearInterval(timer);
    if (lastSpeaking) onSpeakingChange(false);
    if (ctx && ctx.state !== 'closed') {
      ctx.close().catch(() => {});
    }
  };
}

export function useVoiceChat({
  matchId,
  isPolite,
  sendWs,
  onError,
  micErrorText,
}: UseVoiceChatOptions) {
  const [micEnabled, setMicEnabled] = useState(false);
  const [remoteMicEnabled, setRemoteMicEnabled] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [isSelfSpeaking, setIsSelfSpeaking] = useState(false);
  const [isRemoteSpeaking, setIsRemoteSpeaking] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  const makingOfferRef = useRef(false);
  const ignoreOfferRef = useRef(false);
  const isSettingRemoteAnswerPendingRef = useRef(false);

  const localMonitorCleanupRef = useRef<(() => void) | null>(null);
  const remoteMonitorCleanupRef = useRef<(() => void) | null>(null);

  const matchIdRef = useRef(matchId);
  matchIdRef.current = matchId;

  const isPoliteRef = useRef(isPolite);
  isPoliteRef.current = isPolite;

  const speakerMutedRef = useRef(speakerMuted);
  speakerMutedRef.current = speakerMuted;

  const sendWsRef = useRef(sendWs);
  sendWsRef.current = sendWs;

  const attachRemoteStream = useCallback((stream: MediaStream) => {
    remoteStreamRef.current = stream;
    const audioEl = remoteAudioRef.current;
    if (!audioEl) return;
    audioEl.srcObject = stream;
    audioEl.muted = speakerMutedRef.current;
    audioEl
      .play()
      .then(() => {
        setAutoplayBlocked(false);
      })
      .catch(() => {
        setAutoplayBlocked(true);
      });
  }, []);

  const teardown = useCallback(() => {
    localMonitorCleanupRef.current?.();
    localMonitorCleanupRef.current = null;
    remoteMonitorCleanupRef.current?.();
    remoteMonitorCleanupRef.current = null;

    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        track.stop();
      }
      localStreamRef.current = null;
    }

    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onnegotiationneeded = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }

    remoteStreamRef.current = null;
    pendingCandidatesRef.current = [];
    makingOfferRef.current = false;
    ignoreOfferRef.current = false;
    isSettingRemoteAnswerPendingRef.current = false;

    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }

    setMicEnabled(false);
    setRemoteMicEnabled(false);
    setIsSelfSpeaking(false);
    setIsRemoteSpeaking(false);
    setVoiceStatus('idle');
    setAutoplayBlocked(false);
  }, []);

  useEffect(() => {
    return () => {
      teardown();
    };
  }, [matchId, teardown]);

  useEffect(() => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = speakerMuted;
      if (!speakerMuted && remoteStreamRef.current) {
        remoteAudioRef.current
          .play()
          .then(() => setAutoplayBlocked(false))
          .catch(() => setAutoplayBlocked(true));
      }
    }
  }, [speakerMuted]);

  useEffect(() => {
    const handleVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        remoteAudioRef.current &&
        remoteStreamRef.current &&
        !speakerMutedRef.current
      ) {
        remoteAudioRef.current.play().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const ensurePeerConnection = useCallback((): RTCPeerConnection => {
    if (pcRef.current && pcRef.current.signalingState !== 'closed') {
      return pcRef.current;
    }

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pcRef.current = pc;
    setVoiceStatus('connecting');

    pc.onicecandidate = ({ candidate }) => {
      if (candidate && matchIdRef.current) {
        sendWsRef.current({
          type: 'voice:signal',
          matchId: matchIdRef.current,
          signal: {
            type: 'candidate',
            candidate: candidate.toJSON(),
          } satisfies VoiceSignalPayload,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc !== pcRef.current) return;
      switch (pc.connectionState) {
        case 'connected':
          setVoiceStatus('connected');
          break;
        case 'connecting':
        case 'new':
          setVoiceStatus('connecting');
          break;
        case 'failed':
          setVoiceStatus('connecting');
          pc.restartIce?.();
          break;
        case 'disconnected':
        case 'closed':
          setVoiceStatus('idle');
          break;
        default:
          break;
      }
    };

    pc.onnegotiationneeded = async () => {
      if (!matchIdRef.current) return;
      try {
        makingOfferRef.current = true;
        await pc.setLocalDescription();
        if (pc.localDescription) {
          sendWsRef.current({
            type: 'voice:signal',
            matchId: matchIdRef.current,
            signal: {
              type: 'description',
              description: pc.localDescription.toJSON(),
            } satisfies VoiceSignalPayload,
          });
        }
      } catch {
        // ignore transient negotiation errors
      } finally {
        makingOfferRef.current = false;
      }
    };

    pc.ontrack = ({ streams, track }) => {
      const stream = streams[0] || new MediaStream([track]);
      attachRemoteStream(stream);
      remoteMonitorCleanupRef.current?.();
      remoteMonitorCleanupRef.current = createVoiceActivityMonitor(
        stream,
        setIsRemoteSpeaking,
      );
    };

    return pc;
  }, [attachRemoteStream]);

  const handleVoiceWsMessage = useCallback(
    async (msgType: string, data: Record<string, unknown>) => {
      const msgMatchId = typeof data.matchId === 'string' ? data.matchId : '';
      if (!matchIdRef.current || msgMatchId !== matchIdRef.current) return;

      if (msgType === 'voice:state') {
        const enabled = Boolean(data.micEnabled);
        setRemoteMicEnabled(enabled);
        if (!enabled) {
          setIsRemoteSpeaking(false);
        }
        return;
      }

      if (msgType !== 'voice:signal') return;
      const signal = data.signal as VoiceSignalPayload | undefined;
      if (!signal) return;

      const pc = ensurePeerConnection();

      try {
        if (signal.type === 'description' && signal.description) {
          const description = signal.description;
          const readyForOffer =
            !makingOfferRef.current &&
            (pc.signalingState === 'stable' ||
              isSettingRemoteAnswerPendingRef.current);
          const offerCollision = description.type === 'offer' && !readyForOffer;

          ignoreOfferRef.current = !isPoliteRef.current && offerCollision;
          if (ignoreOfferRef.current) return;

          isSettingRemoteAnswerPendingRef.current = description.type === 'answer';
          await pc.setRemoteDescription(description);
          isSettingRemoteAnswerPendingRef.current = false;

          while (pendingCandidatesRef.current.length > 0) {
            const candidate = pendingCandidatesRef.current.shift();
            if (candidate) {
              await pc.addIceCandidate(candidate).catch(() => {});
            }
          }

          if (description.type === 'offer') {
            await pc.setLocalDescription();
            if (pc.localDescription && matchIdRef.current) {
              sendWsRef.current({
                type: 'voice:signal',
                matchId: matchIdRef.current,
                signal: {
                  type: 'description',
                  description: pc.localDescription.toJSON(),
                } satisfies VoiceSignalPayload,
              });
            }
          }
        } else if (signal.type === 'candidate' && signal.candidate) {
          if (!pc.remoteDescription) {
            pendingCandidatesRef.current.push(signal.candidate);
          } else {
            try {
              await pc.addIceCandidate(signal.candidate);
            } catch {
              if (!ignoreOfferRef.current) {
                // ignore stale ICE candidate
              }
            }
          }
        }
      } catch {
        isSettingRemoteAnswerPendingRef.current = false;
      }
    },
    [ensurePeerConnection],
  );

  const unlockAudio = useCallback(() => {
    const audioEl = remoteAudioRef.current;
    if (audioEl && remoteStreamRef.current) {
      audioEl.srcObject = remoteStreamRef.current;
      audioEl.muted = speakerMutedRef.current;
      audioEl
        .play()
        .then(() => setAutoplayBlocked(false))
        .catch(() => {});
    }
  }, []);

  const toggleMic = useCallback(async () => {
    const currentMatchId = matchIdRef.current;
    if (!currentMatchId) return;

    unlockAudio();

    if (micEnabled) {
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getAudioTracks()) {
          track.enabled = false;
        }
      }
      setMicEnabled(false);
      setIsSelfSpeaking(false);
      sendWsRef.current({
        type: 'voice:state',
        matchId: currentMatchId,
        micEnabled: false,
      });
      return;
    }

    try {
      if (!localStreamRef.current) {
        if (
          typeof navigator === 'undefined' ||
          !navigator.mediaDevices?.getUserMedia
        ) {
          onError(micErrorText);
          return;
        }
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
            video: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: false,
          });
        }
        // Check if match ended while waiting for permission
        if (matchIdRef.current !== currentMatchId) {
          for (const t of stream.getTracks()) t.stop();
          return;
        }
        localStreamRef.current = stream;
        const pc = ensurePeerConnection();
        for (const track of stream.getAudioTracks()) {
          pc.addTrack(track, stream);
        }
        localMonitorCleanupRef.current?.();
        localMonitorCleanupRef.current = createVoiceActivityMonitor(
          stream,
          setIsSelfSpeaking,
        );
      } else {
        for (const track of localStreamRef.current.getAudioTracks()) {
          track.enabled = true;
        }
      }

      setMicEnabled(true);
      sendWsRef.current({
        type: 'voice:state',
        matchId: currentMatchId,
        micEnabled: true,
      });
    } catch {
      onError(micErrorText);
    }
  }, [ensurePeerConnection, micEnabled, micErrorText, onError, unlockAudio]);

  const toggleSpeakerMute = useCallback(() => {
    setSpeakerMuted((prev) => !prev);
  }, []);

  return {
    remoteAudioRef,
    micEnabled,
    remoteMicEnabled,
    speakerMuted,
    isSelfSpeaking,
    isRemoteSpeaking,
    voiceStatus,
    autoplayBlocked,
    toggleMic,
    toggleSpeakerMute,
    unlockAudio,
    handleVoiceWsMessage,
  };
}
