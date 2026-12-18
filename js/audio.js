(function () {
  'use strict';

  var ctx = null;
  var masterGain = null;
  var noiseBuffer = null;
  var volume = 0.5;

  function ensureContext() {
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = volume;
      masterGain.connect(ctx.destination);

      // Pre-build a 0.4s white-noise buffer once so SFX allocate zero buffers at runtime
      var len = Math.floor(ctx.sampleRate * 0.4);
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

  function playTone(type, freqStart, freqEnd, duration, gainVal, delay) {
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
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.01);
  }

  function playNoise(duration, filterFreq, gainVal, q) {
    if (volume <= 0.001) return;
    var c = ensureContext();
    if (!c || !noiseBuffer) return;
    var t0 = c.currentTime;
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

    shockwave: function () {
      playTone('sawtooth', 520, 70, 0.35, 0.22);
      playNoise(0.24, 900, 0.2, 1.0);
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

    hit: function () {
      playTone('triangle', 1050, 640, 0.045, 0.11);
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
    }
  };
})();
