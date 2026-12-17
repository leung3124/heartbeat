import { PerformanceMix } from './performance.js';
import { StrikeKit } from './strikes.js';
import { chart } from '../tracks/index.js';
import { originalLength, arrange, roundChart } from '../tracks/arrangement.js';
const wall = () => performance.now() / 1000;
function within(promise, ms) {
    let handle;
    return Promise.race([promise, new Promise((_, reject) => {
            handle = window.setTimeout(() => reject(Error('Audio timeout')), ms);
        })]).finally(() => clearTimeout(handle));
}
export class Player {
    context;
    cache = new Map();
    sources = [];
    output;
    ceiling;
    origin = 0;
    offset = 0;
    kit;
    music;
    mix;
    lead;
    end = 0;
    voices = new Set();
    latency = 0;
    muted = false;
    generation = 0;
    audioClock = false;
    onInterrupt = () => { };
    get time() {
        // The scheduled restart and hardware latency must never rewind the display.
        const time = (this.audioClock ? this.context.currentTime - this.latency : wall()) - this.origin;
        return Math.max(this.offset, time);
    }
    get silent() { return !this.audioClock; }
    setMute(muted) {
        this.muted = muted;
        if (this.output)
            this.output.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, .012);
    }
    load(id, ctx) {
        if (!this.cache.has(id)) {
            const stems = Promise.all(['theme', 'band', 'lead'].map(async (part) => {
                const response = await fetch(`./audio/${id}-${part}.wav`);
                if (!response.ok)
                    throw Error('Track missing');
                const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
                const last = chart(id).at(-1);
                const expected = part === 'lead' ? last.clip + last.length : originalLength;
                if (Math.abs(buffer.duration - expected) > .01)
                    throw Error('Incomplete track');
                return buffer;
            }));
            // A single decoded song can occupy tens of MB. Keep the current one for
            // replay and let the offline cache supply the rest on smaller devices.
            if (typeof navigator !== 'undefined' && (navigator.deviceMemory ?? 8) <= 4)
                this.cache.clear();
            this.cache.set(id, stems);
            stems.catch(() => { if (this.cache.get(id) === stems)
                this.cache.delete(id); });
        }
        return this.cache.get(id);
    }
    open() {
        const Factory = window.AudioContext || window.webkitAudioContext;
        if (!this.context || this.context.state === 'closed') {
            const context = new Factory({ latencyHint: 'interactive' });
            this.context = context;
            this.kit = new StrikeKit(context);
            context.onstatechange = () => {
                if (context.state !== 'running' && this.audioClock)
                    this.onInterrupt();
            };
        }
        const ctx = this.context;
        const resume = ctx.resume();
        // A one-frame buffer primes iOS while the gesture is still active.
        const prime = ctx.createBufferSource();
        prime.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
        prime.connect(ctx.destination);
        prime.start();
        return { ctx, resume };
    }
    practice(id) {
        this.stop();
        const ticket = this.generation;
        try {
            const { ctx, resume } = this.open();
            resume.catch(() => { });
            this.output = ctx.createGain();
            this.output.connect(ctx.destination);
            this.output.gain.value = this.muted ? 0 : 1;
            for (const n of chart(id).slice(0, 3))
                this.kit.prepare(id, n.lane, n.midi);
            this.end = Infinity;
            this.load(id, ctx).then(stems => {
                if (this.generation === ticket)
                    this.lead = stems[2];
            }).catch(() => { }); // Practice can still use the three short tactile accents.
        }
        catch {
            this.stop();
        }
    }
    // A late tap joins the written note in progress instead of shifting the
    // melody late. The contact accent remains immediate even on early inputs.
    strike(id, n, practice = false) {
        if (!this.output)
            return;
        if (!practice)
            this.mix?.include([n]);
        if (this.muted)
            return;
        this.kit?.play(id, n.lane, n.midi, this.output, this.lead?.duration ? .27 : 1);
        this.voice(n, practice ? this.context.currentTime : this.origin + n.time, 1);
    }
    accompany(notes, offset) {
        const pending = Array.from(notes).filter(n => n.time >= offset);
        this.mix?.include(pending);
        for (const n of pending) {
            const at = this.origin + n.time;
            this.voice(n, at, n.hit ? 1 : .72);
            // A resumed early player hit still belongs to the player.
            if (!n.hit && this.kit && this.output) {
                this.playClip(this.kit.partner(n.midi), at, 0, .44, 1);
            }
        }
    }
    voice(n, at, level) {
        if (this.lead)
            this.playClip(this.lead, at, n.clip, n.length, level);
    }
    playClip(buffer, at, clip, duration, level) {
        const ctx = this.context;
        if (!ctx || !this.output)
            return;
        const when = Math.max(at, ctx.currentTime);
        const elapsed = when - at;
        const length = Math.min(this.end - when, duration - elapsed);
        if (length < .005)
            return;
        const node = ctx.createBufferSource();
        node.buffer = buffer;
        const volume = ctx.createGain();
        const gain = volume.gain;
        gain.setValueAtTime(elapsed > .001 ? 0 : level, when);
        if (elapsed > .001)
            gain.linearRampToValueAtTime(level, when + Math.min(.004, length * .2));
        gain.setValueAtTime(level, when + length - Math.min(.085, length * .4));
        gain.linearRampToValueAtTime(0, when + length);
        node.connect(volume);
        volume.connect(this.output);
        this.voices.add(node);
        node.onended = () => {
            this.voices.delete(node);
            node.disconnect();
            volume.disconnect();
        };
        node.start(when, clip + elapsed, length);
    }
    // Call directly from a trusted gesture, before any asynchronous UI work.
    async start(id, offset = 0, preview = false, seconds = originalLength, notes) {
        this.stop();
        this.offset = offset;
        const ticket = this.generation;
        try {
            const { ctx, resume } = this.open();
            const [, buffers] = await within(Promise.all([resume, this.load(id, ctx)]), 18000);
            if (ticket !== this.generation)
                return false;
            if (ctx.state !== 'running')
                throw Error('Audio interrupted');
            this.output = ctx.createGain();
            // Guard against overlapping early/late attacks. No compressor look-ahead.
            if (ctx.createWaveShaper) {
                const ceiling = this.ceiling = ctx.createWaveShaper();
                ceiling.curve = Float32Array.from({ length: 2049 }, (_, i) => {
                    const x = i / 1024 - 1;
                    if (Math.abs(x) <= .86)
                        return x;
                    return Math.sign(x) * (.86 + .13 * Math.tanh((Math.abs(x) - .86) / .13));
                });
                this.output.connect(ceiling);
                ceiling.connect(ctx.destination);
            }
            else
                this.output.connect(ctx.destination);
            if (!preview) {
                for (const n of chart(id)) {
                    this.kit.prepare(id, n.lane, n.midi);
                    if (n.lane !== 2)
                        this.kit.partner(n.midi);
                }
            }
            this.music = ctx.createGain();
            this.music.gain.value = .88;
            this.music.connect(this.output);
            const start = ctx.currentTime + .07;
            // Keep the judgement line on the audible beat when the device reports latency.
            this.latency = Math.min(.25, Math.max(0, ctx.outputLatency || 0));
            this.origin = start - offset;
            this.audioClock = true;
            if (!preview)
                this.mix = new PerformanceMix(ctx, this.origin, start, notes ?? roundChart(id, seconds), this.latency, this.music);
            const length = preview ? 10 : seconds - offset;
            this.lead = buffers[2];
            this.end = start + length;
            const gain = this.output.gain;
            gain.value = this.muted ? 0 : 1;
            if (preview || offset > 0) {
                gain.setValueAtTime(0, start);
                gain.linearRampToValueAtTime(this.muted ? 0 : 1, start + Math.min(.12, length / 2));
            }
            if (preview) {
                gain.setValueAtTime(this.muted ? 0 : 1, start + length - .5);
                gain.linearRampToValueAtTime(0, start + length);
            }
            const pieces = preview ? [{ at: offset, from: offset, length }] : arrange(id, seconds);
            for (const part of pieces) {
                const skip = Math.max(0, offset - part.at);
                const span = part.length - skip;
                if (span <= 1e-7)
                    continue;
                const when = start + Math.max(0, part.at - offset);
                buffers.slice(0, 2).forEach((buf, i) => {
                    const node = ctx.createBufferSource();
                    node.buffer = buf;
                    const destination = (i ? this.mix?.rhythm : this.mix?.harmony) ?? this.music;
                    if (pieces.length > 1) {
                        // Local envelopes soften splice edges independently of mute.
                        const envelope = ctx.createGain();
                        const level = envelope.gain;
                        level.setValueAtTime(0, when);
                        level.linearRampToValueAtTime(1, when + Math.min(.004, span / 4));
                        const fade = part === pieces[pieces.length - 1] ? .2 : .016;
                        level.setValueAtTime(1, when + span - Math.min(fade, span / 2));
                        level.linearRampToValueAtTime(0, when + span);
                        node.connect(envelope);
                        envelope.connect(destination);
                    }
                    else
                        node.connect(destination);
                    this.sources.push(node);
                    node.start(when, part.from + skip, span);
                });
            }
            if (preview) {
                for (const n of chart(id)) {
                    if (n.time >= offset && n.time < offset + length)
                        this.voice(n, this.origin + n.time, 1);
                }
            }
        }
        catch {
            if (ticket !== this.generation)
                return false;
            this.stop();
            this.origin = wall() - offset;
        }
        return true;
    }
    stop() {
        ++this.generation;
        this.audioClock = false;
        for (const node of this.sources) {
            node.stop();
            node.disconnect();
        }
        this.sources = [];
        this.kit?.stop();
        for (const node of this.voices) {
            node.stop();
            node.disconnect();
        }
        this.voices.clear();
        this.lead = undefined;
        this.mix?.stop();
        this.mix = undefined;
        this.music?.disconnect();
        this.music = undefined;
        this.ceiling?.disconnect();
        this.ceiling = undefined;
        this.output?.disconnect();
        this.output = undefined;
    }
}
