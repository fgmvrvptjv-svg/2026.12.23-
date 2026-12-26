// ART-01 · 同一个本机地址、同一份临时浏览器资料，从已交付的 v2 升级到当前工作区。
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { chromium } from 'playwright'

const base = '035cdcda50e116d03e475fb30fce007d37117fb9'
const evidence = 'docs/tasks/GAME-001/ART-01/evidence'
const channel = process.env.CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium')
const types = { '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.js': 'text/javascript' }
const old = new Map(), current = new Map()
const git = (...args) => execFileSync('git', args, { windowsHide: true })
for (const file of git('ls-tree', '--name-only', base + ':public').toString().trim().split(/\r?\n/)) {
  old.set('/' + file, git('show', base + ':public/' + file))
}
for (const file of await readdir('public', { withFileTypes: true })) {
  if (file.isFile()) current.set('/' + file.name, await readFile(join('public', file.name)))
}
for (const path of ['/hero.svg', '/art.js']) {
  assert.ok(!current.get(path).equals(old.get(path)), path + ' 应与基线不同')
}
for (const path of ['/hero.js', '/icon.svg']) assert.ok(current.has(path) && !old.has(path))

// 只有资源版本切换，地址、端口和浏览器资料始终相同。服务只提供 public 内的文件。
let release = old
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://127.0.0.1').pathname
  const file = path === '/' ? '/index.html' : path
  const body = release.get(file)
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
let context, url
const errors = []
const save = (page, label) => page.screenshot({ path: join(evidence, 'upgrade-' + label + '.png') })

async function launch(offline) {
  context = await chromium.launchPersistentContext(profile, {
    channel, offline, viewport: { width: 1440, height: 900 },
  })
  context.setDefaultTimeout(15000)
  context.on('weberror', e => errors.push(e.error()))
  // 始终保留一个空白标签页，关掉旧游戏时不退出整个浏览器。
  if (!context.pages().length) await context.newPage()
}

async function verifyFiles(page, files, version) {
  const paths = ['/', '/hero.svg', '/art.js', '/main.js', '/prank.js']
  if (files === current) paths.push('/icon.svg', '/hero.js')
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

async function open(files, online) {
  const page = await context.newPage()
  const res = await page.goto(url)
  if (files === current) assert.ok(res.fromServiceWorker(), '新版首页须经 Service Worker 提供')
  assert.equal(await page.evaluate(() => navigator.onLine), online)
  await page.locator('#cache.ready').filter({ hasText: '离线可玩' }).waitFor()
  await page.locator('#home img[src="/hero.svg"]').evaluate(img => img.decode())
  const version = files === old ? 'roof-game-v2' : 'roof-game-v3'
  assert.deepEqual(await page.evaluate(() => caches.keys()), [version])
  if (files === current) assert.equal(await page.locator('link[rel=icon]').getAttribute('href'), '/icon.svg')
  await verifyFiles(page, files, version)
  return page
}

async function prank(page) {
  await page.click('#prank')
  const images = []
  for (const [button, action] of [['#trick1', 'plunger'], ['#trick2', 'balloon']]) {
    await page.click(button)
    const motion = page.locator('#show[data-trick=' + action + ']')
    await motion.waitFor()
    await page.waitForTimeout(2050) // 两招各自的反转画面
    assert.ok(await motion.isVisible())
    images.push(await page.locator('#joke').screenshot())
    await page.locator('#show[data-trick=idle]').waitFor()
  }
  assert.ok(!images[0].equals(images[1]), '两招截图应有区别')
  // 仅将两张原始面板截图并排留证，不改游戏页。
  const proof = await context.newPage()
  await proof.setViewportSize({ width: 1600, height: 900 })
  await proof.setContent('<style>body{margin:0;display:flex;width:max-content}</style>' +
    images.map(png => '<img src="data:image/png;base64,' + png.toString('base64') + '">').join(''))
  await proof.locator('body').screenshot({ path: join(evidence, 'upgrade-prank.png') })
  await proof.close()
  await page.click('#backBtn')
}

async function battle(page) {
  await page.click('#solo')
  await page.getByRole('button', { name: '7', exact: true }).click()
  await page.click('#fight')
  await page.locator('#arena').waitFor()
  await page.keyboard.down('j')
  await page.keyboard.press('k')
  await page.locator('#skillTime').filter({ hasText: /\d/ }).waitFor()
  await page.locator('#timer').filter({ hasText: '1:28' }).waitFor()
  assert.equal(await page.locator('#scores span').count(), 8)
  await save(page, 'battle')
  await page.keyboard.up('j')
  await page.click('#backBtn')
}

try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  url = 'http://127.0.0.1:' + server.address().port + '/'
  await launch(false)
  const first = await open(old, true)
  await save(first, 'old')
  console.log('已按基线安装 v2，首页与缓存匹配', base)
  release = current
  await first.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
  await first.waitForFunction(async () => (await navigator.serviceWorker.ready).waiting?.state === 'installed')
  await verifyFiles(first, old, 'roof-game-v2')
  console.log('v3 等待接管，旧标签页仍使用 v2')
  await first.close()
  const upgraded = await open(current, true)
  console.log('旧页关闭后重开已升级，旧缓存清理，首页、角色、图标和脚本内容一致')
  await upgraded.close()
  await context.close()
  context = null
  await new Promise(resolve => server.close(resolve))
  await launch(true)
  const offline = await open(current, false)
  await save(offline, 'new')
  await prank(offline)
  await battle(offline)
  if (errors.length) throw errors[0]
  console.log('已关服并断网重启浏览器，v3 资源复核、两招恶搞和七名电脑乱斗开局通过')
} finally {
  await context?.close()
  if (server.listening) server.close()
  if (dirname(profile) === temp && /^upgrade-[A-Za-z0-9]+$/.test(basename(profile))) {
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
}
