// 在同机两个引擎中各开一个触屏视口。专测兼容性，计时缩短到 6 秒。
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { createServer } from '../server.js'

const folder = 'docs/tasks/GAME-001/FIX-01/evidence/shared/'
const server = createServer({ seconds:6 })
const browsers = [], errors = []
async function player(engine, width, height, url) {
  const browser = await engine.launch()
  browsers.push(browser)
  const page = await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
  page.on('pageerror',e=>{ console.error(e.message);errors.push(e) })
  page.setDefaultTimeout(12000)
  await page.goto(url)
  console.log(engine.name(),browser.version(),width,height)
  await page.locator('#cache').filter({hasText:/离线可玩|未启用|失败/}).waitFor()
  console.log(engine.name(),await page.textContent('#cache'))
  await page.tap('#prank')
  await page.fill('#nickname','小怪兽')
  await page.tap('#dollForm button')
  await page.tap('#trick2')
  await page.waitForSelector('[data-trick=balloon]')
  await page.waitForTimeout(2100)
  await page.screenshot({path:folder+engine.name()+'-prank.png'})
  await page.tap('#backBtn')
  await page.tap('#online')
  return page
}

try {
  await mkdir(folder,{recursive:true})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const url = 'http://127.0.0.1:'+server.address().port+'/'
  const host = await player(webkit,812,375,url)
  const guest = await player(chromium,740,360,url)
  await host.tap('#create')
  await host.waitForSelector('#roomCode')
  await guest.fill('#code',await host.textContent('#roomCode'))
  await guest.tap('#join')
  await host.tap('#start')
  await Promise.all([[host,'webkit'],[guest,'chromium']].map(async ([page,name])=>{
    await page.waitForSelector('#arena')
    await page.tap('[data-key=skill]')
    await page.waitForSelector('[data-key=skill] b')
    await page.tap('[data-key=fire]')
    await page.screenshot({path:folder+name+'-match.png'})
  }))
  await Promise.all([host,guest].map(p=>p.waitForSelector('#result')))
  const lines = p=>p.locator('.rank-row').allTextContents().then(rows=>rows.map(r=>r.replace('（我）','')))
  assert.deepEqual(await lines(host),await lines(guest))
  await host.tap('#again')
  await guest.waitForSelector('#arena')
  await host.tap('#backBtn')
  await guest.waitForSelector('#roomCode')
  assert.equal(await guest.isDisabled('#start'),true)
  if(errors.length) throw errors[0]
  console.log('两个引擎均能给布偶起名和出招，同房触屏连发和投掷，短局排名一致、重开、房主退出回大厅通过')
} finally {
  await Promise.allSettled(browsers.map(b=>b.close()))
  server.close()
}
