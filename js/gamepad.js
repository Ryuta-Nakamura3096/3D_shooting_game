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

  F.hidePadVirtualCursor = function() {
    if (S.padHoveredEl) {
      S.padHoveredEl.classList.remove('pad-cursor-hover');
      var prevDesignItem = S.padHoveredEl.closest ? S.padHoveredEl.closest('.skin-design-item') : null;
      if (prevDesignItem) prevDesignItem.classList.remove('pad-hover');
      S.padHoveredEl = null;
    }
    S.padCursorVisible = false;
    if (D.padVirtualCursor) D.padVirtualCursor.classList.add('hidden');
  }

  F.getActivePadContainer = function() {
    var modalIds = ['guardModal', 'stageDecidedModal', 'controlsModal', 'settingsModal', 'resultModal', 'pauseModal'];
    for (var i = 0; i < modalIds.length; i++) {
      var mEl = document.getElementById(modalIds[i]);
      if (mEl && !mEl.classList.contains('hidden')) return mEl;
    }
    if (S.gameState === 'TITLE') return D.titlePage;
    if (S.gameState === 'NAME_ENTRY') return D.nameScreen;
    if (S.gameState === 'STAGE_SELECT') return D.stageScreen;
    if (S.gameState === 'MULTI_ROOM') return D.multiRoomScreen;
    if (S.gameState === 'MULTI_LOBBY' || S.gameState === 'ARENA_CHAR_SELECT') return D.multiLobbyScreen;
    if (S.gameState === 'ARENA_STAGE_SELECT' || S.gameState === 'MULTI_STAGE_VOTE') return D.arenaStageScreen;
    return null;
  }

  F.getPadFocusables = function(container) {
    if (!container || !container.querySelectorAll) return [];
    var raw = container.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])');
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var el = raw[i];
      if (!el || (el.closest && el.closest('.hidden'))) continue;
      var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (!rect || rect.width < 2 || rect.height < 2) continue;
      out.push(el);
    }
    return out;
  }

  F.setPadHoveredElement = function(el, snapCursorToCenter) {
    if (S.padHoveredEl !== el) {
      if (S.padHoveredEl) {
        S.padHoveredEl.classList.remove('pad-cursor-hover');
        var oldItem = S.padHoveredEl.closest ? S.padHoveredEl.closest('.skin-design-item') : null;
        if (oldItem) oldItem.classList.remove('pad-hover');
      }
      S.padHoveredEl = el || null;
      if (S.padHoveredEl) {
        S.padHoveredEl.classList.add('pad-cursor-hover');
        var newItem = S.padHoveredEl.closest ? S.padHoveredEl.closest('.skin-design-item') : null;
        if (newItem) newItem.classList.add('pad-hover');
      }
    }
    if (snapCursorToCenter && el && el.getBoundingClientRect) {
      var r = el.getBoundingClientRect();
      S.padCursorX = r.left + r.width * 0.5;
      S.padCursorY = r.top + r.height * 0.5;
    }
  }

  F.renderPadCursor = function() {
    var maxW = typeof window !== 'undefined' ? window.innerWidth : 1280;
    var maxH = typeof window !== 'undefined' ? window.innerHeight : 720;
    if (S.padCursorX < 6) S.padCursorX = 6;
    if (S.padCursorX > maxW - 6) S.padCursorX = maxW - 6;
    if (S.padCursorY < 6) S.padCursorY = 6;
    if (S.padCursorY > maxH - 6) S.padCursorY = maxH - 6;
    S.padCursorVisible = true;
    if (D.padVirtualCursor) {
      D.padVirtualCursor.style.transform = 'translate3d(' + S.padCursorX.toFixed(1) + 'px,' + S.padCursorY.toFixed(1) + 'px,0)';
      D.padVirtualCursor.classList.remove('hidden');
    }
  }

  F.hitTestPadCursor = function(container) {
    if (!container) return null;
    if (typeof document.elementFromPoint !== 'function') return null;
    var raw = document.elementFromPoint(S.padCursorX, S.padCursorY);
    if (!raw || !container.contains(raw)) return null;
    var match = raw.closest ? raw.closest('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])') : null;
    return (match && container.contains(match)) ? match : null;
  }

  F.snapPadCursorDpad = function(dx, dy, container) {
    var list = F.getPadFocusables(container);
    if (list.length === 0) return;

    if (!S.padHoveredEl || list.indexOf(S.padHoveredEl) < 0) {
      // Pick closest to cursor first (or first item)
      var bestInit = list[0];
      var bestInitDist = Infinity;
      for (var ii = 0; ii < list.length; ii++) {
        var ir = list[ii].getBoundingClientRect();
        var icx = ir.left + ir.width * 0.5;
        var icy = ir.top + ir.height * 0.5;
        var id = (icx - S.padCursorX) * (icx - S.padCursorX) + (icy - S.padCursorY) * (icy - S.padCursorY);
        if (id < bestInitDist) {
          bestInitDist = id;
          bestInit = list[ii];
        }
      }
      F.setPadHoveredElement(bestInit, true);
      F.renderPadCursor();
      return;
    }

    var curRect = S.padHoveredEl.getBoundingClientRect();
    var cx = curRect.left + curRect.width * 0.5;
    var cy = curRect.top + curRect.height * 0.5;
    var best = null;
    var bestScore = Infinity;

    for (var i = 0; i < list.length; i++) {
      var cand = list[i];
      if (cand === S.padHoveredEl) continue;
      var cr = cand.getBoundingClientRect();
      var tx = cr.left + cr.width * 0.5;
      var ty = cr.top + cr.height * 0.5;
      var vx = tx - cx;
      var vy = ty - cy;
      var primary = vx * dx + vy * dy;
      if (primary <= 4) continue;
      var ortho = Math.abs(vx * dy + vy * dx);
      var score = primary + ortho * 2.4;
      if (score < bestScore) {
        bestScore = score;
        best = cand;
      }
    }

    if (best) {
      F.setPadHoveredElement(best, true);
      F.renderPadCursor();
    }
  }

  F.clickPadHoveredElement = function() {
    var el = S.padHoveredEl;
    if (!el) return false;
    var tag = (el.tagName || '').toUpperCase();
    if (tag === 'INPUT' && el.type !== 'button' && el.type !== 'submit' && el.type !== 'checkbox' && el.type !== 'radio') {
      if (typeof el.focus === 'function') el.focus();
      return true;
    }
    if (tag === 'SELECT') {
      if (typeof el.focus === 'function') el.focus();
      return true;
    }
    S.padSyntheticClick = true;
    try {
      if (typeof el.click === 'function') el.click();
    } finally {
      S.padSyntheticClick = false;
    }
    return true;
  }

  F.pollGamepadMenuCursor = function(gp, dt, container, justPressed) {
    if (!container) return false;

    // Pick whichever stick (Left or Right) has larger movement beyond deadzone
    var lx = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
    var ly = gp.axes && gp.axes.length > 1 ? gp.axes[1] : 0;
    var rx = gp.axes && gp.axes.length > 2 ? gp.axes[2] : 0;
    var ry = gp.axes && gp.axes.length > 3 ? gp.axes[3] : 0;
    var lMag = Math.hypot(lx, ly);
    var rMag = Math.hypot(rx, ry);
    var sx = rMag > lMag ? rx : lx;
    var sy = rMag > lMag ? ry : ly;
    var mag = Math.max(lMag, rMag);

    var moved = false;
    if (mag > 0.16) {
      var norm = Math.min(1, (mag - 0.16) / 0.84);
      var speed = 680 * (0.28 + 0.72 * norm * norm) * dt;
      S.padCursorX += (sx / mag) * speed;
      S.padCursorY += (sy / mag) * speed;
      F.renderPadCursor();
      F.setPadHoveredElement(F.hitTestPadCursor(container), false);
      S.lastInputSource = 'pad';
      moved = true;
    }

    // D-Pad 4-way snapping (or range slider step adjustment)
    var dLeft = F.isPadBtnPressed(gp, 14);
    var dRight = F.isPadBtnPressed(gp, 15);
    var dUp = F.isPadBtnPressed(gp, 12);
    var dDown = F.isPadBtnPressed(gp, 13);
    var dx = (dRight ? 1 : 0) - (dLeft ? 1 : 0);
    var dy = (dDown ? 1 : 0) - (dUp ? 1 : 0);

    var dpadEdgeX = dx !== 0 && dx !== S.padDpadLatchX;
    var dpadEdgeY = dy !== 0 && dy !== S.padDpadLatchY;
    S.padDpadLatchX = dx;
    S.padDpadLatchY = dy;

    if (dpadEdgeX || dpadEdgeY) {
      S.lastInputSource = 'pad';
      var isRange = S.padHoveredEl && S.padHoveredEl.tagName === 'INPUT' && S.padHoveredEl.type === 'range';
      if (isRange && dpadEdgeX) {
        var step = parseFloat(S.padHoveredEl.step) || 1;
        var min = parseFloat(S.padHoveredEl.min);
        var max = parseFloat(S.padHoveredEl.max);
        var cur = parseFloat(S.padHoveredEl.value) || 0;
        var nextVal = cur + dx * step;
        if (!isNaN(min)) nextVal = Math.max(min, nextVal);
        if (!isNaN(max)) nextVal = Math.min(max, nextVal);
        S.padHoveredEl.value = String(nextVal);
        if (typeof Event === 'function') S.padHoveredEl.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        F.snapPadCursorDpad(dpadEdgeX ? dx : 0, dpadEdgeY && !dpadEdgeX ? dy : 0, container);
      }
      moved = true;
    }

    if (S.padHoveredEl && !container.contains(S.padHoveredEl)) {
      F.setPadHoveredElement(null, false);
    }

    if (justPressed(0) && S.padCursorVisible && S.padHoveredEl) {
      S.lastInputSource = 'pad';
      F.clickPadHoveredElement();
      return true;
    }

    return false;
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
    } else {
      if (F.isCharSelectScreen() && !S.rumUnlocked) {
        if (S.secretPadTimer > 0) {
          S.secretPadTimer -= dt;
          if (S.secretPadTimer <= 0) S.secretPadStep = 0;
        }
        var pToken = '';
        if (justPressed(5) || justPressed(7) || justPressed(11)) pToken = 'R';
        else if (justPressed(2)) pToken = 'X';
        else if (justPressed(3)) pToken = 'Y';
        else if (justPressed(0)) pToken = 'A';
        else if (justPressed(1)) pToken = 'B';
        var otherPressed = justPressed(4) || justPressed(6) || justPressed(8) || justPressed(9) ||
          justPressed(12) || justPressed(13) || justPressed(14) || justPressed(15);

        var consumeSecret = false;
        var SECRET_PAD = 'RXYABBA';
        if (S.secretPadStep === 0) {
          if (pToken === 'R') {
            S.secretPadStep = 1;
            S.secretPadTimer = 4.0;
            consumeSecret = true;
          }
        } else if (pToken || otherPressed) {
          if (pToken && pToken === SECRET_PAD.charAt(S.secretPadStep)) {
            S.secretPadStep++;
            S.secretPadTimer = 4.0;
            consumeSecret = true;
            if (S.secretPadStep >= SECRET_PAD.length) {
              F.unlockSecretRumChar();
            }
          } else if (pToken === 'R') {
            S.secretPadStep = 1;
            S.secretPadTimer = 4.0;
            consumeSecret = true;
          } else {
            S.secretPadStep = 0;
            S.secretPadTimer = 0;
          }
        }

        if (consumeSecret) {
          for (var si = 0; si < 17; si++) {
            S.prevPadBtns[si] = F.isPadBtnPressed(gp, si) ? 1 : 0;
          }
          return;
        }
      }

      var padContainer = F.getActivePadContainer();
      var cursorClicked = F.pollGamepadMenuCursor(gp, dt, padContainer, justPressed);
      if (cursorClicked) {
        if (S.gameState === stateBefore) {
          for (var ci = 0; ci < 17; ci++) {
            S.prevPadBtns[ci] = F.isPadBtnPressed(gp, ci) ? 1 : 0;
          }
        }
        return;
      }

      if (S.gameState === 'TITLE') {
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
        } else if (justPressed(0) || justPressed(9)) {
          F.startStage(S.selectedStage);
        } else if (justPressed(1)) {
          F.goToNameScreen();
        }
      } else if (S.gameState === 'MULTI_ROOM') {
        if (justPressed(1)) F.goToStageScreen();
      } else if (S.gameState === 'ARENA_CHAR_SELECT') {
        if (justPressed(2)) {
          S.soloColor = (S.soloColor + 1) % 7;
          F.renderLobbyUI();
        }
        if (justPressed(0) || justPressed(9)) {
          F.goToArenaStageScreen();
        } else if (justPressed(1)) {
          F.goToStageScreen();
        }
      } else if (S.gameState === 'MULTI_LOBBY') {
        if (justPressed(1)) {
          if (M) M.disconnect();
          F.goToMultiRoomScreen();
        }
      } else if (S.gameState === 'ARENA_STAGE_SELECT' || S.gameState === 'MULTI_STAGE_VOTE') {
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
        if (justPressed(9) || justPressed(1) || (justPressed(0) && !S.padHoveredEl)) {
          F.enterPlaying();
        } else if (justPressed(3)) {
          if (F.isCoopActive()) M.sendBackLobby();
          else if (S.gameMode === 'arena') F.goToArenaCharScreen();
        } else if (justPressed(2) && !F.isCoopActive()) {
          F.resetRun(S.gameMode);
          F.enterPlaying();
        }
      } else if (S.gameState === 'RESULT') {
        // Result screen requires explicit virtual cursor / D-Pad selection + A click (no instant blind exit)
      }
    }

    if (S.gameState === stateBefore) {
      for (var i = 0; i < 17; i++) {
        S.prevPadBtns[i] = F.isPadBtnPressed(gp, i) ? 1 : 0;
      }
    }
  }

  F.isMenuPadState = function() {
    return S.gameState !== 'PLAYING';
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
    if (D.pauseEscBadge) {
      D.pauseEscBadge.classList.toggle('hidden', found);
    }
    if (F.isMenuPadState()) {
      F.startPadMenuPoll(true);
    }
    if (!found) {
      S.prevPadBtns.fill(0);
      F.hidePadVirtualCursor();
    }
  }

  F.padMenuTick = function() {
    if (!S.padMenuRafId || !F.isMenuPadState()) {
      S.padMenuRafId = 0;
      return;
    }
    // Avoid double-polling when the main loop (F.tick) is already polling during PAUSED/RESULT
    if (!(S.rafId && (S.gameState === 'PAUSED' || S.gameState === 'RESULT'))) {
      F.pollGamepad(0.016);
    }
    if (S.padMenuRafId && F.isMenuPadState()) {
      S.padMenuRafId = requestAnimationFrame(F.padMenuTick);
    }
  }

  F.startPadMenuPoll = function(skipSnapshot) {
    if (S.padMenuRafId || !F.isMenuPadState()) return;
    if (!skipSnapshot) F.syncPadButtonsSnapshot();
    S.padMenuRafId = requestAnimationFrame(F.padMenuTick);
  }

  F.stopPadMenuPoll = function() {
    if (S.padMenuRafId) {
      cancelAnimationFrame(S.padMenuRafId);
      S.padMenuRafId = 0;
    }
  }

})();
