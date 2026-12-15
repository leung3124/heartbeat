export const musicians = [
    { name: '暖心結他手', image: 'guitar', line: '結他輕輕伴奏，留一點空間給彼此。' },
    { name: '和音鍵琴手', image: 'keys', line: '不同的琴鍵一起響起，就像身邊的人一起分擔。' },
    { name: '律動鼓手', image: 'drums', line: '鼓聲有強有弱，停一拍也是音樂的一部分。' }
];
export function result(notes) {
    const hits = notes.filter(n => n.hit).length;
    const relieved = notes.filter(n => n.removed && !n.hit).length;
    const total = notes.length;
    const points = total ? Math.round(100 * (hits + relieved) / total) : 0;
    const musician = musicians[points < 34 ? 0 : points < 67 ? 1 : 2];
    return { points, hits, relieved, total, musician };
}
