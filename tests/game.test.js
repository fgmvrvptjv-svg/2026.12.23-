import test from 'node:test';
import assert from 'node:assert/strict';
import { CFG, PLATFORMS, createGame, ranking, step } from '../public/game.js';

const roster = Array.from({ length: 8 }, (_, color) => ({
  id: String(color), color, name: '测试' + color, bot: false,
}));
const duel = () => createGame(roster.slice(0, 2));

function play(game, frames, inputs = {}) {
  const events = [];
  for (let i = 0; i < frames; i++) {
    step(game, inputs);
    events.push(...game.events);
  }
  return events;
}

test('A2 跳上低台、按下穿台、走出边缘落地、跑动松开和地图边界', () => {
  const game = duel();
  const [p] = game.players;
  const jump = () => step(game, { 0: { jump: true } });
  jump();
  assert.ok(!p.grounded && p.vy < 0);
  assert.equal(game.events[0].type, 'jump');
  const events = play(game, 50);
  assert.equal(events.filter(e => e.type === 'land').length, 1);
  assert.ok(p.grounded && p.y === PLATFORMS[1].y);
  step(game, { 0: { down: true } });
  play(game, 40);
  assert.equal(p.y, PLATFORMS[0].y);
  jump();
  play(game, 50);
  play(game, 45, { 0: { right: true } });
  assert.ok(p.x > 500 && p.y === PLATFORMS[0].y);
  const stopped = p.x;
  step(game);
  assert.equal(p.x, stopped);
  play(game, 320, { 0: { left: true }, 1: { right: true } });
  assert.ok(p.x >= 0 && game.players[1].x <= CFG.width);
});

test('A2 抛物线上升后下降、命中扣血，平台挡住向下的球', () => {
  const game = duel();
  const [p, q] = game.players;
  step(game, { 0: { fire: true } });
  const [shot] = game.shots;
  assert.equal(shot.owner, p.id);
  assert.ok(shot.vy < 0);
  const initial = shot.y;
  play(game, 24);
  assert.ok(shot.vy > 0 && shot.y < initial);
  const events = play(game, 30);
  assert.ok(events.some(e => e.type === 'hit' && e.id === q.id));
  assert.equal(q.hp, CFG.hp - CFG.damage);
  assert.equal(game.shots.length, 0);
  Object.assign(p, { x: 250, y: PLATFORMS[1].y });
  q.x = 250;
  step(game, { 0: { fire: true } });
  play(game, 30);
  assert.equal(game.shots.length, 0);
  assert.equal(q.hp, CFG.hp - CFG.damage);
});

test('A2 冲刺能迎面穿过便球，按住不能无视冷却', () => {
  const game = duel();
  const [, q] = game.players;
  step(game, { 0: { fire: true } });
  play(game, 34);
  const x = q.x;
  const events = play(game, 30, { 1: { dash: true } });
  assert.equal(events.filter(e => e.type === 'dash').length, 1);
  assert.ok(q.x < x - 100 && !q.dash && q.dashCd > 0);
  assert.equal(q.hp, CFG.hp);
  play(game, CFG.dashCd * CFG.hz - 30);
  step(game, { 1: { dash: true } });
  assert.equal(q.dashCd, CFG.dashCd);
});

test('A2 机关枪只连发五颗，逐颗命中，六秒后才能再次发动', () => {
  const game = duel();
  const [p, q] = game.players;
  const keys = { 0: { skill: true } };
  const events = play(game, 6 * CFG.hz, keys);
  assert.equal(events.filter(e => e.type === 'skill').length, 1);
  assert.equal(events.filter(e => e.type === 'throw').length, 5);
  assert.equal(q.hp, CFG.hp - 5 * CFG.burstDamage);
  step(game, keys);
  assert.equal(p.skillCd, CFG.skillCd);
  assert.equal(p.ammo, 4);
});

test('A2 击倒只计一分，倒地无法操作，复活满血并有短暂无敌', () => {
  const game = duel();
  const [p, q] = game.players;
  for (let i = 0; i < 180 && !q.respawn; i++) step(game, { 0: { fire: true } });
  assert.equal(q.hp, 0);
  assert.equal(p.score, 1);
  assert.equal(q.respawn, CFG.respawn);
  assert.ok(game.events.some(e => e.type === 'ko' && e.id === q.id));
  const x = q.x;
  play(game, CFG.respawn * CFG.hz - 1, { 1: { jump: true, left: true, skill: true } });
  assert.ok(q.respawn > 0 && q.x === x && !q.skillCd);
  assert.equal(p.score, 1);
  step(game);
  assert.ok(game.events.some(e => e.type === 'spawn' && e.id === q.id));
  assert.ok(q.hp === CFG.hp && q.shield === CFG.shield);
  Object.assign(p, { x: q.x - 50, y: q.y });
  play(game, 20, { 0: { fire: true } });
  assert.equal(q.hp, CFG.hp);
  play(game, 80);
  assert.equal(q.shield, 0);
});

test('A2 结算使用并列名次，保留入场顺序，结束后不再推进', () => {
  const game = createGame(roster.slice(0, 4), 1);
  game.players.forEach((p, i) => { p.score = [3, 1, 3, 2][i]; });
  play(game, CFG.hz);
  assert.ok(game.done && game.time === 0);
  assert.deepEqual(ranking(game).map(p => [p.id, p.rank]),
    [['0', 1], ['2', 1], ['3', 3], ['1', 4]]);
  assert.deepEqual(game.players.map(p => p.id), ['0', '1', '2', '3']);
  const before = structuredClone(game);
  step(game, { 0: { skill: true, jump: true } });
  assert.deepEqual(game, before);
});

test('A2 电脑追击高台上的玩家，沿低台、中台跳到对侧高台', () => {
  const game = duel();
  Object.assign(game.players[0], { x: 320, y: 232, shield: 5 });
  game.players[1].bot = true;
  const landings = play(game, 3 * CFG.hz).filter(e => e.id === '1' && e.type === 'land');
  assert.deepEqual(landings.slice(0, 3).map(e => e.y), [424, 324, 232]);
  assert.ok(landings[2].x < CFG.width / 2);
});

for (const n of [1, 7]) {
  test('A2 对战 ' + n + ' 名电脑跑满 90 秒，验证攻防、计分、复活和重开', t => {
    const members = roster.slice(0, n + 1).map((p, i) => ({ ...p, bot: i > 0 }));
    const game = createGame(members);
    const opening = structuredClone(game);
    const keys = { 0: { fire: true, skill: true } };
    const events = play(game, 90 * CFG.hz - 1, keys);
    assert.ok(!game.done && game.time > 0);
    step(game, keys);
    events.push(...game.events);
    assert.ok(game.done && !game.time);
    const cpu = events.filter(e => e.id !== '0');
    for (const type of ['jump', 'dash', 'throw', 'hit', 'ko', 'spawn'])
      assert.ok(cpu.some(e => e.type === type), '电脑缺少事件 ' + type);
    assert.ok(cpu.some(e => e.type === 'land' && e.y < PLATFORMS[0].y));
    assert.ok(game.players[0].score > 0 && game.players.slice(1).some(p => p.score > 0));
    const kos = events.filter(e => e.type === 'ko').length;
    assert.equal(game.players.reduce((sum, p) => sum + p.score, 0), kos);
    assert.deepEqual(createGame(game.players), opening);
    t.diagnostic('总击倒 ' + kos + '，按入场顺序得分 ' + game.players.map(p => p.score).join('、'));
  });
}
