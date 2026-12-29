(function () {
  'use strict';

  // Static & dynamic AABB boxes: { minX, minY, minZ, maxX, maxY, maxZ, cx, cy, cz, sx, sy, sz, r, g, b, emissive, grid, style }
  var boxes = [];
  // Jump pads: { x, y, z, halfSize, boostY }
  var jumpPads = [];
  // Crystal spawn positions: { x, y, z }
  var crystalSpawns = [];
  // Enemy spawn anchors: { x, y, z }
  var enemySpawns = [];
  // Irregularly moving lifts (Volcano Seum)
  var lifts = [];
  // Constant-damage hazard volumes (Magma Pillars on Volcano Seum)
  var hazards = [];
  // Active stage spawn point, id, and invisible perimeter bounds (minY matches fall death -26)
  var spawnPoint = { x: 0, y: 0.5, z: 10.5 };
  var stageBounds = { minX: -58, maxX: 58, minZ: -58, maxZ: 58, minY: -26, maxY: 48 };
  var currentStage = 'sky';

  // Reusable raycast output to avoid per-frame allocations
  var rayOut = { hit: false, dist: 0, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0 };
  // Max minor ledge height (meters) the player automatically steps up without jumping (~knee height)
  var AUTO_STEP_HEIGHT = 0.65;

  function canStepUp(x, targetY, z, radius, height, stepBox) {
    for (var j = 0; j < boxes.length; j++) {
      var ob = boxes[j];
      if (ob === stepBox) continue;
      if (
        x + radius > ob.minX && x - radius < ob.maxX &&
        targetY + height > ob.minY + 0.02 && targetY < ob.maxY - 0.02 &&
        z + radius > ob.minZ && z - radius < ob.maxZ
      ) {
        return false;
      }
    }
    return true;
  }

  function addBox(cx, topY, cz, sx, sy, sz, r, g, b, emissive, grid, style) {
    var cy = topY - sy * 0.5;
    var box = {
      minX: cx - sx * 0.5,
      maxX: cx + sx * 0.5,
      minY: topY - sy,
      maxY: topY,
      minZ: cz - sz * 0.5,
      maxZ: cz + sz * 0.5,
      cx: cx, cy: cy, cz: cz,
      sx: sx, sy: sy, sz: sz,
      r: r, g: g, b: b,
      emissive: emissive || 0,
      grid: grid || 0,
      style: style || 0
    };
    boxes.push(box);
    return box;
  }

  function setBoxPos(b, cx, topY, cz) {
    b.cx = cx;
    b.cy = topY - b.sy * 0.5;
    b.cz = cz;
    b.minX = cx - b.sx * 0.5;
    b.maxX = cx + b.sx * 0.5;
    b.minY = topY - b.sy;
    b.maxY = topY;
    b.minZ = cz - b.sz * 0.5;
    b.maxZ = cz + b.sz * 0.5;
  }

  function addJumpPad(x, topY, z, boostY) {
    addJumpPadWithColor(x, topY, z, boostY, 0.15, 0.92, 1.0);
  }

  function addJumpPadWithColor(x, topY, z, boostY, r, g, b) {
    addBox(x, topY + 0.14, z, 3.0, 0.14, 3.0, r, g, b, 0.65, 0, 2);
    jumpPads.push({
      x: x,
      y: topY,
      z: z,
      halfSize: 1.75,
      boostY: boostY || 20.5
    });
  }

  function addLift(cx, baseY, cz, sx, sy, sz, opts) {
    var r = opts.r !== undefined ? opts.r : 0.24;
    var g = opts.g !== undefined ? opts.g : 0.12;
    var b = opts.b !== undefined ? opts.b : 0.10;
    var em = opts.emissive !== undefined ? opts.emissive : 0.04;
    var gr = opts.grid !== undefined ? opts.grid : 0.6;
    var st = opts.style !== undefined ? opts.style : 4;
    var mainBox = addBox(cx, baseY, cz, sx, sy, sz, r, g, b, em, gr, st);
    lifts.push({
      box: mainBox,
      baseX: cx, baseY: baseY, baseZ: cz,
      curX: cx, curY: baseY, curZ: cz,
      sy: sy,
      ampX: opts.ampX || 0,
      ampY: opts.ampY || 0,
      ampZ: opts.ampZ || 0,
      freqA: opts.freqA || 0.71,
      freqB: opts.freqB || 1.37,
      freqC: opts.freqC || 0.53,
      phaseA: opts.phaseA || 0,
      phaseB: opts.phaseB || 0,
      phaseC: opts.phaseC || 0
    });
  }

  function addJungleTree(cx, baseY, cz, trunkH, trunkW, crownScale) {
    var topY = baseY + trunkH;
    // Tall dark-bark trunk
    addBox(cx, topY, cz, trunkW, trunkH, trunkW, 0.19, 0.14, 0.09, 0.02, 0.35, 0);
    // Buttress roots around trunk base
    var rOff = trunkW * 0.68;
    var rH = Math.min(3.2, trunkH * 0.24);
    addBox(cx + rOff, baseY + rH, cz, trunkW * 0.65, rH, trunkW * 0.45, 0.16, 0.12, 0.08, 0, 0.3, 0);
    addBox(cx - rOff, baseY + rH, cz, trunkW * 0.65, rH, trunkW * 0.45, 0.16, 0.12, 0.08, 0, 0.3, 0);
    addBox(cx, baseY + rH, cz + rOff, trunkW * 0.45, rH, trunkW * 0.65, 0.16, 0.12, 0.08, 0, 0.3, 0);
    addBox(cx, baseY + rH, cz - rOff, trunkW * 0.45, rH, trunkW * 0.65, 0.16, 0.12, 0.08, 0, 0.3, 0);
    // 3 staggered overlapping emerald/moss leaf canopy layers
    var cw = 6.2 * crownScale;
    addBox(cx, topY + 1.8 * crownScale, cz, cw, 2.0 * crownScale, cw * 0.92, 0.08, 0.34, 0.15, 0.05, 0.4, 1);
    addBox(cx + 0.6 * crownScale, topY + 3.4 * crownScale, cz - 0.5 * crownScale, cw * 0.78, 1.8 * crownScale, cw * 0.80, 0.13, 0.46, 0.21, 0.08, 0.4, 0);
    addBox(cx - 0.4 * crownScale, topY + 4.7 * crownScale, cz + 0.4 * crownScale, cw * 0.50, 1.4 * crownScale, cw * 0.50, 0.20, 0.60, 0.27, 0.14, 0, 0);
    // Bioluminescent vine node hanging under the canopy
    addBox(cx + cw * 0.34, topY + 0.1, cz, 0.65, 2.4, 0.65, 0.30, 0.96, 0.52, 0.75, 0, 0);
  }

  function clearWorld() {
    boxes.length = 0;
    jumpPads.length = 0;
    crystalSpawns.length = 0;
    enemySpawns.length = 0;
    lifts.length = 0;
    hazards.length = 0;
  }

  function buildSkyStage() {
    spawnPoint.x = 0; spawnPoint.y = 0.5; spawnPoint.z = 10.5;
    stageBounds.minX = -58; stageBounds.maxX = 58;
    stageBounds.minZ = -58; stageBounds.maxZ = 58;
    stageBounds.minY = -26; stageBounds.maxY = 48;

    // 1. Central Core Island (topY = 0)
    addBox(0, 0, 0, 28, 3.2, 28, 0.22, 0.30, 0.42, 0, 0.5, 1);
    addBox(0, -3.2, 0, 16, 4.0, 16, 0.14, 0.20, 0.30, 0, 0, 0);

    // Central Aether Spire (cover + grapple target)
    addBox(0, 7.5, 0, 2.4, 7.5, 2.4, 0.18, 0.42, 0.60, 0.15, 0.5, 0);
    addBox(0, 8.6, 0, 1.3, 1.1, 1.3, 0.22, 0.90, 1.0, 0.85, 0, 0);

    // 4 Cover Pillars on Central Island
    var pOff = 7.5;
    addBox( pOff, 2.8,  pOff, 2.2, 2.8, 2.2, 0.26, 0.36, 0.50, 0, 0.5, 0);
    addBox(-pOff, 2.8,  pOff, 2.2, 2.8, 2.2, 0.26, 0.36, 0.50, 0, 0.5, 0);
    addBox( pOff, 2.8, -pOff, 2.2, 2.8, 2.2, 0.26, 0.36, 0.50, 0, 0.5, 0);
    addBox(-pOff, 2.8, -pOff, 2.2, 2.8, 2.2, 0.26, 0.36, 0.50, 0, 0.5, 0);

    // 4 Corner Jump Pads on Central Island
    addJumpPad( 11.2, 0,  11.2, 21.5);
    addJumpPad(-11.2, 0,  11.2, 21.5);
    addJumpPad( 11.2, 0, -11.2, 21.5);
    addJumpPad(-11.2, 0, -11.2, 21.5);

    // 2 Central Island Energy Items in plain view of starting position
    crystalSpawns.push({ x:  6.5, y: 1.45, z: -4.5 });
    crystalSpawns.push({ x: -6.5, y: 1.45, z: -4.5 });

    // 2. 4 Mid-Tier Cardinal Islands + Stepping Bridges
    var cardinals = [
      { dx: 0, dz: -1, topY: 4.5 },
      { dx: 1, dz:  0, topY: 5.5 },
      { dx: 0, dz:  1, topY: 4.5 },
      { dx: -1, dz: 0, topY: 5.5 }
    ];

    for (var i = 0; i < cardinals.length; i++) {
      var c = cardinals[i];
      addBox(c.dx * 17.5, c.topY * 0.42, c.dz * 17.5, 4.4, 1.2, 4.4, 0.26, 0.40, 0.55, 0.05, 0.5, 0);
      addBox(c.dx * 22.5, c.topY * 0.78, c.dz * 22.5, 4.4, 1.2, 4.4, 0.26, 0.40, 0.55, 0.05, 0.5, 0);

      var ix = c.dx * 33;
      var iz = c.dz * 33;
      addBox(ix, c.topY, iz, 14, 2.4, 14, 0.24, 0.34, 0.48, 0, 0.5, 1);
      addJumpPad(ix, c.topY, iz, 22.5);

      if (c.dx === 0) {
        addBox(ix - 5.2, c.topY + 1.8, iz, 1.4, 1.8, 5.0, 0.28, 0.38, 0.54, 0, 0.5, 0);
        addBox(ix + 5.2, c.topY + 1.8, iz, 1.4, 1.8, 5.0, 0.28, 0.38, 0.54, 0, 0.5, 0);
      } else {
        addBox(ix, c.topY + 1.8, iz - 5.2, 5.0, 1.8, 1.4, 0.28, 0.38, 0.54, 0, 0.5, 0);
        addBox(ix, c.topY + 1.8, iz + 5.2, 5.0, 1.8, 1.4, 0.28, 0.38, 0.54, 0, 0.5, 0);
      }

      crystalSpawns.push({ x: ix + (c.dz * 3.5), y: c.topY + 1.5, z: iz + (c.dx * 3.5) });
      enemySpawns.push({ x: ix, y: c.topY + 4.5, z: iz });
    }

    // 3. 4 High-Altitude Sanctuary Islands + Grapple Monoliths (Diagonals)
    var diags = [
      { sx:  1, sz:  1, topY: 11.5 },
      { sx: -1, sz:  1, topY: 12.5 },
      { sx:  1, sz: -1, topY: 12.5 },
      { sx: -1, sz: -1, topY: 11.5 }
    ];

    for (var j = 0; j < diags.length; j++) {
      var d = diags[j];
      var hx = d.sx * 29;
      var hz = d.sz * 29;

      addBox(d.sx * 19.5, 5.6, d.sz * 19.5, 4.2, 1.1, 4.2, 0.24, 0.44, 0.62, 0.08, 0.5, 0);
      addBox(hx, d.topY, hz, 11, 2.2, 11, 0.20, 0.34, 0.50, 0, 0.5, 1);

      var mx = d.sx * 33.5;
      var mz = d.sz * 33.5;
      var monoTop = d.topY + 9.0;
      addBox(mx, monoTop, mz, 2.8, 9.0, 2.8, 0.18, 0.48, 0.68, 0.12, 0.5, 0);
      addBox(mx, monoTop + 1.2, mz, 1.6, 1.2, 1.6, 0.25, 0.92, 1.0, 0.85, 0, 0);

      crystalSpawns.push({ x: hx, y: d.topY + 1.5, z: hz });
      crystalSpawns.push({ x: mx, y: monoTop + 2.6, z: mz });
      enemySpawns.push({ x: hx, y: d.topY + 5.0, z: hz });
    }

    // 4. Outer High Floating Ring Platforms
    addBox(0, 14.5, -49, 8, 1.6, 8, 0.22, 0.36, 0.52, 0.05, 0.5, 1);
    addBox(0, 14.5,  49, 8, 1.6, 8, 0.22, 0.36, 0.52, 0.05, 0.5, 1);
    addBox( 49, 14.5, 0, 8, 1.6, 8, 0.22, 0.36, 0.52, 0.05, 0.5, 1);
    addBox(-49, 14.5, 0, 8, 1.6, 8, 0.22, 0.36, 0.52, 0.05, 0.5, 1);
  }

  function buildForestStage() {
    // Asymmetric Dense 3D Jungle Canyon & Giant-Tree Canopy Ruin
    spawnPoint.x = -2; spawnPoint.y = 0.5; spawnPoint.z = 23.0;
    stageBounds.minX = -46; stageBounds.maxX = 38;
    stageBounds.minZ = -49; stageBounds.maxZ = 32;
    stageBounds.minY = -26; stageBounds.maxY = 48;

    // 1. South Moss Gate Terrace (unobstructed arrival facing -Z)
    addBox(-2, 0, 20, 14, 3.2, 12, 0.13, 0.32, 0.18, 0, 0.5, 1);
    addBox(-2, -3.2, 20, 9, 4.0, 8, 0.09, 0.19, 0.11, 0, 0, 0);
    // Vine-covered stone gate pillars & overhead arch beam framing the jungle
    addBox(-7.6, 7.2, 16.2, 2.0, 7.2, 2.0, 0.18, 0.28, 0.19, 0.02, 0.45, 0);
    addBox( 3.6, 7.2, 16.2, 2.0, 7.2, 2.0, 0.18, 0.28, 0.19, 0.02, 0.45, 0);
    addBox(-2.0, 8.6, 16.2, 13.6, 1.5, 2.2, 0.14, 0.38, 0.22, 0.06, 0.4, 1);
    addBox(-2.0, 9.2, 16.2, 3.2, 0.7, 2.6, 0.28, 0.94, 0.50, 0.55, 0, 0);
    // Right-side emerald jump pad
    addJumpPadWithColor(3.4, 0, 22.8, 22.5, 0.22, 0.96, 0.52);

    // 2. Winding Sunken Root Hollow & Crooked Moss Bridges
    addBox(-5, -1.0, 8, 9, 2.8, 9, 0.11, 0.29, 0.16, 0, 0.5, 1);
    addBox( 4,  1.2, -2, 10, 3.0, 10, 0.12, 0.31, 0.17, 0, 0.5, 1);
    // Narrow 3.2m log bridges linking terrace -> hollow -> clearing
    addBox(-3.6, -0.4, 13.2, 3.2, 0.9, 3.8, 0.22, 0.17, 0.10, 0, 0.35, 0);
    addBox(-0.6,  0.2,  3.2, 3.2, 1.0, 4.4, 0.22, 0.17, 0.10, 0, 0.35, 0);
    // Fallen giant log barricade & moss boulders / thicket cover
    addBox(-5.2, 0.6, 5.2, 5.6, 1.6, 1.4, 0.21, 0.15, 0.09, 0, 0.35, 0);
    addBox( 1.2, 3.0, -0.8, 1.9, 1.8, 1.9, 0.14, 0.38, 0.21, 0.03, 0.45, 0);
    addBox( 7.2, 3.4, -3.5, 1.8, 2.2, 3.6, 0.12, 0.42, 0.22, 0.04, 0.45, 0);
    addBox( 3.2, 3.2, -5.8, 2.6, 2.0, 1.4, 0.20, 0.16, 0.10, 0, 0.35, 0);
    addJumpPadWithColor(7.2, 1.2, 1.0, 23.0, 0.22, 0.96, 0.52);

    // 3. West Mother-Tree Deck wrapping a giant 24m Great-Tree
    addBox(-22, 5.2, 3, 11, 2.6, 12, 0.13, 0.33, 0.18, 0, 0.5, 1);
    addBox(-13.8, 2.4, 5.8, 3.4, 1.1, 3.4, 0.22, 0.16, 0.10, 0.02, 0.35, 0);
    // Parapet logs & thicket cover on West Deck
    addBox(-17.4, 6.8, 0.2, 1.2, 1.6, 4.6, 0.22, 0.16, 0.10, 0, 0.35, 0);
    addBox(-22.5, 7.0, 8.2, 4.8, 1.8, 1.2, 0.22, 0.16, 0.10, 0, 0.35, 0);
    addJumpPadWithColor(-19.5, 5.2, -1.2, 23.5, 0.22, 0.96, 0.52);

    // 4. North-West Overgrown Temple Cliff with broken ruin columns & lintel
    addBox(-15, 9.2, -23, 12, 3.0, 10, 0.15, 0.30, 0.18, 0, 0.5, 1);
    addBox(-18.5, 14.8, -25.8, 1.9, 5.6, 1.9, 0.18, 0.28, 0.19, 0.03, 0.4, 0);
    addBox(-11.5, 15.2, -25.8, 1.9, 6.0, 1.9, 0.18, 0.28, 0.19, 0.03, 0.4, 0);
    addBox(-15.0, 16.4, -25.8, 9.6, 1.3, 2.1, 0.14, 0.38, 0.22, 0.06, 0.4, 1);
    addBox(-13.8, 11.4, -19.2, 2.2, 2.2, 1.4, 0.15, 0.36, 0.21, 0, 0.4, 0);
    addBox(-19.5, 7.2, -10.5, 3.4, 1.1, 3.4, 0.16, 0.38, 0.20, 0.04, 0.5, 0);

    // 5. Central-North Hollow Stump Altar with dense root walls & tall grapple stump
    addBox(5, 3.5, -16, 12, 3.0, 12, 0.12, 0.32, 0.18, 0, 0.5, 1);
    addBox(5, 13.0, -16, 2.8, 9.5, 2.8, 0.22, 0.16, 0.10, 0.05, 0.4, 0);
    addBox(5, 14.2, -16, 1.7, 1.2, 1.7, 0.26, 0.98, 0.52, 0.85, 0, 0);
    addBox(0.2, 5.5, -13.0, 1.4, 2.0, 4.4, 0.20, 0.15, 0.09, 0, 0.35, 0);
    addBox(9.6, 5.8, -18.5, 1.4, 2.3, 4.2, 0.20, 0.15, 0.09, 0, 0.35, 0);
    addBox(5.2, 5.4, -20.8, 4.4, 1.9, 1.3, 0.15, 0.38, 0.22, 0.03, 0.4, 0);
    addJumpPadWithColor(8.8, 3.5, -12.2, 24.0, 0.22, 0.96, 0.52);

    // 6. East Vine Ridge & Narrow Canopy Catwalk
    addBox(23, 6.8, -5, 10, 2.6, 14, 0.13, 0.34, 0.19, 0, 0.5, 1);
    addBox(14.0, 4.0, -3.5, 3.2, 1.0, 3.2, 0.22, 0.16, 0.10, 0.04, 0.35, 0);
    addBox(19.5, 8.8, -0.5, 1.4, 2.0, 4.0, 0.14, 0.40, 0.21, 0.02, 0.4, 0);
    addBox(25.8, 9.2, -9.2, 1.6, 2.4, 3.6, 0.20, 0.16, 0.10, 0, 0.35, 0);
    // Narrow 3.0m log catwalk north to East Overlook
    addBox(21.0, 8.5, -15.8, 3.0, 1.0, 9.2, 0.22, 0.17, 0.10, 0.04, 0.35, 0);
    addBox(18, 10.2, -26, 9, 2.4, 9, 0.12, 0.35, 0.19, 0, 0.5, 1);
    addJumpPadWithColor(23.5, 6.8, -10.0, 23.0, 0.22, 0.96, 0.52);
    addJumpPadWithColor(18.0, 10.2, -26.0, 21.5, 0.22, 0.96, 0.52);

    // 7. 4 Asymmetric High Treetop Bough Perches (7x7)
    addBox(-25, 14.2, -13, 7, 1.8, 7, 0.12, 0.38, 0.20, 0.06, 0.5, 1);
    addBox( 16, 13.2,  12, 7, 1.8, 7, 0.12, 0.38, 0.20, 0.06, 0.5, 1);
    addBox(  2, 15.0, -34, 7, 1.8, 7, 0.12, 0.38, 0.20, 0.06, 0.5, 1);
    addBox(-32, 12.0,  16, 7, 1.8, 7, 0.12, 0.38, 0.20, 0.06, 0.5, 1);
    addJumpPadWithColor(-25, 14.2, -13, 21.0, 0.22, 0.96, 0.52);
    addJumpPadWithColor( 16, 13.2,  12, 21.0, 0.22, 0.96, 0.52);

    // 8. 12 Towering Jungle Great-Trees (multi-layered canopy overhanging arena)
    addJungleTree(-26.5,  5.2,   4.2, 24.0, 3.0, 1.35);
    addJungleTree(-10.5,  0.0,  19.0, 15.0, 2.0, 0.95);
    addJungleTree(  7.2,  0.0,  18.5, 16.5, 2.2, 1.00);
    addJungleTree(-13.5, -1.0,  11.5, 18.0, 2.2, 1.05);
    addJungleTree( 12.5,  1.2,   5.5, 17.0, 2.1, 1.05);
    addJungleTree( 29.0,  6.8,  -4.0, 19.5, 2.6, 1.25);
    addJungleTree( 23.5, 10.2, -31.0, 16.0, 2.2, 1.10);
    addJungleTree(-22.0,  9.2, -29.0, 20.0, 2.6, 1.25);
    addJungleTree(  1.5, 15.0, -40.5, 15.0, 2.3, 1.20);
    addJungleTree(-37.5, 12.0,  19.0, 17.5, 2.4, 1.15);
    addJungleTree( 19.5, 13.2,  18.0, 14.5, 2.0, 1.00);
    addJungleTree(-30.0, 14.2, -16.5, 16.0, 2.2, 1.10);

    // 9. Energy Item Spawns (11)
    crystalSpawns.push({ x:  -2.0, y:  1.45, z:  16.5 });
    crystalSpawns.push({ x:  -5.0, y:  0.45, z:   8.0 });
    crystalSpawns.push({ x:   4.0, y:  2.65, z:  -2.0 });
    crystalSpawns.push({ x: -21.5, y:  6.65, z:   4.5 });
    crystalSpawns.push({ x: -15.0, y: 10.65, z: -22.5 });
    crystalSpawns.push({ x:   5.0, y:  4.95, z: -16.0 });
    crystalSpawns.push({ x:   5.0, y: 15.40, z: -16.0 });
    crystalSpawns.push({ x:  23.0, y:  8.25, z:  -5.0 });
    crystalSpawns.push({ x:  18.0, y: 11.65, z: -26.0 });
    crystalSpawns.push({ x: -25.0, y: 15.65, z: -13.0 });
    crystalSpawns.push({ x:   2.0, y: 16.45, z: -34.0 });

    // 10. Enemy Spawn Anchors (9)
    enemySpawns.push({ x:  -5.0, y:  3.8, z:   7.5 });
    enemySpawns.push({ x:   4.5, y:  5.8, z:  -2.0 });
    enemySpawns.push({ x: -21.0, y: 10.0, z:   2.5 });
    enemySpawns.push({ x: -15.0, y: 14.0, z: -22.0 });
    enemySpawns.push({ x:   5.0, y:  8.5, z: -16.0 });
    enemySpawns.push({ x:  23.0, y: 11.5, z:  -5.0 });
    enemySpawns.push({ x:  18.0, y: 15.0, z: -25.5 });
    enemySpawns.push({ x: -25.0, y: 19.0, z: -13.0 });
    enemySpawns.push({ x:  16.0, y: 18.0, z:  12.0 });
  }

  function buildVolcanoStage() {
    // 360-degree Volcanic Crater / Caldera amphitheater centered at (0, *, -2)
    // Open sky above, jagged dark-basalt outer rim, stepped inner benches, deep glowing magma throat, and 12 irregular yellow-neon moving lifts
    spawnPoint.x = 0; spawnPoint.y = 6.5; spawnPoint.z = 29.5;
    stageBounds.minX = -44; stageBounds.maxX = 44;
    stageBounds.minZ = -44; stageBounds.maxZ = 40;
    stageBounds.minY = -26; stageBounds.maxY = 50;

    // ------------------------------------------------------------------
    // 1. CENTRAL CRATER THROAT & GLOWING MAGMA VENT at (0, *, -2)
    //    4 dark obsidian vent-lip ledges framing a 12x12m chimney opening
    // ------------------------------------------------------------------
    var cZ = -2;
    // Deep chimney walls (dark basalt/obsidian descending from -3.8 down to -15.5)
    addBox( 0.0,  -3.8, cZ + 8.5, 22.0, 11.7, 5.0, 0.14, 0.07, 0.06, 0.02, 0.45, 1);
    addBox( 0.0,  -3.8, cZ - 8.5, 22.0, 11.7, 5.0, 0.14, 0.07, 0.06, 0.02, 0.45, 1);
    addBox(-8.5,  -3.8, cZ,        5.0, 11.7, 12.0, 0.14, 0.07, 0.06, 0.02, 0.45, 1);
    addBox( 8.5,  -3.8, cZ,        5.0, 11.7, 12.0, 0.14, 0.07, 0.06, 0.02, 0.45, 1);
    // Low scorched cover ridges on vent lip
    addBox(-7.8,  -2.2, cZ + 7.2,  3.2, 1.6, 1.4, 0.24, 0.11, 0.08, 0.04, 0.5, 0);
    addBox( 7.8,  -2.2, cZ - 7.2,  3.2, 1.6, 1.4, 0.24, 0.11, 0.08, 0.04, 0.5, 0);
    // Vent-lip jump pads shooting out of the throat up toward the rim
    addJumpPadWithColor( 0.0, -3.8, cZ + 8.6, 25.5, 1.0, 0.48, 0.10);
    addJumpPadWithColor( 0.0, -3.8, cZ - 8.6, 26.5, 1.0, 0.48, 0.10);

    // Dark basalt plug base under magma pool so underside is NEVER orange
    addBox(0.0, -11.4, cZ, 12.4, 4.1, 12.4, 0.11, 0.06, 0.06, 0, 0, 0);
    // Glowing molten magma vent pool inside the chimney (topY = -10.5)
    addBox(0.0, -10.5, cZ, 10.6, 0.9, 10.6, 1.0, 0.34, 0.06, 0.96, 0.35, 0);
    // Inner brighter lava core glow patch
    addBox(0.0, -10.35, cZ, 5.2, 0.2, 5.2, 1.0, 0.62, 0.12, 1.0, 0, 0);
    // Constant-damage hazard volume matching the magma pool
    hazards.push({
      minX: -5.3, maxX: 5.3,
      minY: -11.0, maxY: -9.6,
      minZ: cZ - 5.3, maxZ: cZ + 5.3,
      cx: 0.0, cz: cZ,
      damage: 25
    });

    // ------------------------------------------------------------------
    // 2. STEPPED INNER CRATER BENCHES (6 asymmetric ledges, radius ~15-20m)
    // ------------------------------------------------------------------
    // SW inner bench (topY = 1.4)
    addBox(-13.5, 1.4,  11.5, 9.5, 4.2, 8.5, 0.22, 0.10, 0.08, 0, 0.5, 1);
    addBox(-11.2, 3.4,  13.2, 3.4, 2.0, 1.4, 0.30, 0.13, 0.09, 0.04, 0.5, 0);
    addJumpPadWithColor(-15.5, 1.4, 13.5, 22.0, 1.0, 0.48, 0.10);

    // SE inner bench (topY = 1.0)
    addBox( 13.5, 1.0,  11.0, 9.5, 4.0, 8.5, 0.22, 0.10, 0.08, 0, 0.5, 1);
    addBox( 11.0, 3.0,   9.2, 1.5, 2.0, 3.6, 0.30, 0.13, 0.09, 0.04, 0.5, 0);
    addJumpPadWithColor( 15.8, 1.0, 12.8, 22.5, 1.0, 0.48, 0.10);

    // W inner bench (topY = 2.8)
    addBox(-18.5, 2.8,  -2.5, 8.5, 4.6, 10.5, 0.23, 0.10, 0.08, 0, 0.5, 1);
    addBox(-15.2, 5.0,  -4.8, 1.4, 2.2, 3.8, 0.31, 0.13, 0.09, 0.04, 0.5, 0);

    // E inner bench (topY = 2.2)
    addBox( 18.5, 2.2,  -1.5, 8.5, 4.4, 10.5, 0.23, 0.10, 0.08, 0, 0.5, 1);
    addBox( 15.2, 4.3,   1.2, 1.4, 2.1, 3.8, 0.31, 0.13, 0.09, 0.04, 0.5, 0);

    // NW inner bench (topY = 4.2)
    addBox(-13.0, 4.2, -16.5, 9.5, 5.0, 8.5, 0.24, 0.11, 0.08, 0, 0.5, 1);
    addBox(-10.5, 6.4, -14.0, 3.6, 2.2, 1.4, 0.31, 0.13, 0.09, 0.04, 0.5, 0);
    addJumpPadWithColor(-15.2, 4.2, -18.2, 23.0, 1.0, 0.48, 0.10);

    // NE inner bench (topY = 3.6)
    addBox( 13.5, 3.6, -16.0, 9.5, 4.8, 8.5, 0.24, 0.11, 0.08, 0, 0.5, 1);
    addBox( 10.8, 5.8, -13.6, 3.6, 2.2, 1.4, 0.31, 0.13, 0.09, 0.04, 0.5, 0);
    addJumpPadWithColor( 15.6, 3.6, -17.8, 23.5, 1.0, 0.48, 0.10);

    // ------------------------------------------------------------------
    // 3. OUTER CRATER RIM DECKS (360-degree elevated ring, topY = 6.0-12.8)
    // ------------------------------------------------------------------
    // South Crater Rim Arrival Terrace (wide 18x11m deck for 1P-4P spawn)
    addBox( 0.0,  6.0,  28.0, 18.0, 6.0, 11.0, 0.25, 0.11, 0.09, 0, 0.5, 1);
    addBox(-6.6,  8.3,  24.2,  2.6, 2.3,  1.6, 0.33, 0.14, 0.10, 0.04, 0.5, 0);
    addBox( 6.6,  8.3,  24.2,  2.6, 2.3,  1.6, 0.33, 0.14, 0.10, 0.04, 0.5, 0);
    addJumpPadWithColor( 6.8, 6.0, 29.8, 23.0, 1.0, 0.48, 0.10);
    addJumpPadWithColor(-6.8, 6.0, 29.8, 23.0, 1.0, 0.48, 0.10);

    // SW Rim Shoulder (topY = 7.5)
    addBox(-24.0,  7.5,  20.0, 13.0, 7.0, 11.0, 0.24, 0.10, 0.08, 0, 0.5, 1);
    addBox(-19.5,  9.8,  17.5,  1.6, 2.3,  4.0, 0.32, 0.13, 0.09, 0.04, 0.5, 0);
    addJumpPadWithColor(-26.8, 7.5, 22.0, 23.0, 1.0, 0.48, 0.10);

    // SE Rim Shoulder (topY = 7.2)
    addBox( 24.0,  7.2,  19.5, 13.0, 7.0, 11.0, 0.24, 0.10, 0.08, 0, 0.5, 1);
    addBox( 19.5,  9.5,  17.0,  1.6, 2.3,  4.0, 0.32, 0.13, 0.09, 0.04, 0.5, 0);
    addJumpPadWithColor( 26.8, 7.2, 21.5, 23.5, 1.0, 0.48, 0.10);

    // W Rim Ridge (topY = 9.0)
    addBox(-31.0,  9.0,  -2.5, 11.0, 8.2, 16.0, 0.25, 0.11, 0.09, 0, 0.5, 1);
    addBox(-27.0, 11.4,  -1.0,  1.6, 2.4,  4.6, 0.33, 0.14, 0.10, 0.04, 0.5, 0);
    addJumpPadWithColor(-33.0, 9.0, -7.5, 23.5, 1.0, 0.48, 0.10);

    // E Rim Ridge (topY = 8.6)
    addBox( 31.0,  8.6,  -2.0, 11.0, 8.0, 16.0, 0.25, 0.11, 0.09, 0, 0.5, 1);
    addBox( 27.0, 11.0,  -3.5,  1.6, 2.4,  4.6, 0.33, 0.14, 0.10, 0.04, 0.5, 0);
    addJumpPadWithColor( 33.0, 8.6, -7.0, 23.5, 1.0, 0.48, 0.10);

    // NW Rim Crag Deck (topY = 10.6)
    addBox(-23.5, 10.6, -24.5, 13.0, 8.8, 11.0, 0.24, 0.10, 0.08, 0, 0.5, 1);
    addBox(-19.5, 13.0, -21.2,  3.8, 2.4,  1.5, 0.32, 0.13, 0.09, 0.04, 0.5, 0);
    addJumpPadWithColor(-26.5, 10.6, -26.5, 22.5, 1.0, 0.48, 0.10);

    // NE Rim Crag Deck (topY = 9.8)
    addBox( 23.5,  9.8, -24.0, 13.0, 8.4, 11.0, 0.24, 0.10, 0.08, 0, 0.5, 1);
    addBox( 19.5, 12.2, -20.8,  3.8, 2.4,  1.5, 0.32, 0.13, 0.09, 0.04, 0.5, 0);
    addJumpPadWithColor( 26.5,  9.8, -26.0, 23.0, 1.0, 0.48, 0.10);

    // North Summit Crater Rim (highest vantage overlooking entire caldera, topY = 12.8)
    addBox( 0.0, 12.8, -32.0, 20.0, 10.5, 11.0, 0.26, 0.11, 0.09, 0, 0.5, 1);
    addBox(-6.5, 15.2, -28.0,  3.8,  2.4,  1.5, 0.34, 0.14, 0.10, 0.04, 0.5, 0);
    addBox( 6.5, 15.2, -28.0,  3.8,  2.4,  1.5, 0.34, 0.14, 0.10, 0.04, 0.5, 0);
    // Twin jagged volcanic summit horn spires framing the North Rim
    addBox(-11.2, 23.5, -35.8, 3.6, 10.7, 3.6, 0.15, 0.07, 0.07, 0.04, 0.4, 0);
    addBox(-11.2, 25.0, -35.8, 1.9,  1.5, 1.9, 1.0,  0.46, 0.10, 0.94, 0,   0);
    addBox( 11.2, 22.8, -35.8, 3.6, 10.0, 3.6, 0.15, 0.07, 0.07, 0.04, 0.4, 0);
    addBox( 11.2, 24.3, -35.8, 1.9,  1.5, 1.9, 1.0,  0.46, 0.10, 0.94, 0,   0);

    // ------------------------------------------------------------------
    // 4. JAGGED OUTER CALDERA PEAK WALLS (visual volcanic rim silhouette)
    // ------------------------------------------------------------------
    addBox(-36.5, 17.5,  13.5, 5.5, 18.0, 12.0, 0.16, 0.08, 0.07, 0, 0.35, 0);
    addBox(-38.0, 22.0,  -9.0, 6.0, 21.0, 11.0, 0.15, 0.07, 0.07, 0, 0.35, 0);
    addBox(-33.5, 24.0, -29.0, 8.5, 22.0,  7.5, 0.14, 0.07, 0.06, 0, 0.35, 0);
    addBox( 36.5, 16.5,  12.5, 5.5, 17.0, 12.0, 0.16, 0.08, 0.07, 0, 0.35, 0);
    addBox( 38.0, 21.0,  -9.5, 6.0, 20.0, 11.0, 0.15, 0.07, 0.07, 0, 0.35, 0);
    addBox( 33.5, 23.0, -28.5, 8.5, 21.0,  7.5, 0.14, 0.07, 0.06, 0, 0.35, 0);
    addBox(  0.0, 18.8, -39.5, 26.0, 16.0, 5.0, 0.14, 0.07, 0.06, 0, 0.35, 0);
    addBox(-16.0, 16.2,  34.5, 11.0, 14.0, 5.0, 0.16, 0.08, 0.07, 0, 0.35, 0);
    addBox( 16.0, 15.8,  34.5, 11.0, 13.5, 5.0, 0.16, 0.08, 0.07, 0, 0.35, 0);

    // ------------------------------------------------------------------
    // 5. 12 IRREGULARLY MOVING LIFTS (yellow neon top 4 edges, style = 4)
    // ------------------------------------------------------------------
    // 4 Low Crater-Mouth Crossing Lifts over the magma throat
    addLift(  0.0,  0.4,  11.5, 5.8, 1.4, 5.8, { ampX: 4.0, ampY: 2.4, ampZ: 2.0, freqA: 0.74, freqB: 1.43, freqC: 0.57, phaseA: 0.3, phaseB: 1.9, phaseC: 0.8 });
    addLift( -6.5,  1.2,  -1.5, 5.6, 1.4, 5.6, { ampX: 2.4, ampY: 2.8, ampZ: 3.4, freqA: 0.68, freqB: 1.52, freqC: 0.49, phaseA: 1.4, phaseB: 0.6, phaseC: 2.1 });
    addLift(  6.8,  0.8,  -2.5, 5.6, 1.4, 5.6, { ampX: 2.6, ampY: 3.0, ampZ: 3.2, freqA: 0.79, freqB: 1.38, freqC: 0.61, phaseA: 2.2, phaseB: 1.1, phaseC: 0.4 });
    addLift(  0.0,  2.2, -13.5, 5.8, 1.4, 5.8, { ampX: 4.2, ampY: 2.6, ampZ: 2.2, freqA: 0.64, freqB: 1.47, freqC: 0.52, phaseA: 0.9, phaseB: 2.7, phaseC: 1.5 });

    // 5 Mid-Bowl Slope Lifts linking inner benches to outer crater rim
    addLift(-14.0,  4.8,  20.5, 5.8, 1.4, 5.8, { ampX: 2.8, ampY: 3.2, ampZ: 2.4, freqA: 0.71, freqB: 1.61, freqC: 0.46, phaseA: 1.8, phaseB: 0.2, phaseC: 2.5 });
    addLift( 14.0,  4.5,  20.0, 5.8, 1.4, 5.8, { ampX: 2.8, ampY: 3.2, ampZ: 2.4, freqA: 0.82, freqB: 1.34, freqC: 0.58, phaseA: 0.5, phaseB: 2.3, phaseC: 1.1 });
    addLift(-24.0,  6.8,   8.0, 5.8, 1.4, 5.8, { ampX: 2.4, ampY: 3.8, ampZ: 3.2, freqA: 0.66, freqB: 1.55, freqC: 0.44, phaseA: 2.9, phaseB: 1.3, phaseC: 0.2 });
    addLift( 24.0,  6.2,   8.0, 5.8, 1.4, 5.8, { ampX: 2.4, ampY: 3.8, ampZ: 3.2, freqA: 0.76, freqB: 1.41, freqC: 0.53, phaseA: 1.1, phaseB: 2.9, phaseC: 1.8 });
    addLift(-14.5,  8.8, -24.5, 5.8, 1.4, 5.8, { ampX: 3.0, ampY: 3.4, ampZ: 2.6, freqA: 0.69, freqB: 1.58, freqC: 0.51, phaseA: 2.5, phaseB: 0.8, phaseC: 2.3 });

    // 3 High Over-Crater Lifts floating across the upper caldera
    addLift( 14.5,  8.6, -24.0, 5.8, 1.4, 5.8, { ampX: 3.0, ampY: 3.6, ampZ: 2.6, freqA: 0.73, freqB: 1.45, freqC: 0.48, phaseA: 0.7, phaseB: 1.6, phaseC: 2.9 });
    addLift(-22.5, 11.8, -13.0, 5.6, 1.4, 5.6, { ampX: 2.6, ampY: 4.0, ampZ: 2.8, freqA: 0.62, freqB: 1.39, freqC: 0.55, phaseA: 2.0, phaseB: 0.4, phaseC: 1.2 });
    addLift( 22.5, 11.4, -12.5, 5.6, 1.4, 5.6, { ampX: 2.6, ampY: 4.0, ampZ: 2.8, freqA: 0.77, freqB: 1.51, freqC: 0.47, phaseA: 1.2, phaseB: 2.4, phaseC: 0.6 });

    // ------------------------------------------------------------------
    // 6. 6 STATIC HIGH-ALTITUDE BAR PLATFORMS (aerial grapple & sniper beams)
    // ------------------------------------------------------------------
    addBox(  0.0, 17.8,  15.0, 15.0, 1.1, 2.0, 0.27, 0.13, 0.10, 0.03, 0.6, 1);
    addBox(-21.0, 19.2,   2.0,  2.0, 1.1, 14.0, 0.27, 0.13, 0.10, 0.03, 0.6, 1);
    addBox( 21.0, 18.8,   2.0,  2.0, 1.1, 14.0, 0.27, 0.13, 0.10, 0.03, 0.6, 1);
    addBox(  0.0, 21.0, -18.5, 16.0, 1.1, 2.0, 0.26, 0.12, 0.10, 0.03, 0.6, 1);
    addBox(-16.0, 22.0, -20.5,  2.0, 1.1, 12.0, 0.26, 0.12, 0.10, 0.03, 0.6, 1);
    addBox( 16.0, 21.6, -20.0,  2.0, 1.1, 12.0, 0.26, 0.12, 0.10, 0.03, 0.6, 1);

    // ------------------------------------------------------------------
    // 7. ENERGY ITEM SPAWNS (12)
    // ------------------------------------------------------------------
    crystalSpawns.push({ x:   0.0, y:  7.45, z:  24.5 });
    crystalSpawns.push({ x: -13.5, y:  2.85, z:  11.5 });
    crystalSpawns.push({ x:  13.5, y:  2.45, z:  11.0 });
    crystalSpawns.push({ x: -18.5, y:  4.25, z:  -2.5 });
    crystalSpawns.push({ x:  18.5, y:  3.65, z:  -1.5 });
    crystalSpawns.push({ x: -13.0, y:  5.65, z: -16.5 });
    crystalSpawns.push({ x:  13.5, y:  5.05, z: -16.0 });
    crystalSpawns.push({ x: -24.0, y:  8.95, z:  20.0 });
    crystalSpawns.push({ x:  24.0, y:  8.65, z:  19.5 });
    crystalSpawns.push({ x: -31.0, y: 10.45, z:  -2.5 });
    crystalSpawns.push({ x:  31.0, y: 10.05, z:  -2.0 });
    crystalSpawns.push({ x:   0.0, y: 14.25, z: -32.0 });

    // ------------------------------------------------------------------
    // 8. ENEMY SPAWN ANCHORS (10)
    // ------------------------------------------------------------------
    enemySpawns.push({ x: -13.5, y:  6.0, z:  11.5 });
    enemySpawns.push({ x:  13.5, y:  5.6, z:  11.0 });
    enemySpawns.push({ x: -18.5, y:  7.5, z:  -2.5 });
    enemySpawns.push({ x:  18.5, y:  7.0, z:  -1.5 });
    enemySpawns.push({ x: -13.0, y:  9.0, z: -16.5 });
    enemySpawns.push({ x:  13.5, y:  8.5, z: -16.0 });
    enemySpawns.push({ x: -31.0, y: 13.5, z:  -2.5 });
    enemySpawns.push({ x:  31.0, y: 13.0, z:  -2.0 });
    enemySpawns.push({ x:   0.0, y: 17.0, z: -30.5 });
    enemySpawns.push({ x:   0.0, y:  9.5, z:  -2.0 });
  }

  function addGiantMushroom(cx, baseY, cz, stalkH, stalkW, capW, capH) {
    var capBottom = baseY + stalkH;
    var capTop = capBottom + capH;
    // Metallic silver stalk + wide flared base
    addBox(cx, capBottom, cz, stalkW, stalkH, stalkW, 0.66, 0.70, 0.77, 0.05, 0.35, 0);
    addBox(cx, baseY + 1.4, cz, stalkW * 1.45, 1.4, stalkW * 1.45, 0.56, 0.60, 0.68, 0.03, 0.35, 0);
    // Glowing toxic violet under-gills
    addBox(cx, capBottom + 0.45, cz, capW * 0.86, 0.55, capW * 0.86, 0.76, 0.24, 0.92, 0.45, 0.4, 0);
    // Main playable silver-chrome poison mushroom cap
    addBox(cx, capTop, cz, capW, capH, capW, 0.76, 0.80, 0.87, 0.08, 0.5, 1);
    // Domed upper crown tier
    addBox(cx, capTop + capH * 0.55, cz, capW * 0.68, capH * 0.55, capW * 0.68, 0.84, 0.88, 0.94, 0.10, 0.45, 0);
    // Toxic neon-magenta warning spots on the silver cap
    var sp = capW * 0.26;
    var spY = capTop + 0.18;
    addBox(cx + sp, spY, cz + sp * 0.7, capW * 0.14, 0.24, capW * 0.14, 0.84, 0.28, 1.0, 0.68, 0, 0);
    addBox(cx - sp, spY, cz - sp * 0.6, capW * 0.13, 0.24, capW * 0.13, 0.62, 0.96, 0.76, 0.58, 0, 0);
    addBox(cx + sp * 0.3, capTop + capH * 0.55 + 0.18, cz - sp * 0.4, capW * 0.12, 0.22, capW * 0.12, 0.88, 0.32, 1.0, 0.72, 0, 0);
  }

  function buildPyramidStage() {
    // LV4: Golden Solar Stepped Great Pyramid Arena
    spawnPoint.x = 0; spawnPoint.y = 0.5; spawnPoint.z = 28.0;
    stageBounds.minX = -58; stageBounds.maxX = 58;
    stageBounds.minZ = -58; stageBounds.maxZ = 58;
    stageBounds.minY = -26; stageBounds.maxY = 50;

    // 1. South Arrival Causeway & Twin Obelisks
    addBox(0, 0, 26.5, 16, 3.0, 12, 0.68, 0.54, 0.22, 0.04, 0.5, 1);
    addBox(0, -3.0, 26.5, 11, 3.6, 8, 0.42, 0.32, 0.12, 0, 0, 0);
    addBox(-6.6, 9.5, 22.0, 2.0, 9.5, 2.0, 0.78, 0.62, 0.20, 0.08, 0.45, 0);
    addBox(-6.6, 11.0, 22.0, 1.3, 1.5, 1.3, 1.0, 0.88, 0.26, 0.85, 0, 0);
    addBox( 6.6, 9.5, 22.0, 2.0, 9.5, 2.0, 0.78, 0.62, 0.20, 0.08, 0.45, 0);
    addBox( 6.6, 11.0, 22.0, 1.3, 1.5, 1.3, 1.0, 0.88, 0.26, 0.85, 0, 0);
    addJumpPadWithColor(-5.2, 0, 29.2, 22.0, 1.0, 0.84, 0.20);
    addJumpPadWithColor( 5.2, 0, 29.2, 22.0, 1.0, 0.84, 0.20);

    // 2. Central 5-Tier Stepped Great Pyramid at (0, *, -6)
    addBox(0,  0.0, -6, 38, 3.6, 38, 0.62, 0.49, 0.19, 0.03, 0.5, 1);
    addBox(0, -3.6, -6, 26, 4.2, 26, 0.38, 0.29, 0.10, 0, 0, 0);
    addBox(0,  3.2, -6, 29, 3.2, 29, 0.70, 0.56, 0.22, 0.04, 0.5, 1);
    addBox(0,  6.4, -6, 21, 3.2, 21, 0.78, 0.63, 0.24, 0.06, 0.5, 1);
    addBox(0,  9.6, -6, 13, 3.2, 13, 0.86, 0.70, 0.26, 0.08, 0.5, 1);
    addBox(0, 12.8, -6,  7, 3.2,  7, 0.94, 0.78, 0.28, 0.14, 0.5, 1);
    // Hovering Solar Capstone & Grapple Spire
    addBox(0, 19.6, -6, 2.2, 4.4, 2.2, 1.0, 0.88, 0.24, 0.72, 0.4, 0);
    addBox(0, 21.8, -6, 1.4, 1.4, 1.4, 1.0, 0.96, 0.56, 0.95, 0, 0);

    // 4 Corner Stair Pillars & Jump Pads on Pyramid Base
    addJumpPadWithColor( 16.0, 0.0,   9.8, 22.0, 1.0, 0.84, 0.20);
    addJumpPadWithColor(-16.0, 0.0,   9.8, 22.0, 1.0, 0.84, 0.20);
    addJumpPadWithColor( 16.0, 0.0, -21.8, 22.0, 1.0, 0.84, 0.20);
    addJumpPadWithColor(-16.0, 0.0, -21.8, 22.0, 1.0, 0.84, 0.20);

    // 3. 4 Surrounding Mini-Pyramid Sanctuaries
    var mini = [
      { x:  34, z:  -6, topY: 7.5 },
      { x: -34, z:  -6, topY: 7.5 },
      { x:   0, z: -40, topY: 9.0 },
      { x:  30, z:  22, topY: 6.0 },
      { x: -30, z:  22, topY: 6.0 }
    ];
    for (var i = 0; i < mini.length; i++) {
      var mp = mini[i];
      addBox(mp.x, mp.topY - 2.2, mp.z, 13, 2.4, 13, 0.58, 0.45, 0.17, 0.02, 0.5, 1);
      addBox(mp.x, mp.topY, mp.z, 8.5, 2.2, 8.5, 0.78, 0.62, 0.22, 0.06, 0.5, 1);
      addBox(mp.x, mp.topY + 6.4, mp.z, 1.8, 6.4, 1.8, 0.86, 0.70, 0.22, 0.10, 0.4, 0);
      addBox(mp.x, mp.topY + 7.5, mp.z, 1.2, 1.1, 1.2, 1.0, 0.90, 0.30, 0.86, 0, 0);
      addJumpPadWithColor(mp.x, mp.topY, mp.z + 2.6, 22.5, 1.0, 0.84, 0.20);
      crystalSpawns.push({ x: mp.x, y: mp.topY + 1.5, z: mp.z - 2.2 });
      enemySpawns.push({ x: mp.x, y: mp.topY + 5.2, z: mp.z });
    }

    // 4. 4 Floating Golden Solar Barge Lifts
    addLift( 23.0, 5.2,  -6.0, 5.6, 1.1, 5.6, { ampX: 1.5, ampY: 3.0, ampZ: 5.5, freqA: 0.62, phaseA: 0.4, r: 0.74, g: 0.58, b: 0.16, emissive: 0.14, style: 4 });
    addLift(-23.0, 5.2,  -6.0, 5.6, 1.1, 5.6, { ampX: 1.5, ampY: 3.0, ampZ: 5.5, freqA: 0.68, phaseA: 2.1, r: 0.74, g: 0.58, b: 0.16, emissive: 0.14, style: 4 });
    addLift( 16.0, 8.8, -28.0, 5.4, 1.1, 5.4, { ampX: 4.5, ampY: 2.4, ampZ: 1.8, freqA: 0.74, phaseA: 1.2, r: 0.74, g: 0.58, b: 0.16, emissive: 0.14, style: 4 });
    addLift(-16.0, 8.8, -28.0, 5.4, 1.1, 5.4, { ampX: 4.5, ampY: 2.4, ampZ: 1.8, freqA: 0.70, phaseA: 3.5, r: 0.74, g: 0.58, b: 0.16, emissive: 0.14, style: 4 });

    // Causeway & Pyramid Crystals
    crystalSpawns.push({ x:  0.0, y:  1.45, z: 22.0 });
    crystalSpawns.push({ x: 10.5, y:  4.65, z:  4.5 });
    crystalSpawns.push({ x:-10.5, y:  4.65, z:  4.5 });
    crystalSpawns.push({ x:  0.0, y: 14.30, z: -6.0 });
    crystalSpawns.push({ x:  6.0, y:  7.85, z: -12.0 });
    crystalSpawns.push({ x: -6.0, y:  7.85, z: -12.0 });

    // Inner Pyramid Enemy Spawns
    enemySpawns.push({ x:  11.0, y:  8.0, z:   5.0 });
    enemySpawns.push({ x: -11.0, y:  8.0, z:   5.0 });
    enemySpawns.push({ x:  10.0, y: 12.0, z: -16.0 });
    enemySpawns.push({ x: -10.0, y: 12.0, z: -16.0 });
    enemySpawns.push({ x:   0.0, y: 17.5, z:  -6.0 });
  }

  function buildFungusStage() {
    // LV5: Metallic Silver Poison-Mushroom Canopy Arena
    spawnPoint.x = 0; spawnPoint.y = 2.3; spawnPoint.z = 26.5;
    stageBounds.minX = -56; stageBounds.maxX = 56;
    stageBounds.minZ = -56; stageBounds.maxZ = 56;
    stageBounds.minY = -26; stageBounds.maxY = 50;

    // 1. South Silver Arrival Cap & Stepping Stalks
    addGiantMushroom(0, -11.5, 25.5, 11.5, 3.2, 13.5, 1.4);
    var southDomeTop = 1.4 + 1.4 * 0.55; // 2.17
    addJumpPad( 3.0, southDomeTop, 27.6, 22.0);
    addJumpPad(-3.0, southDomeTop, 27.6, 22.0);

    // 2. Central Colossal Mother-Shroom (silver basin floor partitioned around 3 recessed toxic swamps)
    addBox(0, -2.25, -4, 34, 2.75, 34, 0.14, 0.13, 0.18, 0.01, 0.25, 0);
    addBox(0, -5.0, -4, 22, 4.0, 22, 0.16, 0.18, 0.24, 0, 0, 0);
    // Non-overlapping topY=-2.0 floor strips with true recessed cutouts for the 3 poison pools
    addBox(0, -2.0, -19.4, 34.0, 0.25, 3.2, 0.24, 0.26, 0.32, 0.04, 0.5, 1);
    addBox(-10.75, -2.0, -14.5, 12.5, 0.25, 6.6, 0.24, 0.26, 0.32, 0.04, 0.5, 1);
    addBox(10.75, -2.0, -14.5, 12.5, 0.25, 6.6, 0.24, 0.26, 0.32, 0.04, 0.5, 1);
    addBox(0, -2.0, -4.45, 34.0, 0.25, 13.5, 0.24, 0.26, 0.32, 0.04, 0.5, 1);
    addBox(-15.55, -2.0, 5.5, 2.9, 0.25, 6.4, 0.24, 0.26, 0.32, 0.04, 0.5, 1);
    addBox(0, -2.0, 5.5, 13.8, 0.25, 6.4, 0.24, 0.26, 0.32, 0.04, 0.5, 1);
    addBox(15.55, -2.0, 5.5, 2.9, 0.25, 6.4, 0.24, 0.26, 0.32, 0.04, 0.5, 1);
    addBox(0, -2.0, 10.85, 34.0, 0.25, 4.3, 0.24, 0.26, 0.32, 0.04, 0.5, 1);
    // 3 Recessed Dark Toxic Spore Swamps (below floor level, constant damage hazards)
    var pools = [
      { x: -10.5, z:   5.5, w: 7.2, d: 6.4 },
      { x:  10.5, z:   5.5, w: 7.2, d: 6.4 },
      { x:   0.0, z: -14.5, w: 9.0, d: 6.6 }
    ];
    for (var pi = 0; pi < pools.length; pi++) {
      var pl = pools[pi];
      addBox(pl.x, -2.14, pl.z, pl.w, 0.14, pl.d, 0.18, 0.03, 0.24, 0.26, 0.12, 0);
      addBox(pl.x - pl.w * 0.22, -2.10, pl.z + pl.d * 0.16, pl.w * 0.28, 0.06, pl.d * 0.26, 0.42, 0.68, 0.06, 0.52, 0, 0);
      addBox(pl.x + pl.w * 0.20, -2.10, pl.z - pl.d * 0.18, pl.w * 0.22, 0.06, pl.d * 0.22, 0.34, 0.56, 0.05, 0.44, 0, 0);
      hazards.push({
        minX: pl.x - pl.w * 0.5, maxX: pl.x + pl.w * 0.5,
        minY: -2.35, maxY: -0.6,
        minZ: pl.z - pl.d * 0.5, maxZ: pl.z + pl.d * 0.5,
        cx: pl.x, cz: pl.z,
        damage: 18
      });
    }

    // Main playable Central Silver Mushroom rising from the toxic basin
    addGiantMushroom(0, -2.0, -4, 7.2, 4.2, 16.5, 1.8);
    // Tall central silver spire grapple anchor
    addBox(0, 15.8, -4, 2.0, 8.8, 2.0, 0.72, 0.78, 0.86, 0.12, 0.4, 0);
    addBox(0, 17.0, -4, 1.4, 1.2, 1.4, 0.88, 0.36, 1.0, 0.90, 0, 0);
    var centralDomeTop = 7.0 + 1.8 * 0.55; // 7.99
    addJumpPad( 3.9, centralDomeTop, -4.0, 22.5);
    addJumpPad(-3.9, centralDomeTop, -4.0, 22.5);

    // 3. Asymmetric Cluster of 10 Giant Silver Poison Mushrooms
    var shrooms = [
      { x: -24, z:  12, base: -4, sh: 7.5, sw: 2.8, cw: 11.5, ch: 1.5, jp: true },
      { x:  24, z:  12, base: -4, sh: 8.5, sw: 2.8, cw: 11.5, ch: 1.5, jp: true },
      { x: -28, z:  -9, base: -3, sh: 11.0, sw: 3.0, cw: 12.0, ch: 1.6, jp: false },
      { x:  28, z:  -9, base: -3, sh: 10.5, sw: 3.0, cw: 12.0, ch: 1.6, jp: false },
      { x: -16, z: -28, base: -2, sh: 12.5, sw: 2.8, cw: 11.0, ch: 1.5, jp: true },
      { x:  16, z: -28, base: -2, sh: 12.0, sw: 2.8, cw: 11.0, ch: 1.5, jp: true },
      { x:   0, z: -36, base: -1, sh: 14.5, sw: 3.2, cw: 12.5, ch: 1.7, jp: false },
      { x: -38, z:  -2, base: -2, sh: 15.0, sw: 2.4, cw:  9.0, ch: 1.4, jp: false },
      { x:  38, z:  -2, base: -2, sh: 14.0, sw: 2.4, cw:  9.0, ch: 1.4, jp: false },
      { x:   0, z:  11, base: -2, sh: 4.0,  sw: 2.4, cw:  9.5, ch: 1.2, jp: false }
    ];
    for (var si = 0; si < shrooms.length; si++) {
      var sh = shrooms[si];
      addGiantMushroom(sh.x, sh.base, sh.z, sh.sh, sh.sw, sh.cw, sh.ch);
      var capTop = sh.base + sh.sh + sh.ch;
      var domeTop = capTop + sh.ch * 0.55;
      if (sh.jp) addJumpPad(sh.x, domeTop, sh.z + 1.8, 22.0);
      crystalSpawns.push({ x: sh.x, y: domeTop + 1.5, z: sh.z - 1.4 });
      enemySpawns.push({ x: sh.x, y: capTop + 5.0, z: sh.z });
    }

    // 4. 4 Floating Silver Spore-Pod Lifts
    addLift( 16.0, 4.5,   6.0, 5.2, 1.0, 5.2, { ampX: 2.8, ampY: 2.8, ampZ: 3.2, freqA: 0.66, phaseA: 0.5, r: 0.72, g: 0.76, b: 0.84, emissive: 0.14, style: 1 });
    addLift(-16.0, 4.5,   6.0, 5.2, 1.0, 5.2, { ampX: 2.8, ampY: 2.8, ampZ: 3.2, freqA: 0.72, phaseA: 2.3, r: 0.72, g: 0.76, b: 0.84, emissive: 0.14, style: 1 });
    addLift( 19.0, 10.2, -18.5, 5.0, 1.0, 5.0, { ampX: 3.5, ampY: 2.4, ampZ: 2.4, freqA: 0.76, phaseA: 1.4, r: 0.72, g: 0.76, b: 0.84, emissive: 0.14, style: 1 });
    addLift(-19.0, 10.2, -18.5, 5.0, 1.0, 5.0, { ampX: 3.5, ampY: 2.4, ampZ: 2.4, freqA: 0.69, phaseA: 3.9, r: 0.72, g: 0.76, b: 0.84, emissive: 0.14, style: 1 });

    // Central Spawns
    crystalSpawns.push({ x:  4.2, y:  8.5, z: -8.0 });
    crystalSpawns.push({ x: -4.2, y:  8.5, z: -8.0 });
  }

  function buildAbyssStage() {
    // LV6: Royal-Purple Void Boss-Rush Citadel
    spawnPoint.x = 0; spawnPoint.y = 0.5; spawnPoint.z = 13.5;
    stageBounds.minX = -58; stageBounds.maxX = 58;
    stageBounds.minZ = -58; stageBounds.maxZ = 58;
    stageBounds.minY = -26; stageBounds.maxY = 52;

    // 1. Grand Amethyst Sanctum Core (32 x 32)
    addBox(0, 0, 0, 32, 3.6, 32, 0.28, 0.12, 0.44, 0.06, 0.5, 1);
    addBox(0, -3.6, 0, 20, 4.4, 20, 0.16, 0.06, 0.26, 0.02, 0, 0);

    // 4 Corner Amethyst Grapple Spires + Cover
    var cOff = 10.5;
    var corners = [
      { sx:  1, sz:  1 }, { sx: -1, sz:  1 },
      { sx:  1, sz: -1 }, { sx: -1, sz: -1 }
    ];
    for (var ci = 0; ci < corners.length; ci++) {
      var cr = corners[ci];
      addBox(cr.sx * cOff, 8.8, cr.sz * cOff, 2.5, 8.8, 2.5, 0.42, 0.16, 0.68, 0.18, 0.5, 0);
      addBox(cr.sx * cOff, 10.2, cr.sz * cOff, 1.5, 1.4, 1.5, 0.86, 0.36, 1.0, 0.92, 0, 0);
      addJumpPadWithColor(cr.sx * 13.2, 0, cr.sz * 13.2, 23.0, 0.78, 0.34, 1.0);
    }

    // Low cover monoliths on central sanctum
    addBox(-6.5, 2.4,  4.0, 2.6, 2.4, 1.4, 0.38, 0.14, 0.58, 0.08, 0.45, 0);
    addBox( 6.5, 2.4,  4.0, 2.6, 2.4, 1.4, 0.38, 0.14, 0.58, 0.08, 0.45, 0);
    addBox( 0.0, 2.6, -5.0, 4.8, 2.6, 1.6, 0.38, 0.14, 0.58, 0.08, 0.45, 0);

    // 2. 6 Elevated Void-Crystal Bastions in a Hexagonal Ring
    for (var bi = 0; bi < 6; bi++) {
      var ang = bi * (Math.PI / 3) - Math.PI * 0.5;
      var bx = Math.cos(ang) * 34;
      var bz = Math.sin(ang) * 34;
      var by = (bi % 2 === 0) ? 7.5 : 10.5;
      addBox(bx, by, bz, 12, 2.4, 12, 0.32, 0.13, 0.52, 0.08, 0.5, 1);
      addBox(bx, by + 7.2, bz, 2.0, 7.2, 2.0, 0.52, 0.18, 0.80, 0.20, 0.4, 0);
      addBox(bx, by + 8.5, bz, 1.3, 1.3, 1.3, 0.92, 0.40, 1.0, 0.92, 0, 0);
      addJumpPadWithColor(bx - Math.cos(ang) * 3.6, by, bz - Math.sin(ang) * 3.6, 23.0, 0.78, 0.34, 1.0);
      crystalSpawns.push({ x: bx + Math.cos(ang) * 2.5, y: by + 1.5, z: bz + Math.sin(ang) * 2.5 });
      enemySpawns.push({ x: bx, y: by + 5.2, z: bz });
    }

    // 3. 6 Moving Astral Purple Lifts
    for (var li = 0; li < 6; li++) {
      var lang = li * (Math.PI / 3);
      addLift(
        Math.cos(lang) * 23, 4.5 + (li % 2) * 3.0, Math.sin(lang) * 23,
        5.2, 1.0, 5.2,
        { ampX: 2.4, ampY: 2.8, ampZ: 2.4, freqA: 0.65 + (li % 3) * 0.12, phaseA: li * 1.05, r: 0.38, g: 0.14, b: 0.62, emissive: 0.22, style: 4 }
      );
    }

    // 4. 4 High Floating Void Monolith Bars
    addBox(  0, 16.5, -45, 12, 1.3, 3.2, 0.34, 0.12, 0.56, 0.12, 0.5, 1);
    addBox(  0, 16.5,  45, 12, 1.3, 3.2, 0.34, 0.12, 0.56, 0.12, 0.5, 1);
    addBox( 45, 16.5,   0, 3.2, 1.3, 12, 0.34, 0.12, 0.56, 0.12, 0.5, 1);
    addBox(-45, 16.5,   0, 3.2, 1.3, 12, 0.34, 0.12, 0.56, 0.12, 0.5, 1);

    // Central Sanctum Crystals & Enemy Anchors
    crystalSpawns.push({ x:  7.5, y: 1.45, z: -7.5 });
    crystalSpawns.push({ x: -7.5, y: 1.45, z: -7.5 });
    crystalSpawns.push({ x:  7.5, y: 1.45, z:  7.5 });
    crystalSpawns.push({ x: -7.5, y: 1.45, z:  7.5 });
    crystalSpawns.push({ x:  0.0, y: 18.0, z: -45.0 });
    crystalSpawns.push({ x:  0.0, y: 18.0, z:  45.0 });

    enemySpawns.push({ x:  14.0, y:  6.0, z: -12.0 });
    enemySpawns.push({ x: -14.0, y:  6.0, z: -12.0 });
    enemySpawns.push({ x:  14.0, y:  6.0, z:  12.0 });
    enemySpawns.push({ x: -14.0, y:  6.0, z:  12.0 });
  }

  function applyDarkStagePalette() {
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      if (b.style === 2) {
        // Jump pads: crimson-magenta neon
        b.r = 0.96; b.g = 0.16; b.b = 0.48;
        b.emissive = Math.max(b.emissive, 0.82);
      } else if (b.style === 4) {
        // Moving lifts: dark slate-obsidian body (neon edges handled by uDarkMode in shader)
        b.r = b.r * 0.36 + 0.08;
        b.g = b.g * 0.28 + 0.06;
        b.b = b.b * 0.40 + 0.11;
      } else if (b.emissive >= 0.4) {
        // Glowing accents, magma, spires & spots -> crimson-violet eclipse glow
        var lum = (b.r + b.g + b.b) / 3;
        b.r = Math.min(1.0, lum * 0.85 + 0.42);
        b.g = lum * 0.14;
        b.b = Math.min(1.0, b.b * 0.55 + 0.28);
        b.emissive = Math.min(1.0, b.emissive + 0.12);
      } else {
        // Structural terrain: cool dark gunmetal-slate to separate clearly from eclipse sky
        var sl = (b.r + b.g + b.b) / 3;
        b.r = b.r * 0.34 + sl * 0.12 + 0.105;
        b.g = b.g * 0.30 + sl * 0.12 + 0.105;
        b.b = b.b * 0.38 + sl * 0.14 + 0.145;
        if (b.grid > 0 && b.grid < 0.5) b.grid = 0.5;
      }
    }
  }

  function buildStage(stageId, isUra) {
    clearWorld();
    var valid = (stageId === 'forest' || stageId === 'volcano' || stageId === 'pyramid' || stageId === 'fungus' || stageId === 'abyss');
    currentStage = valid ? stageId : 'sky';
    if (currentStage === 'forest') {
      buildForestStage();
    } else if (currentStage === 'volcano') {
      buildVolcanoStage();
    } else if (currentStage === 'pyramid') {
      buildPyramidStage();
    } else if (currentStage === 'fungus') {
      buildFungusStage();
    } else if (currentStage === 'abyss') {
      buildAbyssStage();
    } else {
      buildSkyStage();
    }
    if (isUra) {
      applyDarkStagePalette();
    }
  }

  buildStage('sky');

  function rayVsAabb(ox, oy, oz, dx, dy, dz, b, maxDist) {
    var invDx = dx !== 0 ? 1 / dx : 1e9;
    var invDy = dy !== 0 ? 1 / dy : 1e9;
    var invDz = dz !== 0 ? 1 / dz : 1e9;

    var t1 = (b.minX - ox) * invDx;
    var t2 = (b.maxX - ox) * invDx;
    var tmin = Math.min(t1, t2);
    var tmax = Math.max(t1, t2);
    var nx = t1 < t2 ? -1 : 1, ny = 0, nz = 0;

    var t3 = (b.minY - oy) * invDy;
    var t4 = (b.maxY - oy) * invDy;
    var tymin = Math.min(t3, t4);
    var tymax = Math.max(t3, t4);
    if (tymin > tmin) {
      tmin = tymin;
      nx = 0; ny = t3 < t4 ? -1 : 1; nz = 0;
    }
    tmax = Math.min(tmax, tymax);

    var t5 = (b.minZ - oz) * invDz;
    var t6 = (b.maxZ - oz) * invDz;
    var tzmin = Math.min(t5, t6);
    var tzmax = Math.max(t5, t6);
    if (tzmin > tmin) {
      tmin = tzmin;
      nx = 0; ny = 0; nz = t5 < t6 ? -1 : 1;
    }
    tmax = Math.min(tmax, tzmax);

    if (tmax < 0 || tmin > tmax || tmin < 0 || tmin > maxDist) {
      return -1;
    }
    rayOut.nx = nx;
    rayOut.ny = ny;
    rayOut.nz = nz;
    return tmin;
  }

  window.SkyWorld = {
    AUTO_STEP_HEIGHT: AUTO_STEP_HEIGHT,
    boxes: boxes,
    jumpPads: jumpPads,
    crystalSpawns: crystalSpawns,
    enemySpawns: enemySpawns,
    lifts: lifts,
    hazards: hazards,
    spawnPoint: spawnPoint,
    stageBounds: stageBounds,

    buildStage: buildStage,

    getCurrentStage: function () {
      return currentStage;
    },

    clampGhostToBounds: function (state, radius, height) {
      var minX = stageBounds.minX + radius;
      var maxX = stageBounds.maxX - radius;
      var minZ = stageBounds.minZ + radius;
      var maxZ = stageBounds.maxZ - radius;
      var minY = stageBounds.minY;
      var maxY = stageBounds.maxY - height;
      if (state.x < minX) { state.x = minX; if (state.vx < 0) state.vx = 0; }
      else if (state.x > maxX) { state.x = maxX; if (state.vx > 0) state.vx = 0; }
      if (state.z < minZ) { state.z = minZ; if (state.vz < 0) state.vz = 0; }
      else if (state.z > maxZ) { state.z = maxZ; if (state.vz > 0) state.vz = 0; }
      if (state.y < minY) { state.y = minY; if (state.vy < 0) state.vy = 0; }
      else if (state.y > maxY) { state.y = maxY; if (state.vy > 0) state.vy = 0; }
    },

    checkHazardHit: function (px, py, pz, radius, height) {
      for (var i = 0; i < hazards.length; i++) {
        var h = hazards[i];
        if (
          px + radius > h.minX && px - radius < h.maxX &&
          py + height > h.minY && py < h.maxY &&
          pz + radius > h.minZ && pz - radius < h.maxZ
        ) {
          return h;
        }
      }
      return null;
    },

    update: function (timeSec, dt, playerState, radius, height) {
      if (lifts.length === 0) return;
      for (var i = 0; i < lifts.length; i++) {
        var lf = lifts[i];
        var oldX = lf.curX, oldY = lf.curY, oldZ = lf.curZ;
        var prevMaxY = lf.box.maxY;

        var hPrimary = Math.sin(timeSec * lf.freqA + lf.phaseA) * 0.64 + Math.sin(timeSec * lf.freqB + lf.phaseB) * 0.36;
        var hSway = Math.cos(timeSec * lf.freqC + lf.phaseC) * 0.68 + Math.sin(timeSec * lf.freqA * 1.13 + lf.phaseB) * 0.32;
        var newX = lf.baseX + hSway * lf.ampX;
        var newY = lf.baseY + hPrimary * lf.ampY;
        var newZ = lf.baseZ + (Math.sin(timeSec * lf.freqC + lf.phaseA) * 0.62 + Math.cos(timeSec * lf.freqB * 0.87 + lf.phaseC) * 0.38) * lf.ampZ;

        var dx = newX - oldX;
        var dy = newY - oldY;
        var dz = newZ - oldZ;

        lf.curX = newX; lf.curY = newY; lf.curZ = newZ;
        setBoxPos(lf.box, newX, newY, newZ);

        if (!playerState) continue;
        var b = lf.box;
        var onHoriz =
          playerState.x + radius > b.minX && playerState.x - radius < b.maxX &&
          playerState.z + radius > b.minZ && playerState.z - radius < b.maxZ;
        var wasOnHoriz =
          playerState.x + radius > b.minX - dx && playerState.x - radius < b.maxX - dx &&
          playerState.z + radius > b.minZ - dz && playerState.z - radius < b.maxZ - dz;

        if (wasOnHoriz && Math.abs(playerState.y - prevMaxY) <= 0.35 && playerState.vy <= 0.5) {
          // Carry player smoothly with the moving lift
          playerState.x += dx;
          playerState.z += dz;
          playerState.y = b.maxY;
        } else if (onHoriz && playerState.y < b.maxY && playerState.y + height > b.minY) {
          if (dy >= 0 && playerState.y >= b.maxY - 1.2) {
            playerState.y = b.maxY;
            if (playerState.vy < 0) playerState.vy = 0;
          } else if (dy < 0 && playerState.y + height <= b.minY + 1.0) {
            playerState.y = b.minY - height;
            if (playerState.vy > 0) playerState.vy = 0;
          }
        }
      }
    },

    pushRenderInstances: function (renderer) {
      var pass = renderer.PASS_OPAQUE;
      var cube = renderer.MESH_CUBE;
      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i];
        renderer.pushInstance(
          pass, cube,
          b.cx, b.cy, b.cz,
          b.sx, b.sy, b.sz,
          0, 0, 0,
          b.r, b.g, b.b, 1.0,
          b.emissive, b.grid, b.style
        );
      }
    },

    raycastStatic: function (ox, oy, oz, dx, dy, dz, maxDist) {
      var bestDist = maxDist;
      var bestNx = 0, bestNy = 0, bestNz = 0;
      var hit = false;

      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i];
        var d = rayVsAabb(ox, oy, oz, dx, dy, dz, b, bestDist);
        if (d >= 0 && d < bestDist) {
          bestDist = d;
          bestNx = rayOut.nx;
          bestNy = rayOut.ny;
          bestNz = rayOut.nz;
          hit = true;
        }
      }

      rayOut.hit = hit;
      if (hit) {
        rayOut.dist = bestDist;
        rayOut.x = ox + dx * bestDist;
        rayOut.y = oy + dy * bestDist;
        rayOut.z = oz + dz * bestDist;
        rayOut.nx = bestNx;
        rayOut.ny = bestNy;
        rayOut.nz = bestNz;
      }
      return rayOut;
    },

    pointInsideAnyBox: function (x, y, z, radius) {
      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i];
        if (
          x + radius > b.minX && x - radius < b.maxX &&
          y + radius > b.minY && y - radius < b.maxY &&
          z + radius > b.minZ && z - radius < b.maxZ
        ) {
          return true;
        }
      }
      return false;
    },

    // Resolves player AABB (feet at state.y, halfWidth = r, height = h) against static boxes
    resolvePlayer: function (state, dt, radius, height) {
      var maxSpeed = Math.max(Math.abs(state.vx), Math.abs(state.vy), Math.abs(state.vz));
      var steps = Math.max(1, Math.min(20, Math.ceil((maxSpeed * dt) / 0.35)));
      var subDt = dt / steps;
      var grounded = false;
      var hitPad = null;

      for (var s = 0; s < steps; s++) {
        // Horizontal X
        state.x += state.vx * subDt;
        for (var i = 0; i < boxes.length; i++) {
          var b = boxes[i];
          if (
            state.x + radius > b.minX && state.x - radius < b.maxX &&
            state.y + height > b.minY + 0.02 && state.y < b.maxY - 0.02 &&
            state.z + radius > b.minZ && state.z - radius < b.maxZ
          ) {
            var stepH = b.maxY - state.y;
            if (stepH > 0 && stepH <= AUTO_STEP_HEIGHT && state.vy <= 0.1 && canStepUp(state.x, b.maxY, state.z, radius, height, b)) {
              state.y = b.maxY;
              if (state.vy < 0) state.vy = 0;
              grounded = true;
            } else if (state.vx > 0) {
              state.x = b.minX - radius;
              state.vx = 0;
            } else if (state.vx < 0) {
              state.x = b.maxX + radius;
              state.vx = 0;
            }
          }
        }

        // Horizontal Z
        state.z += state.vz * subDt;
        for (i = 0; i < boxes.length; i++) {
          b = boxes[i];
          if (
            state.x + radius > b.minX && state.x - radius < b.maxX &&
            state.y + height > b.minY + 0.02 && state.y < b.maxY - 0.02 &&
            state.z + radius > b.minZ && state.z - radius < b.maxZ
          ) {
            var stepHZ = b.maxY - state.y;
            if (stepHZ > 0 && stepHZ <= AUTO_STEP_HEIGHT && state.vy <= 0.1 && canStepUp(state.x, b.maxY, state.z, radius, height, b)) {
              state.y = b.maxY;
              if (state.vy < 0) state.vy = 0;
              grounded = true;
            } else if (state.vz > 0) {
              state.z = b.minZ - radius;
              state.vz = 0;
            } else if (state.vz < 0) {
              state.z = b.maxZ + radius;
              state.vz = 0;
            }
          }
        }

        // Vertical Y
        state.y += state.vy * subDt;
        for (i = 0; i < boxes.length; i++) {
          b = boxes[i];
          if (
            state.x + radius > b.minX && state.x - radius < b.maxX &&
            state.z + radius > b.minZ && state.z - radius < b.maxZ
          ) {
            if (state.y < b.maxY && state.y + height > b.minY) {
              if (state.vy <= 0 && state.y >= b.maxY - 1.1) {
                state.y = b.maxY;
                state.vy = 0;
                grounded = true;
              } else if (state.vy > 0 && state.y + height <= b.minY + 1.1) {
                state.y = b.minY - height;
                state.vy = 0;
              }
            }
          }
        }

        // Invisible stage perimeter walls & ceiling (minY left open for fall death)
        var bMinX = stageBounds.minX + radius;
        var bMaxX = stageBounds.maxX - radius;
        var bMinZ = stageBounds.minZ + radius;
        var bMaxZ = stageBounds.maxZ - radius;
        var bMaxY = stageBounds.maxY - height;
        if (state.x < bMinX) { state.x = bMinX; if (state.vx < 0) state.vx = 0; }
        else if (state.x > bMaxX) { state.x = bMaxX; if (state.vx > 0) state.vx = 0; }
        if (state.z < bMinZ) { state.z = bMinZ; if (state.vz < 0) state.vz = 0; }
        else if (state.z > bMaxZ) { state.z = bMaxZ; if (state.vz > 0) state.vz = 0; }
        if (state.y > bMaxY) { state.y = bMaxY; if (state.vy > 0) state.vy = 0; }
      }

      // Check Jump Pads
      for (var p = 0; p < jumpPads.length; p++) {
        var jp = jumpPads[p];
        if (
          Math.abs(state.x - jp.x) <= jp.halfSize &&
          Math.abs(state.z - jp.z) <= jp.halfSize &&
          state.y >= jp.y - 0.2 && state.y <= jp.y + 0.9
        ) {
          hitPad = jp;
          break;
        }
      }

      state.grounded = grounded;
      return hitPad;
    },

    findFloorBelow: function (x, y, z) {
      var bestY = -999;
      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i];
        if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && b.maxY <= y + 0.2) {
          if (b.maxY > bestY) bestY = b.maxY;
        }
      }
      return bestY;
    }
  };
})();
