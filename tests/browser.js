// A1 / A2。关闭真实本地服务，并用 Playwright 的离线模式模拟浏览器断网。
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from '../server.js'

const dir = 'docs/tasks/GAME-001/FIX-01/evidence/shared'
const channel = process.env.CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium')
const browser = await chromium.launch({ channel })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const errors = []
context.setDefaultTimeout(10000)
context.on('page', page => page.on('pageerror', error => errors.push(error)))
const save = (page, name) => page.screenshot({ path: dir + '/' + name + '.png' })
let server

async function listen(port = 0) {
  server = createServer()
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  return server.address().port
}

async function open(url, online) {
  const page = await context.newPage()
  const response = await page.goto(url)
  if (!online) assert.ok(response.fromServiceWorker(), '离线页面须由缓存提供')
  assert.equal(await page.evaluate(() => navigator.onLine), online)
  await page.locator('#cache.ready').filter({ hasText: '离线可玩' }).waitFor()
  for (const id of ['prank', 'solo', 'online']) await page.locator('#' + id).waitFor()
  return page
}

async function joke(page) {
  await page.click('#prank')
  await page.fill('#nickname', '芝麻包')
  await page.click('#dollForm button')
  await page.locator('#show[data-name="芝麻包"]').waitFor()
  for (const [button, trick] of [['#trick1', 'plunger'], ['#trick2', 'balloon']]) {
    await page.click(button)
    await page.locator('#show[data-trick=' + trick + ']').waitFor()
    if (trick === 'plunger') {
      await page.waitForTimeout(1950) // 在拔走头套时截图
      await save(page, 'prank')
    }
    await page.locator('#show[data-trick=idle]').waitFor()
  }
  await page.click('#reset')
  await page.locator('#show[data-name="小布袋"][data-trick=idle]').waitFor()
  await page.click('#backBtn')
}

async function fight(page, bots) {
  await page.click('#solo')
  await page.locator('#bots button').filter({ hasText: String(bots) }).click()
  await page.click('#fight')
  const started = Date.now()
  await page.locator('#arena').waitFor()
  await page.keyboard.down('j')
  await page.keyboard.down('k')
  await page.locator('#skillTime').filter({ hasText: /\d/ }).waitFor()
  if (bots === 7) {
    await page.locator('#timer').filter({ hasText: '1:28' }).waitFor()
    await save(page, 'solo-eight')
  }
  await page.locator('#result').waitFor({ timeout: 140000 })
  const elapsed = (Date.now() - started) / 1000
  assert.ok(elapsed >= 89, '应跑满默认 90 秒')
  await page.keyboard.up('j')
  await page.keyboard.up('k')
  const rows = await page.locator('#result .rank-row').allTextContents()
  assert.equal(rows.length, bots + 1)
  const numbers = rows.map(text => text.match(/\d+/g).map(Number))
  const scores = numbers.map(row => row.at(-1))
  assert.ok(scores.some(score => score > 0))
  for (const [i, row] of numbers.entries()) {
    assert.ok(row.length >= 2)
    assert.equal(row[0], 1 + scores.filter(n => n > scores[i]).length)
  }
  if (bots === 7) await save(page, 'solo-result')
  console.log('离线对战 ' + bots + ' 名电脑，耗时 ' + elapsed + ' 秒', rows)
  await page.click('#again')
  await page.locator('#arena').waitFor()
  await page.locator('#timer').filter({ hasText: '1:30' }).waitFor()
  const reset = await page.locator('#scores span').allTextContents()
  assert.equal(reset.length, bots + 1)
  assert.ok(reset.every(text => /0\D*$/.test(text)), '再开局得分应归零')
  await page.click('#backBtn')
}

try {
  await mkdir(dir, { recursive: true })
  const port = await listen()
  const url = 'http://127.0.0.1:' + port + '/'
  const first = await open(url, true)
  await save(first, 'home')
  await new Promise(resolve => server.close(resolve))
  await context.setOffline(true)
  await first.close()
  const page = await open(url, false)
  await joke(page)
  await page.click('#online')
  await page.locator('#netMsg').filter({ hasText: '联网' }).waitFor()
  await save(page, 'offline')
  await page.click('#backBtn')
  console.log('离线关页重开、布偶起名、两招、重置和断网提示通过，开始两局单机')
  const second = await open(url, false)
  await Promise.all([fight(page, 1), fight(second, 7)])
  await second.close()
  await page.click('#online')
  await listen(port)
  await context.setOffline(false)
  await page.click('#create')
  await page.locator('#roomCode').filter({ hasText: /^\d{6}$/ }).waitFor()
  if (errors.length) throw errors[0]
  console.log('离线单机结算与再开、恢复同地址服务和网络后建房通过')
} finally {
  await browser.close()
  if (server?.listening) server.close()
}
