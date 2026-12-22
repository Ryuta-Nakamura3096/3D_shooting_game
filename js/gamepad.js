// SKY CORE — W3C Standard Gamepad Polling & Menu Navigation
(function () {
  'use strict';

  var G = window.SkyCore;
  var C = G.C;
  var D = G.dom;
  var S = G.state;
  var P = G.pools;
  var F = G.fn;
  var R = window.SkyRenderer;
  var W = window.SkyWorld;
  var A = window.SkyAudio;
  var M = window.SkyMulti;

  F.isPadBtnPressed = function(gp, idx) {
    var b = gp.buttons && gp.buttons[idx];
    if (!b) return false;
    var thresh = idx === 6 ? 0.35 : (idx === 7 ? 0.25 : 0.5);
    return !!(b.pressed || b.value > thresh);
  }

  F.getActiveGamepad = function() {
    if (!navigator.getGamepads) return null;
    var list = navigator.getGamepads();
    if (!list) return null;
    var len = Math.min(4, list.length);
    var firstStd = null;
    var firstAny = null;

    for (var i = 0; i < len; i++) {
      var g = list[i];
      if (!g || !g.connected) continue;
      if (!firstAny) firstAny = g;
      if (g.mapping === 'standard' && !firstStd) firstStd = g;

      var activeNow = false;
      var blen = Math.min(17, g.buttons ? g.buttons.length : 0);
      for (var b = 0; b < blen; b++) {
        if (g.buttons[b].pressed || g.buttons[b].value > 0.2) {
          activeNow = true;
          break;
        }
      }
      if (!activeNow && g.axes) {
        var alen = Math.min(4, g.axes.length);
        for (var a = 0; a < alen; a++) {
          if (Math.abs(g.axes[a]) > 0.25) {
            activeNow = true;
            break;
          }
        }
      }
      if (activeNow) {
        S.activePadIndex = i;
        S.lastInputSource = 'pad';
        return g;
      }
    }

    if (S.activePadIndex >= 0 && S.activePadIndex < len && list[S.activePadIndex] && list[S.activePadIndex].connected) {
      return list[S.activePadIndex];
    }
    return firstStd || firstAny;
  }

  F.syncPadButtonsSnapshot = function() {
    var gp = F.getActiveGamepad();
    for (var i = 0; i < 17; i++) {
      S.prevPadBtns[i] = gp && F.isPadBtnPressed(gp, i) ? 1 : 0;
    }
  }

  F.rumblePad = function(durationMs, weakMag, strongMag) {
    if (S.lastInputSource !== 'pad') return;
    var gp = F.getActiveGamepad();
    if (!gp || !gp.vibrationActuator || typeof gp.vibrationActuator.playEffect !== 'function') return;
    try {
      gp.vibrationActuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: durationMs,
        weakMagnitude: weakMag,
        strongMagnitude: strongMag
      }).catch(function () {});
    } catch (e) {}
  }

  F.selectGameMode = function(mode) {
    F.highlightStageButton(mode);
  }

  F.pollGamepad = function(dt) {
    S.padMoveX = 0;
    S.padMoveZ = 0;
    S.padFireHeld = false;
    S.padHealHeld = false;
    S.padGhostUp = false;
    S.padGhostDown = false;

    var gp = F.getActiveGamepad();
    if (!gp) {
      if (S.padConnected) F.updateGamepadBadge();
      return;
    }
    if (!S.padConnected) F.updateGamepadBadge();

    var stateBefore = S.gameState;

    function justPressed(idx) {
      return F.isPadBtnPressed(gp, idx) && !S.prevPadBtns[idx];
    }

    if (S.gameState === 'PLAYING') {
      // Left Stick: Movement (radial deadzone 0.16)
      var lx = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
      var ly = gp.axes && gp.axes.length > 1 ? gp.axes[1] : 0;
      var lMag = Math.hypot(lx, ly);
      if (lMag > 0.16) {
        var lScale = Math.min(1, (lMag - 0.16) / 0.84) / lMag;
        S.padMoveX = lx * lScale;
        S.padMoveZ = ly * lScale;
        S.lastInputSource = 'pad';
      }

      // Right Stick: Camera Look (radial deadzone 0.14 + precision curve)
      var rx = gp.axes && gp.axes.length > 2 ? gp.axes[2] : 0;
      var ry = gp.axes && gp.axes.length > 3 ? gp.axes[3] : 0;
      var rMag = Math.hypot(rx, ry);
      if (rMag > 0.14) {
        var rNorm = Math.min(1, (rMag - 0.14) / 0.86);
        var rCurve = Math.pow(rNorm, 1.65) / rMag;
        S.player.yaw -= rx * rCurve * 3.3 * S.settings.padSens * dt;
        S.player.pitch -= ry * rCurve * 2.35 * S.settings.padSens * dt;
        var lim = 1.518;
        if (S.player.pitch > lim) S.player.pitch = lim;
        if (S.player.pitch < -lim) S.player.pitch = -lim;
        S.lastInputSource = 'pad';
      }

      // RT/R2: Pulse Rifle (or Ghost Up), LT/L2: Plasma Bomb (or Ghost Down)
      if (F.isCoopActive() && !S.localAlive) {
        S.padGhostUp = F.isPadBtnPressed(gp, 7) || F.isPadBtnPressed(gp, 0);
        S.padGhostDown = F.isPadBtnPressed(gp, 6) || F.isPadBtnPressed(gp, 1);
      } else {
        S.padFireHeld = F.isPadBtnPressed(gp, 7);
        if (justPressed(6)) F.firePlasmaBomb();

        // A/Cross or L3: Jump / Double Jump
        if (justPressed(0) || justPressed(10)) F.performJump();

        // LB/L1: Grapple Hook, X/Square: Reload
        if (justPressed(4)) F.triggerGrapple();
        if (justPressed(2)) F.startReload();

        // RB/R1, Y/Triangle, or D-Pad Up: 0.5s Hold-to-Heal
        S.padHealHeld = F.isPadBtnPressed(gp, 5) || F.isPadBtnPressed(gp, 3) || F.isPadBtnPressed(gp, 12);
      }

      // Menu/Options: Pause, View/Share: Controls Overlay, D-Pad Down: Perf Monitor
      if (justPressed(9)) {
        F.pauseGame();
      } else {
        if (justPressed(8)) {
          S.showControlsOverlay = !S.showControlsOverlay;
          D.controlsOverlay.classList.toggle('hidden', !S.showControlsOverlay);
        }
        if (justPressed(13)) {
          S.showPerf = !S.showPerf;
          D.perfPill.classList.toggle('hidden', !S.showPerf);
        }
      }
    } else if (S.gameState === 'TITLE') {
      if (justPressed(0) || justPressed(9)) {
        F.goToNameScreen();
      }
    } else if (S.gameState === 'NAME_ENTRY') {
      if (justPressed(0) || justPressed(9)) {
        F.goToStageScreen();
      } else if (justPressed(1)) {
        F.goToTitleScreen();
      }
    } else if (S.gameState === 'STAGE_SELECT') {
      if (F.isStageModalOpen()) {
        if (justPressed(1)) F.closeStageModals();
        return;
      }
      var sx = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
      var stickHoriz = Math.abs(sx) > 0.55;
      var stickSwitch = stickHoriz && !S.padMenuStickLatch;
      S.padMenuStickLatch = stickHoriz;

      if (justPressed(14) || justPressed(15) || stickSwitch) {
        var gpOrder = ['arena', 'multi', 'free'];
        var gpIdx = gpOrder.indexOf(S.selectedStage);
        if (gpIdx < 0) gpIdx = 0;
        var gpDir = (justPressed(14) || (stickSwitch && sx < 0)) ? -1 : 1;
        F.highlightStageButton(gpOrder[(gpIdx + gpDir + gpOrder.length) % gpOrder.length], true);
      }
      if (justPressed(0) || justPressed(9)) {
        F.startStage(S.selectedStage);
      } else if (justPressed(1)) {
        F.goToNameScreen();
      }
    } else if (S.gameState === 'ARENA_CHAR_SELECT') {
      var cx = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
      var cHoriz = Math.abs(cx) > 0.55;
      var cSwitch = cHoriz && !S.padMenuStickLatch;
      S.padMenuStickLatch = cHoriz;

      if (justPressed(14) || (cSwitch && cx < 0)) {
        S.soloDesign = (S.soloDesign + 2) % 3;
        F.applyCharacterDesignStats(S.soloDesign);
        F.renderLobbyUI();
      } else if (justPressed(15) || (cSwitch && cx > 0)) {
        S.soloDesign = (S.soloDesign + 1) % 3;
        F.applyCharacterDesignStats(S.soloDesign);
        F.renderLobbyUI();
      }
      if (justPressed(2)) {
        S.soloColor = (S.soloColor + 1) % 7;
        F.renderLobbyUI();
      }
      if (justPressed(0) || justPressed(9)) {
        F.goToArenaStageScreen();
      } else if (justPressed(1)) {
        F.goToStageScreen();
      }
    } else if (S.gameState === 'ARENA_STAGE_SELECT' || S.gameState === 'MULTI_STAGE_VOTE') {
      var ax = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
      var aHoriz = Math.abs(ax) > 0.55;
      var aSwitch = aHoriz && !S.padMenuStickLatch;
      S.padMenuStickLatch = aHoriz;

      if (justPressed(14) || (aSwitch && ax < 0)) {
        F.cycleArenaMap(-1);
      } else if (justPressed(15) || (aSwitch && ax > 0)) {
        F.cycleArenaMap(1);
      }
      if (justPressed(0) || justPressed(9)) {
        F.startArenaMap(S.selectedArenaMap);
      } else if (justPressed(1)) {
        if (S.gameState === 'MULTI_STAGE_VOTE') {
          F.stopMultiTimers();
          if (M) M.disconnect();
          F.resetArenaStageScreenToSolo();
          F.goToMultiRoomScreen();
        } else {
          F.goToArenaCharScreen();
        }
      }
    } else if (S.gameState === 'PAUSED') {
      if (justPressed(0) || justPressed(9) || justPressed(1)) {
        F.enterPlaying();
      } else if (justPressed(3)) {
        if (F.isCoopActive()) M.sendBackLobby();
        else if (S.gameMode === 'arena') F.goToArenaCharScreen();
      } else if (justPressed(2) && !F.isCoopActive()) {
        F.resetRun(S.gameMode);
        F.enterPlaying();
      }
    } else if (S.gameState === 'RESULT') {
      if (justPressed(0) || justPressed(9)) {
        if (F.isCoopActive()) {
          M.sendBackLobby();
        } else if (S.gameMode === 'arena') {
          F.goToArenaCharScreen();
        } else {
          F.resetRun(S.gameMode);
          F.enterPlaying();
        }
      } else if (justPressed(2) && !F.isCoopActive()) {
        F.resetRun(S.gameMode);
        F.enterPlaying();
      } else if (justPressed(3) && !document.getElementById('nextStageBtn').classList.contains('hidden')) {
        var nextMap = F.getNextArenaMap(S.currentArenaMap);
        if (nextMap && !F.isCoopActive()) {
          D.resultModal.classList.add('hidden');
          F.startArenaMap(nextMap);
        }
      } else if (justPressed(1)) {
        if (F.isCoopActive()) M.sendBackLobby();
        else if (S.gameMode === 'arena') F.goToArenaCharScreen();
        else F.goToStageScreen();
      }
    }

    if (S.gameState === stateBefore) {
      for (var i = 0; i < 17; i++) {
        S.prevPadBtns[i] = F.isPadBtnPressed(gp, i) ? 1 : 0;
      }
    }
  }

  F.isMenuPadState = function() {
    return S.gameState === 'TITLE' || S.gameState === 'NAME_ENTRY' || S.gameState === 'STAGE_SELECT' || S.gameState === 'ARENA_CHAR_SELECT' || S.gameState === 'ARENA_STAGE_SELECT' || S.gameState === 'MULTI_ROOM' || S.gameState === 'MULTI_LOBBY' || S.gameState === 'MULTI_STAGE_VOTE';
  }

  F.updateGamepadBadge = function() {
    var list = navigator.getGamepads ? navigator.getGamepads() : null;
    var found = false;
    if (list) {
      for (var i = 0; i < Math.min(4, list.length); i++) {
        if (list[i] && list[i].connected) {
          found = true;
          break;
        }
      }
    }
    S.padConnected = found;
    var badgeTxt = found ? 'PAD: 接続中' : 'PAD: 未検出';
    if (D.menuGamepadBadge) {
      D.menuGamepadBadge.textContent = badgeTxt;
      D.menuGamepadBadge.classList.toggle('connected', found);
    }
    if (found && F.isMenuPadState()) {
      F.startPadMenuPoll();
    } else if (!found) {
      F.stopPadMenuPoll();
    }
  }

  F.padMenuTick = function() {
    if (!S.padMenuRafId || !F.isMenuPadState()) {
      S.padMenuRafId = 0;
      return;
    }
    F.pollGamepad(0.016);
    if (S.padMenuRafId && F.isMenuPadState()) {
      S.padMenuRafId = requestAnimationFrame(F.padMenuTick);
    }
  }

  F.startPadMenuPoll = function() {
    if (S.padMenuRafId || !F.isMenuPadState()) return;
    F.syncPadButtonsSnapshot();
    S.padMenuRafId = requestAnimationFrame(F.padMenuTick);
  }

  F.stopPadMenuPoll = function() {
    if (S.padMenuRafId) {
      cancelAnimationFrame(S.padMenuRafId);
      S.padMenuRafId = 0;
    }
  }

})();
