// Pointer down avoids waiting for touch release. Synthetic clicks also serve
// keyboard and switch users without firing again after a pointer event.
export function bindPad(button, tap) {
    button.addEventListener('pointerdown', e => {
        if (e.button === 0) {
            e.preventDefault();
            tap();
        }
    });
    button.addEventListener('click', e => { if (e.detail === 0)
        tap(); });
}
export function keyboard(tap, pause) {
    window.addEventListener('keydown', event => {
        if (event.repeat || event.altKey || event.ctrlKey || event.metaKey)
            return;
        if (event.key === 'Escape')
            pause();
        const lane = ['a', 's', 'd'].indexOf(event.key.toLowerCase());
        if (lane >= 0)
            tap(lane);
    });
}
