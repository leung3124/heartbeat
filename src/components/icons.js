const paths = {
    play: '<path d="M6 4.8Q6 2.7 8 3.8L20 11Q21.5 12 20 13L8 20.2Q6 21.3 6 19.2Z" stroke="none" fill="currentColor"/>',
    pause: '<path d="M8 5V19M16 5V19" stroke-width="4"/>',
    sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
    mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
    help: '<circle cx="12" cy="12" r="9.4"/><path d="M9.3 9a2.8 2.8 0 1 1 4.3 2.4Q12 12.2 12 14m0 3v.1"/>',
    time: '<circle cx="12" cy="12" r="9.4"/><path d="M12 6.5V12l3.6 2.1"/>',
    tick: '<path d="m5 12 4.5 4.5L19 7" stroke-width="3"/>',
    back: '<path d="m14 5-7 7 7 7"/>',
    next: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    replay: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7"/>',
    family: '<path d="M12 21 3.7 13A5.9 5.9 0 1 1 12 4.8 5.9 5.9 0 1 1 20.3 13Z"/><path d="M8 12h8m-4-4v8"/>',
    bag: '<path d="M4 8h16l1 13H3zM8 11V6a4 4 0 0 1 8 0v5"/>',
    leaf: '<path d="M4.5 18C-1 6 14 6 20.5 3c1 13-5 20-16 15ZM3 21l11-11"/>',
    tap: '<path d="M9 13V6a1.6 1.6 0 0 1 3.2 0v5l1.3-.8q1.7-.6 2.3 1l1.4-.3q1.5 0 1.9 1.4 2.2-.2 2.2 2v2.1Q21 20 18 22h-7l-6-7q-1-2.9 1.9-2.4L9 14M5.2 8a5.5 5.5 0 1 1 10.9-1"/>',
    people: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20q0-6 7-6t7 6M16 5a3.5 3.5 0 0 1 0 6m2 3q4 1 4 6"/>',
    note: '<path d="M9 17V6l11-2v11M9 10l11-2"/><ellipse cx="6" cy="17.5" rx="3" ry="2.5" fill="currentColor"/><ellipse cx="17" cy="15.5" rx="3" ry="2.5" fill="currentColor"/>',
    headphones: '<path d="M3 15v-3a9 9 0 1 1 18 0v3M3 14a2 2 0 0 1 2-2h2v8H5a2 2 0 0 1-2-2zm18 0a2 2 0 0 0-2-2h-2v8h2a2 2 0 0 0 2-2z"/>'
};
export const icon = (name) => `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
export const heart = `<svg class="heart" aria-hidden="true" viewBox="0 0 68 60"><path fill="currentColor" d="M34 57C24 49 2 36 2 19 2 1 23-4 34 10 46-4 66 2 66 19 66 35 45 50 34 57Z"/><path d="M2 29h17l6-10 8 20 8-26 6 16h19" stroke="#fffaf1" stroke-width="4.5" stroke-linejoin="round" fill="none"/></svg>`;
export const bars = (level) => `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="4" stroke-linecap="round">${[0, 1, 2].map(i => `<path opacity="${i <= level ? 1 : .28}" d="M${5 + i * 7} 19V${14 - i * 5}"/>`).join('')}</svg>`;
export const wave = `<span class="wave" aria-hidden="true">${[4, 9, 6, 13, 8, 14, 23, 14, 9, 19, 31, 21, 9, 22, 44, 30, 16, 25, 55, 41, 17, 31, 22, 11, 16, 8, 4].map(n => `<i style="height:${n}px"></i>`).join('')}</span>`;
