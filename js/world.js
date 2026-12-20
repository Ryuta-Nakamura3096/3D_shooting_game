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
  // Active stage spawn point & id
  var spawnPoint = { x: 0, y: 0.5, z: 10.5 };
  var currentStage = 'sky';

  // Reusable raycast output to avoid per-frame allocations
  var rayOut = { hit: false, dist: 0, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0 };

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
    var mainBox = addBox(cx, baseY, cz, sx, sy, sz, 0.30, 0.12, 0.09, 0.05, 0.6, 1);
    var trimBox = addBox(cx, baseY - sy, cz, sx + 0.3, 0.35, sz + 0.3, 1.0, 0.40, 0.08, 0.85, 0, 0);
    lifts.push({
      box: mainBox,
      trimBox: trimBox,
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

  function clearWorld() {
    boxes.length = 0;
    jumpPads.length = 0;
    crystalSpawns.length = 0;
    enemySpawns.length = 0;
    lifts.length = 0;
  }

  function buildSkyStage() {
    spawnPoint.x = 0; spawnPoint.y = 0.5; spawnPoint.z = 10.5;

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
    spawnPoint.x = 0; spawnPoint.y = 0.5; spawnPoint.z = 8.2;

    // 1. Narrower Mossy Central Sanctuary (20x20)
    addBox(0, 0, 0, 20, 3.0, 20, 0.14, 0.34, 0.20, 0, 0.5, 1);
    addBox(0, -3.0, 0, 12, 4.4, 12, 0.10, 0.20, 0.12, 0, 0, 0);

    // Tall Great-Tree Central Spire + Emerald Canopy Crown
    addBox(0, 10.5, 0, 2.6, 10.5, 2.6, 0.22, 0.20, 0.12, 0.04, 0.35, 0);
    addBox(0, 12.6, 0, 7.2, 2.1, 7.2, 0.12, 0.44, 0.22, 0.08, 0.4, 1);
    addBox(0, 14.2, 0, 4.2, 1.6, 4.2, 0.20, 0.88, 0.44, 0.55, 0, 0);

    // Dense staggered obstacles: 4 corner bark pillars + 4 cover walls (spawn at z=8.2 left clear)
    var pOff = 5.4;
    addBox( pOff, 3.8,  pOff, 1.9, 3.8, 1.9, 0.24, 0.22, 0.14, 0, 0.4, 0);
    addBox(-pOff, 3.8,  pOff, 1.9, 3.8, 1.9, 0.24, 0.22, 0.14, 0, 0.4, 0);
    addBox( pOff, 4.4, -pOff, 1.9, 4.4, 1.9, 0.24, 0.22, 0.14, 0, 0.4, 0);
    addBox(-pOff, 4.4, -pOff, 1.9, 4.4, 1.9, 0.24, 0.22, 0.14, 0, 0.4, 0);
    // Low moss walls for tight gunfight cover
    addBox(-6.6, 2.2, 0, 1.2, 2.2, 4.6, 0.16, 0.38, 0.22, 0.02, 0.5, 0);
    addBox( 6.6, 2.2, 0, 1.2, 2.2, 4.6, 0.16, 0.38, 0.22, 0.02, 0.5, 0);
    addBox(-2.8, 2.1, -5.2, 3.4, 2.1, 1.2, 0.16, 0.38, 0.22, 0.02, 0.5, 0);
    addBox( 2.8, 2.1, -5.2, 3.4, 2.1, 1.2, 0.16, 0.38, 0.22, 0.02, 0.5, 0);

    // 4 Corner Emerald Jump Pads
    addJumpPadWithColor( 8.2, 0,  8.2, 22.0, 0.22, 0.96, 0.52);
    addJumpPadWithColor(-8.2, 0,  8.2, 22.0, 0.22, 0.96, 0.52);
    addJumpPadWithColor( 8.2, 0, -8.2, 22.0, 0.22, 0.96, 0.52);
    addJumpPadWithColor(-8.2, 0, -8.2, 22.0, 0.22, 0.96, 0.52);

    crystalSpawns.push({ x:  4.6, y: 1.45, z: -2.2 });
    crystalSpawns.push({ x: -4.6, y: 1.45, z: -2.2 });

    // 2. Narrow Stepping Causeways with Barricades + 4 Narrower Outer Canopy Islands
    var cardinals = [
      { dx: 0, dz: -1, topY: 4.5 },
      { dx: 1, dz:  0, topY: 5.5 },
      { dx: 0, dz:  1, topY: 4.5 },
      { dx: -1, dz: 0, topY: 5.5 }
    ];

    for (var i = 0; i < cardinals.length; i++) {
      var c = cardinals[i];
      // Narrow stepping stones (3.2x3.2)
      addBox(c.dx * 14.2, c.topY * 0.42, c.dz * 14.2, 3.2, 1.1, 3.2, 0.18, 0.36, 0.20, 0.04, 0.5, 0);
      addBox(c.dx * 19.2, c.topY * 0.78, c.dz * 19.2, 3.2, 1.1, 3.2, 0.18, 0.36, 0.20, 0.04, 0.5, 0);
      // Small bridge barricade obstacle on the outer stone
      addBox(c.dx * 19.2 + c.dz * 0.9, c.topY * 0.78 + 1.5, c.dz * 19.2 + c.dx * 0.9,
        c.dx === 0 ? 1.1 : 0.9, 1.5, c.dx === 0 ? 0.9 : 1.1, 0.24, 0.20, 0.12, 0, 0.4, 0);

      // Narrower Outer Canopy Island (9.5x9.5)
      var ix = c.dx * 28;
      var iz = c.dz * 28;
      addBox(ix, c.topY, iz, 9.5, 2.2, 9.5, 0.14, 0.34, 0.19, 0, 0.5, 1);
      addJumpPadWithColor(ix, c.topY, iz, 23.0, 0.22, 0.96, 0.52);

      // Cover trunks & moss blocks flanking each canopy island
      if (c.dx === 0) {
        addBox(ix - 3.3, c.topY + 3.2, iz - 2.6, 1.4, 3.2, 1.4, 0.22, 0.18, 0.12, 0, 0.4, 0);
        addBox(ix + 3.3, c.topY + 2.4, iz + 2.4, 1.4, 2.4, 2.8, 0.16, 0.40, 0.22, 0.04, 0.5, 0);
      } else {
        addBox(ix - 2.6, c.topY + 3.2, iz - 3.3, 1.4, 3.2, 1.4, 0.22, 0.18, 0.12, 0, 0.4, 0);
        addBox(ix + 2.4, c.topY + 2.4, iz + 3.3, 2.8, 2.4, 1.4, 0.16, 0.40, 0.22, 0.04, 0.5, 0);
      }

      crystalSpawns.push({ x: ix + (c.dz * 2.4), y: c.topY + 1.5, z: iz + (c.dx * 2.4) });
      enemySpawns.push({ x: ix, y: c.topY + 4.5, z: iz });
    }

    // 3. 4 High Tree-Shrine Perches (8.0x8.0) + Tall Grapple Trees
    var diags = [
      { sx:  1, sz:  1, topY: 11.0 },
      { sx: -1, sz:  1, topY: 12.0 },
      { sx:  1, sz: -1, topY: 12.0 },
      { sx: -1, sz: -1, topY: 11.0 }
    ];

    for (var j = 0; j < diags.length; j++) {
      var d = diags[j];
      var hx = d.sx * 24;
      var hz = d.sz * 24;

      addBox(d.sx * 15.8, 5.4, d.sz * 15.8, 3.0, 1.0, 3.0, 0.18, 0.38, 0.22, 0.06, 0.5, 0);
      addBox(hx, d.topY, hz, 8.0, 2.0, 8.0, 0.13, 0.32, 0.18, 0, 0.5, 1);
      // Cover trunk on perch
      addBox(hx - d.sx * 2.4, d.topY + 2.6, hz - d.sz * 2.4, 1.3, 2.6, 1.3, 0.22, 0.20, 0.12, 0, 0.4, 0);

      // Tall Grapple Tree behind perch
      var mx = d.sx * 28.5;
      var mz = d.sz * 28.5;
      var monoTop = d.topY + 8.5;
      addBox(mx, monoTop, mz, 2.4, 8.5, 2.4, 0.22, 0.18, 0.11, 0.06, 0.4, 0);
      addBox(mx, monoTop + 1.5, mz, 4.4, 1.5, 4.4, 0.14, 0.52, 0.26, 0.14, 0.4, 1);
      addBox(mx, monoTop + 2.6, mz, 1.5, 1.1, 1.5, 0.24, 0.96, 0.50, 0.80, 0, 0);

      crystalSpawns.push({ x: hx, y: d.topY + 1.5, z: hz });
      enemySpawns.push({ x: hx, y: d.topY + 5.0, z: hz });
    }

    // 4. Outer High Grapple Boughs (6.0x6.0)
    addBox(0, 14.0, -42, 6.0, 1.5, 6.0, 0.16, 0.36, 0.20, 0.06, 0.5, 1);
    addBox(0, 14.0,  42, 6.0, 1.5, 6.0, 0.16, 0.36, 0.20, 0.06, 0.5, 1);
    addBox( 42, 14.0, 0, 6.0, 1.5, 6.0, 0.16, 0.36, 0.20, 0.06, 0.5, 1);
    addBox(-42, 14.0, 0, 6.0, 1.5, 6.0, 0.16, 0.36, 0.20, 0.06, 0.5, 1);
  }

  function buildVolcanoStage() {
    spawnPoint.x = 0; spawnPoint.y = 0.5; spawnPoint.z = 8.5;

    // 1. Central Caldera Platform (22x22)
    addBox(0, 0, 0, 22, 3.4, 22, 0.26, 0.10, 0.08, 0, 0.5, 1);
    addBox(0, -3.4, 0, 14, 4.4, 14, 0.18, 0.07, 0.05, 0.08, 0, 0);
    // Glowing magma rim strips under central platform
    addBox(0, -0.8, 0, 22.8, 0.55, 22.8, 1.0, 0.38, 0.08, 0.65, 0, 0);

    // Central Magma Obelisk Spire
    addBox(0, 8.8, 0, 2.5, 8.8, 2.5, 0.28, 0.11, 0.08, 0.12, 0.5, 0);
    addBox(0, 10.2, 0, 1.5, 1.4, 1.5, 1.0, 0.44, 0.08, 0.95, 0, 0);

    // 4 Basalt Cover Pillars
    var pOff = 6.4;
    addBox( pOff, 3.0,  pOff, 2.0, 3.0, 2.0, 0.34, 0.13, 0.09, 0.06, 0.5, 0);
    addBox(-pOff, 3.0,  pOff, 2.0, 3.0, 2.0, 0.34, 0.13, 0.09, 0.06, 0.5, 0);
    addBox( pOff, 3.0, -pOff, 2.0, 3.0, 2.0, 0.34, 0.13, 0.09, 0.06, 0.5, 0);
    addBox(-pOff, 3.0, -pOff, 2.0, 3.0, 2.0, 0.34, 0.13, 0.09, 0.06, 0.5, 0);

    // 4 Fiery Orange Jump Pads
    addJumpPadWithColor( 8.8, 0,  8.8, 22.5, 1.0, 0.48, 0.10);
    addJumpPadWithColor(-8.8, 0,  8.8, 22.5, 1.0, 0.48, 0.10);
    addJumpPadWithColor( 8.8, 0, -8.8, 22.5, 1.0, 0.48, 0.10);
    addJumpPadWithColor(-8.8, 0, -8.8, 22.5, 1.0, 0.48, 0.10);

    crystalSpawns.push({ x:  5.2, y: 1.45, z: -3.5 });
    crystalSpawns.push({ x: -5.2, y: 1.45, z: -3.5 });

    // 2. 4 Outer Colosseum Bastions + 4 Irregular Bridge Lifts
    var cardinals = [
      { dx: 0, dz: -1, topY: 5.5 },
      { dx: 1, dz:  0, topY: 5.5 },
      { dx: 0, dz:  1, topY: 5.5 },
      { dx: -1, dz: 0, topY: 5.5 }
    ];

    for (var i = 0; i < cardinals.length; i++) {
      var c = cardinals[i];
      var ix = c.dx * 34;
      var iz = c.dz * 34;

      // Irregular moving bridge lift between caldera & bastion
      addLift(c.dx * 19.5, 3.0, c.dz * 19.5, 6.2, 1.4, 6.2, {
        ampX: c.dz !== 0 ? 3.2 : 1.6,
        ampY: 2.8,
        ampZ: c.dx !== 0 ? 3.2 : 1.6,
        freqA: 0.72 + i * 0.11,
        freqB: 1.41 + i * 0.17,
        freqC: 0.59 + i * 0.09,
        phaseA: i * 1.3,
        phaseB: i * 2.1,
        phaseC: i * 0.8
      });

      addBox(ix, c.topY, iz, 12, 2.6, 12, 0.28, 0.11, 0.08, 0, 0.5, 1);
      addBox(ix, c.topY - 2.6, iz, 12.6, 0.5, 12.6, 1.0, 0.36, 0.06, 0.6, 0, 0);
      addJumpPadWithColor(ix, c.topY, iz, 23.0, 1.0, 0.48, 0.10);

      // Bastion cover walls
      if (c.dx === 0) {
        addBox(ix - 4.4, c.topY + 2.0, iz, 1.4, 2.0, 4.4, 0.38, 0.14, 0.09, 0.05, 0.5, 0);
        addBox(ix + 4.4, c.topY + 2.0, iz, 1.4, 2.0, 4.4, 0.38, 0.14, 0.09, 0.05, 0.5, 0);
      } else {
        addBox(ix, c.topY + 2.0, iz - 4.4, 4.4, 2.0, 1.4, 0.38, 0.14, 0.09, 0.05, 0.5, 0);
        addBox(ix, c.topY + 2.0, iz + 4.4, 4.4, 2.0, 1.4, 0.38, 0.14, 0.09, 0.05, 0.5, 0);
      }

      crystalSpawns.push({ x: ix + (c.dz * 3.0), y: c.topY + 1.5, z: iz + (c.dx * 3.0) });
      enemySpawns.push({ x: ix, y: c.topY + 4.5, z: iz });
    }

    // 3. 4 Diagonal Obsidian Grapple Spires + 4 Irregular Magma-Elevator Lifts
    var diags = [
      { sx:  1, sz:  1 },
      { sx: -1, sz:  1 },
      { sx:  1, sz: -1 },
      { sx: -1, sz: -1 }
    ];

    for (var j = 0; j < diags.length; j++) {
      var d = diags[j];
      // Magma elevator lift oscillating irregularly between Y=3 and Y=13 with horizontal sway
      addLift(d.sx * 22.5, 8.0, d.sz * 22.5, 6.4, 1.4, 6.4, {
        ampX: 2.8,
        ampY: 5.0,
        ampZ: 2.8,
        freqA: 0.63 + j * 0.13,
        freqB: 1.53 + j * 0.19,
        freqC: 0.47 + j * 0.11,
        phaseA: j * 1.7 + 0.4,
        phaseB: j * 2.5 + 1.1,
        phaseC: j * 1.2
      });

      // Tall Obsidian Grapple Spire
      var mx = d.sx * 31;
      var mz = d.sz * 31;
      addBox(mx, 18.5, mz, 3.0, 21.0, 3.0, 0.16, 0.08, 0.07, 0.08, 0.4, 0);
      addBox(mx, 20.0, mz, 1.8, 1.5, 1.8, 1.0, 0.46, 0.10, 0.95, 0, 0);

      crystalSpawns.push({ x: d.sx * 22.5, y: 14.5, z: d.sz * 22.5 });
      enemySpawns.push({ x: d.sx * 27, y: 13.5, z: d.sz * 27 });
    }

    // 4. 2 Mid-Air Flank Lifts moving in irregular 3D paths
    addLift( 42, 10.5, 0, 6.5, 1.4, 6.5, {
      ampX: 2.5, ampY: 4.0, ampZ: 7.5,
      freqA: 0.58, freqB: 1.31, freqC: 0.43,
      phaseA: 0.2, phaseB: 1.9, phaseC: 0.7
    });
    addLift(-42, 10.5, 0, 6.5, 1.4, 6.5, {
      ampX: 2.5, ampY: 4.0, ampZ: 7.5,
      freqA: 0.67, freqB: 1.49, freqC: 0.39,
      phaseA: 2.4, phaseB: 0.6, phaseC: 2.1
    });
  }

  function buildStage(stageId) {
    clearWorld();
    currentStage = (stageId === 'forest' || stageId === 'volcano') ? stageId : 'sky';
    if (currentStage === 'forest') {
      buildForestStage();
    } else if (currentStage === 'volcano') {
      buildVolcanoStage();
    } else {
      buildSkyStage();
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
    boxes: boxes,
    jumpPads: jumpPads,
    crystalSpawns: crystalSpawns,
    enemySpawns: enemySpawns,
    lifts: lifts,
    spawnPoint: spawnPoint,

    buildStage: buildStage,

    getCurrentStage: function () {
      return currentStage;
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
        setBoxPos(lf.trimBox, newX, newY - lf.sy, newZ);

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
      var steps = Math.max(1, Math.min(4, Math.ceil((maxSpeed * dt) / 0.35)));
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
            if (b.maxY - state.y <= 0.25 && state.vy <= 0) {
              state.y = b.maxY;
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
            if (b.maxY - state.y <= 0.25 && state.vy <= 0) {
              state.y = b.maxY;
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
