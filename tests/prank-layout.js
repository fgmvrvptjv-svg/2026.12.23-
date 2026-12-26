// PRANK-01。真实浏览器的鼠标和模拟触摸事件。缩短视口只验证布局，不模拟系统输入法。
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { createServer } from '../server.js'

const dir = 'docs/tasks/GAME-001/FIX-01/evidence/shared/'
const moves = ['mask','spray','rapid','skid','meteor','plunger','balloon','jetkick']
const server = createServer()
const phones = [[568,320],[320,568],[844,390],[390,844]]
const engines = {chromium, webkit}
if (process.platform === 'win32') engines.msedge = chromium

async function checkLayout(page, short) {
  const issues = await page.evaluate(short=>{
    const issues = [], boxes = []
    const panel = document.querySelector('#joke').getBoundingClientRect()
    const controls = document.querySelectorAll('#backBtn,#mute,#joke input,#joke button,#show')
    for (const el of controls) {
      const name = el.id || '起名', r = el.getBoundingClientRect()
      const inPanel = el.closest('#joke')
      if (!r.width || !r.height || r.left<0 || r.right>innerWidth+1) issues.push(name+' 宽度')
      if (inPanel && (r.left<panel.left || r.right>panel.right ||
          r.top<panel.top || r.bottom>panel.bottom)) issues.push(name+' 越过面板')
      if (el.tagName==='BUTTON' && el.scrollWidth>el.clientWidth+1) issues.push(name+' 文字溢出')
      if (!short || el.closest('.doll-tools')) {
        if (r.top<0 || r.bottom>innerHeight+1) issues.push(name+' 不在可见区')
        if (!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          issues.push(name+' 中心被挡住')
      }
      for (const [other,b] of boxes) {
        if (r.left<b.right && r.right>b.left && r.top<b.bottom && r.bottom>b.top)
          issues.push(name+' 压住 '+other)
      }
      boxes.push([name,r])
    }
    return issues
  }, short)
  assert.deepEqual(issues, [], JSON.stringify(page.viewportSize())+' '+issues.join('，'))
}

async function play(browser, engine, url, touch) {
  const sizes = touch ? phones : [[1440,900]]
  const [width,height] = sizes[0]
  const page = await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  const errors = []
  page.on('pageerror',e=>errors.push(e))
  page.setDefaultTimeout(8000)
  await page.goto(url)
  const click = selector=>touch ? page.tap(selector) : page.click(selector)
  const save = size=>page.screenshot({path:dir+'layout-'+engine+'-'+size+'.png'})
  await page.locator('#prank small').filter({hasText:'8 招'}).waitFor()
  await click('#prank')
  const stage = page.locator('#show')
  await stage.waitFor()
  assert.equal(await page.locator('.actions button').count(),8)
  // 旁听实际绘制的文字，等飞踢的连击提示出现再截图，不调整动画速度。
  await stage.evaluate(canvas=>{
    const ctx = canvas.getContext('2d'), draw = ctx.fillText
    ctx.fillText = function(text,...args) {
      if (canvas.dataset.trick==='jetkick' && /连击/.test(text)) window.kickHits = parseInt(text)
      return draw.call(this,text,...args)
    }
  })
  async function actions(short) {
    await page.evaluate(()=>{ window.kickHits = 0 })
    for (const move of moves) {
      await click('[data-act='+move+']')
      await page.locator('#show[data-trick='+move+']').waitFor()
      assert.equal(await page.locator('.actions [aria-pressed=true]').getAttribute('data-act'),move)
    }
    if (!short) {
      await page.waitForFunction(()=>window.kickHits>=2)
      await checkLayout(page,false)
    }
  }
  async function clean() {
    await click('#rinse')
    await page.locator('#show[data-trick=rinse]').waitFor()
    assert.equal(await stage.getAttribute('data-name'),'小布偶')
    await click('#reset')
    await page.locator('#show[data-trick=idle][data-name="小布袋"]').waitFor()
    assert.equal(await page.inputValue('#nickname'),'')
    assert.equal(await page.getAttribute('#mute','aria-label'),'静音')
  }
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height})
    await checkLayout(page,false)
    await click('#nickname')
    await page.fill('#nickname','小布偶')
    if (width===568) {
      await page.setViewportSize({width,height:180})
      await checkLayout(page,true)
      await click('#dollForm button')
      await page.locator('#show[data-name="小布偶"]').waitFor()
      assert.equal(await page.getAttribute('#mute','aria-label'),'静音')
      await save('568x180')
      // 软键盘高度下允许滚动，仍须能点到每一招。
      await actions(true)
      await clean()
      await page.setViewportSize({width,height})
      await page.fill('#nickname','小布偶')
    }
    await click('#dollForm button')
    await page.locator('#show[data-name="小布偶"]').waitFor()
    await actions(false)
    await save(width+'x'+height)
    if (touch) {
      await page.setViewportSize({width:height,height:width})
      await checkLayout(page,false)
      assert.equal(await stage.getAttribute('data-trick'),'jetkick','旋转不应重开恶搞')
      await page.setViewportSize({width,height})
    }
    await clean()
    if (errors.length) throw errors[0]
    console.log(engine,browser.version(),touch?'触屏模拟':'鼠标',width,height,
      '起名、八招切换、飞踢连击显示、冲洗、重置及遮挡检查通过',
      width===568?'含 568×180 缩高提交和滚动操作':'')
  }
  await click('#backBtn')
  await page.waitForSelector('#online')
  await page.close()
}

try {
  await mkdir(dir,{recursive:true})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const url = 'http://127.0.0.1:'+server.address().port+'/'
  for (const [name,engine] of Object.entries(engines)) {
    const browser = await engine.launch(name==='msedge'?{channel:name}:{})
    try {
      await play(browser,name,url,true)
      await play(browser,name,url,false)
    } finally {
      await browser.close()
    }
  }
} finally {
  server.close()
}
