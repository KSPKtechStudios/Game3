// Äänitehosteet syntetisoidaan Web Audiolla. Taustahumina (assets/audio/humina.mp3) ja valikon äänet
// (käyttäjän nauhoittamat, kohinaiset hiljaiset osat leikattu pois, ks. LOKI v0.30.12) on upotettu pakettiin.
import huminaMp3 from '../assets/audio/humina.mp3';
import napsWav from '../assets/audio/valikko_naps.wav';
import klikkausWav from '../assets/audio/valikko_klikkaus.wav';   // käyttäjän valitsema "Soft plastic click 4" (v0.30.24)
import asetusWav from '../assets/audio/asetus.wav';   // lesiakower / Pixabay, "Minimalist Button Hover" (399749)
import saavutusMp3 from '../assets/audio/saavutus.mp3';   // käyttäjän antama saavutusääni
import musiikkiMp3 from '../assets/audio/valikko_musiikki.mp3';
import reppuAukiMp3 from '../assets/audio/reppu_auki.mp3';     // käyttäjän antama pussiääni: alun hiljainen rapina
import reppuKiinniMp3 from '../assets/audio/reppu_kiinni.mp3';
import valmRasahdusMp3 from '../assets/audio/valmistus_rasahdus.mp3';   // käyttäjän antamat valmistusäänet (2 s), soivat päällekkäin
import valmSahaMp3 from '../assets/audio/valmistus_saha.mp3'; // ja lopun vetoketju (leikattu kahtia, v0.36.0)

// Valikon äänitasot (master 0.5 päälle). Musiikki noin -35 dBFS RMS (huiput -25), painalluksen huippu noin -16 dBFS.
// Hover on vieno (huippu noin -25 dBFS), koska se toistuu hiirtä liikutellessa. Ks. LOKI v0.30.15-16.
export const MENU_VOL = { music: 0.35, hover: 0.07, press: 0.24, setting: 0.45, bagOpen: 0.67, bagClose: 0.42, craft: 0.2 };   // valmistus: lähteiden huiput -10/-11 dBFS -> noin -24 dBFS   // reppu: huiput n. -26 / -22 dBFS
export class Sfx {
  constructor() { this.ctx = null; this.muted = false; this.ACH_VOL = 0.45; }

  // world = false: vain äänikonteksti valikon ääniä varten; maailman äänet (tuuli, humina, sade) käynnistyvät
  // vasta pelin alkaessa.
  init(world = true) {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch { return; }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      // Maailman äänien väylä: alipäästösuodin + vaimennus. Kun jokin käyttöliittymä on auki (reppu, tulevaisuudessa
      // arkku, työpöytä…), maailma kuuluu kuin seinän takaa. Käyttöliittymän omat äänet menevät suoraan masteriin.
      this.worldF = this.ctx.createBiquadFilter(); this.worldF.type = 'lowpass'; this.worldF.frequency.value = 20000; this.worldF.Q.value = 0.6;
      this.worldG = this.ctx.createGain(); this.worldG.gain.value = 1;
      this.worldF.connect(this.worldG); this.worldG.connect(this.master);
      this.out = this.worldF; this.muffled = false;
      this.ui = {};
      for (const [k, bin] of [['naps', napsWav], ['klikkaus', klikkausWav], ['asetus', asetusWav], ['saavutus', saavutusMp3], ['reppuAuki', reppuAukiMp3], ['reppuKiinni', reppuKiinniMp3], ['valmRasahdus', valmRasahdusMp3], ['valmSaha', valmSahaMp3]]) {
        this.ui[k] = this.ctx.decodeAudioData(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)).catch(() => null);
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (world && !this.worldOn) { this.worldOn = true; this.startWorld(); }
  }

  // Käyttöliittymän ääni: naps (hiiri painikkeen päälle, selaus), klikkaus (painallus), asetus (asetuksen muutos)
  // tai saavutus
  uiSound(name, vol) {
    if (!this.ctx || !this.ui[name]) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.ui[name].then((buf) => {
      if (!buf || this.ctx.state !== 'running') return;
      const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
      src.buffer = buf; g.gain.value = vol;
      src.connect(g); g.connect(this.master); src.start();
    });
  }

  // Valikkomusiikki: soitetaan audio-elementistä (suoratoisto: koko kappaleen purku veisi ~70 Mt muistia),
  // ohjataan äänikontekstin kautta, jotta äänenvoimakkuus ja mykistys toimivat kaikilla laitteilla.
  menuMusic(on) {
    if (on) {
      if (!this.ctx || this.musOn) return;
      if (!this.musEl) {
        this.musEl = new Audio(URL.createObjectURL(new Blob([musiikkiMp3], { type: 'audio/mpeg' })));
        this.musEl.loop = true;
        this.musGain = this.ctx.createGain(); this.musGain.gain.value = 0;
        try { this.ctx.createMediaElementSource(this.musEl).connect(this.musGain); } catch { return; }
        this.musGain.connect(this.master);
      }
      this.musOn = true;
      clearTimeout(this.musStop);
      this.musEl.play().catch(() => { this.musOn = false; });
      this.ramp(this.musGain, MENU_VOL.music, 2.5);
    } else {
      if (!this.musEl || !this.musOn) return;
      this.musOn = false;
      this.ramp(this.musGain, 0, 1.5);
      clearTimeout(this.musStop);
      this.musStop = setTimeout(() => { if (!this.musOn) this.musEl.pause(); }, 1700);
    }
  }
  ramp(gain, v, sec) {
    const t = this.ctx.currentTime, g = gain.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + sec);
  }

  startWorld() {
    const len = this.ctx.sampleRate * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.startWind();
    this.startAmbience();
    // Sade: suodatettu kohina, voimakkuus säätilan mukaan
    const rs = this.ctx.createBufferSource(); rs.buffer = this.noiseBuf; rs.loop = true;
    const rf = this.ctx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 2400; rf.Q.value = 0.4;
    this.rainGain = this.ctx.createGain(); this.rainGain.gain.value = 0;
    rs.connect(rf); rf.connect(this.rainGain); this.rainGain.connect(this.worldF); rs.start();
  }

  setRain(level) {
    if (!this.ctx || !this.rainGain) return;
    this.rainGain.gain.setTargetAtTime(level * 0.12, this.ctx.currentTime, 1.0);
  }

  // Metsän humina: saumaton silmukka, voimakkuutta ohjaa peli (metsän tiheys, puuskat)
  startAmbience() {
    this.ambGain = this.ctx.createGain();
    this.ambGain.gain.value = 0;
    this.ambGain.connect(this.worldF);
    const buf = huminaMp3.buffer.slice(huminaMp3.byteOffset, huminaMp3.byteOffset + huminaMp3.byteLength);
    this.ctx.decodeAudioData(buf).then((audio) => {
      const src = this.ctx.createBufferSource();
      src.buffer = audio; src.loop = true;
      src.connect(this.ambGain);
      src.start(0, Math.random() * audio.duration);
    }).catch(() => { /* ei ääntä, peli toimii silti */ });
  }

  // level 0..1 humina, gust 0..1 synteettinen tuulikohina
  setWind(level, gust) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.ambGain) this.ambGain.gain.setTargetAtTime(level, t, 1.2);
    if (this.windGain) this.windGain.gain.setTargetAtTime(0.03 + gust * 0.06, t, 0.8);
  }

  // Sumennus päälle/pois (pehmeä liuku). Kutsutaan joka ruutu; tekee jotain vain tilan vaihtuessa.
  setMuffle(on) {
    if (!this.ctx || on === this.muffled) return;
    this.muffled = on;
    const t = this.ctx.currentTime;
    this.worldF.frequency.cancelScheduledValues(t); this.worldG.gain.cancelScheduledValues(t);
    this.worldF.frequency.setTargetAtTime(on ? 520 : 20000, t, on ? 0.09 : 0.18);
    this.worldG.gain.setTargetAtTime(on ? 0.55 : 1, t, on ? 0.09 : 0.18);
  }
  // fn:n soittamat äänet ohittavat maailman väylän (käyttöliittymän naksut, valmistuksen ääni)
  asUi(fn) {
    if (!this.ctx) return;
    const o = this.out; this.out = this.master;
    try { fn(); } finally { this.out = o; }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  noise(dur, freq, q, vol, type = 'bandpass', delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.out);
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }

  tone(freq, dur, type, vol, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.out);
    o.start(t); o.stop(t + dur + 0.05);
  }

  startWind() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf; src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 380;
    const g = this.ctx.createGain(); g.gain.value = 0.05;
    this.windGain = g;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.08;
    const lg = this.ctx.createGain(); lg.gain.value = 0.035;
    lfo.connect(lg); lg.connect(g.gain);
    src.connect(f); f.connect(g); g.connect(this.worldF);
    src.start(); lfo.start();
  }

  swish() { this.noise(0.15, 1800, 0.8, 0.12, 'bandpass'); }
  chop() { this.noise(0.12, 900, 1.2, 0.7); this.tone(140, 0.08, 'square', 0.12); }
  stone() { this.noise(0.09, 2600, 2, 0.6); this.tone(900, 0.05, 'square', 0.06); }
  fell() { this.noise(0.9, 300, 0.7, 0.6, 'lowpass'); this.tone(90, 0.6, 'triangle', 0.25, 40); }
  hit() { this.tone(220, 0.15, 'sawtooth', 0.22, 70); this.noise(0.1, 700, 1, 0.4); }
  splat() { this.noise(0.5, 320, 0.6, 1.1, 'lowpass'); this.noise(0.28, 1400, 1.2, 0.6, 'bandpass', 0.03); this.tone(62, 0.35, 'sine', 0.5, 28); this.noise(0.35, 700, 2.5, 0.35, 'bandpass', 0.12); }   // läts
  hurt() { this.tone(320, 0.22, 'square', 0.18, 110); }
  growl() { this.tone(75, 0.8, 'sawtooth', 0.14, 48); this.tone(110, 0.6, 'sawtooth', 0.06, 60, 0.1); }
  pick() { this.tone(660, 0.08, 'triangle', 0.25); this.tone(990, 0.1, 'triangle', 0.2, null, 0.07); }
  eat() { this.noise(0.08, 1200, 2, 0.3); this.noise(0.08, 1100, 2, 0.3, 'bandpass', 0.12); }
  fire() { this.noise(0.6, 500, 0.5, 0.5, 'lowpass'); this.tone(200, 0.4, 'triangle', 0.1, 400); }
  thunder() { this.noise(2.2, 160, 0.4, 1.2, 'lowpass'); this.noise(0.25, 2000, 0.5, 0.5, 'highpass'); }
  // Kanteleen näppäilyä: D-molli-pentatoniikka
  kantele(n = 6) {
    const notes = [293.7, 349.2, 392, 440, 523.3, 587.3, 698.5];
    for (let i = 0; i < n; i++) {
      const f = notes[(Math.random() * notes.length) | 0];
      this.tone(f, 1.4, 'triangle', 0.18, null, i * 0.17);
      this.tone(f * 2, 0.6, 'sine', 0.05, null, i * 0.17);
    }
  }
}
