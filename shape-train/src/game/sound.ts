// Small sound helper: everything is synthesised, no audio files.
let ctx: AudioContext | null = null;
let on = true;

function ac(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const W = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const AC = W.AudioContext || W.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
        try { ctx = new AC(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType, peak: number, delay = 0) {
    const c = ac();
    if (!c || !on) return;
    const start = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(start);
    osc.stop(start + dur + 0.03);
}

export const sfx = {
    setEnabled(value: boolean) { on = value; },
    unlock() { ac(); },
    tap() { tone(520, 0.06, 'sine', 0.04); },
    place() { tone(660, 0.09, 'triangle', 0.07); tone(990, 0.12, 'triangle', 0.05, 0.05); },
    wrong() { tone(180, 0.16, 'sawtooth', 0.05); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.08, i * 0.1)); },
    lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'sine', 0.07, i * 0.12)); },
};
