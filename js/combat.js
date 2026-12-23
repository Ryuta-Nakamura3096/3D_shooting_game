// SKY CORE — Wave Spawning, Reset, Player Actions & Damage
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

  F.spawnEnemy = function(type, x, y, z, waveScale, hpScale) {
    for (var k = 0; k < C.MAX_ENEMIES; k++) {
      var e = P.enemies[k];
      if (!e.active) {
        e.active = true;
        e.type = type; // 0: Scout, 1: Charger, 2: Sniper, 3: Overlord Boss, 4: Dummy, 5: Thorn Weaver, 6: Magma Laser Striker, 7: Sylvan Warden, 8: Canopy Stalker, 9: Ignis Colossus, 10: Solar Scarab, 11: Pharaoh Ra-Core, 12: Spore Drifter, 13: Mycelia Sovereign, 14: Abyss Archon
        e.x = x; e.y = y; e.z = z;
        e.vx = 0; e.vy = 0; e.vz = 0;
        e.phase = Math.random() * 6.28;
        e.hitFlash = 0;
        e.chargeTime = 0;
        e.dummyRespawn = 0;
        e.enraged = false;

        var stageHpMult = 1.0;
        if (S.gameMode === 'arena') {
          if (S.currentArenaMap === 'abyss') stageHpMult = 1.48;
          else if (S.currentArenaMap === 'fungus') stageHpMult = 1.44;
          else if (S.currentArenaMap === 'pyramid') stageHpMult = 1.38;
          else if (S.currentArenaMap === 'volcano') stageHpMult = 1.32;
          else if (S.currentArenaMap === 'forest') stageHpMult = 1.15;
        }
        var mult = (1 + (waveScale - 1) * 0.16) * stageHpMult * (hpScale || 1.0);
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
        } else if (type === 10) { // LV4 Solar Pyramid: Solar Scarab
          e.maxHp = Math.round(94 * mult);
          e.radius = 1.2;
          e.fireTimer = 1.7 + Math.random() * 0.8;
        } else if (type === 11) { // LV4 Boss: Pharaoh Ra-Core
          e.maxHp = Math.round(1320 * mult);
          e.radius = 2.75;
          e.fireTimer = 1.05;
        } else if (type === 12) { // LV5 Silver Spore: Spore Drifter
          e.maxHp = Math.round(102 * mult);
          e.radius = 1.22;
          e.fireTimer = 1.55 + Math.random() * 0.8;
        } else if (type === 13) { // LV5 Boss: Mycelia Sovereign
          e.maxHp = Math.round(1520 * mult);
          e.radius = 2.85;
          e.fireTimer = 0.98;
        } else if (type === 14) { // LV6 Final Boss: Abyss Archon (Phase 1 -> Phase 2 at 50% HP)
          e.maxHp = Math.round(2200 * mult);
          e.radius = 3.0;
          e.fireTimer = 0.92;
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

  F.startWave = function(w) {
    S.wave = w;
    var mapId = S.currentArenaMap;
    var isForest = mapId === 'forest';
    var isVolcano = mapId === 'volcano';
    var isPyramid = mapId === 'pyramid';
    var isFungus = mapId === 'fungus';
    var isAbyss = mapId === 'abyss';
    var isVolcanoMidBoss = isVolcano && w === 4;

    if (w === 5) {
      D.waveBanner.textContent = isAbyss
        ? 'FINAL WAVE 5 — ABYSS ARCHON'
        : (isFungus
          ? 'FINAL WAVE 5 — MYCELIA SOVEREIGN'
          : (isPyramid
            ? 'FINAL WAVE 5 — PHARAOH RA-CORE'
            : (isForest
              ? 'FINAL WAVE 5 — SYLVAN WARDEN'
              : (isVolcano ? 'FINAL WAVE 5 — IGNIS COLOSSUS' : 'FINAL WAVE 5 — OVERLORD CORE'))));
    } else if (isAbyss) {
      var rushNames = ['', 'SYLVAN WARDEN', 'IGNIS COLOSSUS', 'PHARAOH RA-CORE', 'MYCELIA SOVEREIGN'];
      D.waveBanner.textContent = 'WAVE ' + w + ' — BOSS: ' + (rushNames[w] || 'GUARDIAN');
    } else if (isVolcanoMidBoss) {
      D.waveBanner.textContent = 'WAVE 4 — MID-BOSS: OVERLORD CORE';
    } else {
      D.waveBanner.textContent = 'WAVE ' + w + ' START';
    }
    D.waveBanner.classList.remove('hidden');
    S.waveBannerTimer = 2.8;
    if (F.isCoopActive() && M.isHost()) {
      M.sendWaveEvent('start', w, D.waveBanner.textContent);
    }

    var spawns = W.enemySpawns;
    if (isAbyss) {
      if (w === 5) {
        // LV6 Final Wave: SOLO phase-shifting boss (1 body only, 0 escorts)
        F.spawnEnemy(14, 0, 15.5, -14, w, 1.0);
      } else {
        // LV6 Waves 1-4: Boss rush (LV2-LV5 bosses) + escorts
        var rushBosses = [0, 7, 9, 11, 13];
        var rushEscorts = [
          [],
          [0, 5, 8, 2],
          [6, 1, 2, 6],
          [10, 1, 2, 10, 0],
          [12, 5, 8, 12, 2]
        ];
        F.spawnEnemy(rushBosses[w] || 7, 0, 15.0, -14, w, 0.68);
        var eList = rushEscorts[w] || [0, 1, 2];
        for (var ai = 0; ai < eList.length; ai++) {
          var asp = spawns[ai % spawns.length];
          var aet = eList[ai];
          F.spawnEnemy(aet, asp.x, asp.y + (aet === 6 || aet === 10 || aet === 12 ? 2.5 : 0), asp.z, w, 1.0);
        }
      }
      return;
    }

    if (w === 5) {
      // Boss wave + escorts
      var bossType = isFungus ? 13 : (isPyramid ? 11 : (isForest ? 7 : (isVolcano ? 9 : 3)));
      var bossZ = isVolcano ? -2 : (isFungus ? -4 : (isPyramid ? -6 : -16));
      F.spawnEnemy(bossType, 0, (isVolcano || isPyramid || isFungus) ? 16.0 : 14.5, bossZ, w, 1.0);
      var escorts = isFungus ? 7 : ((isPyramid || isForest || isVolcano) ? 6 : 5);
      for (var i = 0; i < escorts; i++) {
        var sp = spawns[i % spawns.length];
        var et;
        if (isFungus) {
          et = i % 3 === 0 ? 12 : (i % 3 === 1 ? 8 : 5);
        } else if (isPyramid) {
          et = i % 3 === 0 ? 10 : (i % 3 === 1 ? 2 : 1);
        } else if (isForest) {
          et = i % 4 === 0 ? 8 : (i % 3 === 0 ? 5 : (i % 2 === 0 ? 2 : 0));
        } else if (isVolcano) {
          et = i % 3 === 0 ? 6 : (i % 2 === 0 ? 1 : 2);
        } else {
          et = i % 2 === 0 ? 0 : 2;
        }
        F.spawnEnemy(et, sp.x, sp.y + (et === 6 || et === 10 || et === 12 ? 2.5 : 0), sp.z, w, 1.0);
      }
    } else if (isVolcanoMidBoss) {
      // Volcano Seum Wave 4 Mid-Boss: Overlord Core (SKY STAGE boss) + 5 Volcano escorts
      F.spawnEnemy(3, 0, 15.0, -2, w, 1.0);
      for (var mv = 0; mv < 5; mv++) {
        var msp = spawns[mv % spawns.length];
        var met = mv % 3 === 0 ? 6 : (mv % 2 === 0 ? 1 : 2);
        F.spawnEnemy(met, msp.x, msp.y + (met === 6 || met === 2 ? 2.5 : 0), msp.z, w, 1.0);
      }
    } else {
      var total = isFungus ? (6 + w * 2) : (isPyramid ? (6 + w * 2) : (isForest ? (6 + w * 2) : (isVolcano ? (5 + w * 2) : (4 + w * 2))));
      for (var j = 0; j < total; j++) {
        var s = spawns[j % spawns.length];
        var jitterX = (Math.random() - 0.5) * 6;
        var jitterZ = (Math.random() - 0.5) * 6;
        var t = 0;
        if (isFungus) {
          if (j % 3 === 0) t = 12;     // Spore Drifter
          else if (j % 3 === 1) t = 5; // Thorn Weaver
          else t = 8;                  // Canopy Stalker
        } else if (isPyramid) {
          if (j % 3 === 0) t = 10;     // Solar Scarab
          else if (j % 3 === 1) t = 1;
          else t = 2;
        } else if (isForest) {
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
        F.spawnEnemy(t, s.x + jitterX, s.y + (t === 2 || t === 6 || t === 10 || t === 12 ? 3.5 : 0), s.z + jitterZ, w, 1.0);
      }
    }
  }

  F.setupFreeModeDummies = function() {
    // 2 stationary targets right in front of the central island spawn
    F.spawnEnemy(4, -4.5, 2.5, -9.5, 1);
    F.spawnEnemy(4,  4.5, 2.5, -9.5, 1);
    var spawns = W.enemySpawns;
    for (var i = 0; i < spawns.length; i++) {
      F.spawnEnemy(4, spawns[i].x, spawns[i].y, spawns[i].z, 1);
    }
  }

  F.resetRun = function(mode) {
    S.gameMode = mode;
    S.runTime = 0;
    S.wave = 1;
    S.score = 0;
    S.kills = 0;
    S.combo = 1.0;
    S.comboTimer = 0;
    S.waveClearTimer = 0;
    S.waveBannerTimer = 0;
    F.resetCoopStats();
    if (F.clearBackLobbyCountdown) F.clearBackLobbyCountdown();

    var spOff = F.isCoopActive() ? M.getSpawnOffset(M.getMySlot()) : [0, 0];
    S.player.x = W.spawnPoint.x + spOff[0]; S.player.y = W.spawnPoint.y; S.player.z = W.spawnPoint.z + spOff[1];
    S.localAlive = true;
    if (D.coopRespawnBanner) D.coopRespawnBanner.classList.add('hidden');
    P.coopBoltBatch.length = 0;
    for (var rst = 0; rst < C.MAX_ENEMIES; rst++) P.coopSnapTargets[rst].active = false;
    S.player.vx = 0; S.player.vy = 0; S.player.vz = 0;
    S.player.yaw = 0; S.player.pitch = -0.02;
    S.player.fov = 76;
    S.player.grounded = true;
    S.player.coyoteTimer = 0;
    S.player.jumpsLeft = 2;
    S.crosshairAmmoTimer = 0;
    var runDesign = F.isCoopActive() ? M.getMyDesign() : (mode === 'arena' ? S.soloDesign : 0);
    F.applyCharacterDesignStats(runDesign);
    S.player.maxHp = S.playerMaxHp;
    S.player.hp = S.player.maxHp;
    S.player.energy = 50;
    S.player.ammo = 30;
    S.player.reloadTimer = 0;
    S.player.fireCooldown = 0;
    S.player.plasmaCooldown = 0;
    S.player.grappleCooldown = 0;
    S.player.healCooldown = 0;
    S.player.healHoldTimer = 0;
    S.player.grappleActive = false;
    S.player.grappleTimer = 0;
    S.player.rightRecoil = 0;
    S.player.leftRecoil = 0;
    S.player.hurtInvuln = 0;
    S.player.hazardCooldown = 0;

    for (var k = 0; k < C.MAX_ENEMIES; k++) P.enemies[k].active = false;
    for (k = 0; k < C.MAX_P_PROJ; k++) P.pProj[k].active = false;
    for (k = 0; k < C.MAX_E_PROJ; k++) P.eProj[k].active = false;
    for (k = 0; k < C.MAX_PARTICLES; k++) P.particles[k].active = false;
    F.rebuildCrystals();

    if (S.gameMode === 'arena') {
      if (!F.isCoopActive() || M.isHost()) {
        F.startWave(1);
      } else {
        D.waveBanner.textContent = 'WAVE 1 START';
        D.waveBanner.classList.remove('hidden');
        S.waveBannerTimer = 2.8;
      }
      D.hudMode.textContent = C.ARENA_MAP_LABELS[S.currentArenaMap] || 'SKY STADIUM';
      D.wavePill.classList.remove('hidden');
      D.enemiesPill.classList.remove('hidden');
      if (D.coopPlayersPill) D.coopPlayersPill.classList.toggle('hidden', !F.isCoopActive());
      if (D.coopStatsPanel) D.coopStatsPanel.classList.toggle('hidden', !F.isCoopActive());
    } else {
      F.setupFreeModeDummies();
      D.hudMode.textContent = '練習場';
      D.wavePill.classList.add('hidden');
      D.enemiesPill.classList.add('hidden');
      if (D.coopPlayersPill) D.coopPlayersPill.classList.add('hidden');
      if (D.coopStatsPanel) D.coopStatsPanel.classList.add('hidden');
      D.waveBanner.textContent = '練習場 — 敵が動かないフリープレイ';
      D.waveBanner.classList.remove('hidden');
      S.waveBannerTimer = 2.4;
    }
  }

  F.performJump = function() {
    if (S.gameState !== 'PLAYING' || (F.isCoopActive() && !S.localAlive)) return;
    if (S.player.grappleActive) {
      // Vault out of grapple with bonus upward lift & refresh double jump
      S.player.grappleActive = false;
      S.player.vy = Math.max(S.player.vy, S.playerDoubleJumpVel);
      S.player.jumpsLeft = 1;
      A.doubleJump();
      return;
    }
    if (S.player.grounded || S.player.coyoteTimer > 0) {
      S.player.vy = S.playerJumpVel;
      S.player.grounded = false;
      S.player.coyoteTimer = 0;
      S.player.jumpsLeft = 1;
      A.jump();
    } else if (S.player.jumpsLeft > 0) {
      S.player.vy = S.playerDoubleJumpVel;
      S.player.jumpsLeft--;
      // Mid-air directional redirect toward WASD or Left Stick
      var mx = ((S.keys.KeyD ? 1 : 0) - (S.keys.KeyA ? 1 : 0)) + S.padMoveX;
      var mz = ((S.keys.KeyS ? 1 : 0) - (S.keys.KeyW ? 1 : 0)) + S.padMoveZ;
      if (Math.hypot(mx, mz) > 0.15) {
        var len = Math.hypot(mx, mz);
        mx /= len; mz /= len;
        var cy = Math.cos(S.player.yaw), sy = Math.sin(S.player.yaw);
        var wx = mx * cy + mz * sy;
        var wz = -mx * sy + mz * cy;
        var curHoriz = Math.max(S.playerWalkSpeed, Math.hypot(S.player.vx, S.player.vz));
        S.player.vx = wx * curHoriz;
        S.player.vz = wz * curHoriz;
      }
      F.spawnBurst(S.player.x, S.player.y + 0.1, S.player.z, 10, 5.5, 0.22, 0.35, 0.25, 0.92, 1.0, 2);
      A.doubleJump();
      if (F.isCoopActive()) M.sendAction('jump', S.player.x, S.player.y, S.player.z);
    }
  }

  F.startReload = function() {
    if ((F.isCoopActive() && !S.localAlive) || S.player.reloadTimer > 0 || S.player.ammo >= S.player.maxAmmo) return;
    S.player.reloadTimer = 0.72;
    A.reload();
  }

  F.firePulseRifle = function() {
    if ((F.isCoopActive() && !S.localAlive) || S.player.reloadTimer > 0) return;
    if (S.player.ammo <= 0) {
      F.startReload();
      return;
    }
    S.player.ammo--;
    S.player.fireCooldown = 0.115;
    S.player.rightRecoil = 1.0;

    F.getForwardVec(S.player.yaw, S.player.pitch, P.tmpFwd);
    // Spawn slightly right & below eye so bolt visually originates from rifle muzzle
    var cy = Math.cos(S.player.yaw), sy = Math.sin(S.player.yaw);
    var sx = S.player.x + cy * 0.24 + P.tmpFwd[0] * 0.6;
    var syPos = S.player.y + C.EYE_HEIGHT - 0.12 + P.tmpFwd[1] * 0.6;
    var sz = S.player.z - sy * 0.24 + P.tmpFwd[2] * 0.6;

    // Aim convergence toward exact center ray
    var aimTargetDist = 42;
    var tx = S.player.x + P.tmpFwd[0] * aimTargetDist;
    var ty = S.player.y + C.EYE_HEIGHT + P.tmpFwd[1] * aimTargetDist;
    var tz = S.player.z + P.tmpFwd[2] * aimTargetDist;
    var dx = tx - sx, dy = ty - syPos, dz = tz - sz;
    var dlen = Math.hypot(dx, dy, dz) || 1;
    dx /= dlen; dy /= dlen; dz /= dlen;

    for (var k = 0; k < C.MAX_P_PROJ; k++) {
      var p = P.pProj[k];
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
    F.rumblePad(35, 0.12, 0.04);
    if (S.player.ammo === 0) F.startReload();
    if (F.isCoopActive()) {
      M.sendAction('shoot', sx, syPos, sz, dx, dy, dz);
    }
  }

  F.firePlasmaBomb = function() {
    if ((F.isCoopActive() && !S.localAlive) || S.player.plasmaCooldown > 0) return;
    S.player.plasmaCooldown = 1.6;
    S.player.leftRecoil = 1.0;

    F.getForwardVec(S.player.yaw, S.player.pitch, P.tmpFwd);
    var cy = Math.cos(S.player.yaw), sy = Math.sin(S.player.yaw);
    var sx = S.player.x - cy * 0.24 + P.tmpFwd[0] * 0.6;
    var syPos = S.player.y + C.EYE_HEIGHT - 0.10 + P.tmpFwd[1] * 0.6;
    var sz = S.player.z + sy * 0.24 + P.tmpFwd[2] * 0.6;

    for (var k = 0; k < C.MAX_P_PROJ; k++) {
      var p = P.pProj[k];
      if (!p.active) {
        p.active = true;
        p.kind = 1;
        p.x = sx; p.y = syPos; p.z = sz;
        p.vx = P.tmpFwd[0] * 44;
        p.vy = P.tmpFwd[1] * 44 + 2.2;
        p.vz = P.tmpFwd[2] * 44;
        p.life = 2.6;
        break;
      }
    }
    A.plasmaFire();
    if (F.isCoopActive()) {
      M.sendAction('plasma', sx, syPos, sz, P.tmpFwd[0] * 44, P.tmpFwd[1] * 44 + 2.2, P.tmpFwd[2] * 44);
    }
  }

  F.detonatePlasma = function(x, y, z) {
    A.explode();
    F.rumblePad(140, 0.35, 0.45);
    F.spawnBurst(x, y, z, 24, 13.0, 0.42, 0.48, 1.0, 0.54, 0.22, 12);
    if (F.isCoopActive()) M.sendAction('detonate', x, y, z);

    // Damage & knockback enemies within 6.8m
    var blastR = 6.8;
    for (var k = 0; k < C.MAX_ENEMIES; k++) {
      var e = P.enemies[k];
      if (!e.active) continue;
      var dx = e.x - x, dy = e.y - y, dz = e.z - z;
      var dist = Math.hypot(dx, dy, dz);
      if (dist <= blastR + e.radius) {
        var falloff = Math.max(0.35, 1 - dist / (blastR + e.radius));
        var pDmg = +(S.playerPlasmaDamage * falloff).toFixed(2);
        var kvx = 0, kvy = 0, kvz = 0;
        if (dist > 0.05) {
          kvx = (dx / dist) * 14 * falloff;
          kvy = ((dy / dist) * 8 + 5) * falloff;
          kvz = (dz / dist) * 14 * falloff;
        }
        if (F.isCoopActive() && !M.isHost()) {
          e.hitFlash = 0.14;
          S.hitmarkerTimer = 0.12;
          A.hit(F.distToPlayer(e.x, e.y, e.z));
          M.sendEnemyHit(k, pDmg, kvx, kvy, kvz);
        } else {
          F.damageEnemy(e, pDmg);
          e.vx += kvx;
          e.vy += kvy;
          e.vz += kvz;
        }
      }
    }

    // Plasma Rocket Jump when detonating near player (0 self-damage!)
    var pdx = S.player.x - x;
    var pdy = (S.player.y + C.PLAYER_HEIGHT * 0.45) - y;
    var pdz = S.player.z - z;
    var pDist = Math.hypot(pdx, pdy, pdz);
    if (pDist < 5.4) {
      var boost = (1 - pDist / 5.4) * 18.0 + 7.5;
      var inv = 1 / Math.max(0.25, pDist);
      S.player.vx += pdx * inv * boost * 0.72;
      S.player.vy = Math.max(S.player.vy, 0) + Math.max(0.55, pdy * inv) * boost * 1.1;
      S.player.vz += pdz * inv * boost * 0.72;
      S.player.grounded = false;
      S.player.jumpsLeft = Math.max(S.player.jumpsLeft, 1);
    }
  }

  F.triggerGrapple = function() {
    if ((F.isCoopActive() && !S.localAlive) || S.player.grappleCooldown > 0) return;
    F.getForwardVec(S.player.yaw, S.player.pitch, P.tmpFwd);
    var hit = W.raycastStatic(
      S.player.x, S.player.y + C.EYE_HEIGHT, S.player.z,
      P.tmpFwd[0], P.tmpFwd[1], P.tmpFwd[2],
      C.GRAPPLE_RANGE
    );
    if (!hit.hit) return;

    S.player.grappleActive = true;
    S.player.grappleTimer = 0.72;
    S.player.grappleCooldown = 2.2;
    S.player.gx = hit.x;
    S.player.gy = hit.y;
    S.player.gz = hit.z;
    S.player.grounded = false;
    S.player.jumpsLeft = 2; // Refresh double jump on grapple latch!
    S.player.leftRecoil = 0.9;
    F.spawnBurst(hit.x, hit.y, hit.z, 10, 6.0, 0.25, 0.35, 0.22, 0.95, 1.0, 0);
    A.grapple();
    F.rumblePad(70, 0.25, 0.15);
    if (F.isCoopActive()) {
      M.sendAction('grapple', hit.x, hit.y, hit.z);
    }
  }

  F.triggerHeal = function() {
    if ((F.isCoopActive() && !S.localAlive) || S.player.healCooldown > 0 || S.player.energy < 25 || S.player.hp >= S.player.maxHp) return;
    S.player.healCooldown = C.HEAL_COOLDOWN;
    S.player.leftRecoil = 0.6;
    S.player.energy -= 25;
    S.player.hp = Math.min(S.player.maxHp, S.player.hp + 35);
    F.triggerFlash('heal');
    A.heal();
    F.rumblePad(90, 0.2, 0.1);
    if (F.isCoopActive()) M.sendAction('heal', S.player.x, S.player.y, S.player.z);
  }

  F.damageEnemy = function(e, dmg, fromRemote, killerSlot) {
    var coop = F.isCoopActive();
    var coopHost = coop && M.isHost();
    var prevHp = Math.max(0, e.hp);
    var dealt = Math.min(prevHp, Math.max(0, dmg));
    var enemyDist = F.distToPlayer(e.x, e.y, e.z);
    var attackerSlot = coop ? (fromRemote ? (killerSlot || 0) : M.getMySlot()) : 0;

    e.hp -= dmg;
    e.hitFlash = 0.14;
    if (coopHost && e.type !== 4 && dealt > 0 && attackerSlot >= 1 && attackerSlot <= 4) {
      var dmgPts = Math.round(dealt * 2);
      S.coopStats[attackerSlot].dmg += dealt;
      S.coopStats[attackerSlot].score += dmgPts;
      if (attackerSlot === M.getMySlot()) {
        S.score = S.coopStats[attackerSlot].score;
      }
    }
    if (!fromRemote) {
      S.hitmarkerTimer = 0.12;
      if (e.hp > 0 && dealt > 0) {
        A.hit(enemyDist);
      }
    }

    // LV6 Final Boss Phase 2 Transformation at 50% HP
    if (e.type === 14 && !e.enraged && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
      e.enraged = true;
      e.fireTimer = Math.min(e.fireTimer, 0.45);
      F.spawnBurst(e.x, e.y, e.z, 48, 15.0, 0.44, 0.65, 0.96, 0.24, 1.0, 4);
      A.explode();
      D.waveBanner.textContent = 'WARNING — ABYSS ARCHON AWAKENED!';
      D.waveBanner.classList.remove('hidden');
      S.waveBannerTimer = 2.8;
      if (F.isCoopActive() && M.isHost()) {
        M.sendWaveEvent('phase2', S.wave, D.waveBanner.textContent);
      }
    }

    if (e.hp <= 0) {
      if (e.type === 4) {
        // Free mode dummy respawns after 2.5s
        F.spawnBurst(e.x, e.y, e.z, 14, 7.5, 0.28, 0.4, 0.25, 0.95, 1.0, 8);
        A.enemyDown(enemyDist);
        e.hp = 0;
        e.active = false;
        setTimeout(function () {
          if (S.gameMode === 'free' && S.gameState === 'PLAYING') {
            e.hp = e.maxHp;
            e.active = true;
          }
        }, 2500);
        return;
      }

      e.active = false;
      S.combo = Math.min(5.0, S.combo + 0.25);
      S.comboTimer = 5.0;
      var isBossKill = e.type === 3 || e.type === 7 || e.type === 9 || e.type === 11 || e.type === 13 || e.type === 14;
      var basePts = e.type === 14 ? 5000 : (e.type === 13 ? 2800 : (e.type === 11 ? 2400 : (e.type === 9 ? 2200 : (isBossKill ? 1200 : (e.type === 12 ? 300 : (e.type === 10 ? 280 : (e.type === 6 ? 260 : (e.type === 8 ? 210 : (e.type === 5 ? 190 : (e.type === 2 ? 220 : (e.type === 1 ? 160 : 120)))))))))));
      var ptsGained = Math.round(basePts * S.combo);
      if (coopHost && attackerSlot >= 1 && attackerSlot <= 4) {
        S.coopStats[attackerSlot].kills++;
        S.coopStats[attackerSlot].score += ptsGained;
        if (attackerSlot === M.getMySlot()) {
          S.score = S.coopStats[attackerSlot].score;
          S.kills = S.coopStats[attackerSlot].kills;
        }
      } else {
        S.kills++;
        S.score += ptsGained;
      }
      if (!fromRemote) {
        S.player.energy = Math.min(S.player.maxEnergy, S.player.energy + (isBossKill ? 40 : 10));
      }

      var colR = (e.type === 14 || e.type === 13 || e.type === 12) ? 0.88 : ((e.type === 11 || e.type === 10) ? 1.0 : (e.type === 7 ? 0.30 : (e.type === 5 ? 0.25 : (e.type === 8 ? 0.72 : 1.0))));
      var colG = (e.type === 14) ? 0.24 : ((e.type === 13 || e.type === 12) ? 0.78 : ((e.type === 11 || e.type === 10) ? 0.86 : (e.type === 7 ? 0.98 : (e.type === 5 ? 0.95 : (e.type === 8 ? 0.96 : (e.type === 3 ? 0.35 : (e.type === 9 ? 0.38 : 0.45)))))));
      var colB = (e.type === 14) ? 1.0 : ((e.type === 13 || e.type === 12) ? 0.96 : ((e.type === 11 || e.type === 10) ? 0.22 : (e.type === 7 ? 0.50 : (e.type === 5 ? 0.42 : (e.type === 8 ? 0.22 : (e.type === 3 ? 0.85 : (e.type === 9 ? 0.08 : 0.16)))))));
      F.spawnBurst(e.x, e.y, e.z, e.type === 14 ? 56 : (isBossKill ? 38 : 16), 10, 0.34, 0.5, colR, colG, colB, 10);
      if (isBossKill) A.bossDefeat(enemyDist);
      else A.enemyDown(enemyDist);

      if (F.isCoopActive() && M.isHost()) {
        var eIdx = P.enemies.indexOf(e);
        if (eIdx >= 0) {
          M.sendEnemyKill(eIdx, e.type, e.x, e.y, e.z, ptsGained, killerSlot || M.getMySlot());
        }
      }
    }
  }

  F.handleLocalDown = function() {
    if (!F.isCoopActive()) {
      F.finishGame(false);
      return;
    }
    if (!S.localAlive) return;
    S.localAlive = false;
    S.player.hp = 0;
    S.player.grappleActive = false;
    S.player.reloadTimer = 0;
    S.player.healHoldTimer = 0;
    S.player.canGrapple = false;
    S.mouseLeft = false;
    S.mouseRight = false;
    S.player.vx = 0;
    S.player.vy = 0;
    S.player.vz = 0;
    if (S.player.y < -24.5) S.player.y = -24.5;
    M.sendPlayerStatus(false);

    if (M.hasAliveTeammate()) {
      if (D.coopRespawnBanner) D.coopRespawnBanner.classList.remove('hidden');
      if (D.coopRespawnText) D.coopRespawnText.textContent = '味方が戦闘中 — 自由飛行 (WASD+視点 / Space:上昇 / Shift:下降)';
    } else {
      M.sendGameOver(false, F.serializeCoopStats());
      F.finishGame(false);
    }
  }

  F.applyPlayerKnockback = function(dirX, dirZ, kb, kbUp) {
    if (S.gameMode === 'free' || !S.localAlive || S.player.hurtInvuln > 0 || (S.gameState !== 'PLAYING' && !(F.isCoopActive() && S.gameState === 'PAUSED'))) return;
    var len = Math.hypot(dirX, dirZ) || 1;
    var nx = dirX / len;
    var nz = dirZ / len;
    S.player.vx += nx * kb;
    S.player.vz += nz * kb;
    S.player.vy = Math.max(S.player.vy, 0) + kbUp;
    S.player.grounded = false;
    S.player.grappleActive = false;
  }

  F.hurtPlayer = function(dmg) {
    if (S.gameMode === 'free' || !S.localAlive || S.player.hurtInvuln > 0 || (S.gameState !== 'PLAYING' && !(F.isCoopActive() && S.gameState === 'PAUSED'))) return;
    S.player.hp -= dmg;
    S.player.hurtInvuln = 0.22;
    F.triggerFlash('damage');
    A.hurt();
    F.rumblePad(180, 0.4, 0.65);
    if (S.player.hp <= 0) {
      S.player.hp = 0;
      F.handleLocalDown();
    }
  }

  F.hurtPlayerConstant = function(dmg, awayX, awayZ) {
    if (S.gameMode === 'free' || !S.localAlive || (S.gameState !== 'PLAYING' && !(F.isCoopActive() && S.gameState === 'PAUSED')) || S.player.hazardCooldown > 0) return;
    S.player.hazardCooldown = 0.45;
    S.player.hp -= dmg; // Exact constant damage (ignores stage multipliers)
    var len = Math.hypot(awayX, awayZ) || 1;
    S.player.vx = (awayX / len) * 8.5;
    S.player.vz = (awayZ / len) * 8.5;
    S.player.vy = Math.max(S.player.vy, 4.5);
    S.player.grounded = false;
    F.triggerFlash('damage');
    A.hurt();
    F.rumblePad(160, 0.45, 0.6);
    if (S.player.hp <= 0) {
      S.player.hp = 0;
      F.handleLocalDown();
    }
  }

  F.distSqSegmentToVerticalCapsule = function(ax, ay, az, bx, by, bz, px, py0, py1, pz) {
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

  F.spawnEnemyBolt = function(x, y, z, dx, dy, dz, speed, dmg, scale, r, g, b, rodLen, kb, kbUp, skipNet) {
    var dLen = Math.hypot(dx, dy, dz) || 1;
    var ndx = dx / dLen, ndy = dy / dLen, ndz = dz / dLen;
    if (!skipNet && F.isCoopActive() && M.isHost()) {
      P.coopBoltBatch.push([
        +x.toFixed(2), +y.toFixed(2), +z.toFixed(2),
        +ndx.toFixed(3), +ndy.toFixed(3), +ndz.toFixed(3),
        speed, dmg, scale,
        r !== undefined ? r : 1.0,
        g !== undefined ? g : 0.22,
        b !== undefined ? b : 0.38,
        rodLen || 0, kb || 0, kbUp || 0
      ]);
    }
    for (var i = 0; i < C.MAX_E_PROJ; i++) {
      var ep = P.eProj[i];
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

})();
