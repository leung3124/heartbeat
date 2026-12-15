import { bpm, chart } from './index.js';
export const originalLength = 30;
export const minTime = 10, maxTime = 60;
export function roundTime(value) {
    return Number.isFinite(value) ? Math.min(maxTime, Math.max(minTime, Math.round(value))) : originalLength;
}
// The chart and both stems use exactly the same cut list. Replay complete beats
// from the middle phrase as needed and land on the original final chord.
export function arrange(id, seconds) {
    const total = roundTime(seconds);
    if (total === originalLength)
        return [{ at: 0, from: 0, length: originalLength }];
    const beat = 60 / bpm(id);
    const endingBeats = id === 'move' ? 4 : 2;
    const mainBeats = Math.round(originalLength / beat) - endingBeats;
    const endAtBeat = Math.ceil(total / beat - endingBeats - 1e-8);
    const pieces = [];
    let played = 0;
    while (played < endAtBeat) {
        const first = played === 0 ? 0 : 16;
        const count = Math.min(endAtBeat - played, mainBeats - first);
        pieces.push({ at: played * beat, from: first * beat, length: count * beat });
        played += count;
    }
    pieces.push({ at: played * beat, from: mainBeats * beat, length: total - played * beat });
    return pieces;
}
export function roundChart(id, seconds) {
    const original = chart(id);
    const notes = arrange(id, seconds).flatMap(({ at, from, length }) => original
        .filter(n => n.time >= from - 1e-7 && n.time < from + length - 1e-7)
        .map(n => ({ ...n, time: at + (n.time - from) })));
    // A new edit can put two cues too close together. Keep the downbeat.
    return notes.filter((n, i) => {
        const next = notes[i + 1];
        return !next || next.time - n.time >= (next.lane === n.lane ? .46 : .2);
    });
}
