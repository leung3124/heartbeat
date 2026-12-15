import { announce } from '../accessibility/settings.js';
export function install() {
    if ('serviceWorker' in navigator && window.isSecureContext) {
        navigator.serviceWorker.register('./sw.js').catch(() => announce('離線安裝未完成，請檢查連線。'));
    }
}
export function checkCache(label) {
    const worker = navigator.serviceWorker?.controller;
    if (!worker) {
        label.textContent = '未確認離線檔案，請連線後再開啟遊戲。';
        return;
    }
    const channel = new MessageChannel();
    label.textContent = '正在檢查離線檔案…';
    const done = (ready) => {
        channel.port1.close();
        label.textContent = ready ? '離線檔案已備妥' : '離線檔案未齊，請連線後重新載入。';
    };
    const timer = setTimeout(() => done(false), 4000);
    channel.port1.onmessage = event => { clearTimeout(timer); done(event.data === true); };
    worker.postMessage('check', [channel.port2]);
}
