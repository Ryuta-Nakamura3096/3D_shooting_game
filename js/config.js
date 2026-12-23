// SKY CORE — Shared Configuration, DOM Refs, State, Pools & Utility Helpers
(function () {
  'use strict';

  var W = window.SkyWorld;
  var M = window.SkyMulti;

  // Constants
  // Version display: increment patch (3rd number: 3.5.23, 3.5.24, ...) by +1 on each future minor-update change.
  // Do NOT change major/minor (1st/2nd numbers) unless explicitly instructed by the user.
  var C = {
    GAME_VERSION: 'ver 3.9.24',

    PLAYER_RADIUS: 0.42,
    PLAYER_HEIGHT: 2.35,
    EYE_HEIGHT: 2.15,
    AUTO_STEP_HEIGHT: 0.65,
    HEAL_COOLDOWN: 1.5,
    HEAL_HOLD_TIME: 0.5,
    GRAVITY: 26.0,
    BASE_MAX_HP: 100,
    BASE_PULSE_DAMAGE: 18,
    BASE_PLASMA_DAMAGE: 78,
    BASE_WALK_SPEED: 11.5,
    BASE_JUMP_VEL: 14.82,
    BASE_DOUBLE_JUMP_VEL: 14.56,

    CHAR_STAT_PRESETS: [
      { name: 'STRIKER', hpMult: 1.0, atkMult: 1.0, spdMult: 1.0, jumpMult: 1.0 },
      { name: 'VANGUARD', hpMult: 2.0, atkMult: 0.5, spdMult: 0.75, jumpMult: 1.0 },
      { name: 'PHANTOM', hpMult: 0.75, atkMult: 2.0, spdMult: 1.2, jumpMult: 1.0 }
    ],

    JUMP_VEL: 14.82,
    DOUBLE_JUMP_VEL: 14.56,
    COYOTE_MAX: 0.12,
    GRAPPLE_RANGE: 48.0,
    GHOST_SPEED: 16.0,

    MAX_ENEMIES: 48,
    MAX_P_PROJ: 64,
    MAX_E_PROJ: 160,
    MAX_PARTICLES: 320,

    LS_PLAYER_NAME: 'skycore_player_name_v1',
    LS_SETTINGS: 'skycore_settings_v1',
    MAX_PLAYER_NAME_LEN: 5,

    ARENA_MAPS: ['sky', 'forest', 'volcano', 'pyramid', 'fungus', 'abyss'],
    ARENA_MAP_LABELS: {
      sky: 'SKY STADIUM',
      forest: 'FORESTALIS',
      volcano: 'VOLCANO SEUM',
      pyramid: 'SOLAR PYRAMID',
      fungus: 'SILVER SPORE',
      abyss: 'ABYSS CITADEL'
    }
  };

  // DOM References
  var multiLobbyScreenEl = document.getElementById('multiLobbyScreen');
  var D = {
    menuBackdrop: document.getElementById('menuBackdrop'),
    menuGamepadBadge: document.getElementById('menuGamepadBadge'),
    appVersionBadge: document.getElementById('appVersionBadge'),
    titlePage: document.getElementById('titlePage'),
    titleLogoEl: document.querySelector('.title-logo'),
    titleStartBtn: document.getElementById('titleStartBtn'),

    nameScreen: document.getElementById('nameScreen'),
    backToTitleBtn: document.getElementById('backToTitleBtn'),
    playerNameInput: document.getElementById('playerNameInput'),
    playerNameCount: document.getElementById('playerNameCount'),
    confirmNameBtn: document.getElementById('confirmNameBtn'),

    stageScreen: document.getElementById('stageScreen'),
    backToNameBtn: document.getElementById('backToNameBtn'),
    stagePlayerNameEl: document.getElementById('stagePlayerName'),
    stageArenaBtn: document.getElementById('stageArenaBtn'),
    stageMultiBtn: document.getElementById('stageMultiBtn'),
    stagePracticeBtn: document.getElementById('stagePracticeBtn'),

    multiRoomScreen: document.getElementById('multiRoomScreen'),
    backFromMultiRoomBtn: document.getElementById('backFromMultiRoomBtn'),
    multiRoomPlayerNameEl: document.getElementById('multiRoomPlayerName'),
    generatedRoomCodeEl: document.getElementById('generatedRoomCode'),
    copyGeneratedCodeBtn: document.getElementById('copyGeneratedCodeBtn'),
    regenRoomCodeBtn: document.getElementById('regenRoomCodeBtn'),
    createRoomBtn: document.getElementById('createRoomBtn'),
    joinRoomCodeInput: document.getElementById('joinRoomCodeInput'),
    joinCodeCountEl: document.getElementById('joinCodeCount'),
    joinRoomBtn: document.getElementById('joinRoomBtn'),
    multiRoomStatusEl: document.getElementById('multiRoomStatus'),

    multiLobbyScreen: multiLobbyScreenEl,
    multiLobbyHeroEl: multiLobbyScreenEl ? multiLobbyScreenEl.querySelector('.multi-lobby-hero') : null,
    leaveLobbyBtn: document.getElementById('leaveLobbyBtn'),
    lobbyPlayerNameEl: document.getElementById('lobbyPlayerName'),
    lobbyCodeChipEl: document.getElementById('lobbyCodeChip'),
    lobbyCodeTextEl: document.getElementById('lobbyCodeText'),
    copyLobbyCodeBtn: document.getElementById('copyLobbyCodeBtn'),
    lobbyHeadingEl: document.getElementById('lobbyHeading'),
    lobbySubtitleEl: document.getElementById('lobbySubtitle'),
    lobbyGridEl: document.getElementById('lobbyGrid'),
    lobbyReadyWrapEl: document.getElementById('lobbyReadyWrap'),
    lobbyReadyBtn: document.getElementById('lobbyReadyBtn'),
    lobbyReadyHintEl: document.getElementById('lobbyReadyHint'),
    soloReadyWrapEl: document.getElementById('soloReadyWrap'),
    soloReadyBtn: document.getElementById('soloReadyBtn'),

    arenaStageScreen: document.getElementById('arenaStageScreen'),
    backToModeBtn: document.getElementById('backToModeBtn'),
    arenaStagePlayerNameEl: document.getElementById('arenaStagePlayerName'),
    arenaStageSubtitleEl: document.getElementById('arenaStageSubtitle'),
    arenaStageHintEl: document.getElementById('arenaStageHint'),
    multiVoteTimerEl: document.getElementById('multiVoteTimer'),
    multiVoteTimerValEl: document.getElementById('multiVoteTimerVal'),
    arenaSkyBtn: document.getElementById('arenaSkyBtn'),
    arenaForestBtn: document.getElementById('arenaForestBtn'),
    arenaVolcanoBtn: document.getElementById('arenaVolcanoBtn'),
    arenaPyramidBtn: document.getElementById('arenaPyramidBtn'),
    arenaFungusBtn: document.getElementById('arenaFungusBtn'),
    arenaAbyssBtn: document.getElementById('arenaAbyssBtn'),
    stagePagePrevBtn: document.getElementById('stagePagePrevBtn'),
    stagePageNextBtn: document.getElementById('stagePageNextBtn'),
    stageDecidedModal: document.getElementById('stageDecidedModal'),
    decidedStageNameEl: document.getElementById('decidedStageName'),
    decidedProgressFillEl: document.getElementById('decidedProgressFill'),
    decidedCountdownTextEl: document.getElementById('decidedCountdownText'),

    gameScreen: document.getElementById('gameScreen'),
    canvas: document.getElementById('gameCanvas'),
    hudEl: document.getElementById('hud'),
    screenFlash: document.getElementById('screenFlash'),

    toggleControlsBtn: document.getElementById('toggleControlsBtn'),
    toggleSettingsBtn: document.getElementById('toggleSettingsBtn'),
    controlsModal: document.getElementById('controlsModal'),
    settingsModal: document.getElementById('settingsModal'),
    closeControlsModalBtn: document.getElementById('closeControlsModalBtn'),
    closeSettingsModalBtn: document.getElementById('closeSettingsModalBtn'),

    pauseModal: document.getElementById('pauseModal'),
    pauseEscBadge: document.getElementById('pauseEscBadge'),
    resultModal: document.getElementById('resultModal'),
    resultTitle: document.getElementById('resultTitle'),
    guardModal: document.getElementById('guardModal'),

    hudMode: document.getElementById('hudMode'),
    wavePill: document.getElementById('wavePill'),
    enemiesPill: document.getElementById('enemiesPill'),
    coopPlayersPill: document.getElementById('coopPlayersPill'),
    hudCoopInfo: document.getElementById('hudCoopInfo'),
    coopStatsPanel: document.getElementById('coopStatsPanel'),
    coopStatsRows: document.getElementById('coopStatsRows'),
    backLobbyBanner: document.getElementById('backLobbyBanner'),
    pauseBackLobbyStatus: document.getElementById('pauseBackLobbyStatus'),
    resultBackLobbyStatus: document.getElementById('resultBackLobbyStatus'),
    resultModalCard: document.getElementById('resultModalCard'),
    soloResultMeta: document.getElementById('soloResultMeta'),
    soloResultStats: document.getElementById('soloResultStats'),
    coopRankingSection: document.getElementById('coopRankingSection'),
    coopTeamTotalScore: document.getElementById('coopTeamTotalScore'),
    coopResWave: document.getElementById('coopResWave'),
    coopResTime: document.getElementById('coopResTime'),
    coopRankingList: document.getElementById('coopRankingList'),
    hudTabKey: document.getElementById('hudTabKey'),
    hudReloadKey: document.getElementById('hudReloadKey'),
    abKeyLmb: document.getElementById('abKeyLmb'),
    abKeyRmb: document.getElementById('abKeyRmb'),
    abKeyGrapple: document.getElementById('abKeyGrapple'),
    abKeyHeal: document.getElementById('abKeyHeal'),
    padVirtualCursor: document.getElementById('padVirtualCursor'),
    coopRespawnBanner: document.getElementById('coopRespawnBanner'),
    coopRespawnText: document.getElementById('coopRespawnText'),
    hudWave: document.getElementById('hudWave'),
    hudEnemies: document.getElementById('hudEnemies'),
    hudPlayerName: document.getElementById('hudPlayerName'),
    hudScore: document.getElementById('hudScore'),
    comboPill: document.getElementById('comboPill'),
    hudCombo: document.getElementById('hudCombo'),
    perfPill: document.getElementById('perfPill'),
    hudPerf: document.getElementById('hudPerf'),
    waveBanner: document.getElementById('waveBanner'),

    crosshair: document.getElementById('crosshair'),
    crosshairAmmo: document.getElementById('crosshairAmmo'),
    hitmarker: document.getElementById('hitmarker'),
    grappleHint: document.getElementById('grappleHint'),
    reloadHint: document.getElementById('reloadHint'),
    healHint: document.getElementById('healHint'),
    controlsOverlay: document.getElementById('controlsOverlay'),

    hudHpText: document.getElementById('hudHpText'),
    hudHpFill: document.getElementById('hudHpFill'),
    hudEnergyText: document.getElementById('hudEnergyText'),
    hudEnergyFill: document.getElementById('hudEnergyFill'),
    jumpPip1: document.getElementById('jumpPip1'),
    jumpPip2: document.getElementById('jumpPip2'),

    hudAmmo: document.getElementById('hudAmmo'),
    cardLmb: document.getElementById('cardLmb'),
    cardRmb: document.getElementById('cardRmb'),
    cardGrapple: document.getElementById('cardGrapple'),
    cardHeal: document.getElementById('cardHeal'),
    cdLmb: document.getElementById('cdLmb'),
    cdRmb: document.getElementById('cdRmb'),
    cdGrapple: document.getElementById('cdGrapple'),
    cdHeal: document.getElementById('cdHeal')
  };

  if (D.appVersionBadge) D.appVersionBadge.textContent = C.GAME_VERSION;

  // Shared Mutable State
  var S = {
    settings: {
      quality: '1',
      sens: 1.0,
      padSens: 1.0,
      volume: 0.5
    },

    currentCharDesign: 0,
    charHpMult: 1.0,
    charAtkMult: 1.0,
    charSpdMult: 1.0,
    charJumpMult: 1.0,
    playerMaxHp: C.BASE_MAX_HP,
    playerPulseDamage: C.BASE_PULSE_DAMAGE,
    playerPlasmaDamage: C.BASE_PLASMA_DAMAGE,
    playerWalkSpeed: C.BASE_WALK_SPEED,
    playerJumpVel: C.BASE_JUMP_VEL,
    playerDoubleJumpVel: C.BASE_DOUBLE_JUMP_VEL,

    multiVoteInterval: 0,
    multiCountdownInterval: 0,
    backLobbyInterval: 0,
    backLobbyDeadline: 0,
    backLobbySlots: [],
    backLobbyTotal: 0,
    coopStats: [
      null,
      { score: 0, kills: 0, dmg: 0 },
      { score: 0, kills: 0, dmg: 0 },
      { score: 0, kills: 0, dmg: 0 },
      { score: 0, kills: 0, dmg: 0 }
    ],

    // TITLE | NAME_ENTRY | STAGE_SELECT | ARENA_CHAR_SELECT | ARENA_STAGE_SELECT | MULTI_ROOM | MULTI_LOBBY | MULTI_STAGE_VOTE | PLAYING | PAUSED | RESULT
    gameState: 'TITLE',
    lobbyScreenMode: 'multi', // 'solo' | 'multi'
    soloColor: 0,
    soloDesign: 0,
    menuTransitionTimer: 0,
    rafId: 0,
    gameMode: 'arena',      // arena | free
    selectedStage: 'arena', // arena | multi | free
    generatedRoomCode: '',
    currentArenaMap: 'sky',
    selectedArenaMap: 'sky',
    arenaStagePage: 0,
    currentPlayerName: 'GUEST',
    totalTime: 0,
    runTime: 0,
    wave: 1,
    score: 0,
    kills: 0,
    combo: 1.0,
    comboTimer: 0,
    waveClearTimer: 0,
    waveBannerTimer: 0,

    showPerf: false,
    showControlsOverlay: false,
    hitmarkerTimer: 0,
    crosshairAmmoTimer: 0,
    flashTimer: 0,
    pointerLockRequestedAt: 0,
    awaitingLockClick: false,
    isCoopSession: false,
    localAlive: true,
    padGhostUp: false,
    padGhostDown: false,
    bgTickTimer: 0,

    // Input State
    keys: Object.create(null),
    mouseLeft: false,
    mouseRight: false,

    // Gamepad State (W3C Standard FPS Mapping, zero per-frame allocations)
    prevPadBtns: new Uint8Array(18),
    activePadIndex: -1,
    padConnected: false,
    lastInputSource: 'kb',
    padMoveX: 0,
    padMoveZ: 0,
    padFireHeld: false,
    padHealHeld: false,
    padMenuStickLatch: false,
    padMenuRafId: 0,
    padCursorX: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 640,
    padCursorY: typeof window !== 'undefined' ? window.innerHeight * 0.5 : 360,
    padCursorVisible: false,
    padHoveredEl: null,
    padDpadLatchX: 0,
    padDpadLatchY: 0,
    padSyntheticClick: false,

    // Player State (reused object)
    player: {
      x: 0, y: 0.2, z: 10,
      vx: 0, vy: 0, vz: 0,
      yaw: 0, pitch: -0.05,
      fov: 76,
      grounded: false,
      coyoteTimer: 0,
      jumpsLeft: 2,
      hp: 100,
      maxHp: 100,
      energy: 50,
      maxEnergy: 100,
      ammo: 30,
      maxAmmo: 30,
      reloadTimer: 0,
      fireCooldown: 0,
      plasmaCooldown: 0,
      grappleCooldown: 0,
      healCooldown: 0,
      healHoldTimer: 0,
      grappleActive: false,
      grappleTimer: 0,
      gx: 0, gy: 0, gz: 0,
      canGrapple: false,
      stepTimer: 0,
      rightRecoil: 0,
      leftRecoil: 0,
      bobPhase: 0,
      hurtInvuln: 0,
      hazardCooldown: 0
    },

    // Dirty-check HUD cache
    hudCache: {},

    // Animation loop timing
    lastFrameTime: performance.now(),
    fpsAccum: 0,
    fpsFrames: 0
  };

  // Fixed Zero-Allocation Object Pools
  var enemies = [];
  for (var i = 0; i < C.MAX_ENEMIES; i++) {
    enemies.push({
      active: false, type: 0,
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      hp: 0, maxHp: 0, radius: 0.9,
      fireTimer: 0, phase: 0, hitFlash: 0,
      chargeTime: 0, dummyRespawn: 0, enraged: false
    });
  }

  var pProj = [];
  for (i = 0; i < C.MAX_P_PROJ; i++) {
    pProj.push({
      active: false, kind: 0, // 0 = pulse, 1 = plasma
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0
    });
  }

  var eProj = [];
  for (i = 0; i < C.MAX_E_PROJ; i++) {
    eProj.push({
      active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      life: 0, damage: 10, scale: 0.35, r: 1.0, g: 0.22, b: 0.38,
      rodLen: 0, dx: 0, dy: 0, dz: 1, kb: 0, kbUp: 0
    });
  }

  var particles = [];
  for (i = 0; i < C.MAX_PARTICLES; i++) {
    particles.push({
      active: false,
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      life: 0, maxLife: 1, size: 0.2,
      r: 1, g: 1, b: 1, gravity: 0, mesh: 0
    });
  }

  var coopSnapTargets = [];
  for (var cst = 0; cst < C.MAX_ENEMIES; cst++) {
    coopSnapTargets.push({ active: false, tx: 0, ty: 0, tz: 0 });
  }

  var P = {
    enemies: enemies,
    pProj: pProj,
    eProj: eProj,
    particles: particles,
    crystals: [],
    coopSnapTargets: coopSnapTargets,
    coopBoltBatch: [],
    tmpFwd: [0, 0, 0]
  };

  var F = {};

  window.SkyCore = { C: C, dom: D, state: S, pools: P, fn: F };

  // Shared Helpers
  F.loadSettings = function() {
    try {
      var raw = localStorage.getItem(C.LS_SETTINGS);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed.quality) S.settings.quality = String(parsed.quality);
        if (typeof parsed.sens === 'number') S.settings.sens = parsed.sens;
        if (typeof parsed.padSens === 'number') S.settings.padSens = parsed.padSens;
        if (typeof parsed.volume === 'number') S.settings.volume = parsed.volume;
      }
    } catch (e) {}
  }

  F.saveSettings = function() {
    try {
      localStorage.setItem(C.LS_SETTINGS, JSON.stringify(S.settings));
    } catch (e) {}
  }

  F.sanitizePlayerName = function(raw) {
    if (typeof raw !== 'string') return '';
    return Array.from(raw.trim()).slice(0, C.MAX_PLAYER_NAME_LEN).join('');
  }

  F.loadPlayerName = function() {
    try {
      return F.sanitizePlayerName(localStorage.getItem(C.LS_PLAYER_NAME) || '');
    } catch (e) {
      return '';
    }
  }

  F.savePlayerName = function(raw) {
    var clean = F.sanitizePlayerName(raw);
    try {
      localStorage.setItem(C.LS_PLAYER_NAME, clean);
    } catch (e) {}
    return clean;
  }

  F.updateNameCounter = function() {
    if (!D.playerNameInput || !D.playerNameCount) return;
    var clipped = Array.from(D.playerNameInput.value).slice(0, C.MAX_PLAYER_NAME_LEN).join('');
    if (D.playerNameInput.value !== clipped) {
      D.playerNameInput.value = clipped;
    }
    var len = Array.from(clipped).length;
    D.playerNameCount.textContent = len + ' / ' + C.MAX_PLAYER_NAME_LEN;
  }

  F.syncPlayerNameUI = function() {
    if (D.stagePlayerNameEl) D.stagePlayerNameEl.textContent = S.currentPlayerName;
    if (D.arenaStagePlayerNameEl) D.arenaStagePlayerNameEl.textContent = S.currentPlayerName;
    if (D.multiRoomPlayerNameEl) D.multiRoomPlayerNameEl.textContent = S.currentPlayerName;
    if (D.lobbyPlayerNameEl) D.lobbyPlayerNameEl.textContent = S.currentPlayerName;
    if (D.hudPlayerName) D.hudPlayerName.textContent = S.currentPlayerName;
    var resNameEl = document.getElementById('resPlayerName');
    if (resNameEl) resNameEl.textContent = S.currentPlayerName;
  }

  F.isCoopActive = function() {
    return S.isCoopSession && M && M.isActive();
  }

  F.resetCoopStats = function() {
    for (var s = 1; s <= 4; s++) {
      S.coopStats[s].score = 0;
      S.coopStats[s].kills = 0;
      S.coopStats[s].dmg = 0;
    }
    S.hudCache.coopStatsSig = '';
  }

  F.serializeCoopStats = function() {
    var out = [];
    for (var s = 1; s <= 4; s++) {
      var st = S.coopStats[s];
      out.push([s, Math.round(st.score), st.kills, Math.round(st.dmg)]);
    }
    return out;
  }

  F.applyCoopStatsSnapshot = function(ps) {
    if (!Array.isArray(ps)) return;
    for (var i = 0; i < ps.length; i++) {
      var row = ps[i];
      if (!row || row.length < 4) continue;
      var slot = row[0];
      if (slot < 1 || slot > 4) continue;
      S.coopStats[slot].score = row[1] || 0;
      S.coopStats[slot].kills = row[2] || 0;
      S.coopStats[slot].dmg = row[3] || 0;
    }
    if (F.isCoopActive()) {
      var mySlot = M.getMySlot();
      if (mySlot >= 1 && mySlot <= 4) {
        S.score = S.coopStats[mySlot].score;
        S.kills = S.coopStats[mySlot].kills;
      }
    }
  }

  F.getCharacterJumpMultiplier = function(designId) {
    var idx = (designId === 1 || designId === 2) ? designId : 0;
    var spec = (M && M.getDesignSpec) ? M.getDesignSpec(idx) : C.CHAR_STAT_PRESETS[idx];
    return (spec && typeof spec.jumpMult === 'number' && spec.jumpMult > 0) ? spec.jumpMult : 1.0;
  }

  F.applyCharacterJumpStats = function(designId, customMult) {
    var mult = (typeof customMult === 'number' && customMult > 0)
      ? customMult
      : F.getCharacterJumpMultiplier(designId);
    S.charJumpMult = mult;
    S.playerJumpVel = +(C.BASE_JUMP_VEL * mult).toFixed(3);
    S.playerDoubleJumpVel = +(C.BASE_DOUBLE_JUMP_VEL * mult).toFixed(3);
    return {
      jumpMult: S.charJumpMult,
      jumpVel: S.playerJumpVel,
      doubleJumpVel: S.playerDoubleJumpVel
    };
  }

  F.applyCharacterDesignStats = function(designId) {
    var idx = (designId === 1 || designId === 2) ? designId : 0;
    var spec = (M && M.getDesignSpec) ? M.getDesignSpec(idx) : C.CHAR_STAT_PRESETS[idx];
    S.currentCharDesign = idx;
    S.charHpMult = spec.hpMult;
    S.charAtkMult = spec.atkMult;
    S.charSpdMult = spec.spdMult;

    S.playerMaxHp = Math.round(C.BASE_MAX_HP * S.charHpMult);
    S.playerPulseDamage = +(C.BASE_PULSE_DAMAGE * S.charAtkMult).toFixed(2);
    S.playerPlasmaDamage = +(C.BASE_PLASMA_DAMAGE * S.charAtkMult).toFixed(2);
    S.playerWalkSpeed = +(C.BASE_WALK_SPEED * S.charSpdMult).toFixed(3);
    F.applyCharacterJumpStats(idx);

    S.player.maxHp = S.playerMaxHp;
    if (S.gameState !== 'PLAYING' && S.gameState !== 'PAUSED') {
      S.player.hp = S.playerMaxHp;
    } else if (S.player.hp > S.player.maxHp) {
      S.player.hp = S.player.maxHp;
    }
  }

  F.rebuildCrystals = function() {
    P.crystals.length = 0;
    for (var ci = 0; ci < W.crystalSpawns.length; ci++) {
      var cs = W.crystalSpawns[ci];
      P.crystals.push({
        active: true, respawnTimer: 0,
        x: cs.x, y: cs.y, z: cs.z,
        phase: ci * 0.7
      });
    }
  }

  F.setTextCached = function(key, el, val) {
    if (S.hudCache[key] !== val) {
      S.hudCache[key] = val;
      el.textContent = val;
    }
  }

  F.setScaleXCached = function(key, el, ratio) {
    var r = Math.max(0, Math.min(1, ratio));
    var q = Math.round(r * 200) / 200;
    if (S.hudCache[key] !== q) {
      S.hudCache[key] = q;
      el.style.transform = 'scaleX(' + q + ')';
    }
  }

  F.setClassCached = function(key, el, cls, flag) {
    if (S.hudCache[key] !== flag) {
      S.hudCache[key] = flag;
      el.classList.toggle(cls, flag);
    }
  }

  F.triggerFlash = function(cls) {
    D.screenFlash.className = 'screen-flash ' + cls;
    S.flashTimer = 0.16;
  }

  F.spawnParticle = function(x, y, z, vx, vy, vz, size, life, r, g, b, grav, mesh) {
    for (var idx = 0; idx < C.MAX_PARTICLES; idx++) {
      var p = P.particles[idx];
      if (!p.active) {
        p.active = true;
        p.x = x; p.y = y; p.z = z;
        p.vx = vx; p.vy = vy; p.vz = vz;
        p.size = size;
        p.life = life;
        p.maxLife = life;
        p.r = r; p.g = g; p.b = b;
        p.gravity = grav || 0;
        p.mesh = mesh || 0;
        return;
      }
    }
  }

  F.spawnBurst = function(x, y, z, count, speed, size, life, r, g, b, grav) {
    for (var k = 0; k < count; k++) {
      var a = Math.random() * Math.PI * 2;
      var elev = (Math.random() - 0.3) * 1.4;
      var sp = speed * (0.45 + Math.random() * 0.75);
      F.spawnParticle(
        x, y, z,
        Math.cos(a) * sp, elev * sp, Math.sin(a) * sp,
        size * (0.7 + Math.random() * 0.6),
        life * (0.7 + Math.random() * 0.5),
        r, g, b, grav, k % 2
      );
    }
  }

  F.getForwardVec = function(yaw, pitch, out) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    out[0] = -sy * cp;
    out[1] = sp;
    out[2] = -cy * cp;
  }

  F.distToPlayer = function(x, y, z) {
    return Math.hypot(x - S.player.x, y - (S.player.y + C.EYE_HEIGHT), z - S.player.z);
  }

  F.rebuildCrystals();
})();
