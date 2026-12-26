// 只看画笔实际绘制的对象，不导入游戏的命中函数或动画公式。
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'

// 依据执行单与确认版 5、12、4 发逐发记录，独立列出开火时间。
const launches = {
  spray:[660,930,1200,1470,1740],
  rapid:[480,631,782,933,1084,1235,1386,1537,1688,1839,1990,2351],
  jetkick:[1020,1610,2320,3020],
}
const offsets=[-1,-.05,0,.05,1]

// 在绘制调用处记录弹体中心、爆点的九条光芒、同帧布偶轮廓。
// 局部点全部换算到画布坐标，镜头推近时同样有效。
function captureBoundaries({hits,offsets,fractional}) {
  const canvas=document.querySelector('#show'), c=canvas.getContext('2d')
  const preview=document.createElement('canvas')
  preview.width=432; preview.height=200
  const tile=preview.getContext('2d')
  const {fill,drawImage,translate}=c
  const Native=window.Path2D
  const paths=new WeakMap()
  window.Path2D=class extends Native {
    constructor(...args) {
      super(...args)
      if(typeof args[0]==='string') paths.set(this,args[0])
    }
  }
  const point=()=>{const m=c.getTransform();return [m.e,m.f]}
  let balls,rays,body,origin
  c.translate=function(x,y){
    origin=point()
    return translate.call(c,x,y)
  }
  c.fill=function(path,...rest) {
    const d=paths.get(path)||''
    if(d.startsWith('M-53 0 C-41')||c.fillStyle==='#a45724') balls.push(point())
    if(d==='M-4 0L0 24L4 0Z' && c.globalAlpha>0) rays.push(origin)
    if(['#e99650','#eb964e','#ffc56c','#c4784f','#23c9ac'].includes(c.fillStyle) && path instanceof Native)
      body.push([path,c.getTransform()])
    return fill.apply(c,arguments)
  }
  c.drawImage=function(image,...args) {
    // 小尺寸的卷尖弹丸用预绘小图，城市背景则是 SVG。
    if(image instanceof HTMLCanvasElement && image.width===128 && args[0]===-54) balls.push(point())
    return drawImage.call(c,image,...args)
  }
  const rows=[], sheets=[]
  const begin=name=>{
    document.querySelector('[data-act="'+name+'"]').click()
    return performance.now()
  }
  const step=t=>{
    balls=[];rays=[];body=[];window.hitSounds=[]
    audit.step(t)
  }
  for(const [name,impacts] of Object.entries(hits)) {
    document.querySelector('#reset').click()
    // 在独立页面模拟浏览器的小数时间戳，跨过 1024、2048 ms 等边界。
    if(fractional) step(name==='rapid'?244.1:438.2)
    const start=begin(name)
    for(const [i,ms] of impacts.entries()){
      const frames=[]
      for(const offset of offsets){
        step(start+ms+offset)
        const sounds=window.hitSounds.filter(s=>['slosh','hit','splat'].includes(s))
        const row={name,start,shot:i+1,ms,offset,combo:audit.combo,balls,rays:rays.length,
          burst:rays[0]||null,marks:readMud().marks,sounds}
        rows.push(row)
        frames.push({body,row})
        if(!fractional && Math.abs(offset)<1) {
          tile.drawImage(canvas,0,0,432,200)
          sheets.push({name,shot:i+1,ms,offset,image:preview.toDataURL()})
        }
      }
      const target=frames[2].row.burst||frames[3].row.burst
      for(const {row,body} of frames) {
        const center=row.burst||target
        row.onDoll=!!center && body.some(([shape,matrix])=>{
          c.save(); c.setTransform(matrix)
          const inside=c.isPointInPath(shape,...center)
          c.restore()
          return inside
        })
        row.approaching=!!target && row.balls.some(([x,y])=>Math.hypot(x-target[0],y-target[1])<4)
      }
    }
  }
  // 跳过前 8 发，一步跨过 9 次命中。补黏附，不补播过时的一长串声音。
  document.querySelector('#reset').click()
  const start=begin('rapid')
  const skips=[]
  for(const time of [479,2000,2000,2700,2710]) {
    step(start+time)
    skips.push([time,audit.combo,readMud().marks,hitSounds.filter(s=>s==='hit'||s==='slosh')])
  }
  document.querySelector('#reset').click()
  const first=begin('spray')
  step(first+1069.95)
  const restart=begin('spray')
  step(restart+1069.95)
  const replay=readMud().marks
  const other=begin('plunger')
  step(other+2300)
  const switched=[readMud().marks,audit.combo,hitSounds.filter(s=>s==='slosh'||s==='splat')]
  return {rows,sheets,skips,replay,switched}
}

export async function boundaries(page,hits,folder,before,fractional=false) {
  const {rows,sheets,skips,replay,switched}=await page.evaluate(captureBoundaries,{hits,offsets,fractional})
  const failures=[]
  for(const row of rows) {
    const {name,shot,ms,offset}=row
    const done=offset>=0
    const expected=done?shot:shot-1
    const active=launches[name].filter((t,i)=>t<=ms+offset && hits[name][i]>ms+offset).length
    const effect=shot===hits[name].length?'slosh':name==='rapid'?'hit':'splat'
    const checks={
      combo:row.combo===expected, sticky:row.marks===expected,
      blast:row.rays===(done?9:0), inFlight:row.balls.length===active,
      projectile:row.approaching===!done, contour:row.onDoll,
      sound:JSON.stringify(row.sounds)===JSON.stringify(offset===0?[effect]:[]),
    }
    row.failed=Object.keys(checks).filter(k=>!checks[k])
    if(row.failed.length) failures.push([name,shot,ms,offset,row.failed])
  }
  const side=before?'before':fractional?'fractional':'after'
  await writeFile(folder+side+'.json',JSON.stringify({rows,skips,replay,switched},null,2)+'\n')
  if(!fractional) for(const [name,title] of Object.entries({spray:'屁屁五连喷', rapid:'粑粑机枪', jetkick:'喷射飞踢'})){
    const chart=await page.evaluate(async ({tiles,title,old})=>{
      const sheet=document.createElement('canvas')
      sheet.width=1320;sheet.height=tiles.length/3*242+50
      const ctx=sheet.getContext('2d')
      ctx.fillStyle='#172445';ctx.fillRect(0,0,sheet.width,sheet.height)
      ctx.font='bold 23px Microsoft YaHei, sans-serif';ctx.fillStyle='#8feccc'
      ctx.fillText(title+'   ·   '+(old?'派单版':'整改版')+'      命中前 0.05 ms     /     命中正点     /     命中后 0.05 ms',14,34)
      for(const [k,t] of tiles.entries()){
        const img=new Image()
        img.src=t.image;await img.decode()
        const x=4+440*(k%3), y=50+242*Math.floor(k/3)
        ctx.font='bold 18px Microsoft YaHei, sans-serif'
        ctx.fillStyle=t.offset?'white':'#ffdb48'
        ctx.fillText('第 '+t.shot+' 发    '+(t.ms+t.offset).toFixed(2)+' ms',x+6,y+23)
        ctx.drawImage(img,x,y+32)
      }
      return sheet.toDataURL()
    },{tiles:sheets.filter(f=>f.name===name),title,old:before})
    await writeFile(folder+side+'-'+name+'.png',Buffer.from(chart.split(',')[1],'base64'))
  }
  console.log(side,rows.length,'次采样，未达标',failures.length,JSON.stringify(failures))
  assert.equal(rows.length,105)
  if(before){
    const exact=rows.filter(r=>r.offset===0 && r.failed.length)
    assert.deepEqual(exact.filter(r=>r.combo===r.shot).map(r=>r.ms),[1610,2139,2651,3340])
    assert.deepEqual(exact.filter(r=>r.combo===r.shot-1).map(r=>r.ms),[1880,2150,1384,1930])
    assert.ok(exact.every(r=>r.approaching && r.rays===0 && r.marks===r.shot-1))
    assert.ok(rows.every(r=>r.onDoll))
    return
  }
  assert.deepEqual(failures,[])
  assert.deepEqual(skips,[[479,0,0,[]],[2000,9,9,['hit','hit']],[2000,9,9,[]],[2700,12,12,['slosh']],[2710,12,12,[]]])
  assert.equal(replay,0)
  assert.deepEqual(switched,[0,0,[]])
  console.log('跳帧、多次同刻绘制、首击前 0.05 ms 重播和换招通过')
}
