// SKY CORE — Entry Point & Main Animation Loop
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

  F.tick = function(now) {
    if (!S.rafId) return;
    var rawDt = (now - S.lastFrameTime) * 0.001;
    S.lastFrameTime = now;
    var dt = Math.min(0.05, Math.max(0.001, rawDt));
    S.totalTime += dt;

    F.pollGamepad(dt);

    if (S.gameState === 'PLAYING' || (F.isCoopActive() && S.gameState === 'PAUSED')) {
      F.updateSimulation(dt);
    }

    F.renderFrame();

    if (S.showPerf && S.gameState === 'PLAYING') {
      S.fpsAccum += rawDt;
      S.fpsFrames++;
      if (S.fpsAccum >= 0.35) {
        var fps = Math.round(S.fpsFrames / S.fpsAccum);
        var ms = (S.fpsAccum / S.fpsFrames * 1000).toFixed(1);
        var stats = R.getStats();
        F.setTextCached('perf', D.hudPerf, fps + ' FPS | ' + ms + 'ms | ' + stats.drawCalls + 'DC/' + stats.instances + 'i');
        S.fpsAccum = 0;
        S.fpsFrames = 0;
      }
    }

    if (S.rafId) {
      S.rafId = requestAnimationFrame(F.tick);
    }
  }

  F.startLoop = function() {
    if (S.rafId) return;
    S.lastFrameTime = performance.now();
    S.fpsAccum = 0;
    S.fpsFrames = 0;
    S.rafId = requestAnimationFrame(F.tick);
    if (!S.bgTickTimer) {
      S.bgTickTimer = setInterval(function () {
        if (F.isCoopActive() && document.hidden && (S.gameState === 'PLAYING' || S.gameState === 'PAUSED')) {
          var now = performance.now();
          var dt = Math.min(0.05, Math.max(0.01, (now - S.lastFrameTime) * 0.001));
          S.lastFrameTime = now;
          S.totalTime += dt;
          F.updateSimulation(dt);
        }
      }, 50);
    }
  }

  F.stopLoop = function() {
    if (S.rafId) {
      cancelAnimationFrame(S.rafId);
      S.rafId = 0;
    }
    if (S.bgTickTimer) {
      clearInterval(S.bgTickTimer);
      S.bgTickTimer = 0;
    }
  }

  F.init = function() {
    F.loadSettings();
    var savedName = F.loadPlayerName();
    S.currentPlayerName = savedName || 'GUEST';
    if (D.playerNameInput) {
      D.playerNameInput.value = savedName;
      F.updateNameCounter();
    }
    F.syncPlayerNameUI();

    var res = R.init(D.canvas);
    if (!res.ok) {
      document.getElementById('guardTitle').textContent = 'WebGL2 初期化エラー';
      document.getElementById('guardMessage').textContent = res.reason;
      D.guardModal.classList.remove('hidden');
      if (D.menuBackdrop) D.menuBackdrop.classList.add('hidden');
      if (D.menuGamepadBadge) D.menuGamepadBadge.classList.add('hidden');
    if (D.appVersionBadge) D.appVersionBadge.classList.add('hidden');
      D.titlePage.classList.add('hidden');
      D.nameScreen.classList.add('hidden');
      D.stageScreen.classList.add('hidden');
      if (D.arenaStageScreen) D.arenaStageScreen.classList.add('hidden');
      return;
    }

    F.generateStagePreviews();

    // Check touch-only device (no fine pointer)
    var coarseOnly = window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches &&
      !window.matchMedia('(pointer: fine)').matches;
    if (coarseOnly) {
      document.getElementById('guardTitle').textContent = 'PC専用ゲーム';
      document.getElementById('guardMessage').textContent =
        'SKY COREはPC向け（キーボード＆マウス、またはPC接続ゲームパッド）操作専用の3Dゲームです。スマートフォン・タブレットには対応していません。';
      document.getElementById('guardContinueBtn').classList.remove('hidden');
      D.guardModal.classList.remove('hidden');
    }

    if (M) {
      M.setCallbacks({
        onWelcome: function () {
          F.setMultiRoomStatus('入室しました！', 'ok');
          F.goToMultiLobbyScreen();
        },
        onRoomUpdate: function () {
          if (S.gameState === 'MULTI_LOBBY') F.renderLobbyUI();
        },
        onLobbyReset: function () {
          S.isCoopSession = false;
          F.clearBackLobbyCountdown();
          if (D.coopPlayersPill) D.coopPlayersPill.classList.add('hidden');
          if (D.coopStatsPanel) D.coopStatsPanel.classList.add('hidden');
          if (D.coopRespawnBanner) D.coopRespawnBanner.classList.add('hidden');
          F.stopMultiTimers();
          F.resetArenaStageScreenToSolo();
          F.goToMultiLobbyScreen();
        },
        onBackLobbyWait: function (deadline, slots, total) {
          if (F.isCoopActive()) {
            F.startBackLobbyCountdown(deadline, slots, total);
          }
        },
        onVoteStart: function (deadline) {
          F.goToMultiStageVoteScreen(deadline);
        },
        onVotesUpdate: function (voteList) {
          if (S.gameState === 'MULTI_STAGE_VOTE') F.renderVoteBadges(voteList);
        },
        onStageDecided: function (stage, startAtMs) {
          F.showStageDecidedPopup(stage, startAtMs);
        },
        onGameStart: function (stage) {
          F.stopMultiTimers();
          F.resetArenaStageScreenToSolo();
          S.isCoopSession = true;
          var safeMap = F.isValidArenaMap(stage) ? stage : 'sky';
          S.currentArenaMap = safeMap;
          S.selectedArenaMap = safeMap;
          W.buildStage(safeMap);
          R.setTheme(safeMap);
          F.resetRun('arena');
          F.enterPlaying();
        },
        onPeerLeft: function () {
          if (S.gameState === 'PLAYING' && !S.localAlive && !M.hasAliveTeammate()) {
            M.sendGameOver(false, F.serializeCoopStats());
            F.finishGame(false);
          }
        },
        onHostMigrated: function () {
          if (F.isCoopActive() && S.gameState === 'PLAYING') {
            D.waveBanner.textContent = 'HOST 引き継ぎ完了 (' + M.getMySlot() + 'P)';
            D.waveBanner.classList.remove('hidden');
            S.waveBannerTimer = 2.0;
          }
        },
        onEnemySnapshot: function (snap) {
          if (!F.isCoopActive() || M.isHost()) return;
          if (typeof snap.w === 'number') S.wave = snap.w;
          if (Array.isArray(snap.ps)) {
            F.applyCoopStatsSnapshot(snap.ps);
          } else {
            if (typeof snap.sc === 'number') S.score = snap.sc;
            if (typeof snap.kl === 'number') S.kills = snap.kl;
          }
          var present = new Uint8Array(C.MAX_ENEMIES);
          var list = snap.e || [];
          for (var li = 0; li < list.length; li++) {
            var row = list[li];
            var idx = row[0];
            if (idx < 0 || idx >= C.MAX_ENEMIES) continue;
            present[idx] = 1;
            var en = P.enemies[idx];
            var st = P.coopSnapTargets[idx];
            var wasActive = en.active;
            en.active = true;
            en.type = row[1];
            st.active = true;
            st.tx = row[2]; st.ty = row[3]; st.tz = row[4];
            if (!wasActive) {
              en.x = row[2]; en.y = row[3]; en.z = row[4];
            }
            en.vx = row[5]; en.vy = row[6]; en.vz = row[7];
            en.hp = row[8];
            en.maxHp = row[9];
            en.chargeTime = row[10] || 0;
            en.enraged = (en.type === 14 && en.maxHp > 0 && en.hp <= en.maxHp * 0.5);
            en.radius = en.type === 14 ? 3.0 : (en.type === 13 ? 2.85 : (en.type === 11 ? 2.75 : (en.type === 9 ? 2.8 : (en.type === 7 ? 2.55 : (en.type === 3 ? 2.4 : ((en.type === 6 || en.type === 10 || en.type === 12) ? 1.22 : 1.05))))));
          }
          for (var ei = 0; ei < C.MAX_ENEMIES; ei++) {
            if (!present[ei] && P.enemies[ei].active) {
              P.enemies[ei].active = false;
              P.coopSnapTargets[ei].active = false;
            }
          }
        },
        onEnemyBolts: function (bolts) {
          if (!F.isCoopActive() || M.isHost()) return;
          for (var bi = 0; bi < bolts.length; bi++) {
            var b = bolts[bi];
            F.spawnEnemyBolt(b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8], b[9], b[10], b[11], b[12], b[13], b[14], true);
          }
        },
        onEnemyHitRequest: function (msg) {
          if (!F.isCoopActive() || !M.isHost()) return;
          var idx = msg.i;
          if (idx < 0 || idx >= C.MAX_ENEMIES) return;
          var en = P.enemies[idx];
          if (!en || !en.active) return;
          en.vx += msg.vx || 0;
          en.vy += msg.vy || 0;
          en.vz += msg.vz || 0;
          F.damageEnemy(en, msg.d || 18, true, msg.s);
        },
        onEnemyKilled: function (msg) {
          if (!F.isCoopActive()) return;
          var idx = msg.i;
          if (idx >= 0 && idx < C.MAX_ENEMIES) {
            P.enemies[idx].active = false;
            P.coopSnapTargets[idx].active = false;
          }
          var isBossKill = msg.ty === 3 || msg.ty === 7 || msg.ty === 9 || msg.ty === 11 || msg.ty === 13 || msg.ty === 14;
          if (!M.isHost() && msg.ks === M.getMySlot()) {
            S.player.energy = Math.min(S.player.maxEnergy, S.player.energy + (isBossKill ? 40 : 10));
            S.combo = Math.min(5.0, S.combo + 0.25);
            S.comboTimer = 5.0;
          }
          var colR = (msg.ty === 14 || msg.ty === 13 || msg.ty === 12) ? 0.88 : ((msg.ty === 11 || msg.ty === 10) ? 1.0 : (msg.ty === 7 ? 0.30 : (msg.ty === 5 ? 0.25 : (msg.ty === 8 ? 0.72 : 1.0))));
          var colG = (msg.ty === 14) ? 0.24 : ((msg.ty === 13 || msg.ty === 12) ? 0.78 : ((msg.ty === 11 || msg.ty === 10) ? 0.86 : (msg.ty === 7 ? 0.98 : (msg.ty === 5 ? 0.95 : (msg.ty === 8 ? 0.96 : (msg.ty === 3 ? 0.35 : (msg.ty === 9 ? 0.38 : 0.45)))))));
          var colB = (msg.ty === 14) ? 1.0 : ((msg.ty === 13 || msg.ty === 12) ? 0.96 : ((msg.ty === 11 || msg.ty === 10) ? 0.22 : (msg.ty === 7 ? 0.50 : (msg.ty === 5 ? 0.42 : (msg.ty === 8 ? 0.22 : (msg.ty === 3 ? 0.85 : (msg.ty === 9 ? 0.08 : 0.16)))))));
          F.spawnBurst(msg.x, msg.y, msg.z, msg.ty === 14 ? 56 : (isBossKill ? 38 : 16), 10, 0.34, 0.5, colR, colG, colB, 10);
          var killDist = F.distToPlayer(msg.x, msg.y, msg.z);
          if (isBossKill) A.bossDefeat(killDist);
          else A.enemyDown(killDist);
        },
        onWaveEvent: function (msg) {
          if (!F.isCoopActive()) return;
          S.wave = msg.w || S.wave;
          if (msg.txt) {
            D.waveBanner.textContent = msg.txt;
            D.waveBanner.classList.remove('hidden');
            S.waveBannerTimer = 2.6;
          }
          if (msg.k === 'clear') {
            A.waveClear();
            if (S.localAlive) S.player.hp = Math.min(S.player.maxHp, S.player.hp + 20);
          } else if (msg.k === 'phase2') {
            A.explode();
          }
        },
        onCrystalPicked: function (idx, pickerSlot) {
          if (idx >= 0 && idx < P.crystals.length && P.crystals[idx].active) {
            var cr = P.crystals[idx];
            cr.active = false;
            cr.respawnTimer = 18.0;
            F.spawnBurst(cr.x, cr.y, cr.z, 10, 5.5, 0.22, 0.35, 0.3, 1.0, 0.65, 2);
          }
          if (F.isCoopActive() && M.isHost() && pickerSlot >= 1 && pickerSlot <= 4 && pickerSlot !== M.getMySlot()) {
            S.coopStats[pickerSlot].score += Math.round(100 * S.combo);
          }
        },
        onPlayerStatus: function () {
          if (F.isCoopActive() && S.gameState === 'PLAYING' && !S.localAlive && !M.hasAliveTeammate()) {
            M.sendGameOver(false, F.serializeCoopStats());
            F.finishGame(false);
          }
        },
        onRemoteAction: function (msg) {
          if (msg.k === 'detonate') {
            F.spawnBurst(msg.x, msg.y, msg.z, 20, 11.0, 0.38, 0.42, 1.0, 0.54, 0.22, 12);
            A.explode();
          } else if (msg.k === 'heal') {
            F.spawnBurst(msg.x, msg.y + 1.2, msg.z, 10, 4.0, 0.22, 0.4, 0.25, 0.98, 0.62, -2);
          } else if (msg.k === 'jump') {
            F.spawnBurst(msg.x, msg.y + 0.1, msg.z, 8, 4.5, 0.18, 0.3, 0.25, 0.92, 1.0, 2);
          }
        },
        onGameOver: function (victory, stats) {
          if (F.isCoopActive() && S.gameState !== 'RESULT') {
            if (Array.isArray(stats)) F.applyCoopStatsSnapshot(stats);
            F.finishGame(victory);
          }
        },
        onError: function (code, msg) {
          F.setMultiRoomStatus(msg || ('エラー: ' + code), 'error');
        },
        onDisconnected: function () {
          S.isCoopSession = false;
          F.clearBackLobbyCountdown();
          if (D.coopPlayersPill) D.coopPlayersPill.classList.add('hidden');
          if (D.coopStatsPanel) D.coopStatsPanel.classList.add('hidden');
          if (D.coopRespawnBanner) D.coopRespawnBanner.classList.add('hidden');
          if (S.gameState === 'MULTI_LOBBY' || S.gameState === 'MULTI_STAGE_VOTE' || S.gameState === 'PLAYING' || S.gameState === 'PAUSED' || S.gameState === 'RESULT') {
            F.stopMultiTimers();
            F.resetArenaStageScreenToSolo();
            F.goToMultiRoomScreen();
            F.setMultiRoomStatus('サーバーとの接続が切断されました', 'error');
          }
        }
      });
    }

    F.bindEvents();
    F.updateGamepadBadge();
  }

  F.init();
})();
