// 在原件和正式页面分别取样，比较画布。真实时间复测见 upgrade.js。
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from '../server.js'
import { tricks, hanging, airborneLocation } from '../public/prank-motion.js'
import { boundaries } from './prank-boundary.js'

const ref = 'b09f01303993f2f062758447bd1e7520e7219e32'
const path = 'docs/tasks/GAME-001/PRANK-01/'
const evidence = path + 'FIX-01/evidence/'
const gallery = '.tmp/prank/'
const original = execFileSync('git',['show',ref+':'+path+'reference/index.html'])
const sha = createHash('sha256').update(original).digest('hex')
assert.equal(original.length,139276)
assert.equal(sha,'2cc2a7c973650885dc37d2f3e1bc4adedd891e94a193b7bd03f9c7fb8daaed8d')
console.log('试玩原件',ref,original.length,sha)
await mkdir('.tmp/prank',{recursive:true})
await mkdir(evidence,{recursive:true})
const html = resolve('.tmp/prank/index.html')
await writeFile(html, original)

const episodes = [
  ['mask','爆浆糊脸',4250,1150], ['spray','屁屁五连喷',4800,1420],
  ['rapid','粑粑机枪',5050,2150], ['jetkick','喷射飞踢',5400,2420],
  ['skid','踩屎起飞',4150,1960], ['meteor','巨屎压顶',5150,2100],
  ['plunger','飞天马桶塞',3800,2150], ['balloon','屁屁气球',3800,2160],
]
const hits = {
  spray:[1070,1340,1610,1880,2150],
  rapid:[780,931,1082,1233,1384,1535,1686,1837,1988,2139,2290,2651],
  jetkick:[1340,1930,2640,3340],
}

// 独立组合布偶头和身体的两次旋转。再比对实际画出的爆点、飞行终点和计数。
function checkShots(name, samples) {
  if (!hits[name]) return
  const {paths} = tricks[name]
  assert.equal(paths.length,hits[name].length)
  const data = []
  for(const [i,ms] of hits[name].entries()) {
    const {time,hit,mark:[u,v],point} = paths[i]
    assert.ok(Math.abs(ms-hit*1000)<.001)
    const {x,y,twist,wave} = hanging(name,hit)
    const a = v<=-100 ? twist-.07*wave : twist
    const h = v<=-100 ? 151 : 0
    const px = x+h*Math.sin(twist)+u*Math.cos(a)-(v+h)*Math.sin(a)
    const py = y-h*Math.cos(twist)+u*Math.sin(a)+(v+h)*Math.cos(a)
    const dist = ([tx,ty])=>Math.hypot(px-tx,py-ty)
    const pose = airborneLocation(time)
    const start = name==='jetkick'?[pose.x+27,pose.y]:name==='rapid'?[329,217]:[315,278]
    assert.deepEqual(point(0),start)
    assert.ok(dist(point(1))<1e-6)
    const after = samples.find(s=>s.ms===ms+1)
    const before = samples.find(s=>s.ms===ms-1)
    assert.ok(after.translations.some(p=>dist(p)<.001),name+' 实际命中特效缺失 '+i)
    assert.equal(after.combo,i+1)
    assert.equal(before.combo,i)
    if(name==='jetkick') assert.deepEqual(after.label,[147,133])
    data.push({fireMs:Math.round(time*1000),hitMs:ms,from:start.map(Math.round),to:[px,py].map(Math.round)})
  }
  console.log(name,paths.length,'发，逐击计数、实际爆点和摆动后的落点符合预期')
  return data
}

function installClock() {
  let now=10000, id=0
  const pending=new Map()
  const schedule=window.requestAnimationFrame.bind(window)
  const cancel=window.cancelAnimationFrame.bind(window)
  window.requestAnimationFrame = fn=>{
    if(fn.name!=='draw') return schedule(fn)
    pending.set(--id,fn)
    return id
  }
  window.cancelAnimationFrame = key=>key<0 ? pending.delete(key) : cancel(key)
  performance.now=()=>now
  const audit=window.audit={
    pending,voices:0,translations:[],combo:0,
    step(ms){
      if(pending.size!==1) throw Error('恶搞动画循环数 '+pending.size)
      now=ms
      const [key,fn]=pending.entries().next().value
      pending.delete(key)
      audit.translations=[]
      audit.combo=0
      audit.label=null
      fn(now)
    }
  }
  const proto=CanvasRenderingContext2D.prototype
  const {translate,fillText}=proto
  proto.translate=function(x,y) {
    if(this.canvas.id==='show') audit.translations.push([x,y])
    return translate.call(this,x,y)
  }
  proto.fillText=function(text,...args){
    const m=/^(\d+) 连击/.exec(text)
    if(m) {
      audit.combo=Number(m[1])
      audit.label=audit.translations.at(-1)
    }
    return fillText.call(this,text,...args)
  }
  for(const proto of [AudioBufferSourceNode.prototype,OscillatorNode.prototype]) {
    const start=proto.start
    proto.start=function(...args){audit.voices++;return start.apply(this,args)}
  }
}

const server=createServer()
const channel=process.env.CHANNEL || (process.platform==='win32'?'msedge':'chromium')
const browser=await chromium.launch({channel})
const errors=[]
async function open(url,inspect=false,before=false) {
  const page=await browser.newPage({viewport:{width:1366,height:850},serviceWorkers:'block'})
  page.on('pageerror',error=>errors.push(error))
  await page.addInitScript(installClock)
  // 只在边界和压力测试页读取数量、监听限流前的音效请求。原件对照走未经改动的资源。
  if(inspect) await page.route('**/*.js',async route=>{
    const file=new URL(route.request().url()).pathname
    const response=await route.fetch()
    let body=before?execFileSync('git',['show','3327f5f98b0515781928715c7ca8baf1b1b392a1:public'+file],{encoding:'utf8'}):await response.text()
    if(file==='/prank.js') body+='\nwindow.readMud=()=>mud.counts()'
    if(file==='/audio.js') body=body.replace('function sound(type) {','$&\nwindow.hitSounds?.push(type)')
    await route.fulfill({response,body})
  })
  await page.goto(url)
  await page.click('#prank')
  await page.waitForTimeout(220)
  assert.deepEqual(await page.locator('[data-act]').allTextContents(),episodes.map(row=>row[1]))
  return page
}

async function capture(page, name, duration, still) {
  const times=new Set([still,duration-1,duration+20])
  for(let ms=0;ms<=duration+150;ms+=80) times.add(ms)
  for(const ms of hits[name]||[]) {times.add(ms-1);times.add(ms+1)}
  return page.evaluate(async ({name,times,duration})=>{
    const canvas=document.querySelector('#show')
    const ctx=canvas.getContext('2d')
    const preview=document.createElement('canvas')
    preview.width=432;preview.height=200
    const p=preview.getContext('2d')
    const frames=[]
    document.querySelector('#reset').click()
    document.querySelector('[data-act="'+name+'"]').click()
    const start=performance.now()
    for(const ms of times) {
      audit.step(start+ms)
      const state=canvas.dataset.trick
      if(state!==(ms<duration?name:'idle')) throw Error(name+' '+ms+' ms 意外状态 '+state)
      const bytes=ctx.getImageData(0,0,canvas.width,canvas.height).data
      const hash=await crypto.subtle.digest('SHA-256',bytes)
      p.drawImage(canvas,0,0,432,200)
      frames.push({ms,state,combo:audit.combo,label:audit.label,translations:audit.translations,
        image:preview.toDataURL(),hash:[...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('')})
    }
    return frames
  },{name,duration,times:[...times].sort((a,b)=>a-b)})
}

async function compare(page, title, name, still, left, right) {
  const pairs=left.map((a,i)=>[a.ms,a.image,right[i].image])
    .filter(([t])=>t%80===0||t===still)
  const encoder=await readFile('node_modules/gifenc/dist/gifenc.esm.js')
  const result=await page.evaluate(async ({title,pairs,url,still})=>{
    const {GIFEncoder,quantize,applyPalette}=await import(url)
    const gif=GIFEncoder()
    const frame=document.createElement('canvas')
    frame.width=882;frame.height=262
    const c=frame.getContext('2d',{willReadFrequently:true})
    function label(text,x,y,size,color) {
      c.font='bold '+size+'px "Microsoft YaHei",sans-serif'
      c.fillStyle=color
      c.fillText(text,x,y)
    }
    let sample
    for(const [ms,a,b] of pairs) {
      c.fillStyle='#182243';c.fillRect(0,0,882,262)
      label('试玩原件',16,29,19,'#81e1fc')
      label('整合版',454,29,19,'#72edc5')
      label(title,207,29,21,'white')
      label((ms/1000).toFixed(2)+' 秒',769,29,18,'#ffdb47')
      for(const [i,url] of [a,b].entries()) {
        const img=new Image()
        img.src=url;await img.decode()
        c.drawImage(img,6+438*i,43)
      }
      c.fillStyle='#ffd63a'
      c.fillRect(6,250,870*ms/pairs.at(-1)[0],5)
      if(ms===still) sample=frame.toDataURL()
      if(ms%80)continue
      const pixels=c.getImageData(0,0,882,262).data
      const pal=quantize(pixels,128,{format:'rgb444'})
      gif.writeFrame(applyPalette(pixels,pal,'rgb444'),882,262,{palette:pal,delay:80,repeat:0})
    }
    gif.finish()
    const bytes=gif.bytesView()
    let s=''
    for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
    return {gif:btoa(s),sample}
  },{pairs,title,still,url:'data:text/javascript;base64,'+encoder.toString('base64')})
  await writeFile(gallery+name+'.gif',Buffer.from(result.gif,'base64'))
  return result.sample
}

async function stress(page) {
  const click=selector=>page.click(selector)
  const step=delta=>page.evaluate(dt=>audit.step(performance.now()+dt),delta)
  const read=()=>page.evaluate(()=>readMud())
  const clean={marks:0,splashes:0,floor:0,hits:0}
  const act=name=>click('[data-act="'+name+'"]')
  const name=()=>page.getAttribute('#show','data-name')
  const save=file=>page.screenshot({path:evidence+file+'.png'})
  await page.fill('#nickname','糯米团')
  await click('#dollForm button')
  await page.reload()
  await click('#prank')
  assert.equal(await name(),'糯米团')
  await act('rapid')
  await page.waitForTimeout(400)
  const voices=()=>page.evaluate(()=>audit.voices)
  const n=await voices()
  await step(90)
  assert.ok(await voices()>n,'恶搞音效没有产生声音源')
  await click('#mute')
  const muted=await voices()
  await step(400)
  await step(305)
  assert.equal((await read()).hits,1)
  await act('rapid')
  await step(700)
  assert.equal((await read()).hits,0)
  assert.equal(await page.evaluate(()=>audit.combo),0)
  await act('balloon')
  await step(2200)
  assert.equal((await read()).hits,0)
  assert.equal((await read()).marks,1)
  assert.equal(await voices(),muted)
  await click('#reset')
  assert.deepEqual(await read(),clean)
  await page.fill('#nickname','糯米团')
  await click('#dollForm button')
  const max=await page.evaluate(()=>{
    const peak={marks:0,splashes:0,floor:0}
    for(let i=0;i<50;i++) {
      const name=['rapid','spray','jetkick','meteor','mask'][i%5]
      document.querySelector('[data-act="'+name+'"]').click()
      const start=performance.now()
      for(const t of [500,1075,1990,2240,2655,3390]) {
        audit.step(start+t)
        const stats=readMud()
        for(const key in peak) peak[key]=Math.max(peak[key],stats[key])
      }
    }
    return peak
  })
  console.log('连续50次切换，观察到的数量峰值',max)
  assert.ok(max.marks===14 && max.floor===130 && max.splashes>0 && max.splashes<=250)
  await step(1500)
  await step(200)
  assert.equal((await read()).marks,14)
  assert.equal((await read()).splashes,0)
  await save('dirty')
  await act('jetkick')
  await step(1520)
  await click('#rinse')
  await step(360)
  await save('rinse')
  await step(800)
  assert.equal(await name(),'糯米团')
  assert.deepEqual(await read(),clean)
  await save('clean')
  await act('rapid')
  await step(1900)
  assert.ok((await read()).hits>0)
  await click('#reset')
  assert.deepEqual(await read(),clean)
  assert.equal(await name(),'小布袋')
  assert.equal(await page.evaluate(()=>localStorage.getItem('game001.doll')),null)
  await page.evaluate(()=>{
    for(let i=0;i<15;i++) {
      document.querySelector('#trick4').click()
      audit.step(performance.now()+1310)
      document.querySelector('#backBtn').click()
      if(audit.pending.size!==0)throw Error('退出后仍有动画')
      document.querySelector('#prank').click()
      audit.step(performance.now()+2500)
      if(audit.combo!==0||readMud().marks!==0)throw Error('上次演出残留')
    }
  })
  assert.deepEqual(await read(),clean)
  await page.reload()
  await click('#prank')
  assert.equal(await name(),'小布袋')
  assert.equal(await page.getAttribute('#mute','aria-label'),'开启声音')
  console.log('同招重播、换招、中断冲洗和重置、昵称与静音刷新、15次进出均正常，无旧命中或叠加循环')
}

try {
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const url='http://127.0.0.1:'+server.address().port
  console.log(channel,browser.version())
  for(const old of [true,false]) {
    if(!old && process.argv.includes('--before')) break
    const probe=await open(url,true,old)
    await boundaries(probe,hits,evidence,old)
    await probe.close()
  }
  if(!process.argv.includes('--before')) {
    const fractional=await open(url,true)
    await boundaries(fractional,hits,evidence,false,true)
    await fractional.close()
  }
  if(!process.argv.includes('--before') && !process.argv.includes('--boundary')) {
  const reference=await open(pathToFileURL(html).href)
  const game=await open(url)
  const stills=[], records=[], sampled=[]
  for(const [name,title,duration,still] of episodes) {
    const left=await capture(reference,name,duration,still)
    const right=await capture(game,name,duration,still)
    const shots=checkShots(name,right)
    const diffs=left.filter((f,i)=>f.hash!==right[i].hash).map(f=>f.ms)
    sampled.push(...left.map(({ms,hash},i)=>({name,ms,original:hash,game:right[i].hash})))
    console.log(title, left.length,'对画布，像素不一致',diffs.length,'回位',duration,'ms')
    if(diffs.length) {
      for(const [i,set] of [left,right].entries()) await writeFile('.tmp/prank/diff-'+i+'.png',
        Buffer.from(set.find(f=>f.ms===diffs[0]).image.split(',')[1],'base64'))
      console.log(name,'不同帧（毫秒）',diffs)
    }
    records.push({name,title,duration,shots,framesCompared:left.length,
      gifFrames:left.filter(f=>f.ms%80===0).length,diffs})
    stills.push(await compare(game,title,name,still,left,right))
  }
  assert.equal(sampled.length,540)
  await writeFile(evidence+'frames.json',JSON.stringify(sampled,null,2)+'\n')
  await writeFile(evidence+'shots.json',JSON.stringify(records,null,2)+'\n')
  assert.deepEqual(sampled.filter(row=>row.original!==row.game),[])
  const chart=await game.evaluate(async stills=>{
    const el=document.createElement('canvas')
    el.width=882;el.height=262*stills.length
    const c=el.getContext('2d')
    for(const [i,url] of stills.entries()){
      const img=new Image()
      img.src=url;await img.decode()
      c.drawImage(img,0,i*262)
    }
    return el.toDataURL()
  },stills)
  await writeFile(evidence+'compare.png',Buffer.from(chart.split(',')[1],'base64'))
  await stress(await open(url,true))
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
  server.close()
}
