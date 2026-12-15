import { workload } from './workload.js';
import { roundChart, roundTime, originalLength } from '../tracks/arrangement.js';
import { result } from './score.js';
export const unlockAt = (seconds) => ({ rest: Math.round(seconds / 3), share: Math.round(seconds / 2) });
export class Session {
    track;
    notes;
    shared = new Set();
    seconds;
    unlock;
    restLength;
    get score() { return result(this.notes); }
    used = {};
    constructor(track, seconds = originalLength) {
        this.track = track;
        this.seconds = roundTime(seconds);
        this.unlock = unlockAt(this.seconds);
        this.restLength = Math.min(5.5, this.seconds * .2);
        this.notes = roundChart(track.id, this.seconds);
    }
    tap(lane, t) {
        if (t < 0 || t >= this.seconds)
            return;
        const note = this.notes.filter(n => n.lane === lane && !n.hit && !n.removed &&
            Math.abs(n.time - t) <= this.track.window + 1e-8)
            .sort((a, b) => Math.abs(a.time - t) - Math.abs(b.time - t))[0];
        if (note)
            note.hit = true;
        return note;
    }
    load(t) {
        const tasks = this.notes.filter(n => n.lane !== 2 && !n.removed && n.time <= t).length;
        const scale = originalLength / this.seconds;
        return workload(t * scale, tasks * scale, Number(this.used.rest !== undefined), Number(this.used.share !== undefined));
    }
    available(action, t) {
        return this.used[action] === undefined && t >= this.unlock[action] && t < this.seconds
            && this.future(action, t).length > 0;
    }
    future(action, t) {
        return this.notes.filter(n => !n.hit && !n.removed && n.time > t + .12 &&
            (action === 'rest' ? n.time < t + this.restLength : n.lane !== 2));
    }
    activate(action, t) {
        if (!this.available(action, t))
            return 0;
        this.used[action] = t;
        const candidates = this.future(action, t);
        const removed = candidates.filter((_, i) => action === 'rest' ? i % 3 !== 2 : i % 2 === 0);
        for (const note of removed) {
            note.removed = true;
            if (action === 'share')
                this.shared.add(note);
        }
        return removed.length;
    }
    get reflection() {
        if (this.used.rest && this.used.share)
            return '留點時間給自己，也有人一起分擔。';
        if (this.used.rest)
            return '你留了一點時間給自己。休息也是一種需要。';
        if (this.used.share)
            return '有人一起分擔，照顧的路上多了一份支持。';
        return '照顧別人，也可以留點時間給自己，請身邊的人分擔。';
    }
}
