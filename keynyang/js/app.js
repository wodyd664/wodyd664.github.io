/* 키냥 — 화면과 손맛
   메모장 · 두벌식 조합기 · 3D 키캡 · 테마 · 키캡 스티커 · 리워드 해금 */
(function () {
  'use strict';

  var Sound = window.KeySound;
  var Ads = window.KeynyangAds;

  /* ── 저장 ─────────────────────────────────── */
  var K = {
    theme: 'keynyang.theme',
    sound: 'keynyang.sound',
    vol: 'keynyang.vol',
    catfx: 'keynyang.catfx',
    stickers: 'keynyang.stickers',
    unlock: 'keynyang.unlock',
    memo: 'keynyang.memo',
    stats: 'keynyang.stats'
  };

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 저장 못 해도 동작은 계속 */ }
  }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  /* ── 데이터 ───────────────────────────────── */
  var THEMES = [
    { id: 'cream', name: '크림 펠트', note: '우유빛 키캡 + 살구 엔터', premium: false },
    { id: 'cat', name: '말랑 고양이', note: '파스텔 키캡에 고양이 귀', premium: true },
    { id: 'rgb', name: 'PC방 RGB', note: '무지개 백라이트', premium: true },
    { id: 'retro', name: '레트로 베이지', note: '90년대 그 감촉', premium: false },
    { id: 'black', name: '올블랙', note: '다크 모던', premium: false }
  ];

  var STICKERS = [
    { id: 'cheese', emoji: '😺', name: '치즈냥' },
    { id: 'calico', emoji: '😸', name: '삼색냥' },
    { id: 'mackerel', emoji: '🐈', name: '고등어냥' },
    { id: 'black', emoji: '🐈‍⬛', name: '까망이' },
    { id: 'chick', emoji: '🐤', name: '삐약이' },
    { id: 'rabbit', emoji: '🐰', name: '떡토끼' },
    { id: 'bread', emoji: '🐟', name: '붕어빵' },
    { id: 'paw', emoji: '🐾', name: '발바닥' }
  ];

  var SENTENCES = [
    '오늘도 수고했어!',
    '고양이 발바닥 젤리 톡톡',
    '타닥 타닥, 마음이 놓인다',
    '크림 펠트 위에 살구색 엔터',
    '빨리빨리 말고 또각또각',
    '냥냥냥, 집중이 잘 되는 밤',
    '내일은 오늘보다 조금 더',
    '한 글자씩 천천히, 그래도 앞으로'
  ];

  var state = {
    theme: read(K.theme, 'cream'),
    sound: read(K.sound, 'click'),
    volume: read(K.vol, 0.7),
    catFx: read(K.catfx, true),
    stickers: read(K.stickers, {}),
    unlock: read(K.unlock, { theme: [], sound: [] }),
    muted: false,
    lang: 'ko',
    shift: false
  };
  if (!state.unlock || typeof state.unlock !== 'object') state.unlock = { theme: [], sound: [] };
  if (!state.unlock.theme) state.unlock.theme = [];
  if (!state.unlock.sound) state.unlock.sound = [];

  var stats = read(K.stats, null);
  if (!stats || stats.date !== todayKey()) stats = { date: todayKey(), keys: 0 };

  var isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  /* ── 요소 ─────────────────────────────────── */
  var $ = function (id) { return document.getElementById(id); };
  var memo = $('memo');
  var kb = $('kb');
  var soundbar = $('soundbar');
  var themeGrid = $('themeGrid');
  var soundList = $('soundList');
  var tray = $('tray');
  var trayList = $('trayList');
  var scrim = $('scrim');
  var sheet = $('sheet');
  var modal = $('modal');
  var modalBody = $('modalBody');
  var toastEl = $('toast');

  var pressTimes = [];
  var practice = { on: false, target: '', start: 0, done: false, idx: 0 };
  var decorate = { on: false, pick: STICKERS[0].id };
  var modalCtx = null;

  /* ── 테마 ─────────────────────────────────── */
  function themeUnlocked(id) {
    var t = null;
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) t = THEMES[i];
    return !t || !t.premium || state.unlock.theme.indexOf(id) >= 0;
  }

  function applyTheme(id, silent) {
    if (!themeUnlocked(id)) { openGate('theme', id); return false; }
    state.theme = id;
    document.body.setAttribute('data-theme', id);
    write(K.theme, id);
    var meta = document.querySelector('meta[name="theme-color"]');
    var colors = { cream: '#e8dbc7', cat: '#ffeef3', rgb: '#06070b', retro: '#d8cdb8', black: '#08080a' };
    if (meta) meta.setAttribute('content', colors[id] || '#e8dbc7');
    renderThemeGrid();
    if (!silent) {
      var t = THEMES.filter(function (x) { return x.id === id; })[0];
      if (t) toast(t.name + ' 테마');
    }
    return true;
  }

  function renderThemeGrid() {
    themeGrid.innerHTML = THEMES.map(function (t) {
      var locked = t.premium && state.unlock.theme.indexOf(t.id) < 0;
      return '<button type="button" class="th-card' + (state.theme === t.id ? ' current' : '') + '" data-theme-id="' + t.id + '">' +
        (locked ? '<span class="th-lock">20초</span>' : '') +
        '<span class="mini" data-theme="' + t.id + '"><i class="mk"></i><i class="mk"></i><i class="mk acc"></i></span>' +
        '<span class="th-name">' + t.name + '<span class="tag">' + (t.premium ? '프리미엄' : '무료') + '</span></span>' +
        '</button>';
    }).join('');
  }

  /* ── 소리 ─────────────────────────────────── */
  function soundUnlocked(id) {
    var t = Sound.TYPES[id];
    return !t || !t.premium || state.unlock.sound.indexOf(id) >= 0;
  }

  function setSound(id, silent) {
    if (!Sound.TYPES[id]) return false;
    if (!soundUnlocked(id)) { openGate('sound', id); return false; }
    state.sound = id;
    write(K.sound, id);
    $('soundName').textContent = Sound.TYPES[id].name;
    renderSoundBar();
    renderSoundList();
    if (!silent) {
      Sound.ensure();
      Sound.play(id, 'down', { catFx: state.catFx });
      setTimeout(function () { Sound.play(id, 'up', { catFx: state.catFx }); }, 90);
    }
    return true;
  }

  function renderSoundBar() {
    soundbar.innerHTML = Object.keys(Sound.TYPES).map(function (id) {
      var t = Sound.TYPES[id];
      var locked = t.premium && state.unlock.sound.indexOf(id) < 0;
      return '<button type="button" class="s-chip' + (state.sound === id ? ' on' : '') + '" role="tab" aria-selected="' + (state.sound === id) + '" data-sound="' + id + '">' +
        '<span class="wave-icon" aria-hidden="true"><i></i><i></i><i></i></span>' +
        t.name + (locked ? '<svg class="lock" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2.4"/><path d="M8.6 10.5V8a3.4 3.4 0 0 1 6.8 0v2.5"/></svg>' : '') +
        '</button>';
    }).join('');
  }

  function renderSoundList() {
    soundList.innerHTML = Object.keys(Sound.TYPES).map(function (id) {
      var t = Sound.TYPES[id];
      var locked = t.premium && state.unlock.sound.indexOf(id) < 0;
      return '<button type="button" class="s-item' + (state.sound === id ? ' on' : '') + '" data-sound="' + id + '">' +
        t.name + '<small>' + (locked ? '20초' : t.hint) + '</small></button>';
    }).join('');
  }

  function setVolume(v) {
    state.volume = Math.max(0, Math.min(1, v));
    Sound.setVolume(state.volume);
    write(K.vol, state.volume);
    var pct = Math.round(state.volume * 100);
    $('volValue').textContent = pct;
    var el = $('vol');
    el.value = pct;
    el.style.setProperty('--v', pct + '%');
  }

  function setMuted(m) {
    state.muted = m;
    Sound.setMuted(m);
    document.body.classList.toggle('muted', m);
    var mb = $('muteBtn');
    if (mb) mb.setAttribute('aria-pressed', String(m));
  }

  function setCatFx(on, silent) {
    state.catFx = !!on;
    write(K.catfx, state.catFx);
    $('catFx').setAttribute('aria-checked', String(state.catFx));
    if (state.catFx && !silent) { Sound.ensure(); Sound.meow(); }
  }

  /* ── 키보드 ───────────────────────────────── */
  var L_ROW = [['KeyQ', 'ㅂ', 'q'], ['KeyW', 'ㅈ', 'w'], ['KeyE', 'ㄷ', 'e'], ['KeyR', 'ㄱ', 'r'], ['KeyT', 'ㅅ', 't'],
               ['KeyY', 'ㅛ', 'y'], ['KeyU', 'ㅕ', 'u'], ['KeyI', 'ㅑ', 'i'], ['KeyO', 'ㅐ', 'o'], ['KeyP', 'ㅔ', 'p']];
  var M_ROW = [['KeyA', 'ㅁ', 'a'], ['KeyS', 'ㄴ', 's'], ['KeyD', 'ㅇ', 'd'], ['KeyF', 'ㄹ', 'f'], ['KeyG', 'ㅎ', 'g'],
               ['KeyH', 'ㅗ', 'h'], ['KeyJ', 'ㅓ', 'j'], ['KeyK', 'ㅏ', 'k'], ['KeyL', 'ㅣ', 'l']];
  var B_ROW = [['KeyZ', 'ㅋ', 'z'], ['KeyX', 'ㅌ', 'x'], ['KeyC', 'ㅊ', 'c'], ['KeyV', 'ㅍ', 'v'],
               ['KeyB', 'ㅠ', 'b'], ['KeyN', 'ㅜ', 'n'], ['KeyM', 'ㅡ', 'm']];
  var SHIFT_KO = { KeyQ: 'ㅃ', KeyW: 'ㅉ', KeyE: 'ㄸ', KeyR: 'ㄲ', KeyT: 'ㅆ', KeyO: 'ㅒ', KeyP: 'ㅖ' };

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  function letterKey(k) {
    return '<button type="button" class="key" data-code="' + k[0] + '" data-kind="letter" data-ko="' + k[1] + '" data-en="' + k[2] + '" aria-label="' + esc(k[1]) + '">' +
      '<span class="cap"><span class="hint">' + k[2].toUpperCase() + '</span><span class="label">' + k[1] + '</span><span class="sticker"></span></span></button>';
  }

  function renderKeyboard() {
    var html = '';
    html += '<div class="kb-row r1" role="row">' + L_ROW.map(letterKey).join('') + '</div>';
    html += '<div class="kb-row r2" role="row">' + M_ROW.map(letterKey).join('') +
      '<button type="button" class="key w13" data-code="Backspace" data-kind="backspace" aria-label="지우기"><span class="cap"><span class="sym">⌫</span><span class="label" hidden></span></span></button></div>';
    html += '<div class="kb-row r3" role="row">' +
      '<button type="button" class="key w13 is-fn" data-code="ShiftLeft" data-kind="shift" aria-label="쉬프트"><span class="cap"><span class="sym">⇧</span><span class="label" hidden></span></span></button>' +
      B_ROW.map(letterKey).join('') +
      '<button type="button" class="key w15 is-accent" data-code="Enter" data-kind="enter" aria-label="엔터"><span class="cap"><span class="label">엔터</span></span></button></div>';
    html += '<div class="kb-row r4" role="row">' +
      '<button type="button" class="key w13 is-fn" data-code="Lang" data-kind="lang" aria-label="한영 전환"><span class="cap"><span class="label">한/영</span></span></button>' +
      '<button type="button" class="key w08 is-fn" data-code="Sticker" data-kind="sticker" aria-label="키캡 꾸미기"><span class="cap"><span class="label">🐾</span></span></button>' +
      '<button type="button" class="key w5" data-code="Space" data-kind="space" aria-label="스페이스"><span class="cap"><span class="label">스페이스</span></span></button>' +
      '<button type="button" class="key" data-code="Comma" data-kind="char" data-ko="," data-en="," aria-label="쉼표"><span class="cap"><span class="label">,</span></span></button>' +
      '<button type="button" class="key" data-code="Period" data-kind="char" data-ko="." data-en="." aria-label="마침표"><span class="cap"><span class="label">.</span></span></button>' +
      '</div>';
    kb.innerHTML = html;
    var caps = kb.querySelectorAll('.cap');
    for (var c = 0; c < caps.length; c++) {
      if (!caps[c].querySelector('.sticker')) caps[c].insertAdjacentHTML('beforeend', '<span class="sticker"></span>');
    }
    var all = kb.querySelectorAll('.key');
    for (var i = 0; i < all.length; i++) all[i].style.setProperty('--h', String((i * 37) % 360));
    updateLabels();
    renderStickers();
  }

  function updateLabels() {
    var keys = kb.querySelectorAll('.key');
    for (var i = 0; i < keys.length; i++) {
      var el = keys[i];
      var kind = el.getAttribute('data-kind');
      var label = el.querySelector('.label');
      var hint = el.querySelector('.hint');
      if (kind === 'letter' || kind === 'char') {
        var code = el.getAttribute('data-code');
        var ko = el.getAttribute('data-ko');
        var en = el.getAttribute('data-en');
        if (state.lang === 'ko') {
          label.textContent = (state.shift && SHIFT_KO[code]) ? SHIFT_KO[code] : ko;
          if (hint) hint.textContent = state.shift ? en.toUpperCase() : en;
        } else {
          label.textContent = state.shift ? en.toUpperCase() : en;
          if (hint) hint.textContent = (state.shift && SHIFT_KO[code]) ? SHIFT_KO[code] : ko;
        }
      } else if (kind === 'space') {
        label.textContent = state.lang === 'ko' ? '스페이스' : 'space';
      } else if (kind === 'enter') {
        label.textContent = state.lang === 'ko' ? '엔터' : 'enter';
      }
      if (kind === 'shift') el.classList.toggle('is-accent', state.shift);
    }
  }

  function renderStickers() {
    var keys = kb.querySelectorAll('.key');
    for (var i = 0; i < keys.length; i++) {
      var el = keys[i];
      var code = el.getAttribute('data-code');
      var st = state.stickers[code];
      var holder = el.querySelector('.sticker');
      if (!holder) continue;
      var found = null;
      for (var j = 0; j < STICKERS.length; j++) if (STICKERS[j].id === st) found = STICKERS[j];
      holder.textContent = found ? found.emoji : '';
      el.classList.toggle('has-sticker', !!found);
    }
    var n = Object.keys(state.stickers).length;
    $('stickerCount').textContent = n + '개 붙음';
  }

  /* ── 두벌식 조합기 ─────────────────────────── */
  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
  var JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
  var JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ',
              'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  var JUNG_JOIN = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
  var JUNG_SPLIT = { 'ㅘ': 'ㅗ', 'ㅙ': 'ㅗ', 'ㅚ': 'ㅗ', 'ㅝ': 'ㅜ', 'ㅞ': 'ㅜ', 'ㅟ': 'ㅜ', 'ㅢ': 'ㅡ' };
  var JONG_JOIN = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ',
                    'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
  var JONG_SPLIT = { 'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'], 'ㄺ': ['ㄹ', 'ㄱ'],
                     'ㄻ': ['ㄹ', 'ㅁ'], 'ㄼ': ['ㄹ', 'ㅂ'], 'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'],
                     'ㄿ': ['ㄹ', 'ㅍ'], 'ㅀ': ['ㄹ', 'ㅎ'], 'ㅄ': ['ㅂ', 'ㅅ'], 'ㄲ': ['', 'ㄲ'], 'ㅆ': ['', 'ㅆ'] };

  var comp = null;   // {cho, jung, jong}
  var prefix = read(K.memo, '') || '';

  function isVowel(ch) { return JUNG.indexOf(ch) >= 0; }

  function composeChar() {
    if (!comp) return '';
    if (!comp.cho) return comp.jung || '';
    if (!comp.jung) return comp.cho;
    var ci = CHO.indexOf(comp.cho);
    var ji = JUNG.indexOf(comp.jung);
    var ti = comp.jong ? JONG.indexOf(comp.jong) : 0;
    if (ci < 0 || ji < 0 || ti < 0) return comp.cho + (comp.jung || '') + (comp.jong || '');
    return String.fromCharCode(0xAC00 + (ci * 21 + ji) * 28 + ti);
  }

  function draw() {
    memo.value = prefix + (comp ? composeChar() : '');
    var end = memo.value.length;
    try { memo.setSelectionRange(end, end); } catch (e) { /* readOnly에서는 무시 */ }
    afterChange();
  }

  function commit() {
    if (comp) { prefix += composeChar(); comp = null; }
  }

  function resetComposer() {
    comp = null;
    prefix = memo.value;
  }

  function typeJamo(ch) {
    var vowel = isVowel(ch);
    if (!comp) {
      comp = vowel ? { cho: '', jung: ch, jong: '' } : { cho: ch, jung: '', jong: '' };
    } else if (!comp.jung) {
      if (vowel) comp.jung = ch;
      else { commit(); comp = { cho: ch, jung: '', jong: '' }; }
    } else if (!comp.jong) {
      if (vowel) {
        var j = JUNG_JOIN[comp.jung + ch];
        if (j) comp.jung = j;
        else { commit(); comp = { cho: '', jung: ch, jong: '' }; }
      } else if (!comp.cho) {
        commit(); comp = { cho: ch, jung: '', jong: '' };
      } else if (JONG.indexOf(ch) > 0) {
        comp.jong = ch;
      } else {
        commit(); comp = { cho: ch, jung: '', jong: '' };
      }
    } else {
      if (vowel) {
        var moved = comp.jong;
        var keep = '';
        var next = moved;
        if (JONG_SPLIT[moved]) { keep = JONG_SPLIT[moved][0]; next = JONG_SPLIT[moved][1]; }
        comp.jong = keep;
        prefix += composeChar();
        comp = { cho: next, jung: ch, jong: '' };
        if (!keep && !next) comp = { cho: '', jung: ch, jong: '' };
      } else {
        var joined = JONG_JOIN[comp.jong + ch];
        if (joined) comp.jong = joined;
        else { commit(); comp = { cho: ch, jung: '', jong: '' }; }
      }
    }
    draw();
  }

  function typeRaw(str) {
    commit();
    prefix += str;
    draw();
  }

  function backspace() {
    if (comp) {
      if (comp.jong) {
        if (JONG_SPLIT[comp.jong]) {
          var parts = JONG_SPLIT[comp.jong];
          comp.jong = parts[0];
        } else comp.jong = '';
      } else if (comp.jung) {
        if (JUNG_SPLIT[comp.jung]) comp.jung = JUNG_SPLIT[comp.jung];
        else comp.jung = '';
      } else {
        comp.cho = '';
      }
      if (!comp.cho && !comp.jung && !comp.jong) comp = null;
      draw();
      return;
    }
    if (!prefix.length) return;
    var chars = Array.from(prefix);
    chars.pop();
    prefix = chars.join('');
    draw();
  }

  /* ── 메모 후처리 ───────────────────────────── */
  var saveTimer = null;
  function saveMemoSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { write(K.memo, memo.value); }, 350);
  }

  function afterChange() {
    $('charCount').textContent = memo.value.length.toLocaleString('ko-KR') + '자';
    saveMemoSoon();
    if (practice.on) updatePractice();
  }

  function insertChar(ch) {
    if (state.lang === 'ko' && (CHO.indexOf(ch) >= 0 || JUNG.indexOf(ch) >= 0)) typeJamo(ch);
    else typeRaw(ch);
  }

  /* ── 타수 ─────────────────────────────────── */
  function countKey(n) {
    stats.keys += (n || 1);
    write(K.stats, stats);
    $('todayKeys').textContent = stats.keys.toLocaleString('ko-KR');
  }

  function markPress() {
    var t = Date.now();
    pressTimes.push(t);
    if (pressTimes.length > 200) pressTimes.splice(0, pressTimes.length - 200);
  }

  function currentCpm() {
    var now = Date.now();
    while (pressTimes.length && now - pressTimes[0] > 10000) pressTimes.shift();
    return Math.round(pressTimes.length * 6);
  }

  function renderCpm() {
    var v = currentCpm();
    var el = $('cpm');
    if (el.textContent !== String(v)) el.textContent = v;
  }

  /* ── 키 동작 ───────────────────────────────── */
  function pressVisual(code, on) {
    var el = kb.querySelector('.key[data-code="' + code + '"]');
    if (!el) return null;
    el.classList.toggle('down', !!on);
    return el;
  }

  function actKey(code, kind, el) {
    if (decorate.on) {
      if (kind === 'lang' || kind === 'sticker') return;
      applySticker(code);
      return;
    }
    if (kind === 'letter' || kind === 'char') {
      var ch;
      if (kind === 'char') ch = el.getAttribute('data-ko');
      else if (state.lang === 'ko') {
        var base = el.getAttribute('data-ko');
        ch = (state.shift && SHIFT_KO[code]) ? SHIFT_KO[code] : base;
      } else {
        var en = el.getAttribute('data-en');
        ch = state.shift ? en.toUpperCase() : en;
      }
      insertChar(ch);
      if (state.shift) { state.shift = false; updateLabels(); }
      countKey(); markPress();
      return;
    }
    if (kind === 'space') { typeRaw(' '); countKey(); markPress(); return; }
    if (kind === 'backspace') { backspace(); countKey(); markPress(); return; }
    if (kind === 'enter') {
      typeRaw('\n');
      countKey(); markPress();
      document.body.classList.add('perk');
      setTimeout(function () { document.body.classList.remove('perk'); }, 320);
      if (state.catFx) Sound.purr();
      return;
    }
    if (kind === 'shift') { state.shift = !state.shift; updateLabels(); return; }
    if (kind === 'lang') {
      commit();
      draw();
      state.lang = state.lang === 'ko' ? 'en' : 'ko';
      state.shift = false;
      updateLabels();
      toast(state.lang === 'ko' ? '한글 두벌식' : 'English');
      return;
    }
    if (kind === 'sticker') { enterDecorate(); return; }
  }

  function fireDown(el, opt) {
    var code = el.getAttribute('data-code');
    var kind = el.getAttribute('data-kind');
    el.classList.add('down');
    Sound.ensure();
    if (!decorate.on) Sound.play(state.sound, 'down', { catFx: state.catFx });
    else Sound.play('cat', 'down', { catFx: false });
    if (navigator.vibrate) { try { navigator.vibrate(3); } catch (e) {} }
    actKey(code, kind, el);
  }

  function fireUp(el) {
    var kind = el.getAttribute('data-kind');
    el.classList.remove('down');
    if (kind === 'shift' || kind === 'lang' || kind === 'sticker') return;
    if (decorate.on) Sound.play('cat', 'up', { catFx: false });
    else Sound.play(state.sound, 'up', { catFx: state.catFx, enter: kind === 'enter' });
  }

  /* 포인터 */
  var activePointer = null;
  kb.addEventListener('pointerdown', function (e) {
    var el = e.target.closest('.key');
    if (!el) return;
    e.preventDefault();
    if (activePointer && activePointer.el !== el) activePointer.el.classList.remove('down');
    activePointer = { el: el, id: e.pointerId };
    if (el.setPointerCapture) { try { el.setPointerCapture(e.pointerId); } catch (err) {} }
    fireDown(el);
  }, { passive: false });

  function releasePointer() {
    if (!activePointer) return;
    fireUp(activePointer.el);
    activePointer = null;
  }
  kb.addEventListener('pointerup', releasePointer);
  kb.addEventListener('pointercancel', releasePointer);
  window.addEventListener('pointerup', function (e) {
    if (activePointer) releasePointer();
  });

  /* 물리 키보드 */
  function mapPhysical(code) {
    if (code === 'Space') return { code: 'Space', kind: 'space' };
    if (code === 'Enter' || code === 'NumpadEnter') return { code: 'Enter', kind: 'enter' };
    if (code === 'Backspace') return { code: 'Backspace', kind: 'backspace' };
    if (code === 'ShiftLeft' || code === 'ShiftRight') return { code: 'ShiftLeft', kind: 'shift' };
    if (code === 'Comma') return { code: 'Comma', kind: 'char' };
    if (code === 'Period') return { code: 'Period', kind: 'char' };
    if (/^Key[A-Z]$/.test(code)) return { code: code, kind: 'letter' };
    return null;
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!modal.hidden) closeModal();
      else if (!sheet.hidden) closeSheet();
      else if (decorate.on) exitDecorate();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!modal.hidden || !sheet.hidden) return;

    var m = mapPhysical(e.code);
    if (!m) return;
    var el = kb.querySelector('.key[data-code="' + m.code + '"]');
    if (el) el.classList.add('down');
    Sound.ensure();
    if (m.kind !== 'shift' && m.kind !== 'lang') {
      Sound.play(state.sound, 'down', { catFx: state.catFx });
      countKey();
      markPress();
    }

    // 메모 밖에 포커스가 있으면 메모로 데려온다
    if (!isTouch && document.activeElement !== memo && m.kind !== 'shift' && m.kind !== 'lang') {
      if (e.key && e.key.length === 1) {
        e.preventDefault();
        memo.focus();
        insertChar(e.key);
        return;
      }
      if (m.kind === 'enter' || m.kind === 'space' || m.kind === 'backspace') {
        e.preventDefault();
        memo.focus();
        if (m.kind === 'enter') typeRaw('\n');
        else if (m.kind === 'space') typeRaw(' ');
        else backspace();
        return;
      }
    }
    if (isTouch && document.activeElement === memo) {
      // 모바일에서는 네이티브 입력을 막고 화면 키보드만 쓴다
      e.preventDefault();
    }
  });

  document.addEventListener('keyup', function (e) {
    var m = mapPhysical(e.code);
    if (!m) return;
    var el = kb.querySelector('.key[data-code="' + m.code + '"]');
    if (el) el.classList.remove('down');
    if (m.kind === 'shift') return;
    if (!modal.hidden || !sheet.hidden) return;
    Sound.play(state.sound, 'up', { catFx: state.catFx, enter: m.kind === 'enter' });
  });

  /* 메모 입력(네이티브) */
  memo.addEventListener('input', function () {
    resetComposer();
    afterChange();
  });
  memo.addEventListener('paste', function () {
    setTimeout(function () { resetComposer(); afterChange(); }, 0);
  });
  document.getElementById('pad').addEventListener('click', function (e) {
    if (isTouch) return;
    if (e.target.closest('button')) return;
    memo.focus();
  });

  /* ── 복사 ─────────────────────────────────── */
  var copyBtn = $('copyBtn');
  copyBtn.addEventListener('click', function () {
    var text = memo.value;
    if (!text) { toast('아직 적은 게 없어요'); return; }
    var done = function () {
      copyBtn.classList.add('done');
      copyBtn.innerHTML = '복사됐어요';
      toast('전체 복사 · 카톡에 붙여넣기');
      setTimeout(function () {
        copyBtn.classList.remove('done');
        copyBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.4"/><path d="M5.5 15H5a1.6 1.6 0 0 1-1.6-1.6V5A1.6 1.6 0 0 1 5 3.4h8.4A1.6 1.6 0 0 1 15 5v.5"/></svg>복사';
      }, 1500);
      if (state.catFx) Sound.meow();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { legacyCopy(text, done); });
    } else legacyCopy(text, done);
  });

  function legacyCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('복사가 막혔어요. 길게 눌러 선택해 주세요'); }
    document.body.removeChild(ta);
  }

  /* ── 따라치기 ─────────────────────────────── */
  var practiceBtn = $('practiceBtn');
  practiceBtn.addEventListener('click', function () {
    if (practice.on) endPractice();
    else startPractice();
  });

  function startPractice() {
    var s = SENTENCES[practice.idx % SENTENCES.length];
    practice.idx += 1;
    var val = memo.value;
    var sep = val && !/\n$/.test(val) ? '\n' : '';
    prefix = val + sep;
    comp = null;
    memo.value = prefix;
    practice.on = true;
    practice.target = s;
    practice.start = prefix.length;
    practice.done = false;
    practiceBtn.setAttribute('aria-pressed', 'true');
    $('practice').hidden = false;
    draw();
    updatePractice();
    toast('따라 쳐보세요');
  }

  function endPractice() {
    practice.on = false;
    practiceBtn.setAttribute('aria-pressed', 'false');
    $('practice').hidden = true;
    $('practiceBar').style.width = '0%';
  }

  function updatePractice() {
    if (!practice.on) return;
    var val = memo.value;
    if (val.length < practice.start) { endPractice(); return; }
    var typed = val.slice(practice.start);
    var t = practice.target;
    var html = '';
    var okCount = 0;
    var ghost = typed.length > t.length ? typed.slice(t.length) : '';
    for (var i = 0; i < t.length; i++) {
      var ch = esc(t[i] === ' ' ? ' ' : t[i]);
      if (i < typed.length) {
        if (typed[i] === t[i]) { html += '<span class="ok">' + ch + '</span>'; okCount++; }
        else html += '<span class="bad">' + ch + '</span>';
      } else if (i === typed.length) html += '<span class="now">' + ch + '</span>';
      else html += '<span class="rest">' + ch + '</span>';
    }
    $('practiceText').innerHTML = html;
    var pct = Math.min(100, Math.round((typed.length / t.length) * 100));
    $('practiceBar').style.width = pct + '%';

    var perfect = typed.length >= t.length && typed.slice(0, t.length) === t;
    if (perfect && !practice.done) {
      practice.done = true;
      toast('한 문장 완료 · ' + t);
      if (state.catFx) Sound.meow();
    }
    if (!perfect) practice.done = false;
    if (ghost) { /* 목표보다 더 쳤을 때는 조용히 넘어간다 */ }
  }

  $('practiceNext').addEventListener('click', function () {
    if (!practice.on) { startPractice(); return; }
    commit();
    startPractice();
  });

  /* ── 테마/소리/꾸미기 시트 ─────────────────── */
  function openSheet(focus) {
    sheet.hidden = false;
    scrim.hidden = false;
    requestAnimationFrame(function () {
      sheet.classList.add('open');
      scrim.classList.add('open');
    });
    if (focus === 'theme' && $('secTheme')) $('secTheme').scrollIntoView({ block: 'start' });
  }
  function closeSheet() {
    sheet.classList.remove('open');
    scrim.classList.remove('open');
    setTimeout(function () {
      sheet.hidden = true;
      scrim.hidden = true;
    }, 260);
  }

  $('themeBtn').addEventListener('click', function () { openSheet('theme'); });
  $('sheetClose').addEventListener('click', closeSheet);
  scrim.addEventListener('click', function () {
    if (!modal.hidden) return;
    closeSheet();
  });

  themeGrid.addEventListener('click', function (e) {
    var card = e.target.closest('[data-theme-id]');
    if (!card) return;
    var id = card.getAttribute('data-theme-id');
    if (applyTheme(id)) { closeSheet(); }
  });

  soundbar.addEventListener('click', function (e) {
    var chip = e.target.closest('[data-sound]');
    if (!chip) return;
    setSound(chip.getAttribute('data-sound'));
  });

  soundList.addEventListener('click', function (e) {
    var item = e.target.closest('[data-sound]');
    if (!item) return;
    setSound(item.getAttribute('data-sound'));
  });

  $('allSoundsBtn').addEventListener('click', function () {
    openSheet('sound');
    $('secSound').scrollIntoView({ block: 'center' });
  });

  $('vol').addEventListener('input', function (e) {
    setVolume(Number(e.target.value) / 100);
  });
  $('catFx').addEventListener('click', function () {
    setCatFx(!state.catFx);
  });

  $('muteBtn').addEventListener('click', function () {
    setMuted(!state.muted);
    toast(state.muted ? '소리 꺼짐' : '소리 켜짐');
    if (!state.muted) { Sound.ensure(); Sound.play(state.sound, 'down', {}); }
  });

  /* 지우기: 비우고 5초 동안 되돌리기 */
  $('clearMemo').addEventListener('click', function () {
    var prev = memo.value;
    if (!prev) { toast('이미 비어 있어요'); return; }
    memo.value = '';
    prefix = '';
    comp = null;
    if (practice.on) endPractice();
    afterChange();
    closeSheet();
    toastAction('메모를 비웠어요', '되돌리기', function () {
      memo.value = prev;
      resetComposer();
      afterChange();
      toast('되돌렸어요');
    });
  });

  /* ── 키캡 꾸미기 ───────────────────────────── */
  function enterDecorate() {
    if (!sheet.hidden) closeSheet();
    decorate.on = true;
    document.body.classList.add('decorate');
    tray.hidden = false;
    soundbar.style.display = 'none';
    renderTray();
    toast('키를 눌러 키캡을 붙여요');
  }

  function exitDecorate() {
    decorate.on = false;
    document.body.classList.remove('decorate');
    tray.hidden = true;
    soundbar.style.display = '';
  }

  $('decorateBtn').addEventListener('click', enterDecorate);
  $('trayDone').addEventListener('click', exitDecorate);

  function renderTray() {
    trayList.innerHTML = STICKERS.map(function (s) {
      return '<button type="button" class="t-pick' + (decorate.pick === s.id ? ' on' : '') + '" data-sticker="' + s.id + '">' +
        s.emoji + '<span>' + s.name + '</span></button>';
    }).join('');
    var er = $('trayEraser');
    if (er) er.setAttribute('aria-pressed', String(decorate.pick === ''));
  }

  var eraserBtn = $('trayEraser');
  if (eraserBtn) eraserBtn.addEventListener('click', function () {
    decorate.pick = decorate.pick === '' ? STICKERS[0].id : '';
    renderTray();
    toast(decorate.pick === '' ? '지우개 · 키를 눌러 지워요' : '다시 붙이기');
  });

  trayList.addEventListener('click', function (e) {
    var pick = e.target.closest('[data-sticker]');
    if (!pick) return;
    decorate.pick = pick.getAttribute('data-sticker');
    renderTray();
  });

  function applySticker(code) {
    if (!decorate.pick) {
      delete state.stickers[code];
    } else if (state.stickers[code] === decorate.pick) {
      delete state.stickers[code];
    } else {
      state.stickers[code] = decorate.pick;
    }
    write(K.stickers, state.stickers);
    renderStickers();
  }

  /* ── 프리미엄 게이트 ───────────────────────── */
  var GATE_TEXT = {
    theme: {
      eyebrow: '잠긴 테마',
      desc: '20초 광고를 보면 이 기기에 영구로 열려요. 한 번 열면 계속 써요.'
    },
    sound: {
      eyebrow: '잠긴 타건음',
      desc: '이 소리는 20초 광고 한 번이면 이 기기에 영구로 남아요. 미리 들어보고 열어요.'
    }
  };

  function nameOf(kind, id) {
    if (kind === 'theme') {
      for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    } else {
      return Sound.TYPES[id];
    }
    return null;
  }

  function openGate(kind, id) {
    var info = nameOf(kind, id);
    if (!info) return;
    var g = GATE_TEXT[kind];
    var preview;
    if (kind === 'theme') {
      preview = '<div class="m-preview" data-theme="' + id + '"><i class="mk">ㅋ</i><i class="mk">ㄴ</i><i class="mk acc">엔터</i></div>';
    } else {
      preview = '<div class="m-preview m-sound">' +
        '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>' +
        '<span class="m-sound-name">' + info.name + ' · ' + info.hint + '</span>' +
        '<button type="button" class="ghost-btn solid" id="gateTest">미리 듣기</button></div>';
    }
    modalBody.innerHTML =
      '<div class="m-eyebrow">' + g.eyebrow + '</div>' +
      '<h3 class="m-title" id="modalTitle">' + info.name + '</h3>' +
      '<p class="m-desc">' + g.desc + '</p>' +
      preview +
      '<div class="m-price"><span>광고 20초</span><b>영구 해금 · 이 기기</b></div>' +
      '<button type="button" class="btn-primary" id="gateGo">광고 보고 열기</button>' +
      '<button type="button" class="btn-quiet" id="gateLater">나중에</button>';

    modalCtx = { kind: kind, id: id, stop: null };
    showModal();

    var test = $('gateTest');
    if (test) test.addEventListener('click', function () {
      Sound.ensure();
      var box = test.closest('.m-sound');
      if (box) { box.classList.add('playing'); setTimeout(function () { box.classList.remove('playing'); }, 1100); }
      Sound.play(id, 'down', { catFx: false });
      setTimeout(function () { Sound.play(id, 'up', { catFx: state.catFx }); }, 110);
      setTimeout(function () { Sound.play(id, 'down', { catFx: false }); }, 300);
      setTimeout(function () { Sound.play(id, 'up', { catFx: state.catFx }); }, 410);
    });
    $('gateLater').addEventListener('click', closeModal);
    $('gateGo').addEventListener('click', function () { runReward(kind, id); });
  }

  function runReward(kind, id) {
    var info = nameOf(kind, id);
    modalBody.innerHTML =
      '<div class="m-eyebrow">' + (kind === 'theme' ? '테마' : '타건음') + ' 해금</div>' +
      '<h3 class="m-title" id="modalTitle">' + info.name + '</h3>';
    var host = document.createElement('div');
    modalBody.appendChild(host);
    Ads.showRewarded({
      container: host,
      seconds: 20,
      houseText: kind === 'sound'
        ? '‘' + info.name + '’은 누를 때와 뗄 때가 다릅니다. 두 번 눌러 들어보세요.'
        : '이 테마는 키캡 색과 엔터 색을 함께 바꿉니다. 눈이 먼저 편해지는 쪽으로.'
    }).then(function (ok) {
      if (modalCtx) modalCtx.stop = null;
      if (!ok) { if (!modal.hidden) closeModal(); return; }
      if (modal.hidden) return;
      unlock(kind, id);
    });
    if (host.__knStopReward) modalCtx.stop = host.__knStopReward;
  }

  function unlock(kind, id) {
    var arr = state.unlock[kind];
    if (arr.indexOf(id) < 0) arr.push(id);
    write(K.unlock, state.unlock);
    var info = nameOf(kind, id);
    modalBody.innerHTML =
      '<div class="m-done"><span class="paw">🐾</span>' +
      '<h3 class="m-title" id="modalTitle">' + info.name + ' 열렸어요</h3>' +
      '<p class="m-desc">이 기기에 저장했어요. 광고를 다시 볼 필요 없어요.</p>' +
      '<button type="button" class="btn-primary" id="gateUse">바로 써보기</button></div>';
    if (kind === 'theme') applyTheme(id, true);
    else {
      state.sound = id;
      write(K.sound, id);
      $('soundName').textContent = Sound.TYPES[id].name;
      renderSoundBar();
      renderSoundList();
    }
    renderThemeGrid();
    if (state.catFx) Sound.meow();
    var gateUse = $('gateUse');
    if (gateUse) gateUse.addEventListener('click', function () {
      closeModal();
      if (kind === 'sound') {
        Sound.ensure();
        for (var i = 0; i < 3; i++) {
          (function (n) {
            setTimeout(function () {
              Sound.play(id, 'down', { catFx: state.catFx });
              setTimeout(function () { Sound.play(id, 'up', { catFx: state.catFx }); }, 120);
            }, n * 260);
          })(i);
        }
      }
      toast(info.name + ' 적용');
    });
  }

  function showModal() {
    modal.hidden = false;
    requestAnimationFrame(function () { modal.classList.add('open'); });
  }
  function closeModal() {
    if (modalCtx && modalCtx.stop) { try { modalCtx.stop(); } catch (e) {} }
    modalCtx = null;
    modal.classList.remove('open');
    setTimeout(function () { modal.hidden = true; modalBody.innerHTML = ''; }, 230);
  }
  $('modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) {
    if (e.target === modal) closeModal();
  });

  /* ── 토스트 ───────────────────────────────── */
  var toastTimer = null;
  function toast(msg) {
    toastEl.classList.remove('act');
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1900);
  }
  function toastAction(msg, label, fn) {
    toastEl.classList.add('act');
    toastEl.innerHTML = '<span>' + msg + '</span><button type="button" class="toast-act">' + label + '</button>';
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    var b = toastEl.querySelector('.toast-act');
    b.addEventListener('click', function () {
      fn();
      toastEl.classList.remove('show');
      toastEl.classList.remove('act');
    });
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); toastEl.classList.remove('act'); }, 5200);
  }

  /* ── 시작 ─────────────────────────────────── */
  function boot() {
    if (!themeUnlocked(state.theme)) state.theme = 'cream';
    if (!soundUnlocked(state.sound)) state.sound = 'click';
    document.body.setAttribute('data-theme', state.theme);
    memo.value = prefix;
    if (isTouch) {
      memo.setAttribute('readonly', 'readonly');
      memo.setAttribute('inputmode', 'none');
    }
    renderKeyboard();
    renderSoundBar();
    renderSoundList();
    renderThemeGrid();
    renderStickers();
    setVolume(state.volume);
    setCatFx(state.catFx, true);
    setMuted(false);
    $('soundName').textContent = Sound.TYPES[state.sound].name;
    $('todayKeys').textContent = stats.keys.toLocaleString('ko-KR');
    $('charCount').textContent = memo.value.length.toLocaleString('ko-KR') + '자';
    $('practice').hidden = true;

    setInterval(renderCpm, 600);

    Ads.mountBanner($('bannerTop'), 'top');
    Ads.mountBanner($('bannerBottom'), 'bottom');

    // 첫 손짓에 오디오를 깨운다
    var wake = function () {
      Sound.ensure();
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
    window.addEventListener('pointerdown', wake, { once: true });
    window.addEventListener('keydown', wake, { once: true });

    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }

  // 주소로 바로 테마 미리보기 (?theme=cat)
  try {
    var qs = new URLSearchParams(location.search);
    if (qs.get('ads') === 'preview') window.KN_ADS_PREVIEW = true;
    if (qs.get('theme')) applyTheme(qs.get('theme'), true);
    if (qs.get('decorate') === '1') {
      setTimeout(function () { boot(); enterDecorate(); }, 0);
      window.__knBootSkip = true;
    }
  } catch (e) {}

  if (!window.__knBootSkip) boot();

  /* 디버그/검증용 */
  window.KN = {
    state: state,
    compose: typeJamo,
    raw: typeRaw,
    back: backspace,
    value: function () { return memo.value; },
    theme: applyTheme,
    sound: setSound,
    unlock: unlock,
    enterDecorate: enterDecorate
  };
})();
