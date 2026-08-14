/**
 * Procedural Audio Synthesizer for 3D Stone Particle Dynamics
 * Generates low sub-bass hum, granular stone friction/resonance, and mouse whoosh.
 * Also provides an AudioStreamDestination for recording audio with video!
 */

class StoneAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bassOsc: OscillatorNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private isMuted = false;
  private initialized = false;

  public init() {
    if (this.initialized && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.streamDest = this.ctx.createMediaStreamDestination();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.streamDest);

      // Low frequency sub-bass generator (rock vibration)
      this.bassOsc = this.ctx.createOscillator();
      this.bassOsc.type = 'sine';
      this.bassOsc.frequency.setValueAtTime(55, this.ctx.currentTime);

      const bassGain = this.ctx.createGain();
      bassGain.gain.setValueAtTime(0.4, this.ctx.currentTime);
      this.bassOsc.connect(bassGain);
      bassGain.connect(this.masterGain);
      this.bassOsc.start();

      // Granular noise for stone scrape / atmospheric wind
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + (0.02 * white)) / 1.02;
        data[i] = lastOut * 3.5; // Pink-ish noise
      }

      this.noiseNode = this.ctx.createBufferSource();
      this.noiseNode.buffer = buffer;
      this.noiseNode.loop = true;

      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.setValueAtTime(280, this.ctx.currentTime);
      this.filterNode.Q.setValueAtTime(3.0, this.ctx.currentTime);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.2, this.ctx.currentTime);

      this.noiseNode.connect(this.filterNode);
      this.filterNode.connect(noiseGain);
      noiseGain.connect(this.masterGain);
      this.noiseNode.start();

      this.initialized = true;
    } catch (e) {
      console.warn('Web Audio could not start automatically', e);
    }
  }

  public updateInteraction(intensity: number, mouseSpeed: number) {
    if (!this.ctx || !this.filterNode || !this.bassOsc || this.isMuted) return;

    const now = this.ctx.currentTime;
    const targetFreq = 180 + intensity * 600 + mouseSpeed * 1200;
    const targetBass = 45 + Math.min(intensity * 40, 60);

    this.filterNode.frequency.setTargetAtTime(Math.min(targetFreq, 3200), now, 0.05);
    this.bassOsc.frequency.setTargetAtTime(targetBass, now, 0.08);
  }

  public triggerBurst() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.35);

      gain.gain.setValueAtTime(0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.35);
    } catch {
      // Ignore
    }
  }

  public getAudioStreamTrack(): MediaStreamTrack | null {
    if (this.streamDest && this.streamDest.stream) {
      const tracks = this.streamDest.stream.getAudioTracks();
      return tracks.length > 0 ? tracks[0] : null;
    }
    return null;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.35, this.ctx.currentTime, 0.05);
    }
  }
}

export const stoneAudio = new StoneAudioEngine();
