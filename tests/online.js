// 同机自动化。独立桌面和触屏模拟浏览器通过页面操作，另开一间八人房跑满 90 秒。
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'
import WebSocket from 'ws'
import { createServer } from '../server.js'

const dir = 'docs/tasks/GAME-001/PRANK-01/evidence'
const channel = process.env.CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium')
const server = createServer()
const browsers = [], sockets = [], errors = []
let heartbeat

async function until(check, label, timeout = 6000) {
  const end = Date.now() + timeout
  while (!check()) {
    if (errors.length) throw errors[0]
    if (Date.now() > end) throw Error('等待超时 · ' + label)
    await wait(50)
  }
}

// 只监听线上消息，不读取或修改客户端游戏对象。每秒保存一次快照，用于逐端比对。
function monitor() {
  const m = { snapshots: new Map(), moves: new Set(), shots: new Set(), hurt: new Set(), airborne:new Map() }
  m.read = payload => {
    const msg = JSON.parse(payload.toString())
    if (msg.type === 'error') errors.push(Error(msg.message))
    if (msg.type === 'room') m.room = msg
    if (msg.type !== 'state') return
    const s = msg.state
    if (m.final) {
      if (!s.done) m.restart ??= s
      return
    }
    m.first ??= s
    m.latest = s
    if (s.done) m.final = s
    const second = Math.ceil(s.time)
    if (!m.snapshots.has(second)) {
      m.snapshots.set(second, s.players.map(p => [p.id, p.x, p.y, p.hp, p.score, p.skillCd]))
    }
    for (const p of s.players) {
      if (p.vx && s.time > 87) m.moves.add(p.id)
      if (p.hp < 100) m.hurt.add(p.id)
      if (!p.grounded && p.throwing && !m.airborne.has(p.id)) {
        const ball=s.shots.find(b=>b.owner===p.id)
        if (ball) m.airborne.set(p.id,[s.frame,p.dir,Math.sign(ball.vx)])
      }
    }
    for (const shot of s.shots) m.shots.add(shot.owner)
  }
  return m
}

async function openPlayer(url, mobile, name) {
  const browser = await chromium.launch({ channel })
  browsers.push(browser)
  const page = await browser.newPage({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1440, height: 900 },
    isMobile: mobile, hasTouch: mobile
  })
  page.setDefaultTimeout(8000)
  const m = monitor()
  page.on('pageerror', err => errors.push(err))
  page.on('websocket', ws => ws.on('framereceived', e => m.read(e.payload)))
  await page.goto(url)
  await page.click('#online')
  await page.fill('#playerName', name)
  return { page, m, device: mobile ? 'mobile' : 'pc' }
}

async function startEight(url) {
  const clients = []
  for (let i = 0; i < 8; i++) {
    const ws = new WebSocket(url.replace('http:', 'ws:') + '/ws')
    sockets.push(ws)
    const m = monitor()
    clients.push(m)
    ws.on('message', m.read)
    ws.on('error', err => errors.push(err))
    await once(ws, 'open')
    ws.send(JSON.stringify({
      type: i ? 'join' : 'create', code: clients[0].room?.code, name: '八人测试' + (i + 1)
    }))
    await until(() => m.room?.roster.length === i + 1, '八人房入场')
  }
  sockets[0].send(JSON.stringify({ type: 'start' }))
  await until(() => clients.every(m => m.first), '八人房开局')
  heartbeat = setInterval(() => {
    sockets.forEach((ws, i) => {
      if (ws.readyState !== WebSocket.OPEN || clients[i].final) return
      ws.send(JSON.stringify({ type: 'input', keys: { fire: true, skill: true } }))
    })
  }, 200)
  return clients
}

function compare(clients) {
  const n = clients.length
  const ref = clients[0]
  assert.equal(new Set(clients.map(m => m.room.id)).size, n)
  assert.equal(ref.first.time, 90)
  assert.equal(ref.final.time, 0)
  assert.equal(ref.final.players.length, n)
  assert.ok(ref.final.players.every(p => !p.bot))
  assert.ok(ref.final.players.some(p => p.score > 0), '无人得分')
  for (const m of clients) {
    assert.equal(m.room.code, ref.room.code)
    assert.equal(m.room.phase, 'over')
    assert.ok(m.snapshots.size >= 90)
    assert.deepEqual(m.snapshots, ref.snapshots)
    assert.deepEqual(m.final.players, ref.final.players)
  }
  console.log(n + ' 人房各端快照及结算一致，按入场顺序得分', ref.final.players.map(p => p.score))
}

async function save(players, scene) {
  await Promise.all(players.map(({ page, device }) =>
    page.screenshot({ path: dir + '/' + scene + '-' + device + '.png' })))
}

async function play(pc, mobile) {
  const keys = pc.page.keyboard
  const cdp = await mobile.page.context().newCDPSession(mobile.page)
  const touch = (type, pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] })
  async function center(selector) {
    const locator = mobile.page.locator(selector)
    await locator.waitFor()
    const box = await locator.boundingBox()
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const stick = await center('#stick')
  await touch('touchStart', stick)
  await Promise.all([keys.down('d'), touch('touchMove', { x: stick.x - 24, y: stick.y })])
  await wait(180)
  await Promise.all([keys.up('d'), touch('touchEnd')])
  const jump = await center('[data-key=jump]')
  await Promise.all([keys.down('Space'),touch('touchStart',jump)])
  await until(()=>pc.m.latest.players.every(p=>!p.grounded),'两端起跳')
  await Promise.all([keys.up('Space'),touch('touchEnd')])
  await wait(190)
  const fire = await center('[data-key=fire]')
  await Promise.all([keys.down('j'), touch('touchStart', fire)])
  await until(()=>[pc,mobile].every(({m})=>m.airborne.size===2),'双方空中出手')
  assert.deepEqual(pc.m.airborne,mobile.m.airborne)
  assert.deepEqual(pc.m.airborne.get(pc.m.room.id).slice(1),[1,1])
  assert.deepEqual(pc.m.airborne.get(mobile.m.room.id).slice(1),[-1,-1])
  console.log('双方空中发射首帧、朝向和球速方向一致', [...pc.m.airborne.values()])
  await until(() => [pc, mobile].every(({ m }) => m.shots.size === 2 && m.hurt.size === 2), '双方投掷并受击')
  for (const { m } of [pc, mobile]) assert.equal(m.moves.size, 2, '两端都应看到双方移动')
  await keys.down('k')
  await save([pc, mobile], 'match')

  // 复活后双方可能相距很远。仅用方向键走近，移动端持续按住投掷。
  const end = Date.now() + 102000
  let direction
  while (!pc.m.final) {
    if (errors.length) throw errors[0]
    if (Date.now() > end) throw Error('等待双人房结算超时')
    const players = pc.m.latest.players
    const self = players.find(p => p.id === pc.m.room.id)
    const other = players.find(p => p.id === mobile.m.room.id)
    const dx = other.x - self.x
    const move = !other.respawn && !self.respawn && Math.abs(dx) > 420
    const next = move ? (dx < 0 ? 'a' : 'd') : undefined
    if (next !== direction) {
      if (direction) await keys.up(direction)
      if (next) await keys.down(next)
      direction = next
    }
    await wait(300)
  }
  if (direction) await keys.up(direction)
  await Promise.all([keys.up('j'), keys.up('k'), touch('touchEnd')])
}

async function verifyResults({ m, page }) {
  const rows = await page.locator('#result .rank-row').allTextContents()
  const players = m.final.players
  assert.equal(rows.length, players.length)
  for (const p of players) {
    const rank = 1 + players.filter(q => q.score > p.score).length
    const row = rows.find(text => text.includes(p.name))
    assert.ok(row, '结算缺少玩家 ' + p.name)
    assert.deepEqual(row.match(/\d+/g)?.map(Number), [rank, p.score])
  }
}

try {
  await mkdir(dir, { recursive: true })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port
  const pc = await openPlayer(url, false, '甜筒')
  const mobile = await openPlayer(url, true, '泡芙')
  const pair = [pc, mobile]
  await pc.page.click('#create')
  await until(() => pc.m.room, '房主收到房号')
  await pc.page.locator('#roomCode').waitFor()
  const code = (await pc.page.textContent('#roomCode')).trim()
  assert.match(code, /^\d{6}$/)
  assert.equal(code, pc.m.room.code)
  await mobile.page.fill('#code', code)
  await mobile.page.tap('#join')
  await until(() => pair.every(({ m }) => m.room?.roster.length === 2), '双人房入场')
  const eight = await startEight(url)
  assert.notEqual(eight[0].room.code, code)
  await pc.page.click('#start')
  await Promise.all(pair.map(({ page }) => page.locator('#arena').waitFor()))
  console.log('A3/A4 · 同机双浏览器和八连接房均已开局，等待 90 秒')
  await play(pc, mobile)
  await until(() => [...pair.map(p => p.m), ...eight].every(m => m.final && m.room.phase === 'over'), '全部结算')
  await Promise.all(pair.map(({ page }) => page.locator('#result').waitFor()))
  await save(pair, 'online')
  compare(eight)
  compare(pair.map(p => p.m))
  await Promise.all(pair.map(verifyResults))
  await pc.page.click('#again')
  await until(() => pair.every(({ m }) => m.restart), '双方重开')
  for (const { m, page } of pair) {
    await page.locator('#result').waitFor({ state: 'hidden' })
    await page.locator('#arena').waitFor()
    assert.equal(m.restart.time, 90)
    assert.equal(m.restart.shots.length, 0)
    assert.equal(m.restart.players.length, 2)
    for (const p of m.restart.players)
      assert.deepEqual([p.hp, p.score, p.respawn, p.skillCd, p.dashCd, p.fireCd, p.ammo],
        [100, 0, 0, 0, 0, 0, 0])
  }
  if (errors.length) throw errors[0]
  console.log('A3/A4 · 双方移动、投掷、受击、排名、重开及八连接完整对局通过')
} finally {
  clearInterval(heartbeat)
  for (const ws of sockets) ws.terminate()
  await Promise.allSettled(browsers.map(browser => browser.close()))
  server.close()
}
