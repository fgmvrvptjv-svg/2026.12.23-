// 同机自动化。独立桌面和触屏模拟浏览器通过页面操作，另开一间八人房跑满 90 秒。
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, appendFile } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'
import WebSocket from 'ws'
import { createServer } from '../server.js'
import { ranking } from '../public/game.js'

// 默认跑完整双房。--air 10 仅重复空中片段，--load 增加两个独立页面的七电脑乱斗。
const args = process.argv.slice(2)
const air = args.includes('--air')
const load = args.includes('--load')
const count = args[args.indexOf('--air') + 1]
const rounds = air && count && !count.startsWith('--') ? Number(count) : 1
assert.ok(Number.isSafeInteger(rounds) && rounds > 0)
const dir = 'docs/tasks/GAME-001/FIX-01/evidence/h2'
const log = dir + '/' + (air ? (load ? 'air-load' : 'air-normal') : 'online') + '.jsonl'
const channel = process.env.CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium')
const server = createServer()
const browsers = [], sockets = [], errors = []
let heartbeat, started
const ms = () => Math.round((performance.now() - started) * 10) / 10

async function until(check, label, timeout = 6000) {
  const end = Date.now() + timeout
  while (!check()) {
    if (errors.length) throw errors[0]
    if (Date.now() > end) throw Error('等待超时 · ' + label)
    await wait(10)
  }
}

// 只监听线上消息，不读取或修改客户端游戏对象。每秒保存一次快照，用于逐端比对。
function monitor(trace) {
  const m = { snapshots: new Map(), moves: new Set(), shots: new Set(), hurt: new Set(), airborne:new Map(), timeline:[] }
  m.read = payload => {
    const msg = JSON.parse(payload.toString())
    if (msg.type === 'error') errors.push(Error(msg.message))
    if (msg.type === 'room') m.room = msg
    if (msg.type !== 'state') return
    const s = msg.state
    if (m.final) {
      if (!s.done && !m.restart) {
        if (!m.requested) errors.push(Error('未要求重开就收到新对局'))
        m.restart = s
      }
      return
    }
    m.first ??= s
    m.latest = s
    if (s.done) m.final = s
    m.timeline.push([s.frame, s.players.map(p=>[p.hp,p.score]),
      s.events.filter(e=>e.type==='hit' || e.type==='ko').map(e=>[e.type,e.id])])
    if (trace && !trace.players.every(p=>p.land && p.shot)) {
      const at = {ms:ms(),frame:s.frame}
      if (!trace.both && s.players.every(p=>!p.grounded)) trace.both = at
      s.players.forEach((p,i)=>{
        const f = trace.players[i]
        if (!p.grounded) f.jump ??= at
        if (p.grounded && f.jump) f.land ??= at
        if (p.throwing && !f.shot) {
          const ball = s.shots.find(b=>b.owner===p.id)
          f.shot={...at,grounded:p.grounded,dir:p.dir,vx:ball?.vx ?? null,vy:ball?.vy ?? null}
        }
      })
    }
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

async function openPlayer(browser, url, mobile, name, trace) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1440, height: 900 },
    isMobile: mobile, hasTouch: mobile
  })
  page.setDefaultTimeout(8000)
  const m = monitor(trace)
  page.on('pageerror', err => errors.push(err))
  page.on('websocket', ws => {
    ws.on('framereceived', e => m.read(e.payload))
    // 记录浏览器真正发出的第一份按键包，frame 仅表示当时最后收到的服务器帧。
    ws.on('framesent', e => {
      const {keys} = JSON.parse(e.payload)
      for (const k of ['jump','fire']) {
        if (keys?.[k]) trace.input[k] ??= {ms:ms(),frame:m.latest?.frame}
      }
    })
  })
  await page.goto(url)
  await page.click('#online')
  await page.fill('#playerName', name)
  return { page, m, device: mobile ? 'mobile' : 'pc' }
}

// 在另一个浏览器跑两局七电脑乱斗。每轮前检查剩余时间，防止负载提前结束。
async function parallelGames(url, pages) {
  return Promise.all(pages.map(async page=>{
    const clock = page.locator('#timer')
    if (!await clock.isVisible() || /^0:[01]/.test(await clock.textContent())) {
      await page.goto(url)
      await page.click('#solo')
      await page.click('#bots button:last-child')
      await page.click('#fight')
      await page.waitForSelector('#scores > span:nth-child(8)')
      await page.keyboard.down('j')
      await page.keyboard.down('k')
    }
    return clock.innerText()
  }))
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
  const table = ranking(ref.final).map(p=>[p.name,p.score,p.rank])
  for (const [,score,rank] of table) {
    assert.equal(rank,1+ref.final.players.filter(p=>p.score>score).length)
  }
  for (const m of clients) {
    assert.equal(m.room.code, ref.room.code)
    assert.equal(m.room.phase, 'over')
    assert.ok(m.snapshots.size >= 90)
    assert.deepEqual(m.snapshots, ref.snapshots)
    assert.deepEqual(m.timeline,ref.timeline)
    assert.deepEqual(m.final.players, ref.final.players)
    assert.deepEqual(ranking(m.final).map(p=>[p.name,p.score,p.rank]),table)
  }
  console.log(n + ' 人房各端快照及结算一致，按入场顺序得分', ref.final.players.map(p => p.score))
  return {connections:n,frames:ref.timeline.length,hits:ref.timeline.flatMap(row=>row[2]).filter(e=>e[0]==='hit').length,table}
}

async function save(players, scene) {
  await Promise.all(players.map(({ page, device }) =>
    page.screenshot({ path: dir + '/' + scene + '-' + device + '.png' })))
}

async function play(pc, mobile, record) {
  const keys = pc.page.keyboard
  const cdp = await mobile.page.context().newCDPSession(mobile.page)
  const touch = (type, pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] })
  async function center(selector) {
    const locator = mobile.page.locator(selector)
    await locator.waitFor()
    const box = await locator.boundingBox()
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const [stick,jump,fire] = await Promise.all(['#stick','[data-key=jump]','[data-key=fire]'].map(center))
  await touch('touchStart', stick)
  await Promise.all([keys.down('d'), touch('touchMove', { x: stick.x - 24, y: stick.y })])
  await wait(180)
  await Promise.all([keys.up('d'), touch('touchEnd')])
  record.jumpAt = ms()
  await Promise.all([keys.down('Space'),touch('touchStart',jump)])
  // 松开跳跃与等待两端确认同时进行。离地后不再查找控件或固定等待。
  await Promise.all([keys.up('Space'),touch('touchEnd'),
    until(()=>record.pc.both && record.mobile.both,'两端起跳')])
  record.fireAt = ms()
  record.reactionMs = +(record.fireAt - Math.max(record.pc.both.ms,record.mobile.both.ms)).toFixed(1)
  await Promise.all([keys.down('j'), touch('touchStart', fire)])
  await until(()=>[record.pc,record.mobile].every(t=>t.players.every(p=>p.shot && p.land)),'两端首次投掷及落地')
  for (const t of [record.pc,record.mobile]) {
    assert.ok(t.input.jump && t.input.fire,'未观察到真实起跳或投掷输入')
    for (const [i,p] of t.players.entries()) {
      assert.ok(!p.shot.grounded && p.jump.frame<=p.shot.frame && p.shot.frame<p.land.frame,'首次出手不在空中')
      assert.ok(Number.isFinite(p.shot.vx) && Number.isFinite(p.shot.vy),'首次出手缺少对应弹丸')
      const dir = i===0 ? 1 : -1
      assert.deepEqual([p.shot.dir,Math.sign(p.shot.vx)],[dir,dir],'首次出手方向或球速错误')
    }
  }
  const actions = t => t.players.map(p=>[p.jump.frame,p.shot.frame,p.land.frame,p.shot.dir,p.shot.vx,p.shot.vy])
  assert.deepEqual(actions(record.pc),actions(record.mobile),'两端起跳、出手、落地或速度不同步')
  await until(()=>[pc,mobile].every(({m})=>m.airborne.size===2),'双方空中出手')
  assert.deepEqual(pc.m.airborne,mobile.m.airborne)
  assert.deepEqual(pc.m.airborne.get(pc.m.room.id).slice(1),[1,1])
  assert.deepEqual(pc.m.airborne.get(mobile.m.room.id).slice(1),[-1,-1])
  console.log('双方空中发射首帧、朝向和球速方向一致', [...pc.m.airborne.values()])
  if (air) {
    await Promise.all([keys.up('j'),touch('touchEnd')])
    return
  }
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

function checkRestart(clients) {
  const identities = s => s.players.map(p=>[p.id,p.name,p.bot])
  for (const m of clients) {
    assert.equal(m.restart.frame, 0)
    assert.equal(m.restart.time, 90)
    assert.deepEqual(identities(m.restart),identities(m.final))
    assert.deepEqual(m.restart,clients[0].restart)
    assert.equal(m.restart.shots.length, 0)
    assert.equal(m.restart.players.length, clients.length)
    for (const p of m.restart.players)
      assert.deepEqual([p.hp, p.score, p.respawn, p.skillCd, p.dashCd, p.fireCd, p.ammo],
        [100, 0, 0, 0, 0, 0, 0])
  }
}

async function run(url, pair, record) {
  const [pc,mobile] = pair
  await pc.page.click('#create')
  await until(() => pc.m.room, '房主收到房号')
  await pc.page.locator('#roomCode').waitFor()
  const code = (await pc.page.textContent('#roomCode')).trim()
  assert.match(code, /^\d{6}$/)
  assert.equal(code, pc.m.room.code)
  await mobile.page.fill('#code', code)
  await mobile.page.tap('#join')
  await until(() => pair.every(({ m }) => m.room?.roster.length === 2), '双人房入场')
  const eight = air ? [] : await startEight(url)
  if (!air) assert.notEqual(eight[0].room.code, code)
  await pc.page.click('#start')
  await Promise.all(pair.map(({ page }) => page.locator('#arena').waitFor()))
  if (!air) console.log('A3/A4 · 同机双浏览器和八连接房均已开局，等待 90 秒')
  await play(pc, mobile, record)
  if (air) return
  await until(() => [...pair.map(p => p.m), ...eight].every(m => m.final && m.room.phase === 'over'), '全部结算')
  await Promise.all(pair.map(({ page }) => page.locator('#result').waitFor()))
  await save(pair, 'online')
  record.eight = compare(eight)
  record.pair = compare(pair.map(p => p.m))
  await Promise.all(pair.map(verifyResults))
  for (const m of eight) m.requested = true
  sockets[0].send(JSON.stringify({type:'start'}))
  for (const {m} of pair) m.requested = true
  await pc.page.click('#again')
  await until(() => pair.every(({ m }) => m.restart) && eight.every(m=>m.restart), '双人及八人重开')
  checkRestart(pair.map(p=>p.m))
  checkRestart(eight)
  record.restarted = [2,8]
  for (const { page } of pair) {
    await page.locator('#result').waitFor({ state: 'hidden' })
    await page.locator('#arena').waitFor()
  }
  console.log('A3/A4 · 双方移动、投掷、受击、排名、重开及八连接完整对局通过')
}

function diagnose({pc,mobile}) {
  const result = []
  for (const [i,t] of [pc,mobile].entries()) {
    const name = i ? '触屏' : '键盘'
    const a = pc.players[i], b = mobile.players[i]
    if (!t.input.jump || !t.input.fire) result.push(name+'未观察到客户端输入')
    else if (!a.shot && !b.shot) result.push(name+'已发包但两端未收到出手')
    else if (['jump','land','shot'].some(k=>a[k]?.frame!==b[k]?.frame))
      result.push(name+'两端动作不同步')
    else if (t.input.fire.frame>=t.players[i].land?.frame) result.push(name+'落地后才发出投掷')
    else if (a.shot?.grounded) result.push(name+'客户端已发出，首次看到出手时已落地')
    else if (!a.land) result.push(name+'缺落地记录')
  }
  return result
}

try {
  await mkdir(dir, { recursive: true })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port
  const begin = performance.now()
  for (let i=0; i<(load?3:2); i++) browsers.push(await chromium.launch({channel}))
  const pages = []
  if (load) for (let i=0;i<2;i++) pages.push(await browsers[2].newPage({viewport:{width:1280,height:720}}))
  for (let i=1;i<=rounds;i++) {
    started = performance.now()
    const trace = () => ({input:{},players:[{},{}]})
    const record = {round:i,started:new Date().toISOString(),channel,version:browsers[0].version(),
      node:process.version,platform:process.platform,load,pc:trace(),mobile:trace()}
    const pair = []
    errors.length = 0
    try {
      record.background = await parallelGames(url,pages)
      pair.push(await openPlayer(browsers[0],url,false,'甜筒',record.pc))
      pair.push(await openPlayer(browsers[1],url,true,'泡芙',record.mobile))
      await run(url,pair,record)
      for (const page of pages) await page.waitForSelector('#scores > span:nth-child(8)',{timeout:1500})
      record.backgroundEnd = await Promise.all(pages.map(p=>p.innerText('#timer')))
      if (errors.length) throw errors[0]
      record.ok = true
    } catch (e) {
      record.ok = false
      record.error = e.message.slice(0,500)
      record.diagnosis = diagnose(record)
      console.error(e)
      process.exitCode = 1
    } finally {
      record.elapsedMs = ms()
      // 逐轮追加，即使中途失败也保留该轮及此前的全部观测；不重试覆盖。
      await appendFile(log,JSON.stringify(record)+'\n')
      console.log(i+'/'+rounds,record.ok?'通过':'失败',record.elapsedMs+' ms','确认离地至发令',record.reactionMs,'ms')
      for (const {page} of pair) await page.close()
    }
  }
  console.log('总耗时',Math.round(performance.now()-begin),'ms',log)
} finally {
  clearInterval(heartbeat)
  for (const ws of sockets) ws.terminate()
  await Promise.allSettled(browsers.map(browser => browser.close()))
  server.close()
}
