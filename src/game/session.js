import { workload } from './workload.js';
import { roundChart, roundTime, originalLength } from '../tracks/arrangement.js';
import { result } from './score.js';
export const unlockAt = (seconds) => Math.round(seconds / 3);
export class Session {
    track;
    notes;
    shared = new Set();
    seconds;
    unlock;
    get score() { return result(this.notes); }
    constructor(track, seconds = originalLength) {
        this.track = track;
        this.seconds = roundTime(seconds);
        this.unlock = unlockAt(this.seconds);
        this.notes = roundChart(track.id, this.seconds);
    }
    tap(lane, t) {
        if (t < 0 || t >= this.seconds)
            return;
        let note;
        let best = this.track.window + 1e-8;
        for (const n of this.notes) {
            if (n.time > t + best)
                break;
            if (n.lane !== lane || n.hit || n.removed)
                continue;
            const distance = Math.abs(n.time - t);
            if (distance <= best && (!note || distance < best)) {
                note = n;
                best = distance;
            }
        }
        if (note)
            note.hit = true;
        return note;
    }
    load(t) {
        let tasks = 0;
        for (const n of this.notes) {
            if (n.time > t)
                break;
            if (n.lane !== 2 && !n.removed)
                tasks++;
        }
        const scale = originalLength / this.seconds;
        return workload(t * scale, tasks * scale, this.shared.size > 0);
    }
    canShare(note, t) {
        // Leave cues already in the player's timing window in their hands.
        return note.lane !== 2 && !note.hit && !note.removed && note.time > t + this.track.window;
    }
    available(t) {
        return !this.shared.size && t >= this.unlock && t < this.seconds
            && this.notes.some(n => this.canShare(n, t));
    }
    share(t) {
        if (!this.available(t))
            return 0;
        const duties = this.notes.filter(n => this.canShare(n, t));
        for (const [i, note] of duties.entries()) {
            if (i % 2)
                continue;
            note.removed = true;
            this.shared.add(note);
        }
        return this.shared.size;
    }
    get reflection() {
        if (this.shared.size)
            return '有人一起分擔，你也有空間喘口氣，照顧自己。';
        return '照顧別人，也可以留點時間給自己，請身邊的人分擔。';
    }
}
