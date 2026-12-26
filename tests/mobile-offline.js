// A1/A5 补测。桌面引擎的触屏模拟，由关闭本地服务保证页面无法从服务器加载。
import { webkit, chromium } from 'playwright'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createServer } from '../server.js'

const folder = 'docs/tasks/GAME-001/PRANK-01/evidence/'
await mkdir(folder,{recursive:true})
async function check(engine) {
  const server = createServer()
  const browser = await engine.launch()
  const name=engine.name()
  try {
    const context = await browser.newContext({
      viewport:{width:812,height:375},isMobile:true,hasTouch:true
    })
    const errors = []
    context.on('page',p=>p.on('pageerror',e=>errors.push(e)))
    context.setDefaultTimeout(12000)
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const url = 'http://127.0.0.1:'+server.address().port+'/'
    const first = await context.newPage()
    await first.goto(url)
    await first.waitForSelector('#cache.ready')
    await new Promise(resolve=>server.close(resolve))
    await context.setOffline(true)
    await first.close()
    const page = await context.newPage()
    await page.goto(url)
    await page.waitForSelector('#cache.ready')
    await page.tap('#prank')
    await page.fill('#nickname','小豆')
    await page.tap('#dollForm button')
    await page.waitForSelector('[data-name=小豆]')
    await page.tap('#trick2')
    await page.waitForSelector('[data-trick=balloon]')
    await page.waitForSelector('[data-trick=idle]')
    await page.tap('#reset')
    await page.tap('#backBtn')
    await page.tap('#solo')
    await page.tap('#bots button:last-child')
    await page.tap('#fight')
    const start=Date.now()
    console.log(name,'关服断网重开和布偶通过，开始 90 秒触屏模拟')
    while (await page.isVisible('#playing')) {
      if (Date.now()-start>130000) throw Error('未正常结算')
      if (await page.textContent('#timer')==='0:01') break
      await page.tap('[data-key=skill]')
      await page.tap('[data-key=fire]')
      await page.tap('[data-key=jump]')
      await page.waitForTimeout(720)
    }
    await page.waitForSelector('#result')
    console.log(name,'实际用时',(Date.now()-start)/1000,'秒')
    assert.ok(Date.now()-start>=89000)
    assert.equal(await page.locator('.rank-row').count(),8)
    await page.screenshot({path:folder+name+'-offline.png'})
    await page.tap('#again')
    await page.waitForSelector('#stick')
    assert.equal(await page.textContent('#timer'),'1:30')
    if (errors.length) throw errors[0]
    console.log(name,'触屏模拟离线八人局、结算和重开通过')
  } finally {
    if (server.listening) server.close()
    await browser.close()
  }
}
for (const result of await Promise.allSettled([check(webkit),check(chromium)])) {
  if (result.status==='rejected') {
    console.error(result.reason)
    process.exitCode=1
  }
}
