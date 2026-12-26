import { randomInt, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer as httpServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { CFG, createGame, step } from './public/game.js';

const root = fileURLToPath(new URL('./public/', import.meta.url));
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
};

async function serve(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path === '/' ? 'index.html' : path.slice(1);
    const type = mime[extname(file)];
    // 公开目录只提供游戏资源。拒绝隐藏文件、上级目录及 Windows 特殊路径。
    if (!type || !file.split('/').every(part => /^[\w-][\w.-]*$/.test(part))) {
      res.writeHead(404).end();
      return;
    }
    const data = await readFile(join(root, file));
    res.writeHead(200, {
      'Content-Type': type, 'Content-Length': data.length,
      'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff',
    }).end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(404).end();
  }
}

const actions = ['left', 'right', 'down', 'jump', 'fire', 'skill', 'dash'];
const tickMs = 1000 / CFG.hz;
const frameTicks = Math.round(CFG.hz / 20);
const maxPlayers = 8;

function send(ws, data) {
  if (ws.readyState !== WebSocket.OPEN) return;
  if (ws.bufferedAmount > 512 * 1024) return ws.terminate();
  ws.send(data);
}

function broadcast(room, msg) {
  const data = JSON.stringify(msg);
  for (const user of room.users.values()) send(user.ws, data);
}

function roster(room) {
  return [...room.users.values()].map(user => user.player);
}

function describe(room) {
  const payload = {
    type: 'room', code: room.code, phase: room.phase,
    host: room.host, roster: roster(room),
  };
  for (const [id, user] of room.users) send(user.ws, JSON.stringify({ ...payload, id }));
}

function resetInput(user) {
  user.held = {};
  user.pending = {};
  user.lastInput = 0;
}

function start(room, seconds) {
  for (const user of room.users.values()) resetInput(user);
  room.phase = 'playing';
  room.game = createGame(roster(room), seconds);
  room.nextTick = performance.now() + tickMs;
  room.ticks = 0;
  room.events = [];
  describe(room);
  broadcast(room, { type: 'state', state: room.game });
}

function advance(room, now) {
  // 统一按服务器时钟计算步数。事件循环短暂延迟时补算，不向客户端堆发旧画面。
  let publish = false;
  while (now >= room.nextTick && !room.game.done) {
    const inputs = {};
    for (const [id, user] of room.users) {
      if (user.lastInput && now - user.lastInput > 1000) resetInput(user);
      inputs[id] = { ...user.held, ...user.pending };
      user.pending = {};
    }
    step(room.game, inputs);
    room.nextTick += tickMs;
    room.events.push(...room.game.events);
    if (++room.ticks % frameTicks === 0) publish = true;
  }
  if (publish || room.game.done) {
    broadcast(room, { type: 'state', state: { ...room.game, events: room.events } });
    room.events = [];
  }
  if (room.game.done) {
    // 最后一帧已送达各端，结算页由玩家自己保留。房间此时可以补人。
    room.phase = 'over';
    room.game = null;
    describe(room);
  }
}

function leave(room, user) {
  const { id, name } = user.player;
  room.users.delete(id);
  if (!room.users.size) return;
  let message = name + ' 已离开房间';
  if (id === room.host) {
    room.host = room.users.keys().next().value;
    message += '，新房主是' + room.users.get(room.host).player.name;
  }
  if (room.phase === 'playing' && room.users.size < 2) {
    message += '。人数不足，本局结束';
    room.phase = 'lobby';
    room.game = null;
  } else if (room.phase === 'playing') {
    room.game.players = room.game.players.filter(p => p.id !== id);
    room.game.shots = room.game.shots.filter(s => s.owner !== id);
  }
  describe(room);
  broadcast(room, { type: 'notice', message });
}

function addPlayer(room, user, name) {
  const occupied = new Set(roster(room).map(p => p.color));
  let color = 0;
  while (occupied.has(color)) color++;
  const clean = typeof name === 'string'
    ? name.replace(/[\p{Cc}\p{Cf}]/gu, '').trim() : '';
  user.player = {
    id: randomUUID(), color, bot: false,
    name: Array.from(clean).slice(0, 10).join('') || '玩家' + (color + 1),
  };
  room.users.set(user.player.id, user);
  room.host ??= user.player.id;
  describe(room);
}

export function createServer({ seconds = CFG.seconds, heartbeatMs = 5000 } = {}) {
  const server = httpServer(serve);
  const sockets = new WebSocketServer({ server, path: '/ws', maxPayload: 2048 });
  const rooms = new Map();

  sockets.on('connection', ws => {
    const user = { ws };
    let room;
    const error = message => send(ws, JSON.stringify({ type: 'error', message }));
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => ws.terminate());
    ws.on('close', () => {
      if (!room) return;
      leave(room, user);
      if (!room.users.size) rooms.delete(room.code);
    });
    ws.on('message', data => {
      let msg;
      try { msg = JSON.parse(data.toString()); }
      catch { return error('消息格式错误'); }

      if (msg?.type === 'create' || msg?.type === 'join') {
        if (room) return error('请先离开当前房间');
        let code = typeof msg.code === 'string' ? msg.code.trim() : '';
        if (msg.type === 'create') {
          do { code = String(randomInt(100000, 1000000)); } while (rooms.has(code));
          rooms.set(code, { code, users: new Map(), phase: 'lobby' });
        }
        const target = rooms.get(code);
        if (!target) return error('房间号有误或房间已解散，请重新输入');
        if (target.users.size >= maxPlayers) return error('房间已满，最多 8 人');
        if (target.phase === 'playing') return error('本房间已开局，请另建房间');
        room = target;
        addPlayer(room, user, msg.name);
      } else if (msg?.type === 'start') {
        if (!room || room.host !== user.player.id) return error('请等待房主开局');
        if (room.users.size < 2) return error('至少 2 人才能开局，请等待好友');
        if (room.phase === 'playing') return error('对局已开始');
        start(room, seconds);
      } else if (msg?.type === 'input' && room?.phase === 'playing') {
        // 客户端仅能操作自己的按键。两次模拟之间已按下又抬起的轻点至少生效一帧。
        for (const key of actions) {
          const pressed = msg.keys?.[key] === true;
          if (pressed && !user.held[key]) user.pending[key] = true;
          user.held[key] = pressed;
        }
        user.lastInput = performance.now();
      }
    });
  });

  const ticker = setInterval(() => {
    const now = performance.now();
    for (const room of rooms.values()) {
      if (room.phase === 'playing') advance(room, now);
    }
  }, tickMs);
  const heartbeat = setInterval(() => {
    for (const ws of sockets.clients) {
      if (!ws.alive) ws.terminate();
      else if (ws.readyState === WebSocket.OPEN) {
        ws.alive = false;
        ws.ping();
        // 浏览器脚本看不到协议层的 ping/pong，空闲房间也发一条可观察的心跳。
        send(ws, '{"type":"heartbeat"}');
      }
    }
  }, heartbeatMs);
  server.on('close', () => {
    clearInterval(ticker);
    clearInterval(heartbeat);
  });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 3000);
  const server = createServer();
  server.listen(port, host, () => {
    console.log('游戏服务已启动 http://' + host + ':' + server.address().port + '/');
  });
}
