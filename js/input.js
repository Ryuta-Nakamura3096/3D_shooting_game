// SKY CORE — DOM, Pointer Lock, Keyboard, Settings & Modal Events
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

  F.bindEvents = function() {
    window.addEventListener('resize', function () {
      R.resize();
    });

    document.addEventListener('pointerlockchange', function () {
      var locked = document.pointerLockElement === D.canvas;
      if (locked) {
        S.awaitingLockClick = false;
        if (S.gameState === 'PAUSED') {
          D.pauseModal.classList.add('hidden');
          S.gameState = 'PLAYING';
        }
      } else if (S.gameState === 'PLAYING') {
        F.pauseGame();
      }
    });

    document.addEventListener('pointerlockerror', function () {
      S.awaitingLockClick = true;
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && S.gameState === 'PLAYING' && !F.isCoopActive()) {
        F.pauseGame();
      }
    });

    window.addEventListener('blur', function () {
      if (S.gameState === 'PLAYING' && !F.isCoopActive()) {
        F.pauseGame();
      }
    });

    document.addEventListener('mousemove', function (e) {
      if (S.gameState !== 'PLAYING') {
        S.lastInputSource = 'kb';
        if (S.padCursorVisible && F.hidePadVirtualCursor) F.hidePadVirtualCursor();
        return;
      }
      if (document.pointerLockElement !== D.canvas) return;
      S.lastInputSource = 'kb';
      var s = 0.0021 * S.settings.sens;
      S.player.yaw -= e.movementX * s;
      S.player.pitch -= e.movementY * s;
      var limit = 1.518; // ~87 degrees
      if (S.player.pitch > limit) S.player.pitch = limit;
      if (S.player.pitch < -limit) S.player.pitch = -limit;
    });

    D.canvas.addEventListener('mousedown', function (e) {
      S.lastInputSource = 'kb';
      if (S.gameState === 'PLAYING') {
        if (document.pointerLockElement !== D.canvas) {
          F.requestLockSafe();
        }
        if (e.button === 0) {
          S.mouseLeft = true;
          S.crosshairAmmoTimer = 0.75;
          if (S.player.fireCooldown <= 0) F.firePulseRifle();
        } else if (e.button === 2) {
          S.mouseRight = true;
          F.firePlasmaBomb();
        }
      } else if (S.gameState === 'PAUSED' && S.awaitingLockClick) {
        F.enterPlaying();
      }
    });

    window.addEventListener('mouseup', function (e) {
      if (e.button === 0) S.mouseLeft = false;
      if (e.button === 2) S.mouseRight = false;
    });

    D.canvas.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });

    // Strictly block keyboard input on the Clear / Game Over result screen
    window.addEventListener('keydown', function (e) {
      if (S.gameState === 'RESULT') {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    window.addEventListener('keyup', function (e) {
      if (S.gameState === 'RESULT') {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    window.addEventListener('keydown', function (e) {
      var code = e.code;
      var inNameInput = document.activeElement === D.playerNameInput;

      if (S.gameState === 'TITLE') {
        if ((code === 'Enter' || code === 'Space') && !e.repeat) {
          e.preventDefault();
          S.lastInputSource = 'kb';
          F.goToNameScreen();
        }
        return;
      }

      if (S.gameState === 'NAME_ENTRY') {
        if (code === 'Escape' && !e.repeat) {
          e.preventDefault();
          F.goToTitleScreen();
          return;
        }
        if (inNameInput) return;
      }

      if (S.gameState === 'STAGE_SELECT') {
        if (F.isStageModalOpen()) {
          if (code === 'Escape' && !e.repeat) {
            e.preventDefault();
            F.closeStageModals();
          }
          return;
        }
        if (code === 'Escape' && !e.repeat) {
          e.preventDefault();
          F.goToNameScreen();
          return;
        }
        if (code === 'ArrowLeft' || code === 'ArrowRight') {
          e.preventDefault();
          var order = ['arena', 'multi', 'free'];
          var curIdx = order.indexOf(S.selectedStage);
          if (curIdx < 0) curIdx = 0;
          var nextIdx = (curIdx + (code === 'ArrowRight' ? 1 : -1) + order.length) % order.length;
          F.highlightStageButton(order[nextIdx], true);
          return;
        }
        if ((code === 'Enter' || code === 'Space') && !e.repeat) {
          e.preventDefault();
          F.startStage(S.selectedStage);
          return;
        }
      }

      if (S.gameState === 'MULTI_ROOM') {
        if (code === 'Escape' && !e.repeat) {
          e.preventDefault();
          F.goToStageScreen();
          return;
        }
        if (document.activeElement === D.joinRoomCodeInput) return;
      }

      if (F.isCharSelectScreen() && !S.rumUnlocked && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        var kch = (typeof e.key === 'string' && e.key.length === 1) ? e.key.toLowerCase() : '';
        if (/^[a-z]$/.test(kch)) {
          S.secretKbBuf = (S.secretKbBuf + kch).slice(-7);
          if (S.secretKbBuf === 'rumabba') {
            F.unlockSecretRumChar();
            return;
          }
        }
      }

      if (S.gameState === 'ARENA_CHAR_SELECT') {
        if (code === 'Escape' && !e.repeat) {
          e.preventDefault();
          F.goToStageScreen();
          return;
        }
        if (code === 'ArrowLeft' || code === 'ArrowRight') {
          e.preventDefault();
          var dCount = S.rumUnlocked ? 4 : 3;
          S.soloDesign = (S.soloDesign + (code === 'ArrowRight' ? 1 : -1) + dCount) % dCount;
          F.applyCharacterDesignStats(S.soloDesign);
          F.renderLobbyUI();
          return;
        }
        if ((code === 'Enter' || code === 'Space') && !e.repeat) {
          e.preventDefault();
          F.goToArenaStageScreen();
          return;
        }
      }

      if (S.gameState === 'MULTI_LOBBY') {
        if (code === 'Escape' && !e.repeat) {
          e.preventDefault();
          if (M) M.disconnect();
          F.goToMultiRoomScreen();
          return;
        }
      }

      if (S.gameState === 'ARENA_STAGE_SELECT' || S.gameState === 'MULTI_STAGE_VOTE') {
        if (code === 'Escape' && !e.repeat) {
          e.preventDefault();
          if (S.gameState === 'MULTI_STAGE_VOTE') {
            F.stopMultiTimers();
            if (M) M.disconnect();
            F.resetArenaStageScreenToSolo();
            F.goToMultiRoomScreen();
          } else {
            F.goToArenaCharScreen();
          }
          return;
        }
        if (code === 'ArrowLeft') {
          e.preventDefault();
          F.cycleArenaMap(-1);
          return;
        }
        if (code === 'ArrowRight') {
          e.preventDefault();
          F.cycleArenaMap(1);
          return;
        }
        if ((code === 'Enter' || code === 'Space') && !e.repeat) {
          e.preventDefault();
          F.startArenaMap(S.selectedArenaMap);
          return;
        }
      }

      if (code === 'Tab' && S.gameState === 'PLAYING') {
        e.preventDefault();
        S.showControlsOverlay = !S.showControlsOverlay;
        D.controlsOverlay.classList.toggle('hidden', !S.showControlsOverlay);
        return;
      }
      if (code === 'Space' && S.gameState === 'PLAYING') {
        e.preventDefault();
        S.keys.Space = true;
        S.lastInputSource = 'kb';
        if (!e.repeat) F.performJump();
        return;
      }
      if (code === 'Escape') {
        if (S.gameState === 'PLAYING') {
          F.pauseGame();
        } else if (S.gameState === 'PAUSED') {
          F.enterPlaying();
        }
        return;
      }

      S.keys[code] = true;
      S.lastInputSource = 'kb';

      if (S.gameState !== 'PLAYING' || e.repeat) return;
      if (code === 'KeyE') F.triggerGrapple();
      else if (code === 'KeyR') F.startReload();
      else if (code === 'KeyH') {
        S.showPerf = !S.showPerf;
        D.perfPill.classList.toggle('hidden', !S.showPerf);
      }
    });

    window.addEventListener('keyup', function (e) {
      S.keys[e.code] = false;
    });

    window.addEventListener('gamepadconnected', function () {
      F.updateGamepadBadge();
    });

    window.addEventListener('gamepaddisconnected', function () {
      S.activePadIndex = -1;
      F.updateGamepadBadge();
    });

    // Mode Selection
    var modeBtns = document.querySelectorAll('.mode-btn');
    for (var i = 0; i < modeBtns.length; i++) {
      modeBtns[i].addEventListener('click', function () {
        F.selectGameMode(this.getAttribute('data-mode') || 'arena');
      });
    }

    // Settings Sync (Title & Pause)
    var titleQuality = document.getElementById('titleQualitySelect');
    var pauseQuality = document.getElementById('pauseQualitySelect');
    var titleSens = document.getElementById('titleSensRange');
    var pauseSens = document.getElementById('pauseSensRange');
    var titleSensVal = document.getElementById('titleSensVal');
    var pauseSensVal = document.getElementById('pauseSensVal');
    var titlePadSens = document.getElementById('titlePadSensRange');
    var pausePadSens = document.getElementById('pausePadSensRange');
    var titlePadSensVal = document.getElementById('titlePadSensVal');
    var pausePadSensVal = document.getElementById('pausePadSensVal');
    var titleVol = document.getElementById('titleVolRange');
    var pauseVol = document.getElementById('pauseVolRange');
    var titleVolVal = document.getElementById('titleVolVal');
    var pauseVolVal = document.getElementById('pauseVolVal');

    function applySettingsUI() {
      titleQuality.value = S.settings.quality;
      pauseQuality.value = S.settings.quality;
      R.setQuality(parseFloat(S.settings.quality));

      titleSens.value = String(S.settings.sens);
      pauseSens.value = String(S.settings.sens);
      titleSensVal.textContent = S.settings.sens.toFixed(1);
      pauseSensVal.textContent = S.settings.sens.toFixed(1);

      titlePadSens.value = String(S.settings.padSens);
      pausePadSens.value = String(S.settings.padSens);
      titlePadSensVal.textContent = S.settings.padSens.toFixed(1);
      pausePadSensVal.textContent = S.settings.padSens.toFixed(1);

      var pct = Math.round(S.settings.volume * 100);
      titleVol.value = String(pct);
      pauseVol.value = String(pct);
      titleVolVal.textContent = pct + '%';
      pauseVolVal.textContent = pct + '%';
      A.setVolume(S.settings.volume);
    }

    function onQualityChange(val) {
      S.settings.quality = val;
      applySettingsUI();
      F.saveSettings();
    }
    function onSensChange(val) {
      S.settings.sens = parseFloat(val) || 1.0;
      applySettingsUI();
      F.saveSettings();
    }
    function onPadSensChange(val) {
      S.settings.padSens = parseFloat(val) || 1.0;
      applySettingsUI();
      F.saveSettings();
    }
    function onVolChange(val) {
      S.settings.volume = (parseFloat(val) || 0) / 100;
      applySettingsUI();
      F.saveSettings();
    }

    titleQuality.addEventListener('change', function () { onQualityChange(this.value); });
    pauseQuality.addEventListener('change', function () { onQualityChange(this.value); });
    titleSens.addEventListener('input', function () { onSensChange(this.value); });
    pauseSens.addEventListener('input', function () { onSensChange(this.value); });
    titlePadSens.addEventListener('input', function () { onPadSensChange(this.value); });
    pausePadSens.addEventListener('input', function () { onPadSensChange(this.value); });
    titleVol.addEventListener('input', function () { onVolChange(this.value); });
    pauseVol.addEventListener('input', function () { onVolChange(this.value); });

    applySettingsUI();

    // Stage Select Popups (Controls / Settings)
    if (D.toggleControlsBtn) {
      D.toggleControlsBtn.addEventListener('click', function () {
        F.closeStageModals();
        if (D.controlsModal) D.controlsModal.classList.remove('hidden');
        D.toggleControlsBtn.setAttribute('aria-expanded', 'true');
      });
    }
    if (D.toggleSettingsBtn) {
      D.toggleSettingsBtn.addEventListener('click', function () {
        F.closeStageModals();
        if (D.settingsModal) D.settingsModal.classList.remove('hidden');
        D.toggleSettingsBtn.setAttribute('aria-expanded', 'true');
      });
    }
    if (D.closeControlsModalBtn) {
      D.closeControlsModalBtn.addEventListener('click', F.closeStageModals);
    }
    if (D.closeSettingsModalBtn) {
      D.closeSettingsModalBtn.addEventListener('click', F.closeStageModals);
    }
    if (D.controlsModal) {
      D.controlsModal.addEventListener('click', function (e) {
        if (e.target === D.controlsModal) F.closeStageModals();
      });
    }
    if (D.settingsModal) {
      D.settingsModal.addEventListener('click', function (e) {
        if (e.target === D.settingsModal) F.closeStageModals();
      });
    }

    // Title Page, Player Name Entry & Stage Select Buttons
    if (D.titleLogoEl) {
      var titleGlowRaf = 0;
      var titleGlowX = 0;
      var titleGlowY = 0;
      window.addEventListener('mousemove', function (e) {
        if (S.gameState !== 'TITLE') return;
        titleGlowX = e.clientX;
        titleGlowY = e.clientY;
        if (titleGlowRaf) return;
        titleGlowRaf = requestAnimationFrame(function () {
          titleGlowRaf = 0;
          if (S.gameState !== 'TITLE' || !D.titleLogoEl) return;
          var rect = D.titleLogoEl.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          var xPct = Math.max(0, Math.min(100, ((titleGlowX - rect.left) / rect.width) * 100));
          var yPct = Math.max(0, Math.min(100, ((titleGlowY - rect.top) / rect.height) * 100));
          D.titleLogoEl.style.setProperty('--title-mx', xPct.toFixed(1) + '%');
          D.titleLogoEl.style.setProperty('--title-my', yPct.toFixed(1) + '%');
        });
      });
    }

    D.titleStartBtn.addEventListener('click', function () {
      S.lastInputSource = 'kb';
      F.goToNameScreen();
    });

    D.backToTitleBtn.addEventListener('click', function () {
      F.goToTitleScreen();
    });

    if (D.confirmNameBtn) {
      D.confirmNameBtn.addEventListener('click', function () {
        S.lastInputSource = 'kb';
        F.goToStageScreen();
      });
    }

    if (D.backToNameBtn) {
      D.backToNameBtn.addEventListener('click', function () {
        F.goToNameScreen();
      });
    }

    if (D.playerNameInput) {
      D.playerNameInput.addEventListener('input', function () {
        F.updateNameCounter();
      });
      D.playerNameInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.isComposing && S.gameState === 'NAME_ENTRY') {
          e.preventDefault();
          F.goToStageScreen();
        }
      });
    }

    if (D.stageArenaBtn) {
      D.stageArenaBtn.addEventListener('mouseenter', F.clearStageFocusRing);
      D.stageArenaBtn.addEventListener('click', function () {
        F.startStage('arena');
      });
    }
    if (D.stageMultiBtn) {
      D.stageMultiBtn.addEventListener('mouseenter', F.clearStageFocusRing);
      D.stageMultiBtn.addEventListener('click', function () {
        F.startStage('multi');
      });
    }
    if (D.stagePracticeBtn) {
      D.stagePracticeBtn.addEventListener('mouseenter', F.clearStageFocusRing);
      D.stagePracticeBtn.addEventListener('click', function () {
        F.startStage('free');
      });
    }

    // Multiplayer Room & Lobby Events (Phase 1)
    if (D.backFromMultiRoomBtn) {
      D.backFromMultiRoomBtn.addEventListener('click', function () {
        F.goToStageScreen();
      });
    }
    if (D.copyGeneratedCodeBtn) {
      D.copyGeneratedCodeBtn.addEventListener('click', function () {
        F.copyTextSafe(S.generatedRoomCode, D.copyGeneratedCodeBtn);
      });
    }
    if (D.regenRoomCodeBtn) {
      D.regenRoomCodeBtn.addEventListener('click', function () {
        F.refreshGeneratedRoomCode();
        F.setMultiRoomStatus('新しい招待コードを生成しました', '');
      });
    }
    if (D.createRoomBtn) {
      D.createRoomBtn.addEventListener('click', function () {
        if (!M) return;
        if (!S.generatedRoomCode) F.refreshGeneratedRoomCode();
        F.setMultiRoomStatus('ルーム ' + S.generatedRoomCode + ' へ接続中...', '');
        M.connect(S.generatedRoomCode, S.currentPlayerName);
      });
    }
    if (D.joinRoomCodeInput) {
      D.joinRoomCodeInput.addEventListener('input', F.updateJoinCodeCounter);
      D.joinRoomCodeInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.isComposing && S.gameState === 'MULTI_ROOM') {
          e.preventDefault();
          if (D.joinRoomBtn) D.joinRoomBtn.click();
        }
      });
    }
    if (D.joinRoomBtn) {
      D.joinRoomBtn.addEventListener('click', function () {
        if (!M || !D.joinRoomCodeInput) return;
        var codeVal = D.joinRoomCodeInput.value.trim().toLowerCase();
        if (!M.ROOM_CODE_RE.test(codeVal)) {
          F.setMultiRoomStatus('英小文字・数字6桁の招待コードを入力してください', 'error');
          return;
        }
        F.setMultiRoomStatus('ルーム ' + codeVal + ' へ入室中...', '');
        M.connect(codeVal, S.currentPlayerName);
      });
    }
    if (D.leaveLobbyBtn) {
      D.leaveLobbyBtn.addEventListener('click', function () {
        if (S.lobbyScreenMode === 'solo' || S.gameState === 'ARENA_CHAR_SELECT') {
          F.goToStageScreen();
          return;
        }
        if (M) M.disconnect();
        F.goToMultiRoomScreen();
      });
    }
    if (D.copyLobbyCodeBtn) {
      D.copyLobbyCodeBtn.addEventListener('click', function () {
        if (M) F.copyTextSafe(M.getRoomCode(), D.copyLobbyCodeBtn);
      });
    }
    var skinColorBtns = document.querySelectorAll('.skin-color-btn');
    for (var sci = 0; sci < skinColorBtns.length; sci++) {
      skinColorBtns[sci].addEventListener('click', function () {
        var cVal = Number(this.getAttribute('data-color'));
        if (S.lobbyScreenMode === 'solo' || S.gameState === 'ARENA_CHAR_SELECT') {
          S.soloColor = cVal;
          F.renderLobbyUI();
          return;
        }
        if (!M || !M.isConnected()) return;
        M.sendSkin(cVal, M.getMyDesign());
      });
    }
    var skinDesignBtns = document.querySelectorAll('.skin-design-btn');
    for (var sdi = 0; sdi < skinDesignBtns.length; sdi++) {
      skinDesignBtns[sdi].addEventListener('click', function () {
        var dVal = Number(this.getAttribute('data-design'));
        this.blur();
        if (S.lobbyScreenMode === 'solo' || S.gameState === 'ARENA_CHAR_SELECT') {
          S.soloDesign = (dVal === 1 || dVal === 2 || (dVal === 3 && S.rumUnlocked)) ? dVal : 0;
          F.applyCharacterDesignStats(S.soloDesign);
          F.renderLobbyUI();
          return;
        }
        if (!M || !M.isConnected()) return;
        F.applyCharacterDesignStats(dVal);
        M.sendSkin(M.getMyColor(), dVal);
      });
    }
    if (D.lobbyReadyBtn) {
      D.lobbyReadyBtn.addEventListener('click', function () {
        if (S.lobbyScreenMode === 'solo' || S.gameState === 'ARENA_CHAR_SELECT') {
          F.goToArenaStageScreen();
          return;
        }
        if (!M || !M.isConnected()) return;
        M.sendReady(!M.getMyReady());
      });
    }
    if (D.soloReadyBtn) {
      D.soloReadyBtn.addEventListener('click', function () {
        if (S.lobbyScreenMode === 'solo' || S.gameState === 'ARENA_CHAR_SELECT') {
          F.goToArenaStageScreen();
        }
      });
    }

    if (D.backToModeBtn) {
      D.backToModeBtn.addEventListener('click', function () {
        if (S.gameState === 'MULTI_STAGE_VOTE') {
          F.stopMultiTimers();
          if (M) M.disconnect();
          F.resetArenaStageScreenToSolo();
          F.goToMultiRoomScreen();
          return;
        }
        F.goToArenaCharScreen();
      });
    }
    if (D.uraModeBtn) {
      D.uraModeBtn.addEventListener('click', function () {
        A.unlock();
        F.toggleUraMode();
      });
    }
    if (D.stagePagePrevBtn) {
      D.stagePagePrevBtn.addEventListener('click', function () {
        F.clearArenaMapFocusRing();
        F.setArenaStagePage(0);
      });
    }
    if (D.stagePageNextBtn) {
      D.stagePageNextBtn.addEventListener('click', function () {
        F.clearArenaMapFocusRing();
        F.setArenaStagePage(1);
      });
    }
    if (D.arenaSkyBtn) {
      D.arenaSkyBtn.addEventListener('mouseenter', F.clearArenaMapFocusRing);
      D.arenaSkyBtn.addEventListener('click', function () {
        F.startArenaMap('sky');
      });
    }
    if (D.arenaForestBtn) {
      D.arenaForestBtn.addEventListener('mouseenter', F.clearArenaMapFocusRing);
      D.arenaForestBtn.addEventListener('click', function () {
        F.startArenaMap('forest');
      });
    }
    if (D.arenaVolcanoBtn) {
      D.arenaVolcanoBtn.addEventListener('mouseenter', F.clearArenaMapFocusRing);
      D.arenaVolcanoBtn.addEventListener('click', function () {
        F.startArenaMap('volcano');
      });
    }
    if (D.arenaPyramidBtn) {
      D.arenaPyramidBtn.addEventListener('mouseenter', F.clearArenaMapFocusRing);
      D.arenaPyramidBtn.addEventListener('click', function () {
        F.startArenaMap('pyramid');
      });
    }
    if (D.arenaFungusBtn) {
      D.arenaFungusBtn.addEventListener('mouseenter', F.clearArenaMapFocusRing);
      D.arenaFungusBtn.addEventListener('click', function () {
        F.startArenaMap('fungus');
      });
    }
    if (D.arenaAbyssBtn) {
      D.arenaAbyssBtn.addEventListener('mouseenter', F.clearArenaMapFocusRing);
      D.arenaAbyssBtn.addEventListener('click', function () {
        F.startArenaMap('abyss');
      });
    }

    // Modal Buttons
    document.getElementById('resumeBtn').addEventListener('click', function () {
      F.enterPlaying();
    });
    if (D.pauseEscBadge) {
      D.pauseEscBadge.addEventListener('click', function () {
        F.enterPlaying();
      });
    }

    document.getElementById('pauseCharBtn').addEventListener('click', function () {
      if (F.isCoopActive()) {
        M.sendBackLobby();
        return;
      }
      F.goToArenaCharScreen();
    });

    document.getElementById('restartBtn').addEventListener('click', function () {
      F.resetRun(S.gameMode);
      F.enterPlaying();
    });

    document.getElementById('pauseStageBtn').addEventListener('click', function () {
      if (F.isCoopActive()) {
        S.isCoopSession = false;
        F.clearBackLobbyCountdown();
        if (M) M.disconnect();
        if (D.coopPlayersPill) D.coopPlayersPill.classList.add('hidden');
        if (D.coopStatsPanel) D.coopStatsPanel.classList.add('hidden');
        if (D.coopRespawnBanner) D.coopRespawnBanner.classList.add('hidden');
        F.goToMultiRoomScreen();
        return;
      }
      if (S.gameMode === 'arena') F.goToArenaStageScreen();
      else F.goToStageScreen();
    });

    document.getElementById('backTitleBtn').addEventListener('click', function () {
      if (F.isCoopActive()) {
        S.isCoopSession = false;
        F.clearBackLobbyCountdown();
        if (M) M.disconnect();
        if (D.coopPlayersPill) D.coopPlayersPill.classList.add('hidden');
        if (D.coopStatsPanel) D.coopStatsPanel.classList.add('hidden');
        if (D.coopRespawnBanner) D.coopRespawnBanner.classList.add('hidden');
      }
      F.goToTitleScreen();
    });

    document.getElementById('resultCharBtn').addEventListener('click', function (e) {
      if (e && e.detail === 0 && !S.padSyntheticClick) return;
      if (F.isCoopActive()) {
        M.sendBackLobby();
        return;
      }
      F.goToArenaCharScreen();
    });

    document.getElementById('retryBtn').addEventListener('click', function (e) {
      if (e && e.detail === 0 && !S.padSyntheticClick) return;
      if (F.isCoopActive()) {
        M.sendBackLobby();
        return;
      }
      F.resetRun(S.gameMode);
      F.enterPlaying();
    });

    var nextStageBtn = document.getElementById('nextStageBtn');
    if (nextStageBtn) {
      nextStageBtn.addEventListener('click', function (e) {
        if (e && e.detail === 0 && !S.padSyntheticClick) return;
        var nextMap = F.getNextArenaMap(S.currentArenaMap);
        if (!nextMap || F.isCoopActive()) return;
        D.resultModal.classList.add('hidden');
        F.startArenaMap(nextMap);
      });
    }

    document.getElementById('resultStageBtn').addEventListener('click', function (e) {
      if (e && e.detail === 0 && !S.padSyntheticClick) return;
      if (F.isCoopActive()) {
        S.isCoopSession = false;
        F.clearBackLobbyCountdown();
        if (M) M.disconnect();
        if (D.coopPlayersPill) D.coopPlayersPill.classList.add('hidden');
        if (D.coopStatsPanel) D.coopStatsPanel.classList.add('hidden');
        if (D.coopRespawnBanner) D.coopRespawnBanner.classList.add('hidden');
        F.goToMultiRoomScreen();
        return;
      }
      if (S.gameMode === 'arena') F.goToArenaStageScreen();
      else F.goToStageScreen();
    });

    document.getElementById('resultTitleBtn').addEventListener('click', function (e) {
      if (e && e.detail === 0 && !S.padSyntheticClick) return;
      if (F.isCoopActive()) {
        S.isCoopSession = false;
        F.clearBackLobbyCountdown();
        if (M) M.disconnect();
        if (D.coopPlayersPill) D.coopPlayersPill.classList.add('hidden');
        if (D.coopStatsPanel) D.coopStatsPanel.classList.add('hidden');
        if (D.coopRespawnBanner) D.coopRespawnBanner.classList.add('hidden');
      }
      F.goToTitleScreen();
    });

    document.getElementById('guardContinueBtn').addEventListener('click', function () {
      D.guardModal.classList.add('hidden');
    });
  }

})();
