import {dot, drip} from './ooze.js'
import {smooth, pulse, contact, tricks} from './prank-motion.js'

const darkMud='#3a190e', ochre='#a9581e'
function noiseOf(n) {
  const value=Math.sin(91.171*n+71.23)*7682.619
  return value-Math.floor(value)
}
// 不规则厚泥块，径向凸起之间圆滑连接。复用形状，避免每帧重建路径。
const lumps=Array.from({length:16},(_,seed)=>{
  const xy=Array.from({length:28},(_,i)=>{
    const a=(i+noiseOf(i*7+seed)*.3)*Math.PI/14
    const radius=(i%2?.5:.88)+noiseOf(i+seed*53)*(i%2?.24:.47)
    return [radius*Math.cos(a),radius*Math.sin(a)]
  })
  const path=new Path2D()
  function middle(i) {return xy[i].map((v,j)=>(v+xy[(i+1)%28][j])/2)}
  path.moveTo(...middle(27))
  xy.forEach((p,i)=>path.quadraticCurveTo(...p,...middle(i)))
  path.closePath()
  return path
})

// 每招独立去重。换招时取消尚未脱离布偶的大滴，空中的碎滴按原路线落地。
export function createMud(c, at, paint) {
  let stainClock=0, marks=[], splashes=[], floorSpots=[], sequence=0, trick
  const landed=new Set()
  function begin(name,now){
    sequence++
    landed.clear()
    splashes=splashes.filter(p=>p.when<=now)
    floorSpots=floorSpots.filter(p=>p.released===undefined||p.released<=now)
    trick=name
  }
  function clean(){
    marks.length=splashes.length=floorSpots.length=0
  }
  function smudge(x,y,w,h,seed,angle=0){
    at(x,y,angle,()=>{
      c.scale(w,h)
      const d=lumps[seed%16]
      paint(d,seed%3?'#6d2d10':'#58230e',.083,darkMud)
      c.scale(.86,.77)
      c.translate(-.06,-.13)
      paint(d,seed%3?'#864015':'#7d3612',0)
      dot(c,-.26,-.4,.24,.082,'#e49646',-.49)
      dot(c,.26,.36,.31,.101,'#5e250e',-.24)
      dot(c,.4,-.23,.088,.103,seed%2?'#512009':'#ffc654',.31)
      dot(c,-.45,-.08,.088,.118,'#b7601a',.63)
    })
  }
  function splatAt(age,x,y,r,seed,mark=null,floor=false) {
    if(age<0 || landed.has(seed))return
    landed.add(seed)
    const when=stainClock-age
    const key=sequence*89+seed
    if(mark) {
      marks.push({x:mark[0],y:mark[1],r:mark[2],when,key})
      if(marks.length>14)marks.shift()
    }
    const n=Math.min(52,Math.round(14+r*.37))
    for(let i=0;i<n;i++){
      const a=6.283*(i+noiseOf(i*11+key))/n, speed=(146+noiseOf(i+key)*360)*Math.min(1.28,.48+r/125)
      const dx=Math.cos(a)*speed, dy=(floor?-Math.abs(Math.sin(a)):Math.sin(a))*speed-95
      const size=(.11+.89*noiseOf(key-i*13)**3)*Math.min(16,3+r*.113)
      const h=427+noiseOf(i*21+key)*23
      const g=790
      const life=(Math.sqrt(dy*dy+4*g*Math.max(0,h-y))-dy)/(2*g)
      const tone=['#a4521c','#71320f','#57240d','#7f3917','#51220c','#b26021','#783915'][i%7]
      splashes.push({when,x,y,dx,dy,size,life,g,tone,key:i+key})
      if(i%2===0)floorSpots.push({when:when+life,x:x+dx*life,y:h,r:size*1.84,key:i+key})
    }
    // 几个大滴迟些坠落，地面摊开。
    if(!floor)for(let i=0;i<4;i++){
      const offset=when+.2+i*.16, size=3+noiseOf(key+i)*6, dx=(noiseOf(key+i)-.5)*32
      const t=trick
      const [bx,by]=tricks[t]&&mark?contact(t,seed,offset-when):[x,y]
      const sx=bx+(i-1.5)*.24*r,sy=Math.min(by+r*.39,428),life=Math.sqrt((438-sy)/588)
      splashes.push({when:offset,x:sx,y:sy,dx,dy:0,size,life,g:588,tone:'#77310f',key:key+i})
      floorSpots.push({released:offset,when:offset+life,x:sx+dx*life,y:438,r:size*2.2,key:key+i})
    }
    floorSpots.push({when:when+(floor?0:.45),x,y:436+noiseOf(key)*6,r:r*.97,key})
    if(floorSpots.length>130)floorSpots.splice(0,floorSpots.length-130)
    if(splashes.length>250)splashes.splice(0,splashes.length-250)
  }
  function roofMud(){
    for(const p of floorSpots){
      const age=stainClock-p.when
      if(age<0)continue
      const r=p.r*(.37+.63*smooth(age,0,.12))
      if(r>21)smudge(p.x,p.y,r,r*.159,p.key)
      else {
        dot(c,p.x,p.y,r,.3*r,darkMud)
        if(r>6)dot(c,p.x-r*.08,p.y-1,r*.85,r*.21,ochre)
      }
      if(r>9&&age<.22)for(const d of [-1,1]){
        const u=age/.22
        dot(c,p.x+d*r*(.63+u*.76),p.y-49*u*(1-u),3,2,'#7c350f',d*.4)
      }
    }
  }
  function looseMud(){
    splashes=splashes.filter(p=>stainClock-p.when<p.life)
    for(const p of splashes){
      const t=stainClock-p.when
      if(t<0)continue
      const x=p.x+p.dx*t, y=p.y+p.dy*t+p.g*t*t, vy=p.dy+2*p.g*t
      const h=p.size, w=h*(1+Math.hypot(p.dx,vy)/470)
      const angle=Math.atan2(vy,p.dx)
      dot(c,x,y,w+1,h+1,darkMud,angle)
      if(h>2){
        dot(c,x,y,w,h,p.tone,angle)
        dot(c,x-1,y-h*.45,h*.49,h*.21,'#ffb459',-.33)
        if(h>7)dot(c,x-p.dx*.06,y-vy*.06,h*.4,h*.31,'#603015')
      }
    }
  }
  function stuck(head){
    for(const m of marks){
      if((m.y<=-100)!==head)continue
      const age=stainClock-m.when,r=m.r*(1+.24*pulse(age,0,.23))
      const x=m.x, y=m.y+(head?151:0)+Math.min(r*.22,10)*smooth(age,.06,.69)
      const h=r*(.72+.24*noiseOf(m.key))
      for(let k=0;k<2;k++){
        const length=smooth(age,.06+k*.19,.65+k*.33)
        const extension=(1-.73*smooth(age,1.39+k*.25,1.68+k*.25))
        drip(c,x+r*(k?.32:-.5),y+.33*h,Math.min(7,r*(k?.113:.15)),r*length*(.69+.83*k)*extension)
      }
      smudge(x,y,r,h,m.key)
      for(let j=0;j<7;j++){
        const a=j*2.4+m.key,rx=r*(1.01+.36*noiseOf(j+m.key))
        dot(c,x+Math.cos(a)*rx,y+Math.sin(a)*rx*.77,r*(.04+.08*noiseOf(j*53)),r*.071,'#692903',a)
      }
    }
  }
  return {
    begin, clean, splatAt, roofMud, looseMud, stuck,
    setTime(seconds){stainClock=seconds},
    get dirty(){return marks.length>0},
    counts(){return {marks:marks.length,splashes:splashes.length,floor:floorSpots.length,hits:landed.size}}
  }
}
export {darkMud,noiseOf}
