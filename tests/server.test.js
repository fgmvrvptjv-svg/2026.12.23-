import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { WebSocket } from 'ws';
import { createServer } from '../server.js';
import { CFG } from '../public/game.js';

// 每条用例独立起服，使用真实套接字和短局。完整时长见 online.js。
async function fixture(t, { seconds = 3, heartbeatMs } = {}) {
  const server = createServer({ seconds, heartbeatMs });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = '127.0.0.1:' + server.address().port;
  const clients = [];
  t.after(async () => {
    for (const ws of clients) ws.terminate();
    await new Promise(resolve => server.close(resolve));
  });

  async function connect(options) {
    const ws = new WebSocket('ws://' + address + '/ws', options);
    clients.push(ws);
    const queue = [];
    ws.on('message', data => queue.push(JSON.parse(data.toString())));
    await once(ws, 'open');
    return {
      send: payload => ws.send(JSON.stringify(payload)),
      close: () => ws.close(),
      async next(type, match = () => true) {
        const signal = AbortSignal.timeout(5000);
        while (true) {
          if (!queue.length) await once(ws, 'message', { signal });
          const packet = queue.shift();
          if (packet.type === 'error' && type !== 'error') assert.fail(packet.message);
          if (packet.type === type && match(packet)) return packet;
        }
      },
    };
  }

  async function createRoom(count) {
    const players = [];
    let code;
    for (let i = 0; i < count; i++) {
      const player = await connect();
      player.send({ type: i ? 'join' : 'create', name: '玩家' + (i + 1), code });
      const room = await player.next('room');
      code = room.code;
      player.id = room.id;
      players.push(player);
    }
    return { code, players };
  }
  return { address, connect, createRoom };
}

test('静态服务只公开游戏资源', async t => {
  const { address } = await fixture(t);
  const url = 'http://' + address;
  const game = await fetch(url + '/game.js');
  assert.equal(game.status, 200);
  assert.match(game.headers.get('content-type'), /javascript/);
  await game.text();
  assert.equal((await fetch(url + '/server.js')).status, 404);
  assert.equal((await fetch(url + '/package.json')).status, 404);
});

test('单人等待，房号输错可重试，只有房主可以开局，进行中不可中途加入', async t => {
  const { createRoom, connect } = await fixture(t);
  const { code, players: [host] } = await createRoom(1);
  assert.match(code, /^[1-9]\d{5}$/);
  host.send({ type: 'start' });
  assert.match((await host.next('error')).message, /2 人/);
  const guest = await connect();
  guest.send({ type: 'join', code: '000000' });
  assert.match((await guest.next('error')).message, /房间号/);
  guest.send({ type: 'join', code, name: ' 胡萝卜 ' });
  const room = await guest.next('room');
  assert.equal(room.host, host.id);
  assert.equal(room.roster[1].name, '胡萝卜');
  guest.send({ type: 'start' });
  assert.match((await guest.next('error')).message, /房主/);
  host.send({ type: 'start' });
  await host.next('state');
  const late = await connect();
  late.send({ type: 'join', code });
  assert.match((await late.next('error')).message, /已开局/);
});

for (let n = 2; n <= 8; n++) {
  test(n + ' 人独立连接开局和同步结算' + (n === 8 ? '，拒绝第 9 人' : ''), async t => {
    const { createRoom, connect } = await fixture(t, { seconds: 0.25 });
    const { code, players } = await createRoom(n);
    if (n === 8) {
      const extra = await connect();
      extra.send({ type: 'join', code });
      assert.match((await extra.next('error')).message, /已满/);
    }
    players[0].send({ type: 'start' });
    const results = await Promise.all(players.map(async user => {
      const room = await user.next('room', r => r.phase === 'playing');
      assert.equal(room.id, user.id);
      assert.equal(room.roster.length, n);
      assert.equal(new Set(room.roster.map(p => p.color)).size, n);
      assert.ok(room.roster.every(p => p.bot === false));
      const first = (await user.next('state')).state;
      assert.deepEqual(first.players.map(p => p.id), players.map(p => p.id));
      user.send({ type: 'input', keys: { fire: true } });
      const last = (await user.next('state', r => r.state.done)).state;
      assert.equal(last.time, 0);
      assert.equal((await user.next('room')).phase, 'over');
      return last;
    }));
    for (const result of results) assert.deepEqual(result, results[0]);
  });
}

test('两个房间各自模拟，输入绑定本人的连接，短按不丢，下一局清空状态', async t => {
  const { createRoom } = await fixture(t, { seconds: 0.8 });
  const { players: [host, guest], code } = await createRoom(2);
  const other = await createRoom(2);
  assert.notEqual(code, other.code);
  const another = other.players[0];
  host.send({ type: 'start' });
  another.send({ type: 'start' });
  const first = (await host.next('state')).state;
  const elsewhere = (await another.next('state')).state;
  const keys = { right: true, jump: true, skill: true };
  host.send({ type: 'input', id: guest.id, keys, score: 99, time: 5 });
  host.send({ type: 'input', keys: {} });
  const action = (await guest.next('state', r => r.state.players[0].skillCd > 0)).state;
  assert.ok(action.players[0].y < first.players[0].y);
  assert.equal(action.players[0].score, 0);
  assert.equal(action.players[1].skillCd, 0);
  assert.ok(action.time < first.time);

  const otherEnd = (await another.next('state', r => r.state.done)).state;
  assert.deepEqual(otherEnd.players.map(p => [p.id, p.x, p.hp]),
    elsewhere.players.map(p => [p.id, p.x, p.hp]));
  assert.equal(otherEnd.shots.length, 0);

  await host.next('room', r => r.phase === 'over');
  host.send({ type: 'start' });
  const restart = (await host.next('state')).state;
  assert.equal(restart.time, first.time);
  assert.equal(restart.shots.length, 0);
  for (const p of restart.players) {
    assert.deepEqual([p.hp, p.score, p.skillCd, p.dashCd, p.respawn], [CFG.hp, 0, 0, 0, 0]);
  }
});

test('成员离开及房主移交后继续，只剩一人返回大厅，可邀请新人再开局', async t => {
  const { createRoom, connect } = await fixture(t);
  const { code, players: [host, next, third, fourth] } = await createRoom(4);
  host.send({ type: 'start' });
  await next.next('state');
  fourth.close();
  assert.match((await next.next('notice')).message, /玩家4/);
  await next.next('state', r => r.state.players.length === 3);
  host.close();
  const room = await next.next('room');
  assert.equal(room.host, next.id);
  assert.equal(room.phase, 'playing');
  assert.match((await next.next('notice')).message, /新房主/);
  const { state } = await next.next('state', r => r.state.players.length === 2);
  assert.deepEqual(state.players.map(p => p.id), [next.id, third.id]);
  third.close();
  assert.equal((await next.next('room')).phase, 'lobby');
  assert.match((await next.next('notice')).message, /人数不足/);
  const friend = await connect();
  friend.send({ type: 'join', code });
  await friend.next('room');
  next.send({ type: 'start' });
  assert.equal((await friend.next('state')).state.players.length, 2);
});

for (const first of [0, 1]) {
  test('结算后' + (first ? '客人' : '房主') + '先离开，保留结算状态并允许补人再开', async t => {
    const { createRoom, connect } = await fixture(t, { seconds: 0.4 });
    const { code, players } = await createRoom(2);
    const stay = players[1 - first];
    players[0].send({ type: 'start' });
    await Promise.all(players.map(user => user.next('room', r => r.phase === 'over')));
    players[first].close();
    const alone = await stay.next('room');
    assert.equal(alone.phase, 'over');
    assert.equal(alone.host, stay.id);
    assert.equal(alone.roster.length, 1);
    stay.send({ type: 'start' });
    assert.match((await stay.next('error')).message, /2 人/);
    const newcomer = await connect();
    newcomer.send({ type: 'join', code });
    const joined = await newcomer.next('room');
    assert.equal(joined.host, stay.id);
    assert.equal(joined.phase, 'over');
    stay.send({ type: 'start' });
    const { state } = await newcomer.next('state');
    assert.deepEqual(state.players.map(p => p.id), [stay.id, joined.id]);
    assert.ok(state.players.every(p => p.score === 0 && p.hp === CFG.hp));
  });
}

test('停止上报按键后自动松手，心跳超时后释放座位', async t => {
  const { createRoom, connect } = await fixture(t, { heartbeatMs: 250 });
  const { code, players: [host, guest] } = await createRoom(2);
  const silent = await connect({ autoPong: false });
  silent.send({ type: 'join', code });
  await silent.next('room');
  host.send({ type: 'start' });
  const first = (await guest.next('state')).state;
  host.send({ type: 'input', keys: { right: true } });
  await guest.next('state', r => r.state.players[0].vx > 0);
  assert.match((await guest.next('notice')).message, /离开/);
  const stopped = (await guest.next('state', r => r.state.time < first.time - 1.5)).state;
  assert.equal(stopped.players.length, 2);
  assert.ok(stopped.players[0].x > first.players[0].x);
  assert.equal(stopped.players[0].vx, 0);
});
