import express from 'express';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import { randomUUID } from 'crypto';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const PORT = process.env.PORT || 3000;

// ===================== In-Memory Room Management =====================
const rooms = new Map();

class Room {
  constructor(roomId) {
    this.roomId = roomId;
    this.sessions = new Map();
  }

  addSession(ws, id, name) {
    this.sessions.set(ws, { id, name });
  }

  removeSession(ws) {
    return this.sessions.get(ws);
  }

  broadcast(except, msg) {
    const data = JSON.stringify(msg);
    for (const [ws] of this.sessions) {
      if (ws !== except && ws.readyState === 1) {
        try { ws.send(data); } catch { }
      }
    }
  }

  forward(targetId, msg) {
    const data = JSON.stringify(msg);
    for (const [ws, session] of this.sessions) {
      if (session.id === targetId && ws.readyState === 1) {
        try { ws.send(data); } catch { }
        break;
      }
    }
  }

  getPeerList(excludeWs) {
    return [...this.sessions.entries()]
      .filter(([ws]) => ws !== excludeWs)
      .map(([_, s]) => ({ id: s.id, name: s.name }));
  }

  getRoom() {
    if (this.sessions.size === 0) return null;
    return this;
  }
}

function getOrCreateRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, new Room(roomId));
  }
  return rooms.get(roomId);
}

// ===================== WebSocket Handling =====================
wss.on('connection', (ws) => {
  let currentRoom = null;
  let sessionData = null;

  ws.on('message', (rawMessage) => {
    let data;
    try { data = JSON.parse(rawMessage); } catch { return; }

    const { type } = data;

    if (type === 'join') {
      if (currentRoom) return; // Already joined
      
      const roomId = data.roomId || 'default';
      const id = randomUUID().slice(0, 8);
      const name = (data.name || 'Guest').slice(0, 20);

      currentRoom = getOrCreateRoom(roomId);

      // Check room size limit
      if (currentRoom.sessions.size >= 8) {
        ws.send(JSON.stringify({ type: 'error', message: 'Room full (max 8)' }));
        ws.close(1000, 'full');
        return;
      }

      currentRoom.addSession(ws, id, name);
      sessionData = { id, name };

      // Send joined confirmation
      ws.send(JSON.stringify({
        type: 'joined',
        id,
        name,
        peers: currentRoom.getPeerList(ws)
      }));

      // Notify others
      currentRoom.broadcast(ws, { type: 'peer-joined', id, name });
    }

    else if (type === 'signal') {
      if (!sessionData || !currentRoom) return;
      currentRoom.forward(data.to, {
        type: 'signal',
        from: sessionData.id,
        signal: data.signal
      });
    }

    else if (type === 'chat') {
      if (!sessionData || !currentRoom) return;
      currentRoom.broadcast(null, {
        type: 'chat',
        from: sessionData.id,
        name: sessionData.name,
        text: String(data.text || '').slice(0, 500),
        time: Date.now()
      });
    }

    else if (type === 'reaction') {
      if (!sessionData || !currentRoom) return;
      currentRoom.broadcast(null, {
        type: 'reaction',
        from: sessionData.id,
        name: sessionData.name,
        emoji: String(data.emoji || 'thumbsup').slice(0, 20)
      });
    }

    else if (type === 'hand') {
      if (!sessionData || !currentRoom) return;
      currentRoom.broadcast(null, {
        type: 'hand',
        from: sessionData.id,
        name: sessionData.name,
        raised: !!data.raised
      });
    }

    else if (type === 'status') {
      if (!sessionData || !currentRoom) return;
      currentRoom.broadcast(ws, {
        type: 'status',
        from: sessionData.id,
        mic: !!data.mic,
        cam: !!data.cam
      });
    }

    else if (type === 'leave') {
      handleLeave();
    }
  });

  ws.on('close', () => {
    handleLeave();
  });

  ws.on('error', () => {
    handleLeave();
  });

  function handleLeave() {
    if (!currentRoom || !sessionData) return;
    currentRoom.removeSession(ws);
    currentRoom.broadcast(null, {
      type: 'peer-left',
      id: sessionData.id,
      name: sessionData.name
    });
    
    // Clean up empty rooms
    if (currentRoom.sessions.size === 0) {
      rooms.delete(currentRoom.roomId);
    }
  }
});

// ===================== Static Files & Routes =====================
app.use(express.static('public'));

// Landing page
app.get('/', (req, res) => {
  res.send(getLandingHTML());
});

// Room page - pass roomId via template
app.get('/room/:roomId', (req, res) => {
  const roomId = String(req.params.roomId || 'default')
    .toLowerCase()
    .replace(/[^a-z0-9\-_]/g, '') || 'default';
  res.send(getRoomHTML(roomId));
});

// ===================== HTML Templates =====================
function getLandingHTML() {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>vjvc · اتاق گفتگو</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { font-family: system-ui, -apple-system, BlinkMacSystemFont, sans-serif; }
    .bg-mesh {
      background-color: #090205;
      background-image: 
        radial-gradient(at 0% 0%, rgba(225, 29, 72, 0.18) 0px, transparent 50%),
        radial-gradient(at 100% 100%, rgba(136, 19, 55, 0.12) 0px, transparent 50%);
    }
  </style>
</head>
<body class="bg-mesh text-white min-h-screen flex items-center justify-center p-4">
  <div class="w-full max-w-md">
    <div class="text-center mb-8">
      <div class="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-gradient-to-tr from-red-600 via-rose-600 to-rose-500 shadow-2xl shadow-rose-600/40 mb-4 border border-rose-400/20">
        <span class="text-3xl font-black tracking-tighter text-white">vjvc</span>
      </div>
      <h1 class="text-5xl font-black tracking-tight bg-gradient-to-r from-white via-rose-100 to-rose-300 bg-clip-text text-transparent">vjvc</h1>
      <p class="text-rose-300/70 mt-3 text-xs tracking-wide" id="subtitle">صدا · تصویر · اشتراک صفحه · چت</p>
    </div>

    <div class="bg-neutral-900/80 backdrop-blur-2xl border border-rose-900/30 rounded-3xl p-7 shadow-2xl shadow-black/60">
      <div class="space-y-5">
        <div>
          <label class="block text-xs font-medium text-rose-300/80 mb-2" id="labelName">نام شما</label>
          <input id="name" type="text" maxlength="20"
            class="w-full bg-neutral-950/80 border border-neutral-800 rounded-2xl px-4 py-3.5 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition text-base text-rose-50 placeholder-neutral-600" />
        </div>
        <div>
          <label class="block text-xs font-medium text-rose-300/80 mb-2" id="labelRoom">شناسه اتاق</label>
          <input id="room" type="text" maxlength="30"
            class="w-full bg-neutral-950/80 border border-neutral-800 rounded-2xl px-4 py-3.5 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition text-base text-rose-50 placeholder-neutral-600" />
        </div>
        <button id="joinBtn"
          class="w-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 active:scale-[0.98] transition-all rounded-2xl py-4 font-bold text-lg shadow-xl shadow-red-900/50 border border-rose-400/30 text-white">
          ورود به اتاق
        </button>
      </div>
    </div>

    <div class="flex justify-center mt-6 gap-3">
      <button id="langFa" class="px-4 py-1.5 rounded-full text-xs font-semibold transition">فارسی</button>
      <button id="langEn" class="px-4 py-1.5 rounded-full text-xs font-semibold transition">English</button>
    </div>
  </div>

  <script>
    let lang = localStorage.getItem('vjvc-lang') || 'fa';
    const t = {
      fa: { subtitle: 'صدا · تصویر · اشتراک صفحه · چت امن', labelName: 'نام شما', labelRoom: 'شناسه اتاق', join: 'ورود به اتاق', phName: 'مثلاً علی', phRoom: 'مثلاً dostan' },
      en: { subtitle: 'Audio · Video · Screen · Secure Chat', labelName: 'Your Name', labelRoom: 'Room ID', join: 'Join Room', phName: 'e.g. Alex', phRoom: 'e.g. friends' }
    };
    function applyLang() {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
      document.getElementById('subtitle').textContent = t[lang].subtitle;
      document.getElementById('labelName').textContent = t[lang].labelName;
      document.getElementById('labelRoom').textContent = t[lang].labelRoom;
      document.getElementById('joinBtn').textContent = t[lang].join;
      document.getElementById('name').placeholder = t[lang].phName;
      document.getElementById('room').placeholder = t[lang].phRoom;
      document.getElementById('langFa').className = 'px-4 py-1.5 rounded-full text-xs font-semibold transition ' + (lang === 'fa' ? 'bg-rose-600 text-white shadow-lg shadow-rose-900/40' : 'bg-neutral-900 text-neutral-400 hover:text-white');
      document.getElementById('langEn').className = 'px-4 py-1.5 rounded-full text-xs font-semibold transition ' + (lang === 'en' ? 'bg-rose-600 text-white shadow-lg shadow-rose-900/40' : 'bg-neutral-900 text-neutral-400 hover:text-white');
    }
    document.getElementById('langFa').onclick = () => { lang = 'fa'; localStorage.setItem('vjvc-lang', lang); applyLang(); };
    document.getElementById('langEn').onclick = () => { lang = 'en'; localStorage.setItem('vjvc-lang', lang); applyLang(); };

    const nameInput = document.getElementById('name');
    const roomInput = document.getElementById('room');
    nameInput.value = localStorage.getItem('vjvc-name') || '';
    roomInput.value = localStorage.getItem('vjvc-room') || '';

    document.getElementById('joinBtn').onclick = () => {
      const name = nameInput.value.trim() || (lang === 'fa' ? 'مهمان' : 'Guest');
      let room = roomInput.value.trim().toLowerCase().replace(/[^a-z0-9\\-_]/g, '');
      if (!room) room = Math.random().toString(36).slice(2, 10);
      localStorage.setItem('vjvc-name', name);
      localStorage.setItem('vjvc-room', room);
      location.href = '/room/' + room + '?name=' + encodeURIComponent(name);
    };
    [nameInput, roomInput].forEach(el => el.addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('joinBtn').click(); }));
    applyLang();
  </script>
</body>
</html>`;
}

function getRoomHTML(roomId) {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>vjvc · ${roomId}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; }
    .video-grid { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); transition: all 0.3s ease; }
    .video-grid.spotlight { grid-template-columns: 1fr; }
    .video-grid.spotlight .media-card:not(.is-spotlight) { display: none; }
    .media-card { background: #0b0206; border-radius: 24px; position: relative; overflow: hidden; aspect-ratio: 16/9; border: 1px solid rgba(225, 29, 72, 0.15); box-shadow: 0 10px 30px -10px rgba(0,0,0,0.8); transition: all 0.3s ease; }
    .media-card.is-spotlight { aspect-ratio: 16/9; max-height: 70vh; }
    .media-card video { width: 100%; height: 100%; object-fit: cover; background: #060103; display: none; }
    .media-card.has-video video { display: block; }
    .media-card.has-video .avatar-placeholder { display: none; }
    .avatar-placeholder { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; width: 100%; background: radial-gradient(circle at center, rgba(159, 18, 57, 0.15) 0%, rgba(9, 2, 5, 0.95) 100%); }
    .btn { transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); }
    .btn:active { transform: scale(0.92); }
    .toast {
      position: fixed; bottom: 110px; left: 50%; transform: translateX(-50%);
      background: rgba(18, 2, 6, 0.95); border: 1px solid rgba(225, 29, 72, 0.4); padding: 10px 22px;
      border-radius: 999px; font-size: 13px; z-index: 60; animation: toastIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      box-shadow: 0 10px 25px -5px rgba(225, 29, 72, 0.3);
    }
    @keyframes toastIn { from { opacity: 0; transform: translate(-50%, 20px); } to { opacity: 1; transform: translate(-50%, 0); } }
    .sharing-banner {
      position: absolute; top: 16px; left: 50%; transform: translateX(-50%);
      background: rgba(225, 29, 72, 0.95); color: white; font-size: 12px; font-weight: 600;
      padding: 6px 18px; border-radius: 999px; z-index: 10; display: none;
      box-shadow: 0 4px 20px rgba(225, 29, 72, 0.4);
    }
    .reaction-float {
      position: fixed; width: 42px; height: 42px; pointer-events: none; z-index: 70;
      animation: floatUp 2.2s ease-out forwards;
    }
    @keyframes floatUp {
      0% { opacity: 1; transform: translateY(0) scale(1); }
      100% { opacity: 0; transform: translateY(-120px) scale(1.35); }
    }
    .hand-badge {
      position: absolute; top: 12px; left: 12px; background: rgba(251, 191, 36, 0.95);
      width: 34px; height: 34px; border-radius: 50%;
      display: none; align-items: center; justify-content: center; z-index: 15;
      box-shadow: 0 4px 12px rgba(251, 191, 36, 0.4);
    }
    .hand-badge.show { display: flex; }
    .status-icons {
      position: absolute; top: 12px; right: 12px; display: flex; gap: 4px; z-index: 15;
    }
    .status-icons span {
      width: 26px; height: 26px; border-radius: 8px; background: rgba(0,0,0,0.65);
      display: flex; align-items: center; justify-content: center;
    }
    ::-webkit-scrollbar { width: 5px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(225, 29, 72, 0.2); border-radius: 10px; }
    ::-webkit-scrollbar-thumb:hover { background: rgba(225, 29, 72, 0.4); }
  </style>
</head>
<body class="bg-neutral-950 text-white h-screen flex flex-col overflow-hidden">
  <header class="flex items-center justify-between px-5 py-3.5 bg-neutral-900/90 border-b border-rose-950/60 backdrop-blur-xl z-20">
    <div class="flex items-center gap-3">
      <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-600 flex items-center justify-center shadow-lg shadow-rose-600/30 border border-rose-400/20">
        <span class="text-xs font-black">vjvc</span>
      </div>
      <div>
        <div class="font-extrabold text-sm tracking-wide text-rose-500">vjvc</div>
        <div class="text-[11px] text-neutral-400 font-mono">اتاق: ${roomId}</div>
      </div>
    </div>
    <div class="flex items-center gap-2">
      <button id="langToggle" class="text-xs bg-neutral-800/80 hover:bg-neutral-700 px-3 py-1.5 rounded-full transition font-medium border border-neutral-700/50">EN</button>
      <button id="copyLink" class="text-xs bg-neutral-800/80 hover:bg-neutral-700 px-3 py-1.5 rounded-full transition border border-neutral-700/50"></button>
      <button id="participantsBtn" class="text-xs bg-neutral-800/80 hover:bg-neutral-700 px-3 py-1.5 rounded-full transition border border-neutral-700/50 flex items-center justify-center w-9 h-9">
        <img src="https://api.iconify.design/lucide:users.svg?color=%23f43f5e" class="w-4 h-4" alt="users"/>
      </button>
      <span id="peerCount" class="text-xs bg-rose-950/40 border border-rose-900/40 px-3 py-1.5 rounded-full text-rose-300 font-medium">1</span>
    </div>
  </header>

  <main class="flex-1 flex overflow-hidden relative bg-gradient-to-b from-neutral-950 via-[#0a0104] to-[#0f0206]">
    <div class="flex-1 p-4 md:p-5 overflow-y-auto flex items-start justify-center">
      <div id="videos" class="video-grid w-full max-w-7xl"></div>
    </div>

    <div id="participantsPanel" class="absolute top-4 left-4 w-64 bg-neutral-900/95 border border-rose-950/50 rounded-2xl shadow-2xl backdrop-blur-xl z-30 hidden">
      <div class="p-3 border-b border-rose-950/40 text-sm font-bold text-rose-100 flex justify-between items-center">
        <span id="partTitle">شرکت‌کنندگان</span>
        <button id="closePart" class="text-neutral-400 hover:text-white">X</button>
      </div>
      <div id="participantsList" class="p-2 max-h-72 overflow-y-auto space-y-1 text-sm"></div>
    </div>

    <aside id="chatPanel" class="w-80 md:w-96 bg-neutral-900/95 border-r border-rose-950/50 flex flex-col hidden md:flex backdrop-blur-2xl z-10 shadow-2xl">
      <div class="p-4 border-b border-rose-950/40 flex items-center justify-between bg-neutral-950/30">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-xl bg-rose-600/20 border border-rose-500/30 flex items-center justify-center">
            <img src="https://api.iconify.design/lucide:message-square.svg?color=%23f43f5e" class="w-4 h-4" alt="chat"/>
          </div>
          <span class="text-sm font-bold text-rose-100" id="chatTitle">چت گروهی</span>
        </div>
        <button id="closeChatMobile" class="md:hidden text-neutral-400 hover:text-white p-1">X</button>
      </div>
      <div id="chatMessages" class="flex-1 overflow-y-auto p-4 space-y-4 text-sm"></div>
      <div class="p-3.5 border-t border-rose-950/50 bg-neutral-950/60">
        <form id="chatForm" class="flex items-center gap-2">
          <input id="chatInput" type="text" maxlength="500" autocomplete="off"
            class="flex-1 bg-neutral-900 border border-neutral-800 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 text-rose-50 placeholder-neutral-500 transition shadow-inner" />
          <button type="submit" class="btn w-11 h-11 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-rose-900/50 border border-rose-400/30 flex-shrink-0">
            <img src="https://api.iconify.design/lucide:send.svg?color=%23ffffff" class="w-4 h-4" alt="send"/>
          </button>
        </form>
      </div>
    </aside>
  </main>

  <div id="sharingBanner" class="sharing-banner">شما در حال اشتراک صفحه هستید</div>

  <!-- Reactions -->
  <div id="reactionsBar" class="fixed bottom-28 left-1/2 -translate-x-1/2 flex gap-2 bg-neutral-900/90 border border-rose-950/50 rounded-full px-3 py-2 shadow-xl z-40 backdrop-blur">
    <button class="reaction-btn w-9 h-9 rounded-full hover:bg-neutral-800 flex items-center justify-center transition" data-emoji="thumbsup" title="Like">
      <img src="https://api.iconify.design/lucide:thumbs-up.svg?color=%23f43f5e" class="w-5 h-5" alt="like"/>
    </button>
    <button class="reaction-btn w-9 h-9 rounded-full hover:bg-neutral-800 flex items-center justify-center transition" data-emoji="heart" title="Love">
      <img src="https://api.iconify.design/lucide:heart.svg?color=%23f43f5e" class="w-5 h-5" alt="heart"/>
    </button>
    <button class="reaction-btn w-9 h-9 rounded-full hover:bg-neutral-800 flex items-center justify-center transition" data-emoji="laugh" title="Laugh">
      <img src="https://api.iconify.design/lucide:laugh.svg?color=%23f43f5e" class="w-5 h-5" alt="laugh"/>
    </button>
    <button class="reaction-btn w-9 h-9 rounded-full hover:bg-neutral-800 flex items-center justify-center transition" data-emoji="fire" title="Fire">
      <img src="https://api.iconify.design/lucide:flame.svg?color=%23f43f5e" class="w-5 h-5" alt="fire"/>
    </button>
    <button class="reaction-btn w-9 h-9 rounded-full hover:bg-neutral-800 flex items-center justify-center transition" data-emoji="clap" title="Clap">
      <img src="https://api.iconify.design/lucide:hand.svg?color=%23f43f5e" class="w-5 h-5" alt="clap"/>
    </button>
    <button class="reaction-btn w-9 h-9 rounded-full hover:bg-neutral-800 flex items-center justify-center transition" data-emoji="party" title="Party">
      <img src="https://api.iconify.design/lucide:party-popper.svg?color=%23f43f5e" class="w-5 h-5" alt="party"/>
    </button>
  </div>

  <footer class="bg-neutral-900/95 border-t border-rose-950/60 px-4 py-4 flex items-center justify-center gap-3 md:gap-4 backdrop-blur-2xl z-20">
    <button id="micBtn" class="btn w-13 h-13 md:w-14 md:h-14 rounded-2xl bg-neutral-800/90 hover:bg-neutral-700 border border-neutral-700/50 flex items-center justify-center shadow-lg transition group" title="Mute">
      <img id="micIcon" src="https://api.iconify.design/lucide:mic.svg?color=%23f43f5e" class="w-5 h-5 md:w-6 md:h-6 group-hover:scale-110 transition" alt="mic"/>
    </button>
    <button id="camBtn" class="btn w-13 h-13 md:w-14 md:h-14 rounded-2xl bg-neutral-800/90 hover:bg-neutral-700 border border-neutral-700/50 flex items-center justify-center shadow-lg transition group" title="Camera">
      <img id="camIcon" src="https://api.iconify.design/lucide:video.svg?color=%23f43f5e" class="w-5 h-5 md:w-6 md:h-6 group-hover:scale-110 transition" alt="cam"/>
    </button>
    <button id="screenBtn" class="btn w-13 h-13 md:w-14 md:h-14 rounded-2xl bg-neutral-800/90 hover:bg-neutral-700 border border-neutral-700/50 flex items-center justify-center shadow-lg transition group" title="Share">
      <img id="screenIcon" src="https://api.iconify.design/lucide:screen-share.svg?color=%23f43f5e" class="w-5 h-5 md:w-6 md:h-6 group-hover:scale-110 transition" alt="screen"/>
    </button>
    <button id="handBtn" class="btn w-13 h-13 md:w-14 md:h-14 rounded-2xl bg-neutral-800/90 hover:bg-neutral-700 border border-neutral-700/50 flex items-center justify-center shadow-lg transition group" title="Raise Hand">
      <img id="handIcon" src="https://api.iconify.design/lucide:hand.svg?color=%23f43f5e" class="w-5 h-5 md:w-6 md:h-6" alt="hand"/>
    </button>
    <button id="leaveBtn" class="btn w-15 h-15 md:w-16 md:h-16 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 flex items-center justify-center shadow-xl shadow-red-600/40 border border-rose-400/30 transition group" title="Leave">
      <img src="https://api.iconify.design/lucide:phone-off.svg?color=%23ffffff" class="w-6 h-6 md:w-7 md:h-7 group-hover:scale-110 transition" alt="leave"/>
    </button>
    <button id="chatToggle" class="btn md:hidden w-13 h-13 rounded-2xl bg-neutral-800/90 hover:bg-neutral-700 border border-neutral-700/50 flex items-center justify-center shadow-lg transition group">
      <img src="https://api.iconify.design/lucide:message-square.svg?color=%23f43f5e" class="w-5 h-5" alt="chat"/>
    </button>
  </footer>

  <script>
    const ROOM = "${roomId}";
    const NAME = new URLSearchParams(location.search).get('name') || localStorage.getItem('vjvc-name') || 'Guest';
    let lang = localStorage.getItem('vjvc-lang') || 'fa';

    const i18n = {
      fa: {
        copy: 'کپی لینک', chat: 'چت گروهی', ph: 'پیام خود را بنویسید...', joined: 'وارد اتاق شد', left: 'از اتاق خارج شد',
        system: 'سیستم', you: 'شما', people: 'نفر', sharing: 'شما در حال اشتراک صفحه هستید',
        participants: 'شرکت‌کنندگان'
      },
      en: {
        copy: 'Copy Link', chat: 'Group Chat', ph: 'Type a message...', joined: 'joined the room', left: 'left the room',
        system: 'System', you: 'You', people: 'people', sharing: 'You are sharing your screen',
        participants: 'Participants'
      }
    };
    const t = (k) => i18n[lang][k];

    const REACTION_ICONS = {
      thumbsup: 'https://api.iconify.design/lucide:thumbs-up.svg?color=%23f43f5e',
      heart: 'https://api.iconify.design/lucide:heart.svg?color=%23f43f5e',
      laugh: 'https://api.iconify.design/lucide:laugh.svg?color=%23f43f5e',
      fire: 'https://api.iconify.design/lucide:flame.svg?color=%23f43f5e',
      clap: 'https://api.iconify.design/lucide:hand.svg?color=%23f43f5e',
      party: 'https://api.iconify.design/lucide:party-popper.svg?color=%23f43f5e'
    };

    function applyLang() {
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
      document.getElementById('copyLink').textContent = t('copy');
      document.getElementById('chatTitle').textContent = t('chat');
      document.getElementById('chatInput').placeholder = t('ph');
      document.getElementById('langToggle').textContent = lang === 'fa' ? 'EN' : 'FA';
      document.getElementById('sharingBanner').textContent = t('sharing');
      document.getElementById('partTitle').textContent = t('participants');
      updatePeerCount();
      renderParticipants();
    }
    document.getElementById('langToggle').onclick = () => {
      lang = lang === 'fa' ? 'en' : 'fa';
      localStorage.setItem('vjvc-lang', lang);
      applyLang();
    };

    const ICE = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
        { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
        { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }
      ]
    };

    let ws, myId = null;
    let audioStream = null, videoStream = null, screenStream = null;
    let micEnabled = true, camEnabled = false, handRaised = false;
    const peers = new Map();

    const videosEl = document.getElementById('videos');
    const chatEl = document.getElementById('chatMessages');

    function playTone(freq, duration, type = 'sine') {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.07, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      } catch {}
    }
    function soundJoin() { playTone(660, 0.1); setTimeout(() => playTone(880, 0.12), 90); }
    function soundLeave() { playTone(420, 0.18, 'triangle'); }

    function showToast(msg) {
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 2500);
    }

    function updatePeerCount() {
      document.getElementById('peerCount').textContent = (peers.size + 1) + ' ' + t('people');
    }

    function renderParticipants() {
      const list = document.getElementById('participantsList');
      let html = \`
        <div class="flex items-center justify-between px-2.5 py-2 rounded-xl bg-rose-950/30">
          <span class="font-medium">\${NAME} (\${t('you')})</span>
          <span class="text-xs flex gap-1.5 items-center">
            <img src="https://api.iconify.design/lucide:\${micEnabled ? 'mic' : 'mic-off'}.svg?color=%23f43f5e" class="w-3.5 h-3.5"/>
            <img src="https://api.iconify.design/lucide:\${camEnabled ? 'video' : 'video-off'}.svg?color=%23f43f5e" class="w-3.5 h-3.5"/>
            \${handRaised ? '<img src="https://api.iconify.design/lucide:hand.svg?color=%23fbbf24" class="w-3.5 h-3.5"/>' : ''}
          </span>
        </div>\`;
      for (const [id, p] of peers) {
        html += \`
          <div class="flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-neutral-800/50">
            <span>\${p.name}</span>
            <span class="text-xs flex gap-1.5 items-center">
              <img src="https://api.iconify.design/lucide:\${p.mic !== false ? 'mic' : 'mic-off'}.svg?color=%23f43f5e" class="w-3.5 h-3.5"/>
              <img src="https://api.iconify.design/lucide:\${p.cam ? 'video' : 'video-off'}.svg?color=%23f43f5e" class="w-3.5 h-3.5"/>
              \${p.hand ? '<img src="https://api.iconify.design/lucide:hand.svg?color=%23fbbf24" class="w-3.5 h-3.5"/>' : ''}
            </span>
          </div>\`;
      }
      list.innerHTML = html;
    }

    function addChat(name, text, isMe = false, timeStr = '') {
      const div = document.createElement('div');
      const time = timeStr || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const isSystem = name === t('system');

      if (isSystem) {
        div.className = 'text-center my-2';
        div.innerHTML = \`<span class="inline-block bg-neutral-900/80 border border-neutral-800 text-neutral-400 text-[11px] px-3 py-1 rounded-full">\${text}</span>\`;
      } else {
        const align = isMe ? (lang === 'fa' ? 'text-left' : 'text-right') : (lang === 'fa' ? 'text-right' : 'text-left');
        div.className = align + ' flex flex-col';
        const bubbleBg = isMe ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-rose-900/30' : 'bg-neutral-900 text-neutral-100 border border-neutral-800';
        const initial = name.charAt(0).toUpperCase();
        div.innerHTML = \`
          <div class="inline-flex flex-col max-w-[88%] \${isMe ? 'items-end' : 'items-start'}">
            <div class="flex items-center gap-1.5 mb-1 \${isMe ? 'flex-row-reverse' : 'flex-row'}">
              <span class="w-5 h-5 rounded-full bg-rose-600/30 border border-rose-500/40 text-[10px] font-bold flex items-center justify-center text-rose-300">\${initial}</span>
              <span class="text-[11px] font-semibold text-neutral-400">\${name}</span>
            </div>
            <div class="rounded-2xl px-4 py-2.5 shadow-md \${bubbleBg}">
              <div class="text-xs leading-relaxed break-words">\${escapeHtml(text)}</div>
              <div class="text-[9px] opacity-75 mt-1 \${isMe ? 'text-rose-100 text-left' : 'text-neutral-400 text-right'}">\${time}</div>
            </div>
          </div>\`;
      }
      chatEl.appendChild(div);
      chatEl.scrollTop = chatEl.scrollHeight;
    }

    function escapeHtml(s) {
      return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    }

    function showReaction(key, name) {
      const url = REACTION_ICONS[key] || REACTION_ICONS.thumbsup;
      const el = document.createElement('div');
      el.className = 'reaction-float';
      el.innerHTML = \`<img src="\${url}" class="w-full h-full" alt=""/>\`;
      el.style.left = (28 + Math.random() * 44) + '%';
      el.style.bottom = '140px';
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 2300);
      showToast(name);
    }

    function createMediaCard(id, name, isLocal = false) {
      let wrap = document.getElementById('card-' + id);
      if (wrap) return { card: wrap, video: wrap.querySelector('video') };

      wrap = document.createElement('div');
      wrap.className = 'media-card';
      wrap.id = 'card-' + id;
      const initial = name ? name.charAt(0).toUpperCase() : '?';

      wrap.innerHTML = \`
        <div class="hand-badge">
          <img src="https://api.iconify.design/lucide:hand.svg?color=%231c1917" class="w-4 h-4"/>
        </div>
        <div class="status-icons">
          <span class="mic-status"><img src="https://api.iconify.design/lucide:mic.svg?color=%23f43f5e" class="w-3.5 h-3.5"/></span>
          <span class="cam-status" style="display:none"><img src="https://api.iconify.design/lucide:video.svg?color=%23f43f5e" class="w-3.5 h-3.5"/></span>
        </div>
        <div class="avatar-placeholder">
          <div class="w-20 h-20 rounded-3xl bg-gradient-to-tr from-red-600 via-rose-600 to-rose-500 flex items-center justify-center shadow-2xl shadow-rose-600/40 border border-rose-400/30 mb-3">
            <span class="text-3xl font-black text-white">\${initial}</span>
          </div>
          <div class="text-sm font-bold text-rose-100 tracking-wide">\${name} \${isLocal ? '(' + t('you') + ')' : ''}</div>
          <div class="text-[11px] text-rose-300/60 mt-1">بدون تصویر</div>
        </div>
        <video autoplay playsinline \${isLocal ? 'muted' : ''}></video>
        <div class="absolute bottom-3 \${lang === 'fa' ? 'right-3' : 'left-3'} bg-black/70 backdrop-blur-md text-xs px-3 py-1.5 rounded-xl border border-white/10 font-medium text-rose-100 shadow-lg z-10 flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span>\${name} \${isLocal ? '(' + t('you') + ')' : ''}</span>
        </div>
      \`;
      videosEl.appendChild(wrap);
      return { card: wrap, video: wrap.querySelector('video') };
    }

    function updateCardStatus(id, { mic, cam, hand }) {
      const card = document.getElementById('card-' + id);
      if (!card) return;
      const micEl = card.querySelector('.mic-status img');
      const camEl = card.querySelector('.cam-status');
      const handEl = card.querySelector('.hand-badge');
      if (micEl) micEl.src = \`https://api.iconify.design/lucide:\${mic !== false ? 'mic' : 'mic-off'}.svg?color=%23f43f5e\`;
      if (camEl) {
        camEl.style.display = cam ? 'flex' : 'none';
      }
      if (handEl) handEl.classList.toggle('show', !!hand);
    }

    function setSpotlight(activeId) {
      const grid = videosEl;
      if (!activeId) {
        grid.classList.remove('spotlight');
        document.querySelectorAll('.media-card').forEach(c => c.classList.remove('is-spotlight'));
        return;
      }
      grid.classList.add('spotlight');
      document.querySelectorAll('.media-card').forEach(c => {
        c.classList.toggle('is-spotlight', c.id === 'card-' + activeId || c.id === 'card-' + activeId + '-screen');
      });
    }

    // ===================== WebSocket with Auto-Reconnect =====================
    function connectWS() {
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(proto + '//' + location.host + '/ws');

      ws.onopen = () => {
        console.log('✓ WebSocket connected');
        ws.send(JSON.stringify({ type: 'join', roomId: ROOM, name: NAME }));
      };

      ws.onmessage = async (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'joined') {
          myId = msg.id;
          createMediaCard(myId, NAME, true);
          for (const p of msg.peers) {
            await createPeer(p.id, p.name, true);
          }
          updatePeerCount();
          renderParticipants();
          sendStatus();
        } else if (msg.type === 'peer-joined') {
          await createPeer(msg.id, msg.name, true);
          updatePeerCount();
          addChat(t('system'), msg.name + ' ' + t('joined'));
          showToast(msg.name + ' ' + t('joined'));
          soundJoin();
          renderParticipants();
        } else if (msg.type === 'peer-left') {
          removePeer(msg.id);
          updatePeerCount();
          addChat(t('system'), msg.name + ' ' + t('left'));
          showToast(msg.name + ' ' + t('left'));
          soundLeave();
          renderParticipants();
          setSpotlight(null);
        } else if (msg.type === 'signal') {
          await handleSignal(msg.from, msg.signal);
        } else if (msg.type === 'chat') {
          addChat(msg.name, msg.text, msg.from === myId, new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        } else if (msg.type === 'reaction') {
          showReaction(msg.emoji, msg.name);
        } else if (msg.type === 'hand') {
          if (msg.from === myId) return;
          const p = peers.get(msg.from);
          if (p) {
            p.hand = msg.raised;
            updateCardStatus(msg.from, { mic: p.mic, cam: p.cam, hand: p.hand });
            renderParticipants();
          }
        } else if (msg.type === 'status') {
          if (msg.from === myId) return;
          const p = peers.get(msg.from);
          if (p) {
            p.mic = msg.mic;
            p.cam = msg.cam;
            updateCardStatus(msg.from, { mic: p.mic, cam: p.cam, hand: p.hand });
            renderParticipants();
          }
        } else if (msg.type === 'error') {
          alert(msg.message);
          location.href = '/';
        }
      };
      ws.onclose = () => {
        console.log('✗ WebSocket closed, reconnecting...');
        setTimeout(connectWS, 2500);
      };
      ws.onerror = (e) => {
        console.error('WebSocket error:', e);
      };
    }

    function sendStatus() {
      if (ws?.readyState === 1) {
        ws.send(JSON.stringify({ type: 'status', mic: micEnabled, cam: camEnabled }));
      }
    }

    // ===================== WebRTC Peer Management =====================
    async function createPeer(id, name, isInitiator) {
      if (peers.has(id)) return;

      const pc = new RTCPeerConnection(ICE);
      const { card, video } = createMediaCard(id, name, false);
      const peer = { pc, name, card, video, stream: null, mic: true, cam: false, hand: false };
      peers.set(id, peer);

      // Add local tracks
      await addAllTracksToPC(pc);

      pc.onicecandidate = (e) => {
        if (e.candidate) sendSignal(id, { type: 'candidate', candidate: e.candidate });
      };

      pc.ontrack = (e) => {
        if (!peer.stream) {
          peer.stream = new MediaStream();
          video.srcObject = peer.stream;
        }
        peer.stream.addTrack(e.track);
        card.classList.add('has-video');
      };

      pc.onconnectionstatechange = () => {
        console.log(\`Connection state with \${name}: \${pc.connectionState}\`);
      };

      if (isInitiator) {
        try {
          await new Promise(r => setTimeout(r, 100));
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          sendSignal(id, { type: 'offer', sdp: offer });
        } catch (err) {
          console.warn('createOffer error:', err);
        }
      }
    }

    async function addAllTracksToPC(pc) {
      const addTrackSafe = async (stream) => {
        if (!stream) return;
        for (const track of stream.getTracks()) {
          const already = pc.getSenders().some(s => s.track === track);
          if (!already) {
            try {
              pc.addTrack(track, stream);
            } catch (e) {
              console.warn('addTrack failed:', e);
            }
          }
        }
      };
      await addTrackSafe(audioStream);
      await addTrackSafe(videoStream);
      await addTrackSafe(screenStream);
    }

    async function handleSignal(fromId, signal) {
      let peer = peers.get(fromId);
      if (!peer) return;
      const pc = peer.pc;

      try {
        if (signal.type === 'offer') {
          if (pc.signalingState !== 'stable') {
            await pc.setLocalDescription({ type: 'rollback' });
          }
          await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
          await addAllTracksToPC(pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendSignal(fromId, { type: 'answer', sdp: answer });
        } else if (signal.type === 'answer') {
          await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        } else if (signal.type === 'candidate' && signal.candidate) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
          } catch { }
        }
      } catch (e) {
        console.warn('handleSignal error:', e);
      }
    }

    function sendSignal(to, signal) {
      if (ws?.readyState === 1) {
        ws.send(JSON.stringify({ type: 'signal', to, signal }));
      }
    }

    function removePeer(id) {
      const peer = peers.get(id);
      if (!peer) return;
      try { peer.pc.close(); } catch { }
      peer.card?.remove();
      peers.delete(id);
    }

    // ===================== Media Controls - Fixed =====================
    async function ensureAudio() {
      if (audioStream) return true;
      try {
        audioStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: false
        });

        // Add to all existing peers
        for (const { pc } of peers.values()) {
          const track = audioStream.getAudioTracks()[0];
          const sender = pc.getSenders().find(s => s.track?.kind === 'audio');
          if (sender) {
            await sender.replaceTrack(track);
          } else {
            pc.addTrack(track, audioStream);
          }
        }
        return true;
      } catch (e) {
        console.error('Audio error:', e);
        showToast(lang === 'fa' ? 'دسترسی میکروفون داده نشد' : 'Microphone denied');
        return false;
      }
    }

    async function toggleMic() {
      const ok = await ensureAudio();
      if (!ok) return;
      micEnabled = !micEnabled;
      if (audioStream) {
        audioStream.getAudioTracks().forEach(tr => tr.enabled = micEnabled);
      }

      const btn = document.getElementById('micBtn');
      const icon = document.getElementById('micIcon');
      if (micEnabled) {
        icon.src = 'https://api.iconify.design/lucide:mic.svg?color=%23f43f5e';
        btn.classList.remove('bg-rose-600', 'border-rose-400');
        btn.classList.add('bg-neutral-800');
      } else {
        icon.src = 'https://api.iconify.design/lucide:mic-off.svg?color=%23ffffff';
        btn.classList.add('bg-rose-600', 'border-rose-400');
        btn.classList.remove('bg-neutral-800');
      }
      updateCardStatus(myId, { mic: micEnabled, cam: camEnabled, hand: handRaised });
      sendStatus();
      renderParticipants();
    }

    async function toggleCam() {
      const btn = document.getElementById('camBtn');
      const icon = document.getElementById('camIcon');
      const { card, video } = createMediaCard(myId, NAME, true);

      if (camEnabled && videoStream) {
        // Stop camera
        videoStream.getTracks().forEach(t => t.stop());
        for (const { pc } of peers.values()) {
          const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
          if (sender) {
            if (screenStream && screenStream.getVideoTracks()[0]) {
              await sender.replaceTrack(screenStream.getVideoTracks()[0]);
            } else {
              await sender.replaceTrack(null);
            }
          }
        }
        videoStream = null;
        camEnabled = false;
        if (!screenStream) {
          card.classList.remove('has-video');
          video.srcObject = null;
        }
        icon.src = 'https://api.iconify.design/lucide:video.svg?color=%23f43f5e';
        btn.classList.remove('bg-rose-600', 'border-rose-400');
        btn.classList.add('bg-neutral-800');
        sendStatus();
        renderParticipants();
        return;
      }

      try {
        videoStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: 24 },
          audio: false
        });
        camEnabled = true;
        video.srcObject = videoStream;
        card.classList.add('has-video');

        const track = videoStream.getVideoTracks()[0];
        for (const { pc } of peers.values()) {
          const sender = pc.getSenders().find(s => s.track?.kind === 'video');
          if (sender) {
            await sender.replaceTrack(track);
          } else {
            pc.addTrack(track, videoStream);
          }
        }

        icon.src = 'https://api.iconify.design/lucide:video.svg?color=%23ffffff';
        btn.classList.add('bg-rose-600', 'border-rose-400');
        btn.classList.remove('bg-neutral-800');
        sendStatus();
        renderParticipants();
      } catch (e) {
        console.error('Camera error:', e);
        showToast(lang === 'fa' ? 'دسترسی دوربین داده نشد' : 'Camera denied');
      }
    }

    async function toggleScreen() {
      const btn = document.getElementById('screenBtn');
      const icon = document.getElementById('screenIcon');
      const banner = document.getElementById('sharingBanner');

      if (screenStream) {
        // Stop screen share
        screenStream.getTracks().forEach(t => t.stop());
        const videoTrack = videoStream?.getVideoTracks()[0];
        for (const { pc } of peers.values()) {
          const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
          if (sender) {
            if (videoTrack) {
              await sender.replaceTrack(videoTrack);
            } else {
              await sender.replaceTrack(null);
            }
          }
        }
        screenStream = null;
        banner.style.display = 'none';
        document.getElementById('card-' + myId + '-screen')?.remove();
        setSpotlight(null);
        icon.src = 'https://api.iconify.design/lucide:screen-share.svg?color=%23f43f5e';
        btn.classList.remove('bg-rose-600', 'border-rose-400');
        btn.classList.add('bg-neutral-800');
        return;
      }

      try {
        screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: 15, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });

        const { card, video } = createMediaCard(myId + '-screen', NAME + ' (Screen)', true);
        video.srcObject = screenStream;
        card.classList.add('has-video');

        const track = screenStream.getVideoTracks()[0];
        for (const { pc } of peers.values()) {
          const sender = pc.getSenders().find(s => s.track?.kind === 'video');
          if (sender) {
            await sender.replaceTrack(track);
          } else {
            pc.addTrack(track, screenStream);
          }
        }

        screenStream.getVideoTracks()[0].onended = () => toggleScreen();
        banner.style.display = 'block';
        setSpotlight(myId + '-screen');
        icon.src = 'https://api.iconify.design/lucide:screen-share-off.svg?color=%23ffffff';
        btn.classList.add('bg-rose-600', 'border-rose-400');
        btn.classList.remove('bg-neutral-800');
      } catch (e) {
        console.error('Screen share error:', e);
        if (e.name !== 'NotAllowedError') {
          showToast(lang === 'fa' ? 'اشتراک صفحه لغو شد' : 'Screen share cancelled');
        }
      }
    }

    function toggleHand() {
      handRaised = !handRaised;
      const btn = document.getElementById('handBtn');
      const icon = document.getElementById('handIcon');
      if (handRaised) {
        btn.classList.add('bg-amber-500', 'border-amber-400');
        btn.classList.remove('bg-neutral-800');
        icon.src = 'https://api.iconify.design/lucide:hand.svg?color=%23ffffff';
      } else {
        btn.classList.remove('bg-amber-500', 'border-amber-400');
        btn.classList.add('bg-neutral-800');
        icon.src = 'https://api.iconify.design/lucide:hand.svg?color=%23f43f5e';
      }
      updateCardStatus(myId, { mic: micEnabled, cam: camEnabled, hand: handRaised });
      if (ws?.readyState === 1) {
        ws.send(JSON.stringify({ type: 'hand', raised: handRaised }));
      }
      renderParticipants();
    }

    // ===================== Event Listeners =====================
    document.getElementById('micBtn').onclick = toggleMic;
    document.getElementById('camBtn').onclick = toggleCam;
    document.getElementById('screenBtn').onclick = toggleScreen;
    document.getElementById('handBtn').onclick = toggleHand;
    document.getElementById('leaveBtn').onclick = () => {
      try { ws?.send(JSON.stringify({ type: 'leave' })); } catch { }
      [audioStream, videoStream, screenStream].forEach(s => s?.getTracks().forEach(t => t.stop()));
      peers.forEach(p => { try { p.pc.close(); } catch { } });
      ws?.close();
      location.href = '/';
    };
    document.getElementById('copyLink').onclick = () => {
      navigator.clipboard.writeText(location.origin + '/room/' + ROOM);
      showToast(lang === 'fa' ? 'لینک کپی شد' : 'Link copied');
    };
    document.getElementById('chatForm').onsubmit = (e) => {
      e.preventDefault();
      const input = document.getElementById('chatInput');
      const text = input.value.trim();
      if (!text || !ws || ws.readyState !== 1) return;
      ws.send(JSON.stringify({ type: 'chat', text }));
      input.value = '';
    };
    document.getElementById('chatToggle').onclick = () => document.getElementById('chatPanel').classList.toggle('hidden');
    document.getElementById('closeChatMobile').onclick = () => document.getElementById('chatPanel').classList.add('hidden');
    document.getElementById('participantsBtn').onclick = () => {
      document.getElementById('participantsPanel').classList.toggle('hidden');
      renderParticipants();
    };
    document.getElementById('closePart').onclick = () => document.getElementById('participantsPanel').classList.add('hidden');

    document.querySelectorAll('.reaction-btn').forEach(btn => {
      btn.onclick = () => {
        const key = btn.dataset.emoji;
        if (ws?.readyState === 1) {
          ws.send(JSON.stringify({ type: 'reaction', emoji: key }));
        }
        showReaction(key, NAME);
      };
    });

    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'm' || e.key === 'M') toggleMic();
      if (e.key === 'c' || e.key === 'C') toggleCam();
      if (e.key === 's' || e.key === 'S') toggleScreen();
      if (e.key === 'h' || e.key === 'H') toggleHand();
    });

    applyLang();
    ensureAudio().then(connectWS);
  </script>
</body>
</html>`;
}

// Start server
server.listen(PORT, () => {
  console.log(\`🚀 VJVC Server running at http://localhost:\${PORT}\`);
});
