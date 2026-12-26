// 手绘卷尖、油光、黏液和飞溅。小图缓存供乱斗多发投射物共用。
const edge='#331a11',paths=new Map();
function fill(c,d,color,line=0,outline=edge){
  let path=paths.get(d);
  if (!path) {path=new Path2D(d);paths.set(d,path)}
  if(color){c.fillStyle=color;c.fill(path)}
  if(line){c.strokeStyle=outline;c.lineWidth=line;c.stroke(path)}
}
export function dot(c,x,y,w,h,color,angle=0) {
  c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fillStyle=color;c.fill()
}
function swirl(c){
  c.lineJoin=c.lineCap='round'
  fill(c,'M-32 44C-56 43-57 20-36 10Q-43-4-22-13C-27-31 7-22-6-50Q23-47 24-19Q39-13 34 5Q48 10 41 21C59 35 41 47 18 44Q0 48-32 44Z','#a45724',5)
  fill(c,'M-45 32Q-11 39 11 26L39 19Q46 10 27 6Q35-5 21-16L11-36Q7-41-1-44Q19-16 -24-9Q-3-6 14-13C20 4-7 11-37 12Q-23 19 1 15C35 7 11 28-45 32Z','#713014')
  fill(c,'M-46 33Q-23 44 24 27L39 21C56 35 34 44 18 42Q-32 50-46 33Z','#53230e')
  fill(c,'M-38 10Q-17 17 7 8M-23-12Q-6-10 7-17M22-18L17-17M33 5L25 6M40 21L33 23',null,3.5,'#53230e')
  fill(c,'M-15-20Q-7-21-3-27M-28 2L-20-1M-41 25L-36 21',null,5,'#ffbe62')
  dot(c,-29,31,4.7,3,'#f1a742',.2);dot(c,33,15,3,4,'#ffc53d',.65)
  fill(c,'M-34 11Q-12 20 13 7Q26 2 31 7M-24 30Q3 31 26 19',null,4,'#64290f')
  fill(c,'M-27 19Q-12 24 6 16M10-28Q20-21 15-12',null,3.2,'#d78939')
  dot(c,14,15,3.6,2.5,'#ffca54',-.5);dot(c,-20,39,4,1.6,'#38190d');dot(c,19,-6,3,2,'#5f290d')
}
const stamp=document.createElement('canvas');stamp.width=stamp.height=128;
const pen=stamp.getContext('2d');pen.translate(64,64);pen.scale(1.18,1.18);swirl(pen)
export function pile(c,x,y,w,tilt=0,aspect=1){
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(w/100,w/100*aspect)
  if(w<64)c.drawImage(stamp,-54,-54,108,108)
  else swirl(c)
  c.restore()
}
export function drip(c,x,y,r,h){
  if(h<1)return
  c.save();c.translate(x,y)
  c.beginPath();c.moveTo(-r,0);c.bezierCurveTo(.1*r,h*.45,-.84*r,.83*h,-.82*r,h)
  c.bezierCurveTo(-.9*r,h+1.37*r,r,h+1.44*r,.86*r,h)
  c.bezierCurveTo(.82*r,.78*h,0,h*.54,r,0)
  c.strokeStyle=edge;c.lineWidth=Math.max(.6,r*.27);c.stroke();c.fillStyle='#814016';c.fill()
  dot(c,-r*.3,h,.22*r,Math.min(.39*r,h),'#ffb655',.28);c.restore()
}
export function stink(c,x,y,w,t){
  c.save();c.translate(x,y);c.scale(w/100,w/100)
  for(let i=0;i<3;i++){
    const p=(t*.96+i*.31)%1
    c.save();c.translate(-32+i*31+Math.sin(6*t+i)*5,-p*45);c.globalAlpha*=Math.sin(p*Math.PI)
    c.scale(.9,1.16);c.lineCap='round'
    const d='M0 0C15-10-10-16 3-25'
    fill(c,d,null,9,'#649329');fill(c,d,null,4.8,'#d2ff54');c.restore()
  }
  c.restore()
}
// 泥点按抛物线飞出，先拉长再收成小滴。地面粒子只向上射。
export function blast(c,x,y,t,size,seed=0,onFloor=false,small=false) {
  if(t<0||t>.94)return
  c.save();c.translate(x,y);c.scale(size/100,size/100)
  const n=small?10:32, hue=['#884216','#6a3410','#b55e24','#5e2d13','#ffce49']
  for(let i=0;i<n;i++){
    let a=(seed+i*2.4), speed=95+((i*71+seed*23)%153)
    const dx=Math.cos(a)*speed,dy=(onFloor?-Math.abs(Math.sin(a)):Math.sin(a))*speed-65
    const p=t/(.52+(i%6)*.075)
    if(p>=1)continue
    const u=1-(1-p)**1.8,X=dx*u,Y=dy*u+210*p*p
    const floor=onFloor?0:small?999:(437-y)*100/size
    const thick=((i%5===4?5:7)+i%7)*(1-.6*p)
    c.globalAlpha=Math.max(0,1-p**3)
    if(Y>floor){dot(c,X,floor,thick*2.4,thick*.5,hue[i%5]);continue}
    const spin=Math.atan2(dy+300*p,dx)
    const long=thick*(1+2.35*(1-p)**2)
    dot(c,X,Y,long+1.5,thick+1.5,edge,spin)
    dot(c,X,Y,long,thick,hue[i%5],spin)
    if(!small)dot(c,X-thick*.2,Y-thick*.56,thick*.5,thick*.21,'#ffcf79',-.38)
  }
  c.restore()
}
export function goo(c,x,y,width,t,stretch=1){
  if(t<0)return
  c.save();c.translate(x,y)
  const k=width/100*(1+.22*Math.sin(Math.min(t/.24,1)*Math.PI))
  c.scale(k,k*stretch);c.lineJoin='round'
  for(const [i,xx] of [-36,-7,15,32].entries()) {
    const fall=Math.min(1,Math.max(0,t*.91-i*.1))
    drip(c,xx,14,4.3+i%2*1.5,fall*(19+8*(i%3)+Math.sin(i+t*4)*1.5))
  }
  fill(c,'M-42-7C-60-27-43-29-30-23C-21-20-29-39-16-39C-7-40-4-22 6-31C19-44 22-21 30-21C41-21 50-35 55-23C60-10 36-6 46 2C59 11 55 26 40 22Q30 20 22 27Q14 34 5 24Q2 21-7 26Q-18 31-22 24C-31 19-39 31-49 22Q-59 13-43 4Q-37 0-42-7Z','#6a300e',2.9)
  fill(c,'M-37-8Q-46-24-30-19C-5-10-23-46-11-29Q-5-16 9-25Q15-32 23-19Q30-9 43-19Q29-3 36 6C38 20 11 9-1 16Q-15 22-22 14Q-30 9-43 15Q-31 5-37-8Z','#984d19')
  fill(c,'M-31-9L-23-11M-12-25L-10-22M26-3L30-6M-18 9L-14 10',null,3.6,'#fec16c')
  dot(c,11,-13,3.8,3,'#f5c448',.3);dot(c,28,13,2,2,'#ffc648')
  c.restore()
}
