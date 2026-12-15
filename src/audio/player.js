import { StrikeKit } from './strikes.js';
import { chart } from '../tracks/index.js';
import { originalLength, arrange } from '../tracks/arrangement.js';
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
    band;
    output;
    origin = 0;
    kit;
    music;
    latency = 0;
    muted = false;
    generation = 0;
    audioClock = false;
    onInterrupt = () => { };
    get time() {
        return (this.audioClock ? this.context.currentTime - this.latency : wall()) - this.origin;
    }
    get silent() { return !this.audioClock; }
    setMute(muted) {
        this.muted = muted;
        if (this.output)
            this.output.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, .012);
    }
    load(id, ctx) {
        if (!this.cache.has(id)) {
            const pair = Promise.all(['theme', 'band'].map(async (part) => {
                const response = await fetch(`./audio/${id}-${part}.wav`);
                if (!response.ok)
                    throw Error('Track missing');
                const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
                if (Math.abs(buffer.duration - originalLength) > .01)
                    throw Error('Incomplete track');
                return buffer;
            }));
            this.cache.set(id, pair);
            pair.catch(() => { if (this.cache.get(id) === pair)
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
        try {
            const { ctx, resume } = this.open();
            resume.catch(() => { });
            this.output = ctx.createGain();
            this.output.connect(ctx.destination);
            this.output.gain.value = this.muted ? 0 : 1;
            for (const [i, midi] of [67, 71, 74].entries())
                this.kit.prepare(id, i, midi);
        }
        catch {
            this.stop();
        }
    }
    strike(id, lane, midi) {
        if (!this.muted && this.output)
            this.kit?.play(id, lane, midi, this.output, this.music);
    }
    // Call directly from a trusted gesture, before any asynchronous UI work.
    async start(id, offset = 0, preview = false, restUntil = 0, seconds = originalLength) {
        this.stop();
        const ticket = this.generation;
        try {
            const { ctx, resume } = this.open();
            const [, buffers] = await within(Promise.all([resume, this.load(id, ctx)]), 6000);
            if (ticket !== this.generation)
                return false;
            if (ctx.state !== 'running')
                throw Error('Audio interrupted');
            this.output = ctx.createGain();
            this.output.connect(ctx.destination);
            if (!preview) {
                for (const n of chart(id))
                    this.kit.prepare(id, n.lane, n.midi);
            }
            this.music = ctx.createGain();
            this.music.gain.value = preview ? 1 : .82;
            this.music.connect(this.output);
            this.band = ctx.createGain();
            this.band.connect(this.music);
            const start = ctx.currentTime + .07;
            // Keep the judgement line on the audible beat when the device reports latency.
            this.latency = Math.min(.25, Math.max(0, ctx.outputLatency || 0));
            this.origin = start - offset;
            this.audioClock = true;
            const length = preview ? 10 : seconds - offset;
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
                buffers.forEach((buf, i) => {
                    const node = ctx.createBufferSource();
                    node.buffer = buf;
                    const destination = i ? this.band : this.music;
                    if (pieces.length > 1) {
                        // Local envelopes soften splice edges independently of mute and rest.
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
            if (restUntil > offset)
                this.rest(restUntil);
        }
        catch {
            if (ticket !== this.generation)
                return false;
            this.stop();
            this.origin = wall() - offset;
        }
        return true;
    }
    rest(until) {
        if (!this.band)
            return;
        const now = this.context.currentTime;
        const gain = this.band.gain;
        gain.setTargetAtTime(.065, now, .06);
        gain.setTargetAtTime(1, Math.max(now, this.origin + until), .16);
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
        this.music?.disconnect();
        this.music = undefined;
        this.output?.disconnect();
        this.band?.disconnect();
        this.output = this.band = undefined;
    }
}
