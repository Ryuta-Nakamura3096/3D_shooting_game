(function () {
  'use strict';

  var R = window.SkyRenderer;
  var W = window.SkyWorld;
  var A = window.SkyAudio;
  var M = window.SkyMulti;

  // Constants
  // Version display: increment patch (3rd number: 2.4.22, 2.4.23, ...) by +1 on each future minor-update change.
  // Do NOT change major/minor (1st/2nd numbers) unless explicitly instructed by the user.
  var GAME_VERSION = 'ver 2.4.22';

  var PLAYER_RADIUS = 0.42;
  var PLAYER_HEIGHT = 2.35;
  var EYE_HEIGHT = 2.15;
  var HEAL_COOLDOWN = 1.5;
  var HEAL_HOLD_TIME = 0.5;
  var GRAVITY = 26.0;
  var BASE_MAX_HP = 100;
  var BASE_PULSE_DAMAGE = 18;
  var BASE_PLASMA_DAMAGE = 78;
  var BASE_WALK_SPEED = 11.5;

  var CHAR_STAT_PRESETS = [
    { name: 'STRIKER', hpMult: 1.0, atkMult: 1.0, spdMult: 1.0 },
    { name: 'VANGUARD', hpMult: 2.0, atkMult: 0.5, spdMult: 0.75 },
    { name: 'PHANTOM', hpMult: 0.75, atkMult: 2.0, spdMult: 1.2 }
  ];

  var currentCharDesign = 0;
  var charHpMult = 1.0;
  var charAtkMult = 1.0;
  var charSpdMult = 1.0;

  var playerMaxHp = BASE_MAX_HP;
  var playerPulseDamage = BASE_PULSE_DAMAGE;
  var playerPlasmaDamage = BASE_PLASMA_DAMAGE;
  var playerWalkSpeed = BASE_WALK_SPEED;
  var JUMP_VEL = 11.4;
  var DOUBLE_JUMP_VEL = 11.2;
  var COYOTE_MAX = 0.12;
  var GRAPPLE_RANGE = 48.0;

  var MAX_ENEMIES = 48;
  var MAX_P_PROJ = 64;
  var MAX_E_PROJ = 160;
  var MAX_PARTICLES = 320;

  var LS_PLAYER_NAME = 'skycore_player_name_v1';
  var LS_SETTINGS = 'skycore_settings_v1';
  var MAX_PLAYER_NAME_LEN = 5;

  // DOM References
  var menuBackdrop = document.getElementById('menuBackdrop');
  var menuGamepadBadge = document.getElementById('menuGamepadBadge');
  var appVersionBadge = document.getElementById('appVersionBadge');
  if (appVersionBadge) appVersionBadge.textContent = GAME_VERSION;
  var titlePage = document.getElementById('titlePage');
  var titleLogoEl = document.querySelector('.title-logo');
  var titleStartBtn = document.getElementById('titleStartBtn');

  var nameScreen = document.getElementById('nameScreen');
  var backToTitleBtn = document.getElementById('backToTitleBtn');
  var playerNameInput = document.getElementById('playerNameInput');
  var playerNameCount = document.getElementById('playerNameCount');
  var confirmNameBtn = document.getElementById('confirmNameBtn');

  var stageScreen = document.getElementById('stageScreen');
  var backToNameBtn = document.getElementById('backToNameBtn');
  var stagePlayerNameEl = document.getElementById('stagePlayerName');
  var stageArenaBtn = document.getElementById('stageArenaBtn');
  var stageMultiBtn = document.getElementById('stageMultiBtn');
  var stagePracticeBtn = document.getElementById('stagePracticeBtn');

  var multiRoomScreen = document.getElementById('multiRoomScreen');
  var backFromMultiRoomBtn = document.getElementById('backFromMultiRoomBtn');
  var multiRoomPlayerNameEl = document.getElementById('multiRoomPlayerName');
  var generatedRoomCodeEl = document.getElementById('generatedRoomCode');
  var copyGeneratedCodeBtn = document.getElementById('copyGeneratedCodeBtn');
  var regenRoomCodeBtn = document.getElementById('regenRoomCodeBtn');
  var createRoomBtn = document.getElementById('createRoomBtn');
  var joinRoomCodeInput = document.getElementById('joinRoomCodeInput');
  var joinCodeCountEl = document.getElementById('joinCodeCount');
  var joinRoomBtn = document.getElementById('joinRoomBtn');
  var multiRoomStatusEl = document.getElementById('multiRoomStatus');

  var multiLobbyScreen = document.getElementById('multiLobbyScreen');
  var multiLobbyHeroEl = multiLobbyScreen ? multiLobbyScreen.querySelector('.multi-lobby-hero') : null;
  var leaveLobbyBtn = document.getElementById('leaveLobbyBtn');
  var lobbyPlayerNameEl = document.getElementById('lobbyPlayerName');
  var lobbyCodeChipEl = document.getElementById('lobbyCodeChip');
  var lobbyCodeTextEl = document.getElementById('lobbyCodeText');
  var copyLobbyCodeBtn = document.getElementById('copyLobbyCodeBtn');
  var lobbyHeadingEl = document.getElementById('lobbyHeading');
  var lobbySubtitleEl = document.getElementById('lobbySubtitle');
  var lobbyGridEl = document.getElementById('lobbyGrid');
  var lobbyReadyWrapEl = document.getElementById('lobbyReadyWrap');
  var lobbyReadyBtn = document.getElementById('lobbyReadyBtn');
  var lobbyReadyHintEl = document.getElementById('lobbyReadyHint');
  var soloReadyWrapEl = document.getElementById('soloReadyWrap');
  var soloReadyBtn = document.getElementById('soloReadyBtn');

  var arenaStageScreen = document.getElementById('arenaStageScreen');
  var backToModeBtn = document.getElementById('backToModeBtn');
  var arenaStagePlayerNameEl = document.getElementById('arenaStagePlayerName');
  var arenaStageSubtitleEl = document.getElementById('arenaStageSubtitle');
  var arenaStageHintEl = document.getElementById('arenaStageHint');
  var multiVoteTimerEl = document.getElementById('multiVoteTimer');
  var multiVoteTimerValEl = document.getElementById('multiVoteTimerVal');
  var arenaSkyBtn = document.getElementById('arenaSkyBtn');
  var arenaForestBtn = document.getElementById('arenaForestBtn');
  var arenaVolcanoBtn = document.getElementById('arenaVolcanoBtn');
  var stageDecidedModal = document.getElementById('stageDecidedModal');
  var decidedStageNameEl = document.getElementById('decidedStageName');
  var decidedProgressFillEl = document.getElementById('decidedProgressFill');
  var decidedCountdownTextEl = document.getElementById('decidedCountdownText');
  var multiVoteInterval = 0;
  var multiCountdownInterval = 0;

  var gameScreen = document.getElementById('gameScreen');
  var canvas = document.getElementById('gameCanvas');
  var hudEl = document.getElementById('hud');
  var screenFlash = document.getElementById('screenFlash');

  var toggleControlsBtn = document.getElementById('toggleControlsBtn');
  var toggleSettingsBtn = document.getElementById('toggleSettingsBtn');
  var controlsModal = document.getElementById('controlsModal');
  var settingsModal = document.getElementById('settingsModal');
  var closeControlsModalBtn = document.getElementById('closeControlsModalBtn');
  var closeSettingsModalBtn = document.getElementById('closeSettingsModalBtn');

  var pauseModal = document.getElementById('pauseModal');
  var resultModal = document.getElementById('resultModal');
  var guardModal = document.getElementById('guardModal');

  var hudMode = document.getElementById('hudMode');
  var wavePill = document.getElementById('wavePill');
  var enemiesPill = document.getElementById('enemiesPill');
  var coopPlayersPill = document.getElementById('coopPlayersPill');
  var hudCoopInfo = document.getElementById('hudCoopInfo');
  var coopRespawnBanner = document.getElementById('coopRespawnBanner');
  var coopRespawnText = document.getElementById('coopRespawnText');
  var hudWave = document.getElementById('hudWave');
  var hudEnemies = document.getElementById('hudEnemies');
  var hudPlayerName = document.getElementById('hudPlayerName');
  var hudScore = document.getElementById('hudScore');
  var comboPill = document.getElementById('comboPill');
  var hudCombo = document.getElementById('hudCombo');
  var perfPill = document.getElementById('perfPill');
  var hudPerf = document.getElementById('hudPerf');
  var waveBanner = document.getElementById('waveBanner');

  var crosshair = document.getElementById('crosshair');
  var crosshairAmmo = document.getElementById('crosshairAmmo');
  var hitmarker = document.getElementById('hitmarker');
  var grappleHint = document.getElementById('grappleHint');
  var reloadHint = document.getElementById('reloadHint');
  var healHint = document.getElementById('healHint');
  var controlsOverlay = document.getElementById('controlsOverlay');

  var hudHpText = document.getElementById('hudHpText');
  var hudHpFill = document.getElementById('hudHpFill');
  var hudEnergyText = document.getElementById('hudEnergyText');
  var hudEnergyFill = document.getElementById('hudEnergyFill');
  var jumpPip1 = document.getElementById('jumpPip1');
  var jumpPip2 = document.getElementById('jumpPip2');

  var hudAmmo = document.getElementById('hudAmmo');
  var cardLmb = document.getElementById('cardLmb');
  var cardRmb = document.getElementById('cardRmb');
  var cardGrapple = document.getElementById('cardGrapple');
  var cardHeal = document.getElementById('cardHeal');
  var cdLmb = document.getElementById('cdLmb');
  var cdRmb = document.getElementById('cdRmb');
  var cdGrapple = document.getElementById('cdGrapple');
  var cdHeal = document.getElementById('cdHeal');

  // Settings & Persisted State
  var settings = {
    quality: '1',
    sens: 1.0,
    padSens: 1.0,
    volume: 0.5
  };

  function loadSettings() {
    try {
      var raw = localStorage.getItem(LS_SETTINGS);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed.quality) settings.quality = String(parsed.quality);
        if (typeof parsed.sens === 'number') settings.sens = parsed.sens;
        if (typeof parsed.padSens === 'number') settings.padSens = parsed.padSens;
        if (typeof parsed.volume === 'number') settings.volume = parsed.volume;
      }
    } catch (e) {}
  }

  function saveSettings() {
    try {
      localStorage.setItem(LS_SETTINGS, JSON.stringify(settings));
    } catch (e) {}
  }

  function sanitizePlayerName(raw) {
    if (typeof raw !== 'string') return '';
    return Array.from(raw.trim()).slice(0, MAX_PLAYER_NAME_LEN).join('');
  }

  function loadPlayerName() {
    try {
      return sanitizePlayerName(localStorage.getItem(LS_PLAYER_NAME) || '');
    } catch (e) {
      return '';
    }
  }

  function savePlayerName(raw) {
    var clean = sanitizePlayerName(raw);
    try {
      localStorage.setItem(LS_PLAYER_NAME, clean);
    } catch (e) {}
    return clean;
  }

  function updateNameCounter() {
    if (!playerNameInput || !playerNameCount) return;
    var clipped = Array.from(playerNameInput.value).slice(0, MAX_PLAYER_NAME_LEN).join('');
    if (playerNameInput.value !== clipped) {
      playerNameInput.value = clipped;
    }
    var len = Array.from(clipped).length;
    playerNameCount.textContent = len + ' / ' + MAX_PLAYER_NAME_LEN;
  }

  function syncPlayerNameUI() {
    if (stagePlayerNameEl) stagePlayerNameEl.textContent = currentPlayerName;
    if (arenaStagePlayerNameEl) arenaStagePlayerNameEl.textContent = currentPlayerName;
    if (multiRoomPlayerNameEl) multiRoomPlayerNameEl.textContent = currentPlayerName;
    if (lobbyPlayerNameEl) lobbyPlayerNameEl.textContent = currentPlayerName;
    if (hudPlayerName) hudPlayerName.textContent = currentPlayerName;
    var resNameEl = document.getElementById('resPlayerName');
    if (resNameEl) resNameEl.textContent = currentPlayerName;
  }

  // Game State
  var gameState = 'TITLE'; // TITLE | NAME_ENTRY | STAGE_SELECT | ARENA_CHAR_SELECT | ARENA_STAGE_SELECT | MULTI_ROOM | MULTI_LOBBY | MULTI_STAGE_VOTE | PLAYING | PAUSED | RESULT
  var lobbyScreenMode = 'multi'; // 'solo' | 'multi'
  var soloColor = 0;
  var soloDesign = 0;
  var menuTransitionTimer = 0;
  var rafId = 0;
  var gameMode = 'arena';      // arena | free
  var selectedStage = 'arena'; // arena | multi | free
  var generatedRoomCode = '';
  var ARENA_MAPS = ['sky', 'forest', 'volcano'];
  var ARENA_MAP_LABELS = { sky: 'SKY STADIUM', forest: 'FORESTALIS', volcano: 'VOLCANO SEUM' };
  var currentArenaMap = 'sky';
  var selectedArenaMap = 'sky';
  var currentPlayerName = 'GUEST';
  var endlessMode = false;
  var totalTime = 0;
  var runTime = 0;
  var wave = 1;
  var score = 0;
  var kills = 0;
  var combo = 1.0;
  var comboTimer = 0;
  var waveClearTimer = 0;
  var waveBannerTimer = 0;

  var showPerf = false;
  var showControlsOverlay = false;
  var hitmarkerTimer = 0;
  var crosshairAmmoTimer = 0;
  var flashTimer = 0;
  var pointerLockRequestedAt = 0;
  var awaitingLockClick = false;
  var isCoopSession = false;
  var localAlive = true;
  var GHOST_SPEED = 16.0;
  var padGhostUp = false;
  var padGhostDown = false;
  var coopBoltBatch = [];
  var bgTickTimer = 0;
  var coopSnapTargets = [];
  for (var cst = 0; cst < MAX_ENEMIES; cst++) {
    coopSnapTargets.push({ active: false, tx: 0, ty: 0, tz: 0 });
  }
  function isCoopActive() {
    return isCoopSession && M && M.isActive();
  }

  // Input State
  var keys = Object.create(null);
  var mouseLeft = false;
  var mouseRight = false;

  // Gamepad State (W3C Standard FPS Mapping, zero per-frame allocations)
  var prevPadBtns = new Uint8Array(18);
  var activePadIndex = -1;
  var padConnected = false;
  var lastInputSource = 'kb';
  var padMoveX = 0;
  var padMoveZ = 0;
  var padFireHeld = false;
  var padHealHeld = false;
  var padMenuStickLatch = false;
  var padMenuRafId = 0;

  // Player State (reused object)
  var player = {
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
  };

  function applyCharacterDesignStats(designId) {
    var idx = (designId === 1 || designId === 2) ? designId : 0;
    var spec = (M && M.getDesignSpec) ? M.getDesignSpec(idx) : CHAR_STAT_PRESETS[idx];
    currentCharDesign = idx;
    charHpMult = spec.hpMult;
    charAtkMult = spec.atkMult;
    charSpdMult = spec.spdMult;

    playerMaxHp = Math.round(BASE_MAX_HP * charHpMult);
    playerPulseDamage = +(BASE_PULSE_DAMAGE * charAtkMult).toFixed(2);
    playerPlasmaDamage = +(BASE_PLASMA_DAMAGE * charAtkMult).toFixed(2);
    playerWalkSpeed = +(BASE_WALK_SPEED * charSpdMult).toFixed(3);

    player.maxHp = playerMaxHp;
    if (gameState !== 'PLAYING' && gameState !== 'PAUSED') {
      player.hp = playerMaxHp;
    } else if (player.hp > player.maxHp) {
      player.hp = player.maxHp;
    }
  }

  // Fixed Object Pools
  var enemies = [];
  for (var i = 0; i < MAX_ENEMIES; i++) {
    enemies.push({
      active: false, type: 0,
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      hp: 0, maxHp: 0, radius: 0.9,
      fireTimer: 0, phase: 0, hitFlash: 0,
      chargeTime: 0, dummyRespawn: 0
    });
  }

  var pProj = [];
  for (i = 0; i < MAX_P_PROJ; i++) {
    pProj.push({
      active: false, kind: 0, // 0 = pulse, 1 = plasma
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0
    });
  }

  var eProj = [];
  for (i = 0; i < MAX_E_PROJ; i++) {
    eProj.push({
      active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      life: 0, damage: 10, scale: 0.35, r: 1.0, g: 0.22, b: 0.38,
      rodLen: 0, dx: 0, dy: 0, dz: 1, kb: 0, kbUp: 0
    });
  }

  var particles = [];
  for (i = 0; i < MAX_PARTICLES; i++) {
    particles.push({
      active: false,
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      life: 0, maxLife: 1, size: 0.2,
      r: 1, g: 1, b: 1, gravity: 0, mesh: 0
    });
  }

  var crystals = [];
  function rebuildCrystals() {
    crystals.length = 0;
    for (var ci = 0; ci < W.crystalSpawns.length; ci++) {
      var cs = W.crystalSpawns[ci];
      crystals.push({
        active: true, respawnTimer: 0,
        x: cs.x, y: cs.y, z: cs.z,
        phase: ci * 0.7
      });
    }
  }
  rebuildCrystals();

  // Dirty-check HUD cache
  var hudCache = {};
  function setTextCached(key, el, val) {
    if (hudCache[key] !== val) {
      hudCache[key] = val;
      el.textContent = val;
    }
  }
  function setScaleXCached(key, el, ratio) {
    var r = Math.max(0, Math.min(1, ratio));
    var q = Math.round(r * 200) / 200;
    if (hudCache[key] !== q) {
      hudCache[key] = q;
      el.style.transform = 'scaleX(' + q + ')';
    }
  }
  function setClassCached(key, el, cls, flag) {
    if (hudCache[key] !== flag) {
      hudCache[key] = flag;
      el.classList.toggle(cls, flag);
    }
  }

  // Helpers
  function triggerFlash(cls) {
    screenFlash.className = 'screen-flash ' + cls;
    flashTimer = 0.16;
  }

  function spawnParticle(x, y, z, vx, vy, vz, size, life, r, g, b, grav, mesh) {
    for (var idx = 0; idx < MAX_PARTICLES; idx++) {
      var p = particles[idx];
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

  function spawnBurst(x, y, z, count, speed, size, life, r, g, b, grav) {
    for (var k = 0; k < count; k++) {
      var a = Math.random() * Math.PI * 2;
      var elev = (Math.random() - 0.3) * 1.4;
      var sp = speed * (0.45 + Math.random() * 0.75);
      spawnParticle(
        x, y, z,
        Math.cos(a) * sp, elev * sp, Math.sin(a) * sp,
        size * (0.7 + Math.random() * 0.6),
        life * (0.7 + Math.random() * 0.5),
        r, g, b, grav, k % 2
      );
    }
  }

  function getForwardVec(yaw, pitch, out) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    out[0] = -sy * cp;
    out[1] = sp;
    out[2] = -cy * cp;
  }
  var tmpFwd = [0, 0, 0];

  function spawnEnemy(type, x, y, z, waveScale) {
    for (var k = 0; k < MAX_ENEMIES; k++) {
      var e = enemies[k];
      if (!e.active) {
        e.active = true;
        e.type = type; // 0: Scout, 1: Charger, 2: Sniper, 3: Overlord Boss, 4: Dummy, 5: Thorn Weaver, 6: Magma Laser Striker, 7: Sylvan Warden Boss, 8: Canopy Stalker, 9: Ignis Colossus Boss
        e.x = x; e.y = y; e.z = z;
        e.vx = 0; e.vy = 0; e.vz = 0;
        e.phase = Math.random() * 6.28;
        e.hitFlash = 0;
        e.chargeTime = 0;
        e.dummyRespawn = 0;

        var stageHpMult = (gameMode === 'arena' && currentArenaMap === 'volcano')
          ? 1.32
          : ((gameMode === 'arena' && currentArenaMap === 'forest') ? 1.15 : 1.0);
        var mult = (1 + (waveScale - 1) * 0.16) * stageHpMult;
        if (type === 0) { // Scout Drone
          e.maxHp = Math.round(45 * mult);
          e.radius = 0.95;
          e.fireTimer = 1.0 + Math.random() * 1.5;
        } else if (type === 1) { // Charger Cube
          e.maxHp = Math.round(75 * mult);
          e.radius = 1.1;
          e.fireTimer = 2.0;
        } else if (type === 2) { // Sniper Sentinel
          e.maxHp = Math.round(60 * mult);
          e.radius = 1.05;
          e.fireTimer = 2.2 + Math.random();
        } else if (type === 3) { // Overlord Boss (Sky Stage boss / Volcano Wave 4 Mid-Boss)
          e.maxHp = Math.round(560 * mult);
          e.radius = 2.4;
          e.fireTimer = 1.5;
        } else if (type === 5) { // Forestalis: Thorn Weaver
          e.maxHp = Math.round(72 * mult);
          e.radius = 1.08;
          e.fireTimer = 1.45 + Math.random() * 0.8;
        } else if (type === 6) { // Volcano Seum: Magma Laser Striker
          e.maxHp = Math.round(86 * mult);
          e.radius = 1.25;
          e.fireTimer = 2.0 + Math.random() * 0.9;
        } else if (type === 7) { // Forestalis Boss: Sylvan Warden (Knockback Gale Boss)
          e.maxHp = Math.round(820 * mult);
          e.radius = 2.55;
          e.fireTimer = 0.88;
        } else if (type === 8) { // Forestalis 2nd New Enemy: Canopy Stalker
          e.maxHp = Math.round(76 * mult);
          e.radius = 1.05;
          e.fireTimer = 1.4 + Math.random() * 0.8;
        } else if (type === 9) { // Volcano Seum Final Boss: Ignis Colossus
          e.maxHp = Math.round(1150 * mult);
          e.radius = 2.8;
          e.fireTimer = 1.25;
        } else { // Target Dummy (Free mode)
          e.maxHp = 80;
          e.radius = 1.05;
          e.fireTimer = 999;
        }
        e.hp = e.maxHp;
        return;
      }
    }
  }

  function startWave(w) {
    wave = w;
    var isForest = currentArenaMap === 'forest';
    var isVolcano = currentArenaMap === 'volcano';
    var isVolcanoMidBoss = isVolcano && w === 4 && !endlessMode;

    if (w % 5 === 0) {
      waveBanner.textContent = isForest
        ? 'FINAL WAVE 5 — SYLVAN WARDEN'
        : (isVolcano ? 'FINAL WAVE 5 — IGNIS COLOSSUS' : 'FINAL WAVE 5 — OVERLORD CORE');
    } else if (isVolcanoMidBoss) {
      waveBanner.textContent = 'WAVE 4 — MID-BOSS: OVERLORD CORE';
    } else {
      waveBanner.textContent = 'WAVE ' + w + ' START';
    }
    waveBanner.classList.remove('hidden');
    waveBannerTimer = 2.8;
    if (isCoopActive() && M.isHost()) {
      M.sendWaveEvent('start', w, waveBanner.textContent);
    }

    var spawns = W.enemySpawns;
    if (w % 5 === 0) {
      // Boss wave + escorts
      var bossType = isForest ? 7 : (isVolcano ? 9 : 3);
      var bossZ = isVolcano ? -2 : -16;
      spawnEnemy(bossType, 0, isVolcano ? 15.5 : 14.5, bossZ, w);
      var escorts = (isForest || isVolcano) ? (5 + Math.floor(w / 2)) : (3 + Math.floor(w / 2));
      for (var i = 0; i < escorts; i++) {
        var sp = spawns[i % spawns.length];
        var et;
        if (isForest) {
          et = i % 4 === 0 ? 8 : (i % 3 === 0 ? 5 : (i % 2 === 0 ? 2 : 0));
        } else if (isVolcano) {
          et = i % 3 === 0 ? 6 : (i % 2 === 0 ? 1 : 2);
        } else {
          et = i % 2 === 0 ? 0 : 2;
        }
        spawnEnemy(et, sp.x, sp.y + (et === 6 ? 2.5 : 0), sp.z, w);
      }
    } else if (isVolcanoMidBoss) {
      // Volcano Seum Wave 4 Mid-Boss: Overlord Core (SKY STAGE boss) + 5 Volcano escorts
      spawnEnemy(3, 0, 15.0, -2, w);
      for (var mv = 0; mv < 5; mv++) {
        var msp = spawns[mv % spawns.length];
        var met = mv % 3 === 0 ? 6 : (mv % 2 === 0 ? 1 : 2);
        spawnEnemy(met, msp.x, msp.y + (met === 6 || met === 2 ? 2.5 : 0), msp.z, w);
      }
    } else {
      var total = isForest ? (6 + w * 2) : (isVolcano ? (5 + w * 2) : (4 + w * 2));
      for (var j = 0; j < total; j++) {
        var s = spawns[j % spawns.length];
        var jitterX = (Math.random() - 0.5) * 6;
        var jitterZ = (Math.random() - 0.5) * 6;
        var t = 0;
        if (isForest) {
          if (j % 4 === 1) t = 5;      // Thorn Weaver
          else if (j % 4 === 2) t = 8; // Canopy Stalker
          else if (w >= 2 && j % 5 === 3) t = 1;
          else if (w >= 3 && j % 6 === 0) t = 2;
        } else if (isVolcano) {
          if (j % 3 === 1) t = 6;      // Magma Laser Striker
          else if (j % 3 === 2) t = 1;
          else if (w >= 2 && j % 4 === 0) t = 2;
        } else {
          if (w >= 2 && j % 3 === 1) t = 1;
          if (w >= 3 && j % 4 === 2) t = 2;
        }
        spawnEnemy(t, s.x + jitterX, s.y + (t === 2 || t === 6 ? 3.5 : 0), s.z + jitterZ, w);
      }
    }
  }

  function setupFreeModeDummies() {
    // 2 stationary targets right in front of the central island spawn
    spawnEnemy(4, -4.5, 2.5, -9.5, 1);
    spawnEnemy(4,  4.5, 2.5, -9.5, 1);
    var spawns = W.enemySpawns;
    for (var i = 0; i < spawns.length; i++) {
      spawnEnemy(4, spawns[i].x, spawns[i].y, spawns[i].z, 1);
    }
  }

  function resetRun(mode, keepEndless) {
    gameMode = mode;
    endlessMode = !!keepEndless;
    runTime = 0;
    wave = 1;
    score = 0;
    kills = 0;
    combo = 1.0;
    comboTimer = 0;
    waveClearTimer = 0;
    waveBannerTimer = 0;

    var spOff = isCoopActive() ? M.getSpawnOffset(M.getMySlot()) : [0, 0];
    player.x = W.spawnPoint.x + spOff[0]; player.y = W.spawnPoint.y; player.z = W.spawnPoint.z + spOff[1];
    localAlive = true;
    if (coopRespawnBanner) coopRespawnBanner.classList.add('hidden');
    coopBoltBatch.length = 0;
    for (var rst = 0; rst < MAX_ENEMIES; rst++) coopSnapTargets[rst].active = false;
    player.vx = 0; player.vy = 0; player.vz = 0;
    player.yaw = 0; player.pitch = -0.02;
    player.fov = 76;
    player.grounded = true;
    player.coyoteTimer = 0;
    player.jumpsLeft = 2;
    crosshairAmmoTimer = 0;
    var runDesign = isCoopActive() ? M.getMyDesign() : (mode === 'arena' ? soloDesign : 0);
    applyCharacterDesignStats(runDesign);
    player.maxHp = playerMaxHp;
    player.hp = player.maxHp;
    player.energy = 50;
    player.ammo = 30;
    player.reloadTimer = 0;
    player.fireCooldown = 0;
    player.plasmaCooldown = 0;
    player.grappleCooldown = 0;
    player.healCooldown = 0;
    player.healHoldTimer = 0;
    player.grappleActive = false;
    player.grappleTimer = 0;
    player.rightRecoil = 0;
    player.leftRecoil = 0;
    player.hurtInvuln = 0;
    player.hazardCooldown = 0;

    for (var k = 0; k < MAX_ENEMIES; k++) enemies[k].active = false;
    for (k = 0; k < MAX_P_PROJ; k++) pProj[k].active = false;
    for (k = 0; k < MAX_E_PROJ; k++) eProj[k].active = false;
    for (k = 0; k < MAX_PARTICLES; k++) particles[k].active = false;
    rebuildCrystals();

    if (gameMode === 'arena') {
      if (!isCoopActive() || M.isHost()) {
        startWave(1);
      } else {
        waveBanner.textContent = 'WAVE 1 START';
        waveBanner.classList.remove('hidden');
        waveBannerTimer = 2.8;
      }
      hudMode.textContent = ARENA_MAP_LABELS[currentArenaMap] || 'SKY STADIUM';
      wavePill.classList.remove('hidden');
      enemiesPill.classList.remove('hidden');
      if (coopPlayersPill) coopPlayersPill.classList.toggle('hidden', !isCoopActive());
    } else {
      setupFreeModeDummies();
      hudMode.textContent = '練習場';
      wavePill.classList.add('hidden');
      enemiesPill.classList.add('hidden');
      if (coopPlayersPill) coopPlayersPill.classList.add('hidden');
      waveBanner.textContent = '練習場 — 敵が動かないフリープレイ';
      waveBanner.classList.remove('hidden');
      waveBannerTimer = 2.4;
    }
  }

  function requestLockSafe() {
    if (!canvas.requestPointerLock) return;
    pointerLockRequestedAt = performance.now();
    try {
      var res = canvas.requestPointerLock();
      if (res && typeof res.catch === 'function') {
        res.catch(function () {
          // Browser cooldown right after Esc; user can click canvas or Resume again
          awaitingLockClick = true;
          var notice = document.getElementById('pauseNotice');
          if (notice && gameState === 'PAUSED') {
            notice.textContent = 'ブラウザのロック待機中です。もう一度「ゲーム再開」または画面をクリックしてください。';
          }
        });
      }
    } catch (err) {
      awaitingLockClick = true;
    }
  }

  function clearMenuTransition() {
    if (menuTransitionTimer) {
      clearTimeout(menuTransitionTimer);
      menuTransitionTimer = 0;
    }
    var screens = [titlePage, nameScreen, stageScreen, arenaStageScreen, multiRoomScreen, multiLobbyScreen];
    for (var i = 0; i < screens.length; i++) {
      var content = screens[i] ? screens[i].querySelector('.card-content') : null;
      if (content) {
        content.classList.remove('menu-fade-out');
        content.classList.remove('menu-fade-in');
      }
    }
  }

  function hideAllMenuScreens() {
    titlePage.classList.add('hidden');
    nameScreen.classList.add('hidden');
    stageScreen.classList.add('hidden');
    if (arenaStageScreen) arenaStageScreen.classList.add('hidden');
    if (multiRoomScreen) multiRoomScreen.classList.add('hidden');
    if (multiLobbyScreen) multiLobbyScreen.classList.add('hidden');
  }

  function transitionMenuScreen(fromEl, toEl, nextState, onShown) {
    if (menuTransitionTimer) return;
    if (menuBackdrop) menuBackdrop.classList.remove('hidden');

    var fromContent = fromEl ? fromEl.querySelector('.card-content') : null;
    var toContent = toEl ? toEl.querySelector('.card-content') : null;
    if (!fromEl || fromEl.classList.contains('hidden') || !fromContent) {
      clearMenuTransition();
      hideAllMenuScreens();
      toEl.classList.remove('hidden');
      if (toContent) {
        toContent.classList.remove('menu-fade-out', 'menu-fade-in');
        void toContent.offsetWidth;
        toContent.classList.add('menu-fade-in');
      }
      gameState = nextState;
      syncPadButtonsSnapshot();
      if (onShown) onShown();
      return;
    }

    fromContent.classList.remove('menu-fade-in');
    fromContent.classList.add('menu-fade-out');

    menuTransitionTimer = setTimeout(function () {
      menuTransitionTimer = 0;
      fromEl.classList.add('hidden');
      fromContent.classList.remove('menu-fade-out');
      if (menuBackdrop) menuBackdrop.classList.remove('hidden');
      toEl.classList.remove('hidden');
      if (toContent) {
        toContent.classList.remove('menu-fade-out', 'menu-fade-in');
        void toContent.offsetWidth;
        toContent.classList.add('menu-fade-in');
      }
      gameState = nextState;
      syncPadButtonsSnapshot();
      if (onShown) onShown();
    }, 160);
  }

  function clearStageFocusRing() {
    if (stageArenaBtn) stageArenaBtn.classList.remove('pad-selected');
    if (stageMultiBtn) stageMultiBtn.classList.remove('pad-selected');
    if (stagePracticeBtn) stagePracticeBtn.classList.remove('pad-selected');
  }

  function highlightStageButton(stage, showFocusRing) {
    selectedStage = (stage === 'free' || stage === 'multi') ? stage : 'arena';
    if (stageArenaBtn) {
      stageArenaBtn.classList.toggle('pad-selected', !!showFocusRing && selectedStage === 'arena');
    }
    if (stageMultiBtn) {
      stageMultiBtn.classList.toggle('pad-selected', !!showFocusRing && selectedStage === 'multi');
    }
    if (stagePracticeBtn) {
      stagePracticeBtn.classList.toggle('pad-selected', !!showFocusRing && selectedStage === 'free');
    }
  }

  function clearArenaMapFocusRing() {
    if (arenaSkyBtn) arenaSkyBtn.classList.remove('pad-selected');
    if (arenaForestBtn) arenaForestBtn.classList.remove('pad-selected');
    if (arenaVolcanoBtn) arenaVolcanoBtn.classList.remove('pad-selected');
  }

  function highlightArenaMapButton(mapId, showFocusRing) {
    selectedArenaMap = (mapId === 'forest' || mapId === 'volcano') ? mapId : 'sky';
    if (arenaSkyBtn) arenaSkyBtn.classList.toggle('pad-selected', !!showFocusRing && selectedArenaMap === 'sky');
    if (arenaForestBtn) arenaForestBtn.classList.toggle('pad-selected', !!showFocusRing && selectedArenaMap === 'forest');
    if (arenaVolcanoBtn) arenaVolcanoBtn.classList.toggle('pad-selected', !!showFocusRing && selectedArenaMap === 'volcano');
  }

  function cycleArenaMap(dir) {
    var idx = ARENA_MAPS.indexOf(selectedArenaMap);
    if (idx < 0) idx = 0;
    var nextIdx = (idx + dir + ARENA_MAPS.length) % ARENA_MAPS.length;
    highlightArenaMapButton(ARENA_MAPS[nextIdx], true);
  }

  function stopMultiTimers() {
    if (multiVoteInterval) {
      clearInterval(multiVoteInterval);
      multiVoteInterval = 0;
    }
    if (multiCountdownInterval) {
      clearInterval(multiCountdownInterval);
      multiCountdownInterval = 0;
    }
  }

  function clearStageVoteBadges() {
    var containers = document.querySelectorAll('.stage-vote-badges');
    for (var i = 0; i < containers.length; i++) {
      containers[i].innerHTML = '';
    }
    if (arenaSkyBtn) arenaSkyBtn.classList.remove('voted-by-me');
    if (arenaForestBtn) arenaForestBtn.classList.remove('voted-by-me');
    if (arenaVolcanoBtn) arenaVolcanoBtn.classList.remove('voted-by-me');
  }

  function renderVoteBadges(voteList) {
    if (!M) return;
    clearStageVoteBadges();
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
        if (v.stage === 'sky' && arenaSkyBtn) arenaSkyBtn.classList.add('voted-by-me');
        if (v.stage === 'forest' && arenaForestBtn) arenaForestBtn.classList.add('voted-by-me');
        if (v.stage === 'volcano' && arenaVolcanoBtn) arenaVolcanoBtn.classList.add('voted-by-me');
      }
    }
  }

  function resetArenaStageScreenToSolo() {
    stopMultiTimers();
    clearStageVoteBadges();
    if (multiVoteTimerEl) {
      multiVoteTimerEl.classList.add('hidden');
      multiVoteTimerEl.classList.remove('urgent');
    }
    if (stageDecidedModal) stageDecidedModal.classList.add('hidden');
    if (backToModeBtn) backToModeBtn.textContent = '← キャラ選択へ';
    if (arenaStageSubtitleEl) arenaStageSubtitleEl.textContent = 'プレイするステージを選択してください';
    if (arenaStageHintEl) arenaStageHintEl.textContent = 'クリック / ←→・Enter・A ボタンで出撃（Esc・B でキャラ選択へ）';
  }

  function goToMultiStageVoteScreen(deadline) {
    if (!arenaStageScreen || !M) return;
    stopMultiTimers();
    clearStageVoteBadges();
    if (stageDecidedModal) stageDecidedModal.classList.add('hidden');
    if (multiVoteTimerEl) {
      multiVoteTimerEl.classList.remove('hidden', 'urgent');
    }
    if (backToModeBtn) backToModeBtn.textContent = '← ルーム退出';
    if (arenaStageSubtitleEl) arenaStageSubtitleEl.textContent = '多数決でステージを決定！（クリックで投票 / 同票・未投票はランダム）';
    if (arenaStageHintEl) arenaStageHintEl.textContent = 'クリック / ←→・Enter・A ボタンで投票（制限時間終了で決定）';

    var updateTimer = function () {
      var remainMs = Math.max(0, deadline - M.getServerNow());
      var secs = Math.ceil(remainMs / 1000);
      if (multiVoteTimerValEl) multiVoteTimerValEl.textContent = String(secs);
      if (multiVoteTimerEl) multiVoteTimerEl.classList.toggle('urgent', secs <= 5);
    };
    updateTimer();
    multiVoteInterval = setInterval(updateTimer, 100);

    var fromEl = (gameState === 'MULTI_LOBBY' && multiLobbyScreen && !multiLobbyScreen.classList.contains('hidden'))
      ? multiLobbyScreen
      : null;

    var afterShow = function () {
      var metas = M.getPlayersMeta();
      var initVotes = [];
      for (var i = 0; i < metas.length; i++) {
        initVotes.push({ slot: metas[i].slot, color: metas[i].color, stage: metas[i].vote || null });
      }
      renderVoteBadges(initVotes);
      if (padConnected) startPadMenuPoll();
    };

    if (fromEl && !menuTransitionTimer) {
      transitionMenuScreen(fromEl, arenaStageScreen, 'MULTI_STAGE_VOTE', afterShow);
    } else {
      clearMenuTransition();
      if (menuBackdrop) menuBackdrop.classList.remove('hidden');
      hideAllMenuScreens();
      arenaStageScreen.classList.remove('hidden');
      if (appVersionBadge) appVersionBadge.classList.remove('hidden');
      gameState = 'MULTI_STAGE_VOTE';
      syncPadButtonsSnapshot();
      afterShow();
    }
  }

  function showStageDecidedPopup(stage, startAtMs) {
    stopMultiTimers();
    if (!stageDecidedModal || !M) return;
    if (decidedStageNameEl) {
      decidedStageNameEl.textContent = ARENA_MAP_LABELS[stage] || stage.toUpperCase();
    }
    stageDecidedModal.classList.remove('hidden');

    var totalMs = Math.max(1000, startAtMs - M.getServerNow());
    var tickPopup = function () {
      var remainMs = Math.max(0, startAtMs - M.getServerNow());
      var ratio = Math.max(0, Math.min(1, remainMs / totalMs));
      if (decidedProgressFillEl) decidedProgressFillEl.style.transform = 'scaleX(' + ratio.toFixed(3) + ')';
      if (decidedCountdownTextEl) {
        decidedCountdownTextEl.textContent = remainMs > 0
          ? ('開始まで ' + Math.ceil(remainMs / 1000) + ' 秒...')
          : '出撃中...';
      }
    };
    tickPopup();
    multiCountdownInterval = setInterval(tickPopup, 60);
  }

  function startArenaMap(mapId) {
    var safeMap = (mapId === 'forest' || mapId === 'volcano') ? mapId : 'sky';
    if (gameState === 'MULTI_STAGE_VOTE' && M && M.isActive()) {
      selectedArenaMap = safeMap;
      highlightArenaMapButton(safeMap, false);
      M.sendVote(safeMap);
      return;
    }
    currentArenaMap = safeMap;
    selectedArenaMap = safeMap;
    highlightArenaMapButton(safeMap, false);
    W.buildStage(safeMap);
    R.setTheme(safeMap);
    resetRun('arena', false);
    enterPlaying();
  }

  function startStage(stage) {
    if (stage === 'multi') {
      highlightStageButton('multi', false);
      goToMultiRoomScreen();
      return;
    }
    if (stage === 'arena') {
      isCoopSession = false;
      highlightStageButton('arena', false);
      goToArenaCharScreen();
      return;
    }
    isCoopSession = false;
    currentArenaMap = 'sky';
    W.buildStage('sky');
    R.setTheme('sky');
    highlightStageButton('free', false);
    resetRun('free', false);
    enterPlaying();
  }

  function setMultiRoomStatus(text, kind) {
    if (!multiRoomStatusEl) return;
    multiRoomStatusEl.textContent = text;
    multiRoomStatusEl.classList.remove('error', 'ok');
    if (kind === 'error' || kind === 'ok') multiRoomStatusEl.classList.add(kind);
  }

  function refreshGeneratedRoomCode() {
    if (!M) return;
    generatedRoomCode = M.generateRoomCode();
    if (generatedRoomCodeEl) generatedRoomCodeEl.textContent = generatedRoomCode;
  }

  function copyTextSafe(text, btnEl) {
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

  function updateJoinCodeCounter() {
    if (!joinRoomCodeInput || !joinCodeCountEl) return;
    var cleaned = joinRoomCodeInput.value.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6);
    if (joinRoomCodeInput.value !== cleaned) joinRoomCodeInput.value = cleaned;
    joinCodeCountEl.textContent = cleaned.length + ' / 6';
  }

  function goToMultiRoomScreen() {
    if (menuTransitionTimer || !multiRoomScreen) return;
    var fromEl = null;
    if (gameState === 'STAGE_SELECT' && !stageScreen.classList.contains('hidden')) {
      fromEl = stageScreen;
    } else if (gameState === 'MULTI_LOBBY' && multiLobbyScreen && !multiLobbyScreen.classList.contains('hidden')) {
      fromEl = multiLobbyScreen;
    }
    mouseLeft = false;
    mouseRight = false;
    stopLoop();
    closeStageModals();
    syncPlayerNameUI();
    if (!generatedRoomCode) refreshGeneratedRoomCode();
    if (joinRoomCodeInput) {
      joinRoomCodeInput.value = '';
      updateJoinCodeCounter();
    }
    setMultiRoomStatus('英小文字・数字6桁（[a-z0-9]{6}）のコードで最大4人まで参加できます', '');
    pauseModal.classList.add('hidden');
    resultModal.classList.add('hidden');
    hudEl.classList.add('hidden');
    gameScreen.classList.add('hidden');
    if (menuGamepadBadge) menuGamepadBadge.classList.remove('hidden');
    if (appVersionBadge) appVersionBadge.classList.remove('hidden');

    var afterShow = function () {
      if (padConnected) startPadMenuPoll();
    };
    if (fromEl) {
      transitionMenuScreen(fromEl, multiRoomScreen, 'MULTI_ROOM', afterShow);
    } else {
      clearMenuTransition();
      if (menuBackdrop) menuBackdrop.classList.remove('hidden');
      hideAllMenuScreens();
      multiRoomScreen.classList.remove('hidden');
      gameState = 'MULTI_ROOM';
      syncPadButtonsSnapshot();
      afterShow();
    }
  }

  function goToArenaCharScreen() {
    if (menuTransitionTimer || !multiLobbyScreen) return;
    var fromEl = null;
    if (gameState === 'STAGE_SELECT' && !stageScreen.classList.contains('hidden')) {
      fromEl = stageScreen;
    } else if (gameState === 'ARENA_STAGE_SELECT' && arenaStageScreen && !arenaStageScreen.classList.contains('hidden')) {
      fromEl = arenaStageScreen;
    }
    lobbyScreenMode = 'solo';
    isCoopSession = false;
    mouseLeft = false;
    mouseRight = false;
    player.healHoldTimer = 0;
    for (var k in keys) keys[k] = false;
    if (document.pointerLockElement === canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    stopLoop();
    closeStageModals();
    syncPlayerNameUI();
    pauseModal.classList.add('hidden');
    resultModal.classList.add('hidden');
    hudEl.classList.add('hidden');
    gameScreen.classList.add('hidden');
    if (menuGamepadBadge) menuGamepadBadge.classList.remove('hidden');
    if (appVersionBadge) appVersionBadge.classList.remove('hidden');
    renderLobbyUI();

    var afterShow = function () {
      if (padConnected) startPadMenuPoll();
    };
    if (fromEl) {
      transitionMenuScreen(fromEl, multiLobbyScreen, 'ARENA_CHAR_SELECT', afterShow);
    } else {
      clearMenuTransition();
      if (menuBackdrop) menuBackdrop.classList.remove('hidden');
      hideAllMenuScreens();
      multiLobbyScreen.classList.remove('hidden');
      gameState = 'ARENA_CHAR_SELECT';
      syncPadButtonsSnapshot();
      afterShow();
    }
  }

  function goToMultiLobbyScreen() {
    if (!multiLobbyScreen) return;
    var fromEl = null;
    if (gameState === 'MULTI_ROOM' && multiRoomScreen && !multiRoomScreen.classList.contains('hidden')) {
      fromEl = multiRoomScreen;
    } else if (gameState === 'MULTI_STAGE_VOTE' && arenaStageScreen && !arenaStageScreen.classList.contains('hidden')) {
      fromEl = arenaStageScreen;
    }
    lobbyScreenMode = 'multi';
    mouseLeft = false;
    mouseRight = false;
    stopLoop();
    closeStageModals();
    syncPlayerNameUI();
    if (lobbyCodeTextEl && M) lobbyCodeTextEl.textContent = M.getRoomCode();
    pauseModal.classList.add('hidden');
    resultModal.classList.add('hidden');
    hudEl.classList.add('hidden');
    gameScreen.classList.add('hidden');
    if (menuGamepadBadge) menuGamepadBadge.classList.remove('hidden');
    if (appVersionBadge) appVersionBadge.classList.remove('hidden');
    renderLobbyUI();

    var afterShow = function () {
      if (padConnected) startPadMenuPoll();
    };
    if (fromEl && !menuTransitionTimer) {
      transitionMenuScreen(fromEl, multiLobbyScreen, 'MULTI_LOBBY', afterShow);
    } else {
      clearMenuTransition();
      if (menuBackdrop) menuBackdrop.classList.remove('hidden');
      hideAllMenuScreens();
      multiLobbyScreen.classList.remove('hidden');
      gameState = 'MULTI_LOBBY';
      syncPadButtonsSnapshot();
      afterShow();
    }
  }

  function renderLobbyUI() {
    if (!M || !multiLobbyScreen) return;

    if (lobbyScreenMode === 'solo') {
      if (multiLobbyHeroEl) multiLobbyHeroEl.classList.add('solo-mode');
      if (leaveLobbyBtn) leaveLobbyBtn.textContent = '← モード選択へ';
      if (lobbyCodeChipEl) lobbyCodeChipEl.classList.add('hidden');
      if (lobbyHeadingEl) {
        lobbyHeadingEl.textContent = 'SELECT CHARACTER';
        lobbyHeadingEl.classList.remove('multi-heading');
      }
      if (lobbySubtitleEl) {
        lobbySubtitleEl.textContent = '出撃するキャラクターとカラーを選択してください（デザインホバーで能力値表示）';
      }
      if (lobbyGridEl) lobbyGridEl.classList.add('solo-grid');

      for (var hs = 2; hs <= 4; hs++) {
        var hideCard = document.getElementById('lobbySlot' + hs);
        if (hideCard) hideCard.classList.add('hidden');
      }
      var soloCard = document.getElementById('lobbySlot1');
      var soloColHex = M.COLOR_HEX[soloColor] || M.COLOR_HEX[0];
      var soloColTxt = M.COLOR_TEXT[soloColor] || '#ffffff';
      var soloDesignName = M.DESIGN_NAMES[soloDesign] || 'STRIKER';
      if (soloCard) {
        soloCard.className = 'lobby-card solo-me';
        soloCard.innerHTML =
          '<div class="lobby-slot-head">' +
            '<span class="lobby-slot-tag" style="background:' + soloColHex + ';color:' + soloColTxt + '">1P</span>' +
            '<span class="lobby-me-tag solo-tag">SOLO</span>' +
          '</div>' +
          '<div class="lobby-avatar-preview">' + M.buildAvatarSvg(soloDesign, soloColor) + '</div>' +
          '<div class="lobby-player-name"></div>' +
          '<div class="lobby-skin-meta">' + soloDesignName + '</div>';
        var soloNameNode = soloCard.querySelector('.lobby-player-name');
        if (soloNameNode) soloNameNode.textContent = currentPlayerName;
      }

      applyCharacterDesignStats(soloDesign);
      var sColorBtns = document.querySelectorAll('.skin-color-btn');
      for (var sci2 = 0; sci2 < sColorBtns.length; sci2++) {
        sColorBtns[sci2].classList.toggle('active', Number(sColorBtns[sci2].getAttribute('data-color')) === soloColor);
      }
      var sDesignBtns = document.querySelectorAll('.skin-design-btn');
      for (var sdi2 = 0; sdi2 < sDesignBtns.length; sdi2++) {
        sDesignBtns[sdi2].classList.toggle('active', Number(sDesignBtns[sdi2].getAttribute('data-design')) === soloDesign);
      }
      if (lobbyReadyWrapEl) lobbyReadyWrapEl.classList.add('hidden');
      if (soloReadyWrapEl) soloReadyWrapEl.classList.remove('hidden');
      return;
    }

    if (multiLobbyHeroEl) multiLobbyHeroEl.classList.remove('solo-mode');
    if (leaveLobbyBtn) leaveLobbyBtn.textContent = '← ルーム退出';
    if (lobbyCodeChipEl) lobbyCodeChipEl.classList.remove('hidden');
    if (lobbyHeadingEl) {
      lobbyHeadingEl.textContent = 'PLAYER LOBBY';
      lobbyHeadingEl.classList.add('multi-heading');
    }
    if (lobbySubtitleEl) {
      lobbySubtitleEl.textContent = '2人以上が参加し、全員が「準備OK」になると自動的にステージ選択へ進みます';
    }
    if (lobbyGridEl) lobbyGridEl.classList.remove('solo-grid');
    if (lobbyReadyWrapEl) lobbyReadyWrapEl.classList.remove('hidden');
    if (soloReadyWrapEl) soloReadyWrapEl.classList.add('hidden');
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
    applyCharacterDesignStats(myDesign);
    var colorBtns = document.querySelectorAll('.skin-color-btn');
    for (var ci = 0; ci < colorBtns.length; ci++) {
      colorBtns[ci].classList.toggle('active', Number(colorBtns[ci].getAttribute('data-color')) === myColor);
    }
    var designBtns = document.querySelectorAll('.skin-design-btn');
    for (var di = 0; di < designBtns.length; di++) {
      designBtns[di].classList.toggle('active', Number(designBtns[di].getAttribute('data-design')) === myDesign);
    }
    if (lobbyReadyBtn) {
      lobbyReadyBtn.classList.toggle('is-ready', myReady);
      lobbyReadyBtn.textContent = myReady ? '準備OK！（解除）' : '準備OKにする';
    }
    if (lobbyReadyHintEl) {
      if (players.length < 2) {
        lobbyReadyHintEl.textContent = 'あと ' + (2 - players.length) + ' 人以上必要 (' + players.length + ' / 4人)';
      } else {
        lobbyReadyHintEl.textContent = '準備OK: ' + readyCount + ' / ' + players.length + '人';
      }
    }
  }

  function isStageModalOpen() {
    var controlsOpen = controlsModal && !controlsModal.classList.contains('hidden');
    var settingsOpen = settingsModal && !settingsModal.classList.contains('hidden');
    return !!(controlsOpen || settingsOpen);
  }

  function closeStageModals() {
    if (controlsModal) controlsModal.classList.add('hidden');
    if (settingsModal) settingsModal.classList.add('hidden');
    if (toggleControlsBtn) toggleControlsBtn.setAttribute('aria-expanded', 'false');
    if (toggleSettingsBtn) toggleSettingsBtn.setAttribute('aria-expanded', 'false');
  }

  function enterPlaying() {
    clearMenuTransition();
    closeStageModals();
    A.unlock();
    var entered = savePlayerName(playerNameInput ? playerNameInput.value : currentPlayerName);
    currentPlayerName = entered || 'GUEST';
    syncPlayerNameUI();

    if (menuBackdrop) menuBackdrop.classList.add('hidden');
    if (menuGamepadBadge) menuGamepadBadge.classList.add('hidden');
    if (appVersionBadge) appVersionBadge.classList.add('hidden');
    hideAllMenuScreens();
    gameScreen.classList.remove('hidden');
    stopPadMenuPoll();
    R.resize();
    pauseModal.classList.add('hidden');
    resultModal.classList.add('hidden');
    hudEl.classList.remove('hidden');
    gameState = 'PLAYING';
    mouseLeft = false;
    mouseRight = false;
    syncPadButtonsSnapshot();
    requestLockSafe();
    startLoop();
  }

  function goToNameScreen() {
    if (menuTransitionTimer) return;
    var fromEl = null;
    if (gameState === 'TITLE' && !titlePage.classList.contains('hidden')) {
      fromEl = titlePage;
    } else if (gameState === 'STAGE_SELECT' && !stageScreen.classList.contains('hidden')) {
      fromEl = stageScreen;
    }

    mouseLeft = false;
    mouseRight = false;
    player.healHoldTimer = 0;
    for (var k in keys) keys[k] = false;
    if (document.pointerLockElement === canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    stopLoop();
    closeStageModals();
    syncPlayerNameUI();
    updateNameCounter();
    pauseModal.classList.add('hidden');
    resultModal.classList.add('hidden');
    hudEl.classList.add('hidden');
    gameScreen.classList.add('hidden');
    if (menuGamepadBadge) menuGamepadBadge.classList.remove('hidden');
    if (appVersionBadge) appVersionBadge.classList.remove('hidden');

    var afterShow = function () {
      if (playerNameInput && lastInputSource !== 'pad') {
        playerNameInput.focus();
      }
      if (padConnected) startPadMenuPoll();
    };

    if (fromEl) {
      transitionMenuScreen(fromEl, nameScreen, 'NAME_ENTRY', afterShow);
    } else {
      clearMenuTransition();
      if (menuBackdrop) menuBackdrop.classList.remove('hidden');
      hideAllMenuScreens();
      nameScreen.classList.remove('hidden');
      gameState = 'NAME_ENTRY';
      syncPadButtonsSnapshot();
      afterShow();
    }
  }

  function goToStageScreen() {
    if (menuTransitionTimer) return;
    var fromEl = null;
    if (gameState === 'NAME_ENTRY' && !nameScreen.classList.contains('hidden')) {
      fromEl = nameScreen;
    } else if (gameState === 'ARENA_CHAR_SELECT' && multiLobbyScreen && !multiLobbyScreen.classList.contains('hidden')) {
      fromEl = multiLobbyScreen;
    } else if (gameState === 'ARENA_STAGE_SELECT' && arenaStageScreen && !arenaStageScreen.classList.contains('hidden')) {
      fromEl = arenaStageScreen;
    } else if (gameState === 'MULTI_ROOM' && multiRoomScreen && !multiRoomScreen.classList.contains('hidden')) {
      fromEl = multiRoomScreen;
    }

    var entered = savePlayerName(playerNameInput ? playerNameInput.value : currentPlayerName);
    currentPlayerName = entered || 'GUEST';
    mouseLeft = false;
    mouseRight = false;
    player.healHoldTimer = 0;
    for (var k in keys) keys[k] = false;
    if (document.pointerLockElement === canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    stopLoop();
    closeStageModals();
    syncPlayerNameUI();
    highlightStageButton(selectedStage, false);
    pauseModal.classList.add('hidden');
    resultModal.classList.add('hidden');
    hudEl.classList.add('hidden');
    gameScreen.classList.add('hidden');
    if (menuGamepadBadge) menuGamepadBadge.classList.remove('hidden');
    if (appVersionBadge) appVersionBadge.classList.remove('hidden');

    var afterShow = function () {
      if (padConnected) startPadMenuPoll();
    };

    if (fromEl) {
      transitionMenuScreen(fromEl, stageScreen, 'STAGE_SELECT', afterShow);
    } else {
      clearMenuTransition();
      if (menuBackdrop) menuBackdrop.classList.remove('hidden');
      hideAllMenuScreens();
      stageScreen.classList.remove('hidden');
      gameState = 'STAGE_SELECT';
      syncPadButtonsSnapshot();
      afterShow();
    }
  }

  function goToArenaStageScreen() {
    if (menuTransitionTimer || !arenaStageScreen) return;
    var fromEl = null;
    if (gameState === 'STAGE_SELECT' && !stageScreen.classList.contains('hidden')) {
      fromEl = stageScreen;
    } else if (gameState === 'ARENA_CHAR_SELECT' && multiLobbyScreen && !multiLobbyScreen.classList.contains('hidden')) {
      fromEl = multiLobbyScreen;
    }

    mouseLeft = false;
    mouseRight = false;
    player.healHoldTimer = 0;
    for (var k in keys) keys[k] = false;
    if (document.pointerLockElement === canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    stopLoop();
    closeStageModals();
    resetArenaStageScreenToSolo();
    syncPlayerNameUI();
    highlightArenaMapButton(selectedArenaMap, false);
    pauseModal.classList.add('hidden');
    resultModal.classList.add('hidden');
    hudEl.classList.add('hidden');
    gameScreen.classList.add('hidden');
    if (menuGamepadBadge) menuGamepadBadge.classList.remove('hidden');
    if (appVersionBadge) appVersionBadge.classList.remove('hidden');

    var afterShow = function () {
      if (padConnected) startPadMenuPoll();
    };

    if (fromEl) {
      transitionMenuScreen(fromEl, arenaStageScreen, 'ARENA_STAGE_SELECT', afterShow);
    } else {
      clearMenuTransition();
      if (menuBackdrop) menuBackdrop.classList.remove('hidden');
      hideAllMenuScreens();
      arenaStageScreen.classList.remove('hidden');
      gameState = 'ARENA_STAGE_SELECT';
      syncPadButtonsSnapshot();
      afterShow();
    }
  }

  function goToTitleScreen() {
    if (menuTransitionTimer) return;
    var fromEl = null;
    if (gameState === 'NAME_ENTRY' && !nameScreen.classList.contains('hidden')) {
      fromEl = nameScreen;
    }

    mouseLeft = false;
    mouseRight = false;
    player.healHoldTimer = 0;
    for (var k in keys) keys[k] = false;
    if (document.pointerLockElement === canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    stopLoop();
    stopMultiTimers();
    if (stageDecidedModal) stageDecidedModal.classList.add('hidden');
    closeStageModals();
    syncPlayerNameUI();
    pauseModal.classList.add('hidden');
    resultModal.classList.add('hidden');
    hudEl.classList.add('hidden');
    gameScreen.classList.add('hidden');
    if (menuGamepadBadge) menuGamepadBadge.classList.remove('hidden');
    if (appVersionBadge) appVersionBadge.classList.remove('hidden');

    var afterShow = function () {
      if (padConnected) startPadMenuPoll();
    };

    if (fromEl) {
      transitionMenuScreen(fromEl, titlePage, 'TITLE', afterShow);
    } else {
      clearMenuTransition();
      if (menuBackdrop) menuBackdrop.classList.remove('hidden');
      hideAllMenuScreens();
      titlePage.classList.remove('hidden');
      gameState = 'TITLE';
      syncPadButtonsSnapshot();
      afterShow();
    }
  }

  function pauseGame() {
    if (gameState !== 'PLAYING') return;
    gameState = 'PAUSED';
    mouseLeft = false;
    mouseRight = false;
    player.healHoldTimer = 0;
    for (var k in keys) keys[k] = false;
    if (document.pointerLockElement === canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    var notice = document.getElementById('pauseNotice');
    var pauseCharBtnEl = document.getElementById('pauseCharBtn');
    var restartBtnEl = document.getElementById('restartBtn');
    var pauseStageBtnEl = document.getElementById('pauseStageBtn');
    if (isCoopActive()) {
      if (notice) notice.textContent = 'メニュー表示中（マルチプレイは進行継続します）— クリックで復帰';
      if (pauseCharBtnEl) {
        pauseCharBtnEl.className = 'modal-room-btn modal-btn-full';
        pauseCharBtnEl.textContent = '部屋（ロビー）へ戻る';
      }
      if (restartBtnEl) restartBtnEl.classList.add('hidden');
      if (pauseStageBtnEl) pauseStageBtnEl.textContent = 'ルームを退出';
    } else if (gameMode === 'arena') {
      if (notice) notice.textContent = '一時停止中 — クリックで視点ロック再開（パッドは Menu / A / B で再開）';
      if (pauseCharBtnEl) {
        pauseCharBtnEl.className = 'modal-highlight-btn modal-btn-full';
        pauseCharBtnEl.textContent = 'キャラ選択へ';
      }
      if (restartBtnEl) restartBtnEl.classList.remove('hidden');
      if (pauseStageBtnEl) pauseStageBtnEl.textContent = 'ステージ選択へ';
    } else {
      if (notice) notice.textContent = '一時停止中 — クリックで視点ロック再開（パッドは Menu / A / B で再開）';
      if (pauseCharBtnEl) pauseCharBtnEl.className = 'modal-highlight-btn modal-btn-full hidden';
      if (restartBtnEl) restartBtnEl.classList.remove('hidden');
      if (pauseStageBtnEl) pauseStageBtnEl.textContent = 'モード選択へ';
    }
    syncPadButtonsSnapshot();
    pauseModal.classList.remove('hidden');
  }

  function finishGame(victory, reason) {
    gameState = 'RESULT';
    mouseLeft = false;
    mouseRight = false;
    player.healHoldTimer = 0;
    if (coopRespawnBanner) coopRespawnBanner.classList.add('hidden');
    for (var k in keys) keys[k] = false;
    if (document.pointerLockElement === canvas && document.exitPointerLock) {
      document.exitPointerLock();
    }
    syncPadButtonsSnapshot();

    var finalScore = Math.round(score);

    var tag = document.getElementById('resultTag');
    var title = document.getElementById('resultTitle');
    var endlessBtn = document.getElementById('endlessBtn');
    var resultCharBtnEl = document.getElementById('resultCharBtn');
    var retryBtnEl = document.getElementById('retryBtn');
    var resultStageBtnEl = document.getElementById('resultStageBtn');
    if (isCoopActive()) {
      if (resultCharBtnEl) {
        resultCharBtnEl.className = 'modal-room-btn modal-btn-full';
        resultCharBtnEl.textContent = '部屋（ロビー）へ戻る';
      }
      if (retryBtnEl) retryBtnEl.classList.add('hidden');
      if (resultStageBtnEl) resultStageBtnEl.textContent = 'ルームを退出';
    } else if (gameMode === 'arena') {
      if (resultCharBtnEl) {
        resultCharBtnEl.className = 'primary-btn modal-btn-full';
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
    if (victory) {
      tag.textContent = 'MISSION COMPLETE';
      tag.classList.remove('defeat');
      title.textContent = isCoopActive() ? '協力クリア！' : 'アリーナ制覇！';
      endlessBtn.classList.toggle('hidden', isCoopActive());
    } else {
      tag.textContent = 'GAME OVER';
      tag.classList.add('defeat');
      title.textContent = isCoopActive()
        ? '全滅 — ゲームオーバー'
        : (reason === 'fall' ? '落下 — ゲームオーバー' : 'HPゼロ — ゲームオーバー');
      endlessBtn.classList.add('hidden');
    }

    document.getElementById('resScore').textContent = String(finalScore);
    document.getElementById('resWave').textContent = gameMode === 'arena' ? String(wave) : '-';
    document.getElementById('resKills').textContent = String(kills);
    var mins = Math.floor(runTime / 60);
    var secs = Math.floor(runTime % 60);
    document.getElementById('resTime').textContent =
      (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
    syncPlayerNameUI();

    resultModal.classList.remove('hidden');
  }

  // Player Actions
  function performJump() {
    if (gameState !== 'PLAYING' || (isCoopActive() && !localAlive)) return;
    if (player.grappleActive) {
      // Vault out of grapple with bonus upward lift & refresh double jump
      player.grappleActive = false;
      player.vy = Math.max(player.vy, DOUBLE_JUMP_VEL);
      player.jumpsLeft = 1;
      A.doubleJump();
      return;
    }
    if (player.grounded || player.coyoteTimer > 0) {
      player.vy = JUMP_VEL;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpsLeft = 1;
      A.jump();
    } else if (player.jumpsLeft > 0) {
      player.vy = DOUBLE_JUMP_VEL;
      player.jumpsLeft--;
      // Mid-air directional redirect toward WASD or Left Stick
      var mx = ((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)) + padMoveX;
      var mz = ((keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0)) + padMoveZ;
      if (Math.hypot(mx, mz) > 0.15) {
        var len = Math.hypot(mx, mz);
        mx /= len; mz /= len;
        var cy = Math.cos(player.yaw), sy = Math.sin(player.yaw);
        var wx = mx * cy + mz * sy;
        var wz = -mx * sy + mz * cy;
        var curHoriz = Math.max(playerWalkSpeed, Math.hypot(player.vx, player.vz));
        player.vx = wx * curHoriz;
        player.vz = wz * curHoriz;
      }
      spawnBurst(player.x, player.y + 0.1, player.z, 10, 5.5, 0.22, 0.35, 0.25, 0.92, 1.0, 2);
      A.doubleJump();
      if (isCoopActive()) M.sendAction('jump', player.x, player.y, player.z);
    }
  }

  function startReload() {
    if ((isCoopActive() && !localAlive) || player.reloadTimer > 0 || player.ammo >= player.maxAmmo) return;
    player.reloadTimer = 0.72;
    A.reload();
  }

  function firePulseRifle() {
    if ((isCoopActive() && !localAlive) || player.reloadTimer > 0) return;
    if (player.ammo <= 0) {
      startReload();
      return;
    }
    player.ammo--;
    player.fireCooldown = 0.115;
    player.rightRecoil = 1.0;

    getForwardVec(player.yaw, player.pitch, tmpFwd);
    // Spawn slightly right & below eye so bolt visually originates from rifle muzzle
    var cy = Math.cos(player.yaw), sy = Math.sin(player.yaw);
    var sx = player.x + cy * 0.24 + tmpFwd[0] * 0.6;
    var syPos = player.y + EYE_HEIGHT - 0.12 + tmpFwd[1] * 0.6;
    var sz = player.z - sy * 0.24 + tmpFwd[2] * 0.6;

    // Aim convergence toward exact center ray
    var aimTargetDist = 42;
    var tx = player.x + tmpFwd[0] * aimTargetDist;
    var ty = player.y + EYE_HEIGHT + tmpFwd[1] * aimTargetDist;
    var tz = player.z + tmpFwd[2] * aimTargetDist;
    var dx = tx - sx, dy = ty - syPos, dz = tz - sz;
    var dlen = Math.hypot(dx, dy, dz) || 1;
    dx /= dlen; dy /= dlen; dz /= dlen;

    for (var k = 0; k < MAX_P_PROJ; k++) {
      var p = pProj[k];
      if (!p.active) {
        p.active = true;
        p.kind = 0;
        p.x = sx; p.y = syPos; p.z = sz;
        p.vx = dx * 88; p.vy = dy * 88; p.vz = dz * 88;
        p.life = 1.3;
        break;
      }
    }
    A.shoot();
    rumblePad(35, 0.12, 0.04);
    if (player.ammo === 0) startReload();
    if (isCoopActive()) {
      M.sendAction('shoot', sx, syPos, sz, dx, dy, dz);
    }
  }

  function firePlasmaBomb() {
    if ((isCoopActive() && !localAlive) || player.plasmaCooldown > 0) return;
    player.plasmaCooldown = 1.6;
    player.leftRecoil = 1.0;

    getForwardVec(player.yaw, player.pitch, tmpFwd);
    var cy = Math.cos(player.yaw), sy = Math.sin(player.yaw);
    var sx = player.x - cy * 0.24 + tmpFwd[0] * 0.6;
    var syPos = player.y + EYE_HEIGHT - 0.10 + tmpFwd[1] * 0.6;
    var sz = player.z + sy * 0.24 + tmpFwd[2] * 0.6;

    for (var k = 0; k < MAX_P_PROJ; k++) {
      var p = pProj[k];
      if (!p.active) {
        p.active = true;
        p.kind = 1;
        p.x = sx; p.y = syPos; p.z = sz;
        p.vx = tmpFwd[0] * 44;
        p.vy = tmpFwd[1] * 44 + 2.2;
        p.vz = tmpFwd[2] * 44;
        p.life = 2.6;
        break;
      }
    }
    A.plasmaFire();
    if (isCoopActive()) {
      M.sendAction('plasma', sx, syPos, sz, tmpFwd[0] * 44, tmpFwd[1] * 44 + 2.2, tmpFwd[2] * 44);
    }
  }

  function detonatePlasma(x, y, z) {
    A.explode();
    rumblePad(140, 0.35, 0.45);
    spawnBurst(x, y, z, 24, 13.0, 0.42, 0.48, 1.0, 0.54, 0.22, 12);
    if (isCoopActive()) M.sendAction('detonate', x, y, z);

    // Damage & knockback enemies within 6.8m
    var blastR = 6.8;
    for (var k = 0; k < MAX_ENEMIES; k++) {
      var e = enemies[k];
      if (!e.active) continue;
      var dx = e.x - x, dy = e.y - y, dz = e.z - z;
      var dist = Math.hypot(dx, dy, dz);
      if (dist <= blastR + e.radius) {
        var falloff = Math.max(0.35, 1 - dist / (blastR + e.radius));
        var pDmg = +(playerPlasmaDamage * falloff).toFixed(2);
        var kvx = 0, kvy = 0, kvz = 0;
        if (dist > 0.05) {
          kvx = (dx / dist) * 14 * falloff;
          kvy = ((dy / dist) * 8 + 5) * falloff;
          kvz = (dz / dist) * 14 * falloff;
        }
        if (isCoopActive() && !M.isHost()) {
          e.hitFlash = 0.14;
          hitmarkerTimer = 0.12;
          A.hit();
          M.sendEnemyHit(k, pDmg, kvx, kvy, kvz);
        } else {
          damageEnemy(e, pDmg);
          e.vx += kvx;
          e.vy += kvy;
          e.vz += kvz;
        }
      }
    }

    // Plasma Rocket Jump when detonating near player (0 self-damage!)
    var pdx = player.x - x;
    var pdy = (player.y + PLAYER_HEIGHT * 0.45) - y;
    var pdz = player.z - z;
    var pDist = Math.hypot(pdx, pdy, pdz);
    if (pDist < 5.4) {
      var boost = (1 - pDist / 5.4) * 18.0 + 7.5;
      var inv = 1 / Math.max(0.25, pDist);
      player.vx += pdx * inv * boost * 0.72;
      player.vy = Math.max(player.vy, 0) + Math.max(0.55, pdy * inv) * boost * 1.1;
      player.vz += pdz * inv * boost * 0.72;
      player.grounded = false;
      player.jumpsLeft = Math.max(player.jumpsLeft, 1);
    }
  }

  function triggerGrapple() {
    if ((isCoopActive() && !localAlive) || player.grappleCooldown > 0) return;
    getForwardVec(player.yaw, player.pitch, tmpFwd);
    var hit = W.raycastStatic(
      player.x, player.y + EYE_HEIGHT, player.z,
      tmpFwd[0], tmpFwd[1], tmpFwd[2],
      GRAPPLE_RANGE
    );
    if (!hit.hit) return;

    player.grappleActive = true;
    player.grappleTimer = 0.72;
    player.grappleCooldown = 2.2;
    player.gx = hit.x;
    player.gy = hit.y;
    player.gz = hit.z;
    player.grounded = false;
    player.jumpsLeft = 2; // Refresh double jump on grapple latch!
    player.leftRecoil = 0.9;
    spawnBurst(hit.x, hit.y, hit.z, 10, 6.0, 0.25, 0.35, 0.22, 0.95, 1.0, 0);
    A.grapple();
    rumblePad(70, 0.25, 0.15);
    if (isCoopActive()) {
      M.sendAction('grapple', hit.x, hit.y, hit.z);
    }
  }

  function triggerHeal() {
    if ((isCoopActive() && !localAlive) || player.healCooldown > 0 || player.energy < 25 || player.hp >= player.maxHp) return;
    player.healCooldown = HEAL_COOLDOWN;
    player.leftRecoil = 0.6;
    player.energy -= 25;
    player.hp = Math.min(player.maxHp, player.hp + 35);
    triggerFlash('heal');
    A.heal();
    rumblePad(90, 0.2, 0.1);
    if (isCoopActive()) M.sendAction('heal', player.x, player.y, player.z);
  }

  function damageEnemy(e, dmg, fromRemote, killerSlot) {
    e.hp -= dmg;
    e.hitFlash = 0.14;
    if (!fromRemote) {
      hitmarkerTimer = 0.12;
      A.hit();
    }

    if (e.hp <= 0) {
      if (e.type === 4) {
        // Free mode dummy respawns after 2.5s
        spawnBurst(e.x, e.y, e.z, 14, 7.5, 0.28, 0.4, 0.25, 0.95, 1.0, 8);
        e.hp = 0;
        e.active = false;
        setTimeout(function () {
          if (gameMode === 'free' && gameState === 'PLAYING') {
            e.hp = e.maxHp;
            e.active = true;
          }
        }, 2500);
        return;
      }

      e.active = false;
      kills++;
      combo = Math.min(5.0, combo + 0.25);
      comboTimer = 5.0;
      var isBossKill = e.type === 3 || e.type === 7 || e.type === 9;
      var basePts = e.type === 9 ? 2200 : (isBossKill ? 1200 : (e.type === 6 ? 260 : (e.type === 8 ? 210 : (e.type === 5 ? 190 : (e.type === 2 ? 220 : (e.type === 1 ? 160 : 120))))));
      var ptsGained = Math.round(basePts * combo);
      score += ptsGained;
      if (!fromRemote) {
        player.energy = Math.min(player.maxEnergy, player.energy + (isBossKill ? 40 : 10));
      }

      var colR = e.type === 7 ? 0.30 : (e.type === 5 ? 0.25 : (e.type === 8 ? 0.72 : 1.0));
      var colG = e.type === 7 ? 0.98 : (e.type === 5 ? 0.95 : (e.type === 8 ? 0.96 : (e.type === 3 ? 0.35 : (e.type === 9 ? 0.38 : 0.45))));
      var colB = e.type === 7 ? 0.50 : (e.type === 5 ? 0.42 : (e.type === 8 ? 0.22 : (e.type === 3 ? 0.85 : (e.type === 9 ? 0.08 : 0.16))));
      spawnBurst(e.x, e.y, e.z, e.type === 9 ? 44 : (isBossKill ? 36 : 16), 10, 0.34, 0.5, colR, colG, colB, 10);
      A.explode();

      if (isCoopActive() && M.isHost()) {
        var eIdx = enemies.indexOf(e);
        if (eIdx >= 0) {
          M.sendEnemyKill(eIdx, e.type, e.x, e.y, e.z, ptsGained, killerSlot || M.getMySlot());
        }
      }
    }
  }

  function handleLocalDown(reason) {
    if (!isCoopActive()) {
      finishGame(false, reason);
      return;
    }
    if (!localAlive) return;
    localAlive = false;
    player.hp = 0;
    player.grappleActive = false;
    player.reloadTimer = 0;
    player.healHoldTimer = 0;
    player.canGrapple = false;
    mouseLeft = false;
    mouseRight = false;
    player.vx = 0;
    player.vy = 0;
    player.vz = 0;
    if (player.y < -24.5) player.y = -24.5;
    M.sendPlayerStatus(false, reason);

    if (M.hasAliveTeammate()) {
      if (coopRespawnBanner) coopRespawnBanner.classList.remove('hidden');
      if (coopRespawnText) coopRespawnText.textContent = '味方が戦闘中 — 自由飛行 (WASD+視点 / Space:上昇 / Shift:下降)';
    } else {
      M.sendGameOver(false, reason || 'hp');
      finishGame(false, reason || 'hp');
    }
  }

  function applyPlayerKnockback(dirX, dirZ, kb, kbUp) {
    if (gameMode === 'free' || !localAlive || player.hurtInvuln > 0 || (gameState !== 'PLAYING' && !(isCoopActive() && gameState === 'PAUSED'))) return;
    var len = Math.hypot(dirX, dirZ) || 1;
    var nx = dirX / len;
    var nz = dirZ / len;
    player.vx += nx * kb;
    player.vz += nz * kb;
    player.vy = Math.max(player.vy, 0) + kbUp;
    player.grounded = false;
    player.grappleActive = false;
  }

  function hurtPlayer(dmg) {
    if (gameMode === 'free' || !localAlive || player.hurtInvuln > 0 || (gameState !== 'PLAYING' && !(isCoopActive() && gameState === 'PAUSED'))) return;
    player.hp -= dmg;
    player.hurtInvuln = 0.22;
    triggerFlash('damage');
    A.hurt();
    rumblePad(180, 0.4, 0.65);
    if (player.hp <= 0) {
      player.hp = 0;
      handleLocalDown('hp');
    }
  }

  function hurtPlayerConstant(dmg, awayX, awayZ) {
    if (gameMode === 'free' || !localAlive || (gameState !== 'PLAYING' && !(isCoopActive() && gameState === 'PAUSED')) || player.hazardCooldown > 0) return;
    player.hazardCooldown = 0.45;
    player.hp -= dmg; // Exact constant damage (ignores stage multipliers)
    var len = Math.hypot(awayX, awayZ) || 1;
    player.vx = (awayX / len) * 8.5;
    player.vz = (awayZ / len) * 8.5;
    player.vy = Math.max(player.vy, 4.5);
    player.grounded = false;
    triggerFlash('damage');
    A.hurt();
    rumblePad(160, 0.45, 0.6);
    if (player.hp <= 0) {
      player.hp = 0;
      handleLocalDown('hp');
    }
  }

  // Zero-allocation minimum squared distance between 3D laser rod segment AB and player vertical axis (px, [py0..py1], pz)
  function distSqSegmentToVerticalCapsule(ax, ay, az, bx, by, bz, px, py0, py1, pz) {
    var abx = bx - ax, aby = by - ay, abz = bz - az;
    var c0 = (py0 + py1) * 0.5;
    var bestD2 = 1e12;
    // Check 5 evenly spaced points along segment against vertical clamp (fast, accurate for <=11m rods)
    for (var s = 0; s <= 4; s++) {
      var t = s * 0.25;
      var sx = ax + abx * t;
      var sy = ay + aby * t;
      var sz = az + abz * t;
      var cy = sy < py0 ? py0 : (sy > py1 ? py1 : sy);
      var dx = sx - px, dy = sy - cy, dz = sz - pz;
      var d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bestD2) bestD2 = d2;
    }
    // Also refine closest t in XZ plane
    var denom = abx * abx + abz * abz;
    if (denom > 1e-6) {
      var tXz = ((px - ax) * abx + (pz - az) * abz) / denom;
      tXz = tXz < 0 ? 0 : (tXz > 1 ? 1 : tXz);
      var rx = ax + abx * tXz;
      var ry = ay + aby * tXz;
      var rz = az + abz * tXz;
      var rcy = ry < py0 ? py0 : (ry > py1 ? py1 : ry);
      var rdx = rx - px, rdy = ry - rcy, rdz = rz - pz;
      var rd2 = rdx * rdx + rdy * rdy + rdz * rdz;
      if (rd2 < bestD2) bestD2 = rd2;
    }
    return bestD2;
  }

  // Simulation Update
  function updateSimulation(dt) {
    runTime += dt;
    var coop = isCoopActive();
    var coopHost = coop && M.isHost();

    if (coop) {
      M.updateRemote(dt);
      if (coopPlayersPill && hudCoopInfo) {
        setClassCached('coopShow', coopPlayersPill, 'hidden', false);
        setTextCached('coopInfo', hudCoopInfo, M.getMySlot() + 'P' + (localAlive ? '' : ' [GHOST]') + ' / ' + M.getConnectedCount() + '人');
      }
      if (!localAlive && !M.hasAliveTeammate()) {
        M.sendGameOver(false, 'hp');
        finishGame(false, 'hp');
        return;
      }
    } else if (coopPlayersPill) {
      setClassCached('coopShow', coopPlayersPill, 'hidden', true);
    }

    if (waveBannerTimer > 0) {
      waveBannerTimer -= dt;
      if (waveBannerTimer <= 0) waveBanner.classList.add('hidden');
    }
    if (hitmarkerTimer > 0) hitmarkerTimer -= dt;
    if (mouseLeft || padFireHeld) {
      crosshairAmmoTimer = 0.75;
    } else if (crosshairAmmoTimer > 0) {
      crosshairAmmoTimer = Math.max(0, crosshairAmmoTimer - dt);
    }
    if (flashTimer > 0) {
      flashTimer -= dt;
      if (flashTimer <= 0) screenFlash.className = 'screen-flash';
    }
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1.0;
    }

    // Cooldowns & timers
    if (player.fireCooldown > 0) player.fireCooldown -= dt;
    if (player.plasmaCooldown > 0) player.plasmaCooldown = Math.max(0, player.plasmaCooldown - dt);
    if (player.grappleCooldown > 0) player.grappleCooldown = Math.max(0, player.grappleCooldown - dt);
    if (player.healCooldown > 0) player.healCooldown = Math.max(0, player.healCooldown - dt);
    if (player.hurtInvuln > 0) player.hurtInvuln -= dt;
    if (player.hazardCooldown > 0) player.hazardCooldown -= dt;

    // 0.5s hold-to-heal (F key or Gamepad RB/R1, Y/Triangle, D-Pad Up)
    if (localAlive && (keys.KeyF || padHealHeld) && player.healCooldown <= 0 && player.energy >= 25 && player.hp < player.maxHp) {
      player.healHoldTimer += dt;
      if (player.healHoldTimer >= HEAL_HOLD_TIME) {
        player.healHoldTimer = 0;
        triggerHeal();
      }
    } else {
      player.healHoldTimer = 0;
    }
    player.rightRecoil = Math.max(0, player.rightRecoil - dt * 7.5);
    player.leftRecoil = Math.max(0, player.leftRecoil - dt * 5.0);

    if (localAlive && player.reloadTimer > 0) {
      player.reloadTimer -= dt;
      if (player.reloadTimer <= 0) {
        player.reloadTimer = 0;
        player.ammo = player.maxAmmo;
      }
    }

    // Continuous fire on LMB or RT/R2 hold
    if (localAlive && (mouseLeft || padFireHeld) && player.fireCooldown <= 0) {
      firePulseRifle();
    }

    // Update moving lifts before player movement/collision (deterministic runTime in Co-op)
    W.update(coop ? runTime : totalTime, dt, localAlive ? player : null, PLAYER_RADIUS, PLAYER_HEIGHT);

    // Movement input (Keyboard WASD + Gamepad Left Stick combined)
    var kbX = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    var kbZ = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
    if (kbX !== 0 && kbZ !== 0) {
      var kbLen = Math.hypot(kbX, kbZ);
      kbX /= kbLen;
      kbZ /= kbLen;
    }
    var mx = kbX + padMoveX;
    var mz = kbZ + padMoveZ;
    var moveMag = Math.hypot(mx, mz);
    var hasMove = moveMag > 0.01;

    getForwardVec(player.yaw, player.pitch, tmpFwd);

    if (coop && !localAlive) {
      // Ghost Mode: zero-gravity, zero-collision free flight clamped to stage perimeter bounds
      player.canGrapple = false;
      player.grappleActive = false;
      player.fov += (80.0 - player.fov) * Math.min(1, dt * 10);

      var gUp = (keys.Space || keys.KeyE || padGhostUp ? 1 : 0) - (keys.ShiftLeft || keys.ShiftRight || keys.ControlLeft || keys.ControlRight || keys.KeyC || padGhostDown ? 1 : 0);
      var cyG = Math.cos(player.yaw), syG = Math.sin(player.yaw);
      var gWishX = (-mz * tmpFwd[0]) + (mx * cyG);
      var gWishY = (-mz * tmpFwd[1]) + gUp;
      var gWishZ = (-mz * tmpFwd[2]) + (-mx * syG);
      var gLen = Math.hypot(gWishX, gWishY, gWishZ);
      if (gLen > 0.01) {
        if (gLen > 1.0) {
          gWishX /= gLen; gWishY /= gLen; gWishZ /= gLen;
        }
        var gBlend = Math.min(1, 14.0 * dt);
        player.vx += (gWishX * GHOST_SPEED - player.vx) * gBlend;
        player.vy += (gWishY * GHOST_SPEED - player.vy) * gBlend;
        player.vz += (gWishZ * GHOST_SPEED - player.vz) * gBlend;
      } else {
        var gDamp = Math.max(0, 1 - 10.0 * dt);
        player.vx *= gDamp;
        player.vy *= gDamp;
        player.vz *= gDamp;
      }
      player.x += player.vx * dt;
      player.y += player.vy * dt;
      player.z += player.vz * dt;
      player.grounded = false;
      W.clampGhostToBounds(player, PLAYER_RADIUS, PLAYER_HEIGHT);
    } else {
      // Grapple range check for crosshair indicator
      var aimHit = W.raycastStatic(
        player.x, player.y + EYE_HEIGHT, player.z,
        tmpFwd[0], tmpFwd[1], tmpFwd[2],
        GRAPPLE_RANGE
      );
      player.canGrapple = aimHit.hit && player.grappleCooldown <= 0;

      var targetFov = player.grappleActive ? 83.5 : 76.0;
      player.fov += (targetFov - player.fov) * Math.min(1, dt * 10);

      if (player.grappleActive) {
        player.grappleTimer -= dt;
        var gdx = player.gx - player.x;
        var gdy = player.gy - (player.y + PLAYER_HEIGHT * 0.55);
        var gdz = player.gz - player.z;
        var gdist = Math.hypot(gdx, gdy, gdz);
        if (gdist < 2.6 || player.grappleTimer <= 0) {
          player.grappleActive = false;
          player.vy = Math.max(player.vy, 6.5);
        } else {
          var pullSpeed = 30.0;
          player.vx = (gdx / gdist) * pullSpeed;
          player.vy = (gdy / gdist) * pullSpeed;
          player.vz = (gdz / gdist) * pullSpeed;
        }
      } else {
        var wishX = 0, wishZ = 0;
        if (hasMove) {
          var clampedMag = Math.min(1.0, moveMag);
          var normX = mx / moveMag;
          var normZ = mz / moveMag;
          var cy = Math.cos(player.yaw), sy = Math.sin(player.yaw);
          wishX = (normX * cy + normZ * sy) * clampedMag;
          wishZ = (-normX * sy + normZ * cy) * clampedMag;
        }
        var maxSpd = playerWalkSpeed;
        var accel = player.grounded ? 16.0 : 5.5;
        if (hasMove) {
          player.vx += (wishX * maxSpd - player.vx) * Math.min(1, accel * dt);
          player.vz += (wishZ * maxSpd - player.vz) * Math.min(1, accel * dt);
        } else if (player.grounded) {
          var damp = Math.max(0, 1 - 12.0 * dt);
          player.vx *= damp;
          player.vz *= damp;
        } else {
          var airDamp = Math.max(0, 1 - 0.8 * dt);
          player.vx *= airDamp;
          player.vz *= airDamp;
        }
        player.vy -= GRAVITY * dt;
      }

      var prevGrounded = player.grounded;
      var hitPad = W.resolvePlayer(player, dt, PLAYER_RADIUS, PLAYER_HEIGHT);

      // Constant-damage Magma Pillar hazard check (Volcano Seum)
      var haz = W.checkHazardHit(player.x, player.y, player.z, PLAYER_RADIUS, PLAYER_HEIGHT);
      if (haz) {
        hurtPlayerConstant(haz.damage, player.x - haz.cx, player.z - haz.cz);
        if (gameState !== 'PLAYING' && !coop) return;
      }

      if (player.grounded) {
        player.coyoteTimer = COYOTE_MAX;
        player.jumpsLeft = 2;
        if (!prevGrounded) {
          A.step();
        }
        if (hasMove) {
          player.bobPhase += dt * 10.0;
          player.stepTimer -= dt;
          if (player.stepTimer <= 0) {
            A.step();
            player.stepTimer = 0.36;
          }
        }
      } else {
        player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
      }

      if (hitPad) {
        player.vy = hitPad.boostY;
        player.grounded = false;
        player.jumpsLeft = 2;
        player.grappleActive = false;
        spawnBurst(hitPad.x, hitPad.y + 0.3, hitPad.z, 12, 6, 0.25, 0.35, 0.2, 0.95, 1.0, 2);
        A.jumpPad();
      }

      // Falling below arena triggers immediate Game Over (or Ghost Mode in Co-op if teammate alive)
      if (localAlive && player.y < -26) {
        player.hp = 0;
        player.grappleActive = false;
        triggerFlash('damage');
        A.hurt();
        handleLocalDown('fall');
        if (!coop || gameState === 'RESULT') return;
      }
    }

    // Crystals pickup & respawn
    for (var c = 0; c < crystals.length; c++) {
      var cr = crystals[c];
      if (!cr.active) {
        cr.respawnTimer -= dt;
        if (cr.respawnTimer <= 0) cr.active = true;
        continue;
      }
      if (!localAlive) continue;
      var cdx = cr.x - player.x;
      var cdy = cr.y - (player.y + PLAYER_HEIGHT * 0.5);
      var cdz = cr.z - player.z;
      if (cdx * cdx + cdz * cdz < 3.6 && Math.abs(cdy) < 2.1) {
        cr.active = false;
        cr.respawnTimer = 18.0;
        player.energy = Math.min(player.maxEnergy, player.energy + 30);
        score += Math.round(100 * combo);
        combo = Math.min(5.0, combo + 0.15);
        comboTimer = 5.0;
        spawnBurst(cr.x, cr.y, cr.z, 10, 5.5, 0.22, 0.35, 0.3, 1.0, 0.65, 2);
        A.pickup();
        if (coop) M.sendCrystalPicked(c);
      }
    }

    // Update Player Projectiles
    for (var i = 0; i < MAX_P_PROJ; i++) {
      var pp = pProj[i];
      if (!pp.active) continue;
      pp.life -= dt;
      if (pp.life <= 0) {
        if (pp.kind === 1) detonatePlasma(pp.x, pp.y, pp.z);
        pp.active = false;
        continue;
      }
      if (pp.kind === 1) {
        pp.vy -= 11.0 * dt;
      }
      var nx = pp.x + pp.vx * dt;
      var ny = pp.y + pp.vy * dt;
      var nz = pp.z + pp.vz * dt;

      // Check enemy hit along segment midpoint & tip
      var hitEnemy = null;
      var hitRad = pp.kind === 1 ? 0.55 : 0.28;
      for (var k = 0; k < MAX_ENEMIES; k++) {
        var e = enemies[k];
        if (!e.active) continue;
        var ex = e.x - nx, ey = e.y - ny, ez = e.z - nz;
        var rSum = e.radius + hitRad;
        if (ex * ex + ey * ey + ez * ez <= rSum * rSum) {
          hitEnemy = e;
          break;
        }
      }

      if (hitEnemy) {
        if (pp.kind === 1) {
          detonatePlasma(nx, ny, nz);
        } else {
          if (coop && !coopHost) {
            var hitIdx = enemies.indexOf(hitEnemy);
            hitEnemy.hitFlash = 0.14;
            hitmarkerTimer = 0.12;
            A.hit();
            if (hitIdx >= 0) M.sendEnemyHit(hitIdx, playerPulseDamage, 0, 0, 0);
          } else {
            damageEnemy(hitEnemy, playerPulseDamage);
          }
          spawnBurst(nx, ny, nz, 5, 5, 0.16, 0.22, 0.3, 0.95, 1.0, 4);
        }
        pp.active = false;
        continue;
      }

      if (W.pointInsideAnyBox(nx, ny, nz, hitRad * 0.5)) {
        if (pp.kind === 1) {
          detonatePlasma(pp.x, pp.y, pp.z);
        } else {
          spawnBurst(pp.x, pp.y, pp.z, 4, 4, 0.14, 0.18, 0.3, 0.9, 1.0, 4);
        }
        pp.active = false;
        continue;
      }

      pp.x = nx; pp.y = ny; pp.z = nz;
    }

    // Update Enemies (Host-authoritative in Co-op; non-host smoothly interpolates Host snapshots)
    var activeEnemyCount = 0;
    for (k = 0; k < MAX_ENEMIES; k++) {
      e = enemies[k];
      if (!e.active) continue;
      if (e.type !== 4) activeEnemyCount++;

      if (e.hitFlash > 0) e.hitFlash -= dt;
      e.phase += dt * 2.2;

      if (e.type === 4) {
        // Stationary practice target dummy
        continue;
      }

      if (coop && !coopHost) {
        var st = coopSnapTargets[k];
        if (st && st.active) {
          var eBlend = Math.min(1, 1 - Math.exp(-14 * dt));
          e.x += (st.tx - e.x) * eBlend;
          e.y += (st.ty - e.y) * eBlend;
          e.z += (st.tz - e.z) * eBlend;
        }
        if (localAlive && (e.type === 1 || e.type === 8)) {
          var mRad = e.type === 8 ? 0.95 : 0.85;
          if (Math.hypot(player.x - e.x, (player.y + 1.2) - e.y, player.z - e.z) < e.radius + mRad) {
            hurtPlayer(e.type === 8 ? Math.round(21 * (currentArenaMap === 'forest' ? 1.22 : 1.0)) : 16);
          }
        }
        continue;
      }

      var tgtX = player.x;
      var tgtY = player.y + EYE_HEIGHT * 0.76;
      var tgtZ = player.z;
      var tgtFeetY = player.y;
      if (coop) {
        var nearest = M.findNearestAlivePlayer(e.x, e.y, e.z, player, localAlive, EYE_HEIGHT);
        if (!nearest.found) {
          e.vx *= Math.max(0, 1 - 4 * dt);
          e.vy *= Math.max(0, 1 - 4 * dt);
          e.vz *= Math.max(0, 1 - 4 * dt);
          continue;
        }
        tgtX = nearest.x;
        tgtY = nearest.y;
        tgtZ = nearest.z;
        tgtFeetY = tgtY - EYE_HEIGHT * 0.76;
      }
      var dx = tgtX - e.x;
      var dy = tgtY - e.y;
      var dz = tgtZ - e.z;
      var dist = Math.hypot(dx, dy, dz) || 1;
      var dirX = dx / dist, dirY = dy / dist, dirZ = dz / dist;

      if (e.type === 0) { // Scout Drone: strafe & shoot
        var desiredDist = 16.0;
        var radial = dist > desiredDist + 3 ? 6.5 : (dist < desiredDist - 3 ? -5.0 : 0);
        var strafe = Math.sin(e.phase * 0.7) * 5.2;
        var txv = dirX * radial - dirZ * strafe;
        var tzv = dirZ * radial + dirX * strafe;
        var tyv = (tgtFeetY + 4.2 + Math.sin(e.phase) * 1.1 - e.y) * 2.2;
        e.vx += (txv - e.vx) * Math.min(1, 4 * dt);
        e.vy += (tyv - e.vy) * Math.min(1, 4 * dt);
        e.vz += (tzv - e.vz) * Math.min(1, 4 * dt);
      } else if (e.type === 1) { // Charger Cube: aggressive rush
        var rushSpd = 9.2;
        e.vx += (dirX * rushSpd - e.vx) * Math.min(1, 3.5 * dt);
        e.vz += (dirZ * rushSpd - e.vz) * Math.min(1, 3.5 * dt);
        e.vy += ((tgtFeetY + 2.0 - e.y) * 2.5 - e.vy) * Math.min(1, 4 * dt);
        if (localAlive && Math.hypot(player.x - e.x, (player.y + 1.2) - e.y, player.z - e.z) < e.radius + 0.85) {
          hurtPlayer(16);
          e.vx = -dirX * 10;
          e.vz = -dirZ * 10;
        }
      } else if (e.type === 2) { // Sniper Sentinel: high-altitude hover
        var hoverDist = 28.0;
        var sRad = dist > hoverDist + 4 ? 4.0 : (dist < hoverDist - 4 ? -4.0 : 0);
        e.vx += (dirX * sRad - e.vx) * Math.min(1, 2.5 * dt);
        e.vz += (dirZ * sRad - e.vz) * Math.min(1, 2.5 * dt);
        e.vy += ((tgtFeetY + 8.5 + Math.sin(e.phase) * 1.0 - e.y) * 2.0 - e.vy) * Math.min(1, 3 * dt);
      } else if (e.type === 3) { // Overlord Boss
        var bDist = 20.0;
        var bRad = dist > bDist + 4 ? 4.5 : (dist < bDist - 4 ? -3.5 : 0);
        var bStrafe = Math.cos(e.phase * 0.45) * 4.5;
        e.vx += ((dirX * bRad - dirZ * bStrafe) - e.vx) * Math.min(1, 2.2 * dt);
        e.vz += ((dirZ * bRad + dirX * bStrafe) - e.vz) * Math.min(1, 2.2 * dt);
        e.vy += ((tgtFeetY + 7.5 + Math.sin(e.phase * 0.8) * 1.6 - e.y) * 2.0 - e.vy) * Math.min(1, 2.5 * dt);
      } else if (e.type === 5) { // Forestalis: Thorn Weaver (agile weave & hop)
        var twDist = 14.5;
        var twRad = dist > twDist + 3 ? 7.2 : (dist < twDist - 3 ? -5.5 : 0);
        var twStrafe = Math.sin(e.phase * 1.45) * 7.8;
        e.vx += ((dirX * twRad - dirZ * twStrafe) - e.vx) * Math.min(1, 4.8 * dt);
        e.vz += ((dirZ * twRad + dirX * twStrafe) - e.vz) * Math.min(1, 4.8 * dt);
        e.vy += ((tgtFeetY + 3.6 + Math.abs(Math.sin(e.phase * 1.6)) * 2.6 - e.y) * 2.8 - e.vy) * Math.min(1, 4.5 * dt);
      } else if (e.type === 6) { // Volcano Seum: Magma Laser Striker (mid-high circle)
        var mbDist = 21.0;
        var mbRad = dist > mbDist + 4 ? 4.8 : (dist < mbDist - 4 ? -3.8 : 0);
        var mbStrafe = Math.cos(e.phase * 0.7) * 5.8;
        e.vx += ((dirX * mbRad - dirZ * mbStrafe) - e.vx) * Math.min(1, 2.8 * dt);
        e.vz += ((dirZ * mbRad + dirX * mbStrafe) - e.vz) * Math.min(1, 2.8 * dt);
        e.vy += ((tgtFeetY + 7.6 + Math.sin(e.phase * 0.9) * 1.4 - e.y) * 2.2 - e.vy) * Math.min(1, 2.8 * dt);
      } else if (e.type === 7) { // Forestalis Boss: Sylvan Warden
        var swDist = 19.0;
        var swRad = dist > swDist + 4 ? 4.8 : (dist < swDist - 4 ? -3.5 : 0);
        var swStrafe = Math.sin(e.phase * 0.55) * 5.6;
        e.vx += ((dirX * swRad - dirZ * swStrafe) - e.vx) * Math.min(1, 2.5 * dt);
        e.vz += ((dirZ * swRad + dirX * swStrafe) - e.vz) * Math.min(1, 2.5 * dt);
        e.vy += ((tgtFeetY + 7.2 + Math.sin(e.phase * 1.1) * 2.0 - e.y) * 2.2 - e.vy) * Math.min(1, 2.6 * dt);
      } else if (e.type === 8) { // Forestalis 2nd New Enemy: Canopy Stalker (fast zig-zag bound & pounce)
        var csSpd = 11.2;
        var csZig = Math.sin(e.phase * 2.4) * 6.8;
        e.vx += ((dirX * csSpd - dirZ * csZig) - e.vx) * Math.min(1, 5.2 * dt);
        e.vz += ((dirZ * csSpd + dirX * csZig) - e.vz) * Math.min(1, 5.2 * dt);
        e.vy += ((tgtFeetY + 2.4 + Math.abs(Math.sin(e.phase * 2.1)) * 2.8 - e.y) * 3.4 - e.vy) * Math.min(1, 5.0 * dt);
        if (localAlive && Math.hypot(player.x - e.x, (player.y + 1.2) - e.y, player.z - e.z) < e.radius + 0.95) {
          hurtPlayer(Math.round(21 * (currentArenaMap === 'forest' ? 1.22 : 1.0)));
          e.vx = -dirX * 11;
          e.vz = -dirZ * 11;
        }
      } else if (e.type === 9) { // Volcano Final Boss: Ignis Colossus
        var icDist = 22.0;
        var icRad = dist > icDist + 4 ? 5.2 : (dist < icDist - 4 ? -3.6 : 0);
        var icStrafe = Math.cos(e.phase * 0.48) * 5.8;
        e.vx += ((dirX * icRad - dirZ * icStrafe) - e.vx) * Math.min(1, 2.4 * dt);
        e.vz += ((dirZ * icRad + dirX * icStrafe) - e.vz) * Math.min(1, 2.4 * dt);
        e.vy += ((tgtFeetY + 8.8 + Math.sin(e.phase * 0.7) * 1.8 - e.y) * 2.0 - e.vy) * Math.min(1, 2.5 * dt);
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.z += e.vz * dt;
      if (e.y < -4) e.y = -4;

      // Enemy Firing
      e.fireTimer -= dt;
      if (e.type === 2 && e.fireTimer < 0.7 && e.fireTimer > 0) {
        e.chargeTime = 1.0 - e.fireTimer / 0.7;
      } else if (e.type === 6 && e.fireTimer < 0.45 && e.fireTimer > 0) {
        e.chargeTime = 1.0 - e.fireTimer / 0.45;
      } else {
        e.chargeTime = 0;
      }

      if (e.fireTimer <= 0 && dist < 74) {
        var stageDmgMult = currentArenaMap === 'volcano' ? 1.25 : (currentArenaMap === 'forest' ? 1.22 : 1.0);
        if (e.type === 0) {
          e.fireTimer = (currentArenaMap === 'forest' ? 1.75 : 2.0) + Math.random() * 0.9;
          spawnEnemyBolt(e.x, e.y, e.z, dirX, dirY, dirZ, 22, Math.round(10 * stageDmgMult), 0.34);
        } else if (e.type === 1) {
          e.fireTimer = 2.4;
        } else if (e.type === 2) {
          e.fireTimer = 3.0 + Math.random() * 0.8;
          spawnEnemyBolt(e.x, e.y, e.z, dirX, dirY, dirZ, 36, Math.round(16 * stageDmgMult), 0.42);
        } else if (e.type === 3) {
          e.fireTimer = currentArenaMap === 'volcano' ? 1.32 : 1.45;
          // Boss fires 5-bolt spread fan
          for (var bIdx = -2; bIdx <= 2; bIdx++) {
            var spread = bIdx * 0.14;
            var csA = Math.cos(spread), snA = Math.sin(spread);
            var rx = dirX * csA - dirZ * snA;
            var rz = dirX * snA + dirZ * csA;
            spawnEnemyBolt(e.x, e.y, e.z, rx, dirY, rz, 23, Math.round(14 * stageDmgMult), 0.46);
          }
        } else if (e.type === 5) { // Thorn Weaver: 3-way horizontal emerald thorn burst
          e.fireTimer = 1.65 + Math.random() * 0.65;
          for (var twIdx = -1; twIdx <= 1; twIdx++) {
            var twAng = twIdx * 0.18;
            var tCos = Math.cos(twAng), tSin = Math.sin(twAng);
            spawnEnemyBolt(e.x, e.y, e.z, dirX * tCos - dirZ * tSin, dirY, dirX * tSin + dirZ * tCos, 25, Math.round(15 * stageDmgMult), 0.36, 0.32, 1.0, 0.45);
          }
        } else if (e.type === 6) { // Magma Laser Striker: 8.5m collision-enabled 3D laser rod
          e.fireTimer = 1.95 + Math.random() * 0.65;
          spawnEnemyBolt(e.x, e.y, e.z, dirX, dirY, dirZ, 29, Math.round(25 * stageDmgMult), 0.24, 1.0, 0.34, 0.06, 8.5, 0, 0);
        } else if (e.type === 7) { // Sylvan Warden Boss: knockback gale ring + gale-lance
          e.fireTimer = 0.88;
          var ringBurst = Math.floor(e.phase * 0.65) % 2 === 0;
          if (ringBurst) {
            for (var spIdx = 0; spIdx < 8; spIdx++) {
              var sAng = spIdx * (Math.PI * 0.25) + e.phase * 0.22;
              spawnEnemyBolt(e.x, e.y, e.z, Math.cos(sAng), dirY * 0.45, Math.sin(sAng), 22, Math.round(21 * stageDmgMult), 0.48, 0.28, 1.0, 0.46, 0, 27.75, 11.7);
            }
          } else {
            for (var lIdx = -1; lIdx <= 1; lIdx++) {
              var lAng = lIdx * 0.09;
              var lCos = Math.cos(lAng), lSin = Math.sin(lAng);
              spawnEnemyBolt(e.x, e.y, e.z, dirX * lCos - dirZ * lSin, dirY, dirX * lSin + dirZ * lCos, 30, Math.round(24 * stageDmgMult), 0.46, 0.58, 1.0, 0.32, 0, 36.0, 14.25);
            }
          }
        } else if (e.type === 8) { // Canopy Stalker: twin rapid amber-green venom darts
          e.fireTimer = 1.55 + Math.random() * 0.55;
          for (var csIdx = -1; csIdx <= 1; csIdx += 2) {
            var csAng = csIdx * 0.07;
            var csCos = Math.cos(csAng), csSin = Math.sin(csAng);
            spawnEnemyBolt(e.x, e.y, e.z, dirX * csCos - dirZ * csSin, dirY, dirX * csSin + dirZ * csCos, 27, Math.round(15 * stageDmgMult), 0.32, 0.78, 0.96, 0.22);
          }
        } else if (e.type === 9) { // Ignis Colossus Final Boss: 3-pattern high-firepower cycle
          e.fireTimer = 1.25;
          var pat = Math.floor(e.phase * 0.55) % 3;
          if (pat === 0) {
            // 5-Way Giant 9.5m Magma Laser Rod Fan
            for (var lfIdx = -2; lfIdx <= 2; lfIdx++) {
              var lfAng = lfIdx * 0.16;
              var lfCos = Math.cos(lfAng), lfSin = Math.sin(lfAng);
              spawnEnemyBolt(e.x, e.y, e.z, dirX * lfCos - dirZ * lfSin, dirY, dirX * lfSin + dirZ * lfCos, 29, 24, 0.30, 1.0, 0.30, 0.05, 9.5, 14.0, 5.5);
            }
          } else if (pat === 1) {
            // 3-Bolt High-Velocity Piercing Laser Lance
            for (var plIdx = -1; plIdx <= 1; plIdx++) {
              var plAng = plIdx * 0.065;
              var plCos = Math.cos(plAng), plSin = Math.sin(plAng);
              spawnEnemyBolt(e.x, e.y, e.z, dirX * plCos - dirZ * plSin, dirY, dirX * plSin + dirZ * plCos, 35, 26, 0.28, 1.0, 0.54, 0.08, 10.5, 18.0, 7.0);
            }
          } else {
            // 10-Way Volcanic Eruption Nova + Twin Aimed Laser Rods
            for (var nvIdx = 0; nvIdx < 10; nvIdx++) {
              var nAng = nvIdx * (Math.PI * 0.2) + e.phase * 0.18;
              spawnEnemyBolt(e.x, e.y, e.z, Math.cos(nAng), dirY * 0.35, Math.sin(nAng), 22, 22, 0.48, 1.0, 0.42, 0.08, 0, 11.0, 4.5);
            }
            for (var tlIdx = -1; tlIdx <= 1; tlIdx += 2) {
              var tlAng = tlIdx * 0.08;
              var tlCos = Math.cos(tlAng), tlSin = Math.sin(tlAng);
              spawnEnemyBolt(e.x, e.y, e.z, dirX * tlCos - dirZ * tlSin, dirY, dirX * tlSin + dirZ * tlCos, 31, 22, 0.26, 1.0, 0.26, 0.04, 8.5, 13.0, 5.0);
            }
          }
        }
      }
    }

    // Update Enemy Projectiles
    for (i = 0; i < MAX_E_PROJ; i++) {
      var ep = eProj[i];
      if (!ep.active) continue;
      ep.life -= dt;
      if (ep.life <= 0) {
        ep.active = false;
        continue;
      }
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;
      ep.z += ep.vz * dt;

      var hitPlayer = false;
      if (localAlive) {
        if (ep.rodLen > 0) {
          var halfLen = ep.rodLen * 0.5;
          var ax = ep.x - ep.dx * halfLen, ay = ep.y - ep.dy * halfLen, az = ep.z - ep.dz * halfLen;
          var bx = ep.x + ep.dx * halfLen, by = ep.y + ep.dy * halfLen, bz = ep.z + ep.dz * halfLen;
          var hitRadRod = PLAYER_RADIUS + ep.scale * 0.55;
          var d2 = distSqSegmentToVerticalCapsule(ax, ay, az, bx, by, bz, player.x, player.y + 0.2, player.y + PLAYER_HEIGHT - 0.1, player.z);
          if (d2 <= hitRadRod * hitRadRod) hitPlayer = true;
        } else {
          var pdx2 = ep.x - player.x;
          var closestY = Math.max(player.y + 0.35, Math.min(player.y + PLAYER_HEIGHT - 0.15, ep.y));
          var pdy2 = ep.y - closestY;
          var pdz2 = ep.z - player.z;
          if (pdx2 * pdx2 + pdy2 * pdy2 + pdz2 * pdz2 < 0.45) hitPlayer = true;
        }
      }

      if (hitPlayer) {
        ep.active = false;
        if (ep.kb > 0) applyPlayerKnockback(ep.dx, ep.dz, ep.kb, ep.kbUp);
        hurtPlayer(ep.damage);
        continue;
      }

      if (W.pointInsideAnyBox(ep.x, ep.y, ep.z, 0.15)) {
        ep.active = false;
      }
    }

    // Wave progression in Arena Mode (Host-only when in Co-op)
    if (gameMode === 'arena' && (!coop || coopHost)) {
      if (activeEnemyCount === 0) {
        if (wave === 5 && !endlessMode) {
          if (waveClearTimer === 0) {
            A.waveClear();
            score += 1000;
          }
          waveClearTimer += dt;
          if (waveClearTimer >= 1.4) {
            if (coop) M.sendGameOver(true, 'clear');
            finishGame(true);
            return;
          }
        } else {
          if (waveClearTimer === 0) {
            A.waveClear();
            waveBanner.textContent = 'WAVE ' + wave + ' CLEAR!';
            waveBanner.classList.remove('hidden');
            waveBannerTimer = 2.0;
            if (localAlive) player.hp = Math.min(player.maxHp, player.hp + 20);
            if (coop) M.sendWaveEvent('clear', wave, waveBanner.textContent);
          }
          waveClearTimer += dt;
          if (waveClearTimer >= 2.2) {
            waveClearTimer = 0;
            startWave(wave + 1);
          }
        }
      }
    }

    // Flush Co-op network packets
    if (coop) {
      var nowMs = Date.now();
      M.tickSendPlayerState(nowMs, player, localAlive);
      if (coopHost) {
        if (coopBoltBatch.length > 0) {
          M.sendEnemyBolts(coopBoltBatch);
          coopBoltBatch.length = 0;
        }
        M.tickSendEnemySnapshot(nowMs, wave, score, kills, enemies, MAX_ENEMIES);
      }
    }

    // Update Particles
    for (i = 0; i < MAX_PARTICLES; i++) {
      var pt = particles[i];
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.vy -= pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
    }

    updateHud(activeEnemyCount);
  }

  function spawnEnemyBolt(x, y, z, dx, dy, dz, speed, dmg, scale, r, g, b, rodLen, kb, kbUp, skipNet) {
    var dLen = Math.hypot(dx, dy, dz) || 1;
    var ndx = dx / dLen, ndy = dy / dLen, ndz = dz / dLen;
    if (!skipNet && isCoopActive() && M.isHost()) {
      coopBoltBatch.push([
        +x.toFixed(2), +y.toFixed(2), +z.toFixed(2),
        +ndx.toFixed(3), +ndy.toFixed(3), +ndz.toFixed(3),
        speed, dmg, scale,
        r !== undefined ? r : 1.0,
        g !== undefined ? g : 0.22,
        b !== undefined ? b : 0.38,
        rodLen || 0, kb || 0, kbUp || 0
      ]);
    }
    for (var i = 0; i < MAX_E_PROJ; i++) {
      var ep = eProj[i];
      if (!ep.active) {
        ep.active = true;
        ep.x = x; ep.y = y; ep.z = z;
        ep.dx = ndx; ep.dy = ndy; ep.dz = ndz;
        ep.vx = ndx * speed; ep.vy = ndy * speed; ep.vz = ndz * speed;
        ep.life = 3.2;
        ep.damage = dmg;
        ep.scale = scale;
        ep.r = r !== undefined ? r : 1.0;
        ep.g = g !== undefined ? g : 0.22;
        ep.b = b !== undefined ? b : 0.38;
        ep.rodLen = rodLen || 0;
        ep.kb = kb || 0;
        ep.kbUp = kbUp || 0;
        return;
      }
    }
  }

  function updateHud(activeEnemyCount) {
    setTextCached('wave', hudWave, endlessMode ? String(wave) + ' (∞)' : wave + ' / 5');
    setTextCached('enemies', hudEnemies, String(activeEnemyCount));
    setTextCached('score', hudScore, String(Math.round(score)));

    var showCombo = combo > 1.05;
    setClassCached('comboShow', comboPill, 'hidden', !showCombo);
    if (showCombo) {
      setTextCached('combo', hudCombo, 'x' + combo.toFixed(1));
    }

    var hpRounded = Math.ceil(player.hp);
    setTextCached('hpTxt', hudHpText, hpRounded + ' / ' + player.maxHp);
    setScaleXCached('hpFill', hudHpFill, player.hp / player.maxHp);
    setClassCached('hpLow', hudHpFill, 'low', hpRounded <= Math.round(player.maxHp * 0.3));

    var enRounded = Math.floor(player.energy);
    setTextCached('enTxt', hudEnergyText, enRounded + ' / ' + player.maxEnergy);
    setScaleXCached('enFill', hudEnergyFill, player.energy / player.maxEnergy);

    setClassCached('jp1', jumpPip1, 'active', player.jumpsLeft >= 1);
    setClassCached('jp2', jumpPip2, 'active', player.jumpsLeft >= 2);

    setTextCached('ammo', hudAmmo, String(player.ammo));
    setTextCached('chAmmo', crosshairAmmo, String(player.ammo));
    setClassCached('chAmmoVis', crosshairAmmo, 'visible', mouseLeft || padFireHeld || crosshairAmmoTimer > 0);
    setClassCached('reloadHint', reloadHint, 'hidden', player.reloadTimer <= 0);
    setClassCached('hitmarker', hitmarker, 'active', hitmarkerTimer > 0);

    setClassCached('canGrapple', crosshair, 'can-grapple', player.canGrapple);
    setClassCached('grappleHint', grappleHint, 'hidden', !player.canGrapple);
    var moving = Math.hypot(player.vx, player.vz) > 1.8;
    setClassCached('chMove', crosshair, 'moving', moving);

    // Ability cards & cooldown bars
    setScaleXCached('cdLmb', cdLmb, player.reloadTimer > 0 ? 1 - player.reloadTimer / 0.72 : player.ammo / player.maxAmmo);
    setClassCached('readyLmb', cardLmb, 'ready', player.reloadTimer <= 0 && player.ammo > 0);

    setScaleXCached('cdRmb', cdRmb, 1 - player.plasmaCooldown / 1.6);
    setClassCached('readyRmb', cardRmb, 'ready', player.plasmaCooldown <= 0);

    setScaleXCached('cdGrap', cdGrapple, 1 - player.grappleCooldown / 2.2);
    setClassCached('readyGrap', cardGrapple, 'ready', player.grappleCooldown <= 0);

    var isHealingHold = player.healHoldTimer > 0;
    setClassCached('healHint', healHint, 'hidden', !isHealingHold);
    setClassCached('healCharge', cdHeal, 'charging', isHealingHold);
    var healBar = isHealingHold
      ? player.healHoldTimer / HEAL_HOLD_TIME
      : (player.healCooldown > 0
        ? 1 - player.healCooldown / HEAL_COOLDOWN
        : Math.min(1, player.energy / 25));
    setScaleXCached('cdHeal', cdHeal, healBar);
    setClassCached('readyHeal', cardHeal, 'ready',
      player.healCooldown <= 0 && player.energy >= 25 && player.hp < player.maxHp);
  }

  // Render Scene
  function renderFrame() {
    R.beginFrame();

    // Compute active camera transform
    var eyeBob = player.grounded ? Math.sin(player.bobPhase * 2) * 0.025 : 0;
    var camX = player.x;
    var camY = player.y + EYE_HEIGHT + eyeBob;
    var camZ = player.z;
    var camYaw = player.yaw;
    var camPitch = player.pitch;
    var camFov = player.fov;

    var cyCam = Math.cos(camYaw), syCam = Math.sin(camYaw);
    var cpCam = Math.cos(camPitch), spCam = Math.sin(camPitch);
    var camRightX = cyCam, camRightZ = -syCam;
    var towardCamX = syCam * cpCam;
    var towardCamY = -spCam;
    var towardCamZ = cyCam * cpCam;

    // 1. Static Sky Ruins
    W.pushRenderInstances(R);

    // 2. Energy Items (Emerald '+' Capsule + Golden Halo)
    for (var c = 0; c < crystals.length; c++) {
      var cr = crystals[c];
      if (!cr.active) continue;
      var bob = Math.sin(totalTime * 2.6 + cr.phase) * 0.22;
      var iy = cr.y + bob;
      var rot = totalTime * 1.8 + cr.phase;

      // Rotating 3D '+' Cross (Vertical + Horizontal bars + Golden Core)
      R.pushInstance(
        R.PASS_OPAQUE, R.MESH_CUBE,
        cr.x, iy, cr.z,
        0.30, 1.08, 0.30,
        rot, 0, 0,
        0.18, 1.0, 0.52, 1.0,
        0.95, 0, 0
      );
      R.pushInstance(
        R.PASS_OPAQUE, R.MESH_CUBE,
        cr.x, iy, cr.z,
        1.08, 0.30, 0.30,
        rot, 0, 0,
        0.18, 1.0, 0.52, 1.0,
        0.95, 0, 0
      );
      R.pushInstance(
        R.PASS_OPAQUE, R.MESH_CUBE,
        cr.x, iy, cr.z,
        0.42, 0.42, 0.42,
        rot, 0, 0,
        1.0, 0.92, 0.35, 1.0,
        1.0, 0, 0
      );
      // Counter-rotating flat golden halo ring
      R.pushInstance(
        R.PASS_OPAQUE, R.MESH_OCTA,
        cr.x, iy, cr.z,
        1.45, 0.14, 1.45,
        -rot * 1.3, 0, 0,
        1.0, 0.82, 0.20, 1.0,
        0.95, 0, 0
      );
    }

    // 3. Enemies & Boss Shield Shards + Overhead HP Bars + Contact Shadows
    for (var k = 0; k < MAX_ENEMIES; k++) {
      var e = enemies[k];
      if (!e.active) continue;
      var flash = e.hitFlash > 0 ? 1.0 : 0.0;
      var lookX = player.x, lookY = player.y + EYE_HEIGHT * 0.76, lookZ = player.z;
      if (isCoopActive() && !localAlive) {
        var nearV = M.findNearestAlivePlayer(e.x, e.y, e.z, player, false, EYE_HEIGHT);
        if (nearV.found) { lookX = nearV.x; lookY = nearV.y; lookZ = nearV.z; }
      }
      var yaw = Math.atan2(lookX - e.x, lookZ - e.z);

      if (e.type === 0) { // Scout Drone (Crimson Octahedron)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y, e.z,
          1.55, 1.55, 1.55,
          totalTime * 2.0 + e.phase, 0, 0,
          flash ? 1 : 0.98, flash ? 1 : 0.24, flash ? 1 : 0.36, 1.0,
          0.35 + flash * 0.65, 0, 0
        );
      } else if (e.type === 1) { // Charger Cube (Fiery Red-Orange Armored Block)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          1.75, 1.75, 1.75,
          yaw, 0.25, 0,
          flash ? 1 : 1.0, flash ? 1 : 0.35, flash ? 1 : 0.10, 1.0,
          0.25 + flash * 0.75, 0.8, 0
        );
      } else if (e.type === 2) { // Sniper Sentinel (Violet Prism)
        var ch = e.chargeTime;
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_PRISM,
          e.x, e.y, e.z,
          1.4, 2.7, 1.4,
          yaw + totalTime * (1.2 + ch * 4), 0, 0,
          flash ? 1 : 0.74 + ch * 0.26, flash ? 1 : 0.28 + ch * 0.5, flash ? 1 : 1.0, 1.0,
          0.45 + ch * 0.55 + flash * 0.5, 0, 0
        );
      } else if (e.type === 3) { // Overlord Boss + 4 orbiting shards
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y, e.z,
          4.2, 4.2, 4.2,
          totalTime * 0.8, 0.2, 0,
          flash ? 1 : 0.95, flash ? 1 : 0.18, flash ? 1 : 0.72, 1.0,
          0.5 + flash * 0.5, 0, 0
        );
        for (var sh = 0; sh < 4; sh++) {
          var sa = totalTime * 2.1 + sh * (Math.PI * 0.5);
          R.pushInstance(
            R.PASS_OPAQUE, R.MESH_PRISM,
            e.x + Math.cos(sa) * 3.4, e.y + Math.sin(sa * 2) * 0.6, e.z + Math.sin(sa) * 3.4,
            0.8, 1.7, 0.8,
            -sa, 0, 0,
            0.3, 0.9, 1.0, 1.0,
            0.7, 0, 0
          );
        }
      } else if (e.type === 5) { // Thorn Weaver (Emerald prism core + spinning thorn blades)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_PRISM,
          e.x, e.y, e.z,
          1.3, 1.9, 1.3,
          yaw + totalTime * 2.6, 0, 0,
          flash ? 1 : 0.20, flash ? 1 : 0.92, flash ? 1 : 0.44, 1.0,
          0.40 + flash * 0.60, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          2.5, 0.24, 0.36,
          -totalTime * 4.2 + e.phase, 0, 0.22,
          flash ? 1 : 0.56, flash ? 1 : 1.0, flash ? 1 : 0.36, 1.0,
          0.60 + flash * 0.40, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          0.36, 0.24, 2.5,
          -totalTime * 4.2 + e.phase, 0, -0.22,
          flash ? 1 : 0.56, flash ? 1 : 1.0, flash ? 1 : 0.36, 1.0,
          0.60 + flash * 0.40, 0, 0
        );
      } else if (e.type === 6) { // Magma Laser Striker (Molten core + obsidian ring + charge-glow turret barrel)
        var ch6 = e.chargeTime;
        var aimYaw6 = Math.atan2(-(lookX - e.x), -(lookZ - e.z));
        var aimPitch6 = Math.atan2(lookY - e.y, Math.hypot(lookX - e.x, lookZ - e.z) || 0.001);
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y, e.z,
          1.9, 1.9, 1.9,
          totalTime * 1.9 + e.phase, totalTime * 1.2, 0,
          flash ? 1 : 1.0, flash ? 1 : 0.38 + ch6 * 0.45, flash ? 1 : 0.08 + ch6 * 0.25, 1.0,
          0.75 + ch6 * 0.25 + flash * 0.25, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          2.7, 0.34, 2.7,
          -totalTime * 1.6, 0.45, 0,
          0.18, 0.08, 0.07, 1.0,
          0.14 + ch6 * 0.3, 0.6, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          0.42 + ch6 * 0.16, 0.42 + ch6 * 0.16, 2.6,
          aimYaw6, aimPitch6, 0,
          1.0, 0.42 + ch6 * 0.45, 0.08 + ch6 * 0.3, 1.0,
          0.55 + ch6 * 0.45, 0, 0
        );
      } else if (e.type === 7) { // Sylvan Warden Boss (Emerald-jade guardian + cross-wings + 6 orbiting crystals)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_PRISM,
          e.x, e.y, e.z,
          3.4, 5.2, 3.4,
          totalTime * 0.9, 0.12, 0,
          flash ? 1 : 0.18, flash ? 1 : 0.88, flash ? 1 : 0.42, 1.0,
          0.45 + flash * 0.55, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y + 0.4, e.z,
          6.2, 0.55, 1.0,
          -totalTime * 1.1, 0, 0.28,
          flash ? 1 : 0.42, flash ? 1 : 0.98, flash ? 1 : 0.52, 1.0,
          0.62, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y + 0.4, e.z,
          1.0, 0.55, 6.2,
          -totalTime * 1.1, 0, -0.28,
          flash ? 1 : 0.42, flash ? 1 : 0.98, flash ? 1 : 0.52, 1.0,
          0.62, 0, 0
        );
        for (var sw = 0; sw < 6; sw++) {
          var swa = totalTime * 2.0 + sw * (Math.PI / 3);
          R.pushInstance(
            R.PASS_OPAQUE, R.MESH_OCTA,
            e.x + Math.cos(swa) * 3.9, e.y + Math.sin(swa * 2.5) * 0.9, e.z + Math.sin(swa) * 3.9,
            0.9, 1.4, 0.9,
            -swa, 0, 0,
            0.78, 1.0, 0.36, 1.0,
            0.80, 0, 0
          );
        }
      } else if (e.type === 8) { // Canopy Stalker (forward-tilted olive-emerald prism + flapping wings + amber head)
        var flap = Math.sin(totalTime * 14.0 + e.phase) * 0.55;
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_PRISM,
          e.x, e.y, e.z,
          1.2, 1.85, 1.2,
          yaw, 0.45, 0,
          flash ? 1 : 0.24, flash ? 1 : 0.68, flash ? 1 : 0.22, 1.0,
          0.35 + flash * 0.65, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y + 0.25, e.z,
          2.6, 0.16, 0.72,
          yaw, 0.15, flap,
          flash ? 1 : 0.68, flash ? 1 : 0.94, flash ? 1 : 0.24, 1.0,
          0.48 + flash * 0.52, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x + Math.sin(yaw) * 0.75, e.y + 0.45, e.z + Math.cos(yaw) * 0.75,
          0.75, 0.75, 0.75,
          yaw, 0, 0,
          1.0, 0.74, 0.16, 1.0,
          0.85, 0, 0
        );
      } else if (e.type === 9) { // Ignis Colossus Final Boss (4.8m obsidian armor + molten heart + twin horns + halo + 6 emitters)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          4.8, 4.8, 4.8,
          totalTime * 0.55, 0.18, 0,
          flash ? 1 : 0.16, flash ? 1 : 0.06, flash ? 1 : 0.05, 1.0,
          0.20 + flash * 0.80, 0.7, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y, e.z,
          5.6, 5.6, 5.6,
          -totalTime * 1.1, 0.35, 0,
          flash ? 1 : 1.0, flash ? 1 : 0.42, flash ? 1 : 0.08, 1.0,
          0.88, 0, 0
        );
        // Twin angled crimson-obsidian horn pylons
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_PRISM,
          e.x - 2.6, e.y + 3.2, e.z,
          1.3, 3.6, 1.3,
          totalTime * 0.55, 0, 0.42,
          0.88, 0.18, 0.06, 1.0,
          0.65, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_PRISM,
          e.x + 2.6, e.y + 3.2, e.z,
          1.3, 3.6, 1.3,
          totalTime * 0.55, 0, -0.42,
          0.88, 0.18, 0.06, 1.0,
          0.65, 0, 0
        );
        // Tilted magma halo ring
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          7.6, 0.38, 7.6,
          totalTime * 0.9, 0.45, 0.3,
          1.0, 0.46, 0.08, 1.0,
          0.80, 0.5, 0
        );
        // 6 orbiting laser-emitter pylons
        for (var ic = 0; ic < 6; ic++) {
          var ica = totalTime * 1.8 + ic * (Math.PI / 3);
          R.pushInstance(
            R.PASS_OPAQUE, R.MESH_PRISM,
            e.x + Math.cos(ica) * 4.5, e.y + Math.sin(ica * 2.0) * 1.1, e.z + Math.sin(ica) * 4.5,
            0.95, 2.0, 0.95,
            -ica, 0.25, 0,
            1.0, 0.62, 0.14, 1.0,
            0.92, 0, 0
          );
        }
      } else { // Target Dummy
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y, e.z,
          1.7, 2.0, 1.7,
          totalTime * 1.4, 0, 0,
          flash ? 1 : 0.22, flash ? 1 : 0.92, flash ? 1 : 1.0, 1.0,
          0.45 + flash * 0.55, 0, 0
        );
      }

      // 3D Overhead HP Gauge (camera-billboarded, unlit style=3)
      if (e.maxHp > 0) {
        var isBoss = e.type === 3 || e.type === 7 || e.type === 9;
        var hpRatio = Math.max(0, Math.min(1, e.hp / e.maxHp));
        var topOffset = e.type === 9 ? 3.6 : (isBoss ? 3.3 : (e.type === 2 ? 1.85 : (e.type === 6 ? 1.80 : 1.48)));
        var distToCam = Math.hypot(e.x - camX, e.y - camY, e.z - camZ);
        var sBoost = Math.max(1.0, Math.min(1.85, distToCam * 0.04));
        var barW = (isBoss ? 3.6 : 1.65) * sBoost;
        var barH = (isBoss ? 0.30 : 0.19) * sBoost;
        var barY = e.y + topOffset + (sBoost - 1.0) * 0.22;

        // 1. Dark outer frame
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, barY, e.z,
          barW + 0.10, barH + 0.08, 0.02,
          camYaw, camPitch, 0,
          0.03, 0.06, 0.12, 1.0,
          1.0, 0, 3
        );
        // 2. Empty background track
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x + towardCamX * 0.025, barY + towardCamY * 0.025, e.z + towardCamZ * 0.025,
          barW, barH, 0.02,
          camYaw, camPitch, 0,
          0.15, 0.20, 0.28, 1.0,
          1.0, 0, 3
        );
        // 3. Left-aligned HP fill
        if (hpRatio > 0.005) {
          var fillW = barW * hpRatio;
          var shiftLeft = -0.5 * (barW - fillW);
          var fr, fg, fb;
          if (flash > 0) {
            fr = 1.0; fg = 1.0; fb = 1.0;
          } else if (hpRatio > 0.5) {
            var tHigh = (hpRatio - 0.5) * 2.0;
            fr = 1.0 - tHigh * 0.78; fg = 0.88 + tHigh * 0.08; fb = 0.22 + tHigh * 0.36;
          } else if (hpRatio > 0.25) {
            var tMid = (hpRatio - 0.25) * 4.0;
            fr = 1.0; fg = 0.24 + tMid * 0.64; fb = 0.32 - tMid * 0.10;
          } else {
            fr = 1.0; fg = 0.22; fb = 0.34;
          }
          R.pushInstance(
            R.PASS_OPAQUE, R.MESH_CUBE,
            e.x + towardCamX * 0.05 + camRightX * shiftLeft,
            barY + towardCamY * 0.05,
            e.z + towardCamZ * 0.05 + camRightZ * shiftLeft,
            fillW, barH, 0.02,
            camYaw, camPitch, 0,
            fr, fg, fb, 1.0,
            1.0, 0, 3
          );
        }
      }

      // Cheap contact shadow on floor below
      var floorY = W.findFloorBelow(e.x, e.y, e.z);
      if (floorY > -100 && e.y - floorY < 18) {
        var fade = Math.max(0.12, 0.48 - (e.y - floorY) * 0.024);
        var sSize = e.radius * 1.65;
        R.pushInstance(
          R.PASS_VFX, R.MESH_CUBE,
          e.x, floorY + 0.03, e.z,
          sSize, 0.04, sSize,
          0, 0, 0,
          0.02, 0.05, 0.10, fade,
          0, 0, 0
        );
      }
    }

    // 4. Projectiles (Player & Enemy)
    for (var i = 0; i < MAX_P_PROJ; i++) {
      var pp = pProj[i];
      if (!pp.active) continue;
      if (pp.kind === 0) {
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          pp.x, pp.y, pp.z,
          0.26, 0.26, 0.72,
          Math.atan2(-pp.vx, -pp.vz), 0, 0,
          0.25, 0.95, 1.0, 1.0,
          1.0, 0, 0
        );
      } else {
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          pp.x, pp.y, pp.z,
          0.72, 0.72, 0.72,
          totalTime * 6, totalTime * 4, 0,
          1.0, 0.52, 0.18, 1.0,
          1.0, 0, 0
        );
      }
    }

    for (i = 0; i < MAX_E_PROJ; i++) {
      var ep = eProj[i];
      if (!ep.active) continue;
      if (ep.rodLen > 0) {
        var rYaw = Math.atan2(-ep.dx, -ep.dz);
        var rHoriz = Math.hypot(ep.dx, ep.dz) || 0.0001;
        var rPitch = Math.atan2(ep.dy, rHoriz);
        // Outer glowing laser rod
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          ep.x, ep.y, ep.z,
          ep.scale, ep.scale, ep.rodLen,
          rYaw, rPitch, 0,
          ep.r, ep.g, ep.b, 1.0,
          1.0, 0, 3
        );
        // White-hot inner core rod
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          ep.x, ep.y, ep.z,
          ep.scale * 0.48, ep.scale * 0.48, ep.rodLen * 1.02,
          rYaw, rPitch, 0,
          1.0, 0.95, 0.78, 1.0,
          1.0, 0, 3
        );
      } else {
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          ep.x, ep.y, ep.z,
          ep.scale, ep.scale, ep.scale,
          totalTime * 5, 0, 0,
          ep.r, ep.g, ep.b, 1.0,
          1.0, 0, 0
        );
      }
    }

    // 5. Grapple Tether Beam
    if (player.grappleActive) {
      var sx = player.x;
      var sy = player.y + EYE_HEIGHT - 0.18;
      var sz = player.z;
      var dx = player.gx - sx;
      var dy = player.gy - sy;
      var dz = player.gz - sz;
      var dist = Math.hypot(dx, dy, dz) || 1;
      var bYaw = Math.atan2(-dx, -dz);
      var horiz = Math.hypot(dx, dz) || 0.0001;
      var bPitch = Math.atan2(dy, horiz);
      R.pushInstance(
        R.PASS_OPAQUE, R.MESH_CUBE,
        (sx + player.gx) * 0.5, (sy + player.gy) * 0.5, (sz + player.gz) * 0.5,
        0.10, 0.10, dist,
        bYaw, bPitch, 0,
        0.25, 0.95, 1.0, 1.0,
        1.0, 0, 0
      );
    }

    // 6. Particles (VFX Pass)
    for (i = 0; i < MAX_PARTICLES; i++) {
      var pt = particles[i];
      if (!pt.active) continue;
      var alpha = Math.max(0, pt.life / pt.maxLife);
      var sz = pt.size * (0.4 + 0.6 * alpha);
      R.pushInstance(
        R.PASS_VFX, pt.mesh === 1 ? R.MESH_OCTA : R.MESH_CUBE,
        pt.x, pt.y, pt.z,
        sz, sz, sz,
        totalTime * 3 + i, 0, 0,
        pt.r, pt.g, pt.b, alpha * 0.9,
        0.95, 0, 0
      );
    }

    // 6.5 Remote Co-op Players & Floating Nametags
    if (isCoopActive()) {
      M.pushRenderInstances(R, camX, camY, camZ, camYaw, camPitch, camFov, totalTime, W);
    }

    // 7. First-Person Dual Weapons (View-Model Pass)
    if (gameState !== 'TITLE' && gameState !== 'NAME_ENTRY' && gameState !== 'STAGE_SELECT' && !(isCoopActive() && !localAlive)) {
      var bobX = player.grounded ? Math.cos(player.bobPhase) * 0.012 : 0;
      var bobY = player.grounded ? Math.abs(Math.sin(player.bobPhase)) * 0.016 : 0;
      var reloadDrop = player.reloadTimer > 0 ? Math.sin((player.reloadTimer / 0.72) * Math.PI) * 0.24 : 0;

      // Right Hand: Pulse Rifle Body + Cyan Barrel Core
      var rZ = -0.58 + player.rightRecoil * 0.08;
      var rY = -0.24 - bobY - reloadDrop;
      var rX = 0.28 + bobX;
      R.pushInstance(
        R.PASS_VIEWMODEL, R.MESH_CUBE,
        rX, rY, rZ,
        0.11, 0.13, 0.56,
        0, player.rightRecoil * 0.12 - reloadDrop * 1.4, 0,
        0.16, 0.22, 0.34, 1.0,
        0.05, 0, 0
      );
      R.pushInstance(
        R.PASS_VIEWMODEL, R.MESH_CUBE,
        rX, rY + 0.03, rZ - 0.12,
        0.045, 0.045, 0.44,
        0, player.rightRecoil * 0.12 - reloadDrop * 1.4, 0,
        0.22, 0.92, 1.0, 1.0,
        0.9, 0, 0
      );

      // Left Hand: Plasma / Grapple Gauntlet
      var lZ = -0.52 + player.leftRecoil * 0.10;
      var lY = -0.26 - bobY;
      var lX = -0.30 - bobX;
      R.pushInstance(
        R.PASS_VIEWMODEL, R.MESH_CUBE,
        lX, lY, lZ,
        0.12, 0.12, 0.40,
        0, player.leftRecoil * 0.14, 0,
        0.20, 0.25, 0.38, 1.0,
        0.05, 0, 0
      );
      R.pushInstance(
        R.PASS_VIEWMODEL, R.MESH_OCTA,
        lX, lY + 0.02, lZ - 0.16,
        0.085, 0.085, 0.14,
        totalTime * 3, 0, 0,
        player.plasmaCooldown <= 0 ? 1.0 : 0.25, player.plasmaCooldown <= 0 ? 0.55 : 0.85, player.plasmaCooldown <= 0 ? 0.2 : 1.0, 1.0,
        0.9, 0, 0
      );
    }

    // Camera Transform
    R.render(camX, camY, camZ, camYaw, camPitch, camFov, totalTime);
  }

  // W3C Standard Gamepad Polling & Helpers
  function isPadBtnPressed(gp, idx) {
    var b = gp.buttons && gp.buttons[idx];
    if (!b) return false;
    var thresh = idx === 6 ? 0.35 : (idx === 7 ? 0.25 : 0.5);
    return !!(b.pressed || b.value > thresh);
  }

  function getActiveGamepad() {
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
        activePadIndex = i;
        lastInputSource = 'pad';
        return g;
      }
    }

    if (activePadIndex >= 0 && activePadIndex < len && list[activePadIndex] && list[activePadIndex].connected) {
      return list[activePadIndex];
    }
    return firstStd || firstAny;
  }

  function syncPadButtonsSnapshot() {
    var gp = getActiveGamepad();
    for (var i = 0; i < 17; i++) {
      prevPadBtns[i] = gp && isPadBtnPressed(gp, i) ? 1 : 0;
    }
  }

  function rumblePad(durationMs, weakMag, strongMag) {
    if (lastInputSource !== 'pad') return;
    var gp = getActiveGamepad();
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

  function selectGameMode(mode) {
    highlightStageButton(mode);
  }

  function pollGamepad(dt) {
    padMoveX = 0;
    padMoveZ = 0;
    padFireHeld = false;
    padHealHeld = false;
    padGhostUp = false;
    padGhostDown = false;

    var gp = getActiveGamepad();
    if (!gp) {
      if (padConnected) updateGamepadBadge();
      return;
    }
    if (!padConnected) updateGamepadBadge();

    var stateBefore = gameState;

    function justPressed(idx) {
      return isPadBtnPressed(gp, idx) && !prevPadBtns[idx];
    }

    if (gameState === 'PLAYING') {
      // Left Stick: Movement (radial deadzone 0.16)
      var lx = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
      var ly = gp.axes && gp.axes.length > 1 ? gp.axes[1] : 0;
      var lMag = Math.hypot(lx, ly);
      if (lMag > 0.16) {
        var lScale = Math.min(1, (lMag - 0.16) / 0.84) / lMag;
        padMoveX = lx * lScale;
        padMoveZ = ly * lScale;
        lastInputSource = 'pad';
      }

      // Right Stick: Camera Look (radial deadzone 0.14 + precision curve)
      var rx = gp.axes && gp.axes.length > 2 ? gp.axes[2] : 0;
      var ry = gp.axes && gp.axes.length > 3 ? gp.axes[3] : 0;
      var rMag = Math.hypot(rx, ry);
      if (rMag > 0.14) {
        var rNorm = Math.min(1, (rMag - 0.14) / 0.86);
        var rCurve = Math.pow(rNorm, 1.65) / rMag;
        player.yaw -= rx * rCurve * 3.3 * settings.padSens * dt;
        player.pitch -= ry * rCurve * 2.35 * settings.padSens * dt;
        var lim = 1.518;
        if (player.pitch > lim) player.pitch = lim;
        if (player.pitch < -lim) player.pitch = -lim;
        lastInputSource = 'pad';
      }

      // RT/R2: Pulse Rifle (or Ghost Up), LT/L2: Plasma Bomb (or Ghost Down)
      if (isCoopActive() && !localAlive) {
        padGhostUp = isPadBtnPressed(gp, 7) || isPadBtnPressed(gp, 0);
        padGhostDown = isPadBtnPressed(gp, 6) || isPadBtnPressed(gp, 1);
      } else {
        padFireHeld = isPadBtnPressed(gp, 7);
        if (justPressed(6)) firePlasmaBomb();

        // A/Cross or L3: Jump / Double Jump
        if (justPressed(0) || justPressed(10)) performJump();

        // LB/L1: Grapple Hook, X/Square: Reload
        if (justPressed(4)) triggerGrapple();
        if (justPressed(2)) startReload();

        // RB/R1, Y/Triangle, or D-Pad Up: 0.5s Hold-to-Heal
        padHealHeld = isPadBtnPressed(gp, 5) || isPadBtnPressed(gp, 3) || isPadBtnPressed(gp, 12);
      }

      // Menu/Options: Pause, View/Share: Controls Overlay, D-Pad Down: Perf Monitor
      if (justPressed(9)) {
        pauseGame();
      } else {
        if (justPressed(8)) {
          showControlsOverlay = !showControlsOverlay;
          controlsOverlay.classList.toggle('hidden', !showControlsOverlay);
        }
        if (justPressed(13)) {
          showPerf = !showPerf;
          perfPill.classList.toggle('hidden', !showPerf);
        }
      }
    } else if (gameState === 'TITLE') {
      if (justPressed(0) || justPressed(9)) {
        goToNameScreen();
      }
    } else if (gameState === 'NAME_ENTRY') {
      if (justPressed(0) || justPressed(9)) {
        goToStageScreen();
      } else if (justPressed(1)) {
        goToTitleScreen();
      }
    } else if (gameState === 'STAGE_SELECT') {
      if (isStageModalOpen()) {
        if (justPressed(1)) closeStageModals();
        return;
      }
      var sx = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
      var stickHoriz = Math.abs(sx) > 0.55;
      var stickSwitch = stickHoriz && !padMenuStickLatch;
      padMenuStickLatch = stickHoriz;

      if (justPressed(14) || justPressed(15) || stickSwitch) {
        var gpOrder = ['arena', 'multi', 'free'];
        var gpIdx = gpOrder.indexOf(selectedStage);
        if (gpIdx < 0) gpIdx = 0;
        var gpDir = (justPressed(14) || (stickSwitch && sx < 0)) ? -1 : 1;
        highlightStageButton(gpOrder[(gpIdx + gpDir + gpOrder.length) % gpOrder.length], true);
      }
      if (justPressed(0) || justPressed(9)) {
        startStage(selectedStage);
      } else if (justPressed(1)) {
        goToNameScreen();
      }
    } else if (gameState === 'ARENA_CHAR_SELECT') {
      var cx = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
      var cHoriz = Math.abs(cx) > 0.55;
      var cSwitch = cHoriz && !padMenuStickLatch;
      padMenuStickLatch = cHoriz;

      if (justPressed(14) || (cSwitch && cx < 0)) {
        soloDesign = (soloDesign + 2) % 3;
        applyCharacterDesignStats(soloDesign);
        renderLobbyUI();
      } else if (justPressed(15) || (cSwitch && cx > 0)) {
        soloDesign = (soloDesign + 1) % 3;
        applyCharacterDesignStats(soloDesign);
        renderLobbyUI();
      }
      if (justPressed(2)) {
        soloColor = (soloColor + 1) % 7;
        renderLobbyUI();
      }
      if (justPressed(0) || justPressed(9)) {
        goToArenaStageScreen();
      } else if (justPressed(1)) {
        goToStageScreen();
      }
    } else if (gameState === 'ARENA_STAGE_SELECT' || gameState === 'MULTI_STAGE_VOTE') {
      var ax = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
      var aHoriz = Math.abs(ax) > 0.55;
      var aSwitch = aHoriz && !padMenuStickLatch;
      padMenuStickLatch = aHoriz;

      if (justPressed(14) || (aSwitch && ax < 0)) {
        cycleArenaMap(-1);
      } else if (justPressed(15) || (aSwitch && ax > 0)) {
        cycleArenaMap(1);
      }
      if (justPressed(0) || justPressed(9)) {
        startArenaMap(selectedArenaMap);
      } else if (justPressed(1)) {
        if (gameState === 'MULTI_STAGE_VOTE') {
          stopMultiTimers();
          if (M) M.disconnect();
          resetArenaStageScreenToSolo();
          goToMultiRoomScreen();
        } else {
          goToArenaCharScreen();
        }
      }
    } else if (gameState === 'PAUSED') {
      if (justPressed(0) || justPressed(9) || justPressed(1)) {
        enterPlaying();
      } else if (justPressed(3)) {
        if (isCoopActive()) M.sendBackLobby();
        else if (gameMode === 'arena') goToArenaCharScreen();
      } else if (justPressed(2) && !isCoopActive()) {
        resetRun(gameMode, false);
        enterPlaying();
      }
    } else if (gameState === 'RESULT') {
      if (justPressed(0) || justPressed(9)) {
        if (isCoopActive()) {
          M.sendBackLobby();
        } else if (gameMode === 'arena') {
          goToArenaCharScreen();
        } else {
          resetRun(gameMode, false);
          enterPlaying();
        }
      } else if (justPressed(2) && !isCoopActive()) {
        resetRun(gameMode, false);
        enterPlaying();
      } else if (justPressed(3) && !document.getElementById('endlessBtn').classList.contains('hidden')) {
        resultModal.classList.add('hidden');
        endlessMode = true;
        waveClearTimer = 0;
        startWave(wave + 1);
        enterPlaying();
      } else if (justPressed(1)) {
        if (isCoopActive()) M.sendBackLobby();
        else if (gameMode === 'arena') goToArenaCharScreen();
        else goToStageScreen();
      }
    }

    if (gameState === stateBefore) {
      for (var i = 0; i < 17; i++) {
        prevPadBtns[i] = isPadBtnPressed(gp, i) ? 1 : 0;
      }
    }
  }

  function isMenuPadState() {
    return gameState === 'TITLE' || gameState === 'NAME_ENTRY' || gameState === 'STAGE_SELECT' || gameState === 'ARENA_CHAR_SELECT' || gameState === 'ARENA_STAGE_SELECT' || gameState === 'MULTI_ROOM' || gameState === 'MULTI_LOBBY' || gameState === 'MULTI_STAGE_VOTE';
  }

  function updateGamepadBadge() {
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
    padConnected = found;
    var badgeTxt = found ? 'PAD: 接続中' : 'PAD: 未検出';
    if (menuGamepadBadge) {
      menuGamepadBadge.textContent = badgeTxt;
      menuGamepadBadge.classList.toggle('connected', found);
    }
    if (found && isMenuPadState()) {
      startPadMenuPoll();
    } else if (!found) {
      stopPadMenuPoll();
    }
  }

  function padMenuTick() {
    if (!padMenuRafId || !isMenuPadState()) {
      padMenuRafId = 0;
      return;
    }
    pollGamepad(0.016);
    if (padMenuRafId && isMenuPadState()) {
      padMenuRafId = requestAnimationFrame(padMenuTick);
    }
  }

  function startPadMenuPoll() {
    if (padMenuRafId || !isMenuPadState()) return;
    syncPadButtonsSnapshot();
    padMenuRafId = requestAnimationFrame(padMenuTick);
  }

  function stopPadMenuPoll() {
    if (padMenuRafId) {
      cancelAnimationFrame(padMenuRafId);
      padMenuRafId = 0;
    }
  }

  // Main Animation Loop
  var lastFrameTime = performance.now();
  var fpsAccum = 0;
  var fpsFrames = 0;

  function tick(now) {
    if (!rafId) return;
    var rawDt = (now - lastFrameTime) * 0.001;
    lastFrameTime = now;
    var dt = Math.min(0.05, Math.max(0.001, rawDt));
    totalTime += dt;

    pollGamepad(dt);

    if (gameState === 'PLAYING' || (isCoopActive() && gameState === 'PAUSED')) {
      updateSimulation(dt);
    }

    renderFrame();

    if (showPerf && gameState === 'PLAYING') {
      fpsAccum += rawDt;
      fpsFrames++;
      if (fpsAccum >= 0.35) {
        var fps = Math.round(fpsFrames / fpsAccum);
        var ms = (fpsAccum / fpsFrames * 1000).toFixed(1);
        var stats = R.getStats();
        setTextCached('perf', hudPerf, fps + ' FPS | ' + ms + 'ms | ' + stats.drawCalls + 'DC/' + stats.instances + 'i');
        fpsAccum = 0;
        fpsFrames = 0;
      }
    }

    if (rafId) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function startLoop() {
    if (rafId) return;
    lastFrameTime = performance.now();
    fpsAccum = 0;
    fpsFrames = 0;
    rafId = requestAnimationFrame(tick);
    if (!bgTickTimer) {
      bgTickTimer = setInterval(function () {
        if (isCoopActive() && document.hidden && (gameState === 'PLAYING' || gameState === 'PAUSED')) {
          var now = performance.now();
          var dt = Math.min(0.05, Math.max(0.01, (now - lastFrameTime) * 0.001));
          lastFrameTime = now;
          totalTime += dt;
          updateSimulation(dt);
        }
      }, 50);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (bgTickTimer) {
      clearInterval(bgTickTimer);
      bgTickTimer = 0;
    }
  }

  // Event Wiring
  function bindEvents() {
    window.addEventListener('resize', function () {
      R.resize();
    });

    document.addEventListener('pointerlockchange', function () {
      var locked = document.pointerLockElement === canvas;
      if (locked) {
        awaitingLockClick = false;
        if (gameState === 'PAUSED') {
          pauseModal.classList.add('hidden');
          gameState = 'PLAYING';
        }
      } else if (gameState === 'PLAYING') {
        pauseGame();
      }
    });

    document.addEventListener('pointerlockerror', function () {
      awaitingLockClick = true;
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && gameState === 'PLAYING' && !isCoopActive()) {
        pauseGame();
      }
    });

    window.addEventListener('blur', function () {
      if (gameState === 'PLAYING' && !isCoopActive()) {
        pauseGame();
      }
    });

    document.addEventListener('mousemove', function (e) {
      if (gameState !== 'PLAYING' || document.pointerLockElement !== canvas) return;
      lastInputSource = 'kb';
      var s = 0.0021 * settings.sens;
      player.yaw -= e.movementX * s;
      player.pitch -= e.movementY * s;
      var limit = 1.518; // ~87 degrees
      if (player.pitch > limit) player.pitch = limit;
      if (player.pitch < -limit) player.pitch = -limit;
    });

    canvas.addEventListener('mousedown', function (e) {
      lastInputSource = 'kb';
      if (gameState === 'PLAYING') {
        if (document.pointerLockElement !== canvas) {
          requestLockSafe();
        }
        if (e.button === 0) {
          mouseLeft = true;
          crosshairAmmoTimer = 0.75;
          if (player.fireCooldown <= 0) firePulseRifle();
        } else if (e.button === 2) {
          mouseRight = true;
          firePlasmaBomb();
        }
      } else if (gameState === 'PAUSED' && awaitingLockClick) {
        enterPlaying();
      }
    });

    window.addEventListener('mouseup', function (e) {
      if (e.button === 0) mouseLeft = false;
      if (e.button === 2) mouseRight = false;
    });

    canvas.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });

    window.addEventListener('keydown', function (e) {
      var code = e.code;
      var inNameInput = document.activeElement === playerNameInput;

      if (gameState === 'TITLE') {
        if ((code === 'Enter' || code === 'Space') && !e.repeat) {
          e.preventDefault();
          lastInputSource = 'kb';
          goToNameScreen();
        }
        return;
      }

      if (gameState === 'NAME_ENTRY') {
        if (code === 'Escape' && !e.repeat) {
          e.preventDefault();
          goToTitleScreen();
          return;
        }
        if (inNameInput) return;
      }

      if (gameState === 'STAGE_SELECT') {
        if (isStageModalOpen()) {
          if (code === 'Escape' && !e.repeat) {
            e.preventDefault();
            closeStageModals();
          }
          return;
        }
        if (code === 'Escape' && !e.repeat) {
          e.preventDefault();
          goToNameScreen();
          return;
        }
        if (code === 'ArrowLeft' || code === 'ArrowRight') {
          e.preventDefault();
          var order = ['arena', 'multi', 'free'];
          var curIdx = order.indexOf(selectedStage);
          if (curIdx < 0) curIdx = 0;
          var nextIdx = (curIdx + (code === 'ArrowRight' ? 1 : -1) + order.length) % order.length;
          highlightStageButton(order[nextIdx], true);
          return;
        }
        if ((code === 'Enter' || code === 'Space') && !e.repeat) {
          e.preventDefault();
          startStage(selectedStage);
          return;
        }
      }

      if (gameState === 'MULTI_ROOM') {
        if (code === 'Escape' && !e.repeat) {
          e.preventDefault();
          goToStageScreen();
          return;
        }
        if (document.activeElement === joinRoomCodeInput) return;
      }

      if (gameState === 'ARENA_CHAR_SELECT') {
        if (code === 'Escape' && !e.repeat) {
          e.preventDefault();
          goToStageScreen();
          return;
        }
        if (code === 'ArrowLeft' || code === 'ArrowRight') {
          e.preventDefault();
          soloDesign = (soloDesign + (code === 'ArrowRight' ? 1 : -1) + 3) % 3;
          applyCharacterDesignStats(soloDesign);
          renderLobbyUI();
          return;
        }
        if ((code === 'Enter' || code === 'Space') && !e.repeat) {
          e.preventDefault();
          goToArenaStageScreen();
          return;
        }
      }

      if (gameState === 'MULTI_LOBBY') {
        if (code === 'Escape' && !e.repeat) {
          e.preventDefault();
          if (M) M.disconnect();
          goToMultiRoomScreen();
          return;
        }
      }

      if (gameState === 'ARENA_STAGE_SELECT' || gameState === 'MULTI_STAGE_VOTE') {
        if (code === 'Escape' && !e.repeat) {
          e.preventDefault();
          if (gameState === 'MULTI_STAGE_VOTE') {
            stopMultiTimers();
            if (M) M.disconnect();
            resetArenaStageScreenToSolo();
            goToMultiRoomScreen();
          } else {
            goToArenaCharScreen();
          }
          return;
        }
        if (code === 'ArrowLeft') {
          e.preventDefault();
          cycleArenaMap(-1);
          return;
        }
        if (code === 'ArrowRight') {
          e.preventDefault();
          cycleArenaMap(1);
          return;
        }
        if ((code === 'Enter' || code === 'Space') && !e.repeat) {
          e.preventDefault();
          startArenaMap(selectedArenaMap);
          return;
        }
      }

      if (code === 'Tab' && gameState === 'PLAYING') {
        e.preventDefault();
        showControlsOverlay = !showControlsOverlay;
        controlsOverlay.classList.toggle('hidden', !showControlsOverlay);
        return;
      }
      if (code === 'Space' && gameState === 'PLAYING') {
        e.preventDefault();
        keys.Space = true;
        lastInputSource = 'kb';
        if (!e.repeat) performJump();
        return;
      }
      if (code === 'Escape') {
        if (gameState === 'PLAYING') {
          pauseGame();
        } else if (gameState === 'PAUSED') {
          enterPlaying();
        }
        return;
      }

      keys[code] = true;
      lastInputSource = 'kb';

      if (gameState !== 'PLAYING' || e.repeat) return;
      if (code === 'KeyE') triggerGrapple();
      else if (code === 'KeyR') startReload();
      else if (code === 'KeyH') {
        showPerf = !showPerf;
        perfPill.classList.toggle('hidden', !showPerf);
      }
    });

    window.addEventListener('keyup', function (e) {
      keys[e.code] = false;
    });

    window.addEventListener('gamepadconnected', function () {
      updateGamepadBadge();
    });

    window.addEventListener('gamepaddisconnected', function () {
      activePadIndex = -1;
      updateGamepadBadge();
    });

    // Mode Selection
    var modeBtns = document.querySelectorAll('.mode-btn');
    for (var i = 0; i < modeBtns.length; i++) {
      modeBtns[i].addEventListener('click', function () {
        selectGameMode(this.getAttribute('data-mode') || 'arena');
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
      titleQuality.value = settings.quality;
      pauseQuality.value = settings.quality;
      R.setQuality(parseFloat(settings.quality));

      titleSens.value = String(settings.sens);
      pauseSens.value = String(settings.sens);
      titleSensVal.textContent = settings.sens.toFixed(1);
      pauseSensVal.textContent = settings.sens.toFixed(1);

      titlePadSens.value = String(settings.padSens);
      pausePadSens.value = String(settings.padSens);
      titlePadSensVal.textContent = settings.padSens.toFixed(1);
      pausePadSensVal.textContent = settings.padSens.toFixed(1);

      var pct = Math.round(settings.volume * 100);
      titleVol.value = String(pct);
      pauseVol.value = String(pct);
      titleVolVal.textContent = pct + '%';
      pauseVolVal.textContent = pct + '%';
      A.setVolume(settings.volume);
    }

    function onQualityChange(val) {
      settings.quality = val;
      applySettingsUI();
      saveSettings();
    }
    function onSensChange(val) {
      settings.sens = parseFloat(val) || 1.0;
      applySettingsUI();
      saveSettings();
    }
    function onPadSensChange(val) {
      settings.padSens = parseFloat(val) || 1.0;
      applySettingsUI();
      saveSettings();
    }
    function onVolChange(val) {
      settings.volume = (parseFloat(val) || 0) / 100;
      applySettingsUI();
      saveSettings();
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
    if (toggleControlsBtn) {
      toggleControlsBtn.addEventListener('click', function () {
        closeStageModals();
        if (controlsModal) controlsModal.classList.remove('hidden');
        toggleControlsBtn.setAttribute('aria-expanded', 'true');
      });
    }
    if (toggleSettingsBtn) {
      toggleSettingsBtn.addEventListener('click', function () {
        closeStageModals();
        if (settingsModal) settingsModal.classList.remove('hidden');
        toggleSettingsBtn.setAttribute('aria-expanded', 'true');
      });
    }
    if (closeControlsModalBtn) {
      closeControlsModalBtn.addEventListener('click', closeStageModals);
    }
    if (closeSettingsModalBtn) {
      closeSettingsModalBtn.addEventListener('click', closeStageModals);
    }
    if (controlsModal) {
      controlsModal.addEventListener('click', function (e) {
        if (e.target === controlsModal) closeStageModals();
      });
    }
    if (settingsModal) {
      settingsModal.addEventListener('click', function (e) {
        if (e.target === settingsModal) closeStageModals();
      });
    }

    // Title Page, Player Name Entry & Stage Select Buttons
    if (titleLogoEl) {
      var titleGlowRaf = 0;
      var titleGlowX = 0;
      var titleGlowY = 0;
      window.addEventListener('mousemove', function (e) {
        if (gameState !== 'TITLE') return;
        titleGlowX = e.clientX;
        titleGlowY = e.clientY;
        if (titleGlowRaf) return;
        titleGlowRaf = requestAnimationFrame(function () {
          titleGlowRaf = 0;
          if (gameState !== 'TITLE' || !titleLogoEl) return;
          var rect = titleLogoEl.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          var xPct = Math.max(0, Math.min(100, ((titleGlowX - rect.left) / rect.width) * 100));
          var yPct = Math.max(0, Math.min(100, ((titleGlowY - rect.top) / rect.height) * 100));
          titleLogoEl.style.setProperty('--title-mx', xPct.toFixed(1) + '%');
          titleLogoEl.style.setProperty('--title-my', yPct.toFixed(1) + '%');
        });
      });
    }

    titleStartBtn.addEventListener('click', function () {
      lastInputSource = 'kb';
      goToNameScreen();
    });

    backToTitleBtn.addEventListener('click', function () {
      goToTitleScreen();
    });

    if (confirmNameBtn) {
      confirmNameBtn.addEventListener('click', function () {
        lastInputSource = 'kb';
        goToStageScreen();
      });
    }

    if (backToNameBtn) {
      backToNameBtn.addEventListener('click', function () {
        goToNameScreen();
      });
    }

    if (playerNameInput) {
      playerNameInput.addEventListener('input', function () {
        updateNameCounter();
      });
      playerNameInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.isComposing && gameState === 'NAME_ENTRY') {
          e.preventDefault();
          goToStageScreen();
        }
      });
    }

    if (stageArenaBtn) {
      stageArenaBtn.addEventListener('mouseenter', clearStageFocusRing);
      stageArenaBtn.addEventListener('click', function () {
        startStage('arena');
      });
    }
    if (stageMultiBtn) {
      stageMultiBtn.addEventListener('mouseenter', clearStageFocusRing);
      stageMultiBtn.addEventListener('click', function () {
        startStage('multi');
      });
    }
    if (stagePracticeBtn) {
      stagePracticeBtn.addEventListener('mouseenter', clearStageFocusRing);
      stagePracticeBtn.addEventListener('click', function () {
        startStage('free');
      });
    }

    // Multiplayer Room & Lobby Events (Phase 1)
    if (backFromMultiRoomBtn) {
      backFromMultiRoomBtn.addEventListener('click', function () {
        goToStageScreen();
      });
    }
    if (copyGeneratedCodeBtn) {
      copyGeneratedCodeBtn.addEventListener('click', function () {
        copyTextSafe(generatedRoomCode, copyGeneratedCodeBtn);
      });
    }
    if (regenRoomCodeBtn) {
      regenRoomCodeBtn.addEventListener('click', function () {
        refreshGeneratedRoomCode();
        setMultiRoomStatus('新しい招待コードを生成しました', '');
      });
    }
    if (createRoomBtn) {
      createRoomBtn.addEventListener('click', function () {
        if (!M) return;
        if (!generatedRoomCode) refreshGeneratedRoomCode();
        setMultiRoomStatus('ルーム ' + generatedRoomCode + ' へ接続中...', '');
        M.connect(generatedRoomCode, currentPlayerName);
      });
    }
    if (joinRoomCodeInput) {
      joinRoomCodeInput.addEventListener('input', updateJoinCodeCounter);
      joinRoomCodeInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.isComposing && gameState === 'MULTI_ROOM') {
          e.preventDefault();
          if (joinRoomBtn) joinRoomBtn.click();
        }
      });
    }
    if (joinRoomBtn) {
      joinRoomBtn.addEventListener('click', function () {
        if (!M || !joinRoomCodeInput) return;
        var codeVal = joinRoomCodeInput.value.trim().toLowerCase();
        if (!M.ROOM_CODE_RE.test(codeVal)) {
          setMultiRoomStatus('英小文字・数字6桁の招待コードを入力してください', 'error');
          return;
        }
        setMultiRoomStatus('ルーム ' + codeVal + ' へ入室中...', '');
        M.connect(codeVal, currentPlayerName);
      });
    }
    if (leaveLobbyBtn) {
      leaveLobbyBtn.addEventListener('click', function () {
        if (lobbyScreenMode === 'solo' || gameState === 'ARENA_CHAR_SELECT') {
          goToStageScreen();
          return;
        }
        if (M) M.disconnect();
        goToMultiRoomScreen();
      });
    }
    if (copyLobbyCodeBtn) {
      copyLobbyCodeBtn.addEventListener('click', function () {
        if (M) copyTextSafe(M.getRoomCode(), copyLobbyCodeBtn);
      });
    }
    var skinColorBtns = document.querySelectorAll('.skin-color-btn');
    for (var sci = 0; sci < skinColorBtns.length; sci++) {
      skinColorBtns[sci].addEventListener('click', function () {
        var cVal = Number(this.getAttribute('data-color'));
        if (lobbyScreenMode === 'solo' || gameState === 'ARENA_CHAR_SELECT') {
          soloColor = cVal;
          renderLobbyUI();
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
        if (lobbyScreenMode === 'solo' || gameState === 'ARENA_CHAR_SELECT') {
          soloDesign = (dVal === 1 || dVal === 2) ? dVal : 0;
          applyCharacterDesignStats(soloDesign);
          renderLobbyUI();
          return;
        }
        if (!M || !M.isConnected()) return;
        applyCharacterDesignStats(dVal);
        M.sendSkin(M.getMyColor(), dVal);
      });
    }
    if (lobbyReadyBtn) {
      lobbyReadyBtn.addEventListener('click', function () {
        if (lobbyScreenMode === 'solo' || gameState === 'ARENA_CHAR_SELECT') {
          goToArenaStageScreen();
          return;
        }
        if (!M || !M.isConnected()) return;
        M.sendReady(!M.getMyReady());
      });
    }
    if (soloReadyBtn) {
      soloReadyBtn.addEventListener('click', function () {
        if (lobbyScreenMode === 'solo' || gameState === 'ARENA_CHAR_SELECT') {
          goToArenaStageScreen();
        }
      });
    }

    if (backToModeBtn) {
      backToModeBtn.addEventListener('click', function () {
        if (gameState === 'MULTI_STAGE_VOTE') {
          stopMultiTimers();
          if (M) M.disconnect();
          resetArenaStageScreenToSolo();
          goToMultiRoomScreen();
          return;
        }
        goToArenaCharScreen();
      });
    }
    if (arenaSkyBtn) {
      arenaSkyBtn.addEventListener('mouseenter', clearArenaMapFocusRing);
      arenaSkyBtn.addEventListener('click', function () {
        startArenaMap('sky');
      });
    }
    if (arenaForestBtn) {
      arenaForestBtn.addEventListener('mouseenter', clearArenaMapFocusRing);
      arenaForestBtn.addEventListener('click', function () {
        startArenaMap('forest');
      });
    }
    if (arenaVolcanoBtn) {
      arenaVolcanoBtn.addEventListener('mouseenter', clearArenaMapFocusRing);
      arenaVolcanoBtn.addEventListener('click', function () {
        startArenaMap('volcano');
      });
    }

    // Modal Buttons
    document.getElementById('resumeBtn').addEventListener('click', function () {
      enterPlaying();
    });

    document.getElementById('pauseCharBtn').addEventListener('click', function () {
      if (isCoopActive()) {
        M.sendBackLobby();
        return;
      }
      goToArenaCharScreen();
    });

    document.getElementById('restartBtn').addEventListener('click', function () {
      resetRun(gameMode, false);
      enterPlaying();
    });

    document.getElementById('pauseStageBtn').addEventListener('click', function () {
      if (isCoopActive()) {
        isCoopSession = false;
        if (M) M.disconnect();
        if (coopPlayersPill) coopPlayersPill.classList.add('hidden');
        if (coopRespawnBanner) coopRespawnBanner.classList.add('hidden');
        goToMultiRoomScreen();
        return;
      }
      if (gameMode === 'arena') goToArenaStageScreen();
      else goToStageScreen();
    });

    document.getElementById('backTitleBtn').addEventListener('click', function () {
      if (isCoopActive()) {
        isCoopSession = false;
        if (M) M.disconnect();
        if (coopPlayersPill) coopPlayersPill.classList.add('hidden');
        if (coopRespawnBanner) coopRespawnBanner.classList.add('hidden');
      }
      goToTitleScreen();
    });

    document.getElementById('resultCharBtn').addEventListener('click', function () {
      if (isCoopActive()) {
        M.sendBackLobby();
        return;
      }
      goToArenaCharScreen();
    });

    document.getElementById('retryBtn').addEventListener('click', function () {
      if (isCoopActive()) {
        M.sendBackLobby();
        return;
      }
      resetRun(gameMode, false);
      enterPlaying();
    });

    document.getElementById('endlessBtn').addEventListener('click', function () {
      resultModal.classList.add('hidden');
      endlessMode = true;
      waveClearTimer = 0;
      startWave(wave + 1);
      enterPlaying();
    });

    document.getElementById('resultStageBtn').addEventListener('click', function () {
      if (isCoopActive()) {
        isCoopSession = false;
        if (M) M.disconnect();
        if (coopPlayersPill) coopPlayersPill.classList.add('hidden');
        if (coopRespawnBanner) coopRespawnBanner.classList.add('hidden');
        goToMultiRoomScreen();
        return;
      }
      if (gameMode === 'arena') goToArenaStageScreen();
      else goToStageScreen();
    });

    document.getElementById('resultTitleBtn').addEventListener('click', function () {
      if (isCoopActive()) {
        isCoopSession = false;
        if (M) M.disconnect();
        if (coopPlayersPill) coopPlayersPill.classList.add('hidden');
        if (coopRespawnBanner) coopRespawnBanner.classList.add('hidden');
      }
      goToTitleScreen();
    });

    document.getElementById('guardContinueBtn').addEventListener('click', function () {
      guardModal.classList.add('hidden');
    });
  }

  function generateStagePreviews() {
    if (!R.capturePreview) return;
    var views = [
      { id: 'sky', btn: arenaSkyBtn, camX: 24, camY: 18, camZ: 34, lookX: 0, lookY: 4.5, lookZ: -4 },
      { id: 'forest', btn: arenaForestBtn, camX: -14, camY: 15, camZ: 29, lookX: 2, lookY: 6.5, lookZ: -10 },
      { id: 'volcano', btn: arenaVolcanoBtn, camX: 21, camY: 23, camZ: 34, lookX: 0, lookY: 0.5, lookZ: -2 }
    ];
    for (var vi = 0; vi < views.length; vi++) {
      var v = views[vi];
      if (!v.btn) continue;
      W.buildStage(v.id);
      R.setTheme(v.id);
      if (v.id === 'volcano') {
        W.update(2.2, 0.016, null, 0, 0);
      }
      var dx = v.lookX - v.camX;
      var dy = v.lookY - v.camY;
      var dz = v.lookZ - v.camZ;
      var yaw = Math.atan2(-dx, -dz);
      var pitch = Math.atan2(dy, Math.hypot(dx, dz) || 1);
      var url = R.capturePreview(480, 320, function () {
        R.beginFrame();
        W.pushRenderInstances(R);
        for (var ci = 0; ci < W.crystalSpawns.length; ci++) {
          var cs = W.crystalSpawns[ci];
          R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, cs.x, cs.y, cs.z, 0.30, 1.08, 0.30, 0.6, 0, 0, 0.18, 1.0, 0.52, 1.0, 0.95, 0, 0);
          R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, cs.x, cs.y, cs.z, 1.08, 0.30, 0.30, 0.6, 0, 0, 0.18, 1.0, 0.52, 1.0, 0.95, 0, 0);
          R.pushInstance(R.PASS_OPAQUE, R.MESH_OCTA, cs.x, cs.y, cs.z, 1.45, 0.14, 1.45, -0.8, 0, 0, 1.0, 0.82, 0.20, 1.0, 0.95, 0, 0);
        }
        R.render(v.camX, v.camY, v.camZ, yaw, pitch, 74, 2.2);
      });
      if (url) {
        v.btn.style.setProperty('--stage-preview', 'url("' + url + '")');
      }
    }
    W.buildStage('sky');
    R.setTheme('sky');
    rebuildCrystals();
  }

  // Init
  function init() {
    loadSettings();
    var savedName = loadPlayerName();
    currentPlayerName = savedName || 'GUEST';
    if (playerNameInput) {
      playerNameInput.value = savedName;
      updateNameCounter();
    }
    syncPlayerNameUI();

    var res = R.init(canvas);
    if (!res.ok) {
      document.getElementById('guardTitle').textContent = 'WebGL2 初期化エラー';
      document.getElementById('guardMessage').textContent = res.reason;
      guardModal.classList.remove('hidden');
      if (menuBackdrop) menuBackdrop.classList.add('hidden');
      if (menuGamepadBadge) menuGamepadBadge.classList.add('hidden');
    if (appVersionBadge) appVersionBadge.classList.add('hidden');
      titlePage.classList.add('hidden');
      nameScreen.classList.add('hidden');
      stageScreen.classList.add('hidden');
      if (arenaStageScreen) arenaStageScreen.classList.add('hidden');
      return;
    }

    generateStagePreviews();

    // Check touch-only device (no fine pointer)
    var coarseOnly = window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches &&
      !window.matchMedia('(pointer: fine)').matches;
    if (coarseOnly) {
      document.getElementById('guardTitle').textContent = 'PC専用ゲーム';
      document.getElementById('guardMessage').textContent =
        'SKY COREはPC向け（キーボード＆マウス、またはPC接続ゲームパッド）操作専用の3Dゲームです。スマートフォン・タブレットには対応していません。';
      document.getElementById('guardContinueBtn').classList.remove('hidden');
      guardModal.classList.remove('hidden');
    }

    if (M) {
      M.setCallbacks({
        onWelcome: function () {
          setMultiRoomStatus('入室しました！', 'ok');
          goToMultiLobbyScreen();
        },
        onRoomUpdate: function () {
          if (gameState === 'MULTI_LOBBY') renderLobbyUI();
        },
        onLobbyReset: function () {
          isCoopSession = false;
          if (coopPlayersPill) coopPlayersPill.classList.add('hidden');
          if (coopRespawnBanner) coopRespawnBanner.classList.add('hidden');
          stopMultiTimers();
          resetArenaStageScreenToSolo();
          goToMultiLobbyScreen();
        },
        onVoteStart: function (deadline) {
          goToMultiStageVoteScreen(deadline);
        },
        onVotesUpdate: function (voteList) {
          if (gameState === 'MULTI_STAGE_VOTE') renderVoteBadges(voteList);
        },
        onStageDecided: function (stage, startAtMs) {
          showStageDecidedPopup(stage, startAtMs);
        },
        onGameStart: function (stage) {
          stopMultiTimers();
          resetArenaStageScreenToSolo();
          isCoopSession = true;
          var safeMap = (stage === 'forest' || stage === 'volcano') ? stage : 'sky';
          currentArenaMap = safeMap;
          selectedArenaMap = safeMap;
          W.buildStage(safeMap);
          R.setTheme(safeMap);
          resetRun('arena', false);
          enterPlaying();
        },
        onPeerLeft: function () {
          if (gameState === 'PLAYING' && !localAlive && !M.hasAliveTeammate()) {
            M.sendGameOver(false, 'hp');
            finishGame(false, 'hp');
          }
        },
        onHostMigrated: function () {
          if (isCoopActive() && gameState === 'PLAYING') {
            waveBanner.textContent = 'HOST 引き継ぎ完了 (' + M.getMySlot() + 'P)';
            waveBanner.classList.remove('hidden');
            waveBannerTimer = 2.0;
          }
        },
        onEnemySnapshot: function (snap) {
          if (!isCoopActive() || M.isHost()) return;
          if (typeof snap.w === 'number') wave = snap.w;
          if (typeof snap.sc === 'number') score = snap.sc;
          if (typeof snap.kl === 'number') kills = snap.kl;
          var present = new Uint8Array(MAX_ENEMIES);
          var list = snap.e || [];
          for (var li = 0; li < list.length; li++) {
            var row = list[li];
            var idx = row[0];
            if (idx < 0 || idx >= MAX_ENEMIES) continue;
            present[idx] = 1;
            var en = enemies[idx];
            var st = coopSnapTargets[idx];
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
            en.radius = (en.type === 9) ? 2.8 : (en.type === 7 ? 2.55 : (en.type === 3 ? 2.4 : (en.type === 6 ? 1.25 : 1.05)));
          }
          for (var ei = 0; ei < MAX_ENEMIES; ei++) {
            if (!present[ei] && enemies[ei].active) {
              enemies[ei].active = false;
              coopSnapTargets[ei].active = false;
            }
          }
        },
        onEnemyBolts: function (bolts) {
          if (!isCoopActive() || M.isHost()) return;
          for (var bi = 0; bi < bolts.length; bi++) {
            var b = bolts[bi];
            spawnEnemyBolt(b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8], b[9], b[10], b[11], b[12], b[13], b[14], true);
          }
        },
        onEnemyHitRequest: function (msg) {
          if (!isCoopActive() || !M.isHost()) return;
          var idx = msg.i;
          if (idx < 0 || idx >= MAX_ENEMIES) return;
          var en = enemies[idx];
          if (!en || !en.active) return;
          en.vx += msg.vx || 0;
          en.vy += msg.vy || 0;
          en.vz += msg.vz || 0;
          damageEnemy(en, msg.d || 18, true, msg.s);
        },
        onEnemyKilled: function (msg) {
          if (!isCoopActive()) return;
          var idx = msg.i;
          if (idx >= 0 && idx < MAX_ENEMIES) {
            enemies[idx].active = false;
            coopSnapTargets[idx].active = false;
          }
          var isBossKill = msg.ty === 3 || msg.ty === 7 || msg.ty === 9;
          var colR = msg.ty === 7 ? 0.30 : (msg.ty === 5 ? 0.25 : (msg.ty === 8 ? 0.72 : 1.0));
          var colG = msg.ty === 7 ? 0.98 : (msg.ty === 5 ? 0.95 : (msg.ty === 8 ? 0.96 : (msg.ty === 3 ? 0.35 : (msg.ty === 9 ? 0.38 : 0.45))));
          var colB = msg.ty === 7 ? 0.50 : (msg.ty === 5 ? 0.42 : (msg.ty === 8 ? 0.22 : (msg.ty === 3 ? 0.85 : (msg.ty === 9 ? 0.08 : 0.16))));
          spawnBurst(msg.x, msg.y, msg.z, msg.ty === 9 ? 44 : (isBossKill ? 36 : 16), 10, 0.34, 0.5, colR, colG, colB, 10);
          A.explode();
        },
        onWaveEvent: function (msg) {
          if (!isCoopActive()) return;
          wave = msg.w || wave;
          if (msg.txt) {
            waveBanner.textContent = msg.txt;
            waveBanner.classList.remove('hidden');
            waveBannerTimer = 2.6;
          }
          if (msg.k === 'clear') {
            A.waveClear();
            if (localAlive) player.hp = Math.min(player.maxHp, player.hp + 20);
          }
        },
        onCrystalPicked: function (idx) {
          if (idx >= 0 && idx < crystals.length && crystals[idx].active) {
            var cr = crystals[idx];
            cr.active = false;
            cr.respawnTimer = 18.0;
            spawnBurst(cr.x, cr.y, cr.z, 10, 5.5, 0.22, 0.35, 0.3, 1.0, 0.65, 2);
          }
        },
        onPlayerStatus: function () {
          if (isCoopActive() && gameState === 'PLAYING' && !localAlive && !M.hasAliveTeammate()) {
            M.sendGameOver(false, 'hp');
            finishGame(false, 'hp');
          }
        },
        onRemoteAction: function (msg) {
          if (msg.k === 'detonate') {
            spawnBurst(msg.x, msg.y, msg.z, 20, 11.0, 0.38, 0.42, 1.0, 0.54, 0.22, 12);
            A.explode();
          } else if (msg.k === 'heal') {
            spawnBurst(msg.x, msg.y + 1.2, msg.z, 10, 4.0, 0.22, 0.4, 0.25, 0.98, 0.62, -2);
          } else if (msg.k === 'jump') {
            spawnBurst(msg.x, msg.y + 0.1, msg.z, 8, 4.5, 0.18, 0.3, 0.25, 0.92, 1.0, 2);
          }
        },
        onGameOver: function (victory, reason) {
          if (isCoopActive() && gameState !== 'RESULT') {
            finishGame(victory, reason);
          }
        },
        onError: function (code, msg) {
          setMultiRoomStatus(msg || ('エラー: ' + code), 'error');
        },
        onDisconnected: function () {
          isCoopSession = false;
          if (coopPlayersPill) coopPlayersPill.classList.add('hidden');
          if (coopRespawnBanner) coopRespawnBanner.classList.add('hidden');
          if (gameState === 'MULTI_LOBBY' || gameState === 'MULTI_STAGE_VOTE' || gameState === 'PLAYING' || gameState === 'PAUSED' || gameState === 'RESULT') {
            stopMultiTimers();
            resetArenaStageScreenToSolo();
            goToMultiRoomScreen();
            setMultiRoomStatus('サーバーとの接続が切断されました', 'error');
          }
        }
      });
    }

    bindEvents();
    updateGamepadBadge();
  }

  init();
})();
