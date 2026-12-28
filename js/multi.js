(function () {
  'use strict';

  var DEFAULT_PROD_WS = 'wss://sky-core-coop.ryukfunly4097.workers.dev/ws';
  var DEFAULT_LOCAL_WS = 'ws://127.0.0.1:8787/ws';

  var COLOR_HEX = ['#ff3b5c', '#2ea8ff', '#2ee88a', '#ffd23f', '#a855f7', '#a06235', '#cbd5e1'];
  var COLOR_TEXT = ['#ffffff', '#051624', '#062113', '#261802', '#ffffff', '#ffffff', '#0f172a'];
  var COLOR_NAMES = ['赤', '青', '緑', '金', '紫', '茶', '銀'];
  var COLOR_RGB = [
    [0.98, 0.20, 0.32],
    [0.18, 0.64, 1.00],
    [0.18, 0.92, 0.52],
    [1.00, 0.80, 0.18],
    [0.66, 0.33, 0.97],
    [0.63, 0.38, 0.21],
    [0.80, 0.84, 0.89]
  ];
  var DESIGN_NAMES = ['STRIKER', 'VANGUARD', 'PHANTOM', 'RUM'];
  var DESIGN_SPECS = [
    { id: 0, name: 'STRIKER', hpMult: 1.0, atkMult: 1.0, spdMult: 1.0, jumpMult: 1.0 },
    { id: 1, name: 'VANGUARD', hpMult: 2.0, atkMult: 0.5, spdMult: 0.75, jumpMult: 1.0 },
    { id: 2, name: 'PHANTOM', hpMult: 0.75, atkMult: 2.0, spdMult: 1.2, jumpMult: 1.0 },
    { id: 3, name: 'RUM', hpMult: 10.0, atkMult: 10.0, spdMult: 10.0, jumpMult: 1.0 }
  ];
  function getDesignSpec(designId) {
    return DESIGN_SPECS[designId] || DESIGN_SPECS[0];
  }
  var ROOM_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
  var ROOM_CODE_RE = /^[a-z0-9]{6}$/;

  var SPAWN_OFFSETS = [
    [-1.6, 0.8],
    [1.6, 0.8],
    [-1.6, -1.0],
    [1.6, -1.0]
  ];

  var MAX_REMOTE_PROJ = 48;

  function resolveWsBaseUrl() {
    if (typeof window.SKY_COOP_WS_URL === 'string' && window.SKY_COOP_WS_URL) {
      return window.SKY_COOP_WS_URL;
    }
    try {
      var params = new URLSearchParams(window.location.search);
      var wsParam = params.get('ws');
      if (wsParam === 'local') return DEFAULT_LOCAL_WS;
      if (wsParam && (wsParam.indexOf('ws://') === 0 || wsParam.indexOf('wss://') === 0)) {
        return wsParam;
      }
    } catch (e) {}
    return DEFAULT_PROD_WS;
  }

  function generateRoomCode() {
    var out = '';
    if (window.crypto && window.crypto.getRandomValues) {
      var buf = new Uint32Array(6);
      window.crypto.getRandomValues(buf);
      for (var i = 0; i < 6; i++) {
        out += ROOM_CHARS[buf[i] % ROOM_CHARS.length];
      }
      return out;
    }
    for (var j = 0; j < 6; j++) {
      out += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
    }
    return out;
  }

  function buildAvatarSvg(design, colorIdx) {
    var c = COLOR_HEX[colorIdx] || COLOR_HEX[0];
    if (design === 1) {
      // VANGUARD: Heavy armored mech
      return (
        '<svg class="lobby-avatar-svg" viewBox="0 0 64 68" xmlns="http://www.w3.org/2000/svg">' +
          '<rect x="10" y="20" width="12" height="18" rx="2" fill="#2a3548" stroke="' + c + '" stroke-width="2"/>' +
          '<rect x="42" y="20" width="12" height="18" rx="2" fill="#2a3548" stroke="' + c + '" stroke-width="2"/>' +
          '<rect x="16" y="18" width="32" height="24" rx="4" fill="' + c + '"/>' +
          '<polygon points="22,6 42,6 46,16 18,16" fill="#212d40" stroke="' + c + '" stroke-width="2"/>' +
          '<rect x="24" y="9" width="16" height="4" rx="2" fill="#fff6cc"/>' +
          '<rect x="24" y="25" width="16" height="8" rx="2" fill="#0d1728"/>' +
          '<rect x="27" y="27" width="10" height="4" rx="1" fill="#ffffff"/>' +
          '<rect x="18" y="42" width="11" height="20" rx="2" fill="#263347" stroke="' + c + '" stroke-width="1.5"/>' +
          '<rect x="35" y="42" width="11" height="20" rx="2" fill="#263347" stroke="' + c + '" stroke-width="1.5"/>' +
        '</svg>'
      );
    }
    if (design === 2) {
      // PHANTOM: Agile aerial crystal frame
      return (
        '<svg class="lobby-avatar-svg" viewBox="0 0 64 68" xmlns="http://www.w3.org/2000/svg">' +
          '<polygon points="6,14 26,28 16,38" fill="' + c + '" opacity="0.85"/>' +
          '<polygon points="58,14 38,28 48,38" fill="' + c + '" opacity="0.85"/>' +
          '<polygon points="32,16 45,32 32,48 19,32" fill="#1e293d" stroke="' + c + '" stroke-width="2.5"/>' +
          '<polygon points="32,24 38,32 32,40 26,32" fill="' + c + '"/>' +
          '<polygon points="32,4 40,14 32,19 24,14" fill="' + c + '"/>' +
          '<rect x="28" y="10" width="8" height="3" rx="1" fill="#ffffff"/>' +
          '<polygon points="24,46 28,64 21,62" fill="#2a384f" stroke="' + c + '" stroke-width="1.2"/>' +
          '<polygon points="40,46 43,62 36,64" fill="#2a384f" stroke="' + c + '" stroke-width="1.2"/>' +
        '</svg>'
      );
    }
    // STRIKER (design 0) & RUM (design 3: STRIKER wearing glasses)
    var glassesSvg = design === 3
      ? (
          '<g>' +
            '<line x1="18.5" y1="10" x2="21.5" y2="10.5" stroke="#0c1524" stroke-width="2.6" stroke-linecap="round"/>' +
            '<line x1="42.5" y1="10.5" x2="45.5" y2="10" stroke="#0c1524" stroke-width="2.6" stroke-linecap="round"/>' +
            '<line x1="30" y1="10.5" x2="34" y2="10.5" stroke="#0c1524" stroke-width="2.8" stroke-linecap="round"/>' +
            '<rect x="21.5" y="7.5" width="8.5" height="6.2" rx="1.5" fill="rgba(160,235,255,0.42)" stroke="#0c1524" stroke-width="2.6"/>' +
            '<rect x="34" y="7.5" width="8.5" height="6.2" rx="1.5" fill="rgba(160,235,255,0.42)" stroke="#0c1524" stroke-width="2.6"/>' +
            '<line x1="18.5" y1="10" x2="21.5" y2="10.5" stroke="#f4f9ff" stroke-width="1.3" stroke-linecap="round"/>' +
            '<line x1="42.5" y1="10.5" x2="45.5" y2="10" stroke="#f4f9ff" stroke-width="1.3" stroke-linecap="round"/>' +
            '<line x1="30" y1="10.5" x2="34" y2="10.5" stroke="#f4f9ff" stroke-width="1.4" stroke-linecap="round"/>' +
            '<rect x="21.5" y="7.5" width="8.5" height="6.2" rx="1.5" fill="none" stroke="#f4f9ff" stroke-width="1.4"/>' +
            '<rect x="34" y="7.5" width="8.5" height="6.2" rx="1.5" fill="none" stroke="#f4f9ff" stroke-width="1.4"/>' +
            '<line x1="23.2" y1="12.2" x2="25.6" y2="8.8" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" opacity="0.85"/>' +
            '<line x1="35.7" y1="12.2" x2="38.1" y2="8.8" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" opacity="0.85"/>' +
          '</g>'
        )
      : '';
    return (
      '<svg class="lobby-avatar-svg" viewBox="0 0 64 68" xmlns="http://www.w3.org/2000/svg">' +
        '<rect x="22" y="4" width="20" height="14" rx="4" fill="#1f2c42" stroke="' + c + '" stroke-width="2"/>' +
        '<rect x="25" y="9" width="14" height="4" rx="1" fill="' + c + '"/>' +
        glassesSvg +
        '<polygon points="18,20 46,20 42,40 22,40" fill="' + c + '"/>' +
        '<rect x="11" y="21" width="7" height="22" rx="3" fill="#26344a" stroke="' + c + '" stroke-width="1.5"/>' +
        '<rect x="46" y="21" width="7" height="22" rx="3" fill="#26344a" stroke="' + c + '" stroke-width="1.5"/>' +
        '<rect x="27" y="25" width="10" height="7" rx="1.5" fill="#e8fbff"/>' +
        '<rect x="22" y="41" width="8" height="22" rx="2" fill="#243147" stroke="' + c + '" stroke-width="1.5"/>' +
        '<rect x="34" y="41" width="8" height="22" rx="2" fill="#243147" stroke="' + c + '" stroke-width="1.5"/>' +
      '</svg>'
    );
  }

  // Network & Room State
  var ws = null;
  var connected = false;
  var active = false;
  var roomCode = '';
  var mySlot = 0;
  var hostSlot = 0;
  var phase = 'idle'; // idle | lobby | voting | countdown | playing
  var serverClockOffset = 0; // serverNow - Date.now()
  var voteDeadline = 0;
  var startAt = 0;
  var selectedStage = 'sky';
  var myColor = 0;
  var myDesign = 0;
  var myReady = false;
  var myVote = null;
  var playersMeta = []; // latest from server
  var lastStateSendAt = 0;
  var lastSnapSendAt = 0;
  var pingTimer = 0;
  var callbacks = {};

  // Remote player interpolation pool (index 1..4)
  var remotePlayers = [null, null, null, null, null];
  function createRemoteState(slot, meta) {
    var dId = meta ? meta.design : 0;
    var mHp = Math.round(100 * getDesignSpec(dId).hpMult);
    return {
      slot: slot,
      active: true,
      name: meta ? meta.name : (slot + 'P'),
      color: meta ? meta.color : (slot - 1),
      design: dId,
      alive: meta ? (meta.alive !== false) : true,
      hasPos: false,
      x: 0, y: 0.5, z: 10,
      tx: 0, ty: 0.5, tz: 10,
      vx: 0, vy: 0, vz: 0,
      yaw: 0, tyaw: 0,
      pitch: 0, tpitch: 0,
      hp: mHp, maxHp: mHp,
      flags: 0,
      walkPhase: 0,
      rightRecoil: 0,
      leftRecoil: 0,
      grappleActive: false,
      gx: 0, gy: 0, gz: 0,
      hurtFlash: 0,
      tagEl: null
    };
  }

  // Visual remote projectile pool (zero-alloc)
  var remoteProj = [];
  for (var rpIdx = 0; rpIdx < MAX_REMOTE_PROJ; rpIdx++) {
    remoteProj.push({
      active: false, kind: 0,
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0,
      r: 1, g: 1, b: 1
    });
  }

  function serverNow() {
    return Date.now() + serverClockOffset;
  }

  function syncServerTime(sNow) {
    if (typeof sNow === 'number' && Number.isFinite(sNow)) {
      serverClockOffset = sNow - Date.now();
    }
  }

  function sendJson(obj) {
    if (!ws || ws.readyState !== 1) return false;
    try {
      ws.send(JSON.stringify(obj));
      return true;
    } catch (e) {
      return false;
    }
  }

  function syncRemotePlayersFromMeta(players) {
    var present = [false, false, false, false, false];
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (!p || p.slot < 1 || p.slot > 4) continue;
      present[p.slot] = true;
      if (p.slot === mySlot) {
        myColor = p.color;
        myDesign = p.design;
        myReady = !!p.ready;
        myVote = p.vote || null;
        continue;
      }
      var existing = remotePlayers[p.slot];
      if (!existing) {
        remotePlayers[p.slot] = createRemoteState(p.slot, p);
      } else {
        var newMaxHp = Math.round(100 * getDesignSpec(p.design).hpMult);
        existing.name = p.name;
        existing.color = p.color;
        existing.design = p.design;
        existing.maxHp = newMaxHp;
        if (!existing.hasPos) existing.hp = newMaxHp;
        existing.alive = p.alive !== false;
        existing.active = true;
      }
    }
    for (var s = 1; s <= 4; s++) {
      if (!present[s] && s !== mySlot && remotePlayers[s]) {
        removeTagEl(remotePlayers[s]);
        remotePlayers[s] = null;
      }
    }
  }

  function removeTagEl(rp) {
    if (rp && rp.tagEl && rp.tagEl.parentNode) {
      rp.tagEl.parentNode.removeChild(rp.tagEl);
    }
    if (rp) rp.tagEl = null;
  }

  function clearAllRemotePlayers() {
    for (var s = 1; s <= 4; s++) {
      if (remotePlayers[s]) {
        removeTagEl(remotePlayers[s]);
        remotePlayers[s] = null;
      }
    }
    for (var i = 0; i < MAX_REMOTE_PROJ; i++) {
      remoteProj[i].active = false;
    }
  }

  function spawnRemoteProj(kind, x, y, z, vx, vy, vz, colorIdx) {
    var rgb = COLOR_RGB[colorIdx] || COLOR_RGB[0];
    for (var i = 0; i < MAX_REMOTE_PROJ; i++) {
      var p = remoteProj[i];
      if (!p.active) {
        p.active = true;
        p.kind = kind;
        p.x = x; p.y = y; p.z = z;
        p.vx = vx; p.vy = vy; p.vz = vz;
        p.life = kind === 1 ? 2.4 : 1.0;
        p.r = kind === 1 ? 1.0 : rgb[0];
        p.g = kind === 1 ? 0.56 : rgb[1];
        p.b = kind === 1 ? 0.20 : rgb[2];
        return;
      }
    }
  }

  function handleMessage(ev) {
    var msg;
    try {
      msg = JSON.parse(ev.data);
    } catch (e) {
      return;
    }
    if (!msg || typeof msg.t !== 'string') return;
    if (msg.serverNow) syncServerTime(msg.serverNow);

    switch (msg.t) {
      case 'pong': {
        if (msg.s && msg.c) {
          var rtt = Date.now() - msg.c;
          serverClockOffset = msg.s + rtt * 0.5 - Date.now();
        }
        return;
      }

      case 'err': {
        if (callbacks.onError) callbacks.onError(msg.code || 'ERROR', msg.msg || '接続エラーが発生しました');
        return;
      }

      case 'welcome': {
        connected = true;
        active = true;
        mySlot = msg.slot || 1;
        hostSlot = msg.hostSlot || 1;
        roomCode = msg.room || roomCode;
        var st = msg.state || {};
        phase = st.phase || 'lobby';
        playersMeta = st.players || [];
        syncRemotePlayersFromMeta(playersMeta);
        if (callbacks.onWelcome) callbacks.onWelcome(st, mySlot, hostSlot);
        if (callbacks.onRoomUpdate) callbacks.onRoomUpdate(st);
        return;
      }

      case 'room': {
        var rState = msg.state || {};
        hostSlot = rState.hostSlot || hostSlot;
        phase = rState.phase || phase;
        playersMeta = rState.players || [];
        syncRemotePlayersFromMeta(playersMeta);
        if (callbacks.onRoomUpdate) callbacks.onRoomUpdate(rState);
        return;
      }

      case 'lobbyReset': {
        var lState = msg.state || {};
        hostSlot = lState.hostSlot || hostSlot;
        phase = 'lobby';
        voteDeadline = 0;
        startAt = 0;
        myReady = false;
        myVote = null;
        playersMeta = lState.players || [];
        syncRemotePlayersFromMeta(playersMeta);
        if (callbacks.onLobbyReset) callbacks.onLobbyReset(lState);
        if (callbacks.onRoomUpdate) callbacks.onRoomUpdate(lState);
        return;
      }

      case 'backLobbyWait': {
        if (callbacks.onBackLobbyWait) {
          callbacks.onBackLobbyWait(msg.deadline || (serverNow() + 5000), msg.slots || [], msg.total || 0);
        }
        return;
      }

      case 'peerLeft': {
        var prevHost = hostSlot;
        var pState = msg.state || {};
        hostSlot = msg.hostSlot || pState.hostSlot || hostSlot;
        playersMeta = pState.players || [];
        if (msg.slot >= 1 && msg.slot <= 4 && remotePlayers[msg.slot]) {
          removeTagEl(remotePlayers[msg.slot]);
          remotePlayers[msg.slot] = null;
        }
        syncRemotePlayersFromMeta(playersMeta);
        if (callbacks.onPeerLeft) callbacks.onPeerLeft(msg.slot, hostSlot, pState);
        if (prevHost !== mySlot && hostSlot === mySlot && callbacks.onHostMigrated) {
          callbacks.onHostMigrated();
        }
        if (callbacks.onRoomUpdate) callbacks.onRoomUpdate(pState);
        return;
      }

      case 'voteStart': {
        var vState = msg.state || {};
        phase = 'voting';
        voteDeadline = msg.deadline || vState.voteDeadline || (serverNow() + 20000);
        myVote = null;
        playersMeta = vState.players || [];
        syncRemotePlayersFromMeta(playersMeta);
        if (callbacks.onVoteStart) callbacks.onVoteStart(voteDeadline, vState);
        return;
      }

      case 'votes': {
        var list = msg.votes || [];
        for (var vi = 0; vi < list.length; vi++) {
          var vItem = list[vi];
          for (var pi = 0; pi < playersMeta.length; pi++) {
            if (playersMeta[pi].slot === vItem.slot) {
              playersMeta[pi].vote = vItem.stage;
              playersMeta[pi].color = vItem.color;
            }
          }
          if (vItem.slot === mySlot) myVote = vItem.stage;
        }
        if (callbacks.onVotesUpdate) callbacks.onVotesUpdate(list);
        return;
      }

      case 'stageDecided': {
        phase = 'countdown';
        selectedStage = msg.stage || 'sky';
        startAt = msg.startAt || (serverNow() + 5000);
        if (msg.state && msg.state.players) {
          playersMeta = msg.state.players;
          syncRemotePlayersFromMeta(playersMeta);
        }
        if (callbacks.onStageDecided) callbacks.onStageDecided(selectedStage, startAt, msg.counts);
        return;
      }

      case 'gameStart': {
        phase = 'playing';
        selectedStage = msg.stage || selectedStage;
        if (msg.state && msg.state.players) {
          playersMeta = msg.state.players;
          syncRemotePlayersFromMeta(playersMeta);
        }
        if (callbacks.onGameStart) callbacks.onGameStart(selectedStage);
        return;
      }

      case 'p': {
        var slot = msg.s;
        if (!slot || slot === mySlot || slot < 1 || slot > 4) return;
        var rp = remotePlayers[slot];
        if (!rp) return;
        rp.tx = msg.x;
        rp.ty = msg.y;
        rp.tz = msg.z;
        rp.vx = msg.vx || 0;
        rp.vy = msg.vy || 0;
        rp.vz = msg.vz || 0;
        rp.tyaw = msg.yw || 0;
        rp.tpitch = msg.pt || 0;
        rp.hp = typeof msg.hp === 'number' ? msg.hp : rp.hp;
        rp.flags = msg.fl || 0;
        rp.alive = (rp.flags & 2) === 0;
        rp.grappleActive = (rp.flags & 4) !== 0;
        if (rp.grappleActive && typeof msg.gx === 'number') {
          rp.gx = msg.gx; rp.gy = msg.gy; rp.gz = msg.gz;
        }
        if (!rp.hasPos) {
          rp.x = rp.tx; rp.y = rp.ty; rp.z = rp.tz;
          rp.yaw = rp.tyaw; rp.pitch = rp.tpitch;
          rp.hasPos = true;
        }
        return;
      }

      case 'act': {
        var aSlot = msg.s;
        if (!aSlot || aSlot === mySlot) return;
        var arp = remotePlayers[aSlot];
        if (msg.k === 'shoot') {
          if (arp) arp.rightRecoil = 1.0;
          spawnRemoteProj(0, msg.x, msg.y, msg.z, msg.dx * 88, msg.dy * 88, msg.dz * 88, arp ? arp.color : 0);
        } else if (msg.k === 'plasma') {
          if (arp) arp.leftRecoil = 1.0;
          spawnRemoteProj(1, msg.x, msg.y, msg.z, msg.dx, msg.dy, msg.dz, arp ? arp.color : 0);
        } else if (msg.k === 'grapple' && arp) {
          arp.leftRecoil = 0.9;
          arp.grappleActive = true;
          arp.gx = msg.x; arp.gy = msg.y; arp.gz = msg.z;
        }
        if (callbacks.onRemoteAction) callbacks.onRemoteAction(msg);
        return;
      }

      case 'snap': {
        if (callbacks.onEnemySnapshot) callbacks.onEnemySnapshot(msg);
        return;
      }

      case 'ebolt': {
        if (callbacks.onEnemyBolts) callbacks.onEnemyBolts(msg.b || []);
        return;
      }

      case 'hit': {
        if (callbacks.onEnemyHitRequest) callbacks.onEnemyHitRequest(msg);
        return;
      }

      case 'ekill': {
        if (callbacks.onEnemyKilled) callbacks.onEnemyKilled(msg);
        return;
      }

      case 'wave': {
        if (callbacks.onWaveEvent) callbacks.onWaveEvent(msg);
        return;
      }

      case 'crys': {
        if (callbacks.onCrystalPicked) callbacks.onCrystalPicked(msg.i, msg.s);
        return;
      }

      case 'pstat': {
        var psSlot = msg.s;
        if (psSlot >= 1 && psSlot <= 4 && remotePlayers[psSlot]) {
          remotePlayers[psSlot].alive = msg.alive !== false;
        }
        if (callbacks.onPlayerStatus) callbacks.onPlayerStatus(psSlot, msg.alive !== false);
        return;
      }

      case 'over': {
        if (callbacks.onGameOver) callbacks.onGameOver(!!msg.v, msg.st || null);
        return;
      }
    }
  }

  function lerpAngle(a, b, t) {
    var diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  function startPingLoop() {
    if (pingTimer) clearInterval(pingTimer);
    pingTimer = setInterval(function () {
      if (connected) sendJson({ t: 'ping', c: Date.now() });
    }, 8000);
  }

  function stopPingLoop() {
    if (pingTimer) {
      clearInterval(pingTimer);
      pingTimer = 0;
    }
  }

  function disconnect() {
    stopPingLoop();
    if (ws) {
      try { ws.onclose = null; ws.close(1000, 'leave'); } catch (e) {}
      ws = null;
    }
    connected = false;
    active = false;
    roomCode = '';
    mySlot = 0;
    hostSlot = 0;
    phase = 'idle';
    voteDeadline = 0;
    startAt = 0;
    myReady = false;
    myVote = null;
    playersMeta = [];
    clearAllRemotePlayers();
  }

  function connect(code, playerName) {
    var cleanCode = String(code || '').trim().toLowerCase();
    if (!ROOM_CODE_RE.test(cleanCode)) {
      if (callbacks.onError) callbacks.onError('INVALID_CODE', '招待コードは半角英小文字・数字6桁で入力してください');
      return false;
    }
    disconnect();
    roomCode = cleanCode;
    var base = resolveWsBaseUrl();
    var sep = base.indexOf('?') >= 0 ? '&' : '?';
    var url = base + sep + 'room=' + encodeURIComponent(cleanCode) + '&name=' + encodeURIComponent(playerName || 'GUEST');
    try {
      ws = new WebSocket(url);
    } catch (e) {
      if (callbacks.onError) callbacks.onError('CONNECT_FAIL', 'サーバー接続を開始できませんでした');
      return false;
    }

    var opened = false;
    ws.onopen = function () {
      opened = true;
      sendJson({ t: 'ping', c: Date.now() });
      startPingLoop();
    };
    ws.onmessage = handleMessage;
    ws.onerror = function () {
      if (!opened && callbacks.onError) {
        callbacks.onError('SERVER_UNREACHABLE', 'マルチプレイサーバーに接続できませんでした。サーバーがデプロイ済みか確認してください。');
      }
    };
    ws.onclose = function (ev) {
      stopPingLoop();
      var wasActive = active;
      ws = null;
      connected = false;
      active = false;
      phase = 'idle';
      clearAllRemotePlayers();
      if (ev.code === 4001 || ev.code === 4002) return;
      if (wasActive && callbacks.onDisconnected) {
        callbacks.onDisconnected(ev.code, ev.reason || '');
      }
    };
    return true;
  }

  // Procedural 3D Character Builders (3 distinct silhouettes x 4 colors, zero external models)
  function pushCharacterModel(R, rp, camX, camY, camZ, camYaw, camPitch, totalTime, W) {
    var col = COLOR_RGB[rp.color] || COLOR_RGB[0];
    var cr = col[0], cg = col[1], cb = col[2];
    var flash = rp.hurtFlash > 0 ? 1.0 : 0.0;
    var pr = flash ? 1.0 : cr;
    var pg = flash ? 1.0 : cg;
    var pb = flash ? 1.0 : cb;

    var x = rp.x, y = rp.y, z = rp.z;
    var yaw = rp.yaw;
    var pitch = rp.pitch;
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var rightX = cy, rightZ = -sy;
    var fwdX = -sy, fwdZ = -cy;
    var horizSpeed = Math.hypot(rp.vx, rp.vz);
    var moving = horizSpeed > 0.6;
    var swing = moving ? Math.sin(rp.walkPhase) * 0.42 : 0;
    var legOffset = moving ? Math.sin(rp.walkPhase) * 0.24 : 0;

    var bodyY = y + 1.28;
    var headY = y + 2.08;
    var cp = Math.cos(pitch), sp = Math.sin(pitch);

    if (rp.design === 1) {
      // DESIGN 1: VANGUARD (Heavy Armored Mech)
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x - rightX * 0.24 + fwdX * legOffset, y + 0.44, z - rightZ * 0.24 + fwdZ * legOffset, 0.30, 0.88, 0.36, yaw, swing * 0.7, 0, 0.16, 0.22, 0.32, 1, 0.04, 0.4, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + rightX * 0.24 - fwdX * legOffset, y + 0.44, z + rightZ * 0.24 - fwdZ * legOffset, 0.30, 0.88, 0.36, yaw, -swing * 0.7, 0, 0.16, 0.22, 0.32, 1, 0.04, 0.4, 0);
      // Heavy waist prism
      R.pushInstance(R.PASS_OPAQUE, R.MESH_PRISM, x, y + 0.96, z, 0.74, 0.36, 0.62, yaw, 0, 0, 0.18, 0.24, 0.34, 1, 0.05, 0, 0);
      // Broad armored chest
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x, bodyY + 0.08, z, 0.96, 0.78, 0.64, yaw, 0, 0, pr, pg, pb, 1, 0.12 + flash * 0.6, 0.5, 0);
      // Glowing chest slit
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + fwdX * 0.33, bodyY + 0.12, z + fwdZ * 0.33, 0.42, 0.16, 0.08, yaw, 0, 0, 0.95, 0.98, 1.0, 1, 0.95, 0, 0);
      // Heavy prism pauldrons
      R.pushInstance(R.PASS_OPAQUE, R.MESH_PRISM, x - rightX * 0.64, bodyY + 0.30, z - rightZ * 0.64, 0.46, 0.54, 0.58, yaw, 0, 0.22, 0.18, 0.23, 0.32, 1, 0.06, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_PRISM, x + rightX * 0.64, bodyY + 0.30, z + rightZ * 0.64, 0.46, 0.54, 0.58, yaw, 0, -0.22, 0.18, 0.23, 0.32, 1, 0.06, 0, 0);
      // Rear twin thruster pack
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x - fwdX * 0.42 - rightX * 0.22, bodyY + 0.08, z - fwdZ * 0.42 - rightZ * 0.22, 0.22, 0.58, 0.26, yaw, 0, 0, 0.14, 0.18, 0.26, 1, 0.05, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x - fwdX * 0.42 + rightX * 0.22, bodyY + 0.08, z - fwdZ * 0.42 + rightZ * 0.22, 0.22, 0.58, 0.26, yaw, 0, 0, 0.14, 0.18, 0.26, 1, 0.05, 0, 0);
      // Turret dome head + mono-eye
      R.pushInstance(R.PASS_OPAQUE, R.MESH_PRISM, x, headY - 0.06, z, 0.56, 0.46, 0.56, yaw, pitch * 0.35, 0, 0.18, 0.24, 0.35, 1, 0.08, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + fwdX * 0.26, headY - 0.04 + sp * 0.08, z + fwdZ * 0.26, 0.34, 0.11, 0.09, yaw, pitch * 0.35, 0, pr, pg, pb, 1, 0.95, 0, 0);
      // Heavy twin-barrel arm cannon (right)
      var cOff = 0.46 - rp.rightRecoil * 0.12;
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + rightX * 0.62 + fwdX * (cp * cOff), bodyY + 0.02 + sp * cOff, z + rightZ * 0.62 + fwdZ * (cp * cOff), 0.22, 0.22, 0.96, yaw, pitch, 0, 0.18, 0.24, 0.34, 1, 0.12, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + rightX * 0.62 + fwdX * (cp * (cOff + 0.28)), bodyY + 0.06 + sp * (cOff + 0.28), z + rightZ * 0.62 + fwdZ * (cp * (cOff + 0.28)), 0.09, 0.09, 0.58, yaw, pitch, 0, pr, pg, pb, 1, 0.95, 0, 0);
    } else if (rp.design === 2) {
      // DESIGN 2: PHANTOM (Agile Geometric Aerial Frame)
      var hover = Math.sin(totalTime * 4.5 + rp.slot) * 0.08;
      bodyY += hover;
      headY += hover;
      // Slim floating prism legs
      R.pushInstance(R.PASS_OPAQUE, R.MESH_PRISM, x - rightX * 0.18 + fwdX * legOffset * 0.7, y + 0.48 + hover * 0.5, z - rightZ * 0.18 + fwdZ * legOffset * 0.7, 0.18, 0.86, 0.20, yaw, swing * 0.5, 0, 0.16, 0.22, 0.34, 1, 0.10, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_PRISM, x + rightX * 0.18 - fwdX * legOffset * 0.7, y + 0.48 + hover * 0.5, z + rightZ * 0.18 - fwdZ * legOffset * 0.7, 0.18, 0.86, 0.20, yaw, -swing * 0.5, 0, 0.16, 0.22, 0.34, 1, 0.10, 0, 0);
      // Octahedron core torso + inner heart
      R.pushInstance(R.PASS_OPAQUE, R.MESH_OCTA, x, bodyY + 0.06, z, 0.76, 0.96, 0.68, yaw, 0, 0, 0.15, 0.20, 0.30, 1, 0.08, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_OCTA, x, bodyY + 0.06, z, 0.42, 0.54, 0.42, totalTime * 2.5, 0, 0, pr, pg, pb, 1, 0.95, 0, 0);
      // 4 Swept X-wing stabilizer blades
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x - fwdX * 0.36 - rightX * 0.58, bodyY + 0.42, z - fwdZ * 0.36 - rightZ * 0.58, 0.78, 0.10, 0.22, yaw, 0.15, 0.58, pr, pg, pb, 1, 0.75, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x - fwdX * 0.36 + rightX * 0.58, bodyY + 0.42, z - fwdZ * 0.36 + rightZ * 0.58, 0.78, 0.10, 0.22, yaw, 0.15, -0.58, pr, pg, pb, 1, 0.75, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x - fwdX * 0.36 - rightX * 0.48, bodyY - 0.18, z - fwdZ * 0.36 - rightZ * 0.48, 0.64, 0.09, 0.20, yaw, -0.15, -0.45, pr, pg, pb, 1, 0.65, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x - fwdX * 0.36 + rightX * 0.48, bodyY - 0.18, z - fwdZ * 0.36 + rightZ * 0.48, 0.64, 0.09, 0.20, yaw, -0.15, 0.45, pr, pg, pb, 1, 0.65, 0, 0);
      // Sharp prism head crest
      R.pushInstance(R.PASS_OPAQUE, R.MESH_PRISM, x, headY + 0.02, z, 0.36, 0.64, 0.42, yaw, pitch * 0.4 + 0.2, 0, pr, pg, pb, 1, 0.38 + flash * 0.5, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + fwdX * 0.19, headY, z + fwdZ * 0.19, 0.24, 0.09, 0.08, yaw, pitch * 0.4, 0, 1, 1, 1, 1, 1.0, 0, 0);
      // Orbiting shoulder bit-drones
      var bitA = totalTime * 2.4 + rp.slot;
      R.pushInstance(R.PASS_OPAQUE, R.MESH_OCTA, x + Math.cos(bitA) * 0.88, bodyY + 0.52 + Math.sin(bitA * 2) * 0.12, z + Math.sin(bitA) * 0.88, 0.22, 0.22, 0.22, -bitA, 0, 0, pr, pg, pb, 1, 0.95, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_OCTA, x - Math.cos(bitA) * 0.88, bodyY + 0.52 - Math.sin(bitA * 2) * 0.12, z - Math.sin(bitA) * 0.88, 0.22, 0.22, 0.22, bitA, 0, 0, pr, pg, pb, 1, 0.95, 0, 0);
      // Elongated lance rifle
      var lOff = 0.48 - rp.rightRecoil * 0.10;
      R.pushInstance(R.PASS_OPAQUE, R.MESH_PRISM, x + rightX * 0.44 + fwdX * (cp * lOff), bodyY + 0.06 + sp * lOff, z + rightZ * 0.44 + fwdZ * (cp * lOff), 0.11, 0.11, 1.15, yaw, pitch, 0, pr, pg, pb, 1, 0.88, 0, 0);
    } else {
      // DESIGN 0: STRIKER (Sleek Humanoid Mech)
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x - rightX * 0.19 + fwdX * legOffset, y + 0.46, z - rightZ * 0.19 + fwdZ * legOffset, 0.22, 0.92, 0.26, yaw, swing, 0, 0.18, 0.24, 0.36, 1, 0.05, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + rightX * 0.19 - fwdX * legOffset, y + 0.46, z + rightZ * 0.19 - fwdZ * legOffset, 0.22, 0.92, 0.26, yaw, -swing, 0, 0.18, 0.24, 0.36, 1, 0.05, 0, 0);
      // Torso armor
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x, bodyY, z, 0.64, 0.78, 0.44, yaw, 0, 0, pr, pg, pb, 1, 0.18 + flash * 0.6, 0.4, 0);
      // Glowing chest core
      R.pushInstance(R.PASS_OPAQUE, R.MESH_OCTA, x + fwdX * 0.24, bodyY + 0.08, z + fwdZ * 0.24, 0.24, 0.24, 0.12, yaw, 0, 0, 0.92, 0.98, 1.0, 1, 0.95, 0, 0);
      // Shoulder fins
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x - rightX * 0.44, bodyY + 0.32, z - rightZ * 0.44, 0.26, 0.34, 0.32, yaw, 0, 0.28, pr, pg, pb, 1, 0.24, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + rightX * 0.44, bodyY + 0.32, z + rightZ * 0.44, 0.26, 0.34, 0.32, yaw, 0, -0.28, pr, pg, pb, 1, 0.24, 0, 0);
      // Left arm gauntlet
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x - rightX * 0.46 + fwdX * (cp * (0.28 - rp.leftRecoil * 0.10)), bodyY + 0.04 + sp * 0.28, z - rightZ * 0.46 + fwdZ * (cp * (0.28 - rp.leftRecoil * 0.10)), 0.18, 0.18, 0.62, yaw, pitch, 0, 0.20, 0.27, 0.40, 1, 0.08, 0, 0);
      // Helmet head + bright visor
      var hPitch = pitch * 0.45;
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x, headY - 0.06, z, 0.44, 0.44, 0.44, yaw, hPitch, 0, 0.16, 0.22, 0.34, 1, 0.06, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + fwdX * 0.23, headY - 0.04 + sp * 0.08, z + fwdZ * 0.23, 0.36, 0.13, 0.07, yaw, hPitch, 0, pr, pg, pb, 1, 0.95, 0, 0);
      if (rp.design === 3) {
        // DESIGN 3: RUM — STRIKER wearing glasses
        var gY = headY - 0.03 + sp * 0.08;
        var gFwd = 0.255;
        var gLensFwd = 0.268;
        // Left & right silver-white outer lens frames
        R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x - rightX * 0.115 + fwdX * gFwd, gY, z - rightZ * 0.115 + fwdZ * gFwd, 0.17, 0.14, 0.025, yaw, hPitch, 0, 0.95, 0.98, 1.0, 1, 0.9, 0, 0);
        R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + rightX * 0.115 + fwdX * gFwd, gY, z + rightZ * 0.115 + fwdZ * gFwd, 0.17, 0.14, 0.025, yaw, hPitch, 0, 0.95, 0.98, 1.0, 1, 0.9, 0, 0);
        // Inner dark-cyan lens panes
        R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x - rightX * 0.115 + fwdX * gLensFwd, gY, z - rightZ * 0.115 + fwdZ * gLensFwd, 0.12, 0.095, 0.028, yaw, hPitch, 0, 0.12, 0.24, 0.36, 1, 0.35, 0, 0);
        R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + rightX * 0.115 + fwdX * gLensFwd, gY, z + rightZ * 0.115 + fwdZ * gLensFwd, 0.12, 0.095, 0.028, yaw, hPitch, 0, 0.12, 0.24, 0.36, 1, 0.35, 0, 0);
        // Center bridge
        R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + fwdX * gFwd, gY, z + fwdZ * gFwd, 0.06, 0.028, 0.028, yaw, hPitch, 0, 0.95, 0.98, 1.0, 1, 0.9, 0, 0);
        // Left & right temple arms
        R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x - rightX * 0.232 + fwdX * 0.11, gY, z - rightZ * 0.232 + fwdZ * 0.11, 0.025, 0.028, 0.24, yaw, hPitch, 0, 0.92, 0.95, 1.0, 1, 0.8, 0, 0);
        R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + rightX * 0.232 + fwdX * 0.11, gY, z + rightZ * 0.232 + fwdZ * 0.11, 0.025, 0.028, 0.24, yaw, hPitch, 0, 0.92, 0.95, 1.0, 1, 0.8, 0, 0);
      }
      // Right Pulse Rifle
      var rOff = 0.42 - rp.rightRecoil * 0.10;
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + rightX * 0.44 + fwdX * (cp * rOff), bodyY + 0.04 + sp * rOff, z + rightZ * 0.44 + fwdZ * (cp * rOff), 0.14, 0.16, 0.84, yaw, pitch, 0, 0.16, 0.22, 0.34, 1, 0.08, 0, 0);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + rightX * 0.44 + fwdX * (cp * (rOff + 0.18)), bodyY + 0.08 + sp * (rOff + 0.18), z + rightZ * 0.44 + fwdZ * (cp * (rOff + 0.18)), 0.06, 0.06, 0.62, yaw, pitch, 0, pr, pg, pb, 1, 0.95, 0, 0);
    }

    // Remote Grapple Beam
    if (rp.grappleActive) {
      var sx = x, syPos = y + 1.5, sz = z;
      var gdx = rp.gx - sx, gdy = rp.gy - syPos, gdz = rp.gz - sz;
      var gDist = Math.hypot(gdx, gdy, gdz) || 1;
      var bYaw = Math.atan2(-gdx, -gdz);
      var bPitch = Math.atan2(gdy, Math.hypot(gdx, gdz) || 0.0001);
      R.pushInstance(
        R.PASS_OPAQUE, R.MESH_CUBE,
        (sx + rp.gx) * 0.5, (syPos + rp.gy) * 0.5, (sz + rp.gz) * 0.5,
        0.09, 0.09, gDist,
        bYaw, bPitch, 0,
        cr, cg, cb, 1.0,
        1.0, 0, 0
      );
    }

    // Contact shadow below remote player
    if (W && W.findFloorBelow) {
      var floorY = W.findFloorBelow(x, y + 0.3, z);
      if (floorY > -100 && y - floorY < 16) {
        var fade = Math.max(0.10, 0.42 - (y - floorY) * 0.025);
        R.pushInstance(R.PASS_VFX, R.MESH_CUBE, x, floorY + 0.03, z, 1.25, 0.04, 1.25, 0, 0, 0, 0.02, 0.05, 0.10, fade, 0, 0, 0);
      }
    }

    // Tiny overhead colored HP bar (billboarded unlit)
    var barY = y + 2.68;
    var barW = 1.25;
    var barH = 0.12;
    var ratio = Math.max(0, Math.min(1, rp.hp / Math.max(1, rp.maxHp)));
    var cyCam = Math.cos(camYaw), syCam = Math.sin(camYaw);
    var cpCam = Math.cos(camPitch), spCam = Math.sin(camPitch);
    var camRX = cyCam, camRZ = -syCam;
    var tCamX = syCam * cpCam, tCamY = -spCam, tCamZ = cyCam * cpCam;
    R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x, barY, z, barW + 0.08, barH + 0.06, 0.02, camYaw, camPitch, 0, 0.04, 0.08, 0.14, 1, 1, 0, 3);
    if (ratio > 0.01) {
      var fw = barW * ratio;
      var shift = -0.5 * (barW - fw);
      R.pushInstance(R.PASS_OPAQUE, R.MESH_CUBE, x + tCamX * 0.03 + camRX * shift, barY + tCamY * 0.03, z + tCamZ * 0.03 + camRZ * shift, fw, barH, 0.02, camYaw, camPitch, 0, cr, cg, cb, 1, 1, 0, 3);
    }
  }

  function updateNametags(camX, camY, camZ, camYaw, camPitch, fovDeg) {
    var container = document.getElementById('remoteNametags');
    if (!container) return;
    if (!active || phase !== 'playing') {
      for (var cs = 1; cs <= 4; cs++) {
        if (remotePlayers[cs] && remotePlayers[cs].tagEl) {
          remotePlayers[cs].tagEl.style.display = 'none';
        }
      }
      return;
    }

    var w = window.innerWidth;
    var h = window.innerHeight;
    var aspect = w / Math.max(1, h);
    var tanHalfFov = Math.tan((fovDeg * Math.PI / 180) * 0.5);
    var cy = Math.cos(camYaw), sy = Math.sin(camYaw);
    var cp = Math.cos(camPitch), sp = Math.sin(camPitch);
    var fx = -sy * cp, fy = sp, fz = -cy * cp;
    var rx = cy, ry = 0, rz = -sy;
    var ux = ry * fz - rz * fy;
    var uy = rz * fx - rx * fz;
    var uz = rx * fy - ry * fx;

    for (var s = 1; s <= 4; s++) {
      var rp = remotePlayers[s];
      if (!rp || !rp.active || !rp.alive || !rp.hasPos) {
        if (rp && rp.tagEl) rp.tagEl.style.display = 'none';
        continue;
      }
      if (!rp.tagEl) {
        var el = document.createElement('div');
        el.className = 'remote-nametag';
        container.appendChild(el);
        rp.tagEl = el;
      }
      var tagTxt = rp.slot + 'P ' + rp.name;
      if (rp.tagEl.textContent !== tagTxt) rp.tagEl.textContent = tagTxt;
      rp.tagEl.style.borderColor = COLOR_HEX[rp.color] || COLOR_HEX[0];
      rp.tagEl.style.color = COLOR_HEX[rp.color] || COLOR_HEX[0];

      var dx = rp.x - camX;
      var dy = (rp.y + 3.05) - camY;
      var dz = rp.z - camZ;
      var depth = dx * fx + dy * fy + dz * fz;
      if (depth <= 0.35 || depth > 140) {
        rp.tagEl.style.display = 'none';
        continue;
      }
      var px = dx * rx + dy * ry + dz * rz;
      var py = dx * ux + dy * uy + dz * uz;
      var ndcX = px / (depth * tanHalfFov * aspect);
      var ndcY = py / (depth * tanHalfFov);
      if (ndcX < -1.08 || ndcX > 1.08 || ndcY < -1.08 || ndcY > 1.08) {
        rp.tagEl.style.display = 'none';
        continue;
      }
      var sx = (ndcX * 0.5 + 0.5) * w;
      var syPos = (-ndcY * 0.5 + 0.5) * h;
      rp.tagEl.style.display = 'block';
      rp.tagEl.style.transform = 'translate3d(' + Math.round(sx) + 'px,' + Math.round(syPos) + 'px,0) translate(-50%,-100%)';
    }
  }

  window.SkyMulti = {
    COLOR_HEX: COLOR_HEX,
    COLOR_TEXT: COLOR_TEXT,
    COLOR_NAMES: COLOR_NAMES,
    COLOR_RGB: COLOR_RGB,
    DESIGN_NAMES: DESIGN_NAMES,
    DESIGN_SPECS: DESIGN_SPECS,
    getDesignSpec: getDesignSpec,
    ROOM_CODE_RE: ROOM_CODE_RE,

    generateRoomCode: generateRoomCode,
    buildAvatarSvg: buildAvatarSvg,
    getSpawnOffset: function (slot) {
      return SPAWN_OFFSETS[Math.max(0, Math.min(3, (slot || 1) - 1))];
    },

    setCallbacks: function (cb) {
      callbacks = cb || {};
    },

    connect: connect,
    disconnect: disconnect,

    isActive: function () { return active && connected; },
    isConnected: function () { return connected; },
    isHost: function () { return active && connected && mySlot > 0 && mySlot === hostSlot; },
    isPlaying: function () { return active && connected && phase === 'playing'; },
    getPhase: function () { return phase; },
    getRoomCode: function () { return roomCode; },
    getMySlot: function () { return mySlot; },
    getHostSlot: function () { return hostSlot; },
    getMyColor: function () { return myColor; },
    getMyDesign: function () { return myDesign; },
    getMyReady: function () { return myReady; },
    getMyVote: function () { return myVote; },
    getPlayersMeta: function () { return playersMeta; },
    getVoteDeadline: function () { return voteDeadline; },
    getStartAt: function () { return startAt; },
    getSelectedStage: function () { return selectedStage; },
    getServerNow: serverNow,
    getConnectedCount: function () { return Math.max(1, playersMeta.length); },

    getRemotePlayers: function () { return remotePlayers; },
    hasAliveTeammate: function () {
      for (var s = 1; s <= 4; s++) {
        var rp = remotePlayers[s];
        if (rp && rp.active && rp.alive) return true;
      }
      return false;
    },

    findNearestAlivePlayer: function (ex, ey, ez, localPlayer, localAlive, eyeHeight) {
      var found = false;
      var bestX = localPlayer.x;
      var bestY = localPlayer.y + eyeHeight * 0.76;
      var bestZ = localPlayer.z;
      var bestD2 = 1e18;

      if (localAlive) {
        found = true;
        bestD2 = Math.pow(bestX - ex, 2) + Math.pow(bestY - ey, 2) + Math.pow(bestZ - ez, 2);
      }

      for (var s = 1; s <= 4; s++) {
        var rp = remotePlayers[s];
        if (!rp || !rp.active || !rp.alive || !rp.hasPos) continue;
        var rx = rp.x;
        var ry = rp.y + eyeHeight * 0.76;
        var rz = rp.z;
        var d2 = (rx - ex) * (rx - ex) + (ry - ey) * (ry - ey) + (rz - ez) * (rz - ez);
        if (!found || d2 < bestD2) {
          found = true;
          bestD2 = d2;
          bestX = rx; bestY = ry; bestZ = rz;
        }
      }
      return { found: found, x: bestX, y: bestY, z: bestZ, dist: found ? (Math.sqrt(Math.max(0, bestD2)) || 1) : 1e9 };
    },

    sendName: function (name) { return sendJson({ t: 'name', name: name }); },
    sendSkin: function (color, design) {
      myColor = color;
      myDesign = design;
      return sendJson({ t: 'skin', color: color, design: design });
    },
    sendReady: function (ready) {
      myReady = !!ready;
      return sendJson({ t: 'ready', ready: myReady });
    },
    sendVote: function (stage) {
      myVote = stage;
      return sendJson({ t: 'vote', stage: stage });
    },
    sendBackLobby: function () { return sendJson({ t: 'backLobby' }); },
    sendPlayerStatus: function (alive) { return sendJson({ t: 'pstat', alive: !!alive }); },
    sendAction: function (kind, x, y, z, dx, dy, dz) {
      var payload = { t: 'act', k: kind, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2) };
      if (dx !== undefined) {
        payload.dx = +dx.toFixed(3);
        payload.dy = +dy.toFixed(3);
        payload.dz = +dz.toFixed(3);
      }
      return sendJson(payload);
    },
    sendEnemyHit: function (idx, dmg, kvx, kvy, kvz) {
      return sendJson({
        t: 'hit',
        i: idx,
        d: +Number(dmg).toFixed(2),
        vx: +(kvx || 0).toFixed(2),
        vy: +(kvy || 0).toFixed(2),
        vz: +(kvz || 0).toFixed(2)
      });
    },
    sendEnemyKill: function (idx, type, x, y, z, pts, killerSlot) {
      return sendJson({
        t: 'ekill',
        i: idx,
        ty: type,
        x: +x.toFixed(2),
        y: +y.toFixed(2),
        z: +z.toFixed(2),
        pt: Math.round(pts),
        ks: killerSlot || mySlot
      });
    },
    sendEnemyBolts: function (batch) {
      if (!batch || batch.length === 0) return;
      sendJson({ t: 'ebolt', b: batch });
    },
    sendWaveEvent: function (evKind, waveNum, bannerText) {
      return sendJson({ t: 'wave', k: evKind, w: waveNum, txt: bannerText || '' });
    },
    sendCrystalPicked: function (idx) {
      return sendJson({ t: 'crys', i: idx });
    },
    sendGameOver: function (victory, stats) {
      var payload = { t: 'over', v: !!victory };
      if (stats) payload.st = stats;
      return sendJson(payload);
    },

    tickSendPlayerState: function (nowMs, player, alive) {
      if (!active || !connected || phase !== 'playing') return;
      if (nowMs - lastStateSendAt < 50) return; // 20 Hz
      lastStateSendAt = nowMs;
      var flags = (player.grounded ? 1 : 0) | (!alive ? 2 : 0) | (player.grappleActive ? 4 : 0);
      var msg = {
        t: 'p',
        x: +player.x.toFixed(2),
        y: +player.y.toFixed(2),
        z: +player.z.toFixed(2),
        vx: +player.vx.toFixed(1),
        vy: +player.vy.toFixed(1),
        vz: +player.vz.toFixed(1),
        yw: +player.yaw.toFixed(3),
        pt: +player.pitch.toFixed(3),
        hp: Math.ceil(player.hp),
        fl: flags
      };
      if (player.grappleActive) {
        msg.gx = +player.gx.toFixed(2);
        msg.gy = +player.gy.toFixed(2);
        msg.gz = +player.gz.toFixed(2);
      }
      sendJson(msg);
    },

    tickSendEnemySnapshot: function (nowMs, wave, score, kills, enemies, maxEnemies, playerStats) {
      if (!active || !connected || phase !== 'playing' || !this.isHost()) return;
      if (nowMs - lastSnapSendAt < 66) return; // 15 Hz
      lastSnapSendAt = nowMs;
      var list = [];
      for (var i = 0; i < maxEnemies; i++) {
        var e = enemies[i];
        if (!e.active) continue;
        list.push([
          i, e.type,
          +e.x.toFixed(2), +e.y.toFixed(2), +e.z.toFixed(2),
          +e.vx.toFixed(1), +e.vy.toFixed(1), +e.vz.toFixed(1),
          +Math.max(0, e.hp).toFixed(1), Math.round(e.maxHp),
          +e.chargeTime.toFixed(2)
        ]);
      }
      var snapPayload = { t: 'snap', w: wave, sc: Math.round(score), kl: kills, e: list };
      if (playerStats) snapPayload.ps = playerStats;
      sendJson(snapPayload);
    },

    updateRemote: function (dt) {
      var blend = Math.min(1, 1 - Math.exp(-16 * dt));
      for (var s = 1; s <= 4; s++) {
        var rp = remotePlayers[s];
        if (!rp || !rp.active || !rp.hasPos) continue;
        var distJump = Math.hypot(rp.tx - rp.x, rp.ty - rp.y, rp.tz - rp.z);
        if (distJump > 12) {
          rp.x = rp.tx; rp.y = rp.ty; rp.z = rp.tz;
        } else {
          rp.x += (rp.tx - rp.x) * blend;
          rp.y += (rp.ty - rp.y) * blend;
          rp.z += (rp.tz - rp.z) * blend;
        }
        rp.yaw = lerpAngle(rp.yaw, rp.tyaw, blend);
        rp.pitch += (rp.tpitch - rp.pitch) * blend;
        rp.rightRecoil = Math.max(0, rp.rightRecoil - dt * 7.5);
        rp.leftRecoil = Math.max(0, rp.leftRecoil - dt * 5.0);
        if (rp.hurtFlash > 0) rp.hurtFlash = Math.max(0, rp.hurtFlash - dt);
        var hSpd = Math.hypot(rp.vx, rp.vz);
        if (hSpd > 0.6 && (rp.flags & 1)) {
          rp.walkPhase += dt * (4.5 + hSpd * 0.75);
        }
      }

      for (var i = 0; i < MAX_REMOTE_PROJ; i++) {
        var p = remoteProj[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        if (p.kind === 1) p.vy -= 11.0 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
    },

    pushRenderInstances: function (R, camX, camY, camZ, camYaw, camPitch, fovDeg, totalTime, W) {
      if (!active || phase !== 'playing') return;
      for (var s = 1; s <= 4; s++) {
        var rp = remotePlayers[s];
        if (!rp || !rp.active || !rp.alive || !rp.hasPos) continue;
        pushCharacterModel(R, rp, camX, camY, camZ, camYaw, camPitch, totalTime, W);
      }
      for (var i = 0; i < MAX_REMOTE_PROJ; i++) {
        var p = remoteProj[i];
        if (!p.active) continue;
        if (p.kind === 0) {
          R.pushInstance(R.PASS_OPAQUE, R.MESH_OCTA, p.x, p.y, p.z, 0.24, 0.24, 0.68, Math.atan2(-p.vx, -p.vz), 0, 0, p.r, p.g, p.b, 1.0, 1.0, 0, 0);
        } else {
          R.pushInstance(R.PASS_OPAQUE, R.MESH_OCTA, p.x, p.y, p.z, 0.68, 0.68, 0.68, totalTime * 6, totalTime * 4, 0, p.r, p.g, p.b, 1.0, 1.0, 0, 0);
        }
      }
      updateNametags(camX, camY, camZ, camYaw, camPitch, fovDeg);
    }
  };
})();
