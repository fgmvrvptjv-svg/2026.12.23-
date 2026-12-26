import { hero } from './hero.js'
import { sound } from './audio.js'
import { pile, goo, blast, stink, drip, dot } from './ooze.js'
import { createMud, darkMud, noiseOf } from './prank-mud.js'
import {
  cues, tricks, modes, hanging, airborneLocation, ramp, pulse, smooth, windowed, wobble
} from './prank-motion.js'

const show = document.querySelector('#show')
const nickname = document.querySelector('#nickname')
const c = show.getContext('2d')
const ink = '#192040'
const city = new Image()
city.src = '/city.svg'
const key = 'game001.doll'

const mud = createMud(c, at, paint)
const { clean, roofMud, looseMud, stuck, splatAt } = mud
let frame, start, last
document.querySelector('#rinse').onclick=()=>act('rinse')


function nameDoll(value) {
  nickname.value = value.trim().slice(0, 10)
  show.dataset.name = nickname.value || '小布袋'
}

try { nameDoll(localStorage.getItem(key) || '') } catch { nameDoll('') }

document.querySelector('#dollForm').addEventListener('submit', event => {
  event.preventDefault()
  nameDoll(nickname.value)
  nickname.blur()
  try { localStorage.setItem(key, nickname.value) } catch { /* 仅本页保留 */ }
  sound('click')
})

const actionKeys = [...document.querySelectorAll(".actions [data-act]")]
function act(trick) {
  if(show.dataset.trick==='rinse')clean()
  for (const key of actionKeys) key.setAttribute('aria-pressed',String(key.dataset.act===trick))
  show.dataset.trick = trick
  start = performance.now()
  mud.begin(trick,start/1000)
  last = start
}

for(const key of actionKeys) key.onclick=()=>act(key.dataset.act)
document.querySelector('#reset').onclick = () => {
  clean()
  act('idle')
  nameDoll('')
  try { localStorage.removeItem(key) } catch { /* 本页已重置 */ }
  sound('click')
}

export function prank(enabled) {
  cancelAnimationFrame(frame)
  clean()
  act('idle')
  if (enabled) draw(start)
}

// 所有局部道具以自身中心或脚底为原点，演出进度按秒计算。

function at(x, y, rotation, drawPart) {
  c.save()
  c.translate(x, y)
  c.rotate(rotation)
  drawPart()
  c.restore()
}

function paint(shape, fill, width = 6, stroke = ink) {
  const path = typeof shape === 'string' ? new Path2D(shape) : shape
  if (fill) {
    c.fillStyle = fill
    c.fill(path)
  }
  if (width) {
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke(path)
  }
}

function oval(x, y, rx, ry, ...style) {
  const d = new Path2D()
  d.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI)
  paint(d, ...style)
}

function label(text, x, y, color = 'white') {
  c.font = '900 36px "Microsoft YaHei",sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const w = Math.min(c.measureText(text).width / 2, 165) + 26
  at(x, y, 0, () => {
    paint('M' + (-w + 26) + ' -34 H' + (w - 26) + 'a26 26 0 0 1 26 26v16a26 26 0 0 1 -26 26' +
      'H12L0 49L-12 34H' + (-w + 26) + 'a26 26 0 0 1 -26 -26v-16a26 26 0 0 1 26 -26Z', color, 5)
    c.fillStyle = ink
    c.fillText(text, 0, 2, 330)
  })
}

function roof() {
  const sky = c.createLinearGradient(0, 0, 0, 380)
  sky.addColorStop(0, '#77e1ff')
  sky.addColorStop(1, '#e9fffe')
  c.fillStyle = sky
  c.fillRect(0, 0, 1080, 500)
  if (city.naturalWidth) {
    c.globalAlpha = .66
    c.drawImage(city, 0, 56, 1080, 345)
    c.globalAlpha = 1
  }
  // 屋顶小旗、瓷砖、包边和铆钉。
  for (const side of [0, 1080]) at(side, 0, 0, () => {
    if (side) c.scale(-1, 1)
    paint('M-8 76Q160 79 366 -6', null, 5, '#345187')
    ;['#ff5262', '#ffcd28', '#36e4ad', '#ff5262', '#ffcd28'].forEach((color, i) => {
      at(13 + 66 * i, 76 - 3.2 * i * i - i * 4, -.1 * i, () => {
        paint('M0 0L21 44L49 -2Z', color, 4, '#345187')
      })
    })
  })
  paint('M-4 377H1084V473H-4Z', '#ffedb1', 6)
  paint('M0 399H1080M0 438H1080', null, 4, '#f6c27c')
  for (let x = -40; x < 1150; x += 145) {
    paint('M' + x + ' 380l' + (x - 540) * .16 + ' 90', null, 4, '#f6c27c')
  }
  paint('M-4 464H1084V508H-4Z', '#fa8648')
  paint('M0 476H1080', null, 7, '#ffbe6d')
  for (let x = 32; x < 1080; x += 145) oval(x, 486, 6, 6, '#f3ffff', 3)
  roofMud()
}

function dollHead(mood, air) {
  c.scale(1 + air * .53, 1 + air * .64)
  paint('M-11 -56L-31 -93L-5 -87L6 -101L36 -92L16 -54Z', '#ffe596')
  paint('M-10 -78L-3 -62M14 -76L9 -60', null, 4, '#c98543')
  paint('M-22 -54L-24 -69Q0 -78 23 -70L19 -52Z', '#fb5363', 5)
  paint('M-7 -66C53 -71 86 -37 86 14C86 58 43 71 -3 71C-60 71 -87 54 -87 11Q-86 -59 -7 -66Z', '#e99650')
  paint('M-7 -62C32 -61 63 -35 61 3C57 55 13 64 -47 57Q-91 46 -80 -4Q-73 -56 -7 -62Z', '#ffdc88', 0)
  paint('M-53 -31Q-44 -44 -27 -46', null, 9, '#fff1b6')
  paint('M59 -39Q89 3 60 41M59 -23L72 -28M64 -6L78 -9M65 11L79 12M60 26L74 31', null, 3, '#ac5b38')
  for (const x of [-43, 21]) {
    oval(x, 19, 15, 8, '#fe9872', 0)
    at(x, -4, 0, () => {
      if (mood === 'surprise') {
        oval(0, 0, 17, 21, '#fff', 4)
        oval(-6, 2, 6, 10, ink, 0)
      } else if (mood === 'grin') {
        paint('M-12 2Q0 -20 12 2', null, 7)
      } else {
        paint('M-11 -11L11 11M-11 11L11 -11', null, 8)
      }
    })
  }
  if (mood === 'surprise') oval(-14, 33, 13, 15, '#752c48', 5)
  else if (mood === 'grin') paint('M-40 23Q-12 30 21 22Q-9 68 -40 23Z', 'white', 5)
  else paint('M-35 32Q-11 48 15 32M-18 33L-20 45M-4 33L-2 45', null, 5)
}

function dollBody(wave, air) {
  for (const side of [-1, 1]) {
    at(31 * side, -15, side * air * .55, () => {
      c.scale(side, 1)
      paint('M-14 -25L13 -28L21 -12Q40 6 17 14H-13Z', '#c4784f')
    })
    at(30 * side, -77, -side * (wave + air * .9), () => {
      c.scale(side, 1)
      paint('M0 -14Q45 -16 57 24Q61 52 31 48L0 20Z', '#ffc56c')
      paint('M25 10L36 3M32 21L45 12', null, 4, '#a96738')
    })
  }
  paint('M-24 -111Q-54 -81 -45 -43Q-23 -14 32 -30Q65 -45 28 -111Z', '#eb964e')
  oval(-9, -60, 33, 29, '#ffdc87', 0)
  paint('M-8 -81V-34M-17 -60L1 -63M-16 -46L0 -49', null, 4, '#b97644')
  paint('M-36 -102Q-2 -87 42 -101L39 -77Q8 -64 -39 -78Z', '#23c9ac', 5)
}

function plunger() {
  paint('M-8 -34V-105Q0 -114 8 -105V-34Z', '#ffb259')
  paint('M-40 -7Q-37 -35 -15 -37L-13 -48H13L15 -37Q38 -32 40 -7Z', '#fc364b')
  paint('M-45 -14H45Q56 -6 45 2H-45Q-56 -5 -45 -14Z', '#c71947', 5)
  paint('M-23 -23L-17 -27', null, 6, '#ffaf8e')
}

function balloon() {
  paint('M-6 58L-14 77L13 75L5 56Z', '#7aca39', 5)
  oval(0, 0, 57, 64, '#77ce36')
  oval(-7, -8, 47, 50, '#c1fa4c', 0)
  paint('M-39 -20Q-36 -37 -19 -43', null, 10, 'white')
  paint('M-8 -4V7M15 -4V7M-4 21Q5 30 16 19', null, 6)
}

function burst(x, y, p, color) {
  if (p <= 0 || p >= 1) return
  at(x, y, p * .36, () => {
    for (let i = 0; i < 9; i++) {
      c.rotate(2 * Math.PI / 9)
      const r = 45 + p * (i % 2 ? 95 : 130)
      oval(0, -r, 9 * (1 - p), 23 * (1 - p), color, 3 * (1 - p))
    }
  })
}

const reduceMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
function paintFly(x,y,t,seed){
  const a=seed+t*(4.6+seed*.12)
  at(x+Math.cos(a)*96,y+30*Math.sin(a*1.62),.3*Math.sin(4*a),()=>{
    const flutter=Math.sin(30*a)*6
    oval(-6,-8,7,9+flutter,'#ebffff',2.7)
    oval(7,-7,7,9-flutter,'#ebffff',2.7)
    oval(0,0,11,7,ink,0);oval(-5,-1,2.5,2.5,'#fff',0)
  })
}
function sploosh(x,y,t,w,seed,floor=false){
  if(t<0||t>1)return
  if(t<.19)at(x,y,t*2,()=>{
    const s=w/100*(.8+pulse(t,0,.21)*.7)
    c.scale(s,s);c.globalAlpha=1-ramp(t,.08,.19)
    paint('M-38 -67L-22 -44L-6 -104L11 -47L61 -94L37 -27L112 -31L49 8L77 39L23 21L21 70L-11 40L-53 82L-45 22L-105 27L-60 -4L-89 -55L-35 -28Z','#ffeb34',4,'#f77422')
  })
  blast(c,x,y,t,w,seed,floor)
}
function puddle(x,y,w,t){
  if(t<0||w<1)return
  const b=smooth(t,0,.16)
  at(x,y,0,()=>{
    c.scale(.3+.7*b,1);oval(2,3,w*.52,w*.082,'#4a210f',3)
    goo(c,0,-1,w*.95,t,.23);oval(-w*.63,1,w*.054,4,'#713410',2);oval(w*.58,6,w*.035,3,'#713410',2)
    for(let k=0;k<4;k++){
      const p=(t*.91+k*.3)%1
      oval((k-1.5)*w*.19,-6-p*p*29,(1-p)*9,(1-p)*10,k%2?'#a3c940':'#b26a1b',(1-p)*2.8)
    }
  })
}
// 连续取同一条飞行曲线上的历史点，拉出不规则黏丝。
function fling(p,position,width,seed=0){
  if(p<0||p>=1)return
  const [x,y]=position(p),z=width*(.25+.75*smooth(p,0,.14))
  for(let i=7;i>0;i--){
    const u=p-i*.039
    if(u<0)continue
    const [xx,yy]=position(u)
    const r=z*(.235-.024*i)
    const dy=z*(.033*i*Math.sin(i+seed+p*14)+i*i*.002)
    dot(c,xx,yy+dy,r*1.33,r,'#59270e')
    dot(c,xx,yy+dy-r*.19,r*1.12,r*.65,i%3?'#8b4117':'#c97b20')
    if(i%2)dot(c,xx,yy+dy+z*.29,r*.43,r*.51,'#67300e')
  }
  pile(c,x,y,z,Math.sin(p*9+seed)*.23,1+.08*Math.cos(p*13))
}
function prankHero(t,fire,opts={}){
  const {jump=0,shift=0,flip=false,squat=0,land=0,tilt=0}=opts
  let power=0
  for (const start of fire) if(t>=start&&t<start+.25)power=.18*(1-(t-start)/.25)
  at(232+shift,428-jump,tilt,()=>{
    hero(c,0,0,312,0,{dir:flip?-1:1,throwing:flip?.095:power,frame:t*60,crouch:squat,land,grounded:jump<=0,hit:0,dash:0,vx:0})
  })
}
function bag(x,y,roll,squish,wave,mood,after){
  at(x,y,roll,()=>{
    c.scale(1+squish*.58,1-squish)
    dollBody(wave,0)
    stuck(false)
    at(0,-151,-.07*wave,()=>{dollHead(mood,0);stuck(true)})
    if(after)after()
  })
}
function wash(t,end,paintPart){
  c.save();c.globalAlpha=1-smooth(t,end-.58,end-.14);paintPart();c.restore()
}
function massiveMask(t){
  const a=t-1.02,hit=wobble(a)
  splatAt(a,782,277,103,1,[-29,-128,41])
  const recoil=pulse(t,.46,.73),slump=windowed(a,.4,1,2.3,3)
  const x=797+42*hit+27*slump,y=428-pulse(a,0,.42)*34
  oval(x,429,115,15,'#913d502f',0)
  prankHero(t,[.46],{shift:-19*recoil,squat:pulse(t,0,.45),tilt:-.07*recoil})
  puddle(798,427,199*windowed(a,.43,1.4,2.62,3.2),a-.43)
  bag(x,y,.32*hit-.08*slump,.15*slump+.1*pulse(a,.4,.62),a<0?.1:1.15+.39*Math.sin(a*18),t<.6?'idle':'surprise',()=>{
    if(a<0)return
    wash(t,modes.mask,()=>{
      goo(c,-5,-144+smooth(a,0,2)*21,181,a,1.14)
      if(a>.3)for(const eye of [-41,21]){
        const h=16-14*pulse(a,1.63,1.81)
        oval(eye,-152,13,h,'white',3)
        oval(eye-4*Math.sin(a*9),-152,5,h*.66,ink,0)
      }
      drip(c,31,-96,9,79*smooth(a,.2,1.6))
      if(a>.71)for(let i=0;i<3;i++){
        const p=((a-.71)*1.75+i*.35)%1
        oval(-55+i*47,-65+69*p*p,6,8,'#743510',2)
      }
    })
  })
  fling((t-.46)/.56,p=>[329+467*p,211+62*p-76*Math.sin(Math.PI*p)],116)

  if(a>.54&&a<2.83){
    stink(c,x,203,126,a);paintFly(x-40,203,t,2);paintFly(x+30,216,t,4)
    label('谁关的灯？！',498,125,'#f2fb77')
  }
}
function rinse(t){
  if(t>.32)clean()
  const p=smooth(t,0,.66)
  if(t<=.66)at(0,-220+755*p,0,()=>{
    paint('M0 0 Q120 54 244 10 T467 10 T682 8 T900 14 T1080 0 V-240 H0Z','#53d9ffcf',9,'#fff')
    for(let j=0;j<25;j++)oval(j*46,Math.sin(2.4*j)*28,5+j%6*3,7+j%6*3,'#e5ffff',2,'#74d8ff')
  })
  if(t>.26&&t<1.03)for(let i=0;i<18;i++){
    const a=(t-.26)/.77
    oval(146+i*52+Math.sin(i+t*13)*9,443-a*(40+noiseOf(i)*150),(1-a)*16,(1-a)*17,'#c0f8ffe8',3*(1-a),'white')
  }
}

// 五连发。前脚撑住重心，肘和膝一起卸力。发射瞬间的背部轮廓在 (315,278)。
function bentHero(bend,kick,time){
  const b=bend,k=kick,red='#fa0505',dark='#bd1022',skin='#ffc59a',edge='#090608'
  const draw=(path,color,width=2.8)=>paint(path,color,width,edge)
  const hx=232+50*b-18*k,hy=298-11*b+10*k
  const angle=b*1.31+.105*k+.009*Math.sin(time*7)
  const sn=Math.sin(angle),cs=Math.cos(angle)
  const sx=hx-93*sn,sy=hy-93*cs
  // 一条连续的变宽曲线画出弯曲的手脚，关节处没有接缝。
  function limb(x,y,m,n,u,v,r,g,d,col){
    const a=Math.atan2(n-y,m-x),e=Math.atan2(v-n,u-m)
    const ax=Math.sin(a),ay=-Math.cos(a),ex=Math.sin(e),ey=-Math.cos(e)
    const upper=new Path2D(),lower=new Path2D()
    upper.moveTo(x+ax*r,y+ay*r)
    upper.quadraticCurveTo((x+m)*.5+ax*(r+2),(y+n)*.5+ay*(r+2),m+ax*g,n+ay*g)
    upper.lineTo(m-ax*g,n-ay*g)
    upper.lineTo(x-ax*r,y-ay*r)
    lower.moveTo(m+ex*g,n+ey*g)
    lower.quadraticCurveTo((m+u)*.5+ex*(g+2),(n+v)*.5+ey*(g+2),u+ex*d,v+ey*d)
    lower.lineTo(u-ex*d,v-ey*d)
    lower.quadraticCurveTo((m+u)*.5-ex*g,(n+v)*.5-ey*g,m-ex*g,n-ey*g)
    for(const width of [2.8,0]){
      draw(upper,col,width)
      draw(lower,col,width)
      oval(m,n,g,g,col,width,edge)
    }
  }
  function foot(x,col){
    at(x,412,0,()=>{
      draw('M-7 -3Q-8 1 -21 4C-37 8 -33 16 -25 16H6Q13 16 8 -3',col)
      draw('M-27 13H7',null,1.8)
    })
  }
  function glove(x,y,a){
    at(x,y,a,()=>{
      draw('M-7 -2Q-13 2 -11 11Q-12 16 -6 18Q3 21 10 17Q15 12 9 6Q11 1 6 -3Z',skin)
      draw('M-10 9Q-4 1 2 7Q4 13 -3 12M2 18L2 15M7 17L7 14',null,2)
    })
  }
  const heel=274
  limb(hx+9,hy,246-16*b-11*k,355-11*b,heel,413,15,11,8,dark)
  foot(heel,dark)
  const fx=sx-58-39*b-8*k,fy=sy+3+12*b-18*k
  limb(sx-6,sy,sx-30-27*b,sy+38-8*k,fx,fy,12,9,7,dark)
  glove(fx,fy,2.4-.39*b)
  // 背脊前倾，头单独抬起。
  at(hx,hy,-angle,()=>{
    draw('M-14 9Q-20 -24 -15 -50Q-26 -83 -17 -99Q-9 -110 2 -110C30 -110 27 -78 21 -52Q18 -22 20 0Q17 22 -14 9Z',red)
    draw('M12 -104Q32 -95 18 -49Q21 -96 12 -104Z','#ff5446',0)
    draw('M-15 -57Q-12 -38 6 -13L-14 -8Z',dark,0)
  })
  const nx=hx-105*sn,ny=hy-105*cs
  at(nx,ny,-.38*b+.17*k,()=>{
    draw('M-18 -34Q-28 -4 -22 -2Q-14 1 -6 -3L4 -34Z',skin)
    draw('M-6 4Q-2 -18 -3 -35L-25 -35C-27 -60 -15 -77 -1 -77C19 -77 22 -48 16 -29Q11 -11 13 4',red)
    paint('M-20 -55Q-14 -72 -5 -72',null,3.4,'#ff5949')
    if(k>.52)draw('M-19 -48L-8 -51L-18 -56',null,3.2)
    else draw('M-18 -52Q-14 -65 -6 -60Q-1 -53 -12 -48Q-21 -45 -18 -52Z','white')
    if(b>.42)draw('M-23 -20Q-16 -24 -9 -18L-10 -13L-24 -14ZM-17 -20V-14','white',2)
    else draw('M-23 -19H-10',null,2.5)
    if(k>.15){
      oval(6,-44+10*k,2.7,4.6,'#b6faff',1.7,edge)
      paint('M-7 -80l-3 -10M-18 -76l-8 -9',null,3.2,edge)
    }
  })
  const kneeX=192-5*b-13*k,kneeY=357-14*b+6*k
  limb(hx-5,hy,kneeX,kneeY,207,414,17,12,8,red)
  foot(207,red)
  at(hx,hy,0,()=>{
    c.scale(.64+.36*b,1)
    draw('M-17 -16C-9 -22 2 -30 17 -27Q33 -25 33 -9C33 12 16 20 -7 17L-20 18',red)
    draw('M-14 -15Q-1 -17 9 -20L-8 10L-20 8Z',red,0)
    draw('M-4 14Q26 14 30 -8Q28 20 -4 14Z',dark,0)
    paint('M16 -22Q24 -21 26 -16',null,3,'#ff7963')
    draw('M6 -9Q14 -10 17 -5',null,2.4)
  })
  const wristX=hx+21-83*b-5*k,wristY=hy-9+52*b-3*k
  limb(sx+4,sy,sx+40-62*b-5*k,sy+48-6*b,wristX,wristY,13,9,7,red)
  glove(wristX,wristY,.32-.71*b)
}

// 飞踢时以髋为支点，向下喷射点 (10,22)，向右喷射点 (27,0)。
function jetPose(kick,time){
  const k=kick, beat=Math.sin(13*time)
  const red='#fa0505',dark='#bd1022',skin='#ffc59a',edge='#090608'
  const draw=(path,color,width=2.8)=>paint(path,color,width,edge)
  // 远腿收起，重心始终压在喷流上。
  at(-6,0,.12*k+.04*beat,()=>{
    draw('M5 -13Q-39 -8 -73 23Q-81 30 -71 42Q-45 73 -41 80Q-37 87 -53 87C-68 88 -70 98 -59 99L-27 97Q-15 95 -21 81Q-29 59 -47 37L12 14Z',dark)
    draw('M-52 37L-45 36M-60 95L-23 93',null,2)
  })
  at(0,0,-.13+.19*k+.024*beat,()=>{
    // 远臂握拳，近臂在加速时向后摆。
    at(-9,-78,.18*k-.06*beat,()=>{
      draw('M-6 -8Q-27 9 -42 14L-68 -10L-78 1Q-51 39 -40 36Q-24 34 9 8Z',dark)
      draw('M-65 -8Q-68 -24 -80 -23Q-91 -24 -93 -15Q-95 -7 -87 -3Q-86 3 -75 4L-68 1Z',skin)
      draw('M-88 -4L-83 -10M-85 -13Q-71 -19 -74 -9',null,2)
    })
    draw('M-13 9Q-25 -18 -23 -40Q-38 -73 -21 -86L-15 -96L10 -98L14 -88Q33 -84 26 -61Q15 -29 19 -8L19 11Z',red)
    draw('M-26 -63Q-25 -52 -11 -51L-6 -22L-19 -10Q-22 -31 -21 -43Z',dark,0)
    at(-3,-90,-.06-.11*k,()=>{
      draw('M-19 -32Q-28 -5 -23 -1Q-18 2 -4 -1L2 -30Z',skin)
      draw('M-9 7Q-3 -10 -5 -26L-26 -26C-28 -46 -15 -64 -3 -64C16 -64 20 -42 16 -27Q12 -11 14 7',red)
      paint('M-21 -43Q-15 -58 -6 -59',null,3.2,'#ff7160')
      draw('M-20 -44L-4 -49Q-4 -37 -15 -36Q-21 -36 -20 -44Z','white',2.4)
      draw('M-23 -17Q-15 -22 -10 -16L-10 -10L-25 -11ZM-17 -18V-11','white',2.1)
      oval(7,-31+beat*3,2.7,5,'#a4faff',1.7,edge)
    })
    at(5,-76,.84+.035*beat,()=>{
      c.scale(.92,1)
      draw('M-10 -3Q-17 10 -1 47Q3 56 13 53L49 25L41 14L15 28Q12 10 11 3Q7 -11 -10 -3Z',red)
      draw('M12 3Q15 22 14 29L8 35Q10 22 5 6Z',dark,0)
      draw('M38 16Q39 6 48 4Q54 -1 58 3Q67 3 66 10Q69 20 61 23Q52 28 45 24Z',skin)
      draw('M42 15Q46 7 55 10Q58 14 53 16M63 9L65 8M62 15L65 14',null,2)
    })
  })
  draw('M-22 -22Q-17 -11 -23 4Q-24 22 4 23C34 23 33 -11 18 -21',red)
  draw('M-5 18Q19 19 26 -5Q27 27 -5 18Z',dark,0)
  paint('M19 -14Q23 -11 23 -7',null,3,'#ff7462')
  // 大腿和小腿分别绕髋、膝转动，两段等长，蹬出去时鞋尖朝上。
  const thigh=.78-.72*k, shin=-1.72+1.77*k
  const nx=-71*Math.cos(thigh),ny=-71*Math.sin(thigh)
  const ax=nx-70*Math.cos(shin),ay=ny-70*Math.sin(shin)
  for(const width of [5.4,0]){
    at(0,0,thigh,()=>draw('M3 -14Q-27 -21 -73 -11C-87 -9 -86 9 -72 11Q-32 15 0 15Q14 14 14 -1Q14 -12 3 -14Z',red,width))
    at(nx,ny,shin,()=>draw('M1 -11Q-22 -15 -70 -8L-71 8Q-34 14 1 11C16 11 17 -11 1 -11Z',red,width))
    at(ax,ay,-1.16*(1-k),()=>draw('M4 -8Q-7 -8 -10 -24C-13 -36 -24 -36 -24 -25L-22 3Q-21 15 -12 13L4 8Z',red,width))
  }
  at(ax,ay,-1.16*(1-k),()=>draw('M-20 -27L-18 4Q-18 9 -13 9',null,2))
  draw('M0 -14Q13 -13 14 -3M7 14Q1 17 -7 14',null,2.4)
}

function drawHanging(name,t){
  const {x,y,twist,raised,wave,jolt}=hanging(name,t)
  const {events}=tricks[name]
  const first=events[0].hit, end=events.at(-1).hit
  const taut=windowed(t,0,.18,end+1.9,end+2.19)
  oval(x,429,115-raised*39,16-raised*6,'#73341441',0)
  if(taut){
    const neckX=x+223*Math.sin(twist)-4*wave,neckY=y-223*Math.cos(twist)
    const extent=(neckY+8)*taut
    const cord='M797 -8 Q'+(797+(neckX-797)*.46)+' '+(extent*.44)+' '+neckX+' '+(extent-8)
    paint(cord,null,6,'#272036')
    paint(cord,null,2,'#ffdf70')
    oval(neckX,extent-8,8,10,'#fdc75a',4)
  }
  bag(x,y,twist,0,wave,t<first-.29||t>end+1.79?'idle':jolt>.46?'idle':'surprise')
  if(t>end+.27&&t<end+1.88){
    stink(c,x,150,120,t)
    paintFly(x-33,194,t,4);paintFly(x+27,221,t,7)
  }
}
// 主团有厚度，黏丝拉断后才留下独立的小颗粒。
function lob(p,point,size,seed,heavy=false){
  const [x,y]=point(p),[x1,y1]=point(Math.max(0,p-.016))
  const r=size*(.18+.82*smooth(p,0,.14)),a=Math.atan2(y-y1,x-x1)
  const tail=new Path2D()
  for(let k=0;k<=18;k++){
    const u=p-k*.021
    if(u<0)break
    const [px,py]=point(u),dy=Math.sin(2*k+seed+p*32)*k*.39+.045*k*k
    const b=r*(.19-.009*k)*(1+.24*Math.sin(k*2.4+seed))
    if(k<10){
      if(k===0)tail.moveTo(px,py)
      else tail.lineTo(px,py+dy)
    }
    dot(c,px,py+dy,b*1.43,b,darkMud,a)
    dot(c,px,py+dy-1,b*1.18,b*.79,k%2?'#924519':'#69300f',a)
    if(k%2)dot(c,px,py+dy+13*(1+Math.cos(k+seed))*p,b*.5,b*.6,darkMud)
  }
  paint(tail,null,Math.max(1,r*.068),'#873c10')
  if(heavy)pile(c,x,y,r,a+.156*Math.sin(p*11),.89+.08*Math.cos(11*p))
  else at(x,y,a,()=>{
    c.scale(r/92,r/92)
    paint('M-53 0 C-41 -8 -36 -19 -18 -15 Q-8 -30 10 -21 C22 -30 49 -21 51 -8 C65 13 36 26 22 20 Q10 27 -7 17 Q-24 22 -31 10Z','#732f10',5,darkMud)
    paint('M-30 1 Q-10 -26 9 -14 C25 -23 46 -14 45 -5 Q31 -11 23 -4 Q0 -10 -5 0Z','#a7591b',0)
    paint('M-11 -11L0 -13M20 -15L28 -15',null,4,'#f7b453')
    dot(c,8,6,4,3,'#f2b633',-.5)
    dot(c,37,6,7,4,'#4a1d0b',-.4)
  })
}
function jetHero(t){
  const {x,y,lift,kick}=airborneLocation(t)
  if(t<.38||t>3.98){
    prankHero(t,[],{squat:pulse(t,0,.38),land:pulse(t,3.98,4.28)})
    return
  }
  const strength=windowed(t,.38,.54,3.61,3.91)
  if(strength){
    const a=t-.38
    for(let j=0;j<28;j++){
      const p=(j/28+a*3.4)%1
      if(p>a*3.4)continue
      const back=airborneLocation(t-p*.29)
      const px=back.x+10+(4+25*p)*Math.sin(j*17+5*t)*p
      const py=back.y+22+(430-back.y-22)*p**1.24
      const r=(4+noiseOf(j)*8)*(1-p*.52)*strength
      dot(c,px,py,r,r*1.96,darkMud)
      dot(c,px,py,r*.72,r*1.74,j%4?'#894219':'#bc7023')
      if(j%3===0)dot(c,px-9*p,py+6,r*.5,r*.67,'#60230a')
    }
    for(let j=0;j<18;j++){
      const u=.69+j*.177
      if(t>=u)splatAt(t-u,airborneLocation(u-.27).x+10,433,23,51+j,null,true)
    }
  }
  at(x,y,0,()=>jetPose(kick,t))
  if(kick>.45){
    const b=(kick-.45)/.55
    at(x-142,y-8,-.6,()=>{
      c.globalAlpha=b
      paint('M-14 -38Q-42 -1 -18 31M-28 -41Q-49 -20 -38 12',null,6,'#fff')
    })
  }
}
function barrage(name,t,now){
  const {shots,flightMs,paths}=tricks[name]
  const end=paths.at(-1).hit
  const recoil=shots.reduce((sum,q)=>sum+pulse(t,q,q+(name==='rapid'?.139:.236)),0)
  if(name==='spray'){
    const bend=windowed(t,.11,.58,2.15,2.62)
    if(t<.08||t>2.71)prankHero(t,[])
    else bentHero(bend,recoil,t)
  }else if(name==='jetkick')jetHero(t)
  else prankHero(t,shots,{shift:-8*recoil,squat:pulse(t,.01,.39),tilt:-.022*recoil})

  // 即便浏览器掉帧，也补齐本招已经发生的命中，不重复增加污渍。
  let hits=0
  for(const [i,{hitMs,tx,ty,mark}] of paths.entries()) {
    const impact = start + hitMs
    if(now < impact) break
    hits++
    splatAt((now-impact)/1000,tx,ty,mark[2]*2.04,i,mark)
  }
  drawHanging(name,t)
  paths.forEach(({time,hitMs,tx,ty,point},i)=>{
    if(t < time) return
    const finisher=i===paths.length-1
    const size=finisher?89:name==='rapid'?39:name==='spray'?67:63
    if(i >= hits){
      lob((t-time)/(flightMs/1000),point,size,i,finisher||name==='spray')
      return
    }
    const z=(now-(start+hitMs))/(flightMs*.31)
    if(z<1){
      at(tx,ty,0,()=>{
        c.globalAlpha=1-z
        for(let j=0;j<9;j++)at(0,0,j*.698+i,()=>{
          c.translate(0,size*(.6+.92*z))
          paint('M-4 0L0 24L4 0Z',j%2?'#ffed87':'#fff',0)
        })
      })
    }
  })
  if(hits&&t<end+.47)label(hits+' 连击！',name==='jetkick'?147:467,name==='jetkick'?133:78,'#ffe558')
  else if(t>end+.47&&t<end+1.72)
    label(({rapid:'说好点到为止呢？',spray:'说好只喷一下的！',jetkick:'这也能飞？！'})[name],475,105,'#fff48e')
}

function banana(t){
  const a=t-1.37
  splatAt(a,641,424,54,1,[-25,-17,23],true)
  splatAt(a-1.12,798,424,75,2,[6,-39,28],true)
  const slide=windowed(t,.85,1.42,1.74,2.52)
  const p=smooth(a,0,1.12)
  const lift=Math.sin(ramp(a,0,1.12)*Math.PI)
  const x=797-127*slide+81*lift,y=428-lift*149
  const squash=.35*pulse(a,1.12,1.43)+.18*windowed(a,1.4,1.66,2.05,2.61)
  prankHero(t,[.35],{squat:pulse(t,0,.34),tilt:.12*pulse(t,.22,.86)})
  oval(x,429,113-55*lift,14-7*lift,'#913d502f',0)
  fling((t-.35)/.58,p=>[349+290*p,230+162*p-14*Math.sin(Math.PI*p)],82,1)
  if(t>=.93&&a<.05){
    const squash=pulse(t,.93,1.18)*.38+.65*smooth(t,1.28,1.42)
    pile(c,639,428-36*(1-squash),82+40*squash,.05,1-squash)
  }
  puddle(703,426,338*windowed(a,-.06,.23,2.13,2.76),a+.06)
  if(a<0&&t>.88)for(let i=0;i<3;i++)oval(x+69+i*16,420-i*9,10,5,'#fff')
  at(x,y-114,2*Math.PI*p-.25*slide*(1-p)+.28*wobble(a-1.12),()=>{
    bag(0,114,0,squash,lift*1.2+.27,t<1?'idle':'surprise',()=>{
      wash(t,modes.skid,()=>{
        goo(c,-27,-20,73,a,.8)
        goo(c,28,-17,55,a,.66)
        if(a>=1.12)goo(c,1,-43,121,a-1.12,.8)
      })
    })
  })
  sploosh(641,425,a,83,1,true)
  sploosh(798,426,a-1.12,107,7,true)
  if(a>.25&&a<1.1)label('哎哟喂——',454,135,'#fbff8e')
  if(a>1.38&&a<2.39){
    for(let i=0;i<3;i++){
      const b=t*6+i*2.094
      at(797+101*Math.cos(b),181+20*Math.sin(b),b*.4,()=>paint('M0-20L6-7L20-6L10 5L12 18L0 12L-13 18L-10 4L-20-6L-6-8Z','#ffeb14',3))
    }
    label('谁在地上拉的？',476,155,'#d6fb8a')
  }
}
function meteor(t){
  const a=t-1.87, recoil=pulse(t,.43,.84)
  splatAt(a,797,182,114,1,[-11,-173,48])
  splatAt(a-.15,740,422,118,2,[6,-66,40],true)
  splatAt(a-.24,885,422,97,3,[45,-126,31],true)
  const crush=windowed(a,0,.17,1.1,1.43)
  const bounce=.29*pulse(a,1.28,1.72)
  const spring=.16*pulse(a,1.72,1.98)
  const tip=.55*pulse(t,.13,.57)
  prankHero(t,[.43],{squat:pulse(t,0,.41),tilt:-tip,shift:-recoil*15,land:pulse(t,.69,.92)})
  const shadow=windowed(t,1.06,1.87,3,3.65)
  oval(797,429,105+115*shadow,14+9*shadow,'#54331550',0)
  puddle(793,427,412*windowed(a,.02,.36,2.5,2.99),a-.02)
  bag(797,428-34*pulse(a,1.32,1.72),.04*Math.sin(t*40)*shadow,.79*crush-bounce+spring,shadow,t<1.06?'idle':'surprise',()=>{
    if(a>1.07)wash(t,modes.meteor,()=>{
      goo(c,0,-188,177,a-1.07,.83)
      pile(c,2,-245,107,Math.sin(11*t)*.1)
    })
  })
  fling((t-.43)/.62,p=>[255+365*p,190-335*p-70*Math.sin(p*Math.PI)],104)
  if(t>1.06&&t<1.61)label('什么味儿？',587,107,'#fdffbc')
  if(t>1.05&&a<1.21){
    const p=ramp(t,1.05,1.87),w=110+p*213
    const flatten=1-.18*pulse(a,0,.34)-.16*crush
    const size=(w+129*crush)*(1-smooth(a,1,1.21))
    const foot= a<0?-24+207*p*p:183+188*smooth(a,0,.19)+17*wobble(a-.19)
    if(size>0){
      for(let i=0;i<6&&a<0;i++)oval(648+i*53,foot-172-i%3*28,4,59,'#fff9',0)
      at(797,foot,0,()=>{
        c.scale(size/405,size*flatten/405)
        paint('M-186 -11 C-212 -52 -179 -104 -145 -119 Q-135 -169 -93 -164 Q-52 -216 10 -207 C42 -224 101 -193 114 -156 Q168 -142 167 -98 C220 -76 221 5 163 3 Q122 33 54 13 Q-8 40 -44 12 C-106 41 -160 11 -186 -11Z','#54220f',8,'#30170f')
        paint('M-184 -49Q-181 -84 -143 -113 Q-129 -170 -91 -157 Q-45 -214 7 -199 Q91 -202 104 -153 Q48 -160 11 -120 Q-60 -138 -109 -61 Q-151 -69 -184 -49Z','#814017',0)
        paint('M-153 -44Q-127 -86 -91 -78 Q-71 -117 -40 -118 M91 -34 Q139 -62 155 -43 M-67 -3Q-59 -26 -33 -32',null,9,'#341708')
        paint('M-113 -133L-89 -143M-75 -153Q-57 -177 -31 -177M-166 -79L-158 -90',null,9,'#d48540')
        for(let i=0;i<17;i++){
          const u=(noiseOf(i+1)-.5)*296,v=-23-112*noiseOf(i*3+2)
          dot(c,u,v,5+i%4,4+i%3,['#35160c','#713016','#b15e25','#48190a','#ffc144'][i%5],i)
        }
        for(let i=0;i<6;i++)drip(c,-148+i*53,-7,7+i%3*2,17+13*Math.sin(t*9+i))
      })
      if(a>=.25)stink(c,821,91,122,t)
    }
  }
  if(a>=0&&a<1.19){
    // 地面挤出的第二层菌团把被压瘪的布偶暂时埋住。
    wash(a,1.56,()=>{
      goo(c,793,351,404,a,.53)
      for(let i=0;i<4;i++)drip(c,653+i*97,366,10,47*smooth(a,.12,.69))
    })
  }

  sploosh(799,302,a-1.17,99,8)
  if(a>.25&&a<1.06)label('轰隆！！',474,134,'#ffb763')
  if(a>1.71&&a<2.75){paintFly(771,161,t,2);stink(c,797,121,106,t);label('加冕了……',491,122,'#fff49a')}
}
function grossScene(trick,t,now){
  const hit=tricks[trick]?.events.at(-1).hit ?? {mask:1.02,skid:2.49,meteor:1.87}[trick]
  const power=reduceMotion?0:wobble(t-hit,68)*(trick==='meteor'?14:6)
  c.save()
  if(!reduceMotion&&t>=hit&&t<hit+.52){
    const zoom=1+.064*windowed(t-hit,0,.055,.17,.52)
    c.translate(540+power,250-power*.8);c.scale(Math.max(1+Math.abs(power)*.004,zoom),Math.max(1+Math.abs(power)*.004,zoom));c.translate(-540,-250)
  }
  roof()
  oval(225,428,85,13,'#913d502f',0)
  if(tricks[trick])barrage(trick,t,now)
  else ({mask:massiveMask,skid:banana,meteor})[trick](t)
  looseMud()
  c.restore()
}


function draw(now) {
  const trick = show.dataset.trick
  // 小数起点下，2048.2 - 438.2 会稍小于 1610。直接比较绝对时间，
  // 正点也将布偶姿势锁定在同一事件，其他帧保持原有的连续插值。
  const exact = tricks[trick]?.events.find(e => now === start + e.hitMs)
  const t = exact?.hit ?? Math.max(0, now - start) / 1000
  const stainClock=now/1000
  mud.setTime(stainClock)
  const a = trick === 'plunger' ? t : 0
  const b = trick === 'balloon' ? t : 0
  for (const [when, effect] of cues[trick]) {
    const atMs = start + when
    if (last < atMs && now >= atMs && now - atMs < 200) sound(effect)
  }
  last = now
  c.lineJoin = c.lineCap = 'round'
  if(modes[trick]){
    grossScene(trick,t,now)
    if(t>=modes[trick])act('idle')
    frame=requestAnimationFrame(draw)
    return
  }
  roof()
  oval(225, 428, 85, 13, '#913d502f', 0)
  const air = ramp(b, 1.12, 1.69) - ramp(b, 2.48, 3.24)
  const up = ramp(b, 1.49, 2.13) - ramp(b, 2.98, 3.36)
  const fly = ramp(b, 2.48, 3.36)
  const x = 797 - 150 * Math.sin(2 * Math.PI * fly)
  const y = 428 - up * (96 + 8 * Math.sin(b * 12))
  oval(x, 429, 120 - 63 * up, 17 - 8 * up, '#913d502f', 0)
  const push = pulse(a, 0, .35) + pulse(b, .1, .56)
  const jump = pulse(b,.34,.98)
  const shoot = a>.31 && a<.69 ? (1-(a-.31)/.38)*.18 :
    b>.39 && b<.9 ? (1-(b-.39)/.51)*.18 : 0
  hero(c, 232 + jump * 15, 428 - jump * 55, 312, 0, {
    dir: 1, throwing:shoot, frame:now*.06, crouch:push, land:pulse(b,.98,1.2),
    grounded: !jump, hit: 0, dash: 0, vx: 0,
  })

  // 马桶塞拔走外套，小一号布偶在里面挥手。外套随后落回来。
  const shrink = pulse(a, .93, 1.26) * .23 - pulse(a, 1.26, 1.52) * .13 +
    pulse(a, 3.45, 3.73) * .26 + pulse(b, 3.36, 3.67) * .33
  const off = ramp(a, 1.46, 1.89) - ramp(a, 3.07, 3.45)
  const wave = off * (1.4 + .31 * Math.sin(a * 20))
  at(x, y, Math.sin(fly * 4 * Math.PI) * .36, () => {
    c.scale(1 + shrink * .57, 1 - shrink)
    dollBody(wave, air)
    stuck(false)
    if (off) at(0, -125, off * .1, () => {
      c.scale(.61, .61)
      dollHead('grin', 0)
    })
    at(a < 3 ? off * 72 : 0, -151 - 386 * off, a < 3 ? off * .36 : 0, () => {
      const surprise = a > .61 && a < 2 || b > .62 && b < 3.36
      dollHead(surprise ? 'surprise' : 'idle', air)
      stuck(true)
      if (a >= .93 && a < 2) at(0, -78, .08 * Math.sin(a * 24), plunger)
    })
  })
  if (a > .32 && a < .93) {
    const p = ramp(a, .35, .93)
    at(353 + 444 * p, 216 - 17 * p - 101 * Math.sin(Math.PI * p), -1.57 * (1 - p), plunger)
  }
  burst(796, 199, ramp(a, .93, 1.27), '#ffed2e')
  burst(796, 293, ramp(a, 1.54, 1.95), '#ffed2e')
  if (a > 1.8 && a < 3.22) label('我还有个小号！', 644, 147, '#fff179')

  // 误吞气球后布偶本身鼓成一颗球，漏气时反冲飞出弧线。
  if (b > .46 && b < 1.32) {
    const p = ramp(b, .46, 1.31)
    const size = ramp(b, .46, .72) - ramp(b, 1.06, 1.32)
    at(388 + 395 * p, 137 + 173 * p - 91 * Math.sin(p * Math.PI), p * 1.4, () => {
      c.scale(size, size)
      balloon()
    })
  }
  burst(778, 297, ramp(b, 1.25, 1.62), '#aafa4f')
  if (b > 1.71 && b < 2.52) label('我成气球了？', 492, 126, '#ccfa81')
  if (b > 2.48 && b < 3.36) {
    at(x, y - 56, 0, () => {
      c.scale(Math.cos(fly * 2 * Math.PI) > 0 ? 1 : -1, 1)
      for (let i = 0; i < 4; i++) {
        const p = (fly * 6 + i * .25) % 1
        oval(53 + p * 115, 10 * Math.sin(p * 12), 24 - p * 14, 16 - p * 11, '#cbfd68', 3)
      }
    })
  }
  if(trick==='idle' && mud.dirty) {
    paintFly(x+27,208,stainClock,3)
    stink(c,x,181,80,stainClock)
  }
  looseMud()
  if(trick==='rinse'){
    rinse(t)
    if(t>=1.05)act('idle')
  }
  if (trick === 'idle') label(show.dataset.name, x, 111)
  if (trick !== 'idle' && t >= 3.8) act('idle')
  frame = requestAnimationFrame(draw)
}
