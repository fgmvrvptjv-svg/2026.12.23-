// 同一地址和浏览器资料，依次安装 v2、v3、派单快照 v4 和当前的 v5。
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer as createGameServer } from '../server.js'

const evidence = 'docs/tasks/GAME-001/FIX-01/evidence/shared'
const channel = process.env.CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium')
const types = { '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.js': 'text/javascript' }
const git = (...args) => execFileSync('git', args, { windowsHide: true })
function archived(id, commit) {
  const files = new Map()
  for (const file of git('ls-tree', '--name-only', commit + ':public').toString().trim().split(/\r?\n/)) {
    files.set('/' + file, git('show', commit + ':public/' + file))
  }
  return { id, commit, files }
}

const v2 = archived('v2', '035cdcda50e116d03e475fb30fce007d37117fb9')
const v3 = archived('v3', 'af864390ea923aab3b5a9a3f371da4682ddb6c4d')
const v4 = archived('v4', '3327f5f98b0515781928715c7ca8baf1b1b392a1')
const v5 = { id: 'v5', files: new Map() }
const hasEight = build => build === v4 || build === v5
for (const file of await readdir('public', { withFileTypes: true })) {
  if (file.isFile()) v5.files.set('/' + file.name, await readFile(join('public', file.name)))
}
for (const name of ['/art.js','/prank.js','/prank-motion.js','/sw.js']) {
  assert.notEqual(v5.files.get(name).toString().replaceAll('\r',''),v4.files.get(name).toString().replaceAll('\r',''),name)
}
for (const path of ['/hero.svg', '/art.js']) {
  assert.ok(!v3.files.get(path).equals(v2.files.get(path)), path + ' 应与 v2 不同')
}
for (const path of ['/hero.js', '/icon.svg']) assert.ok(v3.files.has(path) && !v2.files.has(path))
assert.ok(v4.files.has('/ooze.js') && !v3.files.has('/ooze.js'))
assert.ok(!v4.files.get('/prank.js').equals(v3.files.get('/prank.js')))

// 切换版本只换静态资源。最后恢复网络时在原端口启动真实联机服务。
let release = v2
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://127.0.0.1').pathname
  const file = path === '/' ? '/index.html' : path
  const body = release.files.get(file)
  if (!body) return res.writeHead(404).end()
  res.writeHead(200, {
    'Content-Type': types[extname(file)] + '; charset=utf-8',
    'Cache-Control': 'no-cache',
  }).end(body)
})

const temp = resolve('.tmp')
await mkdir(temp, { recursive: true })
await mkdir(evidence, { recursive: true })
const profile = await mkdtemp(join(temp, 'upgrade-'))
let context, port, gameServer
const errors = []
const save = (page, label) => page.screenshot({
  path: join(evidence, 'upgrade-' + label + '.png'), timeout: 60000,
})

async function launch(offline) {
  context = await chromium.launchPersistentContext(profile, {
    channel, offline, viewport: { width: 1440, height: 900 },
  })
  context.setDefaultTimeout(15000)
  context.on('weberror', e => errors.push(e.error()))
  // 始终保留一个空白标签页，关掉旧游戏时不退出整个浏览器。
  if (!context.pages().length) await context.newPage()
}

async function verifyFiles(page, { files, id }) {
  const version = 'roof-game-' + id
  const paths = [...files.keys()].filter(p => p !== '/sw.js').map(p => p === '/index.html' ? '/' : p)
  const contents = await page.evaluate(async ({ paths, version }) => {
    if (!await caches.has(version)) throw Error('缺少缓存 ' + version)
    const cache = await caches.open(version)
    return Promise.all(paths.map(async path => {
      const stored = await cache.match(path)
      const live = await fetch(path, { cache: 'no-store' })
      if (!stored?.ok || !live.ok) throw Error('资源读取失败 ' + path)
      const text = await stored.text()
      if (text !== await live.text()) throw Error('实际响应与缓存不同 ' + path)
      return text
    }))
  }, { paths, version })
  paths.forEach((path, i) => {
    const expected = files.get(path === '/' ? '/index.html' : path)
    assert.ok(Buffer.from(contents[i]).equals(expected), version + ' 与文件内容不同 ' + path)
  })
}

async function open(build, online) {
  const page = await context.newPage()
  const res = await page.goto('http://127.0.0.1:' + port + '/')
  if (build !== v2) assert.ok(res.fromServiceWorker(), '新版首页须经 Service Worker 提供')
  assert.equal(await page.evaluate(() => navigator.onLine), online)
  await page.locator('#cache.ready').filter({ hasText: '离线可玩' }).waitFor()
  await page.locator('#home img[src="/hero.svg"]').evaluate(img => img.decode())
  assert.deepEqual(await page.evaluate(() => caches.keys()), ['roof-game-' + build.id])
  if (build !== v2) assert.equal(await page.locator('link[rel=icon]').getAttribute('href'), '/icon.svg')
  assert.equal(await page.locator('#joke button[id^=trick]').count(), hasEight(build) ? 8 : 2)
  await verifyFiles(page, build)
  return page
}

const original = [[1, 'plunger', 2050], [2, 'balloon', 2050]]
const eight = [
  [3, 'mask', 1140], [4, 'spray', 2190], [7, 'rapid', 2690], [8, 'jetkick', 3380],
  [5, 'skid', 1900], [6, 'meteor', 2020], ...original,
]

async function prank(page, build) {
  await page.click('#prank')
  const images = []
  for (const [id, action, when] of hasEight(build) ? eight : original) {
    const button = page.locator('#trick' + id)
    const before = await page.locator('#show').screenshot()
    await button.click()
    const motion = page.locator('#show[data-trick=' + action + ']')
    await motion.waitFor()
    await page.waitForTimeout(when)
    assert.ok(await motion.isVisible())
    if (hasEight(build)) assert.equal(await button.getAttribute('aria-pressed'), 'true')
    assert.ok(!before.equals(await motion.screenshot()), action + ' 画布没有变化')
    images.push(await page.locator('#joke').screenshot())
    await page.locator('#show[data-trick=idle]').waitFor()
    if (hasEight(build)) assert.equal(await button.getAttribute('aria-pressed'), 'false')
    console.log(build.id + ' 离线出招并回到待机', await button.textContent())
  }
  assert.equal(new Set(images.map(img => img.toString('base64'))).size, images.length)
  // 将原始面板截图并排留证，不改游戏页。
  const proof = await context.newPage()
  await proof.setViewportSize({ width: 2200, height: 900 })
  await proof.setContent('<!doctype html><style>main{display:grid;grid-template-columns:auto auto;width:max-content}</style><main>' +
    images.map(png => '<img src="data:image/png;base64,' + png.toString('base64') + '">').join('') + '</main>')
  await proof.locator('main').screenshot({ path: join(evidence, 'upgrade-' + build.id + '-prank.png') })
  await proof.close()
  await page.click('#backBtn')
}

async function battle(page, build) {
  await page.click('#solo')
  await page.getByRole('button', { name: '7', exact: true }).click()
  await page.click('#fight')
  await page.locator('#arena').waitFor()
  await page.keyboard.down('j')
  await page.keyboard.press('k')
  await page.locator('#skillTime').filter({ hasText: /\d/ }).waitFor()
  await page.locator('#timer').filter({ hasText: '1:28' }).waitFor()
  assert.equal(await page.locator('#scores span').count(), 8)
  await save(page, build.id + '-battle')
  if (hasEight(build)) {
    await page.locator('#result').waitFor({ timeout: 135000 })
    const rows = await page.locator('#result .rank-row').allTextContents()
    assert.equal(rows.length, 8)
    const scores = rows.map(text => Number(text.match(/(\d+)\s*分/)[1]))
    assert.ok(scores.some(n => n > 0))
    rows.forEach((text, i) => assert.equal(Number(text.match(/第\s*(\d+)/)[1]),
      1 + scores.filter(n => n > scores[i]).length))
    await save(page, build.id+'-result')
    await page.keyboard.up('j')
    await page.click('#again')
    await page.locator('#timer').filter({ hasText: '1:30' }).waitFor()
    const reset = await page.locator('#scores span').allTextContents()
    assert.equal(reset.length, 8)
    assert.ok(reset.every(text => /0\D*$/.test(text)))
    console.log(build.id,'离线 7 名电脑对局结算、排名及重开通过，得分', scores)
  } else await page.keyboard.up('j')
  await page.click('#backBtn')
}

async function listen(host) {
  host.listen(port ?? 0, '127.0.0.1')
  await once(host, 'listening')
  port ??= host.address().port
}

async function upgrade(previous, next, page) {
  const second = previous !== v2 ? await open(previous, true) : null
  release = next
  await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
  // 浏览器异步通知各标签页。读取当前注册，等两页都观察到新版在等待。
  const waiting = async () => (await navigator.serviceWorker.getRegistration())?.waiting?.state === 'installed'
  await page.waitForFunction(waiting)
  if (second) await second.waitForFunction(waiting)
  await verifyFiles(page, previous)
  await page.close()
  if (second) {
    await second.waitForFunction(waiting)
    await verifyFiles(second, previous)
    await second.close()
  }
  console.log(next.id + ' 等待旧标签页全部关闭，期间旧页仍使用 ' + previous.id, previous.commit)
  const upgraded = await open(next, true)
  console.log(next.id + ' 已接管，旧缓存清理，缓存及页面实际读取均与文件一致')
  await upgraded.close()
  await context.close()
  context = null
  await new Promise(resolve => server.close(resolve))
  await launch(true)
  const offline = await open(next, false)
  await save(offline, next.id)
  console.log(next.id + ' 关服、保留临时资料并断网重启浏览器后，首页及缓存复核通过')
  return offline
}

async function reconnect(page) {
  await page.click('#online')
  await page.locator('#netMsg').filter({ hasText: '需要联网' }).waitFor()
  await page.click('#create')
  await page.locator('#netMsg').filter({ hasText: '需要联网' }).waitFor()
  await save(page, 'offline')
  gameServer = createGameServer()
  await listen(gameServer)
  await context.setOffline(false)
  await page.waitForFunction(() => navigator.onLine)
  await page.click('#create')
  const code = page.locator('#roomCode').filter({ hasText: /^\d{6}$/ })
  await code.waitFor()
  const guest = await open(v5, true)
  await guest.click('#online')
  await guest.fill('#code', await code.textContent())
  await guest.click('#join')
  for (const client of [page, guest]) await client.locator('#members .member').nth(1).waitFor()
  assert.equal(await guest.textContent('#roomCode'), await code.textContent())
  await page.bringToFront() // 等房主页恢复前台绘制，再留两人同房的画面。
  await save(page, 'recovered')
  await guest.close()
  await page.close()
  console.log('断网有联机提示，恢复原地址的真实游戏服务和网络后，同一页面可建房，第二页加入成功')
}

try {
  await listen(server)
  await launch(false)
  const first = await open(v2, true)
  await save(first, 'v2')
  const legacy = await upgrade(v2, v3, first)
  await prank(legacy, v3)
  await battle(legacy, v3)
  await listen(server)
  await context.setOffline(false)
  await legacy.waitForFunction(() => navigator.onLine)
  const page = await upgrade(v3, v4, legacy)
  const arena = await open(v4, false)
  await Promise.all([prank(page, v4), battle(arena, v4)])
  await arena.close()
  await listen(server)
  await context.setOffline(false)
  await page.waitForFunction(() => navigator.onLine)
  const final = await upgrade(v4, v5, page)
  const battlePage = await open(v5, false)
  await Promise.all([prank(final, v5), battle(battlePage, v5)])
  await battlePage.close()
  await reconnect(final)
  if (errors.length) throw errors[0]
} finally {
  await context?.close()
  if (server.listening) server.close()
  if (gameServer?.listening) gameServer.close()
  if (dirname(profile) === temp && /^upgrade-[A-Za-z0-9]+$/.test(basename(profile))) {
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
}
