// REVIEW-01 第 03、04 项。同机双页面经真实服务打短局，单机用可控时钟复现低帧率。
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from '../server.js'

const full = process.argv.includes('--full')
const dir = 'docs/tasks/GAME-001/FIX-01/evidence/shared/'
const server = createServer({ seconds: full ? 90 : 3 })
const channel = process.env.CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium')
const browser = await chromium.launch({ channel, headless: true })
const errors = []

async function open() {
  const page = await browser.newPage()
  page.on('pageerror', error => errors.push(error))
  page.setDefaultTimeout(10000)
  await page.goto('http://127.0.0.1:' + server.address().port)
  return page
}

async function join(page, code, name) {
  await page.click('#online')
  await page.fill('#playerName', name)
  await page.fill('#code', code)
  await page.click('#join')
  await page.waitForSelector('#roomCode')
}

async function departure(hostLeaves) {
  const host = await open(), guest = await open()
  await host.click('#online')
  await host.fill('#playerName', '栗子')
  await host.click('#create')
  await host.waitForSelector('#roomCode')
  const code = await host.textContent('#roomCode')
  await join(guest, code, '松子')
  await host.click('#start')
  await Promise.all([host, guest].map(page => page.waitForSelector('#result',{timeout:105000})))

  const [leave, stay] = hostLeaves ? [host, guest] : [guest, host]
  const ranks = () => stay.locator('#ranks .rank-row').allTextContents()
  const saved = await ranks()
  assert.equal(saved.length, 2)
  assert.ok(saved.every(row => row.includes('第 1 名')))
  await leave.click('#exit')
  await stay.waitForFunction(() => document.querySelectorAll('#members .member').length === 1)
  await stay.waitForSelector('#toast', { state: 'hidden' })
  assert.ok(await stay.isVisible('#result'))
  assert.deepEqual(await ranks(), saved)
  assert.ok(await stay.isDisabled('#again'))
  if (full) await stay.screenshot({path:dir+(hostLeaves?'host':'guest')+'-left.png'})
  if (hostLeaves) {
    await stay.click('#returnRoom')
    await stay.waitForSelector('#roomCode')
    assert.equal(await stay.textContent('#roomCode'), code)
    assert.match(await stay.textContent('#members .mine'), /房主/)
    assert.ok(await stay.isDisabled('#start'))
    await join(leave, code, '杏仁')
    await stay.click('#start')
  } else {
    await join(leave, code, '核桃')
    await stay.waitForSelector('#again:enabled')
    assert.deepEqual(await ranks(), saved)
    await stay.click('#again')
  }
  await Promise.all([host, guest].map(page => page.waitForSelector('#arena')))
  assert.ok(!await stay.isVisible('#result'))
  // 中途只剩一人仍应回房间，不能误显示上一局的成绩。
  await leave.click('#backBtn')
  await stay.waitForSelector('#roomCode')
  assert.equal(await stay.textContent('#roomCode'), code)
  assert.ok(await stay.isDisabled('#start'))
  assert.equal(await stay.locator('#members .member').count(), 1)
  assert.ok(!await stay.isVisible('#result'))
  console.log('03', hostLeaves ? '房主先退，客人接任并主动回房间' : '客人先退，房主留在成绩页',
    '排名保留、补人再开、中途剩一人回房间通过', saved)
  await Promise.all([host.close(), guest.close()])
}

async function lowFps(ms) {
  const page = await open()
  await page.click('#solo')
  await page.click('#bots button:last-child')
  // 只控制浏览器的时钟、动画帧和可见性，游戏内部状态仍由正式代码推进。
  await page.evaluate(() => {
    let now = 1000, seq = 0, hidden = false, results = 0
    const frames = new Map()
    Object.defineProperty(performance, 'now', { value: () => now })
    window.requestAnimationFrame = fn => { frames.set(++seq, fn); return seq }
    window.cancelAnimationFrame = id => frames.delete(id)
    Object.defineProperty(document, 'hidden', { get: () => hidden })
    new MutationObserver(changes => { results += changes.length })
      .observe(document.querySelector('#ranks'), { childList: true })
    window.clock = {
      advance(count, step) {
        for (let i = 0; i < count; i++) {
          now += step
          const run = [...frames.values()]
          frames.clear()
          for (const fn of run) fn(now)
        }
      },
      hide(value) {
        hidden = value
        document.dispatchEvent(new Event('visibilitychange'))
      },
      results: () => results
    }
  })
  await page.click('#fight')
  const advance = duration => page.evaluate(([n, step]) => window.clock.advance(n, step), [duration / ms, ms])
  const results = () => page.evaluate(() => window.clock.results())
  const timer = () => page.textContent('#timer')
  assert.equal(await timer(), '1:30')
  await advance(10000)
  assert.equal(await timer(), '1:20')
  await page.evaluate(() => window.clock.hide(true))
  await advance(30000)
  await page.evaluate(() => window.clock.hide(false))
  assert.equal(await timer(), '1:20')
  await advance(79000)
  assert.equal(await timer(), '0:01')
  assert.equal(await results(), 0)
  await advance(1000)
  assert.ok(await page.isVisible('#result'))
  assert.equal(await page.locator('.rank-row').count(), 8)
  await advance(5000)
  assert.equal(await results(), 1)
  await page.click('#again')
  assert.equal(await timer(), '1:30')
  const badges = await page.locator('#scores span').allTextContents()
  assert.equal(badges.length, 8)
  assert.ok(badges.every(text => /0\D*$/.test(text)))
  await advance(1000)
  assert.equal(await timer(), '1:29')
  assert.equal(await results(), 1)
  console.log('04', ms + ' ms/帧，前台 10 秒剩 1:20，模拟后台 30 秒不扣时，前台 90 秒仅结算一次，重开归零通过')
  await page.close()
}

try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  await mkdir(dir,{recursive:true})
  console.log(channel, browser.version(), full?'90 秒双房':'3 秒短局')
  for (const ms of [100, 500]) await lowFps(ms)
  await Promise.all([departure(true),departure(false)])
  if (errors.length) throw errors[0]
} finally {
  await browser.close()
  server.close()
}
