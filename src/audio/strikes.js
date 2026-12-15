// Original short, velocity-shaped percussion. Render once before the first cue.
// The mallet follows the exact lead note from the score, including offbeats.
export function strikeSamples(rate, lane, midi, song) {
    const tone = 440 * 2 ** ((midi - 69) / 12);
    const speed = song === 'move' ? 1.22 : song === 'city' ? 1.1 : 1;
    const data = new Float32Array(Math.ceil(.24 * rate / speed));
    let seed = 391 + lane, noise = 0, peak = 0;
    const wave = (cycles) => Math.sin(2 * Math.PI * cycles);
    const decay = Math.exp;
    for (let i = 0; i < data.length; i++) {
        const t = i / rate, x = t * speed;
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const white = seed / 2147483648 - 1;
        const edge = white - noise;
        noise += .46 * edge;
        const snap = (.55 * edge + .45 * wave(1680 * x)) * decay(-260 * x);
        const f = tone * t;
        const wood = (wave(f) + .42 * wave(2.003 * f) * decay(-28 * x) + .24 * wave(3.94 * f) * decay(-60 * x)) * decay(-19 * x);
        let body;
        if (lane === 0) {
            // Hand drum with a falling pitch and an audible midrange on small speakers.
            const p = 117 * x + .96 * (1 - decay(-115 * x));
            body = (wave(p) + .51 * wave(2.07 * p) + .25 * wave(3.2 * p)) * decay(-24 * x) + .48 * wood + .78 * snap;
        }
        else if (lane === 1) {
            // Staggered palm contacts, damped snare and ringing shell.
            const palms = decay(-70 * x) + (x > .009 ? .83 * decay(-84 * (x - .009)) : 0) + (x > .018 ? .65 * decay(-47 * (x - .018)) : 0);
            body = 1.65 * noise * palms + .65 * wave(208 * x + .21 * (1 - decay(-120 * x))) * decay(-37 * x) + .55 * wood + .52 * snap;
        }
        else {
            // Bright struck bars with a light shaker tail.
            body = wood + .42 * wave(3.02 * f) * decay(-36 * x) + .38 * edge * decay(-44 * x) + .66 * snap;
        }
        const value = Math.tanh(body * 1.3) * Math.min(1, x / .00065, (.24 - x) / .03);
        data[i] = value;
        peak = Math.max(peak, Math.abs(value));
    }
    for (let i = 0; i < data.length; i++)
        data[i] *= .52 / peak;
    return data;
}
// A short electric-key answer. The octave tine, beating partials and
// damped hammer give the partner a separate voice even on mono speakers.
export function partnerSamples(rate, midi) {
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const data = new Float32Array(Math.ceil(rate * .44));
    for (let i = 0; i < data.length; i++) {
        const t = i / rate, phase = 2 * Math.PI * frequency * t;
        const hammer = Math.sin(phase * 3.91) * Math.exp(-62 * t);
        const tine = Math.sin(phase * 2 + .8 * hammer) + .35 * Math.sin(phase * 2.009);
        const body = .7 * Math.sin(phase) + .25 * Math.sin(phase * 3.005) * Math.exp(-16 * t);
        const attack = Math.min(1, t / .002), release = Math.min(1, (.44 - t) / .065);
        data[i] = .19 * (body + .85 * tine + .6 * hammer) * attack * release * Math.exp(-7.5 * t);
    }
    return data;
}
export class StrikeKit {
    ctx;
    keys = new Map();
    partner(midi) {
        const cached = this.keys.get(midi);
        if (cached)
            return cached;
        const data = partnerSamples(this.ctx.sampleRate, midi);
        const buffer = this.ctx.createBuffer(1, data.length, this.ctx.sampleRate);
        buffer.getChannelData(0).set(data);
        this.keys.set(midi, buffer);
        return buffer;
    }
    sounds = new Map();
    active = new Set();
    constructor(ctx) {
        this.ctx = ctx;
    }
    prepare(song, lane, midi) {
        const key = song + '-' + lane + '-' + midi;
        if (this.sounds.has(key))
            return;
        const data = strikeSamples(this.ctx.sampleRate, lane, midi, song);
        const buffer = this.ctx.createBuffer(1, data.length, this.ctx.sampleRate);
        buffer.getChannelData(0).set(data);
        this.sounds.set(key, buffer);
    }
    play(song, lane, midi, out, level) {
        const ctx = this.ctx, now = ctx.currentTime;
        const buffer = this.sounds.get(song + '-' + lane + '-' + midi);
        if (!buffer || ctx.state !== 'running')
            return;
        // Limit simultaneous hits, including rapid multi-touch across adjacent lanes.
        this.stop();
        const node = ctx.createBufferSource();
        node.buffer = buffer;
        const gain = ctx.createGain();
        gain.gain.value = level;
        node.connect(gain);
        gain.connect(out);
        this.active.add(node);
        node.onended = () => { node.disconnect(); this.active.delete(node); };
        node.start(now);
    }
    stop() {
        for (const node of this.active) {
            node.stop();
            node.disconnect();
        }
        this.active.clear();
    }
}
