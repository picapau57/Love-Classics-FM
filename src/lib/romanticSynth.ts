import type { SynthProfile } from './broadcastEngine';

const NOTE_FREQ: Record<string, number> = {
  C3: 130.81,
  D3: 146.83,
  Eb3: 155.56,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  Ab3: 207.65,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  Ab4: 415.3,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  Eb5: 622.25,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

const CHORD_VOICINGS: Record<string, { bass: number; pad: number[]; lead: number[] }> = {
  Cmaj7: { bass: NOTE_FREQ.C3, pad: [NOTE_FREQ.E4, NOTE_FREQ.G4, NOTE_FREQ.B4], lead: [NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.B4, NOTE_FREQ.D5] },
  Cmaj9: { bass: NOTE_FREQ.C3, pad: [NOTE_FREQ.E4, NOTE_FREQ.G4, NOTE_FREQ.B4, NOTE_FREQ.D5], lead: [NOTE_FREQ.D5, NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.C5] },
  Am7: { bass: NOTE_FREQ.A3 / 2, pad: [NOTE_FREQ.C4, NOTE_FREQ.E4, NOTE_FREQ.G4], lead: [NOTE_FREQ.E5, NOTE_FREQ.C5, NOTE_FREQ.G4, NOTE_FREQ.A4] },
  Am9: { bass: NOTE_FREQ.A3 / 2, pad: [NOTE_FREQ.C4, NOTE_FREQ.E4, NOTE_FREQ.G4, NOTE_FREQ.B4], lead: [NOTE_FREQ.B4, NOTE_FREQ.C5, NOTE_FREQ.E5, NOTE_FREQ.G4] },
  Dm7: { bass: NOTE_FREQ.D3, pad: [NOTE_FREQ.F4, NOTE_FREQ.A4, NOTE_FREQ.C5], lead: [NOTE_FREQ.A4, NOTE_FREQ.C5, NOTE_FREQ.F5, NOTE_FREQ.E5] },
  Dm9: { bass: NOTE_FREQ.D3, pad: [NOTE_FREQ.F4, NOTE_FREQ.A4, NOTE_FREQ.C5, NOTE_FREQ.E5], lead: [NOTE_FREQ.E5, NOTE_FREQ.C5, NOTE_FREQ.A4, NOTE_FREQ.F4] },
  G13: { bass: NOTE_FREQ.G3 / 2, pad: [NOTE_FREQ.F4, NOTE_FREQ.B4, NOTE_FREQ.E5], lead: [NOTE_FREQ.B4, NOTE_FREQ.D5, NOTE_FREQ.E5, NOTE_FREQ.G4] },
  G6: { bass: NOTE_FREQ.G3 / 2, pad: [NOTE_FREQ.B3, NOTE_FREQ.D4, NOTE_FREQ.E4], lead: [NOTE_FREQ.D5, NOTE_FREQ.B4, NOTE_FREQ.G4, NOTE_FREQ.E5] },
  G9sus4: { bass: NOTE_FREQ.G3 / 2, pad: [NOTE_FREQ.C4, NOTE_FREQ.D4, NOTE_FREQ.F4, NOTE_FREQ.A4], lead: [NOTE_FREQ.D5, NOTE_FREQ.C5, NOTE_FREQ.A4, NOTE_FREQ.G4] },
  Fmaj7: { bass: NOTE_FREQ.F3 / 2, pad: [NOTE_FREQ.A3, NOTE_FREQ.C4, NOTE_FREQ.E4], lead: [NOTE_FREQ.E5, NOTE_FREQ.C5, NOTE_FREQ.A4, NOTE_FREQ.G4] },
  Fmaj9: { bass: NOTE_FREQ.F3 / 2, pad: [NOTE_FREQ.A3, NOTE_FREQ.C4, NOTE_FREQ.E4, NOTE_FREQ.G4], lead: [NOTE_FREQ.G5, NOTE_FREQ.E5, NOTE_FREQ.C5, NOTE_FREQ.A4] },
  Em7: { bass: NOTE_FREQ.E3 / 2, pad: [NOTE_FREQ.G3, NOTE_FREQ.B3, NOTE_FREQ.D4], lead: [NOTE_FREQ.D5, NOTE_FREQ.B4, NOTE_FREQ.G4, NOTE_FREQ.E4] },
  Em9: { bass: NOTE_FREQ.E3 / 2, pad: [NOTE_FREQ.G3, NOTE_FREQ.B3, NOTE_FREQ.D4, NOTE_FREQ.F4], lead: [NOTE_FREQ.B4, NOTE_FREQ.D5, NOTE_FREQ.G5, NOTE_FREQ.E5] },
  Gmaj7: { bass: NOTE_FREQ.G3 / 2, pad: [NOTE_FREQ.B3, NOTE_FREQ.D4, NOTE_FREQ.F4], lead: [NOTE_FREQ.D5, NOTE_FREQ.B4, NOTE_FREQ.G4, NOTE_FREQ.A4] },
  Gmaj9: { bass: NOTE_FREQ.G3 / 2, pad: [NOTE_FREQ.B3, NOTE_FREQ.D4, NOTE_FREQ.F4, NOTE_FREQ.A4], lead: [NOTE_FREQ.A4, NOTE_FREQ.B4, NOTE_FREQ.D5, NOTE_FREQ.G5] },
  D6: { bass: NOTE_FREQ.D3, pad: [NOTE_FREQ.F4, NOTE_FREQ.A4, NOTE_FREQ.B4], lead: [NOTE_FREQ.A4, NOTE_FREQ.B4, NOTE_FREQ.D5, NOTE_FREQ.E5] },
  Dmaj7: { bass: NOTE_FREQ.D3, pad: [NOTE_FREQ.F4, NOTE_FREQ.A4, NOTE_FREQ.C5], lead: [NOTE_FREQ.A4, NOTE_FREQ.D5, NOTE_FREQ.E5, NOTE_FREQ.F5] },
  Bm7: { bass: NOTE_FREQ.B3 / 2, pad: [NOTE_FREQ.D4, NOTE_FREQ.F4, NOTE_FREQ.A4], lead: [NOTE_FREQ.F5, NOTE_FREQ.D5, NOTE_FREQ.A4, NOTE_FREQ.B4] },
  A6: { bass: NOTE_FREQ.A3 / 2, pad: [NOTE_FREQ.C4, NOTE_FREQ.E4, NOTE_FREQ.F4], lead: [NOTE_FREQ.E5, NOTE_FREQ.C5, NOTE_FREQ.A4, NOTE_FREQ.E4] },
  Bbmaj7: { bass: NOTE_FREQ.Bb3 / 2, pad: [NOTE_FREQ.D4, NOTE_FREQ.F4, NOTE_FREQ.A4], lead: [NOTE_FREQ.F5, NOTE_FREQ.D5, NOTE_FREQ.A4, NOTE_FREQ.G4] },
  Gm7: { bass: NOTE_FREQ.G3 / 2, pad: [NOTE_FREQ.Bb3, NOTE_FREQ.D4, NOTE_FREQ.F4], lead: [NOTE_FREQ.D5, NOTE_FREQ.Bb4, NOTE_FREQ.F4, NOTE_FREQ.G4] },
  Cm9: { bass: NOTE_FREQ.C3, pad: [NOTE_FREQ.Eb4, NOTE_FREQ.G4, NOTE_FREQ.Bb4, NOTE_FREQ.D5], lead: [NOTE_FREQ.G5, NOTE_FREQ.Eb5, NOTE_FREQ.D5, NOTE_FREQ.Bb4] },
  F13: { bass: NOTE_FREQ.F3 / 2, pad: [NOTE_FREQ.A3, NOTE_FREQ.Eb4, NOTE_FREQ.D5], lead: [NOTE_FREQ.D5, NOTE_FREQ.C5, NOTE_FREQ.A4, NOTE_FREQ.G4] },
  Ebmaj7: { bass: NOTE_FREQ.Eb3, pad: [NOTE_FREQ.G4, NOTE_FREQ.Bb4, NOTE_FREQ.D5], lead: [NOTE_FREQ.G5, NOTE_FREQ.D5, NOTE_FREQ.Bb4, NOTE_FREQ.G4] },
  Cm7: { bass: NOTE_FREQ.C3, pad: [NOTE_FREQ.Eb4, NOTE_FREQ.G4, NOTE_FREQ.Bb4], lead: [NOTE_FREQ.Eb5, NOTE_FREQ.G4, NOTE_FREQ.Bb4, NOTE_FREQ.C5] },
  Fm9: { bass: NOTE_FREQ.F3 / 2, pad: [NOTE_FREQ.Ab3, NOTE_FREQ.C4, NOTE_FREQ.Eb4, NOTE_FREQ.G4], lead: [NOTE_FREQ.G5, NOTE_FREQ.Eb5, NOTE_FREQ.C5, NOTE_FREQ.Ab4] },
  Bb13: { bass: NOTE_FREQ.Bb3 / 2, pad: [NOTE_FREQ.D4, NOTE_FREQ.Ab4, NOTE_FREQ.G5], lead: [NOTE_FREQ.D5, NOTE_FREQ.C5, NOTE_FREQ.Bb4, NOTE_FREQ.F4] },
  C9sus4: { bass: NOTE_FREQ.C3, pad: [NOTE_FREQ.F4, NOTE_FREQ.G4, NOTE_FREQ.Bb4, NOTE_FREQ.D5], lead: [NOTE_FREQ.G5, NOTE_FREQ.F5, NOTE_FREQ.D5, NOTE_FREQ.C5] },
};

/**
 * Motor de áudio romântico integrado via Web Audio API.
 * Atua automaticamente quando uma faixa ainda não possui MP3 externo configurado
 * ou quando o servidor externo bloqueia CORS, garantindo som quente de Rhodes,
 * cordas analógicas, sax/flauta suave e vinhetas de rádio sincronizadas ao relógio UTC.
 */
export class RomanticSynthEngine {
  private ctx: AudioContext;
  private destination: AudioNode;
  private timerId: number | null = null;
  private profile: SynthProfile | null = null;
  private stepCount = 0;
  private activeNodes: AudioNode[] = [];

  constructor(ctx: AudioContext, destination: AudioNode) {
    this.ctx = ctx;
    this.destination = destination;
  }

  public start(profile: SynthProfile, elapsedSeconds: number): void {
    this.stop();
    this.profile = profile;

    const beatSec = 60 / (profile.bpm || 68);
    // Avança deterministicamente para o compasso exato correspondente ao segundo UTC atual
    this.stepCount = Math.floor(elapsedSeconds / (beatSec * 2));

    this.triggerStep();
    this.timerId = window.setInterval(() => {
      this.triggerStep();
    }, beatSec * 2 * 1000);
  }

  public stop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignora nós já finalizados
      }
    });
    this.activeNodes = [];
  }

  private triggerStep(): void {
    if (!this.profile || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const beatSec = 60 / (this.profile.bpm || 68);
    const barDuration = beatSec * 2;
    const chords = this.profile.chords.length > 0 ? this.profile.chords : ['Cmaj7', 'Am7', 'Dm9', 'G13'];
    const chordIndex = Math.floor(this.stepCount / 2) % chords.length;
    const chordName = chords[chordIndex];
    const voicing = CHORD_VOICINGS[chordName] || CHORD_VOICINGS.Cmaj7;
    const subBeat = this.stepCount % 2;

    if (this.profile.style === 'station_jingle') {
      this.playJingleChime(voicing.pad, now, barDuration);
    } else {
      // 1. Baixo quente no início do acorde
      if (subBeat === 0) {
        this.playWarmTone(voicing.bass, 'triangle', now, barDuration * 1.85, 0.16, 260);
        // 2. Pad de cordas analógicas suaves
        voicing.pad.forEach((freq) => {
          this.playPadVoice(freq, now, barDuration * 1.9, 0.042);
        });
      }

      // 3. Piano elétrico Rhodes / Violão arpejado
      voicing.pad.forEach((freq, idx) => {
        const delay = idx * (this.profile?.style === 'acoustic_serenade' ? 0.14 : 0.06);
        this.playRhodesNote(freq, now + delay, barDuration * 0.9, 0.055);
      });

      // 4. Melodia expressiva (Sax/Flauta aveludada)
      const leadIdx = this.stepCount % voicing.lead.length;
      const leadFreq = voicing.lead[leadIdx];
      this.playLeadVoice(leadFreq, now + 0.15, barDuration * 0.85, this.profile.style);
    }

    this.stepCount++;
  }

  private playWarmTone(
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    peakGain: number,
    cutoffHz: number,
  ): void {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  private playPadVoice(freq: number, startTime: number, duration: number, peakGain: number): void {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startTime);
    osc.detune.setValueAtTime((Math.random() - 0.5) * 8, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750, startTime);
    filter.Q.setValueAtTime(0.7, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.08);
  }

  private playRhodesNote(freq: number, startTime: number, duration: number, peakGain: number): void {
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, startTime);
    overtoneGain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.35);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.destination);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.05);
    overtone.stop(startTime + duration + 0.05);
  }

  private playLeadVoice(
    freq: number,
    startTime: number,
    duration: number,
    style: SynthProfile['style'],
  ): void {
    const osc = this.ctx.createOscillator();
    const vibrato = this.ctx.createOscillator();
    const vibratoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = style === 'sax_soul' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    vibrato.frequency.setValueAtTime(4.8, startTime);
    vibratoGain.gain.setValueAtTime(style === 'sax_soul' ? 3.5 : 1.8, startTime);
    vibrato.connect(vibratoGain);
    vibratoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(style === 'sax_soul' ? 1250 : 1800, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.05, startTime + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.destination);

    osc.start(startTime);
    vibrato.start(startTime);
    osc.stop(startTime + duration + 0.05);
    vibrato.stop(startTime + duration + 0.05);
  }

  private playJingleChime(notes: number[], startTime: number, duration: number): void {
    notes.forEach((freq, i) => {
      this.playRhodesNote(freq * 1.5, startTime + i * 0.14, duration * 0.85, 0.07);
    });
  }
}
