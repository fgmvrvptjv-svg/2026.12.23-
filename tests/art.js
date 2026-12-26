// 仅供开发验收。参考图只进对照表，动作示范从正式引擎与人物绘制代码生成。
import { chromium } from 'playwright'
import { createServer } from '../server.js'
import { once } from 'node:events'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
const base = '035cdcda50e116d03e475fb30fce007d37117fb9'
const ref = '3f3150350b9cb88dc7b07e35ff8e9704243654f0'
const dir = 'docs/tasks/GAME-001/ART-01/evidence/'
const data = buffer => 'data:image/png;base64,' + buffer.toString('base64')
const gitImage = path=>data(execFileSync('git',['show',path],{maxBuffer:5000000}))
const source = gitImage(ref+':docs/tasks/GAME-001/ART-01/hero-reference.png')
const before = gitImage(base+':docs/tasks/GAME-001/evidence/home.png')
const server = createServer()
const channel = process.env.CHANNEL || (process.platform==='win32'?'msedge':'chromium')
const browser = await chromium.launch({channel})
try {
  await mkdir(dir,{recursive:true})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  await page.goto('http://127.0.0.1:'+server.address().port)
  await page.waitForSelector('#cache.ready')
  const after = data(await page.screenshot())
  const images = await page.evaluate(async ({source,before,after})=>{
    const {hero}=await import('/hero.js')
    const {createGame,step}=await import('/game.js')
    const {paint,motion,pose,badgeLayout}=await import('/art.js')
    const make=(w,h)=>{
      const canvas=document.createElement('canvas')
      canvas.width=w; canvas.height=h
      return canvas.getContext('2d')
    }
    const ink='#192040'
    function rect(c,x,y,w,h,color) {
      c.fillStyle=color;c.fillRect(x,y,w,h)
    }
    function title(c,text,x,y,size=22,color=ink) {
      c.textAlign='center'
      c.font='bold '+size+'px "Microsoft YaHei",sans-serif'
      c.fillStyle=color;c.fillText(text,x,y)
    }
    const image=async url=>{
      const img=new Image()
      img.src=url;await img.decode();return img
    }
    const reference=await image(source)
    const sheet=make(1660,720)
    rect(sheet,0,0,1660,720,'#e3f5ff')
    title(sheet,'持管站姿',342,52,31)
    title(sheet,'背身腾空发射',1162,52,31)
    for (const [x,w,name,col] of [[24,308,'参考稿','#fff'],[344,308,'游戏绘制','#fffae4'],
      [683,468,'参考稿','#fff'],[1163,468,'游戏绘制','#fffae4']]) {
      rect(sheet,x,80,w,558,col)
      title(sheet,name,x+w/2,120,22)
    }
    // 两个独立包围区按原比例展示，参考稿左侧较窄。
    sheet.drawImage(reference,180,30,480,850,46,138,264,467.5)
    hero(sheet,508,595,449,0,{dir:-1,grounded:true,frame:0})
    sheet.drawImage(reference,825,87,870,754,691,174,452.4,392.08)
    hero(sheet,1395,556,424.32,0,{dir:1,grounded:false,throwing:.09})
    title(sheet,'按两张定格补绘了呼吸、跑跳、投掷后坐、冲刺、连发、落地、受击、击倒和复活。',830,688,24)
    const compare=make(1648,600)
    rect(compare,0,0,1648,600,'#f0f6ff')
    for(const [x,url,caption] of [[16,before,'改版前  ·  旋涡头盔'],[832,after,'改版后  ·  红衣持管站姿']]) {
      title(compare,caption,x+400,52,29)
      compare.drawImage(await image(url),x,78,800,500)
    }
    const game=createGame([{id:'a',name:'我',color:0},{id:'b',name:'对手',color:1}])
    const scenes = new Map([[0,'待机'],[60,'跑动'],[92,'起跳'],[108,'空中发射'],[134,'落地'],
      [162,'冲刺'],[213,'五连发'],[300,'受击'],[411,'击倒'],[526,'复活']])
    const poses=make(1600,760)
    rect(poses,0,0,1600,760,'#e7f4ff')
    const snapshots=[], keys=new Set()
    const actual=make(1200,600)
    for(let i=0;i<585;i++) {
      step(game,{
        a:{right:i>=45&&i<75,jump:i===84,fire:i===103,dash:i===158,left:i===158,skill:i===203},
        b:{left:i===236,dash:i===236,fire:i>=269&&i<395}
      })
      motion(game)
      for(const ev of game.events) if(ev.id==='a') keys.add(ev.type)
      const p=game.players[0]
      if (i%3===0) snapshots.push({state:structuredClone(game),actor:pose(p,game.frame)})
      if(!scenes.has(i)) continue
      const col=[...scenes.keys()].indexOf(i)
      const x=col%5*320,y=Math.floor(col/5)*380
      rect(poses,x+7,y+7,306,366,'#fff')
      title(poses,scenes.get(i),x+160,y+50,25)
      title(poses,'F '+game.frame,x+160,y+352,17,'#537098')
      if (p.respawn) {
        poses.save()
        poses.translate(x+160,y+185)
        poses.rotate(-p.dir*(2.2-p.respawn)*5)
        hero(poses,0,90,192,0,{ko:true,dir:p.dir,frame:game.frame})
        poses.restore()
      } else {
        hero(poses,x+160,y+317,241,0,pose(p,game.frame))
      }
    }
    // 校验小屏下的编号字号、边界和八人开局互不相交。
    const roster=Array.from({length:8},(_,i)=>({id:'p'+i,color:i,name:'测试'+i}))
    const players=createGame(roster).players
    const widths=[348,574,1200]
    for (const w of widths) {
      const scale=w/1200
      const blocks=badgeLayout(players,'p0',scale)
      for(const [i,a] of blocks.entries()) {
        if(a.font*scale<12 || a.x<0 || a.x+a.w>1200 || a.y<0 || a.y+a.h>600) throw Error('标记边界或字号')
        for(const b of blocks.slice(i+1)) if(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y) throw Error('开局标记重叠')
      }
    }
    window.demo={snapshots,make,hero,paint,rect,title,ink}
    return {proof:{'poses':sheet.canvas.toDataURL(),'before-after':compare.canvas.toDataURL(),
      'actions':poses.canvas.toDataURL()},events:[...keys]}
  },{source,before,after})
  for(const key of ['jump','land','throw','dash','skill','hit','ko','spawn']) assert.ok(images.events.includes(key),key)
  for (const [key,url] of Object.entries(images.proof)) {
    await writeFile(dir+key+'.png',Buffer.from(url.split(',')[1],'base64'))
  }
  console.log('游戏定格、参考对照和八人标记通过',images.events)
  if (!process.argv.includes('--still')) {
    const code=await readFile('node_modules/gifenc/dist/gifenc.esm.js')
    const frames=await page.evaluate(async url=>{
      const {GIFEncoder,quantize,applyPalette}=await import(url)
      const {snapshots,make,hero,paint,rect,title,ink}=window.demo
      const gif=GIFEncoder(), c=make(840,410), arena=make(1200,600)
      const labels=[[0,'持管待机'],[45,'向右跑'],[84,'屈膝起跳'],[103,'空中发射'],[129,'落地'],[158,'反向冲刺'],
        [203,'机关枪连发'],[269,'对手还击'],[298,'受击'],[388,'击倒'],[430,'等待复活'],[520,'复活']]
      for (const [i,{state,actor}] of snapshots.entries()) {
        const f=state.frame-1
        const label=labels.filter(l=>l[0]<=f).at(-1)[1]
        rect(c,0,0,840,410,'#e1f5ff')
        rect(c,14,14,294,382,'#fff')
        title(c,label,161,57,26)
        const y=348-(actor.grounded?0:(540-actor.y)*.33)
        if (!actor.respawn) {
          hero(c,161,y,232,0,actor)
        } else if (f<424) {
          c.save();c.translate(161,211);c.rotate(-(f-388)/60*5)
          hero(c,0,95,180,0,{ko:true,dir:actor.dir,frame:f}); c.restore()
        } else {
          title(c,Math.ceil(actor.respawn)+' 秒',161,224,32)
        }
        title(c,'同一局的战斗画面',574,57,23)
        paint(arena,state,'a')
        rect(c,322,88,504,252,'#95e1fc')
        c.drawImage(arena.canvas,322,88,504,252)
        title(c,'第 '+state.frame+' 帧    ·    60 帧 / 秒    ·    慢放',574,378,18)
        const pixels=c.getImageData(0,0,840,410).data
        const pal=quantize(pixels,96,{format:'rgb444'})
        const delay=f>=102 && f<114?180:80
        gif.writeFrame(applyPalette(pixels,pal,'rgb444'),840,410,{palette:pal,delay,repeat:0})
      }
      gif.finish()
      const bytes=gif.bytesView()
      let s=''
      for(let i=0;i<bytes.length;i+=16384) s+=String.fromCharCode(...bytes.subarray(i,i+16384))
      return btoa(s)
    },'data:text/javascript;base64,'+code.toString('base64'))
    await writeFile(dir+'motion.gif',Buffer.from(frames,'base64'))
    console.log('动作演示生成完毕，195 张连续采样帧')
  }
} finally {
  await browser.close()
  server.close()
}
