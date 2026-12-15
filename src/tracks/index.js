import { charts } from './charts.js';
export const tracks = [
    { id: 'breeze', name: '微風同行', title: 'BREEZE', level: '簡單', window: .32, travel: 2.1 },
    { id: 'city', name: '城市日常', title: 'CITY LIFE', level: '普通', window: .23, travel: 1.75 },
    { id: 'move', name: '勇敢向前', title: 'MOVE ON', level: '挑戰', window: .17, travel: 1.48 }
];
export const bpm = (id) => charts[id].bpm;
export const lanes = [
    { label: '照顧家人', icon: 'family', tasks: ['陪伴', '覆診', '照顧'] },
    { label: '日常事務', icon: 'bag', tasks: ['煮飯', '買餸', '工作'] },
    { label: '照顧自己', icon: 'leaf', tasks: ['聽歌', '散步', '休息'] }
];
export function chart(id) {
    const counts = [0, 0, 0];
    return charts[id].events.map(([tick, lane, midi, start, frames]) => ({
        time: tick * 15 / bpm(id), lane, midi, clip: start / 32000, length: frames / 32000, task: lanes[lane].tasks[counts[lane]++ % 3],
        hit: false, removed: false
    }));
}
