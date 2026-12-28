// SKY CORE — UI Transitions, Lobby, Stage Vote, Modals & HUD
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

  F.requestLockSafe = function() {
    if (!D.canvas.requestPointerLock) return;
    S.pointerLockRequestedAt = performance.now();
    try {
      var res = D.canvas.requestPointerLock();
      if (res && typeof res.catch === 'function') {
        res.catch(function () {
          // Browser cooldown right after Esc; user can click canvas or Resume again
          S.awaitingLockClick = true;
        });
      }
    } catch (err) {
      S.awaitingLockClick = true;
    }
  }

  F.clearMenuTransition = function() {
    if (S.menuTransitionTimer) {
      clearTimeout(S.menuTransitionTimer);
      S.menuTransitionTimer = 0;
    }
    var screens = [D.titlePage, D.nameScreen, D.stageScreen, D.arenaStageScreen, D.multiRoomScreen, D.multiLobbyScreen];
    for (var i = 0; i < screens.length; i++) {
      var content = screens[i] ? screens[i].querySelector('.card-content') : null;
      if (content) {
        content.classList.remove('menu-fade-out');
        content.classList.remove('menu-fade-in');
      }
    }
  }

  F.hideAllMenuScreens = function() {
    D.titlePage.classList.add('hidden');
    D.nameScreen.classList.add('hidden');
    D.stageScreen.classList.add('hidden');
    if (D.arenaStageScreen) D.arenaStageScreen.classList.add('hidden');
    if (D.multiRoomScreen) D.multiRoomScreen.classList.add('hidden');
    if (D.multiLobbyScreen) D.multiLobbyScreen.classList.add('hidden');
  }

  F.transitionMenuScreen = function(fromEl, toEl, nextState, onShown) {
    if (S.menuTransitionTimer) return;
    if (D.menuBackdrop) D.menuBackdrop.classList.remove('hidden');

    var fromContent = fromEl ? fromEl.querySelector('.card-content') : null;
    var toContent = toEl ? toEl.querySelector('.card-content') : null;
    if (!fromEl || fromEl.classList.contains('hidden') || !fromContent) {
      F.clearMenuTransition();
      F.hideAllMenuScreens();
      toEl.classList.remove('hidden');
      if (toContent) {
        toContent.classList.remove('menu-fade-out', 'menu-fade-in');
        void toContent.offsetWidth;
        toContent.classList.add('menu-fade-in');
      }
      S.gameState = nextState;
      F.syncPadButtonsSnapshot();
      if (onShown) onShown();
      return;
    }

    fromContent.classList.remove('menu-fade-in');
    fromContent.classList.add('menu-fade-out');

    S.menuTransitionTimer = setTimeout(function () {
      S.menuTransitionTimer = 0;
      fromEl.classList.add('hidden');
      fromContent.classList.remove('menu-fade-out');
      if (D.menuBackdrop) D.menuBackdrop.classList.remove('hidden');
      toEl.classList.remove('hidden');
      if (toContent) {
        toContent.classList.remove('menu-fade-out', 'menu-fade-in');
        void toContent.offsetWidth;
        toContent.classList.add('menu-fade-in');
      }
      S.gameState = nextState;
      F.syncPadButtonsSnapshot();
      if (onShown) onShown();
    }, 160);
  }

  F.clearStageFocusRing = function() {
    if (D.stageArenaBtn) D.stageArenaBtn.classList.remove('pad-selected');
    if (D.stageMultiBtn) D.stageMultiBtn.classList.remove('pad-selected');
    if (D.stagePracticeBtn) D.stagePracticeBtn.classList.remove('pad-selected');
  }

  F.highlightStageButton = function(stage, showFocusRing) {
    S.selectedStage = (stage === 'free' || stage === 'multi') ? stage : 'arena';
    if (D.stageArenaBtn) {
      D.stageArenaBtn.classList.toggle('pad-selected', !!showFocusRing && S.selectedStage === 'arena');
    }
    if (D.stageMultiBtn) {
      D.stageMultiBtn.classList.toggle('pad-selected', !!showFocusRing && S.selectedStage === 'multi');
    }
    if (D.stagePracticeBtn) {
      D.stagePracticeBtn.classList.toggle('pad-selected', !!showFocusRing && S.selectedStage === 'free');
    }
  }

  F.isValidArenaMap = function(mapId) {
    return C.ARENA_MAPS.indexOf(mapId) >= 0;
  }

  F.setArenaStagePage = function(page) {
    var p = page >= 1 ? 1 : 0;
    S.arenaStagePage = p;
    var p0 = [D.arenaSkyBtn, D.arenaForestBtn, D.arenaVolcanoBtn];
    var p1 = [D.arenaPyramidBtn, D.arenaFungusBtn, D.arenaAbyssBtn];
    for (var i = 0; i < p0.length; i++) {
      if (p0[i]) p0[i].classList.toggle('hidden', p !== 0);
    }
    for (var j = 0; j < p1.length; j++) {
      if (p1[j]) p1[j].classList.toggle('hidden', p !== 1);
    }
    if (D.stagePagePrevBtn) D.stagePagePrevBtn.disabled = (p === 0);
    if (D.stagePageNextBtn) D.stagePageNextBtn.disabled = (p === 1);
  }

  F.clearArenaMapFocusRing = function() {
    if (D.arenaSkyBtn) D.arenaSkyBtn.classList.remove('pad-selected');
    if (D.arenaForestBtn) D.arenaForestBtn.classList.remove('pad-selected');
    if (D.arenaVolcanoBtn) D.arenaVolcanoBtn.classList.remove('pad-selected');
    if (D.arenaPyramidBtn) D.arenaPyramidBtn.classList.remove('pad-selected');
    if (D.arenaFungusBtn) D.arenaFungusBtn.classList.remove('pad-selected');
    if (D.arenaAbyssBtn) D.arenaAbyssBtn.classList.remove('pad-selected');
  }

  F.highlightArenaMapButton = function(mapId, showFocusRing) {
    var safeId = F.isValidArenaMap(mapId) ? mapId : 'sky';
    S.selectedArenaMap = safeId;
    var idx = C.ARENA_MAPS.indexOf(safeId);
    F.setArenaStagePage(idx >= 3 ? 1 : 0);
    if (D.arenaSkyBtn) D.arenaSkyBtn.classList.toggle('pad-selected', !!showFocusRing && safeId === 'sky');
    if (D.arenaForestBtn) D.arenaForestBtn.classList.toggle('pad-selected', !!showFocusRing && safeId === 'forest');
    if (D.arenaVolcanoBtn) D.arenaVolcanoBtn.classList.toggle('pad-selected', !!showFocusRing && safeId === 'volcano');
    if (D.arenaPyramidBtn) D.arenaPyramidBtn.classList.toggle('pad-selected', !!showFocusRing && safeId === 'pyramid');
    if (D.arenaFungusBtn) D.arenaFungusBtn.classList.toggle('pad-selected', !!showFocusRing && safeId === 'fungus');
    if (D.arenaAbyssBtn) D.arenaAbyssBtn.classList.toggle('pad-selected', !!showFocusRing && safeId === 'abyss');
  }

  F.cycleArenaMap = function(dir) {
    var idx = C.ARENA_MAPS.indexOf(S.selectedArenaMap);
    if (idx < 0) idx = 0;
    var nextIdx = (idx + dir + C.ARENA_MAPS.length) % C.ARENA_MAPS.length;
    F.highlightArenaMapButton(C.ARENA_MAPS[nextIdx], true);
  }

  F.stopMultiTimers = function() {
    if (S.multiVoteInterval) {
      clearInterval(S.multiVoteInterval);
      S.multiVoteInterval = 0;
    }
    if (S.multiCountdownInterval) {
      clearInterval(S.multiCountdownInterval);
      S.multiCountdownInterval = 0;
    }
    F.clearBackLobbyCountdown();
  }

  F.escapeHtml = function(str) {
    return String(str || '').replace(/[&<>"']/g, function (ch) {
      return ch === '&' ? '&amp;' : (ch === '<' ? '&lt;' : (ch === '>' ? '&gt;' : (ch === '"' ? '&quot;' : '&#39;')));
    });
  }

  F.clearBackLobbyCountdown = function() {
    if (S.backLobbyInterval) {
      clearInterval(S.backLobbyInterval);
      S.backLobbyInterval = 0;
    }
    S.backLobbyDeadline = 0;
    S.backLobbySlots = [];
    S.backLobbyTotal = 0;
    if (D.backLobbyBanner) D.backLobbyBanner.classList.add('hidden');
    if (D.pauseBackLobbyStatus) D.pauseBackLobbyStatus.classList.add('hidden');
    if (D.resultBackLobbyStatus) D.resultBackLobbyStatus.classList.add('hidden');
    if (F.isCoopActive()) {
      var pauseCharBtnEl = document.getElementById('pauseCharBtn');
      var resultCharBtnEl = document.getElementById('resultCharBtn');
      if (pauseCharBtnEl && S.gameState === 'PAUSED') pauseCharBtnEl.textContent = '部屋（ロビー）へ戻る';
      if (resultCharBtnEl && S.gameState === 'RESULT') resultCharBtnEl.textContent = '部屋（ロビー）へ戻る';
    }
  }

  F.renderBackLobbyCountdown = function() {
    if (!S.backLobbyDeadline || !M || !F.isCoopActive()) {
      if (D.backLobbyBanner) D.backLobbyBanner.classList.add('hidden');
      if (D.pauseBackLobbyStatus) D.pauseBackLobbyStatus.classList.add('hidden');
      if (D.resultBackLobbyStatus) D.resultBackLobbyStatus.classList.add('hidden');
      return;
    }
    var remainMs = Math.max(0, S.backLobbyDeadline - M.getServerNow());
    var secs = Math.ceil(remainMs / 1000);
    var count = S.backLobbySlots ? S.backLobbySlots.length : 0;
    var total = S.backLobbyTotal || (M.getPlayersMeta ? M.getPlayersMeta().length : 0);
    var mySlot = M.getMySlot();
    var iVoted = S.backLobbySlots && S.backLobbySlots.indexOf(mySlot) >= 0;
    var statusTxt = 'ロビーへ戻るまで 残り ' + secs + ' 秒（' + count + '/' + total + '人）' + (iVoted ? ' — 待機中' : '');

    if (D.backLobbyBanner) {
      D.backLobbyBanner.textContent = statusTxt;
      D.backLobbyBanner.classList.toggle('hidden', S.gameState !== 'PLAYING');
    }
    if (D.pauseBackLobbyStatus) {
      D.pauseBackLobbyStatus.textContent = statusTxt;
      D.pauseBackLobbyStatus.classList.toggle('hidden', S.gameState !== 'PAUSED');
    }
    if (D.resultBackLobbyStatus) {
      D.resultBackLobbyStatus.textContent = statusTxt;
      D.resultBackLobbyStatus.classList.toggle('hidden', S.gameState !== 'RESULT');
    }
    var btnTxt = iVoted
      ? ('ロビー戻り待機中… (' + secs + '秒 / ' + count + '/' + total + ')')
      : ('部屋（ロビー）へ戻る (' + secs + '秒 / ' + count + '/' + total + ')');
    var pauseCharBtnEl = document.getElementById('pauseCharBtn');
    var resultCharBtnEl = document.getElementById('resultCharBtn');
    if (pauseCharBtnEl && S.gameState === 'PAUSED') pauseCharBtnEl.textContent = btnTxt;
    if (resultCharBtnEl && S.gameState === 'RESULT') resultCharBtnEl.textContent = btnTxt;
  }

  F.startBackLobbyCountdown = function(deadline, slots, total) {
    S.backLobbyDeadline = deadline || 0;
    S.backLobbySlots = Array.isArray(slots) ? slots.slice() : [];
    S.backLobbyTotal = total || 0;
    F.renderBackLobbyCountdown();
    if (!S.backLobbyInterval) {
      S.backLobbyInterval = setInterval(F.renderBackLobbyCountdown, 150);
    }
  }

  F.getCoopRankingEntries = function() {
    if (!M) return [];
    var metas = M.getPlayersMeta() || [];
    var mySlot = M.getMySlot();
    var list = [];
    for (var i = 0; i < metas.length; i++) {
      var p = metas[i];
      if (!p || p.slot < 1 || p.slot > 4) continue;
      var st = S.coopStats[p.slot] || { score: 0, kills: 0, dmg: 0 };
      list.push({
        slot: p.slot,
        name: p.name || (p.slot + 'P'),
        color: p.color || 0,
        score: Math.round(st.score || 0),
        kills: st.kills || 0,
        dmg: Math.round(st.dmg || 0),
        alive: p.slot === mySlot ? !!S.localAlive : (p.alive !== false),
        isMe: p.slot === mySlot
      });
    }
    list.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (b.kills !== a.kills) return b.kills - a.kills;
      if (b.dmg !== a.dmg) return b.dmg - a.dmg;
      return a.slot - b.slot;
    });
    return list;
  }

  F.updateCoopStatsHud = function() {
    if (!D.coopStatsPanel || !D.coopStatsRows) return;
    var active = F.isCoopActive() && S.gameMode === 'arena';
    F.setClassCached('coopStatsShow', D.coopStatsPanel, 'hidden', !active);
    if (!active) return;

    var entries = F.getCoopRankingEntries();
    var sig = '';
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      sig += e.slot + ':' + e.color + ':' + e.name + ':' + e.score + ':' + e.kills + ':' + e.dmg + ':' + (e.alive ? 1 : 0) + '|';
    }
    if (S.hudCache.coopStatsSig === sig) return;
    S.hudCache.coopStatsSig = sig;

    var html = '';
    for (var j = 0; j < entries.length; j++) {
      var r = entries[j];
      var colHex = M.COLOR_HEX[r.color] || M.COLOR_HEX[0];
      var colTxt = M.COLOR_TEXT[r.color] || '#ffffff';
      var rowCls = 'coop-stat-row' + (r.isMe ? ' is-me' : '') + (!r.alive ? ' is-ghost' : '');
      var subHtml = r.alive
        ? ('K:' + r.kills + ' / D:' + r.dmg)
        : 'GHOST';
      html +=
        '<div class="' + rowCls + '">' +
          '<span class="coop-stat-slot" style="background:' + colHex + ';color:' + colTxt + '">' + r.slot + 'P</span>' +
          '<div class="coop-stat-mid">' +
            '<span class="coop-stat-name">' + F.escapeHtml(r.name) + '</span>' +
            '<span class="coop-stat-sub' + (!r.alive ? ' ghost' : '') + '">' + subHtml + '</span>' +
          '</div>' +
          '<span class="coop-stat-score">' + r.score.toLocaleString() + '</span>' +
        '</div>';
    }
    D.coopStatsRows.innerHTML = html;
  }

  F.clearStageVoteBadges = function() {
    var containers = document.querySelectorAll('.stage-vote-badges');
    for (var i = 0; i < containers.length; i++) {
      containers[i].innerHTML = '';
    }
    if (D.arenaSkyBtn) D.arenaSkyBtn.classList.remove('voted-by-me');
    if (D.arenaForestBtn) D.arenaForestBtn.classList.remove('voted-by-me');
    if (D.arenaVolcanoBtn) D.arenaVolcanoBtn.classList.remove('voted-by-me');
    if (D.arenaPyramidBtn) D.arenaPyramidBtn.classList.remove('voted-by-me');
    if (D.arenaFungusBtn) D.arenaFungusBtn.classList.remove('voted-by-me');
    if (D.arenaAbyssBtn) D.arenaAbyssBtn.classList.remove('voted-by-me');
  }

  F.renderVoteBadges = function(voteList) {
    if (!M) return;
    F.clearStageVoteBadges();
    var mySlot = M.getMySlot();
    var sorted = (voteList || []).slice().sort(function (a, b) { return a.slot - b.slot; });
    for (var i = 0; i < sorted.length; i++) {
      var v = sorted[i];
      if (!v || !v.stage) continue;
      var box = document.querySelector('.stage-vote-badges[data-vote-for="' + v.stage + '"]');
      if (box) {
        var badge = document.createElement('span');
        badge.className = 'vote-badge-circle';
        badge.style.background = M.COLOR_HEX[v.color] || M.COLOR_HEX[0];
        badge.style.color = M.COLOR_TEXT[v.color] || '#ffffff';
        badge.textContent = v.slot + 'P';
        box.appendChild(badge);
      }
      if (v.slot === mySlot) {
        if (v.stage === 'sky' && D.arenaSkyBtn) D.arenaSkyBtn.classList.add('voted-by-me');
        if (v.stage === 'forest' && D.arenaForestBtn) D.arenaForestBtn.classList.add('voted-by-me');
        if (v.stage === 'volcano' && D.arenaVolcanoBtn) D.arenaVolcanoBtn.classList.add('voted-by-me');
        if (v.stage === 'pyramid' && D.arenaPyramidBtn) D.arenaPyramidBtn.classList.add('voted-by-me');
        if (v.stage === 'fungus' && D.arenaFungusBtn) D.arenaFungusBtn.classList.add('voted-by-me');
        if (v.stage === 'abyss' && D.arenaAbyssBtn) D.arenaAbyssBtn.classList.add('voted-by-me');
      }
    }
  }

  F.clearUraSwitchTimers = function() {
    if (S.uraSwitchMidTimer) {
      clearTimeout(S.uraSwitchMidTimer);
      S.uraSwitchMidTimer = 0;
    }
    if (S.uraSwitchEndTimer) {
      clearTimeout(S.uraSwitchEndTimer);
      S.uraSwitchEndTimer = 0;
    }
    if (D.arenaStageGridEl) D.arenaStageGridEl.classList.remove('ura-switching');
  }

  F.syncUraStageSelectUI = function(forceNormal) {
    var isVote = forceNormal || S.gameState === 'MULTI_STAGE_VOTE';
    var showUra = !!(S.uraUnlocked && S.uraMode && !isVote);

    if (D.uraModeWrapEl) {
      D.uraModeWrapEl.classList.toggle('hidden', isVote);
      D.uraModeWrapEl.classList.toggle('is-locked', !S.uraUnlocked);
      D.uraModeWrapEl.classList.toggle('is-active', showUra);
    }
    if (D.uraModeBtn) {
      D.uraModeBtn.setAttribute('aria-disabled', S.uraUnlocked ? 'false' : 'true');
      D.uraModeBtn.setAttribute('aria-pressed', showUra ? 'true' : 'false');
    }
    if (D.uraModeIconEl) D.uraModeIconEl.textContent = !S.uraUnlocked ? '🔒' : '☾';
    if (D.uraModeBadgeEl) D.uraModeBadgeEl.textContent = !S.uraUnlocked ? 'LOCK' : (showUra ? 'ON' : 'OFF');

    if (D.arenaStageScreen) D.arenaStageScreen.classList.toggle('ura-active', showUra);
    if (D.arenaStageHeadingEl) D.arenaStageHeadingEl.textContent = showUra ? 'SELECT STAGE — 裏' : 'SELECT STAGE';
    if (!isVote && D.arenaStageSubtitleEl) {
      D.arenaStageSubtitleEl.textContent = showUra
        ? '闇に染まった高難度ステージ（敵強化）を選択してください'
        : 'プレイするステージを選択してください';
    }

    var mapBtns = [D.arenaSkyBtn, D.arenaForestBtn, D.arenaVolcanoBtn, D.arenaPyramidBtn, D.arenaFungusBtn, D.arenaAbyssBtn];
    for (var i = 0; i < mapBtns.length; i++) {
      var btn = mapBtns[i];
      if (!btn) continue;
      var lvEl = btn.querySelector('.stage-level');
      if (!lvEl) continue;
      var mapId = C.ARENA_MAPS[i];
      lvEl.textContent = showUra
        ? ('裏 LEVEL : ' + (i + 1) + (S.uraCleared[mapId] ? ' ★' : ''))
        : ('LEVEL : ' + (i + 1));
    }
  }

  F.toggleUraMode = function() {
    if (S.gameState !== 'ARENA_STAGE_SELECT') return;
    if (!S.uraUnlocked) {
      if (A && A.uraLocked) A.uraLocked();
      if (D.uraModeBtn) {
        D.uraModeBtn.classList.remove('ura-shake');
        void D.uraModeBtn.offsetWidth;
        D.uraModeBtn.classList.add('ura-shake');
      }
      return;
    }
    F.clearUraSwitchTimers();
    S.uraMode = !S.uraMode;
    if (A && A.uraToggle) A.uraToggle(S.uraMode);

    // Update toggle button immediately for snappy feedback
    if (D.uraModeWrapEl) D.uraModeWrapEl.classList.toggle('is-active', S.uraMode);
    if (D.uraModeBtn) D.uraModeBtn.setAttribute('aria-pressed', S.uraMode ? 'true' : 'false');
    if (D.uraModeBadgeEl) D.uraModeBadgeEl.textContent = S.uraMode ? 'ON' : 'OFF';

    if (D.arenaStageGridEl) {
      D.arenaStageGridEl.classList.remove('ura-switching');
      void D.arenaStageGridEl.offsetWidth;
      D.arenaStageGridEl.classList.add('ura-switching');
    }
    // Swap card themes & previews at the flip midpoint (~90deg)
    S.uraSwitchMidTimer = setTimeout(function () {
      S.uraSwitchMidTimer = 0;
      F.syncUraStageSelectUI(false);
    }, 170);
    S.uraSwitchEndTimer = setTimeout(function () {
      S.uraSwitchEndTimer = 0;
      if (D.arenaStageGridEl) D.arenaStageGridEl.classList.remove('ura-switching');
    }, 500);
  }

  F.resetArenaStageScreenToSolo = function() {
    F.stopMultiTimers();
    F.clearUraSwitchTimers();
    F.clearStageVoteBadges();
    if (D.multiVoteTimerEl) {
      D.multiVoteTimerEl.classList.add('hidden');
      D.multiVoteTimerEl.classList.remove('urgent');
    }
    if (D.stageDecidedModal) D.stageDecidedModal.classList.add('hidden');
    if (D.backToModeBtn) D.backToModeBtn.textContent = '← キャラ選択へ';
    if (D.arenaStageSubtitleEl) D.arenaStageSubtitleEl.textContent = 'プレイするステージを選択してください';
    if (D.arenaStageHintEl) D.arenaStageHintEl.textContent = 'クリック / ←→・Enter・A ボタンで出撃（Esc・B でキャラ選択へ）';
    F.syncUraStageSelectUI(false);
  }

  F.goToMultiStageVoteScreen = function(deadline) {
    if (!D.arenaStageScreen || !M) return;
    F.stopMultiTimers();
    F.clearUraSwitchTimers();
    F.clearStageVoteBadges();
    F.syncUraStageSelectUI(true);
    if (D.stageDecidedModal) D.stageDecidedModal.classList.add('hidden');
    if (D.multiVoteTimerEl) {
      D.multiVoteTimerEl.classList.remove('hidden', 'urgent');
    }
    if (D.backToModeBtn) D.backToModeBtn.textContent = '← ルーム退出';
    if (D.arenaStageSubtitleEl) D.arenaStageSubtitleEl.textContent = '多数決でステージを決定！（クリックで投票 / 同票・未投票はランダム）';
    if (D.arenaStageHintEl) D.arenaStageHintEl.textContent = 'クリック / ←→・Enter・A ボタンで投票（制限時間終了で決定）';

    var updateTimer = function () {
      var remainMs = Math.max(0, deadline - M.getServerNow());
      var secs = Math.ceil(remainMs / 1000);
      if (D.multiVoteTimerValEl) D.multiVoteTimerValEl.textContent = String(secs);
      if (D.multiVoteTimerEl) D.multiVoteTimerEl.classList.toggle('urgent', secs <= 5);
    };
    updateTimer();
    S.multiVoteInterval = setInterval(updateTimer, 100);

    var fromEl = (S.gameState === 'MULTI_LOBBY' && D.multiLobbyScreen && !D.multiLobbyScreen.classList.contains('hidden'))
      ? D.multiLobbyScreen
      : null;

    var afterShow = function () {
      F.setArenaStagePage(C.ARENA_MAPS.indexOf(S.selectedArenaMap) >= 3 ? 1 : 0);
      var metas = M.getPlayersMeta();
      var initVotes = [];
      for (var i = 0; i < metas.length; i++) {
        initVotes.push({ slot: metas[i].slot, color: metas[i].color, stage: metas[i].vote || null });
      }
      F.renderVoteBadges(initVotes);
      if (S.padConnected) F.startPadMenuPoll();
    };

    if (fromEl && !S.menuTransitionTimer) {
      F.transitionMenuScreen(fromEl, D.arenaStageScreen, 'MULTI_STAGE_VOTE', afterShow);
    } else {
      F.clearMenuTransition();
      if (D.menuBackdrop) D.menuBackdrop.classList.remove('hidden');
      F.hideAllMenuScreens();
      D.arenaStageScreen.classList.remove('hidden');
      if (D.appVersionBadge) D.appVersionBadge.classList.remove('hidden');
      S.gameState = 'MULTI_STAGE_VOTE';
      F.syncPadButtonsSnapshot();
      afterShow();
    }
  }

  F.showStageDecidedPopup = function(stage, startAtMs) {
    F.stopMultiTimers();
    if (!D.stageDecidedModal || !M) return;
    if (D.decidedStageNameEl) {
      D.decidedStageNameEl.textContent = C.ARENA_MAP_LABELS[stage] || stage.toUpperCase();
    }
    D.stageDecidedModal.classList.remove('hidden');

    var totalMs = Math.max(1000, startAtMs - M.getServerNow());
    var tickPopup = function () {
      var remainMs = Math.max(0, startAtMs - M.getServerNow());
      var ratio = Math.max(0, Math.min(1, remainMs / totalMs));
      if (D.decidedProgressFillEl) D.decidedProgressFillEl.style.transform = 'scaleX(' + ratio.toFixed(3) + ')';
      if (D.decidedCountdownTextEl) {
        D.decidedCountdownTextEl.textContent = remainMs > 0
          ? ('開始まで ' + Math.ceil(remainMs / 1000) + ' 秒...')
          : '出撃中...';
      }
    };
    tickPopup();
    S.multiCountdownInterval = setInterval(tickPopup, 60);
  }

  F.startArenaMap = function(mapId) {
    var safeMap = F.isValidArenaMap(mapId) ? mapId : 'sky';
    if (S.gameState === 'MULTI_STAGE_VOTE' && M && M.isActive()) {
      S.selectedArenaMap = safeMap;
      F.highlightArenaMapButton(safeMap, false);
      M.sendVote(safeMap);
      return;
    }
    F.clearUraSwitchTimers();
    S.currentArenaMap = safeMap;
    S.selectedArenaMap = safeMap;
    S.activeRunUra = !!(S.uraUnlocked && S.uraMode);
    F.highlightArenaMapButton(safeMap, false);
    W.buildStage(safeMap, S.activeRunUra);
    R.setTheme(safeMap, S.activeRunUra);
    F.resetRun('arena');
    F.enterPlaying();
  }

  F.startStage = function(stage) {
    if (stage === 'multi') {
      F.highlightStageButton('multi', false);
      F.goToMultiRoomScreen();
      return;
    }
    if (stage === 'arena') {
      S.isCoopSession = false;
      F.highlightStageButton('arena', false);
      F.goToArenaCharScreen();
      return;
    }
    S.isCoopSession = false;
    S.activeRunUra = false;
    S.currentArenaMap = 'sky';
    W.buildStage('sky', false);
    R.setTheme('sky', false);
    F.highlightStageButton('free', false);
    F.resetRun('free');
    F.enterPlaying();
  }

  F.setMultiRoomStatus = function(text, kind) {
    if (!D.multiRoomStatusEl) return;
    D.multiRoomStatusEl.textContent = text;
    D.multiRoomStatusEl.classList.remove('error', 'ok');
    if (kind === 'error' || kind === 'ok') D.multiRoomStatusEl.classList.add(kind);
  }

  F.refreshGeneratedRoomCode = function() {
    if (!M) return;
    S.generatedRoomCode = M.generateRoomCode();
    if (D.generatedRoomCodeEl) D.generatedRoomCodeEl.textContent = S.generatedRoomCode;
  }

  F.copyTextSafe = function(text, btnEl) {
    if (!text) return;
    var done = function () {
      if (!btnEl) return;
      var orig = btnEl.textContent;
      btnEl.textContent = 'コピー済!';
      setTimeout(function () { btnEl.textContent = orig; }, 1200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(done);
    } else {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) {}
      done();
    }
  }

  F.updateJoinCodeCounter = function() {
    if (!D.joinRoomCodeInput || !D.joinCodeCountEl) return;
    var cleaned = D.joinRoomCodeInput.value.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6);
    if (D.joinRoomCodeInput.value !== cleaned) D.joinRoomCodeInput.value = cleaned;
    D.joinCodeCountEl.textContent = cleaned.length + ' / 6';
  }

  F.goToMultiRoomScreen = function() {
    if (S.menuTransitionTimer || !D.multiRoomScreen) return;
    var fromEl = null;
    if (S.gameState === 'STAGE_SELECT' && !D.stageScreen.classList.contains('hidden')) {
      fromEl = D.stageScreen;
    } else if (S.gameState === 'MULTI_LOBBY' && D.multiLobbyScreen && !D.multiLobbyScreen.classList.contains('hidden')) {
      fromEl = D.multiLobbyScreen;
    }
    S.mouseLeft = false;
    S.mouseRight = false;
    F.stopLoop();
    F.closeStageModals();
    F.syncPlayerNameUI();
    if (!S.generatedRoomCode) F.refreshGeneratedRoomCode();
    if (D.joinRoomCodeInput) {
      D.joinRoomCodeInput.value = '';
      F.updateJoinCodeCounter();
    }
    F.setMultiRoomStatus('英小文字・数字6桁（[a-z0-9]{6}）のコードで最大4人まで参加できます', '');
    D.pauseModal.classList.add('hidden');
    D.resultModal.classList.add('hidden');
    D.hudEl.classList.add('hidden');
    D.gameScreen.classList.add('hidden');
    if (D.menuGamepadBadge) D.menuGamepadBadge.classList.remove('hidden');
    if (D.appVersionBadge) D.appVersionBadge.classList.remove('hidden');

    var afterShow = function () {
      if (S.padConnected) F.startPadMenuPoll();
    };
    if (fromEl) {
      F.transitionMenuScreen(fromEl, D.multiRoomScreen, 'MULTI_ROOM', afterShow);
    } else {
      F.clearMenuTransition();
      if (D.menuBackdrop) D.menuBackdrop.classList.remove('hidden');
      F.hideAllMenuScreens();
      D.multiRoomScreen.classList.remove('hidden');
      S.gameState = 'MULTI_ROOM';
      F.syncPadButtonsSnapshot();
      afterShow();
    }
  }

  F.goToArenaCharScreen = function() {
    if (S.menuTransitionTimer || !D.multiLobbyScreen) return;
    var fromEl = null;
    if (S.gameState === 'STAGE_SELECT' && !D.stageScreen.classList.contains('hidden')) {
      fromEl = D.stageScreen;
    } else if (S.gameState === 'ARENA_STAGE_SELECT' && D.arenaStageScreen && !D.arenaStageScreen.classList.contains('hidden')) {
      fromEl = D.arenaStageScreen;
    }
    S.lobbyScreenMode = 'solo';
    S.isCoopSession = false;
    S.mouseLeft = false;
    S.mouseRight = false;
    S.player.healHoldTimer = 0;
    for (var k in S.keys) S.keys[k] = false;
    if (document.pointerLockElement === D.canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    F.stopLoop();
    F.closeStageModals();
    F.resetSecretCodeInput();
    F.syncPlayerNameUI();
    D.pauseModal.classList.add('hidden');
    D.resultModal.classList.add('hidden');
    D.hudEl.classList.add('hidden');
    D.gameScreen.classList.add('hidden');
    if (D.menuGamepadBadge) D.menuGamepadBadge.classList.remove('hidden');
    if (D.appVersionBadge) D.appVersionBadge.classList.remove('hidden');
    F.renderLobbyUI();

    var afterShow = function () {
      if (S.padConnected) F.startPadMenuPoll();
    };
    if (fromEl) {
      F.transitionMenuScreen(fromEl, D.multiLobbyScreen, 'ARENA_CHAR_SELECT', afterShow);
    } else {
      F.clearMenuTransition();
      if (D.menuBackdrop) D.menuBackdrop.classList.remove('hidden');
      F.hideAllMenuScreens();
      D.multiLobbyScreen.classList.remove('hidden');
      S.gameState = 'ARENA_CHAR_SELECT';
      F.syncPadButtonsSnapshot();
      afterShow();
    }
  }

  F.goToMultiLobbyScreen = function() {
    if (!D.multiLobbyScreen) return;
    var fromEl = null;
    if (S.gameState === 'MULTI_ROOM' && D.multiRoomScreen && !D.multiRoomScreen.classList.contains('hidden')) {
      fromEl = D.multiRoomScreen;
    } else if (S.gameState === 'MULTI_STAGE_VOTE' && D.arenaStageScreen && !D.arenaStageScreen.classList.contains('hidden')) {
      fromEl = D.arenaStageScreen;
    }
    S.lobbyScreenMode = 'multi';
    S.mouseLeft = false;
    S.mouseRight = false;
    F.stopLoop();
    F.closeStageModals();
    F.resetSecretCodeInput();
    F.syncPlayerNameUI();
    if (D.lobbyCodeTextEl && M) D.lobbyCodeTextEl.textContent = M.getRoomCode();
    D.pauseModal.classList.add('hidden');
    D.resultModal.classList.add('hidden');
    D.hudEl.classList.add('hidden');
    D.gameScreen.classList.add('hidden');
    if (D.menuGamepadBadge) D.menuGamepadBadge.classList.remove('hidden');
    if (D.appVersionBadge) D.appVersionBadge.classList.remove('hidden');
    F.renderLobbyUI();

    var afterShow = function () {
      if (S.padConnected) F.startPadMenuPoll();
    };
    if (fromEl && !S.menuTransitionTimer) {
      F.transitionMenuScreen(fromEl, D.multiLobbyScreen, 'MULTI_LOBBY', afterShow);
    } else {
      F.clearMenuTransition();
      if (D.menuBackdrop) D.menuBackdrop.classList.remove('hidden');
      F.hideAllMenuScreens();
      D.multiLobbyScreen.classList.remove('hidden');
      S.gameState = 'MULTI_LOBBY';
      F.syncPadButtonsSnapshot();
      afterShow();
    }
  }

  F.unlockSecretRumChar = function() {
    if (S.rumUnlocked) return;
    S.rumUnlocked = true;
    F.resetSecretCodeInput();
    if (A && A.unlock) A.unlock();
    if (A && A.secretUnlock) A.secretUnlock();
    F.renderLobbyUI();
    if (D.rumDesignItemEl) {
      D.rumDesignItemEl.classList.remove('rum-appear');
      void D.rumDesignItemEl.offsetWidth;
      D.rumDesignItemEl.classList.add('rum-appear');
    }
  }

  F.renderLobbyUI = function() {
    if (!M || !D.multiLobbyScreen) return;
    if (D.rumDesignItemEl) D.rumDesignItemEl.classList.toggle('hidden', !S.rumUnlocked);

    if (S.lobbyScreenMode === 'solo') {
      if (D.multiLobbyHeroEl) D.multiLobbyHeroEl.classList.add('solo-mode');
      if (D.leaveLobbyBtn) D.leaveLobbyBtn.textContent = '← モード選択へ';
      if (D.lobbyCodeChipEl) D.lobbyCodeChipEl.classList.add('hidden');
      if (D.lobbyHeadingEl) {
        D.lobbyHeadingEl.textContent = 'SELECT CHARACTER';
        D.lobbyHeadingEl.classList.remove('multi-heading');
      }
      if (D.lobbySubtitleEl) {
        D.lobbySubtitleEl.textContent = '出撃するキャラクターとカラーを選択してください（デザインホバーで能力値表示）';
      }
      if (D.lobbyGridEl) D.lobbyGridEl.classList.add('solo-grid');

      for (var hs = 2; hs <= 4; hs++) {
        var hideCard = document.getElementById('lobbySlot' + hs);
        if (hideCard) hideCard.classList.add('hidden');
      }
      var soloCard = document.getElementById('lobbySlot1');
      var soloColHex = M.COLOR_HEX[S.soloColor] || M.COLOR_HEX[0];
      var soloColTxt = M.COLOR_TEXT[S.soloColor] || '#ffffff';
      var soloDesignName = M.DESIGN_NAMES[S.soloDesign] || 'STRIKER';
      if (soloCard) {
        soloCard.className = 'lobby-card solo-me';
        soloCard.innerHTML =
          '<div class="lobby-slot-head">' +
            '<span class="lobby-slot-tag" style="background:' + soloColHex + ';color:' + soloColTxt + '">1P</span>' +
            '<span class="lobby-me-tag solo-tag">SOLO</span>' +
          '</div>' +
          '<div class="lobby-avatar-preview">' + M.buildAvatarSvg(S.soloDesign, S.soloColor) + '</div>' +
          '<div class="lobby-player-name"></div>' +
          '<div class="lobby-skin-meta">' + soloDesignName + '</div>';
        var soloNameNode = soloCard.querySelector('.lobby-player-name');
        if (soloNameNode) soloNameNode.textContent = S.currentPlayerName;
      }

      F.applyCharacterDesignStats(S.soloDesign);
      var sColorBtns = document.querySelectorAll('.skin-color-btn');
      for (var sci2 = 0; sci2 < sColorBtns.length; sci2++) {
        sColorBtns[sci2].classList.toggle('active', Number(sColorBtns[sci2].getAttribute('data-color')) === S.soloColor);
      }
      var sDesignBtns = document.querySelectorAll('.skin-design-btn');
      for (var sdi2 = 0; sdi2 < sDesignBtns.length; sdi2++) {
        sDesignBtns[sdi2].classList.toggle('active', Number(sDesignBtns[sdi2].getAttribute('data-design')) === S.soloDesign);
      }
      if (D.lobbyReadyWrapEl) D.lobbyReadyWrapEl.classList.add('hidden');
      if (D.soloReadyWrapEl) D.soloReadyWrapEl.classList.remove('hidden');
      return;
    }

    if (D.multiLobbyHeroEl) D.multiLobbyHeroEl.classList.remove('solo-mode');
    if (D.leaveLobbyBtn) D.leaveLobbyBtn.textContent = '← ルーム退出';
    if (D.lobbyCodeChipEl) D.lobbyCodeChipEl.classList.remove('hidden');
    if (D.lobbyHeadingEl) {
      D.lobbyHeadingEl.textContent = 'PLAYER LOBBY';
      D.lobbyHeadingEl.classList.add('multi-heading');
    }
    if (D.lobbySubtitleEl) {
      D.lobbySubtitleEl.textContent = '2人以上が参加し、全員が「準備OK」になると自動的にステージ選択へ進みます';
    }
    if (D.lobbyGridEl) D.lobbyGridEl.classList.remove('solo-grid');
    if (D.lobbyReadyWrapEl) D.lobbyReadyWrapEl.classList.remove('hidden');
    if (D.soloReadyWrapEl) D.soloReadyWrapEl.classList.add('hidden');
    for (var rs = 1; rs <= 4; rs++) {
      var showCard = document.getElementById('lobbySlot' + rs);
      if (showCard) showCard.classList.remove('hidden');
    }

    var players = M.getPlayersMeta();
    var mySlot = M.getMySlot();
    var bySlot = [null, null, null, null, null];
    var readyCount = 0;
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (p && p.slot >= 1 && p.slot <= 4) {
        bySlot[p.slot] = p;
        if (p.ready) readyCount++;
      }
    }

    for (var s = 1; s <= 4; s++) {
      var card = document.getElementById('lobbySlot' + s);
      if (!card) continue;
      var pl = bySlot[s];
      if (!pl) {
        card.className = 'lobby-card empty';
        card.innerHTML = '<div class="lobby-slot-tag" style="background:rgba(255,255,255,0.12);color:#93abc7">' + s + 'P</div><div>空きスロット</div>';
        continue;
      }
      var colHex = M.COLOR_HEX[pl.color] || M.COLOR_HEX[0];
      var colTxt = M.COLOR_TEXT[pl.color] || '#ffffff';
      var designName = M.DESIGN_NAMES[pl.design] || 'STRIKER';
      var isMe = pl.slot === mySlot;
      card.className = 'lobby-card' + (isMe ? ' is-me' : '') + (pl.ready ? ' ready' : '');
      card.innerHTML =
        '<div class="lobby-slot-head">' +
          '<span class="lobby-slot-tag" style="background:' + colHex + ';color:' + colTxt + '">' + pl.slot + 'P</span>' +
          (isMe ? '<span class="lobby-me-tag">YOU</span>' : (pl.slot === M.getHostSlot() ? '<span class="lobby-me-tag">HOST</span>' : '')) +
        '</div>' +
        '<div class="lobby-avatar-preview">' + M.buildAvatarSvg(pl.design, pl.color) + '</div>' +
        '<div class="lobby-player-name"></div>' +
        '<div class="lobby-skin-meta">' + designName + '</div>' +
        '<div class="lobby-ready-pill' + (pl.ready ? ' ok' : '') + '">' + (pl.ready ? '準備OK' : '準備中') + '</div>';
      var nameNode = card.querySelector('.lobby-player-name');
      if (nameNode) nameNode.textContent = pl.name;
    }

    var myColor = M.getMyColor();
    var myDesign = M.getMyDesign();
    var myReady = M.getMyReady();
    F.applyCharacterDesignStats(myDesign);
    var colorBtns = document.querySelectorAll('.skin-color-btn');
    for (var ci = 0; ci < colorBtns.length; ci++) {
      colorBtns[ci].classList.toggle('active', Number(colorBtns[ci].getAttribute('data-color')) === myColor);
    }
    var designBtns = document.querySelectorAll('.skin-design-btn');
    for (var di = 0; di < designBtns.length; di++) {
      designBtns[di].classList.toggle('active', Number(designBtns[di].getAttribute('data-design')) === myDesign);
    }
    if (D.lobbyReadyBtn) {
      D.lobbyReadyBtn.classList.toggle('is-ready', myReady);
      D.lobbyReadyBtn.textContent = myReady ? '準備OK！（解除）' : '準備OKにする';
    }
    if (D.lobbyReadyHintEl) {
      if (players.length < 2) {
        D.lobbyReadyHintEl.textContent = 'あと ' + (2 - players.length) + ' 人以上必要 (' + players.length + ' / 4人)';
      } else {
        D.lobbyReadyHintEl.textContent = '準備OK: ' + readyCount + ' / ' + players.length + '人';
      }
    }
  }

  F.isStageModalOpen = function() {
    var controlsOpen = D.controlsModal && !D.controlsModal.classList.contains('hidden');
    var settingsOpen = D.settingsModal && !D.settingsModal.classList.contains('hidden');
    return !!(controlsOpen || settingsOpen);
  }

  F.closeStageModals = function() {
    if (D.controlsModal) D.controlsModal.classList.add('hidden');
    if (D.settingsModal) D.settingsModal.classList.add('hidden');
    if (D.toggleControlsBtn) D.toggleControlsBtn.setAttribute('aria-expanded', 'false');
    if (D.toggleSettingsBtn) D.toggleSettingsBtn.setAttribute('aria-expanded', 'false');
  }

  F.enterPlaying = function() {
    F.clearMenuTransition();
    F.closeStageModals();
    A.unlock();
    var entered = F.savePlayerName(D.playerNameInput ? D.playerNameInput.value : S.currentPlayerName);
    S.currentPlayerName = entered || 'GUEST';
    F.syncPlayerNameUI();

    if (D.menuBackdrop) D.menuBackdrop.classList.add('hidden');
    if (D.menuGamepadBadge) D.menuGamepadBadge.classList.add('hidden');
    if (D.appVersionBadge) D.appVersionBadge.classList.add('hidden');
    F.hideAllMenuScreens();
    D.gameScreen.classList.remove('hidden');
    F.stopPadMenuPoll();
    R.resize();
    D.pauseModal.classList.add('hidden');
    D.resultModal.classList.add('hidden');
    D.hudEl.classList.remove('hidden');
    if (F.hidePadVirtualCursor) F.hidePadVirtualCursor();
    S.gameState = 'PLAYING';
    S.mouseLeft = false;
    S.mouseRight = false;
    F.syncPadButtonsSnapshot();
    F.requestLockSafe();
    F.startLoop();
  }

  F.goToNameScreen = function() {
    if (S.menuTransitionTimer) return;
    var fromEl = null;
    if (S.gameState === 'TITLE' && !D.titlePage.classList.contains('hidden')) {
      fromEl = D.titlePage;
    } else if (S.gameState === 'STAGE_SELECT' && !D.stageScreen.classList.contains('hidden')) {
      fromEl = D.stageScreen;
    }

    S.mouseLeft = false;
    S.mouseRight = false;
    S.player.healHoldTimer = 0;
    for (var k in S.keys) S.keys[k] = false;
    if (document.pointerLockElement === D.canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    F.stopLoop();
    F.closeStageModals();
    F.syncPlayerNameUI();
    F.updateNameCounter();
    D.pauseModal.classList.add('hidden');
    D.resultModal.classList.add('hidden');
    D.hudEl.classList.add('hidden');
    D.gameScreen.classList.add('hidden');
    if (D.menuGamepadBadge) D.menuGamepadBadge.classList.remove('hidden');
    if (D.appVersionBadge) D.appVersionBadge.classList.remove('hidden');

    var afterShow = function () {
      if (D.playerNameInput && S.lastInputSource !== 'pad') {
        D.playerNameInput.focus();
      }
      if (S.padConnected) F.startPadMenuPoll();
    };

    if (fromEl) {
      F.transitionMenuScreen(fromEl, D.nameScreen, 'NAME_ENTRY', afterShow);
    } else {
      F.clearMenuTransition();
      if (D.menuBackdrop) D.menuBackdrop.classList.remove('hidden');
      F.hideAllMenuScreens();
      D.nameScreen.classList.remove('hidden');
      S.gameState = 'NAME_ENTRY';
      F.syncPadButtonsSnapshot();
      afterShow();
    }
  }

  F.goToStageScreen = function() {
    if (S.menuTransitionTimer) return;
    var fromEl = null;
    if (S.gameState === 'NAME_ENTRY' && !D.nameScreen.classList.contains('hidden')) {
      fromEl = D.nameScreen;
    } else if (S.gameState === 'ARENA_CHAR_SELECT' && D.multiLobbyScreen && !D.multiLobbyScreen.classList.contains('hidden')) {
      fromEl = D.multiLobbyScreen;
    } else if (S.gameState === 'ARENA_STAGE_SELECT' && D.arenaStageScreen && !D.arenaStageScreen.classList.contains('hidden')) {
      fromEl = D.arenaStageScreen;
    } else if (S.gameState === 'MULTI_ROOM' && D.multiRoomScreen && !D.multiRoomScreen.classList.contains('hidden')) {
      fromEl = D.multiRoomScreen;
    }

    var entered = F.savePlayerName(D.playerNameInput ? D.playerNameInput.value : S.currentPlayerName);
    S.currentPlayerName = entered || 'GUEST';
    S.mouseLeft = false;
    S.mouseRight = false;
    S.player.healHoldTimer = 0;
    for (var k in S.keys) S.keys[k] = false;
    if (document.pointerLockElement === D.canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    F.stopLoop();
    F.closeStageModals();
    F.syncPlayerNameUI();
    F.highlightStageButton(S.selectedStage, false);
    D.pauseModal.classList.add('hidden');
    D.resultModal.classList.add('hidden');
    D.hudEl.classList.add('hidden');
    D.gameScreen.classList.add('hidden');
    if (D.menuGamepadBadge) D.menuGamepadBadge.classList.remove('hidden');
    if (D.appVersionBadge) D.appVersionBadge.classList.remove('hidden');

    var afterShow = function () {
      if (S.padConnected) F.startPadMenuPoll();
    };

    if (fromEl) {
      F.transitionMenuScreen(fromEl, D.stageScreen, 'STAGE_SELECT', afterShow);
    } else {
      F.clearMenuTransition();
      if (D.menuBackdrop) D.menuBackdrop.classList.remove('hidden');
      F.hideAllMenuScreens();
      D.stageScreen.classList.remove('hidden');
      S.gameState = 'STAGE_SELECT';
      F.syncPadButtonsSnapshot();
      afterShow();
    }
  }

  F.goToArenaStageScreen = function() {
    if (S.menuTransitionTimer || !D.arenaStageScreen) return;
    var fromEl = null;
    if (S.gameState === 'STAGE_SELECT' && !D.stageScreen.classList.contains('hidden')) {
      fromEl = D.stageScreen;
    } else if (S.gameState === 'ARENA_CHAR_SELECT' && D.multiLobbyScreen && !D.multiLobbyScreen.classList.contains('hidden')) {
      fromEl = D.multiLobbyScreen;
    }

    S.mouseLeft = false;
    S.mouseRight = false;
    S.player.healHoldTimer = 0;
    for (var k in S.keys) S.keys[k] = false;
    if (document.pointerLockElement === D.canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    F.stopLoop();
    F.closeStageModals();
    F.resetArenaStageScreenToSolo();
    F.syncPlayerNameUI();
    F.highlightArenaMapButton(S.selectedArenaMap, false);
    D.pauseModal.classList.add('hidden');
    D.resultModal.classList.add('hidden');
    D.hudEl.classList.add('hidden');
    D.gameScreen.classList.add('hidden');
    if (D.menuGamepadBadge) D.menuGamepadBadge.classList.remove('hidden');
    if (D.appVersionBadge) D.appVersionBadge.classList.remove('hidden');

    var afterShow = function () {
      if (S.padConnected) F.startPadMenuPoll();
    };

    if (fromEl) {
      F.transitionMenuScreen(fromEl, D.arenaStageScreen, 'ARENA_STAGE_SELECT', afterShow);
    } else {
      F.clearMenuTransition();
      if (D.menuBackdrop) D.menuBackdrop.classList.remove('hidden');
      F.hideAllMenuScreens();
      D.arenaStageScreen.classList.remove('hidden');
      S.gameState = 'ARENA_STAGE_SELECT';
      F.syncPadButtonsSnapshot();
      afterShow();
    }
  }

  F.goToTitleScreen = function() {
    if (S.menuTransitionTimer) return;
    var fromEl = null;
    if (S.gameState === 'NAME_ENTRY' && !D.nameScreen.classList.contains('hidden')) {
      fromEl = D.nameScreen;
    }

    S.mouseLeft = false;
    S.mouseRight = false;
    S.player.healHoldTimer = 0;
    for (var k in S.keys) S.keys[k] = false;
    if (document.pointerLockElement === D.canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    F.stopLoop();
    F.stopMultiTimers();
    if (D.stageDecidedModal) D.stageDecidedModal.classList.add('hidden');
    F.closeStageModals();
    F.syncPlayerNameUI();
    D.pauseModal.classList.add('hidden');
    D.resultModal.classList.add('hidden');
    D.hudEl.classList.add('hidden');
    D.gameScreen.classList.add('hidden');
    if (D.menuGamepadBadge) D.menuGamepadBadge.classList.remove('hidden');
    if (D.appVersionBadge) D.appVersionBadge.classList.remove('hidden');

    var afterShow = function () {
      if (S.padConnected) F.startPadMenuPoll();
    };

    if (fromEl) {
      F.transitionMenuScreen(fromEl, D.titlePage, 'TITLE', afterShow);
    } else {
      F.clearMenuTransition();
      if (D.menuBackdrop) D.menuBackdrop.classList.remove('hidden');
      F.hideAllMenuScreens();
      D.titlePage.classList.remove('hidden');
      S.gameState = 'TITLE';
      F.syncPadButtonsSnapshot();
      afterShow();
    }
  }

  F.pauseGame = function() {
    if (S.gameState !== 'PLAYING') return;
    S.gameState = 'PAUSED';
    S.mouseLeft = false;
    S.mouseRight = false;
    S.player.healHoldTimer = 0;
    for (var k in S.keys) S.keys[k] = false;
    if (document.pointerLockElement === D.canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    var pauseCharBtnEl = document.getElementById('pauseCharBtn');
    var restartBtnEl = document.getElementById('restartBtn');
    var pauseStageBtnEl = document.getElementById('pauseStageBtn');
    if (D.pauseEscBadge) D.pauseEscBadge.classList.toggle('hidden', !!S.padConnected);
    if (F.isCoopActive()) {
      if (pauseCharBtnEl) {
        pauseCharBtnEl.className = 'modal-room-btn modal-btn-full';
        pauseCharBtnEl.textContent = '部屋（ロビー）へ戻る';
      }
      if (restartBtnEl) restartBtnEl.classList.add('hidden');
      if (pauseStageBtnEl) pauseStageBtnEl.textContent = 'ルームを退出';
    } else if (S.gameMode === 'arena') {
      if (pauseCharBtnEl) {
        pauseCharBtnEl.className = 'modal-highlight-btn modal-btn-full';
        pauseCharBtnEl.textContent = 'キャラ選択へ';
      }
      if (restartBtnEl) restartBtnEl.classList.remove('hidden');
      if (pauseStageBtnEl) pauseStageBtnEl.textContent = 'ステージ選択へ';
    } else {
      if (pauseCharBtnEl) pauseCharBtnEl.className = 'modal-highlight-btn modal-btn-full hidden';
      if (restartBtnEl) restartBtnEl.classList.remove('hidden');
      if (pauseStageBtnEl) pauseStageBtnEl.textContent = 'モード選択へ';
    }
    F.syncPadButtonsSnapshot();
    D.pauseModal.classList.remove('hidden');
    F.renderBackLobbyCountdown();
    if (S.padConnected) F.startPadMenuPoll();
  }

  F.finishGame = function(victory) {
    S.gameState = 'RESULT';
    S.mouseLeft = false;
    S.mouseRight = false;
    S.player.healHoldTimer = 0;
    if (D.coopRespawnBanner) D.coopRespawnBanner.classList.add('hidden');
    if (D.backLobbyBanner) D.backLobbyBanner.classList.add('hidden');
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    for (var k in S.keys) S.keys[k] = false;
    if (document.pointerLockElement === D.canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    F.syncPadButtonsSnapshot();

    var finalScore = Math.round(S.score);

    var title = D.resultTitle || document.getElementById('resultTitle');
    var nextStageBtn = document.getElementById('nextStageBtn');
    var resultCharBtnEl = document.getElementById('resultCharBtn');
    var retryBtnEl = document.getElementById('retryBtn');
    var resultStageBtnEl = document.getElementById('resultStageBtn');
    var nextMap = F.getNextArenaMap(S.currentArenaMap);
    var canAdvance = !!(victory && !F.isCoopActive() && S.gameMode === 'arena' && nextMap);
    if (nextStageBtn) nextStageBtn.classList.toggle('hidden', !canAdvance);
    if (F.isCoopActive()) {
      if (resultCharBtnEl) {
        resultCharBtnEl.className = 'modal-room-btn modal-btn-full';
        resultCharBtnEl.textContent = '部屋（ロビー）へ戻る';
      }
      if (retryBtnEl) retryBtnEl.classList.add('hidden');
      if (resultStageBtnEl) resultStageBtnEl.textContent = 'ルームを退出';
    } else if (S.gameMode === 'arena') {
      if (resultCharBtnEl) {
        resultCharBtnEl.className = canAdvance
          ? 'modal-highlight-btn modal-btn-full'
          : 'primary-btn modal-btn-full';
        resultCharBtnEl.textContent = 'キャラ選択へ';
      }
      if (retryBtnEl) {
        retryBtnEl.className = 'secondary-btn';
        retryBtnEl.textContent = 'もう一度プレイ';
      }
      if (resultStageBtnEl) resultStageBtnEl.textContent = 'ステージ選択へ';
    } else {
      if (resultCharBtnEl) resultCharBtnEl.className = 'primary-btn modal-btn-full hidden';
      if (retryBtnEl) {
        retryBtnEl.className = 'primary-btn';
        retryBtnEl.textContent = 'もう一度プレイ';
      }
      if (resultStageBtnEl) resultStageBtnEl.textContent = 'モード選択へ';
    }
    if (title) {
      if (victory) {
        title.textContent = 'GAME CLEAR!';
        title.classList.remove('defeat');
      } else {
        title.textContent = 'GAME OVER';
        title.classList.add('defeat');
      }
    }

    if (D.uraUnlockNoticeEl) {
      if (victory && !F.isCoopActive() && S.gameMode === 'arena') {
        if (S.activeRunUra) {
          S.uraCleared[S.currentArenaMap] = true;
          F.saveProgression();
          D.uraUnlockNoticeEl.textContent = '★ 裏 ' + (C.ARENA_MAP_LABELS[S.currentArenaMap] || '') + ' 制覇！';
          D.uraUnlockNoticeEl.classList.remove('hidden');
        } else if (S.currentArenaMap === 'abyss' && !S.uraUnlocked) {
          S.uraUnlocked = true;
          F.saveProgression();
          D.uraUnlockNoticeEl.textContent = '★ 裏モード解放！ステージ選択の右上から挑戦できます';
          D.uraUnlockNoticeEl.classList.remove('hidden');
        } else {
          D.uraUnlockNoticeEl.classList.add('hidden');
        }
      } else {
        D.uraUnlockNoticeEl.classList.add('hidden');
      }
    }

    document.getElementById('resScore').textContent = String(finalScore);
    document.getElementById('resWave').textContent = S.gameMode === 'arena' ? String(S.wave) : '-';
    document.getElementById('resKills').textContent = String(S.kills);
    var mins = Math.floor(S.runTime / 60);
    var secs = Math.floor(S.runTime % 60);
    var timeStr = (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
    document.getElementById('resTime').textContent = timeStr;
    F.syncPlayerNameUI();

    var isCoopRes = F.isCoopActive();
    if (D.resultModalCard) D.resultModalCard.classList.toggle('ranking-wide', isCoopRes);
    if (D.soloResultMeta) D.soloResultMeta.classList.toggle('hidden', isCoopRes);
    if (D.soloResultStats) D.soloResultStats.classList.toggle('hidden', isCoopRes);
    if (D.coopRankingSection) D.coopRankingSection.classList.toggle('hidden', !isCoopRes);
    if (isCoopRes && D.coopRankingList) {
      var rankEntries = F.getCoopRankingEntries();
      var teamTotal = 0;
      var rankHtml = '';
      var rankLabels = ['1ST', '2ND', '3RD', '4TH'];
      for (var ri = 0; ri < rankEntries.length; ri++) {
        var re = rankEntries[ri];
        teamTotal += re.score;
        var rColHex = M.COLOR_HEX[re.color] || M.COLOR_HEX[0];
        var rColTxt = M.COLOR_TEXT[re.color] || '#ffffff';
        var rCls = 'coop-rank-row rank-' + (ri + 1) + (re.isMe ? ' is-me' : '');
        rankHtml +=
          '<div class="' + rCls + '">' +
            '<span class="coop-rank-pos">' + (rankLabels[ri] || ((ri + 1) + 'TH')) + '</span>' +
            '<span class="coop-rank-slot" style="background:' + rColHex + ';color:' + rColTxt + '">' + re.slot + 'P</span>' +
            '<span class="coop-rank-name">' + F.escapeHtml(re.name) + (re.isMe ? ' (YOU)' : '') + '</span>' +
            '<span class="coop-rank-metric"><small>KILL</small><strong>' + re.kills + '</strong></span>' +
            '<span class="coop-rank-metric"><small>DMG</small><strong>' + re.dmg + '</strong></span>' +
            '<span class="coop-rank-metric score"><small>SCORE</small><strong>' + re.score.toLocaleString() + '</strong></span>' +
          '</div>';
      }
      D.coopRankingList.innerHTML = rankHtml;
      if (D.coopTeamTotalScore) D.coopTeamTotalScore.textContent = teamTotal.toLocaleString();
      if (D.coopResWave) D.coopResWave.textContent = String(S.wave);
      if (D.coopResTime) D.coopResTime.textContent = timeStr;
    }

    D.resultModal.classList.remove('hidden');
    F.renderBackLobbyCountdown();
    if (S.padConnected) F.startPadMenuPoll();
  }

  F.getNextArenaMap = function(mapId) {
    var idx = C.ARENA_MAPS.indexOf(mapId);
    if (idx < 0 || idx + 1 >= C.ARENA_MAPS.length) return null;
    return C.ARENA_MAPS[idx + 1];
  }

  F.updateHud = function(activeEnemyCount) {
    F.setTextCached('wave', D.hudWave, S.wave + ' / 5');
    F.setTextCached('enemies', D.hudEnemies, String(activeEnemyCount));
    F.setTextCached('score', D.hudScore, String(Math.round(S.score)));

    var showCombo = S.combo > 1.05;
    F.setClassCached('comboShow', D.comboPill, 'hidden', !showCombo);
    if (showCombo) {
      F.setTextCached('combo', D.hudCombo, 'x' + S.combo.toFixed(1));
    }

    var hpRounded = Math.ceil(S.player.hp);
    F.setTextCached('hpTxt', D.hudHpText, hpRounded + ' / ' + S.player.maxHp);
    F.setScaleXCached('hpFill', D.hudHpFill, S.player.hp / S.player.maxHp);
    F.setClassCached('hpLow', D.hudHpFill, 'low', hpRounded <= Math.round(S.player.maxHp * 0.3));

    var enRounded = Math.floor(S.player.energy);
    F.setTextCached('enTxt', D.hudEnergyText, enRounded + ' / ' + S.player.maxEnergy);
    F.setScaleXCached('enFill', D.hudEnergyFill, S.player.energy / S.player.maxEnergy);

    F.setClassCached('jp1', D.jumpPip1, 'active', S.player.jumpsLeft >= 1);
    F.setClassCached('jp2', D.jumpPip2, 'active', S.player.jumpsLeft >= 2);

    F.setTextCached('ammo', D.hudAmmo, String(S.player.ammo));
    F.setTextCached('chAmmo', D.crosshairAmmo, String(S.player.ammo));
    F.setClassCached('chAmmoVis', D.crosshairAmmo, 'visible', S.mouseLeft || S.padFireHeld || S.crosshairAmmoTimer > 0);
    F.setClassCached('reloadHint', D.reloadHint, 'hidden', S.player.reloadTimer <= 0);
    F.setClassCached('hitmarker', D.hitmarker, 'active', S.hitmarkerTimer > 0);

    F.setClassCached('canGrapple', D.crosshair, 'can-grapple', S.player.canGrapple);
    F.setClassCached('grappleHint', D.grappleHint, 'hidden', !S.player.canGrapple);
    var usePadHud = !!S.padConnected;
    if (S.hudCache.usePadHud !== usePadHud) {
      S.hudCache.usePadHud = usePadHud;
      if (D.hudReloadKey) D.hudReloadKey.textContent = usePadHud ? 'X / □' : 'R';
      if (D.abKeyLmb) D.abKeyLmb.textContent = usePadHud ? 'RT / R2' : '左クリック';
      if (D.abKeyRmb) D.abKeyRmb.textContent = usePadHud ? 'LT / L2' : '右クリック';
      if (D.abKeyGrapple) D.abKeyGrapple.textContent = usePadHud ? 'LB / L1' : 'E';
      if (D.abKeyHeal) D.abKeyHeal.textContent = usePadHud ? 'RB/Y 長押し' : 'F 長押し';
      if (D.hudTabKey) D.hudTabKey.innerHTML = usePadHud ? '<kbd>View</kbd> 操作' : '<kbd>Tab</kbd> 操作';
      if (D.grappleHint) D.grappleHint.textContent = usePadHud ? '[LB] グラップル可能' : '[E] グラップル可能';
    }
    F.updateCoopStatsHud();
    var moving = Math.hypot(S.player.vx, S.player.vz) > 1.8;
    F.setClassCached('chMove', D.crosshair, 'moving', moving);

    // Ability cards & cooldown bars
    F.setScaleXCached('cdLmb', D.cdLmb, S.player.reloadTimer > 0 ? 1 - S.player.reloadTimer / 0.72 : S.player.ammo / S.player.maxAmmo);
    F.setClassCached('readyLmb', D.cardLmb, 'ready', S.player.reloadTimer <= 0 && S.player.ammo > 0);

    F.setScaleXCached('cdRmb', D.cdRmb, 1 - S.player.plasmaCooldown / 1.6);
    F.setClassCached('readyRmb', D.cardRmb, 'ready', S.player.plasmaCooldown <= 0);

    F.setScaleXCached('cdGrap', D.cdGrapple, 1 - S.player.grappleCooldown / 2.2);
    F.setClassCached('readyGrap', D.cardGrapple, 'ready', S.player.grappleCooldown <= 0);

    var isHealingHold = S.player.healHoldTimer > 0;
    F.setClassCached('healHint', D.healHint, 'hidden', !isHealingHold);
    F.setClassCached('healCharge', D.cdHeal, 'charging', isHealingHold);
    var healBar = isHealingHold
      ? S.player.healHoldTimer / C.HEAL_HOLD_TIME
      : (S.player.healCooldown > 0
        ? 1 - S.player.healCooldown / C.HEAL_COOLDOWN
        : Math.min(1, S.player.energy / 25));
    F.setScaleXCached('cdHeal', D.cdHeal, healBar);
    F.setClassCached('readyHeal', D.cardHeal, 'ready',
      S.player.healCooldown <= 0 && S.player.energy >= 25 && S.player.hp < S.player.maxHp);
  }

})();
