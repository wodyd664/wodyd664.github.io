/* 키냥 사운드 엔진
   외부 음원 없이 Web Audio로 타건음을 합성한다.
   누를 때(down)와 뗄 때(up)를 따로 만들고, 스위치마다 질감을 다르게 한다. */
(function (global) {
  'use strict';

  var TYPES = {
    click:   { name: '청축',     hint: '찰칵',     premium: false },
    tactile: { name: '갈축',     hint: '또각',     premium: false },
    linear:  { name: '적축',     hint: '톡톡',     premium: false },
    wood:    { name: '나무 도각', hint: '도각',     premium: false },
    slime:   { name: '슬라임',   hint: '말랑',     premium: true },
    waak:    { name: '왁뿌볼',   hint: '바삭',     premium: true },
    cat:     { name: '냥냥',     hint: '톡·야옹',  premium: true }
  };

  var ctx = null;
  var master = null;
  var noiseBuf = null;
  var volume = 0.7;
  var muted = false;
  var lastAt = 0;
  var keyStreak = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 22;
    comp.ratio.value = 6;
    comp.attack.value = 0.002;
    comp.release.value = 0.12;
    master = ctx.createGain();
    master.gain.value = gainFromVolume();
    master.connect(comp);
    comp.connect(ctx.destination);

    var len = Math.floor(ctx.sampleRate * 0.5);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function gainFromVolume() {
    if (muted) return 0;
    return Math.pow(volume, 1.5) * 1.15;
  }

  function now() { return ctx.currentTime; }

  function noise(o) {
    // o: {at, dur, freq, q, type, gain, attack}
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var f = ctx.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.value = o.freq || 1200;
    f.Q.value = o.q == null ? 1 : o.q;
    var g = ctx.createGain();
    var at = o.at || 0;
    var dur = o.dur || 0.03;
    var peak = o.gain == null ? 0.3 : o.gain;
    g.gain.setValueAtTime(0.0001, now() + at);
    g.gain.linearRampToValueAtTime(peak, now() + at + (o.attack || 0.001));
    g.gain.exponentialRampToValueAtTime(0.0001, now() + at + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(now() + at);
    src.stop(now() + at + dur + 0.02);
  }

  function tone(o) {
    // o: {at, freq, to, dur, type, gain, attack, vibrato, vibRate}
    var osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    var at = o.at || 0;
    var dur = o.dur || 0.06;
    var peak = o.gain == null ? 0.2 : o.gain;
    var t0 = now() + at;
    osc.frequency.setValueAtTime(o.freq, t0);
    if (o.to) {
      if (o.glide === 'exp') osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + dur);
      else osc.frequency.linearRampToValueAtTime(o.to, t0 + dur);
    }
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + (o.attack || 0.002));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    var node = osc;
    if (o.vibrato) {
      var lfo = ctx.createOscillator();
      var lg = ctx.createGain();
      lfo.frequency.value = o.vibRate || 6;
      lg.gain.value = o.vibrato;
      lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(t0); lfo.stop(t0 + dur + 0.02);
    }
    if (o.lowpass) {
      var lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = o.lowpass;
      node.connect(lp); lp.connect(g);
    } else {
      node.connect(g);
    }
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function jitter(v, amt) {
    return v * (1 + (Math.random() * 2 - 1) * (amt || 0.05));
  }

  function playClick(phase) {
    if (phase === 'down') {
      noise({ dur: 0.018, freq: 4200, q: 0.8, gain: 0.5, attack: 0.0005 });
      tone({ freq: jitter(2350, 0.08), dur: 0.007, type: 'square', gain: 0.16 });
      tone({ freq: jitter(196, 0.06), dur: 0.045, gain: 0.3 });
      noise({ at: 0.012, dur: 0.02, freq: 1500, q: 0.7, gain: 0.22 });
    } else {
      noise({ dur: 0.012, freq: 3000, q: 1.1, gain: 0.16 });
      tone({ freq: jitter(300, 0.08), dur: 0.018, type: 'triangle', gain: 0.1 });
    }
  }

  function playTactile(phase) {
    if (phase === 'down') {
      noise({ dur: 0.042, freq: 1150, q: 1.3, gain: 0.4 });
      tone({ freq: jitter(142, 0.06), dur: 0.07, gain: 0.34, to: 104, glide: 'exp' });
      tone({ freq: 330, dur: 0.016, type: 'triangle', gain: 0.08 });
    } else {
      noise({ dur: 0.018, freq: 1700, q: 1.2, gain: 0.12 });
      tone({ freq: 170, dur: 0.02, gain: 0.07 });
    }
  }

  function playLinear(phase) {
    if (phase === 'down') {
      noise({ dur: 0.055, freq: 720, q: 0.7, gain: 0.26, type: 'lowpass' });
      tone({ freq: jitter(98, 0.05), dur: 0.095, gain: 0.33, to: 72, glide: 'exp' });
    } else {
      tone({ freq: 120, dur: 0.03, gain: 0.08, to: 105, glide: 'exp' });
    }
  }

  function playWood(phase) {
    if (phase === 'down') {
      tone({ freq: jitter(148, 0.05), dur: 0.075, gain: 0.36, to: 92, glide: 'exp' });
      noise({ dur: 0.085, freq: jitter(520, 0.06), q: 9, gain: 0.42 });
      noise({ at: 0.004, dur: 0.06, freq: jitter(1180, 0.05), q: 12, gain: 0.14 });
    } else {
      noise({ dur: 0.03, freq: 640, q: 7, gain: 0.14 });
      tone({ freq: 210, dur: 0.02, gain: 0.07 });
    }
  }

  function playSlime(phase) {
    if (phase === 'down') {
      tone({ freq: jitter(470, 0.12), to: 150, glide: 'exp', dur: 0.1, gain: 0.3, vibrato: 9, vibRate: 22 });
      noise({ dur: 0.05, freq: 880, q: 0.6, gain: 0.18, type: 'lowpass' });
      noise({ at: 0.02, dur: 0.03, freq: 2600, q: 2, gain: 0.07 });
    } else {
      tone({ freq: 780, to: 420, glide: 'exp', dur: 0.035, gain: 0.09 });
      noise({ dur: 0.02, freq: 1800, q: 1.5, gain: 0.05 });
    }
  }

  function playWaak(phase) {
    if (phase === 'down') {
      // 바삭하게 부서지는 소리: 아주 짧은 알갱이 3~4개
      var n = 3 + (Math.random() < 0.4 ? 1 : 0);
      for (var i = 0; i < n; i++) {
        noise({
          at: i * (0.006 + Math.random() * 0.004),
          dur: 0.012 + Math.random() * 0.01,
          freq: 2000 + Math.random() * 2200,
          q: 1.4,
          gain: 0.16 + Math.random() * 0.14
        });
      }
      tone({ freq: jitter(190, 0.1), dur: 0.035, gain: 0.16, to: 120, glide: 'exp' });
    } else {
      noise({ dur: 0.01, freq: 3000 + Math.random() * 900, q: 1.6, gain: 0.08 });
    }
  }

  function meow(gain) {
    tone({
      freq: jitter(430, 0.04), to: 760, dur: 0.11, gain: gain || 0.16,
      type: 'triangle', vibrato: 12, vibRate: 7, lowpass: 2600, attack: 0.02
    });
    tone({
      at: 0.09, freq: 760, to: 470, dur: 0.19, gain: (gain || 0.16) * 0.85,
      type: 'triangle', vibrato: 16, vibRate: 8, lowpass: 2400, attack: 0.01
    });
  }

  function purr() {
    tone({ freq: 62, dur: 0.42, gain: 0.1, type: 'sawtooth', lowpass: 320, vibrato: 8, vibRate: 26, attack: 0.05 });
    noise({ dur: 0.38, freq: 240, q: 0.8, gain: 0.05, type: 'lowpass', attack: 0.05 });
  }

  function playCat(phase) {
    if (phase === 'down') {
      tone({ freq: jitter(640, 0.06), to: 880, dur: 0.05, gain: 0.2, type: 'triangle' });
      tone({ freq: 1040, dur: 0.012, gain: 0.05 });
      noise({ dur: 0.012, freq: 3200, q: 1.4, gain: 0.06 });
    } else {
      tone({ freq: 940, to: 720, dur: 0.04, gain: 0.08, type: 'triangle' });
    }
  }

  var PLAYERS = {
    click: playClick,
    tactile: playTactile,
    linear: playLinear,
    wood: playWood,
    slime: playSlime,
    waak: playWaak,
    cat: playCat
  };

  var Sound = {
    TYPES: TYPES,
    ensure: ensure,

    setVolume: function (v) {
      volume = Math.max(0, Math.min(1, v));
      if (master) master.gain.value = gainFromVolume();
    },
    getVolume: function () { return volume; },
    setMuted: function (m) {
      muted = !!m;
      if (master) master.gain.value = gainFromVolume();
    },
    isMuted: function () { return muted; },

    // type: 스위치 id, phase: 'down' | 'up', opt: {catFx:boolean, enter:boolean}
    play: function (type, phase, opt) {
      if (muted) return;
      if (!ensure()) return;
      var fn = PLAYERS[type] || playClick;
      var o = opt || {};
      try { fn(phase); } catch (e) { /* 합성 실패는 조용히 넘긴다 */ }

      if (phase !== 'up') return;
      var t = Date.now();
      keyStreak = (t - lastAt < 700) ? keyStreak + 1 : 0;
      lastAt = t;

      if (o.catFx) {
        if (type === 'cat') {
          if (Math.random() < 0.35) meow(0.14);
        } else if (Math.random() < 0.07) {
          meow(0.1);
        } else if (o.enter && Math.random() < 0.5) {
          purr();
        }
      }
    },

    meow: function () { if (!muted && ensure()) meow(0.2); },
    purr: function () { if (!muted && ensure()) purr(); }
  };

  global.KeySound = Sound;
})(window);
