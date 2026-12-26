// 通过正式游戏规则逐帧驱动两版画布。只读开发分支旧版绘制代码，不替换页面文件。
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from '../server.js'

const base = 'af864390ea923aab3b5a9a3f371da4682ddb6c4d'
const prior = '3327f5f98b0515781928715c7ca8baf1b1b392a1'
const folder = process.env.H1_OUTPUT || 'docs/tasks/GAME-001/FIX-01/evidence/h1/'
const oldArt = execFileSync('git', ['show', base + ':public/art.js'], { encoding:'utf8' })
const priorArt = execFileSync('git', ['show', prior + ':public/art.js'], { encoding:'utf8' })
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
  const measure = () => page.locator('#arena').evaluate(c=>[c.clientWidth,c.clientHeight])
  await page.setViewportSize({width:844,height:390})
  const wide=await measure()
  await page.setViewportSize({width:568,height:320})
  const narrow=await measure()
  console.log('乱斗绘制回归',channel,browser.version(),'568×320 及 844×390 触屏模拟，H1 对照版',prior)

  const report = await page.evaluate(async ({oldArt,priorArt,narrow,wide})=>{
    const {CFG,createGame,step} = await import('/game.js')
    const live = await import('/art.js')
    async function load(source) {
      const script = source.replaceAll("from './","from '"+location.origin+'/')
      const url = URL.createObjectURL(new Blob([script],{type:'text/javascript'}))
      try { return await import(url) } finally { URL.revokeObjectURL(url) }
    }
    const old=await load(oldArt), prior=await load(priorArt)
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
    const c = make(CFG.width,CFG.height)
    // 复用真正的小屏画布可用宽高，证据图保留画布原分辨率。
    function resize([w,h]) {
      c.canvas.style.cssText='position:absolute;left:-3000px;width:'+w+'px;height:'+h+'px'
      return Math.min(w/CFG.width,h/CFG.height)
    }
    const scale=resize(narrow)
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
      prior.motion(state)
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

    // H1。记录真正送到画布的文字、圆角牌面、血条和直线，保留绘制顺序。
    // 只观察测试画布。没有从生产布局函数取期望坐标，提示挪动后依然能测到。
    let paths, texts, lines, path, seq
    function observe(method, fn) {
      const original=c[method].bind(c)
      c[method]=(...args)=>{
        seq++
        fn(...args)
        return original(...args)
      }
    }
    observe('beginPath',()=>{ path=null })
    observe('moveTo',(x,y)=>{ path={points:[x,y]} })
    observe('lineTo',(x,y)=>path?.points?.push(x,y))
    observe('roundRect',(...bounds)=>{ path={bounds} })
    observe('fill',arg=>{
      if(!arg && path?.bounds) {
        path.seq=seq
        path.color=c.fillStyle
        paths.push(path)
      }
    })
    observe('stroke',arg=>{
      if(arg || !path) return
      if(path.bounds) path.stroke=c.lineWidth
      if(path.points?.length===4) lines.push({points:path.points,stroke:c.lineWidth,seq})
    })
    for(const method of ['fillText','strokeText']) observe(method,(text,x,y)=>{
      const m=c.getTransform()
      check(m.a===1 && m.b===0 && m.c===0 && m.d===1,'文字发生了额外缩放或旋转')
      texts.push({method,text,x:x+m.e,y:y+m.f,font:c.font,align:c.textAlign,
        baseline:c.textBaseline,stroke:c.lineWidth,join:c.lineJoin,seq})
    })
    // 分别重绘字形、文字描边、编号牌、牌面描边、引线。按整数平移截取文字附近，
    // 保留原画布子像素位置。以每层 alpha ≥ 128 的像素交集计算实际遮挡。
    const masks=Array.from({length:5},()=>{
      const canvas=document.createElement('canvas')
      canvas.width=256
      canvas.height=144
      return canvas.getContext('2d',{willReadFrequently:true})
    })
    const fields=['box','glyphFace','glyphRim','glyphLine','outlineFace','outlineRim','outlineLine']
    function measureFrame(art,state,zoom) {
      paths=[]; texts=[]; lines=[]; path=null; seq=0
      render(art,state)
      const me=state.players[0]
      const prompt=texts.filter(t=>t.text.startsWith('复活'))
      const fill=prompt.find(t=>t.method==='fillText')
      const stroke=prompt.find(t=>t.method==='strokeText')
      const target='复活 '+Math.ceil(me.respawn)
      check(prompt.length===2 && fill?.text===target && stroke?.text===target,
        '复活倒计时缺失、重复或数值错误，第 '+state.frame+' 帧')
      const {font,text,x,y,align,baseline}=fill
      const fontPx=Number(font.match(/([\d.]+)px/)[1])
      check(stroke.font===font && stroke.x===x && stroke.y===y && stroke.seq<fill.seq &&
        fontPx*zoom>=11.99 && stroke.stroke*zoom>=2.99,'字号或文字描边异常')
      const players=state.players.filter(p=>!p.respawn)
      const labels=texts.filter(t=>t.method==='fillText' && /^\d/.test(t.text))
      const faces=paths.filter(p=>p.stroke)
      check(faces.length===players.length && labels.length===players.length && paths.length===players.length*3,
        '存活角色的编号牌或血条缺失')
      for(const p of players) {
        const label=labels.find(t=>parseInt(t.text)===p.color+1)
        check(label && Number(label.font.match(/([\d.]+)px/)[1])*zoom>=12.49,'编号缺失或过小')
        const index=paths.findIndex(({bounds:[l,t,w,h],stroke})=>
          stroke && Math.abs(l+w/2-label.x)<.01 && label.y>=t && label.y<t+h)
        check(index>=0,'编号脱离牌面')
        const [l,t,w,h]=paths[index].bounds, hp=paths[index+2]
        check(l>=0 && t>=0 && l+w<=CFG.width && t+h<=CFG.height,'编号牌越界')
        check(hp.color===art.colors[p.color] && hp.bounds[2]>0 && hp.bounds[2]<=w,'血条颜色或宽度有误')
        if(Math.abs(l+w/2-p.x)>w*.45 || Math.abs(t+h-p.y+67)>5) {
          check(lines.some(({points:[a,b,d,e]})=>a===l+w/2 && b===t+h/2 && d===p.x && e===p.y-60),
            '移位编号牌缺少指向该玩家的引线')
        }
      }
      const [glyph,outline,plate,rim,guide]=masks
      glyph.font=font; glyph.textAlign=align; glyph.textBaseline=baseline
      const metric=glyph.measureText(text)
      const l=x-metric.actualBoundingBoxLeft, r=x+metric.actualBoundingBoxRight
      const t=y-metric.actualBoundingBoxAscent, b=y+metric.actualBoundingBoxDescent
      const pad=Math.ceil(stroke.stroke/2)+2
      const ox=Math.floor(l)-pad, oy=Math.floor(t)-pad
      const width=Math.ceil(r)+pad-ox, height=Math.ceil(b)+pad-oy
      check(width<=glyph.canvas.width && height<=glyph.canvas.height,'检测区域过小')
      for(const mask of masks) {
        mask.setTransform(1,0,0,1,-ox,-oy)
        mask.clearRect(ox,oy,width,height)
      }
      glyph.fillText(text,x,y)
      outline.font=stroke.font
      outline.textAlign=stroke.align
      outline.textBaseline=stroke.baseline
      outline.lineWidth=stroke.stroke
      outline.lineJoin=stroke.join
      outline.strokeText(text,x,y)
      let box=0
      for(const {bounds,stroke,seq} of faces) {
        if(seq<fill.seq) continue
        const [x,y,w,h]=bounds
        if(l<x+w && r>x && t<y+h && b>y) box++
        plate.beginPath(); plate.roundRect(...bounds); plate.fill()
        rim.lineWidth=stroke
        rim.beginPath(); rim.roundRect(...bounds); rim.stroke()
      }
      for(const {points:[x1,y1,x2,y2],stroke,seq} of lines) {
        if(seq<fill.seq) continue
        guide.lineWidth=stroke
        guide.beginPath(); guide.moveTo(x1,y1); guide.lineTo(x2,y2); guide.stroke()
      }
      const layers=masks.map(ctx=>ctx.getImageData(0,0,width,height).data)
      const overlap=[box,0,0,0,0,0,0]
      let pixels=0, clipped=0
      for(let j=3; j<layers[0].length; j+=4) {
        const inside=layers[0][j]>=128, border=layers[1][j]>=128
        if(!inside && !border) continue
        const px=ox+((j>>2)%width), py=oy+Math.floor((j>>2)/width)
        if(px<0 || px>=CFG.width || py<0 || py>=CFG.height) clipped++
        if(inside) pixels++
        for(let k=2;k<=4;k++) if(layers[k][j]>=128) {
          if(inside) overlap[k-1]++
          if(border) overlap[k+2]++
        }
      }
      check(pixels>0,'提示字形完全透明')
      return {text,x,y,font,outline:stroke.stroke,pixels,clipped,overlap,
        plates:faces.map(p=>p.bounds),lines:lines.map(l=>l.points)}
    }
    const game=createGame(roster.map((p,i)=>({...p,bot:i>0})))
    update(game)
    const summary=()=>Object.fromEntries(['frames','clipped',...fields].map(name=>[name,0]))
    const before=summary(), after=summary()
    const csv=['frame,version,text,x,y,font,strokeWidth,plates,leaders,glyphPixels,clipped,'+fields.join(',')]
    function record(stats,version,reading) {
      const {text,x,y,font,outline,plates,lines,pixels,clipped,overlap}=reading
      stats.frames++
      if(clipped) stats.clipped++
      fields.forEach((key,i)=>{ if(overlap[i]) stats[key]++ })
      csv.push([game.frame,version,text,x,y,'"'+font.replaceAll('"','""')+'"',outline,plates.length,
        lines.length,pixels,clipped,...overlap].join(','))
    }
    const focus={}, images={vertical:vertical.canvas.toDataURL(),rapid:rapid.canvas.toDataURL()}
    while(!game.done) {
      step(game,{p0:{fire:true,skill:true}})
      update(game)
      const me=game.players[0]
      if(!me.respawn || CFG.respawn-me.respawn<.6) continue
      const sample=[4351,4713].includes(game.frame)
      const comparison=sample ? sheet(1220,1300) : null
      for(const [row,art] of [prior,live].entries()) {
        const reading=measureFrame(art,game,scale)
        const version=row?'after':'before'
        record(row?after:before,version,reading)
        if(sample) {
          focus[game.frame]??={}
          focus[game.frame][version]=reading
          caption(comparison,(row?'修复后':'修复前')+'  ·  第 '+game.frame+' 帧    复活字形与牌面重合 '+reading.overlap[1]+' 像素',610,row*650+36)
          comparison.drawImage(c.canvas,10,row*650+48)
        }
      }
      if(sample) images['respawn-'+game.frame]=comparison.canvas.toDataURL()
    }
    check(game.frame===5400 && after.frames>0 && focus[4351] && focus[4713],'未覆盖整局或关键帧')
    // 仅调整专用画面样本，检查贴边、多人同时处于复活期、头顶空间被占的情况。
    const samples=[]
    const extra=sheet(1220,1300)
    for(const [row,size] of [narrow,wide].entries()) {
      const zoom=resize(size)
      const g=createGame(roster)
      for(const [i,p] of g.players.entries()) {
        p.x=[row?1176:24,1176,24,600,530,684,24,1176][i]
        p.y=[540,540,540,147,180,182,424,424][i]
        if(i<3) { p.hp=0; p.respawn=1.35-i*.22 }
      }
      update(g)
      const sample=measureFrame(live,g,zoom)
      samples.push({size,...sample})
      caption(extra,(row?'844 × 390  ·  靠右':'568 × 320  ·  靠左')+'    三人同时等待复活',610,row*650+36)
      extra.drawImage(c.canvas,10,row*650+48)
    }
    images['respawn-edges']=extra.canvas.toDataURL()
    c.canvas.remove()
    return {
      width:scale*CFG.width,shots,launched,hits,hp:duel.players[1].hp,floor,before,after,
      fields,focus,samples,csv:csv.join('\n')+'\n',images
    }
  }, {oldArt,priorArt,narrow,wide})
  for(const [name,url] of Object.entries(report.images)) {
    await writeFile(folder+'battle-'+name+'.png',Buffer.from(url.split(',')[1],'base64'))
  }
  delete report.images
  await writeFile(folder+'frames.csv',report.csv)
  delete report.csv
  await writeFile(folder+'summary.json',JSON.stringify({channel,browser:browser.version(),base,prior,...report},null,2)+'\n')
  console.log(JSON.stringify({width:report.width,shots:report.shots,launched:report.launched,hits:report.hits,
    hp:report.hp,floor:report.floor,before:report.before,after:report.after}))
  assert.equal(report.width,348)
  assert.deepEqual([report.launched,report.hits,report.hp],[5,5,25])
  assert.equal(report.before.frames,report.after.frames)
  for(const field of ['clipped',...report.fields]) assert.equal(report.after[field],0,field)
  for(const sample of report.samples) {
    assert.equal(sample.clipped,0)
    assert.ok(sample.overlap.every(v=>!v),'贴边或多人复活时提示被遮挡')
  }
} finally {
  await browser.close()
  server.close()
}
