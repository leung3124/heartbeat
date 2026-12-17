import { icon, heart, bars, wave } from './icons.js';
import { bpm, lanes, tracks } from '../tracks/index.js';
import { unlockAt } from '../game/session.js';
import { preferences } from '../accessibility/settings.js';
export const artwork = (track) => `<img src="./artwork/${track.id}.jpg" alt="">`;
const sound = () => `<button id="sound" class="secondary circle" aria-label="${preferences.muted ? '開啟聲音' : '靜音'}">${icon(preferences.muted ? 'mute' : 'sound')}</button>`;
const homeButton = `<button class="secondary" id="home">${icon('back')}返回選曲</button>`;
const brand = `<h1 class="brand">${heart}<span>心聲節拍<small lang="en">HEARTBEAT</small></span></h1>`;
const primary = `<button id="start" class="primary">${icon('play')}開始遊戲</button>`;
export function home(seconds) {
    return `<header>${brand}<nav>${sound()}<button id="help" class="secondary">${icon('help')}遊戲規則</button></nav></header>
  <div class="festival">
    <div class="festival-copy">
      <strong>Chill聲音樂祭 2027</strong>
      <p>每把聲音，都值得被聽見。</p>
    </div>
    <img src="./artwork/chill-sing.jpg" width="1000" height="417" alt="">
  </div>
  <section class="picker" aria-labelledby="choose">
    <div class="row"><h2 id="choose">選擇一首歌<svg aria-hidden="true" viewBox="0 0 34 35"><path d="M6 17 9 5m5 18L26 11m-6 20 10-2" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg></h2>
    <button id="duration" class="duration secondary" aria-haspopup="dialog">${icon('time')}<span>每局 ${seconds} 秒</span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg></button></div>
    <div class="albums">${tracks.map((s, i) => `<div class="album ${s.id}">
      <button class="pick" data-i="${i}" aria-label="${s.name}，${s.level}，每分鐘 ${bpm(s.id)} 拍">
        ${artwork(s)}
        <span class="level">${bars(i)}${s.level}</span>
        <span class="check">${icon('tick')}</span>
        <span class="meta"><strong>${s.name}</strong><span>${icon('note')}${bpm(s.id)} BPM</span></span>
      </button>
      <button class="listen" data-i="${i}" aria-label="試聽${s.name}">${icon('headphones')}試聽</button>
    </div>`).join('')}</div>
    <div class="launch">${wave}<button class="primary" id="continue">下一步・查看玩法${icon('next')}</button>${wave}</div>
    <div id="warning" role="status"></div>
  </section>
  <footer>
    <div class="partners"><span id="agency">香港心理衞生會</span><span>賽馬會恆健坊</span><span id="project">心藝同行計劃</span></div>
    <div class="event"><span>社區共融嘉年華暨歌唱劇場公開演出</span><span>Chill聲 Club｜心聲歌唱劇場</span></div>
  </footer>
  <dialog id="settings" aria-labelledby="time-title">
    <h2 id="time-title">每局遊戲時間</h2>
    <div class="set-time"><button class="secondary circle" id="less" aria-label="減少一秒">−</button>
      <output id="chosen" for="range">${seconds} 秒</output>
      <button class="secondary circle" id="more" aria-label="增加一秒">＋</button>
    </div>
    <input id="range" type="range" min="10" max="60" step="1" value="${seconds}" aria-label="遊戲秒數">
    <div class="presets">${[10, 20, 30, 40, 50, 60].map(n => `<button data-time="${n}">${n} 秒</button>`).join('')}</div>
    <p>下一位玩家會沿用這個時間。</p>
    <nav><button class="secondary" id="cancel">取消</button><button class="primary" id="confirm">確定</button></nav>
  </dialog>`;
}
export function board(track, practice, seconds) {
    return `<header>
    ${practice ? `<h1>玩法教學</h1>${homeButton}` : `<div class="song">${artwork(track)}<h1>${track.name}<small lang="en">${track.title}</small></h1></div>
    <div class="progress">${icon('time')}<span id="seconds">${seconds} 秒</span><progress value="${seconds}" max="${seconds}" aria-label="剩餘時間"></progress></div>
    <nav>${sound()}<button id="pause" class="secondary">${icon('pause')}暫停</button></nav>`}
  </header>
  <div class="cue"><h2 id="cue" role="status">音符到線時，跟拍按下對應按鍵</h2>
  ${practice ? '' : `<div class="load">生活負荷 <meter aria-label="模擬生活負荷" min="0" max="100" value="16"></meter></div>`}</div>
  <div class="lanes">
    ${lanes.map((lane, i) => `<div class="lane lane${i}">
      <div class="runway" aria-hidden="true"><span class="guide">${icon(lane.icon)}</span><span class="hit"></span><span class="partner-hit">${icon('tick')}拍檔接奏</span></div>
      <button class="pad" aria-keyshortcuts="${['A', 'S', 'D'][i]}">${icon(lane.icon)}${icon('tap')}${lane.label}</button>
    </div>`).join('')}
  </div>
  ${practice ? `<div class="practice-actions"><button class="secondary" id="skip">跳過教學${icon('next')}</button>${primary}</div>` :
        `<div class="actions">
    <button id="share" disabled>${icon('people')}請人幫忙<span></span></button>
  </div>`}`;
}
export function pause(loading) {
    return `${brand}<h2>${loading ? '正在準備音樂…' : '遊戲已暫停'}</h2>
    ${loading ? '' : `<button class="primary" id="resume">${icon('play')}繼續遊戲</button>`}${homeButton}`;
}
export function rules(track, seconds, review) {
    const share = unlockAt(seconds);
    return `<header><h1>遊戲規則</h1>${review ? '<button class="secondary" id="back-result">返回結果</button>' : homeButton}</header>
    <div class="story">
      <div class="cover">
        ${artwork(track)}
        <strong>${track.name}　·　${seconds} 秒</strong>
      </div>
      <section class="guide-copy">
        <h2>體驗照顧者的一天</h2>
        <p>陪家人覆診、買餸，也要照顧自己。有人分擔，就能喘口氣。</p>
        <ul>
          <li>${icon('note')}<div><b>跟拍讓樂隊合奏</b>音符到線就按對應鍵。漏拍後跟着鼓聲再接上。</div></li>
          <li>${icon('family')}<div><b>留意生活負荷</b>事情愈多，負荷愈重。漏拍不會增加負荷。</div></li>
          <li>${icon('people')}<div><b>請人幫忙 · 第 ${share} 秒起</b>每局可用一次。標有「拍檔」的音符不用按。</div></li>
        </ul>
      </section>
    </div>
    <div class="scoring">正拍、合拍和拍檔接奏都計分。滿分 100 分，按總分配對樂隊角色。</div>
    <nav class="rule-actions">${review ? '<button id="return-result" class="primary">查看本局結果</button>' : `<button id="practice" class="secondary">${icon('note')}先練習</button>${primary}`}</nav>`;
}
export function finish(game) {
    const { points, hits, relieved, total, musician } = game.score;
    return `<header><h1>多謝你，完成了這段節拍！</h1><button class="secondary" id="review">${icon('help')}重溫規則</button></header>
    <div class="story">
      <div class="portrait"><img src="./artwork/${musician.image}.jpg" alt="${musician.name}"></div>
      <section class="result-copy">
        <div class="summary">${game.track.name}　·　${game.seconds} 秒</div>
        <div class="total">總分 <strong id="points">${points}</strong> / 100</div>
        <div class="breakdown">你演奏 ${hits} 個 ＋ 拍檔分擔 ${relieved} 個 ／ 共 ${total} 個音符</div>
        <h2>你的樂隊角色　<span id="musician">${musician.name}</span></h2>
        <p class="lyric">${musician.line}</p>
        <div class="meaning">分數只記錄這局的節拍，不能衡量照顧能力。</div>
      </section>
    </div>
    <p class="reflection">${icon('family')}${game.reflection}</p>
    <nav class="end-actions">${homeButton}<button class="secondary" id="retry">${icon('replay')}再玩一次</button>
    <button class="primary" id="next">完成・下一位玩家${icon('next')}</button></nav>`;
}
