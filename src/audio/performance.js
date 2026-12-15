// Keep both backing tracks running on the song clock. Between cues the band
// belongs to the most recent hit, rest or shared part. A quiet beat always
// survives so a player can find the next entrance without a restart.
export class PerformanceMix {
    ctx;
    origin;
    harmony;
    rhythm;
    covered = new Set();
    times;
    grace;
    constructor(ctx, origin, start, notes, latency, music) {
        this.ctx = ctx;
        this.origin = origin;
        this.harmony = ctx.createGain();
        this.rhythm = ctx.createGain();
        this.harmony.connect(music);
        this.rhythm.connect(music);
        this.times = notes.map(n => n.time);
        // Never run into the next eighth note even on high-latency devices.
        this.grace = Math.min(.105, latency + .045);
        for (const n of notes)
            if (n.hit || n.removed)
                this.covered.add(n.time);
        this.schedule(start, true);
    }
    include(notes) {
        let changed = false;
        for (const n of notes) {
            if (!this.covered.has(n.time)) {
                this.covered.add(n.time);
                changed = true;
            }
        }
        if (changed)
            this.schedule(this.ctx.currentTime, false);
    }
    schedule(now, initial) {
        // Unplayed notes leave a little time for the device to report the tap.
        // Rebuild only future transitions. Holding a run of hits causes no dips.
        let open = true;
        const changes = [];
        for (const time of this.times) {
            const played = this.covered.has(time);
            const at = this.origin + time + (played ? 0 : this.grace);
            if (at <= now)
                open = played;
            else if (played !== (changes.at(-1)?.open ?? open))
                changes.push({ at, open: played });
        }
        for (const [gain, floor] of [[this.harmony.gain, 0], [this.rhythm.gain, .18]]) {
            if (initial)
                gain.setValueAtTime(open ? 1 : floor, now);
            else {
                gain.cancelScheduledValues(now);
                gain.setTargetAtTime(open ? 1 : floor, now, open ? .004 : .021);
            }
            for (const step of changes)
                gain.setTargetAtTime(step.open ? 1 : floor, step.at, step.open ? .004 : .021);
        }
    }
    stop() {
        this.harmony.disconnect();
        this.rhythm.disconnect();
    }
}
