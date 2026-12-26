// A5，通过浏览器触摸协议和键盘操作页面，再从另一条真实连接核对移动与出招。
import { chromium } from 'playwright'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'
import WebSocket from 'ws'
import { createServer } from '../server.js'

const channel = process.env.CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium')
const browser = await chromium.launch({ channel })
const dir = 'docs/tasks/GAME-001/FIX-01/evidence/shared/'
const server = createServer()
const errors = []
const narrow = {width:568,height:320}, wide = {width:932,height:430}
let peer, state, code
async function until(check, message,timeout=3000) {
  for (let i=0;i<timeout/25;i++) {
    if (check()) return
    if (errors.length) throw errors[0]
    await delay(25)
  }
  throw Error(message)
}

try {
  await mkdir(dir,{recursive:true})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const url = 'http://127.0.0.1:'+server.address().port
  const context = await browser.newContext({ isMobile:true,hasTouch:true,viewport:narrow })
  const page = await context.newPage()
  page.on('pageerror', e=>errors.push(e))
  page.setDefaultTimeout(6000)
  const save = name=>page.screenshot({path:dir+name+'.png'})
  const cdp = await page.context().newCDPSession(page)
  const touch = (type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
  const center = async selector=>{
    const {x,y,width,height}=await page.locator(selector).boundingBox()
    assert.ok(x>=0 && y>=0 && x+width<=page.viewportSize().width+1 && y+height<=page.viewportSize().height+1,selector+' 超出屏幕')
    const point={x:x+width/2,y:y+height/2,id:selector==='#stick'?1:2}
    assert.ok(await page.locator(selector).evaluate((el,{x,y})=>
      el.contains(document.elementFromPoint(x,y)),point),selector+' 中心被其他控件挡住')
    return point
  }
  await page.goto(url)
  await page.waitForSelector('#cache.ready')
  await page.tap('#mute')
  assert.equal(await page.getAttribute('#mute','aria-label'),'开启声音')
  await page.tap('#mute')
  await page.tap('#prank')
  assert.equal(await page.getAttribute('#mute','aria-label'),'静音')
  assert.equal(await page.getAttribute('#show','data-name'),'小布袋')
  await page.fill('#nickname','小布偶')
  // 缩短视口只验证表单重排，不模拟手机输入法本身。
  await page.setViewportSize({width:568,height:180})
  await page.locator('#dollForm').scrollIntoViewIfNeeded()
  await center('#dollForm button')
  await page.tap('#dollForm button')
  assert.equal(await page.getAttribute('#show','data-name'),'小布偶')
  assert.equal(await page.getAttribute('#mute','aria-label'),'静音','起名不能误触静音')
  console.log('568×180 短视口点击起名，昵称已改为小布偶，声音保持开启')
  await page.setViewportSize(narrow)
  await page.tap('#backBtn')
  await page.tap('#solo')
  await page.tap('#bots button:last-child')
  await page.tap('#fight')
  await page.waitForSelector('#stick')
  await delay(220)
  await save('narrow')
  await Promise.all(['#stick','[data-key=fire]','[data-key=jump]','[data-key=skill]','[data-key=dash]','#mute','#timer'].map(center))
  await page.tap('#backBtn')
  await page.setViewportSize({width:390,height:844})
  await save('portrait')
  await page.tap('#online')
  await page.fill('#code','000000')
  await page.setViewportSize({width:390,height:420})
  await page.locator('#joinForm').scrollIntoViewIfNeeded()
  await center('#join')
  await page.tap('#join')
  await page.locator('#netMsg').filter({hasText:'有误'}).waitFor()
  peer = new WebSocket(url.replace('http:','ws:')+'/ws')
  peer.on('message',raw=>{
    const m=JSON.parse(raw)
    if (m.type==='room') code=m.code
    if (m.type==='state') state=m.state
  })
  await once(peer,'open')
  const send = type=>peer.send(JSON.stringify({type}))
  send('create')
  await until(()=>code,'等待房号')
  await page.fill('#code',code)
  await page.tap('#join')
  await page.waitForSelector('#roomCode')
  await page.setViewportSize(narrow)
  send('start')
  await page.waitForSelector('#stick')
  const me=()=>state?.players[1]
  await until(()=>me(),'开局')
  const stick=await center('#stick')
  const left={...stick,x:stick.x-24}
  const jump=await center('[data-key=jump]')
  const fire=await center('[data-key=fire]')
  await touch('Start',stick)
  await touch('Move',left)
  await touch('Start',left,jump)
  await until(()=>me().vx<0 && me().vy<0,'多指移动加跳跃')
  await touch('End',jump)
  await touch('Start',left,fire)
  await until(()=>me().vx<0 && state.shots.some(s=>s.owner===me().id),'多指移动加投掷')
  await touch('Move',left,{...fire,x:fire.x-100})
  await until(()=>me().vx<0 && me().fireCd===0,'投掷滑出松手')
  await touch('Cancel')
  await until(()=>me().vx===0,'中断清键')
  await touch('Start',stick)
  await touch('Move',left)
  await until(()=>me().vx<0,'摇杆移动')
  await touch('Move',{...stick,x:stick.x+100})
  await until(()=>me().vx===0,'摇杆滑出')
  await touch('End')
  await page.setViewportSize({width:844,height:390})
  await until(()=>me().grounded && !me().fireCd,'落地后复测宽屏')
  const wideStick=await center('#stick')
  const right={...wideStick,x:wideStick.x+25}
  const up=await center('[data-key=jump]')
  const attack=await center('[data-key=fire]')
  await touch('Start',wideStick)
  await touch('Move',right)
  await touch('Start',right,up)
  await until(()=>me().vx>0 && me().vy<0,'844×390 双指移动跳跃')
  await touch('End',up)
  await touch('Start',right,attack)
  await until(()=>me().vx>0 && me().throwing>0 && me().fireCd>0,'844×390 双指移动投掷')
  await save('touch-844')
  await touch('Cancel')
  await until(()=>!me().vx && !me().fireCd,'844×390 取消触摸')
  console.log('568×320、844×390 真实按键上报，双指移动跳跃和投掷通过')
  await page.tap('[data-key=skill]')
  await until(()=>me().skillCd>0,'触屏连发')
  await page.tap('[data-key=dash]')
  await until(()=>me().dashCd>0,'触屏冲刺')
  const before=state.time
  await page.setViewportSize({width:390,height:844})
  await page.waitForSelector('#rotate')
  await save('rotate')
  await page.setViewportSize(wide)
  await page.waitForSelector('#rotate',{state:'hidden'})
  await until(()=>state.time<before,'旋转应保持对局')
  assert.equal(await page.locator('#result').isVisible(),false)
  await save('wide')
  // 记录内核真正派发的事件。部分无头浏览器不允许冻结前台标签页。
  const lifecycle=[]
  page.on('console',m=>{if (m.text().startsWith('lifecycle:')) lifecycle.push(m.text())})
  await page.evaluate(()=>{
    for(const event of ['freeze','visibilitychange','resume','blur'])
      window.addEventListener(event,()=>console.log('lifecycle:'+event+':'+document.visibilityState),true)
  })
  const again=await center('#stick')
  await touch('Start',again)
  await touch('Move',{...again,x:again.x+22})
  await until(()=>me().vx>0,'切后台前移动')
  const tab=await page.context().newPage()
  await tab.bringToFront()
  await cdp.send('Page.setWebLifecycleState',{state:'frozen'})
  await delay(450)
  console.log('后台事件',lifecycle)
  if (!lifecycle.length) {
    await cdp.send('Page.setWebLifecycleState',{state:'active'})
    console.log('无头浏览器未派发后台事件，改测模拟 visibilitychange 事件')
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
  }
  await until(()=>me().vx===0,'冻结后服务器未释放按键',1500)
  await cdp.send('Page.setWebLifecycleState',{state:'active'})
  await tab.close()
  await page.bringToFront()
  await delay(450)
  assert.equal(me().vx,0,'切后台后移动未停')
  await touch('End')
  await page.keyboard.down('a')
  await page.keyboard.down('Space')
  await until(()=>me().vx<0 && me().vy<0,'键盘边跑边跳')
  await page.keyboard.up('Space')
  await page.keyboard.up('a')
  await page.keyboard.down('j')
  await until(()=>me().fireCd>0,'键盘投掷')
  await page.keyboard.up('j')
  await until(()=>!me().fireCd && !me().vx,'键盘松开')
  await until(()=>!me().skillCd && !me().dashCd,'等待触屏技能冷却',7500)
  await page.keyboard.down('l')
  await until(()=>me().dashCd>0,'键盘冲刺')
  await page.keyboard.up('l')
  await page.keyboard.down('k')
  await until(()=>me().skillCd>5,'键盘连发')
  await page.keyboard.up('k')
  await page.context().setOffline(true)
  await page.locator('#netMsg').filter({hasText:'断开'}).waitFor()
  await page.tap('#backBtn')
  await page.tap('#solo')
  await page.tap('#fight')
  await page.waitForSelector('#arena')
  if(errors.length) throw errors[0]
  console.log('A5',browser.version(),'窄宽屏、静音、改错房号、双指移动跳跃和投掷、滑出、触摸取消、技能、冲刺、旋转、模拟后台、键盘、掉线转单机通过')
} finally {
  peer?.terminate()
  await browser.close()
  server.close()
}
