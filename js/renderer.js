(function () {
  'use strict';

  var FLOATS_PER_INST = 16;
  var MAX_INSTANCES_PER_BUCKET = 1536;

  // Mesh IDs
  var MESH_CUBE = 0;
  var MESH_OCTA = 1;
  var MESH_PRISM = 2;
  var MESH_COUNT = 3;

  // Pass IDs
  var PASS_OPAQUE = 0;
  var PASS_VFX = 1;
  var PASS_VIEWMODEL = 2;

  var gl = null;
  var canvas = null;
  var qualityScale = 1.0;

  var skyProgram = null;
  var instProgram = null;
  var skyVao = null;

  var meshes = [];
  // Buckets: [pass][meshId] -> { data: Float32Array, count: number }
  var buckets = [];

  // Reusable projection & view matrices (column-major Float32Array)
  var projMat = new Float32Array(16);
  var viewMat = new Float32Array(16);
  var vpMat = new Float32Array(16);
  var vmProjMat = new Float32Array(16);

  var camPos = new Float32Array(3);
  var camForward = new Float32Array(3);
  var camRight = new Float32Array(3);
  var camUp = new Float32Array(3);

  var lastFovRad = -1;
  var lastAspect = -1;
  var lastDrawCalls = 0;
  var lastInstanceCount = 0;

  var THEMES = {
    sky: {
      skyZenith: [0.06, 0.17, 0.36],
      skyHorizon: [0.42, 0.72, 0.92],
      skyAbyss: [0.03, 0.06, 0.13],
      skyBand: [0.32, 0.68, 0.88],
      skyCloud: [0.55, 0.85, 1.0],
      gridTint: [0.04, 0.14, 0.22],
      trimCol: [0.22, 0.85, 1.0],
      ambBot: [0.16, 0.22, 0.34],
      ambTop: [0.46, 0.62, 0.80],
      rimCol: [0.30, 0.75, 1.0],
      fogCol: [0.36, 0.64, 0.84],
      sunDir: [0.48, 0.78, 0.39]
    },
    forest: {
      skyZenith: [0.04, 0.20, 0.12],
      skyHorizon: [0.30, 0.66, 0.44],
      skyAbyss: [0.02, 0.08, 0.05],
      skyBand: [0.24, 0.64, 0.38],
      skyCloud: [0.50, 0.92, 0.62],
      gridTint: [0.04, 0.16, 0.08],
      trimCol: [0.28, 0.96, 0.54],
      ambBot: [0.12, 0.24, 0.15],
      ambTop: [0.42, 0.68, 0.48],
      rimCol: [0.28, 0.94, 0.52],
      fogCol: [0.24, 0.54, 0.35],
      sunDir: [0.42, 0.82, 0.38]
    },
    volcano: {
      skyZenith: [0.11, 0.09, 0.10],
      skyHorizon: [0.36, 0.27, 0.24],
      skyAbyss: [0.12, 0.07, 0.06],
      skyBand: [0.42, 0.28, 0.22],
      skyCloud: [0.46, 0.36, 0.32],
      gridTint: [0.18, 0.10, 0.06],
      trimCol: [1.0, 0.52, 0.18],
      ambBot: [0.24, 0.18, 0.17],
      ambTop: [0.64, 0.56, 0.52],
      rimCol: [0.95, 0.58, 0.32],
      fogCol: [0.32, 0.24, 0.22],
      sunDir: [0.54, 0.72, 0.44]
    },
    pyramid: {
      skyZenith: [0.28, 0.22, 0.08],
      skyHorizon: [0.84, 0.68, 0.30],
      skyAbyss: [0.18, 0.12, 0.04],
      skyBand: [0.94, 0.76, 0.28],
      skyCloud: [1.0, 0.88, 0.46],
      gridTint: [0.26, 0.19, 0.06],
      trimCol: [1.0, 0.84, 0.24],
      ambBot: [0.34, 0.26, 0.12],
      ambTop: [0.86, 0.76, 0.48],
      rimCol: [1.0, 0.86, 0.34],
      fogCol: [0.64, 0.50, 0.24],
      sunDir: [0.56, 0.74, 0.36]
    },
    fungus: {
      skyZenith: [0.12, 0.14, 0.18],
      skyHorizon: [0.48, 0.52, 0.58],
      skyAbyss: [0.07, 0.08, 0.11],
      skyBand: [0.58, 0.62, 0.70],
      skyCloud: [0.76, 0.80, 0.88],
      gridTint: [0.14, 0.16, 0.20],
      trimCol: [0.82, 0.88, 0.96],
      ambBot: [0.20, 0.22, 0.26],
      ambTop: [0.68, 0.72, 0.78],
      rimCol: [0.84, 0.62, 0.96],
      fogCol: [0.38, 0.41, 0.47],
      sunDir: [0.44, 0.80, 0.42]
    },
    abyss: {
      skyZenith: [0.09, 0.03, 0.18],
      skyHorizon: [0.34, 0.14, 0.54],
      skyAbyss: [0.04, 0.01, 0.09],
      skyBand: [0.56, 0.20, 0.82],
      skyCloud: [0.76, 0.38, 1.0],
      gridTint: [0.16, 0.05, 0.26],
      trimCol: [0.78, 0.42, 1.0],
      ambBot: [0.18, 0.09, 0.28],
      ambTop: [0.56, 0.36, 0.78],
      rimCol: [0.86, 0.44, 1.0],
      fogCol: [0.24, 0.11, 0.38],
      sunDir: [0.46, 0.76, 0.44]
    }
  };
  function makeDarkTheme(base) {
    return {
      dark: 1.0,
      skyZenith: [0.048, 0.032, 0.088],
      skyHorizon: [base.skyHorizon[0] * 0.24 + 0.12, base.skyHorizon[1] * 0.16 + 0.065, base.skyHorizon[2] * 0.24 + 0.15],
      skyAbyss: [0.035, 0.022, 0.064],
      skyBand: [0.56, 0.12, 0.34],
      skyCloud: [0.72, 0.24, 0.48],
      gridTint: [0.14, 0.22, 0.30],
      trimCol: [
        Math.min(1.0, base.trimCol[0] * 0.65 + 0.35),
        Math.min(1.0, base.trimCol[1] * 0.72 + 0.24),
        Math.min(1.0, base.trimCol[2] * 0.70 + 0.38)
      ],
      ambBot: [0.18, 0.15, 0.24],
      ambTop: [0.48, 0.42, 0.58],
      rimCol: [
        Math.min(1.0, base.trimCol[0] * 0.55 + 0.45),
        Math.min(1.0, base.trimCol[1] * 0.55 + 0.30),
        Math.min(1.0, base.trimCol[2] * 0.60 + 0.40)
      ],
      fogCol: [base.fogCol[0] * 0.22 + 0.11, base.fogCol[1] * 0.14 + 0.055, base.fogCol[2] * 0.22 + 0.13],
      sunDir: base.sunDir
    };
  }
  var DARK_THEMES = {};
  for (var tk in THEMES) {
    THEMES[tk].dark = 0.0;
    DARK_THEMES[tk] = makeDarkTheme(THEMES[tk]);
  }
  var activeTheme = THEMES.sky;

  var SKY_VS = [
    '#version 300 es',
    'precision highp float;',
    'const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));',
    'out vec2 vNdc;',
    'void main() {',
    '  vec2 p = POS[gl_VertexID];',
    '  vNdc = p;',
    '  gl_Position = vec4(p, 0.9999, 1.0);',
    '}'
  ].join('\n');

  var SKY_FS = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 vNdc;',
    'uniform vec3 uCamForward;',
    'uniform vec3 uCamRight;',
    'uniform vec3 uCamUp;',
    'uniform float uTanHalfFov;',
    'uniform float uAspect;',
    'uniform vec3 uSunDir;',
    'uniform float uTime;',
    'uniform vec3 uSkyZenith;',
    'uniform vec3 uSkyHorizon;',
    'uniform vec3 uSkyAbyss;',
    'uniform vec3 uSkyBand;',
    'uniform vec3 uSkyCloud;',
    'uniform float uDarkMode;',
    'out vec4 outColor;',
    'void main() {',
    '  vec3 rd = normalize(uCamForward + uCamRight * (vNdc.x * uAspect * uTanHalfFov) + uCamUp * (vNdc.y * uTanHalfFov));',
    '  float y = rd.y;',
    '  vec3 col = y >= 0.0',
    '    ? mix(uSkyHorizon, uSkyZenith, pow(clamp(y, 0.0, 1.0), 0.58))',
    '    : mix(uSkyHorizon * 0.62, uSkyAbyss, pow(clamp(-y * 1.4, 0.0, 1.0), 0.55));',
    '  // Subtle drifting horizon band',
    '  float band = exp(-abs(y - 0.04) * 14.0) * 0.18;',
    '  col += uSkyBand * band;',
    '  // Sun disk & warm halo (or crimson solar eclipse in Dark/Ura mode)',
    '  float sunDot = max(dot(rd, normalize(uSunDir)), 0.0);',
    '  if (uDarkMode > 0.5) {',
    '    float corona = exp(-abs(sunDot - 0.9945) * 260.0);',
    '    col += vec3(0.95, 0.12, 0.34) * pow(sunDot, 16.0) * 0.52;',
    '    col += vec3(1.0, 0.24, 0.48) * corona * 1.35;',
    '    float core = smoothstep(0.9942, 0.9960, sunDot);',
    '    col = mix(col, vec3(0.015, 0.004, 0.025), core);',
    '  } else {',
    '    col += vec3(1.0, 0.78, 0.45) * pow(sunDot, 12.0) * 0.35;',
    '    col += vec3(1.0, 0.96, 0.86) * smoothstep(0.9965, 0.9992, sunDot) * 1.4;',
    '  }',
    '  // Subtle geometric sky grid far above',
    '  if (y > 0.08) {',
    '    vec2 skyUv = rd.xz / (y + 0.15) * 1.6 + vec2(uTime * 0.015, 0.0);',
    '    vec2 g = abs(fract(skyUv) - 0.5);',
    '    float cloud = smoothstep(0.35, 0.05, length(g)) * smoothstep(0.08, 0.45, y) * 0.08;',
    '    col += uSkyCloud * cloud;',
    '  }',
    '  outColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  var INST_VS = [
    '#version 300 es',
    'precision highp float;',
    'layout(location = 0) in vec3 aPos;',
    'layout(location = 1) in vec3 aNormal;',
    'layout(location = 2) in vec3 aInstPos;',
    'layout(location = 3) in vec3 aInstScale;',
    'layout(location = 4) in vec3 aInstRot;',
    'layout(location = 5) in vec4 aInstColor;',
    'layout(location = 6) in vec3 aInstMeta;',
    'uniform mat4 uViewProj;',
    'uniform vec3 uCamPos;',
    'out vec3 vWorldPos;',
    'out vec3 vLocalPos;',
    'out vec3 vScale;',
    'out vec3 vNormal;',
    'out vec4 vColor;',
    'out vec3 vMeta;',
    'out float vDist;',
    'mat3 rotYPR(vec3 r) {',
    '  float cy = cos(r.x), sy = sin(r.x);',
    '  float cp = cos(r.y), sp = sin(r.y);',
    '  float cr = cos(r.z), sr = sin(r.z);',
    '  // Yaw (Y) * Pitch (X) * Roll (Z)',
    '  mat3 my = mat3(cy, 0.0, -sy,  0.0, 1.0, 0.0,  sy, 0.0, cy);',
    '  mat3 mx = mat3(1.0, 0.0, 0.0,  0.0, cp, sp,  0.0, -sp, cp);',
    '  mat3 mz = mat3(cr, sr, 0.0,  -sr, cr, 0.0,  0.0, 0.0, 1.0);',
    '  return my * mx * mz;',
    '}',
    'void main() {',
    '  mat3 rot = rotYPR(aInstRot);',
    '  vec3 scaled = aPos * aInstScale;',
    '  vec3 worldPos = rot * scaled + aInstPos;',
    '  vec3 invS = 1.0 / max(abs(aInstScale), vec3(0.0001));',
    '  vec3 worldNorm = normalize(rot * (aNormal * invS));',
    '  vWorldPos = worldPos;',
    '  vLocalPos = scaled;',
    '  vScale = aInstScale;',
    '  vNormal = worldNorm;',
    '  vColor = aInstColor;',
    '  vMeta = aInstMeta;',
    '  vDist = length(worldPos - uCamPos);',
    '  gl_Position = uViewProj * vec4(worldPos, 1.0);',
    '}'
  ].join('\n');

  var INST_FS = [
    '#version 300 es',
    'precision highp float;',
    'in vec3 vWorldPos;',
    'in vec3 vLocalPos;',
    'in vec3 vScale;',
    'in vec3 vNormal;',
    'in vec4 vColor;',
    'in vec3 vMeta;',
    'in float vDist;',
    'uniform vec3 uCamPos;',
    'uniform vec3 uSunDir;',
    'uniform float uFogEnabled;',
    'uniform vec3 uGridTint;',
    'uniform vec3 uTrimCol;',
    'uniform vec3 uAmbBot;',
    'uniform vec3 uAmbTop;',
    'uniform vec3 uRimCol;',
    'uniform vec3 uFogCol;',
    'uniform float uDarkMode;',
    'out vec4 outColor;',
    'void main() {',
    '  vec3 N = normalize(vNormal);',
    '  vec3 V = normalize(uCamPos - vWorldPos);',
    '  vec3 L = normalize(uSunDir);',
    '  float emissive = vMeta.x;',
    '  float gridScale = vMeta.y;',
    '  float style = vMeta.z;',
    '  if (style > 2.5 && style < 3.5) {',
    '    outColor = vColor;',
    '    return;',
    '  }',
    '  vec3 baseCol = vColor.rgb;',
    '  // Anti-aliased procedural architectural grid on platforms',
    '  float gridLine = 0.0;',
    '  if (gridScale > 0.01) {',
    '    vec2 coord = abs(N.y) > 0.5 ? vWorldPos.xz : (abs(N.x) > 0.5 ? vWorldPos.zy : vWorldPos.xy);',
    '    vec2 uv = coord * gridScale;',
    '    vec2 grid = abs(fract(uv - 0.5) - 0.5) / max(fwidth(uv), vec2(0.0005));',
    '    float line = 1.0 - min(min(grid.x, grid.y), 1.0);',
    '    gridLine = line;',
    '    baseCol = mix(baseCol, baseCol * 1.32 + uGridTint, line * 0.65);',
    '    // Edge trim on platform tops (vivid neon lip on dark/ura mode; skipped on moving lifts style=4)',
    '    if (style < 3.5) {',
    '      if (uDarkMode > 0.5) {',
    '        if (N.y > 0.5) {',
    '          vec2 edgeDist = (vScale.xz * 0.5) - abs(vLocalPos.xz);',
    '          float minEdge = min(edgeDist.x, edgeDist.y);',
    '          float trim = 1.0 - smoothstep(0.10, 0.28, minEdge);',
    '          baseCol = mix(baseCol, uTrimCol, trim * 0.85);',
    '          emissive = max(emissive, trim * 0.82);',
    '        } else if (abs(N.y) < 0.5) {',
    '          float topDist = (vScale.y * 0.5) - vLocalPos.y;',
    '          float sideLip = 1.0 - smoothstep(0.08, 0.22, topDist);',
    '          baseCol = mix(baseCol, uTrimCol, sideLip * 0.78);',
    '          emissive = max(emissive, sideLip * 0.68);',
    '        }',
    '      } else if (abs(N.y) > 0.5) {',
    '        vec2 edgeDist = (vScale.xz * 0.5) - abs(vLocalPos.xz);',
    '        float minEdge = min(edgeDist.x, edgeDist.y);',
    '        float trim = 1.0 - smoothstep(0.12, 0.28, minEdge);',
    '        baseCol = mix(baseCol, uTrimCol, trim * 0.45);',
    '      }',
    '    }',
    '  }',
    '  // Moving lift: thick bright yellow neon ONLY along the 4 top edges',
    '  if (style > 3.5) {',
    '    float neonEdge = 0.0;',
    '    if (N.y > 0.5) {',
    '      vec2 edgeDist = (vScale.xz * 0.5) - abs(vLocalPos.xz);',
    '      float minEdge = min(edgeDist.x, edgeDist.y);',
    '      neonEdge = 1.0 - smoothstep(0.24, 0.42, minEdge);',
    '    } else if (abs(N.y) < 0.5) {',
    '      float topDist = (vScale.y * 0.5) - vLocalPos.y;',
    '      neonEdge = 1.0 - smoothstep(0.18, 0.30, topDist);',
    '    }',
    '    baseCol = mix(baseCol, mix(vec3(1.0, 0.94, 0.18), vec3(1.0, 0.20, 0.48), uDarkMode), neonEdge);',
    '    emissive = max(emissive, neonEdge * 0.96);',
    '  }',
    '  // Jump pad concentric rings',
    '  if (style > 1.5 && style < 2.5) {',
    '    float r = length(vLocalPos.xz) / max(vScale.x * 0.5, 0.01);',
    '    float ring = smoothstep(0.35, 0.42, r) * (1.0 - smoothstep(0.65, 0.72, r));',
    '    baseCol = mix(baseCol, vec3(0.9, 1.0, 1.0), ring * 0.65);',
    '  }',
    '  // Lighting: Hemisphere ambient + Sun diffuse + subtle Fresnel rim',
    '  float ndl = max(dot(N, L), 0.0);',
    '  float hemi = N.y * 0.5 + 0.5;',
    '  vec3 ambient = mix(uAmbBot, uAmbTop, hemi);',
    '  vec3 sunLight = vec3(1.05, 0.98, 0.88) * ndl * 0.85;',
    '  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.22;',
    '  vec3 lit = baseCol * (ambient + sunLight) + uRimCol * rim;',
    '  // Realistic glossy specular + Fresnel sky reflection on dark/ura platforms (matte seams)',
    '  if (uDarkMode > 0.5 && gridScale > 0.01) {',
    '    vec3 H = normalize(L + V);',
    '    float ndh = max(dot(N, H), 0.0);',
    '    float gloss = 1.0 - gridLine * 0.55;',
    '    float spec = (pow(ndh, 42.0) * 0.72 + pow(ndh, 10.0) * 0.22) * gloss;',
    '    vec3 reflDir = reflect(-V, N);',
    '    float fresnel = 0.06 + 0.94 * pow(1.0 - max(dot(N, V), 0.0), 4.0);',
    '    vec3 envCol = mix(uFogCol * 1.25, uRimCol * 0.90, clamp(reflDir.y * 0.8 + 0.35, 0.0, 1.0));',
    '    vec3 specCol = mix(vec3(0.95, 0.92, 1.0), uTrimCol, 0.35);',
    '    lit += specCol * spec + envCol * fresnel * 0.40 * gloss;',
    '  }',
    '  vec3 finalCol = mix(lit, baseCol * (1.15 + emissive * 0.6), clamp(emissive, 0.0, 1.0));',
    '  // Aerial distance fog matching horizon',
    '  if (uFogEnabled > 0.5) {',
    '    float fog = smoothstep(55.0, 195.0, vDist);',
    '    finalCol = mix(finalCol, uFogCol, fog * 0.88);',
    '  }',
    '  outColor = vec4(finalCol, vColor.a);',
    '}'
  ].join('\n');

  function compileShader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      var err = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error('Shader compile error: ' + err);
    }
    return s;
  }

  function createProgram(vsSrc, fsSrc) {
    var vs = compileShader(gl.VERTEX_SHADER, vsSrc);
    var fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
    var p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      var err = gl.getProgramInfoLog(p);
      gl.deleteProgram(p);
      throw new Error('Program link error: ' + err);
    }
    return p;
  }

  function buildCubeData() {
    // 24 vertices (4 per face with clean flat normals) + 36 indices
    var p = [
      // +Z
      -0.5,-0.5, 0.5,  0,0,1,   0.5,-0.5, 0.5,  0,0,1,   0.5, 0.5, 0.5,  0,0,1,  -0.5, 0.5, 0.5,  0,0,1,
      // -Z
       0.5,-0.5,-0.5,  0,0,-1, -0.5,-0.5,-0.5,  0,0,-1, -0.5, 0.5,-0.5,  0,0,-1,  0.5, 0.5,-0.5,  0,0,-1,
      // +Y
      -0.5, 0.5, 0.5,  0,1,0,   0.5, 0.5, 0.5,  0,1,0,   0.5, 0.5,-0.5,  0,1,0,  -0.5, 0.5,-0.5,  0,1,0,
      // -Y
      -0.5,-0.5,-0.5,  0,-1,0,  0.5,-0.5,-0.5,  0,-1,0,  0.5,-0.5, 0.5,  0,-1,0, -0.5,-0.5, 0.5,  0,-1,0,
      // +X
       0.5,-0.5, 0.5,  1,0,0,   0.5,-0.5,-0.5,  1,0,0,   0.5, 0.5,-0.5,  1,0,0,   0.5, 0.5, 0.5,  1,0,0,
      // -X
      -0.5,-0.5,-0.5, -1,0,0,  -0.5,-0.5, 0.5, -1,0,0,  -0.5, 0.5, 0.5, -1,0,0,  -0.5, 0.5,-0.5, -1,0,0
    ];
    var idx = [];
    for (var f = 0; f < 6; f++) {
      var o = f * 4;
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    return { verts: new Float32Array(p), indices: new Uint16Array(idx) };
  }

  function pushFlatTriangle(verts, idx, ax, ay, az, bx, by, bz, cx, cy, cz) {
    var ux = bx - ax, uy = by - ay, uz = bz - az;
    var vx = cx - ax, vy = cy - ay, vz = cz - az;
    var nx = uy * vz - uz * vy;
    var ny = uz * vx - ux * vz;
    var nz = ux * vy - uy * vx;
    var len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    var base = verts.length / 6;
    verts.push(ax, ay, az, nx, ny, nz);
    verts.push(bx, by, bz, nx, ny, nz);
    verts.push(cx, cy, cz, nx, ny, nz);
    idx.push(base, base + 1, base + 2);
  }

  function buildOctahedronData() {
    var verts = [];
    var idx = [];
    var top = [0, 0.5, 0];
    var bot = [0, -0.5, 0];
    var ring = [
      [0.5, 0, 0],
      [0, 0, 0.5],
      [-0.5, 0, 0],
      [0, 0, -0.5]
    ];
    for (var i = 0; i < 4; i++) {
      var a = ring[i];
      var b = ring[(i + 1) % 4];
      pushFlatTriangle(verts, idx, top[0], top[1], top[2], b[0], b[1], b[2], a[0], a[1], a[2]);
      pushFlatTriangle(verts, idx, bot[0], bot[1], bot[2], a[0], a[1], a[2], b[0], b[1], b[2]);
    }
    return { verts: new Float32Array(verts), indices: new Uint16Array(idx) };
  }

  function buildPrismData() {
    // Hexagonal crystal prism for energy crystals & sniper sentinels
    var verts = [];
    var idx = [];
    var sides = 6;
    var r = 0.5;
    for (var i = 0; i < sides; i++) {
      var a0 = (i / sides) * Math.PI * 2;
      var a1 = ((i + 1) / sides) * Math.PI * 2;
      var x0 = Math.cos(a0) * r, z0 = Math.sin(a0) * r;
      var x1 = Math.cos(a1) * r, z1 = Math.sin(a1) * r;
      // Top cap
      pushFlatTriangle(verts, idx, 0, 0.5, 0, x1, 0.25, z1, x0, 0.25, z0);
      // Side quad (2 tris)
      pushFlatTriangle(verts, idx, x0, 0.25, z0, x1, 0.25, z1, x1, -0.25, z1);
      pushFlatTriangle(verts, idx, x0, 0.25, z0, x1, -0.25, z1, x0, -0.25, z0);
      // Bottom cap
      pushFlatTriangle(verts, idx, 0, -0.5, 0, x0, -0.25, z0, x1, -0.25, z1);
    }
    return { verts: new Float32Array(verts), indices: new Uint16Array(idx) };
  }

  function createMeshResource(geo) {
    var vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    var vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, geo.verts, gl.STATIC_DRAW);

    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);

    var ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.indices, gl.STATIC_DRAW);

    var instVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instVbo);
    gl.bufferData(gl.ARRAY_BUFFER, MAX_INSTANCES_PER_BUCKET * FLOATS_PER_INST * 4, gl.DYNAMIC_DRAW);

    var stride = FLOATS_PER_INST * 4;
    // 2: aInstPos (3f)
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 0);
    gl.vertexAttribDivisor(2, 1);
    // 3: aInstScale (3f)
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, stride, 12);
    gl.vertexAttribDivisor(3, 1);
    // 4: aInstRot (3f)
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 3, gl.FLOAT, false, stride, 24);
    gl.vertexAttribDivisor(4, 1);
    // 5: aInstColor (4f)
    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 4, gl.FLOAT, false, stride, 36);
    gl.vertexAttribDivisor(5, 1);
    // 6: aInstMeta (3f)
    gl.enableVertexAttribArray(6);
    gl.vertexAttribPointer(6, 3, gl.FLOAT, false, stride, 52);
    gl.vertexAttribDivisor(6, 1);

    gl.bindVertexArray(null);

    return {
      vao: vao,
      instVbo: instVbo,
      indexCount: geo.indices.length
    };
  }

  function setPerspective(out, fovyRad, aspect, near, far) {
    var f = 1.0 / Math.tan(fovyRad * 0.5);
    var nf = 1.0 / (near - far);
    out[0] = f / aspect; out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
    out[8] = 0; out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
    out[12] = 0; out[13] = 0; out[14] = (2 * far * near) * nf; out[15] = 0;
  }

  function mulMat4(out, a, b) {
    for (var col = 0; col < 4; col++) {
      var b0 = b[col * 4], b1 = b[col * 4 + 1], b2 = b[col * 4 + 2], b3 = b[col * 4 + 3];
      out[col * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
  }

  function updateCameraMatrices(px, py, pz, yaw, pitch, fovDeg) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);

    // Forward vector: yaw=0 -> -Z
    var fx = -sy * cp;
    var fy = sp;
    var fz = -cy * cp;

    // Right vector: cross(forward, worldUp(0,1,0)) normalized
    var rx = cy;
    var ry = 0;
    var rz = -sy;

    // Up vector: cross(right, forward)
    var ux = ry * fz - rz * fy;
    var uy = rz * fx - rx * fz;
    var uz = rx * fy - ry * fx;

    camPos[0] = px; camPos[1] = py; camPos[2] = pz;
    camForward[0] = fx; camForward[1] = fy; camForward[2] = fz;
    camRight[0] = rx; camRight[1] = ry; camRight[2] = rz;
    camUp[0] = ux; camUp[1] = uy; camUp[2] = uz;

    // View matrix rows = right, up, -forward
    viewMat[0] = rx;  viewMat[1] = ux;  viewMat[2] = -fx;  viewMat[3] = 0;
    viewMat[4] = ry;  viewMat[5] = uy;  viewMat[6] = -fy;  viewMat[7] = 0;
    viewMat[8] = rz;  viewMat[9] = uz;  viewMat[10] = -fz; viewMat[11] = 0;
    viewMat[12] = -(rx * px + ry * py + rz * pz);
    viewMat[13] = -(ux * px + uy * py + uz * pz);
    viewMat[14] =  (fx * px + fy * py + fz * pz);
    viewMat[15] = 1;

    var aspect = canvas.width / Math.max(1, canvas.height);
    var fovRad = fovDeg * Math.PI / 180;
    if (fovRad !== lastFovRad || aspect !== lastAspect) {
      setPerspective(projMat, fovRad, aspect, 0.12, 320.0);
      setPerspective(vmProjMat, 62 * Math.PI / 180, aspect, 0.05, 12.0);
      lastFovRad = fovRad;
      lastAspect = aspect;
    }

    mulMat4(vpMat, projMat, viewMat);
    return { fovRad: fovRad, aspect: aspect };
  }

  function flushBucket(pass, meshId) {
    var b = buckets[pass][meshId];
    if (b.count === 0) return;
    var m = meshes[meshId];
    gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.instVbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data.subarray(0, b.count * FLOATS_PER_INST));
    gl.drawElementsInstanced(gl.TRIANGLES, m.indexCount, gl.UNSIGNED_SHORT, 0, b.count);
    lastDrawCalls++;
    lastInstanceCount += b.count;
  }

  var skyUniforms = {};
  var instUniforms = {};

  window.SkyRenderer = {
    MESH_CUBE: MESH_CUBE,
    MESH_OCTA: MESH_OCTA,
    MESH_PRISM: MESH_PRISM,
    PASS_OPAQUE: PASS_OPAQUE,
    PASS_VFX: PASS_VFX,
    PASS_VIEWMODEL: PASS_VIEWMODEL,

    init: function (canvasEl) {
      canvas = canvasEl;
      gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: true,
        stencil: false,
        powerPreference: 'high-performance'
      });

      if (!gl) {
        return {
          ok: false,
          reason: 'お使いのブラウザまたはGPU環境でWebGL2が利用できません。ハードウェアアクセラレーションが有効なPCブラウザで開いてください。'
        };
      }

      try {
        skyProgram = createProgram(SKY_VS, SKY_FS);
        instProgram = createProgram(INST_VS, INST_FS);
      } catch (e) {
        return { ok: false, reason: 'シェーダの初期化に失敗しました: ' + e.message };
      }

      skyVao = gl.createVertexArray();
      skyUniforms = {
        uCamForward: gl.getUniformLocation(skyProgram, 'uCamForward'),
        uCamRight: gl.getUniformLocation(skyProgram, 'uCamRight'),
        uCamUp: gl.getUniformLocation(skyProgram, 'uCamUp'),
        uTanHalfFov: gl.getUniformLocation(skyProgram, 'uTanHalfFov'),
        uAspect: gl.getUniformLocation(skyProgram, 'uAspect'),
        uSunDir: gl.getUniformLocation(skyProgram, 'uSunDir'),
        uTime: gl.getUniformLocation(skyProgram, 'uTime'),
        uSkyZenith: gl.getUniformLocation(skyProgram, 'uSkyZenith'),
        uSkyHorizon: gl.getUniformLocation(skyProgram, 'uSkyHorizon'),
        uSkyAbyss: gl.getUniformLocation(skyProgram, 'uSkyAbyss'),
        uSkyBand: gl.getUniformLocation(skyProgram, 'uSkyBand'),
        uSkyCloud: gl.getUniformLocation(skyProgram, 'uSkyCloud'),
        uDarkMode: gl.getUniformLocation(skyProgram, 'uDarkMode')
      };

      instUniforms = {
        uViewProj: gl.getUniformLocation(instProgram, 'uViewProj'),
        uCamPos: gl.getUniformLocation(instProgram, 'uCamPos'),
        uSunDir: gl.getUniformLocation(instProgram, 'uSunDir'),
        uFogEnabled: gl.getUniformLocation(instProgram, 'uFogEnabled'),
        uGridTint: gl.getUniformLocation(instProgram, 'uGridTint'),
        uTrimCol: gl.getUniformLocation(instProgram, 'uTrimCol'),
        uAmbBot: gl.getUniformLocation(instProgram, 'uAmbBot'),
        uAmbTop: gl.getUniformLocation(instProgram, 'uAmbTop'),
        uRimCol: gl.getUniformLocation(instProgram, 'uRimCol'),
        uFogCol: gl.getUniformLocation(instProgram, 'uFogCol'),
        uDarkMode: gl.getUniformLocation(instProgram, 'uDarkMode')
      };

      meshes = [
        createMeshResource(buildCubeData()),
        createMeshResource(buildOctahedronData()),
        createMeshResource(buildPrismData())
      ];

      buckets = [];
      for (var p = 0; p < 3; p++) {
        buckets[p] = [];
        for (var m = 0; m < MESH_COUNT; m++) {
          buckets[p][m] = {
            data: new Float32Array(MAX_INSTANCES_PER_BUCKET * FLOATS_PER_INST),
            count: 0
          };
        }
      }

      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      this.resize();
      return { ok: true };
    },

    setTheme: function (themeId, isUra) {
      activeTheme = (isUra ? DARK_THEMES[themeId] : THEMES[themeId]) || THEMES.sky;
    },

    setQuality: function (scale) {
      qualityScale = Math.max(0.5, Math.min(2.0, Number(scale) || 1.0));
      this.resize();
    },

    resize: function () {
      if (!canvas || !gl) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 1.25) * qualityScale;
      var w = Math.max(320, Math.floor(window.innerWidth * dpr));
      var h = Math.max(200, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
        lastAspect = -1;
      }
    },

    beginFrame: function () {
      for (var p = 0; p < 3; p++) {
        for (var m = 0; m < MESH_COUNT; m++) {
          buckets[p][m].count = 0;
        }
      }
      lastDrawCalls = 0;
      lastInstanceCount = 0;
    },

    pushInstance: function (
      pass, meshId,
      px, py, pz,
      sx, sy, sz,
      yaw, pitch, roll,
      r, g, b, a,
      emissive, gridScale, style
    ) {
      var bucket = buckets[pass][meshId];
      if (!bucket || bucket.count >= MAX_INSTANCES_PER_BUCKET) return;
      var o = bucket.count * FLOATS_PER_INST;
      var d = bucket.data;
      d[o]      = px; d[o + 1]  = py; d[o + 2]  = pz;
      d[o + 3]  = sx; d[o + 4]  = sy; d[o + 5]  = sz;
      d[o + 6]  = yaw; d[o + 7]  = pitch; d[o + 8]  = roll;
      d[o + 9]  = r; d[o + 10] = g; d[o + 11] = b; d[o + 12] = a;
      d[o + 13] = emissive; d[o + 14] = gridScale; d[o + 15] = style;
      bucket.count++;
    },

    render: function (px, py, pz, yaw, pitch, fovDeg, timeSec) {
      if (!gl) return;
      var camInfo = updateCameraMatrices(px, py, pz, yaw, pitch, fovDeg);
      var th = activeTheme;
      var sunX = th.sunDir[0], sunY = th.sunDir[1], sunZ = th.sunDir[2];

      // 1. Procedural Sky Pass (1 draw call)
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.disable(gl.BLEND);
      gl.useProgram(skyProgram);
      gl.bindVertexArray(skyVao);
      gl.uniform3fv(skyUniforms.uCamForward, camForward);
      gl.uniform3fv(skyUniforms.uCamRight, camRight);
      gl.uniform3fv(skyUniforms.uCamUp, camUp);
      gl.uniform1f(skyUniforms.uTanHalfFov, Math.tan(camInfo.fovRad * 0.5));
      gl.uniform1f(skyUniforms.uAspect, camInfo.aspect);
      gl.uniform3f(skyUniforms.uSunDir, sunX, sunY, sunZ);
      gl.uniform1f(skyUniforms.uTime, timeSec);
      gl.uniform3fv(skyUniforms.uSkyZenith, th.skyZenith);
      gl.uniform3fv(skyUniforms.uSkyHorizon, th.skyHorizon);
      gl.uniform3fv(skyUniforms.uSkyAbyss, th.skyAbyss);
      gl.uniform3fv(skyUniforms.uSkyBand, th.skyBand);
      gl.uniform3fv(skyUniforms.uSkyCloud, th.skyCloud);
      gl.uniform1f(skyUniforms.uDarkMode, th.dark || 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      lastDrawCalls++;

      // 2. Opaque Instanced World & Entities Pass
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.useProgram(instProgram);
      gl.uniformMatrix4fv(instUniforms.uViewProj, false, vpMat);
      gl.uniform3fv(instUniforms.uCamPos, camPos);
      gl.uniform3f(instUniforms.uSunDir, sunX, sunY, sunZ);
      gl.uniform1f(instUniforms.uFogEnabled, 1.0);
      gl.uniform3fv(instUniforms.uGridTint, th.gridTint);
      gl.uniform3fv(instUniforms.uTrimCol, th.trimCol);
      gl.uniform3fv(instUniforms.uAmbBot, th.ambBot);
      gl.uniform3fv(instUniforms.uAmbTop, th.ambTop);
      gl.uniform3fv(instUniforms.uRimCol, th.rimCol);
      gl.uniform3fv(instUniforms.uFogCol, th.fogCol);
      gl.uniform1f(instUniforms.uDarkMode, th.dark || 0.0);

      for (var m = 0; m < MESH_COUNT; m++) {
        flushBucket(PASS_OPAQUE, m);
      }

      // 3. Translucent / VFX Instanced Pass (contact shadows, particles, shockwave)
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      for (m = 0; m < MESH_COUNT; m++) {
        flushBucket(PASS_VFX, m);
      }
      gl.disable(gl.BLEND);
      gl.depthMask(true);

      // 4. First-Person View-Model Pass (weapons drawn in camera space)
      var hasVm = false;
      for (m = 0; m < MESH_COUNT; m++) {
        if (buckets[PASS_VIEWMODEL][m].count > 0) {
          hasVm = true;
          break;
        }
      }
      if (hasVm) {
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(instUniforms.uViewProj, false, vmProjMat);
        gl.uniform3f(instUniforms.uCamPos, 0, 0, 0);
        gl.uniform1f(instUniforms.uFogEnabled, 0.0);
        for (m = 0; m < MESH_COUNT; m++) {
          flushBucket(PASS_VIEWMODEL, m);
        }
      }

      gl.bindVertexArray(null);
    },

    capturePreview: function (w, h, drawFn) {
      if (!gl || !canvas) return '';
      var prevW = canvas.width;
      var prevH = canvas.height;
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      lastAspect = -1;
      var dataUrl = '';
      try {
        drawFn();
        gl.finish();
        dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      } catch (e) {
        dataUrl = '';
      }
      canvas.width = prevW;
      canvas.height = prevH;
      gl.viewport(0, 0, prevW, prevH);
      lastAspect = -1;
      return dataUrl;
    },

    getStats: function () {
      return {
        drawCalls: lastDrawCalls,
        instances: lastInstanceCount,
        width: canvas ? canvas.width : 0,
        height: canvas ? canvas.height : 0
      };
    }
  };
})();
