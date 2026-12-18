(function () {
  'use strict';

  // Static AABB boxes: { minX, minY, minZ, maxX, maxY, maxZ, cx, cy, cz, sx, sy, sz, r, g, b, emissive, grid, style }
  var boxes = [];
  // Jump pads: { x, y, z, r, boostY, boostFwd }
  var jumpPads = [];
  // Crystal spawn positions: { x, y, z }
  var crystalSpawns = [];
  // Enemy spawn anchors: { x, y, z }
  var enemySpawns = [];

  // Reusable raycast output to avoid per-frame allocations
  var rayOut = { hit: false, dist: 0, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0 };

  function addBox(cx, topY, cz, sx, sy, sz, r, g, b, emissive, grid, style) {
    var cy = topY - sy * 0.5;
    boxes.push({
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
    });
  }

  function addJumpPad(x, topY, z, boostY) {
    // Visual pad plate on platform surface
    addBox(x, topY + 0.14, z, 3.0, 0.14, 3.0, 0.15, 0.92, 1.0, 0.65, 0, 2);
    jumpPads.push({
      x: x,
      y: topY,
      z: z,
      halfSize: 1.75,
      boostY: boostY || 20.5
    });
  }

  function buildWorld() {
    boxes.length = 0;
    jumpPads.length = 0;
    crystalSpawns.length = 0;
    enemySpawns.length = 0;

    // 1. Central Core Island (topY = 0)
    addBox(0, 0, 0, 28, 3.2, 28, 0.22, 0.30, 0.42, 0, 0.5, 1);
    // Decorative under-keel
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
      // Stepping stones from central island
      addBox(c.dx * 17.5, c.topY * 0.42, c.dz * 17.5, 4.4, 1.2, 4.4, 0.26, 0.40, 0.55, 0.05, 0.5, 0);
      addBox(c.dx * 22.5, c.topY * 0.78, c.dz * 22.5, 4.4, 1.2, 4.4, 0.26, 0.40, 0.55, 0.05, 0.5, 0);

      // Cardinal Island Platform
      var ix = c.dx * 33;
      var iz = c.dz * 33;
      addBox(ix, c.topY, iz, 14, 2.4, 14, 0.24, 0.34, 0.48, 0, 0.5, 1);
      addJumpPad(ix, c.topY, iz, 22.5);

      // Low side walls for cover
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

      // Parkour floating step between central corner & high island
      addBox(d.sx * 19.5, 5.6, d.sz * 19.5, 4.2, 1.1, 4.2, 0.24, 0.44, 0.62, 0.08, 0.5, 0);

      // High Sanctuary Island
      addBox(hx, d.topY, hz, 11, 2.2, 11, 0.20, 0.34, 0.50, 0, 0.5, 1);

      // Tall Grapple Monolith rising above the island
      var mx = d.sx * 33.5;
      var mz = d.sz * 33.5;
      var monoTop = d.topY + 9.0;
      addBox(mx, monoTop, mz, 2.8, 9.0, 2.8, 0.18, 0.48, 0.68, 0.12, 0.5, 0);
      addBox(mx, monoTop + 1.2, mz, 1.6, 1.2, 1.6, 0.25, 0.92, 1.0, 0.85, 0, 0);

      crystalSpawns.push({ x: hx, y: d.topY + 1.5, z: hz });
      crystalSpawns.push({ x: mx, y: monoTop + 2.6, z: mz });
      enemySpawns.push({ x: hx, y: d.topY + 5.0, z: hz });
    }

    // 4. Outer High Floating Ring Platforms (for long grapple chains)
    addBox(0, 14.5, -49, 8, 1.6, 8, 0.22, 0.36, 0.52, 0.05, 0.5, 1);
    addBox(0, 14.5,  49, 8, 1.6, 8, 0.22, 0.36, 0.52, 0.05, 0.5, 1);
    addBox( 49, 14.5, 0, 8, 1.6, 8, 0.22, 0.36, 0.52, 0.05, 0.5, 1);
    addBox(-49, 14.5, 0, 8, 1.6, 8, 0.22, 0.36, 0.52, 0.05, 0.5, 1);
  }

  buildWorld();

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
