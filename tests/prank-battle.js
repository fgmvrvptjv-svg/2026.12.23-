// 通过正式游戏规则逐帧驱动两版画布。只读开发分支旧版绘制代码，不替换页面文件。
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from '../server.js'

const base = 'af864390ea923aab3b5a9a3f371da4682ddb6c4d'
const folder = 'docs/tasks/GAME-001/PRANK-01/evidence/'
const oldArt = execFileSync('git', ['show', base + ':public/art.js'], { encoding:'utf8' })
const channel = process.env.CHANNEL || (process.platform==='win32'?'msedge':'chromium')
const browser = await chromium.launch({channel})
const server = createServer()

try {
  await mkdir(folder,{recursive:true})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const page = await browser.newPage({viewport:{width:568,height:320},isMobile:true,hasTouch:true})
  await page.goto('http://127.0.0.1:'+server.address().port)
  await page.tap('#solo')
  await page.tap('#bots button:last-child')
  await page.tap('#fight')
  await page.waitForSelector('#arena')
  console.log('乱斗绘制回归',channel,browser.version(),'568×320 触屏模拟，基线',base)

  const report = await page.evaluate(async source=>{
    const {CFG,createGame,step} = await import('/game.js')
    const live = await import('/art.js')
    const script = source.replaceAll("from './","from '"+location.origin+'/')
    const url = URL.createObjectURL(new Blob([script],{type:'text/javascript'}))
    const old = await import(url)
    URL.revokeObjectURL(url)
    const check = (value,msg)=>{ if(!value) throw Error(msg) }
    const make = (width,height)=>{
      const canvas = document.createElement('canvas')
      canvas.width=width
      canvas.height=height
      return canvas.getContext('2d')
    }
    const sheet = (w,h)=>{
      const c=make(w,h)
      c.fillStyle='#e7f6ff'
      c.fillRect(0,0,w,h)
      return c
    }
    const caption = (c,text,x,y)=>{
      c.fillStyle='#192040'
      c.textAlign='center'
      c.font='bold 21px "Microsoft YaHei",sans-serif'
      c.fillText(text,x,y)
    }
    const arena = document.querySelector('#arena')
    const scale = Math.min(arena.clientWidth/CFG.width,arena.clientHeight/CFG.height)
    const c = make(CFG.width,CFG.height)
    // 复用真正的小屏画布可用宽高，证据图保留画布原分辨率。
    c.canvas.style.cssText='position:absolute;left:-3000px;width:'+arena.clientWidth+'px;height:'+arena.clientHeight+'px'
    document.body.append(c.canvas)
    const roster = Array.from({length:8},(_,i)=>({id:'p'+i,color:i,name:'测试'+i,bot:false}))
    const stamps=[]
    const draw=c.drawImage.bind(c)
    c.drawImage=(image,...args)=>{
      // 记录实际绘制图块的画布中心，不依赖绘制代码的内部变量。
      if(image.width===128 && image.height===128) {
        const transform=c.getTransform()
        stamps.push({x:transform.e,y:transform.f})
      }
      draw(image,...args)
    }
    function render(art,state) {
      stamps.length=0
      const before=JSON.stringify(state)
      art.paint(c,state,'p0')
      check(JSON.stringify(state)===before,'绘制层改动了规则数据')
    }
    function update(state) {
      const before=JSON.stringify(state)
      old.motion(state)
      live.motion(state)
      check(JSON.stringify(state)===before,'动作跟踪改动了规则数据')
    }
    const vertical = sheet(1472,882)
    const shots = []
    for (const dx of [4,0,-4]) {
      const g=createGame(roster.slice(0,2))
      const [p,q]=g.players
      Object.assign(q,{x:p.x+dx,y:424})
      update(g)
      const gaps=[]
      let impact
      for(let frame=1;frame<=16;frame++) {
        step(g,{p0:{fire:frame===1}})
        update(g)
        if(g.events.some(e=>e.type==='hit')) impact=frame
        const shot=g.shots[0]
        render(live,g)
        if(shot) {
          check(stamps.length===1,'投射物未实际绘制')
          const gap=Math.hypot(shot.x-stamps[0].x,shot.y-stamps[0].y)
          gaps.push(+gap.toFixed(2))
          if(frame>=4) check(gap<.001,'出手三帧后仍偏离真实弹道')
        }
        const col=[1,4,8,13].indexOf(frame)
        if(dx===4 && col>=0) {
          for (const [row,art] of [old,live].entries()) {
            const x=col*368,y=row*440
            render(art,g)
            caption(vertical,(row?'整合后':'整合前')+'  ·  第 '+frame+' 帧',x+184,y+37)
            vertical.drawImage(c.canvas,270,276,280,300,x+9,y+50,350,375)
          }
        }
      }
      check(q.hp===75 && impact && gaps.length>=4,'跨层发射未命中或伤害变化')
      shots.push({dx,gaps,impact,hp:q.hp})
    }

    const rapid=sheet(972,930)
    const duel=createGame(roster.slice(0,2))
    update(duel)
    let launched=0, hits=0
    for(let i=1;i<=90;i++) {
      step(duel,{p0:{skill:i===1}})
      update(duel)
      launched+=duel.events.filter(e=>e.type==='throw').length
      hits+=duel.events.filter(e=>e.type==='hit').length
      const row=[25,45,70].indexOf(i)
      if(row<0) continue
      render(live,duel)
      check(stamps.length===duel.shots.length,'连发图块与在场投射物数量不一致')
      if(i===25) check(stamps.length===5,'五连发未同时在场')
      caption(rapid,'乱斗连发  ·  第 '+i+' 帧    发射 '+launched+'    命中 '+hits+'    对手剩余血量 '+duel.players[1].hp,486,row*310+35)
      rapid.drawImage(c.canvas,220,365,760,210,11,row*310+44,950,262.5)
    }

    // 模拟联机常规的 20 Hz 快照。球在两帧之间碰到平台，检查有落点且会消退。
    const down=createGame(roster.slice(0,2))
    Object.assign(down.players[0],{x:250,y:424})
    down.players[1].x=250
    update(down)
    const floor=[]
    for(let i=1;i<=72;i++) {
      step(down,{p0:{fire:i===1}})
      if(i%3) continue
      update(down)
      if(i!==27 && i!==72) continue
      const pixels=art=>{
        render(art,down)
        return c.getImageData(224,418,52,12).data
      }
      const before=pixels(old), after=pixels(live)
      let changed=0
      for(let j=0;j<after.length;j+=4) if(before[j]!==after[j]) changed++
      floor.push({frame:i,changed})
    }
    check(down.players[1].hp===100,'跨层向下发射应被平台挡住')
    check(floor[0].changed>0 && floor[1].changed===0,'平台污迹未出现或未消退')

    // 复活字样位于人物脚底上方 45 单位。以正式绘制的相同字体测量文字外框，
    // 对比两版编号牌的矩形相交情况，另保留最严重的一帧供目视确认。
    const respawn=sheet(1220,1300)
    const game=createGame(roster.map((p,i)=>({...p,bot:i>0})))
    update(game)
    const overlap={frames:0,before:0,after:0,worstFrame:0,maxArea:0}
    while(!game.done) {
      step(game,{p0:{fire:true,skill:true}})
      update(game)
      const me=game.players[0]
      if(!me.respawn || CFG.respawn-me.respawn<.6) continue
      overlap.frames++
      c.font='900 '+Math.max(22,12/scale)+'px "Microsoft YaHei",sans-serif'
      c.textAlign='center'
      const metrics=c.measureText('复活 '+Math.ceil(me.respawn))
      const x=Math.max(60,Math.min(1140,me.x)), y=me.y-45
      const left=x-metrics.actualBoundingBoxLeft, right=x+metrics.actualBoundingBoxRight
      const top=y-metrics.actualBoundingBoxAscent, bottom=y+metrics.actualBoundingBoxDescent
      function area(art) {
        return art.badgeLayout(game.players,'p0',scale).reduce((sum,b)=>{
          const w=Math.max(0, Math.min(right,b.x+b.w)-Math.max(left,b.x))
          const h=Math.max(0, Math.min(bottom,b.y+b.h)-Math.max(top,b.y))
          return sum+w*h
        },0)
      }
      const before=area(old), after=area(live)
      if(before) overlap.before++
      if(after) overlap.after++
      if(overlap.worstFrame && after<=overlap.maxArea) continue
      overlap.maxArea=after
      overlap.worstFrame=game.frame
      respawn.fillStyle='#e7f6ff'
      respawn.fillRect(0,0,1220,1300)
      for(const [row,art] of [old,live].entries()) {
        render(art,game)
        caption(respawn,(row?'整合后':'整合前')+'  ·  第 '+game.frame+' 帧    复活提示中心附近  ('+x+', '+y+')',610,row*650+36)
        respawn.drawImage(c.canvas,10,row*650+48)
      }
    }
    check(overlap.frames>0,'未覆盖复活提示')
    c.canvas.remove()
    return {
      width:scale*CFG.width,shots,launched,hits,hp:duel.players[1].hp,floor,overlap,
      images:{vertical:vertical.canvas.toDataURL(),rapid:rapid.canvas.toDataURL(),respawn:respawn.canvas.toDataURL()}
    }
  }, oldArt)
  for(const [name,url] of Object.entries(report.images)) {
    await writeFile(folder+'battle-'+name+'.png',Buffer.from(url.split(',')[1],'base64'))
  }
  delete report.images
  console.log(JSON.stringify(report))
  assert.deepEqual([report.launched,report.hits,report.hp],[5,5,25])
  assert.ok(report.overlap.after<=report.overlap.before,'新增复活提示与标记相交')
} finally {
  await browser.close()
  server.close()
}
