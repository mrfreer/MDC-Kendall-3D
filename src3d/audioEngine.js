// Procedural Spatial Miami Soundscape & Vice City Radio Engine (100% Web Audio API)
// Layers tropical cicadas, swaying palm breeze, SW 104 St distant traffic, fountain & pool water,
// Miami sunshower rain, spatial bird calls, vehicle hum/horn, & 3 toggleable Vice City radio stations.

export const RADIO_STATIONS = [
  { id: 'flash', name: 'FLASH FM 84.5', genre: 'Vice City Synthwave', icon: '📼' },
  { id: 'kendall', name: 'RADIO KENDALL 305', genre: 'Miami Tropical Clave', icon: '🌴' },
  { id: 'ambient', name: 'PURE MIAMI SOUNDS', genre: 'Cicadas · Palms · Campus', icon: '🦜' },
];

export class MiamiAudioEngine {
  constructor() {
    this.ctx = null;
    this.indoors = false;
    this.master = null;
    this.muted = false;
    this.stationIdx = 0; // Starts on FLASH FM 84.5 (switchable with N key!)
    this.started = false;
    this.stepTimer = 0;
    this.beatStep = 0;

    // Continuous ambient gain nodes
    this.palmGain = null;
    this.cicadaGain = null;
    this.trafficGain = null;
    this.waterGain = null;
    this.rainGain = null;
    this.motorOsc = null;
    this.motorGain = null;
    this.radioGain = null;
  }

  ensureStarted() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.72;
    this.master.connect(this.ctx.destination);

    this.radioGain = this.ctx.createGain();
    this.radioGain.gain.value = 0.34;
    this.radioGain.connect(this.master);

    this._buildContinuousAmbience();
    this.started = true;
  }

  _createNoiseBuffer(seconds = 3) {
    const len = this.ctx.sampleRate * seconds;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.12) * 0.45;
    }
    return buf;
  }

  _buildContinuousAmbience() {
    const noiseBuf = this._createNoiseBuffer(3);

    // 1. Rustling Royal Palm Breeze
    const palmSrc = this.ctx.createBufferSource();
    palmSrc.buffer = noiseBuf;
    palmSrc.loop = true;
    const palmFilter = this.ctx.createBiquadFilter();
    palmFilter.type = 'bandpass';
    palmFilter.frequency.value = 680;
    palmFilter.Q.value = 1.4;
    this.palmGain = this.ctx.createGain();
    this.palmGain.gain.value = 0.08;
    palmSrc.connect(palmFilter).connect(this.palmGain).connect(this.master);
    palmSrc.start();

    // 2. Humid South Florida Cicadas & Tropical Crickets (pulsing high shimmer)
    const cicadaOsc = this.ctx.createOscillator();
    cicadaOsc.type = 'triangle';
    cicadaOsc.frequency.value = 4450;
    const cicadaLfo = this.ctx.createOscillator();
    cicadaLfo.frequency.value = 16.5;
    const cicadaLfoGain = this.ctx.createGain();
    cicadaLfoGain.gain.value = 180;
    cicadaLfo.connect(cicadaLfoGain).connect(cicadaOsc.frequency);

    const cicadaFilter = this.ctx.createBiquadFilter();
    cicadaFilter.type = 'bandpass';
    cicadaFilter.frequency.value = 4600;
    cicadaFilter.Q.value = 4.0;
    this.cicadaGain = this.ctx.createGain();
    this.cicadaGain.gain.value = 0.018;
    cicadaOsc.connect(cicadaFilter).connect(this.cicadaGain).connect(this.master);
    cicadaOsc.start();
    cicadaLfo.start();

    // 3. Distant SW 104 Street Miami Traffic Hum
    const trafficSrc = this.ctx.createBufferSource();
    trafficSrc.buffer = noiseBuf;
    trafficSrc.loop = true;
    const trafficFilter = this.ctx.createBiquadFilter();
    trafficFilter.type = 'lowpass';
    trafficFilter.frequency.value = 165;
    this.trafficGain = this.ctx.createGain();
    this.trafficGain.gain.value = 0.09;
    trafficSrc.connect(trafficFilter).connect(this.trafficGain).connect(this.master);
    trafficSrc.start();

    // 4. Spatial Fountain & Aquatic Center Water Trickle
    const waterSrc = this.ctx.createBufferSource();
    waterSrc.buffer = noiseBuf;
    waterSrc.loop = true;
    const waterFilter = this.ctx.createBiquadFilter();
    waterFilter.type = 'bandpass';
    waterFilter.frequency.value = 1850;
    waterFilter.Q.value = 2.2;
    this.waterGain = this.ctx.createGain();
    this.waterGain.gain.value = 0.0;
    waterSrc.connect(waterFilter).connect(this.waterGain).connect(this.master);
    waterSrc.start();

    // 5. Miami Sunshower Rain Curtain
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 950;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;
    rainSrc.connect(rainFilter).connect(this.rainGain).connect(this.master);
    rainSrc.start();

    // 6. Campus Golf Cart Electric Motor Hum
    this.motorOsc = this.ctx.createOscillator();
    this.motorOsc.type = 'sawtooth';
    this.motorOsc.frequency.value = 95;
    const motorFilter = this.ctx.createBiquadFilter();
    motorFilter.type = 'lowpass';
    motorFilter.frequency.value = 340;
    this.motorGain = this.ctx.createGain();
    this.motorGain.gain.value = 0.0;
    this.motorOsc.connect(motorFilter).connect(this.motorGain).connect(this.master);
    this.motorOsc.start();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
    return this.muted;
  }

  cycleStation() {
    this.stationIdx = (this.stationIdx + 1) % RADIO_STATIONS.length;
    this.beatStep = 0;
    return RADIO_STATIONS[this.stationIdx];
  }

  getStation() {
    return RADIO_STATIONS[this.stationIdx];
  }

  setVehicleHum(normSpeed) {
    if (!this.started || !this.motorGain) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1.3, normSpeed));
    this.motorGain.gain.setTargetAtTime(clamped > 0.02 ? 0.03 + clamped * 0.045 : 0, now, 0.08);
    this.motorOsc.frequency.setTargetAtTime(85 + clamped * 165, now, 0.08);
  }

  playHorn() {
    if (!this.started || this.muted) return;
    const now = this.ctx.currentTime;
    [440, 554].forEach((freq) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      o.connect(g).connect(this.master);
      o.start(now);
      o.stop(now + 0.25);
    });
  }

  playFootstep(surface) {
    if (!this.started || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = surface === 'grass' ? 'triangle' : 'sine';
    o.frequency.setValueAtTime(surface === 'grass' ? 92 : 145, now);
    o.frequency.exponentialRampToValueAtTime(42, now + 0.055);
    g.gain.setValueAtTime(surface === 'grass' ? 0.035 : 0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    o.connect(g).connect(this.master);
    o.start(now);
    o.stop(now + 0.065);
  }

  playPickup(kind) {
    if (!this.started || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = kind === 'cafecito' ? [523, 659, 784, 1046] : [440, 587, 880];
    notes.forEach((freq, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.11, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.22);
      o.connect(g).connect(this.master);
      o.start(now + i * 0.06);
      o.stop(now + i * 0.06 + 0.24);
    });
  }

  playBirdSpottedFanfare() {
    if (!this.started || this.muted) return;
    const now = this.ctx.currentTime;
    [587, 740, 880, 1175].forEach((freq, i) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.35);
      o.connect(g).connect(this.master);
      o.start(now + i * 0.08);
      o.stop(now + i * 0.08 + 0.38);
    });
  }

  playBirdCall(speciesId, volume = 0.6) {
    if (!this.started || this.muted || this.indoors) return;
    const now = this.ctx.currentTime;
    const v = Math.min(0.18, volume * 0.14);

    if (speciesId === 'muscovy') {
      // Soft breathy Muscovy duck quack/hiss
      [0, 0.16].forEach((t) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(290, now + t);
        o.frequency.exponentialRampToValueAtTime(195, now + t + 0.11);
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 720;
        g.gain.setValueAtTime(v, now + t);
        g.gain.exponentialRampToValueAtTime(0.001, now + t + 0.12);
        o.connect(f).connect(g).connect(this.master);
        o.start(now + t);
        o.stop(now + t + 0.13);
      });
    } else if (speciesId === 'parakeet') {
      // Rapid loud Miami green parakeet chatter!
      [0, 0.09, 0.19, 0.29].forEach((t, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(1750 + i * 160, now + t);
        o.frequency.exponentialRampToValueAtTime(1250, now + t + 0.065);
        g.gain.setValueAtTime(v * 0.55, now + t);
        g.gain.exponentialRampToValueAtTime(0.001, now + t + 0.07);
        o.connect(g).connect(this.master);
        o.start(now + t);
        o.stop(now + t + 0.075);
      });
    } else if (speciesId === 'gull') {
      // Classic coastal Miami gull cry!
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(1650, now);
      o.frequency.exponentialRampToValueAtTime(2200, now + 0.12);
      o.frequency.exponentialRampToValueAtTime(1150, now + 0.42);
      g.gain.setValueAtTime(v * 0.75, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      o.connect(g).connect(this.master);
      o.start(now);
      o.stop(now + 0.46);
    } else {
      // Melodic Mockingbird / Ibis / Heron chirp!
      const seq = speciesId === 'mockingbird' ? [2100, 2600, 1900, 2800] : [640, 520];
      seq.forEach((freq, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, now + i * 0.11);
        o.frequency.exponentialRampToValueAtTime(freq * 1.18, now + i * 0.11 + 0.08);
        g.gain.setValueAtTime(v * 0.7, now + i * 0.11);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.095);
        o.connect(g).connect(this.master);
        o.start(now + i * 0.11);
        o.stop(now + i * 0.11 + 0.1);
      });
    }
  }

  playCountdownBeep(go = false) {
    if (!this.started || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'square';
    o.frequency.value = go ? 880 : 440;
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (go ? 0.35 : 0.16));
    o.connect(g).connect(this.master);
    o.start(now);
    o.stop(now + (go ? 0.38 : 0.18));
  }

  playEventSound(kind, volume = 0.6) {
    if (!this.started || this.muted || this.indoors) return;
    const now = this.ctx.currentTime;
    const v = Math.min(0.16, volume * 0.14);
    if (kind === 'soccer') {
      // Crisp referee whistle trill!
      const o = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoG = this.ctx.createGain();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.value = 2850;
      lfo.frequency.value = 34;
      lfoG.gain.value = 120;
      lfo.connect(lfoG).connect(o.frequency);
      g.gain.setValueAtTime(v * 0.65, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      o.connect(g).connect(this.master);
      o.start(now); lfo.start(now);
      o.stop(now + 0.4); lfo.stop(now + 0.4);
    } else if (kind === 'festival') {
      // Upbeat celebratory brass/marimba chord burst!
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = freq;
        g.gain.setValueAtTime(v * 0.5, now + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.28);
        o.connect(g).connect(this.master);
        o.start(now + i * 0.055);
        o.stop(now + i * 0.055 + 0.3);
      });
    }
  }

  _playRadioNote(freq, dur, type = 'sawtooth', vol = 0.12, cutoff = 1800) {
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cutoff, now);
    f.frequency.exponentialRampToValueAtTime(Math.max(240, cutoff * 0.35), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(f).connect(g).connect(this.radioGain);
    o.start(now);
    o.stop(now + dur + 0.02);
  }

  _tickRadio() {
    const st = RADIO_STATIONS[this.stationIdx].id;
    if (st === 'ambient') return;

    const s = this.beatStep % 16;
    if (st === 'flash') {
      // FLASH FM 84.5 — Lush Vice City 80s Synthwave! (Am - F - C - G)
      const bassRoots = [110, 110, 87.31, 87.31, 130.81, 130.81, 98.0, 98.0];
      const bar = Math.floor(this.beatStep / 8) % 4;
      const bassFreq = bassRoots[bar * 2];
      // Driving 8th-note synthwave bassline
      this._playRadioNote(s % 2 === 0 ? bassFreq : bassFreq * 2, 0.16, 'sawtooth', 0.11, 750);

      // Shimmering Vice City synth arpeggio
      const arpChords = [
        [440, 523.25, 659.25, 880],
        [349.23, 440, 523.25, 698.46],
        [523.25, 659.25, 783.99, 1046.5],
        [392.0, 493.88, 587.33, 783.99],
      ];
      const arpNote = arpChords[bar][s % 4];
      this._playRadioNote(arpNote, 0.18, 'triangle', 0.08, 2800);

      // Punchy 80s kick on 0, 4, 8, 12
      if (s % 4 === 0) {
        const now = this.ctx.currentTime;
        const ko = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        ko.frequency.setValueAtTime(135, now);
        ko.frequency.exponentialRampToValueAtTime(40, now + 0.12);
        kg.gain.setValueAtTime(0.18, now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        ko.connect(kg).connect(this.radioGain);
        ko.start(now);
        ko.stop(now + 0.15);
      }
    } else if (st === 'kendall') {
      // RADIO KENDALL 305 — Sunny Miami Marimba & Cuban Clave!
      const marimba = [523.25, 0, 659.25, 783.99, 0, 659.25, 880, 0, 783.99, 0, 659.25, 587.33, 523.25, 0, 587.33, 659.25];
      const note = marimba[s];
      if (note > 0) {
        this._playRadioNote(note, 0.16, 'sine', 0.14, 3200);
      }
      // Son Clave hits (3-2 pattern)
      if ([0, 3, 6, 10, 12].includes(s)) {
        this._playRadioNote(1480, 0.035, 'triangle', 0.07, 4000);
      }
      // Warm tropical tumbao bass
      if ([0, 6, 8, 14].includes(s)) {
        const b = s < 8 ? 130.81 : 98.0;
        this._playRadioNote(b, 0.24, 'triangle', 0.14, 520);
      }
    }
    this.beatStep++;
  }

  playAcousticJamChord(chordIdx = 0, vol = 0.08) {
    if (!this.started || this.muted || this.indoors) return;
    // Warm nylon-string acoustic / Rhodes campus jazz chords for Building M outdoor music practice!
    const chords = [
      [220.0, 261.63, 329.63, 392.0],   // Am7
      [174.61, 220.0, 261.63, 329.63],  // Fmaj7
      [146.83, 174.61, 220.0, 261.63],  // Dm7
      [196.0, 246.94, 293.66, 349.23],  // G7
    ];
    const notes = chords[chordIdx % chords.length];
    const now = this.ctx.currentTime;
    notes.forEach((freq, i) => {
      const o = this.ctx.createOscillator();
      const f = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      o.type = i === 0 ? 'triangle' : 'sine';
      o.frequency.value = freq;
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1400, now + i * 0.045);
      f.frequency.exponentialRampToValueAtTime(420, now + 1.35);
      const t0 = now + i * 0.045;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol * (i === 0 ? 0.65 : 0.45), t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.4);
      o.connect(f).connect(g).connect(this.master);
      o.start(t0);
      o.stop(t0 + 1.45);
    });
  }

  // Authentic Gibson Center indoor basketball audio (hollow hardwood bounce, rim clank, sneaker squeak & swish cheer!)
  playBasketballBounce(vol = 0.22, isRim = false) {
    if (!this.started || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isRim ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isRim ? 420 : 148, now);
    osc.frequency.exponentialRampToValueAtTime(isRim ? 165 : 64, now + (isRim ? 0.14 : 0.095));
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol * 0.48, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, now + (isRim ? 0.18 : 0.12));
    osc.connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playSneakerSqueak(vol = 0.14) {
    if (!this.started || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const base = 2450 + Math.random() * 650;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.78, now + 0.085);
    bp.type = 'bandpass';
    bp.frequency.value = base;
    bp.Q.value = 14;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol * 0.18, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.09);
    osc.connect(bp).connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playBasketballSwish(sharksScored = true) {
    if (!this.started || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Crisp braided net swish
    const swish = this.ctx.createBufferSource();
    swish.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(3400, now);
    f.frequency.exponentialRampToValueAtTime(1400, now + 0.22);
    f.Q.value = 2.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    swish.connect(f).connect(g).connect(this.master);
    swish.start(now);
    swish.stop(now + 0.26);

    // Warm bleacher crowd cheer burst when MDC Sharks sink a bucket!
    if (sharksScored) {
      const cheer = this.ctx.createBufferSource();
      cheer.buffer = this.noiseBuffer;
      const cf = this.ctx.createBiquadFilter();
      cf.type = 'bandpass';
      cf.frequency.value = 980;
      cf.Q.value = 1.4;
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now + 0.06);
      cg.gain.linearRampToValueAtTime(0.12, now + 0.35);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
      cheer.connect(cf).connect(cg).connect(this.master);
      cheer.start(now + 0.05);
      cheer.stop(now + 1.6);
    }
  }

  playWaterSplash(intensity = 1.0) {
    if (!this.started || this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const amt = Math.max(0.45, Math.min(1.85, intensity));
    // 1. Deep resonant underwater plunge thump
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160 - amt * 20, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.28 + amt * 0.08);
    og.gain.setValueAtTime(0.001, now);
    og.gain.linearRampToValueAtTime(Math.min(0.32, 0.18 * amt), now + 0.02);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.34 + amt * 0.08);
    osc.connect(og).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.45);
    // 2. Turbulent filtered white-noise water splash burst
    const dur = 0.55 + amt * 0.4;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1050, now);
    f.frequency.exponentialRampToValueAtTime(290, now + dur);
    f.Q.value = 0.85;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(Math.min(0.44, 0.24 * amt), now + 0.035);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(now);
    src.stop(now + dur + 0.05);
  }

  playPickleballHit(power = 1.0) {
    if (!this.started || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const p = Math.max(0.5, Math.min(1.6, power));
    // Signature crisp hollow-plastic pickleball paddle "TOK!" (two tight resonant wood/poly pops!)
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640 + p * 220, now);
    osc.frequency.exponentialRampToValueAtTime(240 + p * 40, now + 0.055);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(Math.min(0.32, 0.18 * p), now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.068);
    osc.connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.08);
    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850 + p * 450;
      bp.Q.value = 3.2;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.16 * p, now + 0.004);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
      n.connect(bp).connect(ng).connect(this.master);
      n.start(now);
      n.stop(now + 0.05);
    }
  }

  playPickleballBounce() {
    if (!this.started || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.038);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  update(dt, elapsed, playerPos2D, weatherId, indoors = false, nightFactor = 0) {
    this.indoors = Boolean(indoors);
    if (!this.started || this.muted) return;

    const now = this.ctx.currentTime;
    // Modulate palm breeze gently (silenced indoors!)
    const breeze = indoors ? 0.0 : (0.06 + Math.sin(elapsed * 0.45) * 0.03 + (weatherId === 'sunshower' ? 0.06 : weatherId === 'cold_front' ? 0.035 : 0));
    this.palmGain.gain.setTargetAtTime(breeze, now, 0.2);

    // Cicadas & evening tree frogs louder in warm midday/evening & near Environmental Center (quiet in Cold Front, silenced indoors!)
    const ecoBoost = playerPos2D.x < 650 && playerPos2D.y < 850 ? 1.8 : 1.0;
    const cicadaBase = weatherId === 'cold_front' ? 0.001 : weatherId === 'sunshower' ? 0.005 : (nightFactor > 0.55 ? 0.028 : 0.02);
    this.cicadaGain.gain.setTargetAtTime(indoors ? 0.0 : cicadaBase * ecoBoost, now, 0.25);

    // SW 104 St traffic hum louder near south boundary (faintly muffled indoors)
    const southProx = Math.max(0, Math.min(1, (playerPos2D.y - 1200) / 650));
    this.trafficGain.gain.setTargetAtTime(indoors ? 0.008 : (0.045 + southProx * 0.11), now, 0.2);

    // Water trickle near Building 9 East Fountain, Aquatic Center Pool, or Lakes (silenced indoors!)
    const nearWater = !indoors && (
      (Math.hypot(playerPos2D.x - 1790, playerPos2D.y - 1080) < 150) ||
      (Math.hypot(playerPos2D.x - 1422, playerPos2D.y - 980) < 160) ||
      (playerPos2D.y > 1560 && playerPos2D.x > 980 && playerPos2D.x < 1940) ||
      (playerPos2D.x < 420 && playerPos2D.y < 640)
    );
    this.waterGain.gain.setTargetAtTime(nearWater ? 0.075 : 0.0, now, 0.25);

    // Rain curtain in Miami Sunshower mode (softly muffled indoors)
    this.rainGain.gain.setTargetAtTime(weatherId === 'sunshower' ? (indoors ? 0.024 : 0.14) : 0.0, now, 0.25);

    // Step Vice City Radio sequencer (116 BPM -> 16th note ≈ 0.129s)
    this.stepTimer += dt;
    const stepLen = RADIO_STATIONS[this.stationIdx].id === 'kendall' ? 0.145 : 0.132;
    if (this.stepTimer >= stepLen) {
      this.stepTimer -= stepLen;
      this._tickRadio();
    }
  }
}
