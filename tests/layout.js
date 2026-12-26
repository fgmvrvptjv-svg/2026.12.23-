// REVIEW-01 ①②。缩小触屏视口验证布局和实际点击落点，不能代替真机软键盘。
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { createServer } from '../server.js'

const dir = 'docs/tasks/GAME-001/FIX-01/evidence/shared/'
const narrow = {width:568, height:320}
const portrait = {width:320, height:568}
const short = {width:568, height:180}
const server = createServer()

// 逐一检查边界、矩形相交、输入和点击中心。短视口允许向下滚动画布。
async function layout(page, selectors) {
  const issues = await page.evaluate(selectors=>{
    const issues = [], boxes = []
    for (const selector of selectors) {
      const els = document.querySelectorAll(selector)
      if (!els.length) issues.push(selector+' 缺失')
      for (const el of els) {
        const r = el.getBoundingClientRect()
        const name = el.id || selector
        if (!r.width || !r.height || r.left<0 || r.top<0 ||
            r.right>innerWidth+1 || r.bottom>innerHeight+1) issues.push(name+' 超出视口')
        if (el.matches('input, button') &&
            !el.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2)))
          issues.push(name+' 中心被遮挡')
        for (const [other,b] of boxes) {
          if (r.left<b.right && r.right>b.left && r.top<b.bottom && r.bottom>b.top)
            issues.push(name+' 压住 '+other)
        }
        boxes.push([name,r])
      }
    }
    const panel = document.querySelector('#joke')
    if (!panel.hidden) {
      const p = panel.getBoundingClientRect()
      for (const el of panel.querySelectorAll('form,input,button,canvas')) {
        const r = el.getBoundingClientRect()
        if (r.left<p.left || r.right>p.right || r.top<p.top || r.bottom>p.bottom)
          issues.push((el.id||el.tagName)+' 越过布偶面板')
      }
    }
    return issues
  }, selectors)
  assert.deepEqual(issues, [], '布局问题 '+JSON.stringify(page.viewportSize())+' '+issues.join('，'))
}

async function verify(engine, url) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ viewport:narrow, isMobile:true, hasTouch:true })
    page.setDefaultTimeout(10000)
    const errors = []
    page.on('pageerror',e=>errors.push(e))
    const save = name=>page.screenshot({path:dir+engine.name()+'-'+name+'.png'})
    await page.goto(url)
    const home = ['#help','#mute','#cache','h1','#prank','#solo','#online']
    const form = ['#backBtn','#mute','#nickname','#dollForm button']
    const joke = [...form,'#show','.actions button']
    await layout(page,home)
    await save('home-narrow')
    await page.tap('#prank')
    await layout(page,joke)
    await save('joke-narrow')
    assert.equal(await page.getAttribute('#show','data-name'),'小布袋')
    await page.fill('#nickname','小布偶')
    await page.setViewportSize(short)
    await page.locator('#dollForm').scrollIntoViewIfNeeded()
    await layout(page,form)
    const button = await page.locator('#dollForm button').boundingBox()
    const x = Math.round(button.x+button.width/2), y = Math.round(button.y+button.height/2)
    await page.touchscreen.tap(x,y)
    await page.waitForSelector('#show[data-name="小布偶"]')
    assert.equal(await page.getAttribute('#mute','aria-label'),'静音')
    await save('joke-short')
    await page.setViewportSize(portrait)
    await layout(page,joke)
    await save('joke-portrait')
    await page.tap('#backBtn')
    await page.setViewportSize(narrow)
    await page.tap('#solo')
    await page.tap('#bots button:last-child')
    await page.tap('#fight')
    await page.waitForSelector('#scores > span:nth-child(8)')
    await layout(page,['#backBtn','#mute','#timer','#scores','#stick','#pad button'])
    await save('eight-narrow')
    await page.setViewportSize({width:844,height:390})
    await layout(page,['#backBtn','#mute','#timer','#scores','#stick','#pad button'])
    await save('eight-844')
    if (errors.length) throw errors[0]
    console.log(engine.name(), browser.version(), '568×180 点击起名', {x,y},
      '昵称已改、未静音，320×568 布偶面板及 568×320 首页、布偶页、八人局控件布局通过')
  } finally {
    await browser.close()
  }
}

try {
  await mkdir(dir,{recursive:true})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  for (const engine of [chromium,webkit]) await verify(engine,'http://127.0.0.1:'+server.address().port)
} finally {
  server.close()
}
