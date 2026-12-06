const STORAGE_KEYS = {
  NAME: 'type_arena_player_name_v1',
  WINS: 'type_arena_player_wins_v1',
  CUSTOM_TEXT: 'type_arena_custom_paragraph_v1',
  AI_DIFF: 'type_arena_ai_difficulty_v1'
};

const PEER_PREFIX = 'typearena-v3-';
const PEER_CONFIG = {
  debug: 1,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      { urls: 'stun:global.stun.twilio.com:3478' },
      {
        urls: 'turn:openrelay.metered.ca:80',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      },
      {
        urls: 'turn:openrelay.metered.ca:443',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      },
      {
        urls: 'turn:openrelay.metered.ca:443?transport=tcp',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      }
    ],
    iceCandidatePoolSize: 10
  }
};

const AI_PRESETS = {
  easy: {
    label: 'AI Easy',
    wpm: 28,
    raceStep: 2,
    tickMs: 850,
    dmgChance: 0.25,
    dmgAmount: 5,
    usesPowers: false
  },
  medium: {
    label: 'AI Medium',
    wpm: 45,
    raceStep: 3,
    tickMs: 700,
    dmgChance: 0.38,
    dmgAmount: 8,
    usesPowers: false
  },
  hard: {
    label: 'AI Hard',
    wpm: 68,
    raceStep: 5,
    tickMs: 620,
    dmgChance: 0.5,
    dmgAmount: 10,
    usesPowers: true
  },
  boss: {
    label: 'BOSS AI',
    wpm: 92,
    raceStep: 7,
    tickMs: 540,
    dmgChance: 0.65,
    dmgAmount: 13,
    usesPowers: true
  }
};

const WORD_PACKS = {
  standard: [
    "Speed and accuracy decide every close race when the final words appear on screen.",
    "Across phones and laptops, clean rhythm beats frantic key mashing every single round.",
    "Focus on the next word ahead of your cursor to keep your combo streak alive."
  ],
  code: [
    "const socket = new WebRTCChannel(); async function syncState(payload) { return await socket.send(payload); }",
    "function calculateWPM(chars, seconds) { return Math.round((chars / 5) / (seconds / 60)); }",
    "git commit -m 'add cross-play battle arena' && git push origin main"
  ],
  sprint: [
    "neon drift cyber blade turbo spark pulse arena vector matrix quantum shadow",
    "fast hands sharp eyes zero errors pure focus sprint finish victory crown",
    "orbit laser shield glitch strike combo boost power rapid thunder flash"
  ]
};

const SAMPLE_CUSTOM_PARAGRAPH =
  "Mastering typing speed is all about steady rhythm rather than rushing blindly. When your fingers stay relaxed over the home row and your eyes read two words ahead, accuracy climbs naturally and every sentence flows without hesitation.";

const RACER_COLORS = ['#38bdf8', '#f472b6', '#4ade80', '#fbbf24', '#c084fc'];

// ==========================================
// FLOATING HIT & STREAK POPUP HELPER
// ==========================================
function spawnFloatingPopup(text, kind = 'dmg', xPercent = null, yPercent = null) {
  const layer = document.getElementById('floatingPopupLayer');
  if (!layer || arenaView.classList.contains('hidden')) return;

  const el = document.createElement('div');
  el.className = `float-popup ${kind}`;
  el.textContent = text;

  const left = xPercent !== null ? xPercent : 22 + Math.random() * 52;
  const top = yPercent !== null ? yPercent : 28 + Math.random() * 34;
  el.style.left = `${left}%`;
  el.style.top = `${top}%`;

  layer.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

// ==========================================
// QUICK CHAT REACTIONS
// ==========================================
let chatToastTimer = null;

function showQuickChatToast(senderName, msg) {
  const toast = document.getElementById('quickChatToast');
  toast.textContent = `${senderName}: ${msg}`;
  toast.classList.remove('hidden');
  clearTimeout(chatToastTimer);
  chatToastTimer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 2400);
}

function sendQuickChat(msg) {
  const senderName = getCleanPlayerName();
  showQuickChatToast(senderName, msg);

  if (isHost) {
    Object.values(guestConns).forEach((conn) => {
      if (conn && conn.open) {
        conn.send({ type: 'QUICK_CHAT', senderName, msg });
      }
    });
  } else if (hostConn && hostConn.open) {
    hostConn.send({ type: 'QUICK_CHAT', senderName, msg });
  }
}

document.querySelectorAll('.chat-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    const msg = btn.dataset.msg;
    if (msg) sendQuickChat(msg);
  });
});

// ==========================================
// CORNER PARTY POPPER CELEBRATION ENGINE
// ==========================================
class CornerPartyPopper {
  constructor(canvasId, badgeId, nameId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.badge = document.getElementById(badgeId);
    this.nameEl = document.getElementById(nameId);
    this.particles = [];
    this.animId = null;
    this.stopTimer = null;
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  launch(winnerName) {
    this.resize();
    this.clear();

    this.nameEl.textContent = winnerName || 'Champion';
    this.badge.classList.remove('hidden');
    this.canvas.classList.remove('hidden');

    const colors = ['#fde047', '#38bdf8', '#f472b6', '#4ade80', '#c084fc', '#fb7185'];
    const w = this.canvas.width;
    const h = this.canvas.height;

    const corners = [
      { x: 24, y: h - 24, angleMin: -Math.PI * 0.45, angleMax: -Math.PI * 0.08 },
      { x: w - 24, y: h - 24, angleMin: -Math.PI * 0.92, angleMax: -Math.PI * 0.55 }
    ];

    corners.forEach((corner) => {
      for (let i = 0; i < 65; i++) {
        const angle = corner.angleMin + Math.random() * (corner.angleMax - corner.angleMin);
        const speed = 7 + Math.random() * 11;
        this.particles.push({
          x: corner.x,
          y: corner.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 6 + Math.random() * 7,
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.25,
          gravity: 0.24,
          drag: 0.985,
          alpha: 1
        });
      }
    });

    const tick = () => {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.particles.forEach((p) => {
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        if (p.y > this.canvas.height - 40) {
          p.alpha = Math.max(0, p.alpha - 0.025);
        }

        this.ctx.save();
        this.ctx.globalAlpha = p.alpha;
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot);
        this.ctx.fillStyle = p.color;
        this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        this.ctx.restore();
      });

      this.particles = this.particles.filter((p) => p.alpha > 0.02 && p.y < this.canvas.height + 50);
      if (this.particles.length > 0) {
        this.animId = requestAnimationFrame(tick);
      } else {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    };

    this.animId = requestAnimationFrame(tick);

    this.stopTimer = setTimeout(() => {
      this.badge.classList.add('hidden');
    }, 6500);
  }

  clear() {
    cancelAnimationFrame(this.animId);
    clearTimeout(this.stopTimer);
    this.animId = null;
    this.stopTimer = null;
    this.particles = [];
    this.badge.classList.add('hidden');
    this.canvas.classList.add('hidden');
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}

const popper = new CornerPartyPopper('popperCanvas', 'cornerWinnerBadge', 'cornerWinnerName');
window.addEventListener('resize', () => popper.resize());

// ==========================================
// WEB AUDIO SFX SYNTHESIZER
// ==========================================
class ArenaAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    if (!this.enabled) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) this.ctx = new AC();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq, dur = 0.08, type = 'sine', vol = 0.08, slideTo = null) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  keyHit() { this.tone(540, 0.04, 'triangle', 0.05); }
  keyMiss() { this.tone(150, 0.09, 'sawtooth', 0.07, 90); }
  countdownTick(go = false) {
    this.tone(go ? 880 : 440, go ? 0.22 : 0.11, 'sine', 0.12);
  }
  battleStrike() { this.tone(620, 0.12, 'sawtooth', 0.1, 180); }
  shieldUp() { this.tone(360, 0.18, 'triangle', 0.1, 720); }
  glitchHit() { this.tone(240, 0.25, 'square', 0.09, 75); }
  victory() {
    this.tone(523.25, 0.12, 'triangle', 0.1);
    setTimeout(() => this.tone(659.25, 0.12, 'triangle', 0.1), 110);
    setTimeout(() => this.tone(783.99, 0.24, 'triangle', 0.12), 220);
  }
}

const sfx = new ArenaAudio();

// ==========================================
// PERSISTENT PROFILE (NAME, WINS, CUSTOM TEXT, AI DIFF)
// ==========================================
let savedWins = parseInt(localStorage.getItem(STORAGE_KEYS.WINS) || '0', 10) || 0;

const playerNameInput = document.getElementById('playerNameInput');
const myWinsBadge = document.getElementById('myWinsBadge');
const packSelect = document.getElementById('packSelect');
const customBoxWrap = document.getElementById('customBoxWrap');
const customTextInput = document.getElementById('customTextInput');
const customCharCount = document.getElementById('customCharCount');
const roomCodeInput = document.getElementById('roomCodeInput');
const joinStatusMsg = document.getElementById('joinStatusMsg');
const aiDifficultySelect = document.getElementById('aiDifficultySelect');

function loadSavedProfile() {
  const storedName = localStorage.getItem(STORAGE_KEYS.NAME);
  playerNameInput.value = storedName || 'Racer';

  const storedCustom = localStorage.getItem(STORAGE_KEYS.CUSTOM_TEXT);
  if (storedCustom) {
    customTextInput.value = storedCustom;
  }

  const storedAiDiff = localStorage.getItem(STORAGE_KEYS.AI_DIFF);
  if (storedAiDiff && AI_PRESETS[storedAiDiff]) {
    aiDifficultySelect.value = storedAiDiff;
  }

  const params = new URLSearchParams(window.location.search);
  const invitedRoom = params.get('room');
  if (invitedRoom) {
    roomCodeInput.value = invitedRoom.trim().toUpperCase();
    joinStatusMsg.textContent = `Invite code ${roomCodeInput.value} loaded! Tap JOIN MATCH.`;
  }

  updateCustomCharCounter();
  updateWinsUI();
}

aiDifficultySelect.addEventListener('change', () => {
  localStorage.setItem(STORAGE_KEYS.AI_DIFF, aiDifficultySelect.value);
});

function getCleanPlayerName() {
  const val = (playerNameInput.value || '').trim();
  const finalName = val || 'Racer';
  localStorage.setItem(STORAGE_KEYS.NAME, finalName);
  return finalName;
}

function updateWinsUI() {
  myWinsBadge.textContent = `WINS: ${savedWins}`;
}

function recordLocalWin() {
  savedWins += 1;
  localStorage.setItem(STORAGE_KEYS.WINS, String(savedWins));
  updateWinsUI();
}

function updateCustomCharCounter() {
  customCharCount.textContent = `${customTextInput.value.length} / 1000 chars`;
}

playerNameInput.addEventListener('input', () => {
  localStorage.setItem(STORAGE_KEYS.NAME, playerNameInput.value.trim());
});

document.getElementById('resetStatsBtn').addEventListener('click', () => {
  savedWins = 0;
  localStorage.setItem(STORAGE_KEYS.WINS, '0');
  updateWinsUI();
});

customTextInput.addEventListener('input', () => {
  localStorage.setItem(STORAGE_KEYS.CUSTOM_TEXT, customTextInput.value);
  updateCustomCharCounter();
});

document.getElementById('fillSampleCustomBtn').addEventListener('click', () => {
  customTextInput.value = SAMPLE_CUSTOM_PARAGRAPH;
  localStorage.setItem(STORAGE_KEYS.CUSTOM_TEXT, customTextInput.value);
  updateCustomCharCounter();
});

packSelect.addEventListener('change', () => {
  customBoxWrap.classList.toggle('hidden', packSelect.value !== 'custom');
});

// ==========================================
// APP & NETWORK STATE
// ==========================================
let peer = null;
let isHost = false;
let hostConn = null;
let guestConns = {};
let myId = 'local';
let roomCode = '';
let selectedMode = 'race';
let activeAiDifficulty = 'medium';
let botStreak = 0;

let players = {};
let matchActive = false;
let inputLocked = true;
let promptText = '';
let startTime = 0;
let streak = 0;
let glitchedUntil = 0;
let totalTyped = 0;
let correctTyped = 0;
let winRecordedThisMatch = false;
let finishCounter = 0;

let countdownTimer = null;
let cpuInterval = null;
let glitchRenderTimer = null;
let joinTimeoutTimer = null;

// DOM Elements
const lobbyView = document.getElementById('lobbyView');
const waitingView = document.getElementById('waitingView');
const arenaView = document.getElementById('arenaView');
const netStatus = document.getElementById('netStatus');
const typingInput = document.getElementById('typingInput');

function clearMatchTimers() {
  clearInterval(countdownTimer);
  clearInterval(cpuInterval);
  clearInterval(glitchRenderTimer);
  clearTimeout(joinTimeoutTimer);
  countdownTimer = null;
  cpuInterval = null;
  glitchRenderTimer = null;
  joinTimeoutTimer = null;
}

function setNetBadge(text) {
  netStatus.textContent = text;
}

function getMaxPlayers() {
  return selectedMode === 'battle' ? 2 : 5;
}

function showView(view) {
  lobbyView.classList.add('hidden');
  waitingView.classList.add('hidden');
  arenaView.classList.add('hidden');
  view.classList.remove('hidden');
}

function triggerShake() {
  arenaView.classList.remove('shake');
  void arenaView.offsetWidth;
  arenaView.classList.add('shake');
}

function formatOrdinal(rank) {
  if (rank === 1) return '1ST';
  if (rank === 2) return '2ND';
  if (rank === 3) return '3RD';
  return `${rank}TH`;
}

// Sound Toggle
document.getElementById('soundToggleBtn').addEventListener('click', (e) => {
  sfx.enabled = !sfx.enabled;
  e.target.textContent = sfx.enabled ? 'SFX: ON' : 'SFX: OFF';
  if (sfx.enabled) sfx.keyHit();
});

// Mode Toggle
document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedMode = btn.dataset.mode;
  });
});

// ==========================================
// HOST & GUEST PEERJS ROOM LOGIC (MOBILE + PC)
// ==========================================
function normalizeRoomCode(raw) {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!cleaned) return '';
  return cleaned.startsWith('TA-') ? cleaned : 'TA-' + cleaned;
}

function generateRoomCode() {
  return 'TA-' + Math.floor(1000 + Math.random() * 9000);
}

function broadcastState() {
  if (!isHost) return;
  const payload = {
    type: 'STATE_SYNC',
    mode: selectedMode,
    players,
    matchActive,
    promptText
  };
  Object.values(guestConns).forEach((conn) => {
    if (conn && conn.open) conn.send(payload);
  });
  renderWaitingList();
  if (matchActive) renderTracks();
}

function broadcastPopup(text, kind) {
  spawnFloatingPopup(text, kind);
  if (isHost) {
    Object.values(guestConns).forEach((conn) => {
      if (conn && conn.open) {
        conn.send({ type: 'POPUP', text, kind });
      }
    });
  }
}

document.getElementById('hostBtn').addEventListener('click', () => {
  sfx.unlock();
  const name = getCleanPlayerName();
  roomCode = generateRoomCode();
  isHost = true;
  guestConns = {};
  players = {};

  if (typeof Peer === 'undefined') {
    alert('PeerJS failed to load. Check internet connection or use SOLO AI.');
    return;
  }

  peer?.destroy();
  setNetBadge('CREATING ROOM...');
  peer = new Peer(PEER_PREFIX + roomCode, PEER_CONFIG);

  peer.on('open', (id) => {
    myId = id;
    players[myId] = {
      id: myId, name, isHost: true, wins: savedWins, colorIdx: 0,
      progress: 0, wpm: 0, acc: 100, hp: 100, shield: false, finishedAt: null, rank: null
    };
    setNetBadge('HOSTING: ' + roomCode);
    openWaitingRoom();
  });

  peer.on('connection', (conn) => {
    conn.on('data', (msg) => handleHostMessage(conn, msg));
    conn.on('close', () => {
      delete guestConns[conn.peer];
      delete players[conn.peer];
      broadcastState();
    });
  });

  peer.on('error', (err) => {
    if (err.type === 'unavailable-id') {
      document.getElementById('hostBtn').click();
      return;
    }
    alert('Room error: ' + err.message);
    setNetBadge('ERROR');
  });
});

// Assign permanent host-side finish order so clock skew on phones/laptops never swaps ranks
function lockPlayerFinishOrder(player) {
  if (player && player.progress >= 100 && !player.rank) {
    finishCounter += 1;
    player.rank = finishCounter;
    player.finishedSeq = finishCounter;
  }
}

function handleHostMessage(conn, msg) {
  if (!msg || !msg.type) return;
  if (msg.type === 'QUICK_CHAT') {
    showQuickChatToast(msg.senderName || 'Player', msg.msg);
    Object.values(guestConns).forEach((otherConn) => {
      if (otherConn && otherConn.open && otherConn.peer !== conn.peer) {
        otherConn.send({ type: 'QUICK_CHAT', senderName: msg.senderName, msg: msg.msg });
      }
    });
    return;
  }

  if (msg.type === 'JOIN_REQUEST') {
    const count = Object.keys(players).length;
    if (count >= getMaxPlayers() || matchActive) {
      conn.send({ type: 'JOIN_REJECTED', reason: matchActive ? 'Match already started' : 'Room is full' });
      return;
    }
    guestConns[conn.peer] = conn;
    players[conn.peer] = {
      id: conn.peer,
      name: msg.name || 'Guest',
      isHost: false,
      wins: msg.wins || 0,
      colorIdx: count % RACER_COLORS.length,
      progress: 0, wpm: 0, acc: 100, hp: 100, shield: false, finishedAt: null, rank: null, finishedSeq: null
    };
    conn.send({
      type: 'STATE_SYNC',
      mode: selectedMode,
      players,
      matchActive,
      promptText
    });
    broadcastState();
  } else if (msg.type === 'PLAYER_UPDATE') {
    if (players[conn.peer]) {
      const p = players[conn.peer];
      const existingRank = p.rank;
      const existingSeq = p.finishedSeq;
      p.progress = Math.max(p.progress || 0, msg.data.progress || 0);
      p.wpm = msg.data.wpm;
      p.acc = msg.data.acc;
      if (existingRank) {
        p.rank = existingRank;
        p.finishedSeq = existingSeq;
      } else if (p.progress >= 100) {
        lockPlayerFinishOrder(p);
      }
      checkMatchEnd(conn.peer);
      broadcastState();
    }
  } else if (msg.type === 'BATTLE_ACTION') {
    applyBattleAction(conn.peer, msg.action, msg.value || 0);
    broadcastState();
  }
}

document.getElementById('joinBtn').addEventListener('click', () => {
  sfx.unlock();
  const code = normalizeRoomCode(roomCodeInput.value);
  const name = getCleanPlayerName();
  if (!code) return alert('Enter a Room Code first.');

  if (typeof Peer === 'undefined') {
    alert('PeerJS failed to load. Check internet connection or use SOLO AI.');
    return;
  }

  clearTimeout(joinTimeoutTimer);
  peer?.destroy();
  isHost = false;
  roomCode = code;
  roomCodeInput.value = code;
  setNetBadge('CONNECTING...');
  joinStatusMsg.textContent = `Connecting to ${code}...`;

  peer = new Peer(undefined, PEER_CONFIG);

  peer.on('open', (id) => {
    myId = id;
    const targetPeerId = PEER_PREFIX + code;
    hostConn = peer.connect(targetPeerId, { reliable: true });

    joinTimeoutTimer = setTimeout(() => {
      if (!hostConn || !hostConn.open) {
        setNetBadge('TIMEOUT');
        joinStatusMsg.textContent = `Could not reach ${code}. Make sure Host is still in the Waiting Room.`;
      }
    }, 10000);

    hostConn.on('open', () => {
      clearTimeout(joinTimeoutTimer);
      setNetBadge('CONNECTED: ' + code);
      joinStatusMsg.textContent = 'Connected! Joining waiting room...';
      hostConn.send({ type: 'JOIN_REQUEST', name, wins: savedWins });
      openWaitingRoom();
    });

    hostConn.on('data', (msg) => {
      if (!msg || !msg.type) return;
      if (msg.type === 'QUICK_CHAT') {
        showQuickChatToast(msg.senderName || 'Player', msg.msg);
        return;
      }
      if (msg.type === 'POPUP') {
        spawnFloatingPopup(msg.text, msg.kind);
        return;
      }
      if (msg.type === 'JOIN_REJECTED') {
        alert('Cannot join: ' + msg.reason);
        showView(lobbyView);
        setNetBadge('OFFLINE / READY');
        return;
      }
      if (msg.type === 'STATE_SYNC') {
        selectedMode = msg.mode;
        players = msg.players;
        const wasActive = matchActive;
        matchActive = msg.matchActive;
        promptText = msg.promptText;

        renderWaitingList();
        if (matchActive && !wasActive) beginMatchLocal();
        if (matchActive) {
          renderTracks();
          const me = players[myId];
          if (selectedMode === 'race' && me && me.progress >= 100) {
            typingInput.disabled = true;
            typingInput.placeholder = `Finished ${formatOrdinal(me.rank || 1)} PLACE! Waiting for others...`;
          }
        }
      } else if (msg.type === 'BATTLE_EFFECT') {
        if (msg.effect === 'GLITCH') triggerLocalGlitch();
      } else if (msg.type === 'MATCH_OVER') {
        finishMatch(msg.winnerId, msg.winnerName, msg.bannerText, msg.subText, msg.updatedPlayers);
      }
    });

    hostConn.on('close', () => {
      clearMatchTimers();
      popper.clear();
      alert('Host disconnected.');
      showView(lobbyView);
      setNetBadge('DISCONNECTED');
    });
  });

  peer.on('error', (err) => {
    clearTimeout(joinTimeoutTimer);
    setNetBadge('ERROR');
    joinStatusMsg.textContent =
      err.type === 'peer-unavailable'
        ? `Room ${code} not found. Check the code on the Host screen.`
        : `Connection error: ${err.message}`;
  });
});

// Solo AI Practice Mode (Easy -> Boss)
document.getElementById('soloBtn').addEventListener('click', () => {
  sfx.unlock();
  popper.clear();
  peer?.destroy();

  activeAiDifficulty = aiDifficultySelect.value;
  localStorage.setItem(STORAGE_KEYS.AI_DIFF, activeAiDifficulty);
  const preset = AI_PRESETS[activeAiDifficulty] || AI_PRESETS.medium;

  const name = getCleanPlayerName();
  isHost = true;
  guestConns = {};
  botStreak = 0;
  myId = 'solo-1';
  players = {
    'solo-1': { id: 'solo-1', name, isHost: true, wins: savedWins, colorIdx: 0, progress: 0, wpm: 0, acc: 100, hp: 100, shield: false, finishedAt: null, rank: null, finishedSeq: null },
    'bot-2': { id: 'bot-2', name: preset.label, isHost: false, wins: 0, colorIdx: 1, progress: 0, wpm: preset.wpm, acc: 98, hp: 100, shield: false, finishedAt: null, rank: null, finishedSeq: null }
  };
  setNetBadge(`SOLO: ${preset.label.toUpperCase()}`);
  startHostMatch();
});

function openWaitingRoom() {
  showView(waitingView);
  document.getElementById('displayRoomCode').textContent = roomCode;
  document.getElementById('roomModeTag').textContent =
    selectedMode === 'battle' ? '1v1 BATTLE MODE (MAX 2)' : 'SPEED RACE MODE (MAX 5)';
  document.getElementById('startMatchBtn').classList.toggle('hidden', !isHost);
  document.getElementById('guestWaitText').classList.toggle('hidden', isHost);
  renderWaitingList();
}

function renderWaitingList() {
  const list = document.getElementById('waitingPlayerList');
  const arr = Object.values(players);
  list.innerHTML = arr.map((p, idx) => `
    <div class="player-chip">
      <span>#${idx + 1} ${p.name} ${p.id === myId ? '(You)' : ''}<span class="chip-wins">★ ${p.wins || 0} Wins</span></span>
      <span>${p.isHost ? 'HOST' : 'READY'}</span>
    </div>
  `).join('');
}

document.getElementById('copyCodeBtn').addEventListener('click', (e) => {
  navigator.clipboard?.writeText(roomCode).catch(() => {});
  e.target.textContent = 'COPIED!';
  setTimeout(() => (e.target.textContent = 'COPY CODE'), 1400);
});

document.getElementById('copyLinkBtn').addEventListener('click', (e) => {
  const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(roomCode)}`;
  navigator.clipboard?.writeText(url).catch(() => {});
  e.target.textContent = 'LINK COPIED!';
  setTimeout(() => (e.target.textContent = 'COPY LINK'), 1400);
});

document.getElementById('leaveLobbyBtn').addEventListener('click', () => {
  clearMatchTimers();
  popper.clear();
  matchActive = false;
  peer?.destroy();
  showView(lobbyView);
  setNetBadge('OFFLINE / READY');
});

// ==========================================
// MATCH START, COUNTDOWN & TYPING ENGINE
// ==========================================
function pickPrompt() {
  const pack = packSelect.value;
  if (pack === 'custom') {
    const raw = customTextInput.value.replace(/\s+/g, ' ').trim();
    if (raw.length >= 10) return raw;
  }
  const list = WORD_PACKS[pack === 'custom' ? 'standard' : pack] || WORD_PACKS.standard;
  return list[Math.floor(Math.random() * list.length)];
}

function startHostMatch() {
  if (!isHost) return;
  if (selectedMode === 'battle' && Object.keys(players).length < 2) {
    alert('1v1 Battle needs 2 players in the room (or use SOLO AI).');
    return;
  }
  popper.clear();
  finishCounter = 0;
  botStreak = 0;
  promptText = pickPrompt();
  matchActive = true;
  Object.values(players).forEach((p, idx) => {
    p.colorIdx = idx % RACER_COLORS.length;
    p.progress = 0;
    p.wpm = p.id === 'bot-2' ? (AI_PRESETS[activeAiDifficulty]?.wpm || 45) : 0;
    p.acc = 100;
    p.hp = 100;
    p.shield = false;
    p.finishedAt = null;
    p.rank = null;
    p.finishedSeq = null;
  });
  broadcastState();
  beginMatchLocal();
}

document.getElementById('startMatchBtn').addEventListener('click', startHostMatch);
document.getElementById('rematchBtn').addEventListener('click', startHostMatch);

function beginMatchLocal() {
  clearMatchTimers();
  popper.clear();
  showView(arenaView);

  streak = 0;
  totalTyped = 0;
  correctTyped = 0;
  glitchedUntil = 0;
  inputLocked = true;
  winRecordedThisMatch = false;

  document.getElementById('activeModeLabel').textContent = selectedMode.toUpperCase();
  document.getElementById('wpmLabel').textContent = '0';
  document.getElementById('accLabel').textContent = '100%';
  document.getElementById('streakLabel').textContent = '0';
  document.getElementById('battleEventLog').textContent = 'Type fast to deal damage!';
  document.getElementById('battlePowers').classList.toggle('hidden', selectedMode !== 'battle');
  document.getElementById('resultsBox').classList.add('hidden');
  document.getElementById('rematchBtn').classList.toggle('hidden', !isHost);
  document.getElementById('promptDisplay').classList.remove('glitched');

  typingInput.value = '';
  typingInput.disabled = true;
  typingInput.placeholder = 'Get ready...';

  renderPrompt();
  renderTracks();
  updateBattleButtons();
  runCountdown();
}

function runCountdown() {
  const overlay = document.getElementById('countdownOverlay');
  const numEl = document.getElementById('countdownNumber');
  const steps = ['3', '2', '1', 'TYPE!'];
  let idx = 0;

  overlay.classList.remove('hidden');
  numEl.textContent = steps[0];
  sfx.countdownTick(false);

  countdownTimer = setInterval(() => {
    idx++;
    if (idx < steps.length) {
      numEl.textContent = steps[idx];
      numEl.style.animation = 'none';
      void numEl.offsetWidth;
      numEl.style.animation = 'popPulse 0.6s ease';
      sfx.countdownTick(steps[idx] === 'TYPE!');
    } else {
      clearInterval(countdownTimer);
      countdownTimer = null;
      overlay.classList.add('hidden');
      if (!matchActive) return;
      inputLocked = false;
      startTime = Date.now();
      typingInput.disabled = false;
      typingInput.placeholder = 'Start typing now!';
      typingInput.focus();
      startSoloCpuBot();
    }
  }, 650);
}

function startSoloCpuBot() {
  if (!players['bot-2']) return;
  const preset = AI_PRESETS[activeAiDifficulty] || AI_PRESETS.medium;

  cpuInterval = setInterval(() => {
    if (!matchActive || inputLocked || !players['bot-2']) return;
    const bot = players['bot-2'];
    const jitter = Math.round((Math.random() - 0.5) * 8);
    bot.wpm = Math.max(15, preset.wpm + jitter);

    if (selectedMode === 'race') {
      if (bot.progress < 100) {
        bot.progress = Math.min(100, bot.progress + preset.raceStep);
        if (bot.progress >= 100) {
          lockPlayerFinishOrder(bot);
        }
      }
      checkMatchEnd();
      renderTracks();
    } else {
      if (preset.usesPowers && !bot.shield && Math.random() < 0.14) {
        bot.shield = true;
        spawnFloatingPopup(`${bot.label || 'AI'} SHIELD UP!`, 'blocked');
      }
      if (preset.usesPowers && Math.random() < 0.12) {
        botStreak = 0;
        spawnFloatingPopup(`${bot.label || 'AI'} GLITCH!`, 'glitch');
        triggerLocalGlitch();
      }
      if (Math.random() < preset.dmgChance) {
        botStreak += 5;
        applyBattleAction('bot-2', 'DAMAGE', preset.dmgAmount);
        renderTracks();
      }
    }
  }, preset.tickMs);
}

function scrambleText(str) {
  return str.split('').map((ch) => (ch === ' ' ? ' ' : String.fromCharCode(33 + Math.floor(Math.random() * 60)))).join('');
}

function triggerLocalGlitch() {
  glitchedUntil = Date.now() + 3200;
  sfx.glitchHit();
  triggerShake();
  document.getElementById('battleEventLog').textContent = 'GLITCHED BY OPPONENT!';
  document.getElementById('promptDisplay').classList.add('glitched');

  clearInterval(glitchRenderTimer);
  glitchRenderTimer = setInterval(() => {
    if (Date.now() >= glitchedUntil) {
      clearInterval(glitchRenderTimer);
      glitchRenderTimer = null;
      document.getElementById('promptDisplay').classList.remove('glitched');
    }
    renderPrompt();
  }, 110);
}

function renderPrompt() {
  const typed = typingInput.value;
  const isGlitched = Date.now() < glitchedUntil;
  const displaySource = isGlitched ? scrambleText(promptText) : promptText;
  let html = '';

  for (let i = 0; i < displaySource.length; i++) {
    const ch = displaySource[i];
    if (i < typed.length) {
      const cls = typed[i] === promptText[i] ? 'char-correct' : 'char-wrong';
      html += `<span class="${cls}">${ch}</span>`;
    } else if (i === typed.length) {
      html += `<span class="char-current" id="activeCursorChar">${ch}</span>`;
    } else {
      html += `<span>${ch}</span>`;
    }
  }
  const box = document.getElementById('promptDisplay');
  box.innerHTML = html;

  const cursorEl = document.getElementById('activeCursorChar');
  if (cursorEl) {
    cursorEl.scrollIntoView({ block: 'nearest' });
  }
}

typingInput.addEventListener('input', () => {
  if (!matchActive || inputLocked) return;
  const typed = typingInput.value;
  const idx = typed.length - 1;

  totalTyped++;
  if (idx >= 0 && typed[idx] === promptText[idx]) {
    correctTyped++;
    streak++;
    sfx.keyHit();

    if (streak > 0 && streak % 10 === 0) {
      spawnFloatingPopup(`${streak}x STREAK!`, 'streak');
    }

    if (selectedMode === 'battle' && (promptText[idx] === ' ' || typed.length === promptText.length)) {
      sfx.battleStrike();
      sendBattleAction('DAMAGE', 9);
    }
  } else {
    streak = 0;
    sfx.keyMiss();
  }

  let matching = 0;
  while (matching < typed.length && matching < promptText.length && typed[matching] === promptText[matching]) {
    matching++;
  }

  const elapsedMin = Math.max((Date.now() - startTime) / 60000, 0.02);
  const wpm = Math.round((matching / 5) / elapsedMin);
  const acc = totalTyped > 0 ? Math.round((correctTyped / totalTyped) * 100) : 100;
  const progress = Math.min(100, Math.round((matching / promptText.length) * 100));

  document.getElementById('wpmLabel').textContent = wpm;
  document.getElementById('accLabel').textContent = acc + '%';
  document.getElementById('streakLabel').textContent = streak;

  const isCompleted = matching === promptText.length;
  const updateData = { progress, wpm, acc };

  if (isHost && players[myId]) {
    Object.assign(players[myId], updateData);
    if (isCompleted) {
      lockPlayerFinishOrder(players[myId]);
    }
    checkMatchEnd(myId);
    broadcastState();
  } else if (hostConn && hostConn.open) {
    hostConn.send({ type: 'PLAYER_UPDATE', data: updateData });
  }

  if (isCompleted && selectedMode === 'race') {
    typingInput.disabled = true;
    const myRank = players[myId]?.rank || 1;
    typingInput.placeholder = `Completed! You placed ${formatOrdinal(myRank)} PLACE.`;
  }

  renderPrompt();
  renderTracks();
  updateBattleButtons();
});

// ==========================================
// 1v1 BATTLE SKILLS & DAMAGE
// ==========================================
function updateBattleButtons() {
  if (selectedMode !== 'battle') return;
  document.getElementById('powerGlitchBtn').disabled = streak < 15;
  document.getElementById('powerShieldBtn').disabled = streak < 10;
}

function sendBattleAction(action, value = 0) {
  if (isHost) {
    applyBattleAction(myId, action, value);
    broadcastState();
  } else if (hostConn && hostConn.open) {
    hostConn.send({ type: 'BATTLE_ACTION', action, value });
  }
}

function applyBattleAction(attackerId, action, value) {
  if (!matchActive && action === 'DAMAGE') return;
  const ids = Object.keys(players);
  const opponentId = ids.find((id) => id !== attackerId);
  const attacker = players[attackerId];
  const opponent = players[opponentId];
  if (!attacker || !opponent) return;

  if (action === 'SHIELD') {
    attacker.shield = true;
    broadcastPopup(`${attacker.name} SHIELD UP!`, 'blocked');
  } else if (action === 'DAMAGE') {
    if (opponent.shield) {
      opponent.shield = false;
      broadcastPopup('SHIELD BLOCKED!', 'blocked');
    } else {
      opponent.hp = Math.max(0, opponent.hp - value);
      broadcastPopup(`-${value} DMG!`, 'dmg');
      if (opponentId === myId) triggerShake();
    }
    checkMatchEnd(attackerId);
  } else if (action === 'GLITCH') {
    broadcastPopup('GLITCH ATTACK!', 'glitch');
    if (opponentId === myId) {
      triggerLocalGlitch();
    } else if (guestConns[opponentId] && guestConns[opponentId].open) {
      guestConns[opponentId].send({ type: 'BATTLE_EFFECT', effect: 'GLITCH' });
    }
  }
}

document.getElementById('powerGlitchBtn').addEventListener('click', () => {
  if (streak < 15) return;
  streak = 0;
  updateBattleButtons();
  sendBattleAction('GLITCH');
  document.getElementById('battleEventLog').textContent = 'Sent Glitch Attack!';
  typingInput.focus();
});

document.getElementById('powerShieldBtn').addEventListener('click', () => {
  if (streak < 10) return;
  streak -= 10;
  sfx.shieldUp();
  updateBattleButtons();
  sendBattleAction('SHIELD');
  document.getElementById('battleEventLog').textContent = 'Shield Activated!';
  typingInput.focus();
});

// ==========================================
// VISUAL RACE LANES, 1v1 HP BARS & WIN TRACKER
// ==========================================
function renderTracks() {
  const box = document.getElementById('scoreboardTrack');
  const arr = Object.values(players);

  box.innerHTML = arr.map((p, idx) => {
    const color = RACER_COLORS[(p.colorIdx ?? idx) % RACER_COLORS.length];
    const winTag = `★${p.wins || 0}`;

    if (selectedMode === 'battle') {
      return `
        <div class="track-row ${p.shield ? 'shielded' : ''} ${p.progress >= 100 || p.hp <= 0 ? 'finished-row' : ''}">
          <div class="track-meta">
            <span>${p.name} ${p.id === myId ? '(You)' : ''} <small style="color:#fde047">${winTag}</small></span>
            <span>${p.hp} HP ${p.shield ? '[SHIELD ACTIVE]' : ''} • ${p.progress}% • ${p.wpm} WPM</span>
          </div>
          <div class="bar-bg">
            <div class="bar-fill hp" style="width: ${p.hp}%"></div>
          </div>
        </div>
      `;
    }

    const clampedPos = Math.min(93, Math.max(6, p.progress));
    const rankChip = p.rank ? `<span class="rank-badge">${formatOrdinal(p.rank)} PLACE</span>` : '';
    return `
      <div class="track-row ${p.rank ? 'finished-row' : ''}">
        <div class="track-meta">
          <span>${p.name} ${p.id === myId ? '(You)' : ''} <small style="color:#fde047">${winTag}</small>${rankChip}</span>
          <span>${p.progress}% • ${p.wpm} WPM (${p.acc}%)</span>
        </div>
        <div class="race-lane">
          <div class="race-progress-fill" style="width: ${p.progress}%"></div>
          <div class="racer-token" style="left: ${clampedPos}%; background: ${color};">
            ${p.name.slice(0, 6)}
          </div>
          <span class="finish-flag">FINISH</span>
        </div>
      </div>
    `;
  }).join('');
}

function finalizeRanksForRace(arr) {
  // Preserve already-locked ranks first so nobody who finished earlier loses their spot
  const finished = arr
    .filter((p) => p.progress >= 100 || p.rank)
    .sort((a, b) => (a.rank || 999) - (b.rank || 999) || (a.finishedSeq || 999) - (b.finishedSeq || 999));

  finished.forEach((p) => {
    if (!p.rank) {
      lockPlayerFinishOrder(p);
    }
  });

  let nextRank = Math.max(finished.length, finishCounter) + 1;
  const unfinished = arr
    .filter((p) => !p.rank)
    .sort((a, b) => b.progress - a.progress || b.wpm - a.wpm);

  unfinished.forEach((p) => {
    p.rank = nextRank++;
  });

  return [...arr].sort((a, b) => (a.rank || 999) - (b.rank || 999));
}

function checkMatchEnd(actorId = null) {
  if (!matchActive || !isHost) return;
  const arr = Object.values(players);

  if (selectedMode === 'battle') {
    const completedPlayer = arr.find((p) => p.progress >= 100);
    const defeatedPlayer = arr.find((p) => p.hp <= 0);

    if (completedPlayer || defeatedPlayer) {
      const winner = completedPlayer || arr.find((p) => p.hp > 0) || players[actorId];
      if (winner) winner.wins = (winner.wins || 0) + 1;
      const reason = completedPlayer
        ? `${winner.name} COMPLETED ALL LINES FIRST!`
        : `${winner.name} KNOCKED OUT THE OPPONENT!`;
      const banner = `🏆 ${winner ? winner.name : 'Player'} WINS THE BATTLE!`;
      const subText = `${reason} • ${winner ? winner.wpm : 0} WPM • Total Wins: ${winner ? winner.wins : 1}`;
      announceHostMatchOver(winner ? winner.id : null, winner ? winner.name : 'Winner', banner, subText);
    }
  } else {
    const allDone = arr.length > 0 && arr.every((p) => p.progress >= 100);
    if (allDone) {
      const ranked = finalizeRanksForRace(arr);
      const winner = ranked.find((p) => p.rank === 1) || ranked[0];
      if (winner) winner.wins = (winner.wins || 0) + 1;
      const banner = `🏆 ${winner.name} WINS IN 1ST PLACE!`;
      const subText = `1st: ${winner.name} (${winner.wpm} WPM) • Total Wins: ${winner.wins}`;
      announceHostMatchOver(winner.id, winner.name, banner, subText);
    }
  }
}

function announceHostMatchOver(winnerId, winnerName, bannerText, subText) {
  broadcastState();
  Object.values(guestConns).forEach((conn) => {
    if (conn && conn.open) {
      conn.send({
        type: 'MATCH_OVER',
        winnerId,
        winnerName,
        bannerText,
        subText,
        updatedPlayers: players
      });
    }
  });
  finishMatch(winnerId, winnerName, bannerText, subText, players);
}

function renderStandingsBoard(updatedPlayers) {
  const board = document.getElementById('standingsBoard');
  const list = Object.values(updatedPlayers || players);
  if (!list.length) {
    board.innerHTML = '';
    return;
  }

  if (selectedMode === 'battle') {
    const sorted = [...list].sort((a, b) => (b.progress - a.progress) || (b.hp - a.hp));
    board.innerHTML = sorted.map((p, idx) => `
      <div class="standing-item ${idx === 0 ? 'first-place' : ''}">
        <span>${idx === 0 ? '🏆 WINNER' : '⚔️ RUNNER-UP'}: ${p.name} ${p.id === myId ? '(You)' : ''}</span>
        <span>${p.progress}% • ${p.hp} HP • ${p.wpm} WPM</span>
      </div>
    `).join('');
    return;
  }

  const ranked = [...list].sort((a, b) => (a.rank || 999) - (b.rank || 999) || b.progress - a.progress);
  board.innerHTML = ranked.map((p, i) => {
    const placeNum = p.rank || (i + 1);
    return `
      <div class="standing-item ${placeNum === 1 ? 'first-place' : ''}">
        <span>${formatOrdinal(placeNum)} PLACE — ${p.name} ${p.id === myId ? '(You)' : ''}</span>
        <span>${p.wpm} WPM • ${p.acc}% ACC • ★${p.wins || 0}</span>
      </div>
    `;
  }).join('');
}

function finishMatch(winnerId, winnerName, bannerText, subText = '', updatedPlayers = null) {
  if (!matchActive) return;
  matchActive = false;
  clearMatchTimers();
  typingInput.disabled = true;

  if (updatedPlayers) {
    players = updatedPlayers;
  }

  if (winnerId === myId && !winRecordedThisMatch) {
    winRecordedThisMatch = true;
    recordLocalWin();
    if (players[myId]) players[myId].wins = savedWins;
  }

  renderTracks();
  renderStandingsBoard(players);
  sfx.victory();

  const resolvedWinnerName = winnerName || players[winnerId]?.name || 'Champion';
  popper.launch(resolvedWinnerName);

  document.getElementById('winnerBanner').textContent = bannerText;
  document.getElementById('winnerSubStats').textContent = subText;
  document.getElementById('resultsBox').classList.remove('hidden');
}

document.getElementById('exitArenaBtn').addEventListener('click', () => {
  clearMatchTimers();
  popper.clear();
  matchActive = false;
  peer?.destroy();
  showView(lobbyView);
  setNetBadge('OFFLINE / READY');
});

loadSavedProfile();