// SKY CORE — 3D Scene Rendering & Stage Previews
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

  F.renderFrame = function() {
    R.beginFrame();

    // Compute active camera transform
    var eyeBob = S.player.grounded ? Math.sin(S.player.bobPhase * 2) * 0.025 : 0;
    var camX = S.player.x;
    var camY = S.player.y + C.EYE_HEIGHT + eyeBob;
    var camZ = S.player.z;
    var camYaw = S.player.yaw;
    var camPitch = S.player.pitch;
    var camFov = S.player.fov;

    var cyCam = Math.cos(camYaw), syCam = Math.sin(camYaw);
    var cpCam = Math.cos(camPitch), spCam = Math.sin(camPitch);
    var camRightX = cyCam, camRightZ = -syCam;
    var towardCamX = syCam * cpCam;
    var towardCamY = -spCam;
    var towardCamZ = cyCam * cpCam;

    // 1. Static Sky Ruins
    W.pushRenderInstances(R);

    // 2. Energy Items (Emerald '+' Capsule + Golden Halo)
    for (var c = 0; c < P.crystals.length; c++) {
      var cr = P.crystals[c];
      if (!cr.active) continue;
      var bob = Math.sin(S.totalTime * 2.6 + cr.phase) * 0.22;
      var iy = cr.y + bob;
      var rot = S.totalTime * 1.8 + cr.phase;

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
    for (var k = 0; k < C.MAX_ENEMIES; k++) {
      var e = P.enemies[k];
      if (!e.active) continue;
      var flash = e.hitFlash > 0 ? 1.0 : 0.0;
      var lookX = S.player.x, lookY = S.player.y + C.EYE_HEIGHT * 0.76, lookZ = S.player.z;
      if (F.isCoopActive() && !S.localAlive) {
        var nearV = M.findNearestAlivePlayer(e.x, e.y, e.z, S.player, false, C.EYE_HEIGHT);
        if (nearV.found) { lookX = nearV.x; lookY = nearV.y; lookZ = nearV.z; }
      }
      var yaw = Math.atan2(lookX - e.x, lookZ - e.z);

      if (e.type === EID.SCOUT_DRONE) { // [E01] Scout Drone (Crimson Octahedron)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y, e.z,
          1.55, 1.55, 1.55,
          S.totalTime * 2.0 + e.phase, 0, 0,
          flash ? 1 : 0.98, flash ? 1 : 0.24, flash ? 1 : 0.36, 1.0,
          0.35 + flash * 0.65, 0, 0
        );
      } else if (e.type === EID.CHARGER_CUBE) { // [E02] Charger Cube (Fiery Red-Orange Armored Block)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          1.75, 1.75, 1.75,
          yaw, 0.25, 0,
          flash ? 1 : 1.0, flash ? 1 : 0.35, flash ? 1 : 0.10, 1.0,
          0.25 + flash * 0.75, 0.8, 0
        );
      } else if (e.type === EID.SNIPER_SENTINEL) { // [E03] Sniper Sentinel (Violet Prism)
        var ch = e.chargeTime;
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_PRISM,
          e.x, e.y, e.z,
          1.4, 2.7, 1.4,
          yaw + S.totalTime * (1.2 + ch * 4), 0, 0,
          flash ? 1 : 0.74 + ch * 0.26, flash ? 1 : 0.28 + ch * 0.5, flash ? 1 : 1.0, 1.0,
          0.45 + ch * 0.55 + flash * 0.5, 0, 0
        );
      } else if (e.type === EID.OVERLORD_CORE) { // [B01] Overlord Core Boss + 4 orbiting shards
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y, e.z,
          4.2, 4.2, 4.2,
          S.totalTime * 0.8, 0.2, 0,
          flash ? 1 : 0.95, flash ? 1 : 0.18, flash ? 1 : 0.72, 1.0,
          0.5 + flash * 0.5, 0, 0
        );
        for (var sh = 0; sh < 4; sh++) {
          var sa = S.totalTime * 2.1 + sh * (Math.PI * 0.5);
          R.pushInstance(
            R.PASS_OPAQUE, R.MESH_PRISM,
            e.x + Math.cos(sa) * 3.4, e.y + Math.sin(sa * 2) * 0.6, e.z + Math.sin(sa) * 3.4,
            0.8, 1.7, 0.8,
            -sa, 0, 0,
            0.3, 0.9, 1.0, 1.0,
            0.7, 0, 0
          );
        }
      } else if (e.type === EID.THORN_WEAVER) { // [E04] Thorn Weaver (Emerald prism core + spinning thorn blades)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_PRISM,
          e.x, e.y, e.z,
          1.3, 1.9, 1.3,
          yaw + S.totalTime * 2.6, 0, 0,
          flash ? 1 : 0.20, flash ? 1 : 0.92, flash ? 1 : 0.44, 1.0,
          0.40 + flash * 0.60, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          2.5, 0.24, 0.36,
          -S.totalTime * 4.2 + e.phase, 0, 0.22,
          flash ? 1 : 0.56, flash ? 1 : 1.0, flash ? 1 : 0.36, 1.0,
          0.60 + flash * 0.40, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          0.36, 0.24, 2.5,
          -S.totalTime * 4.2 + e.phase, 0, -0.22,
          flash ? 1 : 0.56, flash ? 1 : 1.0, flash ? 1 : 0.36, 1.0,
          0.60 + flash * 0.40, 0, 0
        );
      } else if (e.type === EID.MAGMA_LASER_STRIKER) { // [E06] Magma Laser Striker (Molten core + obsidian ring + charge-glow turret barrel)
        var ch6 = e.chargeTime;
        var aimYaw6 = Math.atan2(-(lookX - e.x), -(lookZ - e.z));
        var aimPitch6 = Math.atan2(lookY - e.y, Math.hypot(lookX - e.x, lookZ - e.z) || 0.001);
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y, e.z,
          1.9, 1.9, 1.9,
          S.totalTime * 1.9 + e.phase, S.totalTime * 1.2, 0,
          flash ? 1 : 1.0, flash ? 1 : 0.38 + ch6 * 0.45, flash ? 1 : 0.08 + ch6 * 0.25, 1.0,
          0.75 + ch6 * 0.25 + flash * 0.25, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          2.7, 0.34, 2.7,
          -S.totalTime * 1.6, 0.45, 0,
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
      } else if (e.type === EID.SYLVAN_WARDEN) { // [B02] Sylvan Warden Boss (Emerald-jade guardian + cross-wings + 6 orbiting crystals)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_PRISM,
          e.x, e.y, e.z,
          3.4, 5.2, 3.4,
          S.totalTime * 0.9, 0.12, 0,
          flash ? 1 : 0.18, flash ? 1 : 0.88, flash ? 1 : 0.42, 1.0,
          0.45 + flash * 0.55, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y + 0.4, e.z,
          6.2, 0.55, 1.0,
          -S.totalTime * 1.1, 0, 0.28,
          flash ? 1 : 0.42, flash ? 1 : 0.98, flash ? 1 : 0.52, 1.0,
          0.62, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y + 0.4, e.z,
          1.0, 0.55, 6.2,
          -S.totalTime * 1.1, 0, -0.28,
          flash ? 1 : 0.42, flash ? 1 : 0.98, flash ? 1 : 0.52, 1.0,
          0.62, 0, 0
        );
        for (var sw = 0; sw < 6; sw++) {
          var swa = S.totalTime * 2.0 + sw * (Math.PI / 3);
          R.pushInstance(
            R.PASS_OPAQUE, R.MESH_OCTA,
            e.x + Math.cos(swa) * 3.9, e.y + Math.sin(swa * 2.5) * 0.9, e.z + Math.sin(swa) * 3.9,
            0.9, 1.4, 0.9,
            -swa, 0, 0,
            0.78, 1.0, 0.36, 1.0,
            0.80, 0, 0
          );
        }
      } else if (e.type === EID.CANOPY_STALKER) { // [E05] Canopy Stalker (forward-tilted olive-emerald prism + flapping wings + amber head)
        var flap = Math.sin(S.totalTime * 14.0 + e.phase) * 0.55;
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
      } else if (e.type === EID.IGNIS_COLOSSUS) { // [B03] Ignis Colossus Boss (4.8m obsidian armor + molten heart + twin horns + halo + 6 emitters)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          4.8, 4.8, 4.8,
          S.totalTime * 0.55, 0.18, 0,
          flash ? 1 : 0.16, flash ? 1 : 0.06, flash ? 1 : 0.05, 1.0,
          0.20 + flash * 0.80, 0.7, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y, e.z,
          5.6, 5.6, 5.6,
          -S.totalTime * 1.1, 0.35, 0,
          flash ? 1 : 1.0, flash ? 1 : 0.42, flash ? 1 : 0.08, 1.0,
          0.88, 0, 0
        );
        // Twin angled crimson-obsidian horn pylons
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_PRISM,
          e.x - 2.6, e.y + 3.2, e.z,
          1.3, 3.6, 1.3,
          S.totalTime * 0.55, 0, 0.42,
          0.88, 0.18, 0.06, 1.0,
          0.65, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_PRISM,
          e.x + 2.6, e.y + 3.2, e.z,
          1.3, 3.6, 1.3,
          S.totalTime * 0.55, 0, -0.42,
          0.88, 0.18, 0.06, 1.0,
          0.65, 0, 0
        );
        // Tilted magma halo ring
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          7.6, 0.38, 7.6,
          S.totalTime * 0.9, 0.45, 0.3,
          1.0, 0.46, 0.08, 1.0,
          0.80, 0.5, 0
        );
        // 6 orbiting laser-emitter pylons
        for (var ic = 0; ic < 6; ic++) {
          var ica = S.totalTime * 1.8 + ic * (Math.PI / 3);
          R.pushInstance(
            R.PASS_OPAQUE, R.MESH_PRISM,
            e.x + Math.cos(ica) * 4.5, e.y + Math.sin(ica * 2.0) * 1.1, e.z + Math.sin(ica) * 4.5,
            0.95, 2.0, 0.95,
            -ica, 0.25, 0,
            1.0, 0.62, 0.14, 1.0,
            0.92, 0, 0
          );
        }
      } else if (e.type === EID.SOLAR_SCARAB) { // [E07] Solar Scarab (Golden octahedron core + wide sun wings)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y, e.z,
          1.95, 1.55, 1.95,
          yaw + S.totalTime * 1.4, 0.2, 0,
          flash ? 1 : 1.0, flash ? 1 : 0.80, flash ? 1 : 0.14, 1.0,
          0.55 + e.chargeTime * 0.4 + flash * 0.4, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y + 0.1, e.z,
          3.1, 0.22, 0.9,
          yaw, 0.15, Math.sin(S.totalTime * 8.0 + e.phase) * 0.22,
          flash ? 1 : 0.92, flash ? 1 : 0.68, flash ? 1 : 0.10, 1.0,
          0.42 + flash * 0.5, 0.5, 0
        );
      } else if (e.type === EID.PHARAOH_RA_CORE) { // [B04] Pharaoh Ra-Core Boss (Stepped golden pyramid core + solar halo + 6 obelisk shards)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_PRISM,
          e.x, e.y, e.z,
          4.8, 5.2, 4.8,
          S.totalTime * 0.65, 0, 0,
          flash ? 1 : 0.98, flash ? 1 : 0.78, flash ? 1 : 0.14, 1.0,
          0.55 + flash * 0.45, 0.4, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y + 0.8, e.z,
          3.0, 3.0, 3.0,
          -S.totalTime * 1.6, 0.3, 0,
          1.0, 0.96, 0.52, 1.0,
          0.95, 0, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          7.8, 0.34, 7.8,
          -S.totalTime * 0.85, 0.4, 0.25,
          1.0, 0.86, 0.20, 1.0,
          0.78, 0.5, 0
        );
        for (var ra = 0; ra < 6; ra++) {
          var raa = S.totalTime * 1.9 + ra * (Math.PI / 3);
          R.pushInstance(
            R.PASS_OPAQUE, R.MESH_PRISM,
            e.x + Math.cos(raa) * 4.4, e.y + Math.sin(raa * 2.0) * 1.0, e.z + Math.sin(raa) * 4.4,
            0.9, 2.2, 0.9,
            -raa, 0, 0,
            1.0, 0.88, 0.28, 1.0,
            0.88, 0, 0
          );
        }
      } else if (e.type === EID.SPORE_DRIFTER) { // [E08] Spore Drifter (Metallic silver mushroom cap + glowing violet spore stem)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y + 0.45, e.z,
          2.4, 0.65, 2.4,
          S.totalTime * 1.4 + e.phase, 0.12, 0,
          flash ? 1 : 0.82, flash ? 1 : 0.86, flash ? 1 : 0.94, 1.0,
          0.35 + flash * 0.65, 0.5, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y - 0.3, e.z,
          1.4, 1.8, 1.4,
          -S.totalTime * 1.8, 0, 0,
          flash ? 1 : 0.80, flash ? 1 : 0.32, flash ? 1 : 1.0, 1.0,
          0.72 + flash * 0.28, 0, 0
        );
      } else if (e.type === EID.MYCELIA_SOVEREIGN) { // [B05] Mycelia Sovereign Boss (Colossal silver poison mushroom + glowing gills + 6 spore pods)
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y + 1.1, e.z,
          6.8, 1.5, 6.8,
          S.totalTime * 0.55, 0.10, 0,
          flash ? 1 : 0.84, flash ? 1 : 0.88, flash ? 1 : 0.95, 1.0,
          0.38 + flash * 0.62, 0.6, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y + 2.2, e.z,
          4.4, 1.0, 4.4,
          S.totalTime * 0.55, 0.10, 0,
          flash ? 1 : 0.90, flash ? 1 : 0.94, flash ? 1 : 1.0, 1.0,
          0.45 + flash * 0.55, 0.4, 0
        );
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_PRISM,
          e.x, e.y - 0.9, e.z,
          2.6, 4.0, 2.6,
          -S.totalTime * 1.1, 0, 0,
          flash ? 1 : 0.78, flash ? 1 : 0.28, flash ? 1 : 0.98, 1.0,
          0.78, 0, 0
        );
        for (var ms = 0; ms < 6; ms++) {
          var msa = S.totalTime * 1.8 + ms * (Math.PI / 3);
          R.pushInstance(
            R.PASS_OPAQUE, R.MESH_OCTA,
            e.x + Math.cos(msa) * 4.6, e.y - 0.2 + Math.sin(msa * 2.2) * 1.1, e.z + Math.sin(msa) * 4.6,
            1.1, 1.5, 1.1,
            -msa, 0, 0,
            ms % 2 === 0 ? 0.86 : 0.64, ms % 2 === 0 ? 0.30 : 0.98, ms % 2 === 0 ? 1.0 : 0.82, 1.0,
            0.88, 0, 0
          );
        }
      } else if (e.type === EID.ABYSS_ARCHON) { // [B06] Abyss Archon Final Boss (Phase 1 Void Sovereign -> Phase 2 Awakened Seraphim!)
        var p2Vis = !!e.enraged;
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y, e.z,
          p2Vis ? 5.6 : 4.8, p2Vis ? 6.2 : 5.2, p2Vis ? 5.6 : 4.8,
          S.totalTime * (p2Vis ? 1.4 : 0.7), 0.25, 0,
          flash ? 1 : (p2Vis ? 1.0 : 0.56), flash ? 1 : (p2Vis ? 0.16 : 0.14), flash ? 1 : (p2Vis ? 0.88 : 0.92), 1.0,
          0.65 + (p2Vis ? 0.3 : 0) + flash * 0.35, 0, 0
        );
        // Inner dark armor diamond
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          p2Vis ? 4.4 : 3.8, p2Vis ? 4.4 : 3.8, p2Vis ? 4.4 : 3.8,
          -S.totalTime * (p2Vis ? 1.8 : 0.9), 0.55, 0.45,
          0.14, 0.04, 0.22, 1.0,
          0.35 + (p2Vis ? 0.3 : 0), 0.8, 0
        );
        // Dual Seraphim Wings (dramatically widen & turn crimson-magenta in Phase 2)
        var wingSpan = p2Vis ? 9.6 : 6.8;
        var wingFlap = Math.sin(S.totalTime * (p2Vis ? 6.5 : 2.8)) * (p2Vis ? 0.42 : 0.18);
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y + 0.5, e.z,
          wingSpan, p2Vis ? 0.75 : 0.55, p2Vis ? 1.5 : 1.1,
          yaw, 0.12, wingFlap,
          p2Vis ? 1.0 : 0.78, p2Vis ? 0.28 : 0.38, 1.0, 1.0,
          p2Vis ? 0.95 : 0.72, 0, 0
        );
        if (p2Vis) {
          R.pushInstance(
            R.PASS_OPAQUE, R.MESH_CUBE,
            e.x, e.y + 0.5, e.z,
            8.4, 0.62, 1.2,
            yaw, -0.12, -wingFlap - 0.38,
            1.0, 0.52, 0.96, 1.0,
            0.96, 0, 0
          );
          // Second counter-rotating eclipse ring in Phase 2
          R.pushInstance(
            R.PASS_OPAQUE, R.MESH_CUBE,
            e.x, e.y, e.z,
            8.8, 0.34, 8.8,
            -S.totalTime * 1.9, -0.5, 0.35,
            1.0, 0.22, 0.82, 1.0,
            0.90, 0.5, 0
          );
        }
        // Main halo ring
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_CUBE,
          e.x, e.y, e.z,
          p2Vis ? 8.2 : 7.0, 0.32, p2Vis ? 8.2 : 7.0,
          S.totalTime * (p2Vis ? 1.6 : 0.85), 0.45, 0.28,
          p2Vis ? 0.98 : 0.76, p2Vis ? 0.26 : 0.34, 1.0, 1.0,
          0.86, 0.5, 0
        );
        var shardN = p2Vis ? 8 : 5;
        var shardR = p2Vis ? 5.2 : 4.2;
        for (var aa = 0; aa < shardN; aa++) {
          var aaa = S.totalTime * (p2Vis ? 3.2 : 1.7) + aa * ((Math.PI * 2) / shardN);
          R.pushInstance(
            R.PASS_OPAQUE, R.MESH_PRISM,
            e.x + Math.cos(aaa) * shardR, e.y + Math.sin(aaa * 2.3) * (p2Vis ? 1.6 : 1.0), e.z + Math.sin(aaa) * shardR,
            p2Vis ? 0.95 : 0.8, p2Vis ? 2.4 : 1.9, p2Vis ? 0.95 : 0.8,
            -aaa, 0.3, 0,
            p2Vis ? 1.0 : 0.86, p2Vis ? 0.36 : 0.42, 1.0, 1.0,
            0.96, 0, 0
          );
        }
      } else { // Target Dummy
        R.pushInstance(
          R.PASS_OPAQUE, R.MESH_OCTA,
          e.x, e.y, e.z,
          1.7, 2.0, 1.7,
          S.totalTime * 1.4, 0, 0,
          flash ? 1 : 0.22, flash ? 1 : 0.92, flash ? 1 : 1.0, 1.0,
          0.45 + flash * 0.55, 0, 0
        );
      }

      // 3D Overhead HP Gauge (camera-billboarded, unlit style=3)
      if (e.maxHp > 0) {
        var def = F.getEnemyDef(e.type);
        var isBoss = def.isBoss;
        var hpRatio = Math.max(0, Math.min(1, e.hp / e.maxHp));
        var topOffset = def.hpBarOffset;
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
    for (var i = 0; i < C.MAX_P_PROJ; i++) {
      var pp = P.pProj[i];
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
          S.totalTime * 6, S.totalTime * 4, 0,
          1.0, 0.52, 0.18, 1.0,
          1.0, 0, 0
        );
      }
    }

    for (i = 0; i < C.MAX_E_PROJ; i++) {
      var ep = P.eProj[i];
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
          S.totalTime * 5, 0, 0,
          ep.r, ep.g, ep.b, 1.0,
          1.0, 0, 0
        );
      }
    }

    // 5. Grapple Tether Beam
    if (S.player.grappleActive) {
      var sx = S.player.x;
      var sy = S.player.y + C.EYE_HEIGHT - 0.18;
      var sz = S.player.z;
      var dx = S.player.gx - sx;
      var dy = S.player.gy - sy;
      var dz = S.player.gz - sz;
      var dist = Math.hypot(dx, dy, dz) || 1;
      var bYaw = Math.atan2(-dx, -dz);
      var horiz = Math.hypot(dx, dz) || 0.0001;
      var bPitch = Math.atan2(dy, horiz);
      R.pushInstance(
        R.PASS_OPAQUE, R.MESH_CUBE,
        (sx + S.player.gx) * 0.5, (sy + S.player.gy) * 0.5, (sz + S.player.gz) * 0.5,
        0.10, 0.10, dist,
        bYaw, bPitch, 0,
        0.25, 0.95, 1.0, 1.0,
        1.0, 0, 0
      );
    }

    // 6. Particles (VFX Pass)
    for (i = 0; i < C.MAX_PARTICLES; i++) {
      var pt = P.particles[i];
      if (!pt.active) continue;
      var alpha = Math.max(0, pt.life / pt.maxLife);
      var sz = pt.size * (0.4 + 0.6 * alpha);
      R.pushInstance(
        R.PASS_VFX, pt.mesh === 1 ? R.MESH_OCTA : R.MESH_CUBE,
        pt.x, pt.y, pt.z,
        sz, sz, sz,
        S.totalTime * 3 + i, 0, 0,
        pt.r, pt.g, pt.b, alpha * 0.9,
        0.95, 0, 0
      );
    }

    // 6.5 Remote Co-op Players & Floating Nametags
    if (F.isCoopActive()) {
      M.pushRenderInstances(R, camX, camY, camZ, camYaw, camPitch, camFov, S.totalTime, W);
    }

    // 7. First-Person Dual Weapons (View-Model Pass)
    if (S.gameState !== 'TITLE' && S.gameState !== 'NAME_ENTRY' && S.gameState !== 'STAGE_SELECT' && !(F.isCoopActive() && !S.localAlive)) {
      var bobX = S.player.grounded ? Math.cos(S.player.bobPhase) * 0.012 : 0;
      var bobY = S.player.grounded ? Math.abs(Math.sin(S.player.bobPhase)) * 0.016 : 0;
      var reloadDrop = S.player.reloadTimer > 0 ? Math.sin((S.player.reloadTimer / 0.72) * Math.PI) * 0.24 : 0;

      // Right Hand: Pulse Rifle Body + Cyan Barrel Core
      var rZ = -0.58 + S.player.rightRecoil * 0.08;
      var rY = -0.24 - bobY - reloadDrop;
      var rX = 0.28 + bobX;
      R.pushInstance(
        R.PASS_VIEWMODEL, R.MESH_CUBE,
        rX, rY, rZ,
        0.11, 0.13, 0.56,
        0, S.player.rightRecoil * 0.12 - reloadDrop * 1.4, 0,
        0.16, 0.22, 0.34, 1.0,
        0.05, 0, 0
      );
      R.pushInstance(
        R.PASS_VIEWMODEL, R.MESH_CUBE,
        rX, rY + 0.03, rZ - 0.12,
        0.045, 0.045, 0.44,
        0, S.player.rightRecoil * 0.12 - reloadDrop * 1.4, 0,
        0.22, 0.92, 1.0, 1.0,
        0.9, 0, 0
      );

      // Left Hand: Plasma / Grapple Gauntlet
      var lZ = -0.52 + S.player.leftRecoil * 0.10;
      var lY = -0.26 - bobY;
      var lX = -0.30 - bobX;
      R.pushInstance(
        R.PASS_VIEWMODEL, R.MESH_CUBE,
        lX, lY, lZ,
        0.12, 0.12, 0.40,
        0, S.player.leftRecoil * 0.14, 0,
        0.20, 0.25, 0.38, 1.0,
        0.05, 0, 0
      );
      R.pushInstance(
        R.PASS_VIEWMODEL, R.MESH_OCTA,
        lX, lY + 0.02, lZ - 0.16,
        0.085, 0.085, 0.14,
        S.totalTime * 3, 0, 0,
        S.player.plasmaCooldown <= 0 ? 1.0 : 0.25, S.player.plasmaCooldown <= 0 ? 0.55 : 0.85, S.player.plasmaCooldown <= 0 ? 0.2 : 1.0, 1.0,
        0.9, 0, 0
      );
    }

    // Camera Transform
    R.render(camX, camY, camZ, camYaw, camPitch, camFov, S.totalTime);
  }

  F.generateStagePreviews = function() {
    if (!R.capturePreview) return;
    var views = [
      { id: 'sky', btn: D.arenaSkyBtn, camX: 24, camY: 18, camZ: 34, lookX: 0, lookY: 4.5, lookZ: -4 },
      { id: 'forest', btn: D.arenaForestBtn, camX: -14, camY: 15, camZ: 29, lookX: 2, lookY: 6.5, lookZ: -10 },
      { id: 'volcano', btn: D.arenaVolcanoBtn, camX: 21, camY: 23, camZ: 34, lookX: 0, lookY: 0.5, lookZ: -2 },
      { id: 'pyramid', btn: D.arenaPyramidBtn, camX: 26, camY: 22, camZ: 32, lookX: 0, lookY: 6.0, lookZ: -6 },
      { id: 'fungus', btn: D.arenaFungusBtn, camX: 24, camY: 20, camZ: 32, lookX: 0, lookY: 5.5, lookZ: -4 },
      { id: 'abyss', btn: D.arenaAbyssBtn, camX: 26, camY: 21, camZ: 34, lookX: 0, lookY: 4.5, lookZ: 0 }
    ];
    for (var vi = 0; vi < views.length; vi++) {
      var v = views[vi];
      if (!v.btn) continue;
      var dx = v.lookX - v.camX;
      var dy = v.lookY - v.camY;
      var dz = v.lookZ - v.camZ;
      var yaw = Math.atan2(-dx, -dz);
      var pitch = Math.atan2(dy, Math.hypot(dx, dz) || 1);
      var drawScene = function () {
        R.beginFrame();
        W.pushRenderInstances(R);
        for (var ci = 0; ci < W.crystalSpawns.length; ci++) {
          var cs = W.crystalSpawns[ci];
          R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, cs.x, cs.y, cs.z, 0.30, 1.08, 0.30, 0.6, 0, 0, 0.18, 1.0, 0.52, 1.0, 0.95, 0, 0);
          R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, cs.x, cs.y, cs.z, 1.08, 0.30, 0.30, 0.6, 0, 0, 0.18, 1.0, 0.52, 1.0, 0.95, 0, 0);
          R.pushInstance(R.PASS_OPAQUE, R.MESH_OCTA, cs.x, cs.y, cs.z, 1.45, 0.14, 1.45, -0.8, 0, 0, 1.0, 0.82, 0.20, 1.0, 0.95, 0, 0);
        }
        R.render(v.camX, v.camY, v.camZ, yaw, pitch, 74, 2.2);
      };
      var hasLifts = (v.id === 'volcano' || v.id === 'pyramid' || v.id === 'fungus' || v.id === 'abyss');

      W.buildStage(v.id, false);
      R.setTheme(v.id, false);
      if (hasLifts) W.update(2.2, 0.016, null, 0, 0);
      var url = R.capturePreview(480, 320, drawScene);
      if (url) v.btn.style.setProperty('--stage-preview', 'url("' + url + '")');

      W.buildStage(v.id, true);
      R.setTheme(v.id, true);
      if (hasLifts) W.update(2.2, 0.016, null, 0, 0);
      var uraUrl = R.capturePreview(480, 320, drawScene);
      if (uraUrl) v.btn.style.setProperty('--stage-preview-ura', 'url("' + uraUrl + '")');
    }
    W.buildStage('sky', false);
    R.setTheme('sky', false);
    F.rebuildCrystals();
  }

})();
