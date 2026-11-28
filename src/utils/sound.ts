class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playFreqSweep(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    delay = 0,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFreq),
      now + duration,
    );

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(
    duration: number,
    filterType: BiquadFilterType = 'bandpass',
    filterFreq = 1200,
    volume = 0.12,
    delay = 0,
    q = 1.5,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playClick(): void {
    this.playTone(540, 0.07, 'triangle', 0.08);
  }

  playSelectPiece(): void {
    this.playTone(620, 0.09, 'sine', 0.1);
  }

  playMovePiece(): void {
    this.playTone(320, 0.09, 'triangle', 0.12);
    this.playTone(480, 0.12, 'sine', 0.09, 0.04);
  }

  playInviteNotification(): void {
    this.playTone(587.33, 0.15, 'sine', 0.12, 0);
    this.playTone(880, 0.22, 'sine', 0.13, 0.12);
  }

  playRuleNotice(): void {
    this.playTone(380, 0.14, 'triangle', 0.1, 0);
    this.playTone(330, 0.18, 'triangle', 0.09, 0.12);
  }

  playRoundWin(): void {
    this.playTone(523.25, 0.14, 'triangle', 0.12, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.12, 0.11);
    this.playTone(783.99, 0.28, 'sine', 0.14, 0.22);
  }

  playKingFanfare(): void {
    this.playTone(523.25, 0.15, 'triangle', 0.12, 0);
    this.playTone(659.25, 0.15, 'triangle', 0.12, 0.11);
    this.playTone(783.99, 0.16, 'triangle', 0.13, 0.22);
    this.playTone(1046.5, 0.42, 'sine', 0.16, 0.34);
  }

  // --- Connect 4 Dedicated SFX ---

  playConnect4Drop(rowIndex: number, totalRows = 6): void {
    const clampedRow = Math.max(0, Math.min(totalRows - 1, rowIndex));
    // Slide whoosh entering slot
    this.playFreqSweep(620, 280, 0.065, 'sine', 0.07, 0);
    // Impact delay proportional to fall distance, synced with 380ms CSS drop
    const impactDelay = 0.085 + clampedRow * 0.036;
    const basePitch = 300 - clampedRow * 14;
    // Primary plastic rack clack
    this.playFreqSweep(basePitch, basePitch * 0.55, 0.095, 'triangle', 0.18, impactDelay);
    this.playNoiseBurst(0.045, 'bandpass', 1450, 0.14, impactDelay, 2.2);
    // Secondary micro-bounce settle
    this.playFreqSweep(
      basePitch * 1.15,
      basePitch * 0.72,
      0.06,
      'triangle',
      0.08,
      impactDelay + 0.068,
    );
    this.playNoiseBurst(0.028, 'bandpass', 1750, 0.06, impactDelay + 0.068, 2.5);
  }

  playConnect4Win(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, i === 3 ? 0.36 : 0.14, 'triangle', 0.14, i * 0.085);
      this.playTone(freq * 1.5, i === 3 ? 0.3 : 0.11, 'sine', 0.05, i * 0.085);
    });
  }

  playConnect4Draw(): void {
    this.playTone(440, 0.14, 'triangle', 0.11, 0);
    this.playTone(349.23, 0.22, 'sine', 0.11, 0.13);
  }

  // --- IMAJOY Buttle Dedicated SFX ---

  playButtleStepPath(stepCount: number): void {
    const freq = 420 + Math.min(stepCount, 12) * 30;
    this.playTone(freq, 0.055, 'sine', 0.085);
  }

  playButtleMarch(): void {
    // War drum thud + crisp marching horn call
    this.playFreqSweep(170, 72, 0.16, 'sine', 0.17, 0);
    this.playNoiseBurst(0.08, 'lowpass', 520, 0.12, 0, 1.0);
    this.playTone(329.63, 0.11, 'triangle', 0.11, 0.04);
    this.playTone(440, 0.16, 'triangle', 0.12, 0.11);
  }

  playButtleCapture(wasEnemyTile = false): void {
    if (wasEnemyTile) {
      this.playNoiseBurst(0.06, 'bandpass', 1600, 0.1, 0, 1.8);
      this.playTone(523.25, 0.11, 'triangle', 0.12, 0);
      this.playTone(659.25, 0.11, 'triangle', 0.12, 0.07);
      this.playTone(880, 0.18, 'sine', 0.13, 0.14);
    } else {
      this.playTone(587.33, 0.09, 'sine', 0.1, 0);
      this.playTone(783.99, 0.14, 'sine', 0.11, 0.065);
    }
  }

  playButtleClash(): void {
    // Metallic sword clangs + sparks + heavy impact
    this.playNoiseBurst(0.18, 'bandpass', 2400, 0.18, 0, 2.6);
    this.playFreqSweep(1780, 1220, 0.13, 'sawtooth', 0.075, 0);
    this.playFreqSweep(2340, 1680, 0.11, 'triangle', 0.08, 0.03);
    this.playFreqSweep(145, 58, 0.18, 'sine', 0.16, 0.01);
    this.playNoiseBurst(0.14, 'bandpass', 2100, 0.12, 0.14, 2.2);
  }

  playButtleCombatHit(): void {
    this.playFreqSweep(210, 82, 0.12, 'triangle', 0.14, 0);
    this.playNoiseBurst(0.09, 'bandpass', 1800, 0.11, 0, 2.0);
  }

  playButtleUpgrade(): void {
    // Anvil strike + rising fortification chord
    this.playTone(880, 0.1, 'triangle', 0.11, 0);
    this.playTone(1318.5, 0.12, 'sine', 0.08, 0.03);
    this.playTone(392, 0.13, 'triangle', 0.12, 0.08);
    this.playTone(523.25, 0.14, 'triangle', 0.12, 0.16);
    this.playTone(659.25, 0.24, 'sine', 0.14, 0.24);
  }

  playButtleCastleBurn(): void {
    // Deep siege explosion + crackling fire bursts
    this.playFreqSweep(140, 36, 0.65, 'sawtooth', 0.18, 0);
    this.playNoiseBurst(0.55, 'lowpass', 420, 0.22, 0, 0.9);
    this.playNoiseBurst(0.35, 'bandpass', 1500, 0.15, 0.08, 1.4);
    this.playNoiseBurst(0.28, 'bandpass', 2200, 0.11, 0.35, 1.8);
    this.playFreqSweep(110, 42, 0.4, 'triangle', 0.14, 0.26);
    this.playNoiseBurst(0.32, 'bandpass', 1850, 0.1, 0.72, 1.6);
  }

  playButtleDefeat(): void {
    this.playTone(329.63, 0.18, 'triangle', 0.12, 0);
    this.playTone(261.63, 0.2, 'triangle', 0.12, 0.16);
    this.playTone(196.0, 0.36, 'sine', 0.13, 0.32);
  }

  playButtlePlaceTrap(kind: 'landmine' | 'fortification'): void {
    if (kind === 'landmine') {
      // Tactical metallic arming click + low lock chirp
      this.playTone(760, 0.055, 'triangle', 0.1, 0);
      this.playTone(1046.5, 0.08, 'sine', 0.09, 0.055);
    } else {
      // Heavy stone wall thud + timber lock
      this.playFreqSweep(190, 82, 0.12, 'triangle', 0.15, 0);
      this.playNoiseBurst(0.08, 'lowpass', 700, 0.13, 0, 1.1);
      this.playTone(392, 0.1, 'triangle', 0.1, 0.08);
    }
  }

  playButtleLandmineBoom(): void {
    // Punchy explosive sub-blast + shrapnel crackle
    this.playFreqSweep(165, 34, 0.42, 'sawtooth', 0.2, 0);
    this.playNoiseBurst(0.38, 'lowpass', 580, 0.24, 0, 0.9);
    this.playNoiseBurst(0.26, 'bandpass', 1800, 0.16, 0.03, 1.5);
    this.playFreqSweep(110, 40, 0.26, 'triangle', 0.14, 0.09);
  }

  playButtleArrowVolley(): void {
    // Bowstring twangs + rapid whistling arrow streaks + wall shield impacts
    const offsets = [0, 0.14, 0.28, 0.45, 0.65];
    offsets.forEach((delay, idx) => {
      const startF = 1650 + (idx % 3) * 180;
      this.playFreqSweep(startF, 640, 0.11, 'sine', 0.075, delay);
      this.playTone(210 + idx * 14, 0.06, 'triangle', 0.09, delay);
      this.playNoiseBurst(0.05, 'bandpass', 2400, 0.08, delay + 0.09, 2.2);
    });
  }

  // --- Domino Dedicated SFX ---

  playDominoPlace(isDouble = false): void {
    // Crisp ivory tile clack on table
    this.playFreqSweep(820, 310, 0.065, 'triangle', 0.16, 0);
    this.playNoiseBurst(0.035, 'bandpass', 1900, 0.12, 0, 2.0);
    if (isDouble) {
      // Heavier double tile slam
      this.playTone(220, 0.11, 'sawtooth', 0.14, 0.04);
      this.playNoiseBurst(0.06, 'lowpass', 500, 0.15, 0.04, 1.2);
    }
  }

  playDominoDraw(): void {
    // Wooden boneyard tile slide
    this.playFreqSweep(450, 720, 0.08, 'sine', 0.09, 0);
    this.playNoiseBurst(0.05, 'bandpass', 1200, 0.08, 0.02, 1.5);
  }

  playDominoPass(): void {
    this.playTone(340, 0.12, 'triangle', 0.09, 0);
  }

  playDominoWin(): void {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      this.playTone(freq, i === 3 ? 0.35 : 0.12, 'triangle', 0.14, i * 0.09);
    });
  }

  // --- Halal Card LUDO Dedicated SFX ---

  playLudoCardFlip(value = 1): void {
    // Crisp card snap + ascending chime weighted by revealed number (1..6)
    this.playNoiseBurst(0.04, 'bandpass', 2200, 0.1, 0, 1.8);
    this.playFreqSweep(460, 740, 0.08, 'sine', 0.09, 0);
    const pitch = 440 + Math.max(1, Math.min(6, value)) * 55;
    this.playTone(pitch, 0.14, 'triangle', 0.13, 0.045);
    if (value === 6) {
      this.playTone(pitch * 1.25, 0.18, 'sine', 0.12, 0.11);
    }
  }

  playLudoCardShuffle(): void {
    // Rapid fluttering card riffle
    [0, 0.055, 0.11, 0.165].forEach((delay, idx) => {
      this.playNoiseBurst(0.032, 'bandpass', 1800 + idx * 250, 0.075, delay, 2.0);
      this.playTone(520 + idx * 45, 0.045, 'triangle', 0.05, delay);
    });
  }

  playLudoHop(step = 0): void {
    const freq = 420 + (step % 6) * 42;
    this.playFreqSweep(freq, freq * 1.22, 0.065, 'sine', 0.095, 0);
  }

  playLudoCapture(): void {
    this.playFreqSweep(620, 180, 0.18, 'sawtooth', 0.11, 0);
    this.playNoiseBurst(0.09, 'bandpass', 1700, 0.13, 0.02, 2.0);
    this.playTone(783.99, 0.14, 'triangle', 0.12, 0.08);
  }

  playLudoHome(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.playTone(freq, i === 3 ? 0.28 : 0.1, 'triangle', 0.12, i * 0.06);
    });
  }

  playLudoWin(): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
      this.playTone(freq, i === 4 ? 0.42 : 0.14, 'triangle', 0.15, i * 0.085);
    });
  }

  // --- Kingdom Siege 3D SFX ---

  playKingdomBuy(): void {
    this.playTone(587.33, 0.08, 'triangle', 0.11, 0);
    this.playTone(880, 0.12, 'sine', 0.1, 0.06);
  }

  playKingdomHorn(): void {
    // Deep warm battle horn when borders open
    this.playFreqSweep(196, 261.63, 0.28, 'sawtooth', 0.09, 0);
    this.playTone(261.63, 0.45, 'triangle', 0.14, 0.16);
    this.playTone(392.0, 0.5, 'triangle', 0.12, 0.34);
  }

  playKingdomArrow(): void {
    this.playNoiseBurst(0.045, 'bandpass', 2600, 0.08, 0, 2.4);
    this.playFreqSweep(980, 520, 0.07, 'sine', 0.05, 0);
  }

  playKingdomCatapult(): void {
    // Timber launch thump + distant booming blast
    this.playFreqSweep(160, 52, 0.22, 'triangle', 0.14, 0);
    this.playNoiseBurst(0.14, 'lowpass', 480, 0.14, 0.28, 1.0);
    this.playFreqSweep(120, 38, 0.35, 'sawtooth', 0.12, 0.3);
  }

  playKingdomSword(): void {
    this.playNoiseBurst(0.05, 'bandpass', 2300, 0.075, 0, 2.5);
    this.playFreqSweep(1400, 920, 0.06, 'triangle', 0.055, 0);
  }

  playKingdomCastleFall(): void {
    this.playFreqSweep(140, 34, 0.7, 'sawtooth', 0.18, 0);
    this.playNoiseBurst(0.55, 'lowpass', 420, 0.2, 0.02, 0.9);
    this.playNoiseBurst(0.35, 'bandpass', 1650, 0.12, 0.2, 1.5);
  }

  // --- Lomba IMAJOY Racing SFX ---

  private lombaEngineOscA: OscillatorNode | null = null;
  private lombaEngineOscB: OscillatorNode | null = null;
  private lombaEngineFilter: BiquadFilterNode | null = null;
  private lombaEngineGain: GainNode | null = null;

  startLombaEngine(): void {
    if (this.muted || this.lombaEngineOscA) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      oscA.type = 'sawtooth';
      oscB.type = 'triangle';
      oscA.frequency.setValueAtTime(58, ctx.currentTime);
      oscB.frequency.setValueAtTime(116, ctx.currentTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(260, ctx.currentTime);
      filter.Q.setValueAtTime(2.2, ctx.currentTime);

      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 0.15);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      oscA.start();
      oscB.start();

      this.lombaEngineOscA = oscA;
      this.lombaEngineOscB = oscB;
      this.lombaEngineFilter = filter;
      this.lombaEngineGain = gain;
    } catch {
      this.stopLombaEngine();
    }
  }

  updateLombaEngine(speedKmh: number, isBoosting: boolean, active: boolean): void {
    if (this.muted || !active) {
      if (this.lombaEngineOscA) this.stopLombaEngine();
      return;
    }
    if (!this.lombaEngineOscA) {
      this.startLombaEngine();
    }
    const ctx = this.ctx;
    if (!ctx || !this.lombaEngineOscA || !this.lombaEngineOscB || !this.lombaEngineFilter || !this.lombaEngineGain) {
      return;
    }
    const now = ctx.currentTime;
    const norm = Math.max(0, Math.min(1.3, speedKmh / 185));
    const baseFreq = 56 + norm * 145 + (isBoosting ? 32 : 0);
    const cutoff = 240 + norm * 900 + (isBoosting ? 450 : 0);
    const targetVol = 0.032 + Math.min(0.045, norm * 0.038) + (isBoosting ? 0.015 : 0);

    this.lombaEngineOscA.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.lombaEngineOscB.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.05);
    this.lombaEngineFilter.frequency.setTargetAtTime(cutoff, now, 0.05);
    this.lombaEngineGain.gain.setTargetAtTime(targetVol, now, 0.06);
  }

  stopLombaEngine(): void {
    try {
      this.lombaEngineOscA?.stop();
      this.lombaEngineOscB?.stop();
      this.lombaEngineOscA?.disconnect();
      this.lombaEngineOscB?.disconnect();
      this.lombaEngineFilter?.disconnect();
      this.lombaEngineGain?.disconnect();
    } catch {
      // ignore already stopped
    }
    this.lombaEngineOscA = null;
    this.lombaEngineOscB = null;
    this.lombaEngineFilter = null;
    this.lombaEngineGain = null;
  }

  playLombaCountdownBeep(isGo = false): void {
    if (isGo) {
      this.playTone(880, 0.35, 'triangle', 0.16, 0);
      this.playTone(1318.5, 0.32, 'sine', 0.12, 0.02);
    } else {
      this.playTone(440, 0.14, 'triangle', 0.12, 0);
    }
  }

  playLombaRocket(): void {
    this.playFreqSweep(480, 1450, 0.22, 'sawtooth', 0.12, 0);
    this.playNoiseBurst(0.18, 'bandpass', 1800, 0.14, 0.02, 1.4);
  }

  playLombaImpact(): void {
    this.playFreqSweep(190, 38, 0.38, 'sawtooth', 0.18, 0);
    this.playNoiseBurst(0.32, 'lowpass', 620, 0.2, 0.01, 1.0);
    this.playNoiseBurst(0.22, 'bandpass', 1750, 0.13, 0.04, 1.6);
  }

  playLombaTrap(): void {
    this.playFreqSweep(280, 110, 0.14, 'triangle', 0.14, 0);
    this.playNoiseBurst(0.08, 'lowpass', 650, 0.11, 0.01, 1.2);
  }

  playLombaSkid(): void {
    this.playNoiseBurst(0.24, 'bandpass', 2400, 0.12, 0, 3.2);
    this.playFreqSweep(1150, 740, 0.22, 'sine', 0.06, 0);
  }

  playLombaBoost(): void {
    this.playFreqSweep(320, 1080, 0.3, 'sine', 0.14, 0);
    this.playTone(783.99, 0.2, 'triangle', 0.11, 0.08);
    this.playNoiseBurst(0.14, 'bandpass', 2000, 0.08, 0.03, 1.2);
  }

  playLombaPickup(): void {
    this.playTone(659.25, 0.1, 'triangle', 0.12, 0);
    this.playTone(987.77, 0.16, 'sine', 0.13, 0.06);
  }

  playLombaFinish(): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
      this.playTone(freq, i === 4 ? 0.45 : 0.14, 'triangle', 0.15, i * 0.085);
    });
  }
}

export const soundEngine = new SoundEngine();
