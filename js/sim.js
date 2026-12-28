// SKY CORE — Simulation Tick (Physics, Projectiles, AI, Wave Loop)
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
  var EID = C.ENEMY_ID;

  function applyEnemyVertical(e, refFeetY, hoverY, bobY, gainY, accelY, dt) {
    var targetY = refFeetY + hoverY + bobY * C.ENEMY_Y_RISE_SCALE;
    var desiredVy = (targetY - e.y) * (gainY * C.ENEMY_Y_SPEED_SCALE);
    e.vy += (desiredVy - e.vy) * Math.min(1, accelY * C.ENEMY_Y_SPEED_SCALE * dt);
  }

  F.updateSimulation = function(dt) {
    S.runTime += dt;
    var coop = F.isCoopActive();
    var coopHost = coop && M.isHost();
    var ura = F.isUraActive();

    if (coop) {
      M.updateRemote(dt);
      if (D.coopPlayersPill && D.hudCoopInfo) {
        F.setClassCached('coopShow', D.coopPlayersPill, 'hidden', false);
        F.setTextCached('coopInfo', D.hudCoopInfo, M.getMySlot() + 'P' + (S.localAlive ? '' : ' [GHOST]') + ' / ' + M.getConnectedCount() + '人');
      }
      if (!S.localAlive && !M.hasAliveTeammate()) {
        M.sendGameOver(false, F.serializeCoopStats());
        F.finishGame(false);
        return;
      }
    } else if (D.coopPlayersPill) {
      F.setClassCached('coopShow', D.coopPlayersPill, 'hidden', true);
    }

    if (S.waveBannerTimer > 0) {
      S.waveBannerTimer -= dt;
      if (S.waveBannerTimer <= 0) D.waveBanner.classList.add('hidden');
    }
    if (S.hitmarkerTimer > 0) S.hitmarkerTimer -= dt;
    if (S.mouseLeft || S.padFireHeld) {
      S.crosshairAmmoTimer = 0.75;
    } else if (S.crosshairAmmoTimer > 0) {
      S.crosshairAmmoTimer = Math.max(0, S.crosshairAmmoTimer - dt);
    }
    if (S.flashTimer > 0) {
      S.flashTimer -= dt;
      if (S.flashTimer <= 0) D.screenFlash.className = 'screen-flash';
    }
    if (S.comboTimer > 0) {
      S.comboTimer -= dt;
      if (S.comboTimer <= 0) S.combo = 1.0;
    }

    // Cooldowns & timers
    if (S.player.fireCooldown > 0) S.player.fireCooldown -= dt;
    if (S.player.plasmaCooldown > 0) S.player.plasmaCooldown = Math.max(0, S.player.plasmaCooldown - dt);
    if (S.player.grappleCooldown > 0) S.player.grappleCooldown = Math.max(0, S.player.grappleCooldown - dt);
    if (S.player.healCooldown > 0) S.player.healCooldown = Math.max(0, S.player.healCooldown - dt);
    if (S.player.hurtInvuln > 0) S.player.hurtInvuln -= dt;
    if (S.player.hazardCooldown > 0) S.player.hazardCooldown -= dt;

    // 0.5s hold-to-heal (F key or Gamepad RB/R1, Y/Triangle, D-Pad Up)
    if (S.localAlive && (S.keys.KeyF || S.padHealHeld) && S.player.healCooldown <= 0 && S.player.energy >= 25 && S.player.hp < S.player.maxHp) {
      S.player.healHoldTimer += dt;
      if (S.player.healHoldTimer >= C.HEAL_HOLD_TIME) {
        S.player.healHoldTimer = 0;
        F.triggerHeal();
      }
    } else {
      S.player.healHoldTimer = 0;
    }
    S.player.rightRecoil = Math.max(0, S.player.rightRecoil - dt * 7.5);
    S.player.leftRecoil = Math.max(0, S.player.leftRecoil - dt * 5.0);

    if (S.localAlive && S.player.reloadTimer > 0) {
      S.player.reloadTimer -= dt;
      if (S.player.reloadTimer <= 0) {
        S.player.reloadTimer = 0;
        S.player.ammo = S.player.maxAmmo;
      }
    }

    // Continuous fire on LMB or RT/R2 hold
    if (S.localAlive && (S.mouseLeft || S.padFireHeld) && S.player.fireCooldown <= 0) {
      F.firePulseRifle();
    }

    // Update moving lifts before player movement/collision (deterministic runTime in Co-op)
    W.update(coop ? S.runTime : S.totalTime, dt, S.localAlive ? S.player : null, C.PLAYER_RADIUS, C.PLAYER_HEIGHT);

    // Movement input (Keyboard WASD + Gamepad Left Stick combined)
    var kbX = (S.keys.KeyD ? 1 : 0) - (S.keys.KeyA ? 1 : 0);
    var kbZ = (S.keys.KeyS ? 1 : 0) - (S.keys.KeyW ? 1 : 0);
    if (kbX !== 0 && kbZ !== 0) {
      var kbLen = Math.hypot(kbX, kbZ);
      kbX /= kbLen;
      kbZ /= kbLen;
    }
    var mx = kbX + S.padMoveX;
    var mz = kbZ + S.padMoveZ;
    var moveMag = Math.hypot(mx, mz);
    var hasMove = moveMag > 0.01;

    F.getForwardVec(S.player.yaw, S.player.pitch, P.tmpFwd);

    if (coop && !S.localAlive) {
      // Ghost Mode: zero-gravity, zero-collision free flight clamped to stage perimeter bounds
      S.player.canGrapple = false;
      S.player.grappleActive = false;
      S.player.fov += (80.0 - S.player.fov) * Math.min(1, dt * 10);

      var gUp = (S.keys.Space || S.keys.KeyE || S.padGhostUp ? 1 : 0) - (S.keys.ShiftLeft || S.keys.ShiftRight || S.keys.ControlLeft || S.keys.ControlRight || S.keys.KeyC || S.padGhostDown ? 1 : 0);
      var cyG = Math.cos(S.player.yaw), syG = Math.sin(S.player.yaw);
      var gWishX = (-mz * P.tmpFwd[0]) + (mx * cyG);
      var gWishY = (-mz * P.tmpFwd[1]) + gUp;
      var gWishZ = (-mz * P.tmpFwd[2]) + (-mx * syG);
      var gLen = Math.hypot(gWishX, gWishY, gWishZ);
      if (gLen > 0.01) {
        if (gLen > 1.0) {
          gWishX /= gLen; gWishY /= gLen; gWishZ /= gLen;
        }
        var gBlend = Math.min(1, 14.0 * dt);
        S.player.vx += (gWishX * C.GHOST_SPEED - S.player.vx) * gBlend;
        S.player.vy += (gWishY * C.GHOST_SPEED - S.player.vy) * gBlend;
        S.player.vz += (gWishZ * C.GHOST_SPEED - S.player.vz) * gBlend;
      } else {
        var gDamp = Math.max(0, 1 - 10.0 * dt);
        S.player.vx *= gDamp;
        S.player.vy *= gDamp;
        S.player.vz *= gDamp;
      }
      S.player.x += S.player.vx * dt;
      S.player.y += S.player.vy * dt;
      S.player.z += S.player.vz * dt;
      S.player.grounded = false;
      W.clampGhostToBounds(S.player, C.PLAYER_RADIUS, C.PLAYER_HEIGHT);
    } else {
      // Grapple range check for crosshair indicator
      var aimHit = W.raycastStatic(
        S.player.x, S.player.y + C.EYE_HEIGHT, S.player.z,
        P.tmpFwd[0], P.tmpFwd[1], P.tmpFwd[2],
        C.GRAPPLE_RANGE
      );
      S.player.canGrapple = aimHit.hit && S.player.grappleCooldown <= 0;

      var targetFov = S.player.grappleActive ? 83.5 : 76.0;
      S.player.fov += (targetFov - S.player.fov) * Math.min(1, dt * 10);

      if (S.player.grappleActive) {
        S.player.grappleTimer -= dt;
        var gdx = S.player.gx - S.player.x;
        var gdy = S.player.gy - (S.player.y + C.PLAYER_HEIGHT * 0.55);
        var gdz = S.player.gz - S.player.z;
        var gdist = Math.hypot(gdx, gdy, gdz);
        if (gdist < 2.6 || S.player.grappleTimer <= 0) {
          S.player.grappleActive = false;
          S.player.vy = Math.max(S.player.vy, 6.5);
        } else {
          var pullSpeed = 30.0;
          S.player.vx = (gdx / gdist) * pullSpeed;
          S.player.vy = (gdy / gdist) * pullSpeed;
          S.player.vz = (gdz / gdist) * pullSpeed;
        }
      } else {
        var wishX = 0, wishZ = 0;
        if (hasMove) {
          var clampedMag = Math.min(1.0, moveMag);
          var normX = mx / moveMag;
          var normZ = mz / moveMag;
          var cy = Math.cos(S.player.yaw), sy = Math.sin(S.player.yaw);
          wishX = (normX * cy + normZ * sy) * clampedMag;
          wishZ = (-normX * sy + normZ * cy) * clampedMag;
        }
        var maxSpd = S.playerWalkSpeed;
        var accel = S.player.grounded ? 16.0 : 5.5;
        if (hasMove) {
          S.player.vx += (wishX * maxSpd - S.player.vx) * Math.min(1, accel * dt);
          S.player.vz += (wishZ * maxSpd - S.player.vz) * Math.min(1, accel * dt);
        } else if (S.player.grounded) {
          var damp = Math.max(0, 1 - 12.0 * dt);
          S.player.vx *= damp;
          S.player.vz *= damp;
        } else {
          var airDamp = Math.max(0, 1 - 0.8 * dt);
          S.player.vx *= airDamp;
          S.player.vz *= airDamp;
        }
        S.player.vy -= C.GRAVITY * dt;
      }

      var prevGrounded = S.player.grounded;
      var hitPad = W.resolvePlayer(S.player, dt, C.PLAYER_RADIUS, C.PLAYER_HEIGHT);

      // Constant-damage Magma Pillar hazard check (Volcano Seum)
      var haz = W.checkHazardHit(S.player.x, S.player.y, S.player.z, C.PLAYER_RADIUS, C.PLAYER_HEIGHT);
      if (haz) {
        F.hurtPlayerConstant(haz.damage, S.player.x - haz.cx, S.player.z - haz.cz);
        if (S.gameState !== 'PLAYING' && !coop) return;
      }

      if (S.player.grounded) {
        S.player.coyoteTimer = C.COYOTE_MAX;
        S.player.jumpsLeft = 2;
        if (!prevGrounded) {
          A.step();
        }
        if (hasMove) {
          S.player.bobPhase += dt * 10.0;
          S.player.stepTimer -= dt;
          if (S.player.stepTimer <= 0) {
            A.step();
            S.player.stepTimer = 0.36;
          }
        }
      } else {
        S.player.coyoteTimer = Math.max(0, S.player.coyoteTimer - dt);
      }

      if (hitPad) {
        S.player.vy = hitPad.boostY;
        S.player.grounded = false;
        S.player.jumpsLeft = 2;
        S.player.grappleActive = false;
        F.spawnBurst(hitPad.x, hitPad.y + 0.3, hitPad.z, 12, 6, 0.25, 0.35, 0.2, 0.95, 1.0, 2);
        A.jumpPad();
      }

      // Falling below arena triggers immediate Game Over (or Ghost Mode in Co-op if teammate alive)
      if (S.localAlive && S.player.y < -26) {
        S.player.hp = 0;
        S.player.grappleActive = false;
        F.triggerFlash('damage');
        A.hurt();
        F.handleLocalDown();
        if (!coop || S.gameState === 'RESULT') return;
      }
    }

    // Crystals pickup & respawn
    for (var c = 0; c < P.crystals.length; c++) {
      var cr = P.crystals[c];
      if (!cr.active) {
        cr.respawnTimer -= dt;
        if (cr.respawnTimer <= 0) cr.active = true;
        continue;
      }
      if (!S.localAlive) continue;
      var cdx = cr.x - S.player.x;
      var cdy = cr.y - (S.player.y + C.PLAYER_HEIGHT * 0.5);
      var cdz = cr.z - S.player.z;
      if (cdx * cdx + cdz * cdz < 3.6 && Math.abs(cdy) < 2.1) {
        cr.active = false;
        cr.respawnTimer = 18.0;
        S.player.energy = Math.min(S.player.maxEnergy, S.player.energy + 30);
        var crysPts = Math.round(100 * S.combo);
        if (coop) {
          var myCrysSlot = M.getMySlot();
          if (myCrysSlot >= 1 && myCrysSlot <= 4) {
            S.coopStats[myCrysSlot].score += crysPts;
            S.score = S.coopStats[myCrysSlot].score;
          }
        } else {
          S.score += crysPts;
        }
        S.combo = Math.min(5.0, S.combo + 0.15);
        S.comboTimer = 5.0;
        F.spawnBurst(cr.x, cr.y, cr.z, 10, 5.5, 0.22, 0.35, 0.3, 1.0, 0.65, 2);
        A.pickup();
        if (coop) M.sendCrystalPicked(c);
      }
    }

    // Update Player Projectiles
    for (var i = 0; i < C.MAX_P_PROJ; i++) {
      var pp = P.pProj[i];
      if (!pp.active) continue;
      pp.life -= dt;
      if (pp.life <= 0) {
        if (pp.kind === 1) F.detonatePlasma(pp.x, pp.y, pp.z);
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
      for (var k = 0; k < C.MAX_ENEMIES; k++) {
        var e = P.enemies[k];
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
          F.detonatePlasma(nx, ny, nz);
        } else {
          if (coop && !coopHost) {
            var hitIdx = P.enemies.indexOf(hitEnemy);
            hitEnemy.hitFlash = 0.14;
            S.hitmarkerTimer = 0.12;
            A.hit(F.distToPlayer(hitEnemy.x, hitEnemy.y, hitEnemy.z));
            if (hitIdx >= 0) M.sendEnemyHit(hitIdx, S.playerPulseDamage, 0, 0, 0);
          } else {
            F.damageEnemy(hitEnemy, S.playerPulseDamage);
          }
          F.spawnBurst(nx, ny, nz, 5, 5, 0.16, 0.22, 0.3, 0.95, 1.0, 4);
        }
        pp.active = false;
        continue;
      }

      if (W.pointInsideAnyBox(nx, ny, nz, hitRad * 0.5)) {
        if (pp.kind === 1) {
          F.detonatePlasma(pp.x, pp.y, pp.z);
        } else {
          F.spawnBurst(pp.x, pp.y, pp.z, 4, 4, 0.14, 0.18, 0.3, 0.9, 1.0, 4);
        }
        pp.active = false;
        continue;
      }

      pp.x = nx; pp.y = ny; pp.z = nz;
    }

    // Update Enemies (Host-authoritative in Co-op; non-host smoothly interpolates Host snapshots)
    var activeEnemyCount = 0;
    for (k = 0; k < C.MAX_ENEMIES; k++) {
      e = P.enemies[k];
      if (!e.active) continue;
      if (e.type !== EID.TARGET_DUMMY) activeEnemyCount++;

      if (e.hitFlash > 0) e.hitFlash -= dt;
      e.phase += dt * 2.2;

      if (e.type === EID.TARGET_DUMMY) {
        // Stationary [D00] practice target dummy
        continue;
      }

      if (coop && !coopHost) {
        var st = P.coopSnapTargets[k];
        if (st && st.active) {
          var eBlend = Math.min(1, 1 - Math.exp(-14 * dt));
          e.x += (st.tx - e.x) * eBlend;
          e.y += (st.ty - e.y) * eBlend;
          e.z += (st.tz - e.z) * eBlend;
        }
        if (S.localAlive && (e.type === EID.CHARGER_CUBE || e.type === EID.CANOPY_STALKER)) {
          var mRad = e.type === EID.CANOPY_STALKER ? 0.95 : 0.85;
          if (Math.hypot(S.player.x - e.x, (S.player.y + 1.2) - e.y, S.player.z - e.z) < e.radius + mRad) {
            F.hurtPlayer(e.type === EID.CANOPY_STALKER ? Math.round(21 * (S.currentArenaMap === 'forest' ? 1.22 : 1.0)) : 16);
          }
        }
        continue;
      }

      var tgtX = S.player.x;
      var tgtY = S.player.y + C.EYE_HEIGHT * 0.76;
      var tgtZ = S.player.z;
      var tgtFeetY = S.player.y;
      if (coop) {
        var nearest = M.findNearestAlivePlayer(e.x, e.y, e.z, S.player, S.localAlive, C.EYE_HEIGHT);
        if (!nearest.found) {
          e.vx *= Math.max(0, 1 - 4 * dt);
          e.vy *= Math.max(0, 1 - 4 * dt);
          e.vz *= Math.max(0, 1 - 4 * dt);
          continue;
        }
        tgtX = nearest.x;
        tgtY = nearest.y;
        tgtZ = nearest.z;
        tgtFeetY = tgtY - C.EYE_HEIGHT * 0.76;
      }
      var dx = tgtX - e.x;
      var dy = tgtY - e.y;
      var dz = tgtZ - e.z;
      var dist = Math.hypot(dx, dy, dz) || 1;
      var dirX = dx / dist, dirY = dy / dist, dirZ = dz / dist;
      var refFeetY = W.spawnPoint.y + (tgtFeetY - W.spawnPoint.y) * C.ENEMY_Y_RISE_SCALE;

      if (e.type === EID.SCOUT_DRONE) { // [E01] Scout Drone: strafe & shoot
        var desiredDist = 16.0;
        var radial = dist > desiredDist + 3 ? 6.5 : (dist < desiredDist - 3 ? -5.0 : 0);
        var strafe = Math.sin(e.phase * 0.7) * 5.2;
        var txv = dirX * radial - dirZ * strafe;
        var tzv = dirZ * radial + dirX * strafe;
        e.vx += (txv - e.vx) * Math.min(1, 4 * dt);
        applyEnemyVertical(e, refFeetY, 4.2, Math.sin(e.phase) * 1.1, 2.2, 4.0, dt);
        e.vz += (tzv - e.vz) * Math.min(1, 4 * dt);
      } else if (e.type === EID.CHARGER_CUBE) { // [E02] Charger Cube: aggressive rush
        var rushSpd = 9.2;
        e.vx += (dirX * rushSpd - e.vx) * Math.min(1, 3.5 * dt);
        e.vz += (dirZ * rushSpd - e.vz) * Math.min(1, 3.5 * dt);
        applyEnemyVertical(e, refFeetY, 2.0, 0, 2.5, 4.0, dt);
        if (S.localAlive && Math.hypot(S.player.x - e.x, (S.player.y + 1.2) - e.y, S.player.z - e.z) < e.radius + 0.85) {
          F.hurtPlayer(16);
          e.vx = -dirX * 10;
          e.vz = -dirZ * 10;
        }
      } else if (e.type === EID.SNIPER_SENTINEL) { // [E03] Sniper Sentinel: high-altitude hover
        var hoverDist = 28.0;
        var sRad = dist > hoverDist + 4 ? 4.0 : (dist < hoverDist - 4 ? -4.0 : 0);
        e.vx += (dirX * sRad - e.vx) * Math.min(1, 2.5 * dt);
        e.vz += (dirZ * sRad - e.vz) * Math.min(1, 2.5 * dt);
        applyEnemyVertical(e, refFeetY, 8.5, Math.sin(e.phase) * 1.0, 2.0, 3.0, dt);
      } else if (e.type === EID.OVERLORD_CORE) { // [B01] Overlord Core Boss
        var bDist = 20.0;
        var bRad = dist > bDist + 4 ? 4.5 : (dist < bDist - 4 ? -3.5 : 0);
        var bStrafe = Math.cos(e.phase * 0.45) * 4.5;
        e.vx += ((dirX * bRad - dirZ * bStrafe) - e.vx) * Math.min(1, 2.2 * dt);
        e.vz += ((dirZ * bRad + dirX * bStrafe) - e.vz) * Math.min(1, 2.2 * dt);
        applyEnemyVertical(e, refFeetY, 7.5, Math.sin(e.phase * 0.8) * 1.6, 2.0, 2.5, dt);
      } else if (e.type === EID.THORN_WEAVER) { // [E04] Thorn Weaver (agile weave & hop)
        var twDist = 14.5;
        var twRad = dist > twDist + 3 ? 7.2 : (dist < twDist - 3 ? -5.5 : 0);
        var twStrafe = Math.sin(e.phase * 1.45) * 7.8;
        e.vx += ((dirX * twRad - dirZ * twStrafe) - e.vx) * Math.min(1, 4.8 * dt);
        e.vz += ((dirZ * twRad + dirX * twStrafe) - e.vz) * Math.min(1, 4.8 * dt);
        applyEnemyVertical(e, refFeetY, 3.6, Math.abs(Math.sin(e.phase * 1.6)) * 2.6, 2.8, 4.5, dt);
      } else if (e.type === EID.MAGMA_LASER_STRIKER) { // [E06] Magma Laser Striker (mid-high circle)
        var mbDist = 21.0;
        var mbRad = dist > mbDist + 4 ? 4.8 : (dist < mbDist - 4 ? -3.8 : 0);
        var mbStrafe = Math.cos(e.phase * 0.7) * 5.8;
        e.vx += ((dirX * mbRad - dirZ * mbStrafe) - e.vx) * Math.min(1, 2.8 * dt);
        e.vz += ((dirZ * mbRad + dirX * mbStrafe) - e.vz) * Math.min(1, 2.8 * dt);
        applyEnemyVertical(e, refFeetY, 7.6, Math.sin(e.phase * 0.9) * 1.4, 2.2, 2.8, dt);
      } else if (e.type === EID.SYLVAN_WARDEN) { // [B02] Sylvan Warden Boss
        var swDist = 19.0;
        var swRad = dist > swDist + 4 ? 4.8 : (dist < swDist - 4 ? -3.5 : 0);
        var swStrafe = Math.sin(e.phase * 0.55) * 5.6;
        e.vx += ((dirX * swRad - dirZ * swStrafe) - e.vx) * Math.min(1, 2.5 * dt);
        e.vz += ((dirZ * swRad + dirX * swStrafe) - e.vz) * Math.min(1, 2.5 * dt);
        applyEnemyVertical(e, refFeetY, 7.2, Math.sin(e.phase * 1.1) * 2.0, 2.2, 2.6, dt);
      } else if (e.type === EID.CANOPY_STALKER) { // [E05] Canopy Stalker (fast zig-zag bound & pounce)
        var csSpd = 11.2;
        var csZig = Math.sin(e.phase * 2.4) * 6.8;
        e.vx += ((dirX * csSpd - dirZ * csZig) - e.vx) * Math.min(1, 5.2 * dt);
        e.vz += ((dirZ * csSpd + dirX * csZig) - e.vz) * Math.min(1, 5.2 * dt);
        applyEnemyVertical(e, refFeetY, 2.4, Math.abs(Math.sin(e.phase * 2.1)) * 2.8, 3.4, 5.0, dt);
        if (S.localAlive && Math.hypot(S.player.x - e.x, (S.player.y + 1.2) - e.y, S.player.z - e.z) < e.radius + 0.95) {
          F.hurtPlayer(Math.round(21 * (S.currentArenaMap === 'forest' ? 1.22 : 1.0)));
          e.vx = -dirX * 11;
          e.vz = -dirZ * 11;
        }
      } else if (e.type === EID.IGNIS_COLOSSUS) { // [B03] Ignis Colossus Boss
        var icDist = 22.0;
        var icRad = dist > icDist + 4 ? 5.2 : (dist < icDist - 4 ? -3.6 : 0);
        var icStrafe = Math.cos(e.phase * 0.48) * 5.8;
        e.vx += ((dirX * icRad - dirZ * icStrafe) - e.vx) * Math.min(1, 2.4 * dt);
        e.vz += ((dirZ * icRad + dirX * icStrafe) - e.vz) * Math.min(1, 2.4 * dt);
        applyEnemyVertical(e, refFeetY, 8.8, Math.sin(e.phase * 0.7) * 1.8, 2.0, 2.5, dt);
      } else if (e.type === EID.SOLAR_SCARAB) { // [E07] Solar Scarab (sweeping golden hover)
        var scDist = 18.0;
        var scRad = dist > scDist + 3 ? 6.5 : (dist < scDist - 3 ? -4.5 : 0);
        var scStrafe = Math.sin(e.phase * 1.25) * 6.8;
        e.vx += ((dirX * scRad - dirZ * scStrafe) - e.vx) * Math.min(1, 3.8 * dt);
        e.vz += ((dirZ * scRad + dirX * scStrafe) - e.vz) * Math.min(1, 3.8 * dt);
        applyEnemyVertical(e, refFeetY, 6.0, Math.sin(e.phase * 1.5) * 1.6, 2.4, 3.4, dt);
      } else if (e.type === EID.PHARAOH_RA_CORE) { // [B04] Pharaoh Ra-Core Boss
        var raDist = 21.0;
        var raRad = dist > raDist + 4 ? 5.0 : (dist < raDist - 4 ? -3.6 : 0);
        var raStrafe = Math.sin(e.phase * 0.62) * 6.4;
        e.vx += ((dirX * raRad - dirZ * raStrafe) - e.vx) * Math.min(1, 2.5 * dt);
        e.vz += ((dirZ * raRad + dirX * raStrafe) - e.vz) * Math.min(1, 2.5 * dt);
        applyEnemyVertical(e, refFeetY, 9.2, Math.sin(e.phase * 0.9) * 1.8, 2.2, 2.6, dt);
      } else if (e.type === EID.SPORE_DRIFTER) { // [E08] Spore Drifter (drifting bounce)
        var sdDist = 16.5;
        var sdRad = dist > sdDist + 3 ? 5.8 : (dist < sdDist - 3 ? -4.2 : 0);
        var sdStrafe = Math.cos(e.phase * 1.1) * 6.2;
        e.vx += ((dirX * sdRad - dirZ * sdStrafe) - e.vx) * Math.min(1, 3.4 * dt);
        e.vz += ((dirZ * sdRad + dirX * sdStrafe) - e.vz) * Math.min(1, 3.4 * dt);
        applyEnemyVertical(e, refFeetY, 5.4, Math.abs(Math.sin(e.phase * 1.3)) * 3.0, 2.4, 3.2, dt);
      } else if (e.type === EID.MYCELIA_SOVEREIGN) { // [B05] Mycelia Sovereign Boss
        var msDist = 20.5;
        var msRad = dist > msDist + 4 ? 5.4 : (dist < msDist - 4 ? -3.8 : 0);
        var msStrafe = Math.cos(e.phase * 0.58) * 6.8;
        e.vx += ((dirX * msRad - dirZ * msStrafe) - e.vx) * Math.min(1, 2.6 * dt);
        e.vz += ((dirZ * msRad + dirX * msStrafe) - e.vz) * Math.min(1, 2.6 * dt);
        applyEnemyVertical(e, refFeetY, 8.6, Math.sin(e.phase * 1.1) * 2.2, 2.3, 2.7, dt);
      } else if (e.type === EID.ABYSS_ARCHON) { // [B06] Abyss Archon Final Boss (Phase 2 speeds up 1.55x!)
        var p2 = e.enraged;
        var aaDist = p2 ? 17.0 : 21.5;
        var aaRad = dist > aaDist + 3 ? (p2 ? 9.5 : 5.6) : (dist < aaDist - 3 ? (p2 ? -6.0 : -3.8) : 0);
        var aaStrafe = Math.sin(e.phase * (p2 ? 1.28 : 0.65)) * (p2 ? 11.2 : 6.5);
        var aaAccel = p2 ? 4.2 : 2.6;
        e.vx += ((dirX * aaRad - dirZ * aaStrafe) - e.vx) * Math.min(1, aaAccel * dt);
        e.vz += ((dirZ * aaRad + dirX * aaStrafe) - e.vz) * Math.min(1, aaAccel * dt);
        applyEnemyVertical(e, refFeetY, p2 ? 8.2 : 9.4, Math.sin(e.phase * (p2 ? 1.7 : 0.9)) * 2.4, p2 ? 3.2 : 2.2, aaAccel, dt);
      }

      var eMoveDt = ura ? dt * C.URA_MOVE_MULT : dt;
      e.x += e.vx * eMoveDt;
      e.y += e.vy * eMoveDt;
      e.z += e.vz * eMoveDt;
      if (e.y < -4) e.y = -4;

      // Enemy Firing
      e.fireTimer -= (ura ? dt * C.URA_FIRE_RATE_MULT : dt);
      if (e.type === EID.SNIPER_SENTINEL && e.fireTimer < 0.7 && e.fireTimer > 0) {
        e.chargeTime = 1.0 - e.fireTimer / 0.7;
      } else if ((e.type === EID.MAGMA_LASER_STRIKER || e.type === EID.SOLAR_SCARAB) && e.fireTimer < 0.45 && e.fireTimer > 0) {
        e.chargeTime = 1.0 - e.fireTimer / 0.45;
      } else {
        e.chargeTime = 0;
      }

      if (e.fireTimer <= 0 && dist < 80) {
        var stageDmgMult = S.currentArenaMap === 'abyss'
          ? 1.42
          : (S.currentArenaMap === 'fungus'
            ? 1.35
            : (S.currentArenaMap === 'pyramid'
              ? 1.30
              : (S.currentArenaMap === 'volcano' ? 1.25 : (S.currentArenaMap === 'forest' ? 1.22 : 1.0))));
        if (e.type === EID.SCOUT_DRONE) { // [E01]
          e.fireTimer = (S.currentArenaMap === 'forest' ? 1.75 : 2.0) + Math.random() * 0.9;
          F.spawnEnemyBolt(e.x, e.y, e.z, dirX, dirY, dirZ, 22, Math.round(10 * stageDmgMult), 0.34);
        } else if (e.type === EID.CHARGER_CUBE) { // [E02]
          e.fireTimer = 2.4;
        } else if (e.type === EID.SNIPER_SENTINEL) { // [E03]
          e.fireTimer = 3.0 + Math.random() * 0.8;
          F.spawnEnemyBolt(e.x, e.y, e.z, dirX, dirY, dirZ, 36, Math.round(16 * stageDmgMult), 0.42);
        } else if (e.type === EID.OVERLORD_CORE) { // [B01]
          e.fireTimer = S.currentArenaMap === 'volcano' ? 1.32 : 1.45;
          // Boss fires 5-bolt spread fan
          for (var bIdx = -2; bIdx <= 2; bIdx++) {
            var spread = bIdx * 0.14;
            var csA = Math.cos(spread), snA = Math.sin(spread);
            var rx = dirX * csA - dirZ * snA;
            var rz = dirX * snA + dirZ * csA;
            F.spawnEnemyBolt(e.x, e.y, e.z, rx, dirY, rz, 23, Math.round(14 * stageDmgMult), 0.46);
          }
        } else if (e.type === EID.THORN_WEAVER) { // [E04] Thorn Weaver: 3-way horizontal emerald thorn burst
          e.fireTimer = 1.65 + Math.random() * 0.65;
          for (var twIdx = -1; twIdx <= 1; twIdx++) {
            var twAng = twIdx * 0.18;
            var tCos = Math.cos(twAng), tSin = Math.sin(twAng);
            F.spawnEnemyBolt(e.x, e.y, e.z, dirX * tCos - dirZ * tSin, dirY, dirX * tSin + dirZ * tCos, 25, Math.round(15 * stageDmgMult), 0.36, 0.32, 1.0, 0.45);
          }
        } else if (e.type === EID.MAGMA_LASER_STRIKER) { // [E06] Magma Laser Striker: 8.5m collision-enabled 3D laser rod
          e.fireTimer = 1.95 + Math.random() * 0.65;
          F.spawnEnemyBolt(e.x, e.y, e.z, dirX, dirY, dirZ, 29, Math.round(25 * stageDmgMult), 0.24, 1.0, 0.34, 0.06, 8.5, 0, 0);
        } else if (e.type === EID.SYLVAN_WARDEN) { // [B02] Sylvan Warden Boss: knockback gale ring + gale-lance
          e.fireTimer = 0.88;
          var ringBurst = Math.floor(e.phase * 0.65) % 2 === 0;
          if (ringBurst) {
            for (var spIdx = 0; spIdx < 8; spIdx++) {
              var sAng = spIdx * (Math.PI * 0.25) + e.phase * 0.22;
              F.spawnEnemyBolt(e.x, e.y, e.z, Math.cos(sAng), dirY * 0.45, Math.sin(sAng), 22, Math.round(21 * stageDmgMult), 0.48, 0.28, 1.0, 0.46, 0, 27.75, 11.7);
            }
          } else {
            for (var lIdx = -1; lIdx <= 1; lIdx++) {
              var lAng = lIdx * 0.09;
              var lCos = Math.cos(lAng), lSin = Math.sin(lAng);
              F.spawnEnemyBolt(e.x, e.y, e.z, dirX * lCos - dirZ * lSin, dirY, dirX * lSin + dirZ * lCos, 30, Math.round(24 * stageDmgMult), 0.46, 0.58, 1.0, 0.32, 0, 36.0, 14.25);
            }
          }
        } else if (e.type === EID.CANOPY_STALKER) { // [E05] Canopy Stalker: twin rapid amber-green venom darts
          e.fireTimer = 1.55 + Math.random() * 0.55;
          for (var csIdx = -1; csIdx <= 1; csIdx += 2) {
            var csAng = csIdx * 0.07;
            var csCos = Math.cos(csAng), csSin = Math.sin(csAng);
            F.spawnEnemyBolt(e.x, e.y, e.z, dirX * csCos - dirZ * csSin, dirY, dirX * csSin + dirZ * csCos, 27, Math.round(15 * stageDmgMult), 0.32, 0.78, 0.96, 0.22);
          }
        } else if (e.type === EID.IGNIS_COLOSSUS) { // [B03] Ignis Colossus Boss: 3-pattern high-firepower cycle
          e.fireTimer = 1.25;
          var pat = Math.floor(e.phase * 0.55) % 3;
          if (pat === 0) {
            // 5-Way Giant 9.5m Magma Laser Rod Fan
            for (var lfIdx = -2; lfIdx <= 2; lfIdx++) {
              var lfAng = lfIdx * 0.16;
              var lfCos = Math.cos(lfAng), lfSin = Math.sin(lfAng);
              F.spawnEnemyBolt(e.x, e.y, e.z, dirX * lfCos - dirZ * lfSin, dirY, dirX * lfSin + dirZ * lfCos, 29, 24, 0.30, 1.0, 0.30, 0.05, 9.5, 14.0, 5.5);
            }
          } else if (pat === 1) {
            // 3-Bolt High-Velocity Piercing Laser Lance
            for (var plIdx = -1; plIdx <= 1; plIdx++) {
              var plAng = plIdx * 0.065;
              var plCos = Math.cos(plAng), plSin = Math.sin(plAng);
              F.spawnEnemyBolt(e.x, e.y, e.z, dirX * plCos - dirZ * plSin, dirY, dirX * plSin + dirZ * plCos, 35, 26, 0.28, 1.0, 0.54, 0.08, 10.5, 18.0, 7.0);
            }
          } else {
            // 10-Way Volcanic Eruption Nova + Twin Aimed Laser Rods
            for (var nvIdx = 0; nvIdx < 10; nvIdx++) {
              var nAng = nvIdx * (Math.PI * 0.2) + e.phase * 0.18;
              F.spawnEnemyBolt(e.x, e.y, e.z, Math.cos(nAng), dirY * 0.35, Math.sin(nAng), 22, 22, 0.48, 1.0, 0.42, 0.08, 0, 11.0, 4.5);
            }
            for (var tlIdx = -1; tlIdx <= 1; tlIdx += 2) {
              var tlAng = tlIdx * 0.08;
              var tlCos = Math.cos(tlAng), tlSin = Math.sin(tlAng);
              F.spawnEnemyBolt(e.x, e.y, e.z, dirX * tlCos - dirZ * tlSin, dirY, dirX * tlSin + dirZ * tlCos, 31, 22, 0.26, 1.0, 0.26, 0.04, 8.5, 13.0, 5.0);
            }
          }
        } else if (e.type === EID.SOLAR_SCARAB) { // [E07] Solar Scarab: twin golden laser rods + center sun orb
          e.fireTimer = 1.85 + Math.random() * 0.55;
          for (var ssIdx = -1; ssIdx <= 1; ssIdx += 2) {
            var ssAng = ssIdx * 0.11;
            var ssCos = Math.cos(ssAng), ssSin = Math.sin(ssAng);
            F.spawnEnemyBolt(e.x, e.y, e.z, dirX * ssCos - dirZ * ssSin, dirY, dirX * ssSin + dirZ * ssCos, 30, Math.round(18 * stageDmgMult), 0.24, 1.0, 0.84, 0.18, 7.2, 8.0, 3.0);
          }
          F.spawnEnemyBolt(e.x, e.y, e.z, dirX, dirY, dirZ, 26, Math.round(16 * stageDmgMult), 0.42, 1.0, 0.92, 0.34, 0, 0, 0);
        } else if (e.type === EID.PHARAOH_RA_CORE) { // [B04] Pharaoh Ra-Core Boss: solar fan / 12-way pyramid nova / sun spears
          e.fireTimer = 1.05;
          var raPat = Math.floor(e.phase * 0.62) % 3;
          if (raPat === 0) {
            for (var rfIdx = -2; rfIdx <= 2; rfIdx++) {
              var rfAng = rfIdx * 0.15;
              var rfCos = Math.cos(rfAng), rfSin = Math.sin(rfAng);
              F.spawnEnemyBolt(e.x, e.y, e.z, dirX * rfCos - dirZ * rfSin, dirY, dirX * rfSin + dirZ * rfCos, 31, Math.round(20 * stageDmgMult), 0.30, 1.0, 0.84, 0.14, 9.0, 16.0, 6.0);
            }
          } else if (raPat === 1) {
            for (var rnIdx = 0; rnIdx < 12; rnIdx++) {
              var rnAng = rnIdx * (Math.PI / 6) + e.phase * 0.24;
              F.spawnEnemyBolt(e.x, e.y, e.z, Math.cos(rnAng), dirY * 0.35, Math.sin(rnAng), 24, Math.round(18 * stageDmgMult), 0.48, 1.0, 0.78, 0.12, 0, 14.0, 5.5);
            }
          } else {
            for (var rsIdx = -1; rsIdx <= 1; rsIdx++) {
              var rsAng = rsIdx * 0.08;
              var rsCos = Math.cos(rsAng), rsSin = Math.sin(rsAng);
              F.spawnEnemyBolt(e.x, e.y, e.z, dirX * rsCos - dirZ * rsSin, dirY, dirX * rsSin + dirZ * rsCos, 37, Math.round(22 * stageDmgMult), 0.32, 1.0, 0.94, 0.38, 10.5, 20.0, 7.5);
            }
          }
        } else if (e.type === EID.SPORE_DRIFTER) { // [E08] Spore Drifter: 4-orb toxic silver-violet spore burst
          e.fireTimer = 1.65 + Math.random() * 0.55;
          for (var sdIdx = 0; sdIdx < 4; sdIdx++) {
            var sdAng = (sdIdx - 1.5) * 0.16;
            var sdCos = Math.cos(sdAng), sdSin = Math.sin(sdAng);
            F.spawnEnemyBolt(e.x, e.y, e.z, dirX * sdCos - dirZ * sdSin, dirY + (sdIdx % 2 === 0 ? 0.04 : -0.04), dirX * sdSin + dirZ * sdCos, 24, Math.round(17 * stageDmgMult), 0.42, 0.84, 0.78, 0.96, 0, 10.0, 4.0);
          }
        } else if (e.type === EID.MYCELIA_SOVEREIGN) { // [B05] Mycelia Sovereign Boss: spore ring / silver laser tendrils / venom spiral
          e.fireTimer = 0.96;
          var msPat = Math.floor(e.phase * 0.65) % 3;
          if (msPat === 0) {
            for (var mrIdx = 0; mrIdx < 12; mrIdx++) {
              var mrAng = mrIdx * (Math.PI / 6) + e.phase * 0.32;
              F.spawnEnemyBolt(e.x, e.y, e.z, Math.cos(mrAng), dirY * 0.4, Math.sin(mrAng), 23, Math.round(19 * stageDmgMult), 0.50, 0.82, 0.34, 1.0, 0, 18.0, 7.5);
            }
          } else if (msPat === 1) {
            for (var mtIdx = -2; mtIdx <= 2; mtIdx++) {
              if (mtIdx === 0) continue;
              var mtAng = mtIdx * 0.11;
              var mtCos = Math.cos(mtAng), mtSin = Math.sin(mtAng);
              F.spawnEnemyBolt(e.x, e.y, e.z, dirX * mtCos - dirZ * mtSin, dirY, dirX * mtSin + dirZ * mtCos, 33, Math.round(21 * stageDmgMult), 0.28, 0.86, 0.90, 0.98, 9.5, 16.0, 6.0);
            }
          } else {
            for (var mvIdx = 0; mvIdx < 8; mvIdx++) {
              var mvAng = mvIdx * (Math.PI * 0.25) - e.phase * 0.45;
              F.spawnEnemyBolt(e.x, e.y, e.z, Math.cos(mvAng), dirY * 0.2, Math.sin(mvAng), 27, Math.round(19 * stageDmgMult), 0.44, 0.72, 0.96, 0.88, 0, 15.0, 6.0);
            }
          }
        } else if (e.type === EID.ABYSS_ARCHON) { // [B06] Abyss Archon Final Boss (Dramatic Phase 2 upgrade at <= 50% HP!)
          var p2Fire = e.enraged;
          e.fireTimer = p2Fire ? 0.66 : 0.96;
          var aaPat = Math.floor(e.phase * (p2Fire ? 0.95 : 0.6)) % 3;
          if (aaPat === 0) {
            var span = p2Fire ? 3 : 2;
            for (var afIdx = -span; afIdx <= span; afIdx++) {
              var afAng = afIdx * (p2Fire ? 0.13 : 0.16);
              var afCos = Math.cos(afAng), afSin = Math.sin(afAng);
              F.spawnEnemyBolt(
                e.x, e.y, e.z,
                dirX * afCos - dirZ * afSin, dirY, dirX * afSin + dirZ * afCos,
                p2Fire ? 35 : 30,
                p2Fire ? 26 : 22,
                p2Fire ? 0.30 : 0.28,
                p2Fire ? 1.0 : 0.78, p2Fire ? 0.22 : 0.34, 1.0,
                p2Fire ? 11.0 : 9.2,
                p2Fire ? 20.0 : 14.0,
                p2Fire ? 8.0 : 5.5
              );
            }
          } else if (aaPat === 1) {
            var ringN = p2Fire ? 16 : 10;
            for (var arIdx = 0; arIdx < ringN; arIdx++) {
              var arAng = arIdx * ((Math.PI * 2) / ringN) + e.phase * (p2Fire ? 0.42 : 0.22);
              F.spawnEnemyBolt(
                e.x, e.y, e.z,
                Math.cos(arAng), dirY * 0.32, Math.sin(arAng),
                p2Fire ? 26 : 22,
                p2Fire ? 23 : 20,
                p2Fire ? 0.50 : 0.46,
                p2Fire ? 0.98 : 0.74, p2Fire ? 0.18 : 0.30, 1.0,
                0,
                p2Fire ? 18.0 : 12.0,
                p2Fire ? 7.0 : 4.5
              );
            }
            if (p2Fire) {
              for (var apIdx = -1; apIdx <= 1; apIdx++) {
                var apAng = apIdx * 0.08;
                var apCos = Math.cos(apAng), apSin = Math.sin(apAng);
                F.spawnEnemyBolt(e.x, e.y, e.z, dirX * apCos - dirZ * apSin, dirY, dirX * apSin + dirZ * apCos, 39, 27, 0.30, 1.0, 0.45, 0.96, 11.5, 22.0, 8.5);
              }
            }
          } else {
            // Crosshair Eclipse Laser Cage
            var cageN = p2Fire ? 4 : 2;
            for (var acIdx = 0; acIdx < cageN; acIdx++) {
              var acAng = (acIdx - (cageN - 1) * 0.5) * 0.11;
              var acCos = Math.cos(acAng), acSin = Math.sin(acAng);
              F.spawnEnemyBolt(e.x, e.y, e.z, dirX * acCos - dirZ * acSin, dirY + 0.06, dirX * acSin + dirZ * acCos, p2Fire ? 34 : 30, p2Fire ? 25 : 21, 0.28, 0.90, 0.26, 1.0, 10.5, 18.0, 7.0);
              if (p2Fire) {
                F.spawnEnemyBolt(e.x, e.y, e.z, dirX * acCos - dirZ * acSin, dirY - 0.08, dirX * acSin + dirZ * acCos, 32, 23, 0.26, 0.68, 0.22, 1.0, 9.5, 16.0, 6.0);
              }
            }
          }
        }
      }
    }

    // Update Enemy Projectiles
    for (i = 0; i < C.MAX_E_PROJ; i++) {
      var ep = P.eProj[i];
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
      if (S.localAlive) {
        if (ep.rodLen > 0) {
          var halfLen = ep.rodLen * 0.5;
          var ax = ep.x - ep.dx * halfLen, ay = ep.y - ep.dy * halfLen, az = ep.z - ep.dz * halfLen;
          var bx = ep.x + ep.dx * halfLen, by = ep.y + ep.dy * halfLen, bz = ep.z + ep.dz * halfLen;
          var hitRadRod = C.PLAYER_RADIUS + ep.scale * 0.55;
          var d2 = F.distSqSegmentToVerticalCapsule(ax, ay, az, bx, by, bz, S.player.x, S.player.y + 0.2, S.player.y + C.PLAYER_HEIGHT - 0.1, S.player.z);
          if (d2 <= hitRadRod * hitRadRod) hitPlayer = true;
        } else {
          var pdx2 = ep.x - S.player.x;
          var closestY = Math.max(S.player.y + 0.35, Math.min(S.player.y + C.PLAYER_HEIGHT - 0.15, ep.y));
          var pdy2 = ep.y - closestY;
          var pdz2 = ep.z - S.player.z;
          if (pdx2 * pdx2 + pdy2 * pdy2 + pdz2 * pdz2 < 0.45) hitPlayer = true;
        }
      }

      if (hitPlayer) {
        ep.active = false;
        if (ep.kb > 0) F.applyPlayerKnockback(ep.dx, ep.dz, ep.kb, ep.kbUp);
        F.hurtPlayer(ep.damage);
        continue;
      }

      if (W.pointInsideAnyBox(ep.x, ep.y, ep.z, 0.15)) {
        ep.active = false;
      }
    }

    // Wave progression in Arena Mode (Host-only when in Co-op)
    if (S.gameMode === 'arena' && (!coop || coopHost)) {
      if (activeEnemyCount === 0) {
        if (S.wave === 5) {
          if (S.waveClearTimer === 0) {
            A.waveClear();
            if (coop) {
              var metas = M.getPlayersMeta();
              for (var mi = 0; mi < metas.length; mi++) {
                var ms = metas[mi].slot;
                if (ms >= 1 && ms <= 4) S.coopStats[ms].score += 1000;
              }
              var myHostSlot = M.getMySlot();
              if (myHostSlot >= 1 && myHostSlot <= 4) {
                S.score = S.coopStats[myHostSlot].score;
              }
            } else {
              S.score += 1000;
            }
          }
          S.waveClearTimer += dt;
          if (S.waveClearTimer >= 1.4) {
            if (coop) M.sendGameOver(true, F.serializeCoopStats());
            F.finishGame(true);
            return;
          }
        } else {
          if (S.waveClearTimer === 0) {
            A.waveClear();
            D.waveBanner.textContent = 'WAVE ' + S.wave + ' CLEAR!';
            D.waveBanner.classList.remove('hidden');
            S.waveBannerTimer = 2.0;
            if (S.localAlive) S.player.hp = Math.min(S.player.maxHp, S.player.hp + 20);
            if (coop) M.sendWaveEvent('clear', S.wave, D.waveBanner.textContent);
          }
          S.waveClearTimer += dt;
          if (S.waveClearTimer >= 2.2) {
            S.waveClearTimer = 0;
            F.startWave(S.wave + 1);
          }
        }
      }
    }

    // Flush Co-op network packets
    if (coop) {
      var nowMs = Date.now();
      M.tickSendPlayerState(nowMs, S.player, S.localAlive);
      if (coopHost) {
        if (P.coopBoltBatch.length > 0) {
          M.sendEnemyBolts(P.coopBoltBatch);
          P.coopBoltBatch.length = 0;
        }
        M.tickSendEnemySnapshot(nowMs, S.wave, S.score, S.kills, P.enemies, C.MAX_ENEMIES, F.serializeCoopStats());
      }
    }

    // Update Particles
    for (i = 0; i < C.MAX_PARTICLES; i++) {
      var pt = P.particles[i];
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

    F.updateHud(activeEnemyCount);
  }

})();
