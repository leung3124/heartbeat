import { install, checkCache } from './offline.js';
import * as screens from '../components/screens.js';
import { state as s } from './state.js';
import { Player } from '../audio/player.js';
import { tracks, lanes, bpm, chart } from '../tracks/index.js';
import { bindTime } from '../components/time.js';
import { Session } from '../game/session.js';
import { icon } from '../components/icons.js';
import { announce, preferences } from '../accessibility/settings.js';
import { bindPad, keyboard } from '../game/input.js';
const app = document.querySelector('#app');
const get = (id) => document.getElementById(id);
const buttons = (selector) => [...app.querySelectorAll(selector)];
const player = new Player();
let frame = 0;
let observeRoad;
let tap = () => { };
function stop() {
    s.token++;
    cancelAnimationFrame(frame);
    observeRoad?.disconnect();
    observeRoad = undefined;
    player.stop();
    s.preview = undefined;
    tap = () => { };
}
function screen(name, html) {
    announce('');
    s.screen = name;
    app.className = name;
    app.innerHTML = html;
    app.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    if (get('home'))
        get('home').onclick = () => welcome();
    if (get('start'))
        get('start').onclick = () => start();
    if (get('sound'))
        get('sound').onclick = () => {
            if (s.preview) {
                stop();
                updateSelection();
            }
            preferences.muted = !preferences.muted;
            player.setMute(preferences.muted);
            updateSound();
        };
}
function updateSound() {
    get('sound').innerHTML = icon(preferences.muted ? 'mute' : 'sound');
    get('sound').setAttribute('aria-label', preferences.muted ? '開啟聲音' : '靜音');
}
function welcome(reset = false) {
    stop();
    s.session = undefined;
    s.offset = 0;
    if (reset) {
        s.selected = tracks[0];
        preferences.muted = false;
        player.setMute(false);
    }
    screen('home', screens.home(s.seconds));
    get('help').onclick = get('continue').onclick = () => rules();
    bindTime(s.seconds, n => {
        s.seconds = n;
        get('duration').querySelector('span').textContent = '每局 ' + n + ' 秒';
    });
    buttons('.pick').forEach((b, i) => b.onclick = () => {
        if (s.selected !== tracks[i])
            stop();
        s.selected = tracks[i];
        updateSelection();
    });
    buttons('.listen').forEach((b, i) => b.onclick = () => preview(tracks[i]));
    updateSelection();
}
function updateSelection() {
    buttons('.pick').forEach((b, i) => b.setAttribute('aria-pressed', String(s.selected === tracks[i])));
    buttons('.listen').forEach((b, i) => {
        const active = s.preview === tracks[i];
        b.setAttribute('aria-pressed', String(active));
        b.setAttribute('aria-label', (active ? '停止試聽' : '試聽') + tracks[i].name);
        b.innerHTML = active ? icon('pause') + '停止' : icon('headphones') + '試聽';
    });
    get('warning').textContent = '';
}
async function preview(track) {
    const cancel = s.preview === track;
    stop();
    s.selected = track;
    if (cancel)
        return updateSelection();
    s.preview = track;
    preferences.muted = false;
    player.setMute(false);
    updateSound();
    updateSelection();
    if (!await player.start(track.id, 4, true))
        return;
    const check = () => {
        if (player.time >= 14 || player.silent) {
            const failed = player.silent;
            stop();
            updateSelection();
            if (failed)
                get('warning').textContent = '暫時未能播放音樂，仍可跟着畫面遊玩。';
        }
        else
            frame = requestAnimationFrame(check);
    };
    check();
}
function board(practice) {
    screen(practice ? 'practice' : 'game', screens.board(s.selected, practice, s.seconds));
    const pads = buttons('.pad');
    const roads = [...app.querySelectorAll('.runway')];
    const timers = [], presses = [];
    const badges = roads.map(road => road.querySelector('.hit'));
    const tick = icon('tick');
    function partnerBeat(lane, active) {
        roads[lane].classList.toggle('assisting', active);
    }
    pads.forEach((pad, i) => bindPad(pad, delay => tap(i, delay)));
    function feedback(i, note, at) {
        const pad = pads[i], road = roads[i];
        pad.classList.add('down');
        clearTimeout(presses[i]);
        presses[i] = window.setTimeout(() => pad.classList.remove('down'), 105);
        if (!note)
            return;
        player.strike(s.selected.id, note, practice);
        const exact = at !== undefined && Math.abs(at - note.time) <= .085;
        badges[i].innerHTML = tick + (exact ? '正拍' : '合拍');
        road.classList.add('success');
        clearTimeout(timers[i]);
        timers[i] = window.setTimeout(() => road.classList.remove('success'), 320);
    }
    const lanesView = app.querySelector('.lanes');
    let pulsing = false;
    function pulse(t) {
        const on = !preferences.reduced.matches && (t * bpm(s.selected.id) / 60) % 1 < .38;
        if (on !== pulsing) {
            pulsing = on;
            lanesView.classList.toggle('on-beat', on);
        }
    }
    function chip(lane, task) {
        const el = document.createElement('span');
        el.className = 'chip';
        el.innerHTML = icon(lanes[lane].icon) + task;
        roads[lane].append(el);
        return el;
    }
    return { feedback, chip, pulse, partnerBeat };
}
function rules(review = false) {
    stop();
    screen(review ? 'review' : 'rules', screens.rules(s.selected, s.seconds, review));
    if (review) {
        get('back-result').onclick = get('return-result').onclick = complete;
    }
    else
        get('practice').onclick = practice;
}
function practice() {
    stop();
    player.practice(s.selected.id);
    const view = board(true);
    const intro = chart(s.selected.id).slice(0, 3);
    get('skip').onclick = () => start();
    let sample, lane = 0, begin = 0, ready = false;
    const demo = () => {
        sample = view.chip(lane, lanes[lane].tasks[0]);
        get('cue').textContent = '音符到達橫線時，輕按「' + lanes[lane].label + '」';
        begin = performance.now();
        const move = () => {
            const p = preferences.reduced.matches ? 1 : Math.min(1, (performance.now() - begin) / 1900);
            sample.style.top = `${9 + p * 76}%`;
            ready = p > .82;
            if (p < 1)
                frame = requestAnimationFrame(move);
            else
                buttons('.pad')[lane].classList.add('prompt');
        };
        move();
    };
    tap = i => {
        const hit = i === lane && ready;
        view.feedback(i, hit ? intro[lane] : undefined);
        if (!hit)
            return;
        cancelAnimationFrame(frame);
        ready = false;
        sample.remove();
        buttons('.pad')[lane].classList.remove('prompt');
        lane++;
        get('cue').textContent = lane === 3 ? '準備好了！遊戲中可以按「請人幫忙」。' : '合拍！試試下一個音符。';
        const token = s.token;
        if (lane < 3)
            setTimeout(() => { if (token === s.token)
                demo(); }, 800);
        else {
            tap = () => { };
            get('skip').hidden = true;
        }
    };
    demo();
}
function pause() {
    if (s.screen === 'home' && s.preview) {
        stop();
        updateSelection();
        return;
    }
    if (s.screen !== 'game' && s.screen !== 'loading')
        return;
    if (s.screen === 'game')
        s.offset = Math.max(0, player.time);
    if (s.offset >= s.seconds)
        return complete();
    stop();
    screen('paused', screens.pause(false));
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    app.append(status);
    checkCache(status);
    get('resume').onclick = () => start(true);
}
async function start(resume = false) {
    stop();
    if (!resume) {
        s.session = new Session(s.selected, s.seconds);
        s.offset = 0;
    }
    const game = s.session;
    const loading = player.start(s.selected.id, s.offset, false, game.seconds, game.notes);
    screen('loading', screens.pause(true));
    if (!await loading)
        return;
    if (document.hidden)
        return pause();
    if (resume)
        player.accompany(game.notes.filter(n => n.hit || game.shared.has(n)), s.offset);
    const view = board(false);
    get('pause').onclick = pause;
    // Only mount the short section currently travelling down the board.
    const visible = new Map();
    const runway = app.querySelector('.runway');
    let height = runway.clientHeight;
    if (typeof ResizeObserver !== 'undefined') {
        observeRoad = new ResizeObserver(([entry]) => { height = entry.contentRect.height; });
        observeRoad.observe(runway);
    }
    const { travel, window: late } = game.track;
    let next = 0, nextSync = 0;
    const position = (y) => `translate3d(-50%,-50%,0) translateY(${y}px)`;
    function drawNotes(t) {
        while (next < game.notes.length && game.notes[next].time <= t + travel) {
            const n = game.notes[next++];
            if (!n.hit && n.time + (n.removed ? 0 : late) >= t)
                visible.set(n, { el: view.chip(n.lane, n.task) });
        }
        const sync = t >= nextSync;
        if (sync)
            nextSync = t + .25;
        for (const [n, item] of visible) {
            const { el } = item;
            const left = n.time - t;
            if (n.hit || (n.removed ? left <= 0 : left < -late)) {
                item.flight?.cancel();
                el.remove();
                visible.delete(n);
                continue;
            }
            if (n.removed && !el.classList.contains('partner')) {
                el.classList.add('partner');
                el.innerHTML = '<i class="partner-face"></i>拍檔<b>' + n.task + '</b>';
            }
            // Keep a linear transform running between main-thread frames. Correct
            // drift from the audio clock without restarting the animation on each tick.
            if (typeof el.animate === 'function') {
                const elapsed = (travel - left) * 1000;
                if (!item.flight || item.size !== height) {
                    item.flight?.cancel();
                    item.size = height;
                    item.flight = el.animate([
                        { transform: position(-.76 * height) }, { transform: position(0) }
                    ], { duration: travel * 1000, fill: 'both', easing: 'linear' });
                    item.flight.currentTime = elapsed;
                }
                else if (sync && left > 0 && Math.abs(Number(item.flight.currentTime) - elapsed) > 28) {
                    item.flight.currentTime = elapsed;
                }
            }
            else
                el.style.transform = position(-.76 * height * Math.max(0, left) / travel);
            el.classList.toggle('near', !n.removed && left <= .065);
        }
    }
    const meter = app.querySelector('meter');
    const progress = app.querySelector('progress');
    const cue = get('cue');
    const secs = get('seconds');
    let message = '', until = -1;
    const help = get('share');
    let status = help.querySelector('span');
    const setText = (el, str) => { if (el.textContent !== str)
        el.textContent = str; };
    function updateHelp(t) {
        const disabled = !game.available(t);
        if (help.disabled !== disabled)
            help.disabled = disabled;
        if (!game.shared.size) {
            const wait = game.unlock - t;
            setText(status, wait > 0 ? `${Math.ceil(wait)} 秒後可用` : help.disabled ? '已安頓' : '可使用一次');
            return;
        }
        if (!help.classList.contains('joined')) {
            help.classList.add('joined');
            help.innerHTML = '<i class="partner-face" aria-hidden="true"></i>拍檔合奏<span></span>';
            status = help.querySelector('span');
        }
        // Derive both the pad and the progress from the audible clock, including on resume.
        let count = 0, active = -1;
        for (const n of game.shared) {
            if (n.time > t)
                break;
            count++;
            if (t - n.time < .32)
                active = n.lane;
        }
        view.partnerBeat(0, active === 0);
        view.partnerBeat(1, active === 1);
        help.classList.toggle('playing', active !== -1);
        setText(status, `已接奏 ${count} / ${game.shared.size} 拍`);
    }
    help.onclick = () => {
        const t = player.time;
        if (!game.share(t))
            return;
        player.accompany(game.shared, t);
        message = '拍檔來分擔了，金色音符不用按。';
        until = t + 3;
        nextStatus = t;
        updateHelp(t);
    };
    tap = (i, delay = 0) => {
        const at = player.time - delay;
        const note = game.tap(i, at);
        view.feedback(i, note, at);
        if (note) {
            const item = visible.get(note);
            item?.flight?.cancel();
            item?.el.remove();
            visible.delete(note);
        }
    };
    let nextStatus = 0;
    function render() {
        const t = player.time;
        if (t >= game.seconds)
            return complete();
        view.pulse(t);
        drawNotes(t);
        // Only the meters need a slower refresh. Timing and note motion stay frame accurate.
        if (t >= nextStatus) {
            progress.value = game.seconds - t;
            const load = game.load(t);
            if (meter.value !== load)
                meter.value = load;
            nextStatus = t + .25;
        }
        setText(secs, Math.ceil(game.seconds - t) + ' 秒');
        updateHelp(t);
        setText(cue, t < until ? message :
            player.silent && t < 3 ? '無聲模式・跟着畫面的音符輕按' :
                t < game.unlock * .8 ? '音符到線時，跟拍按下對應按鍵' :
                    t < game.unlock ? '要做的事漸漸多了' :
                        !help.disabled && t < game.seconds * 23 / 30 ? '需要時，可以按「請人幫忙」' :
                            game.shared.size ? '「拍檔」自動演奏，其餘由你跟拍' : '跟着自己的節奏，慢慢來');
        frame = requestAnimationFrame(render);
    }
    render();
}
function complete() {
    stop();
    screen('done', screens.finish(s.session));
    get('review').onclick = () => rules(true);
    get('next').onclick = () => welcome(true);
    get('retry').onclick = () => start();
    announce('總分 ' + s.session.score.points + ' 分。你的角色是' + s.session.score.musician.name + '。');
}
keyboard(i => tap(i), () => {
    if (s.screen === 'practice')
        rules();
    else if (s.screen === 'rules')
        welcome();
    else if (s.screen === 'review')
        complete();
    else
        pause();
});
player.onInterrupt = pause;
document.addEventListener('visibilitychange', () => { if (document.hidden)
    pause(); });
window.addEventListener('pagehide', pause);
window.addEventListener('orientationchange', pause);
welcome();
install();
