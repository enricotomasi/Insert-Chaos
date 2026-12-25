export type Effect = 'collect'|'jump'|'hit'|'score'|'transition';
const effects: Record<Effect, [number,number,number,OscillatorType]> = {
  collect:[480,970,.11,'square'], jump:[165,440,.17,'triangle'], hit:[225,48,.32,'sawtooth'],
  score:[640,780,.075,'triangle'], transition:[126,510,.36,'square']
};

export class AudioEffects {
  private audio?: AudioContext;
  enabled = true;

  unlock() {
    if (!this.enabled) return;
    try {
      const Context = window.AudioContext ?? (window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
      if (!Context) return;
      this.audio ??= new Context();
      if (this.audio.state !== 'running') void this.audio.resume().catch(()=>{});
    } catch { /* Audio availability varies by browser. */ }
  }

  play(name:Effect) {
    const audio = this.audio;
    if (!this.enabled || audio?.state !== 'running') return;
    const [start,end,duration,shape] = effects[name];
    const t = audio.currentTime;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(start,t);
    oscillator.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(.001,t);
    gain.gain.exponentialRampToValueAtTime(.07,t+.012);
    gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(t);
    oscillator.stop(t+duration);
    oscillator.onended = () => {oscillator.disconnect(); gain.disconnect();};
  }
}
