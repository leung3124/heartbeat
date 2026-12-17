// Pointer down avoids waiting for touch release. Synthetic clicks also serve
// keyboard and switch users without firing again after a pointer event.
export function bindPad(button, tap) {
    button.addEventListener('pointerdown', e => {
        if (e.button === 0) {
            e.preventDefault();
            tap(inputDelay(e));
        }
    });
    button.addEventListener('click', e => { if (e.detail === 0)
        tap(0); });
}
// Use queued touch time only when the browser supplies a recent monotonic stamp.
export function inputDelay(event, now = performance.now()) {
    const ms = now - event.timeStamp;
    return event.timeStamp > 0 && ms > 0 && ms <= 150 ? ms / 1000 : 0;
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
