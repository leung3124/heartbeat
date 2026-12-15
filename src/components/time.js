import { roundTime, minTime, maxTime } from '../tracks/arrangement.js';
export function bindTime(seconds, save) {
    const dialog = document.querySelector('#settings');
    const range = dialog.querySelector('#range');
    const current = dialog.querySelector('#chosen');
    const minus = dialog.querySelector('#less');
    const plus = dialog.querySelector('#more');
    const presets = [...dialog.querySelectorAll('[data-time]')];
    const show = (value) => {
        const n = roundTime(value);
        range.value = String(n);
        current.value = n + ' 秒';
        range.setAttribute('aria-valuetext', current.value);
        minus.disabled = n === minTime;
        plus.disabled = n === maxTime;
        for (const b of presets)
            b.setAttribute('aria-pressed', String(Number(b.dataset.time) === n));
    };
    document.getElementById('duration').onclick = () => {
        show(seconds);
        dialog.showModal();
        range.focus();
    };
    range.oninput = () => show(range.valueAsNumber);
    minus.onclick = () => show(range.valueAsNumber - 1);
    plus.onclick = () => show(range.valueAsNumber + 1);
    for (const b of presets)
        b.onclick = () => show(Number(b.dataset.time));
    document.getElementById('cancel').onclick = () => dialog.close();
    document.getElementById('confirm').onclick = () => {
        seconds = range.valueAsNumber;
        dialog.close();
        save(seconds);
    };
}
