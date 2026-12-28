(function () {
  'use strict';

  var ctx = null;
  var masterGain = null;
  var noiseBuffer = null;
  var volume = 0.5;
  var lastHitAt = -1;

  function ensureContext() {
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = volume;
      masterGain.connect(ctx.destination);

      // Pre-build a 0.6s white-noise buffer once so SFX allocate zero buffers at runtime
      var len = Math.floor(ctx.sampleRate * 0.6);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function calcDistanceParams(dist, refDist, maxDist, minGain) {
    if (typeof dist !== 'number' || !isFinite(dist) || dist <= 0) {
      return { atten: 1, bright: 1 };
    }
    var span = Math.max(1, maxDist - refDist);
    var t = Math.min(1, Math.max(0, (dist - refDist) / span));
    return {
      atten: minGain + (1 - minGain) * Math.pow(1 - t, 1.55),
      bright: Math.pow(1 - t, 1.35)
    };
  }

  function playTone(type, freqStart, freqEnd, duration, gainVal, delay, lowpassFreq) {
    if (volume <= 0.001) return;
    var c = ensureContext();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    if (lowpassFreq > 0) {
      var lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lowpassFreq, t0);
      lp.Q.value = 0.7;
      g.connect(lp);
      lp.connect(masterGain);
    } else {
      g.connect(masterGain);
    }
    osc.start(t0);
    osc.stop(t0 + duration + 0.01);
  }

  function playNoise(duration, filterFreq, gainVal, q, delay) {
    if (volume <= 0.001) return;
    var c = ensureContext();
    if (!c || !noiseBuffer) return;
    var t0 = c.currentTime + (delay || 0);
    var src = c.createBufferSource();
    src.buffer = noiseBuffer;

    var filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    filter.Q.value = q || 1.2;

    var g = c.createGain();
    g.gain.setValueAtTime(gainVal, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(t0);
    src.stop(t0 + duration + 0.01);
  }

  window.SkyAudio = {
    unlock: function () {
      ensureContext();
    },

    setVolume: function (v) {
      volume = Math.max(0, Math.min(1, v));
      if (masterGain && ctx) {
        masterGain.gain.setValueAtTime(volume, ctx.currentTime);
      }
    },

    jump: function () {
      playTone('triangle', 190, 420, 0.13, 0.16);
    },

    doubleJump: function () {
      playTone('sine', 340, 760, 0.16, 0.18);
      playNoise(0.1, 1400, 0.09, 1.8);
    },

    jumpPad: function () {
      playTone('sawtooth', 220, 880, 0.25, 0.14);
      playTone('sine', 440, 1120, 0.22, 0.12, 0.03);
    },

    shoot: function () {
      playTone('square', 780, 220, 0.075, 0.09);
      playNoise(0.045, 2200, 0.05, 1.4);
    },

    plasmaFire: function () {
      playTone('sawtooth', 360, 110, 0.22, 0.18);
      playTone('sine', 620, 180, 0.18, 0.12);
    },

    explode: function () {
      playNoise(0.32, 320, 0.32, 0.7);
      playTone('sine', 150, 38, 0.34, 0.28);
    },

    grapple: function () {
      playTone('triangle', 480, 1150, 0.14, 0.16);
      playNoise(0.08, 2800, 0.06, 2.2);
    },

    reload: function () {
      playTone('triangle', 320, 480, 0.07, 0.12);
      playTone('triangle', 520, 780, 0.09, 0.12, 0.12);
    },

    heal: function () {
      playTone('sine', 440, 660, 0.14, 0.14);
      playTone('sine', 660, 990, 0.18, 0.14, 0.09);
    },

    pickup: function () {
      playTone('sine', 680, 1020, 0.09, 0.14);
      playTone('sine', 1020, 1360, 0.11, 0.12, 0.06);
    },

    hit: function (dist) {
      if (volume <= 0.001) return;
      var c = ensureContext();
      if (!c) return;
      if (lastHitAt >= 0 && c.currentTime - lastHitAt < 0.028) return;
      lastHitAt = c.currentTime;
      var p = calcDistanceParams(dist, 5, 65, 0.18);
      var lp = 1100 + 6400 * p.bright;
      playTone('triangle', 920 + 360 * p.bright, 360 + 180 * p.bright, 0.055 + 0.02 * (1 - p.bright), 0.16 * p.atten, 0, lp);
      playNoise(0.032, 1800 + 2200 * p.bright, 0.085 * p.atten * (0.35 + 0.65 * p.bright), 1.6, 0);
    },

    enemyDown: function (dist) {
      var p = calcDistanceParams(dist, 8, 70, 0.22);
      var lp = 950 + 5200 * p.bright;
      playTone('sawtooth', 520 + 120 * p.bright, 92, 0.24, 0.18 * p.atten, 0, lp);
      playTone('sine', 190, 52, 0.20, 0.16 * p.atten, 0, 0);
      playTone('triangle', 880, 1320, 0.09, 0.11 * (0.45 + 0.55 * p.atten), 0.02, 0);
      playNoise(0.22, 520 + 950 * p.bright, 0.18 * p.atten, 0.9, 0);
    },

    bossDefeat: function (dist) {
      var p = calcDistanceParams(dist, 14, 85, 0.45);
      var lp = 850 + 3800 * p.bright;
      playTone('sine', 175, 30, 0.78, 0.34 * p.atten, 0, 0);
      playTone('sawtooth', 320, 52, 0.58, 0.19 * p.atten, 0.05, lp);
      playNoise(0.52, 260 + 340 * p.bright, 0.30 * p.atten, 0.65, 0);
      playNoise(0.28, 1200 + 1200 * p.bright, 0.14 * p.atten, 1.2, 0.12);
      playTone('triangle', 523.25, 523.25, 0.18, 0.14 * (0.55 + 0.45 * p.atten), 0.14, 0);
      playTone('triangle', 659.25, 659.25, 0.18, 0.14 * (0.55 + 0.45 * p.atten), 0.24, 0);
      playTone('triangle', 783.99, 783.99, 0.20, 0.15 * (0.55 + 0.45 * p.atten), 0.34, 0);
      playTone('sine', 1046.5, 1046.5, 0.42, 0.18 * (0.55 + 0.45 * p.atten), 0.44, 0);
    },

    hurt: function () {
      playTone('sawtooth', 160, 65, 0.18, 0.24);
      playNoise(0.12, 600, 0.16, 1.0);
    },

    waveClear: function () {
      playTone('triangle', 440, 440, 0.12, 0.15, 0);
      playTone('triangle', 554, 554, 0.12, 0.15, 0.11);
      playTone('triangle', 659, 659, 0.14, 0.16, 0.22);
      playTone('triangle', 880, 880, 0.28, 0.18, 0.34);
    },

    step: function () {
      playNoise(0.035, 500, 0.035, 1.5);
    },

    uraToggle: function (toUra) {
      if (toUra) {
        playTone('sawtooth', 160, 72, 0.30, 0.14, 0, 900);
        playTone('triangle', 220, 440, 0.24, 0.10, 0.05, 1600);
        playNoise(0.18, 420, 0.09, 1.1, 0);
      } else {
        playTone('triangle', 360, 540, 0.16, 0.11, 0, 2400);
        playTone('sine', 520, 720, 0.18, 0.09, 0.06, 0);
      }
    },

    uraLocked: function () {
      playTone('square', 150, 118, 0.08, 0.09, 0, 720);
      playTone('square', 120, 92, 0.10, 0.09, 0.09, 640);
    },

    secretUnlock: function () {
      playTone('triangle', 523.25, 523.25, 0.11, 0.14, 0);
      playTone('triangle', 659.25, 659.25, 0.11, 0.14, 0.07);
      playTone('triangle', 783.99, 783.99, 0.12, 0.15, 0.14);
      playTone('triangle', 1046.5, 1046.5, 0.14, 0.16, 0.21);
      playTone('sine', 1318.5, 1318.5, 0.30, 0.18, 0.28);
    }
  };
})();
