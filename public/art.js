import {CFG, PLATFORMS} from './game.js';
import {hero} from './hero.js';
import {pile, goo, blast, dot} from './ooze.js';

const ink = '#192040';
export const colors = ['#ff3f42','#146fff','#ff9b14','#aa4cf6','#04ba79','#ff47b0','#02b9e3','#a1c426'];
const pi = Math.PI;
function shape(c, path, fill, line = 3, stroke = ink) {
  const p = new Path2D(path);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (line) { c.strokeStyle = stroke; c.lineWidth = line; c.stroke(p); }
}
function oval(c, x, y, rx, ry, fill, line = 0) {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,pi*2);
  c.fillStyle = fill; c.fill();
  if (line) { c.lineWidth = line; c.strokeStyle = ink; c.stroke(); }
}
function box(c, x, y, w, h, r, fill, line = 0) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x,y,w,h,r);
  else c.rect(x,y,w,h);
  c.fillStyle = fill; c.fill();
  if (line) { c.strokeStyle = ink; c.lineWidth = line; c.stroke(); }
}

// 只读取游戏快照，拖尾、命中飞溅和短暂污渍均不参与碰撞。
const stains = [], shotsSeen = new Map();
function trackMess(state) {
  const {frame, players, shots, events} = state;
  if (!frame) {
    stains.length = 0;
    shotsSeen.clear();
  }
  const hits = events.filter(e=>e.type==='hit');
  for (const e of hits) stains.push({x:e.x,y:e.y-31,start:frame,id:e.id});
  const live = new Set();
  for (const s of shots) {
    live.add(s.id);
    if (!shotsSeen.has(s.id)) {
      const p = players.find(p=>p.id===s.owner);
      // 联机快照可能在出手数帧后才到。按出手动作已过的帧数衔接管口。
      const age = p?.throwing ? Math.round((.18-p.throwing)*CFG.hz) : 3;
      shotsSeen.set(s.id,{
        start:frame-age, dx:p?p.dir*(p.grounded?21:10):0, dy:p?.grounded?-13:-3
      });
    }
    Object.assign(shotsSeen.get(s.id), {x:s.x,y:s.y,vx:s.vx,vy:s.vy,frame});
  }
  for (const [id,q] of shotsSeen) {
    if (live.has(id)) continue;
    shotsSeen.delete(id);
    // 单机每步取样，联机通常每三步取一次。只在两次取样间找落地点。
    let prevY = q.y;
    for (let i=1; i<=Math.min(frame-q.frame,15); i++) {
      const t=i/CFG.hz, x=q.x+q.vx*t, y=q.y+q.vy*t+CFG.shotGravity*t*t/2;
      const floor=PLATFORMS.find(p=>x>=p.x && x<=p.x+p.w && prevY<=p.y && y>=p.y);
      if (floor) {
        if (!hits.some(e=>Math.abs(e.x-x)<32 && Math.abs(e.y-28-y)<36))
          stains.push({x,y:floor.y,start:frame,floor:true});
        break;
      }
      prevY=y;
    }
  }
  while (stains.length>27 || (stains.length && frame-stains[0].start>CFG.hz*.92)) stains.shift();
}

function paintMess(c,frame,players) {
  for (const g of stains) {
    const t=(frame-g.start)/CFG.hz;
    if (t<0 || t>.92) continue;
    c.save();
    c.globalAlpha=Math.min(1,(.92-t)*4);
    if (g.floor) {
      goo(c,g.x,g.y,36,t,.23);
    } else {
      const p=players.find(p=>p.id===g.id);
      if (p && !p.respawn && t<.56) {
        c.globalAlpha*=Math.min(.94,(.56-t)*5);
        goo(c,p.x,p.y-31,25,t,.89);
      }
    }
    c.restore();
    if (t<.46) blast(c,g.x,g.y,t*2,g.floor?21:29,g.start%13,g.floor,true);
  }
}

function shootArt(c,s,frame,scale) {
  const meta=shotsSeen.get(s.id);
  // 按帧数收回偏移，不靠横向距离。即使竖直发射，三帧后也回到真实弹道。
  const a=meta?Math.max(0,1-(frame-meta.start)/3)**2:0;
  const x=s.x+(meta?.dx||0)*a, y=s.y+(meta?.dy||0)*a;
  const w=Math.max(30,Math.min(42,16/scale)), wobble=Math.sin(frame*.7+s.id);
  c.save();
  c.translate(x,y);
  c.rotate(Math.atan2(s.vy,s.vx));
  c.scale(w/33,w/33);
  if (s.rapid) shape(c,'M-47-2L-22-7 -27-12 2-8 1 11 -19 7 -34 12 -29 5Z','#ffd32b',1.3,'#cb4c0a');
  shape(c,'M-38 0Q-30-4-24-3L-9-7L-8 6Q-15 1-29 2Z','#773711',0);
  dot(c,-22,6+wobble*3,4,3,'#713410');
  dot(c,-41,-4-wobble*3,3,2,'#975413');
  dot(c,-31,8-wobble,2.5,2,'#e89832');
  c.restore();
  pile(c,x,y,w,.2*Math.sin(frame*.28+s.id),1+.055*wobble);
}

// 落地缓冲仅属于表现层。帧序来自物理模拟，不给联机协议增加状态。
const landings = new Map();
export function motion(state) {
  trackMess(state);
  if (!state.frame) landings.clear();
  for (const e of state.events) if (e.type==='land') landings.set(e.id,state.frame);
}
export function pose(p,frame) {
  const age=frame-landings.get(p.id);
  const land=p.grounded && age>=0 && age<10 ? Math.sin(age*Math.PI/10) : 0;
  const spawn=Math.max(0,(p.shield-CFG.shield+.28)/.28);
  return {...p,frame,land,spawn};
}

// 固定平台只画一次，避免每帧在手机上重复构建整张地图。
const stage = document.createElement('canvas');
stage.width = CFG.width; stage.height = CFG.height;
function buildStage(c) {
  c.lineJoin='round';
  c.save();
  c.globalAlpha=.66;
  // 屋顶上空的两串小旗。让人物与投射物始终在最上层。
  for (let side=0;side<2;side++) {
    c.save();
    if (side) { c.translate(1200,0); c.scale(-1,1); }
    shape(c,'M0 12 Q230 125 450 -5',null,3,'#397da9');
    for (let i=0;i<8;i++) {
      const t=.06+i*.117;
      c.save();
      c.translate(460*t-10*t*t,12+226*t-243*t*t);
      c.rotate(Math.atan((226-486*t)/(460-20*t)));
      shape(c,'M-17 0 L17 0 L0 36Z',['#fffde2','#ff6860','#ffe050','#37e6b4'][(i+side)%4],2.7,'#397da9');
      c.restore();
    }
    c.restore();
  }
  c.restore();
  for (const {x,y,w} of PLATFORMS) {
    const floor = !x;
    c.save(); c.translate(x,y);
    if (floor) {
      box(c,0,9,w,53,2,'#3863a1',4);
      for (let i=0;i<w;i+=60) box(c,i+2,30,56,26,4,'#4e82c9',2);
    } else {
      box(c,8,4,w-16,32,10,'#586fc2',4);
      box(c,12,17,w-24,10,4,'#304881');
      for (let i of [22,w-22]) oval(c,i,24,4,4,'#9fd7fc',2);
    }
    box(c,0,0,w,20,7,'#fbb12c',4);
    box(c,3,2,w-6,7,3,'#fff88a');
    for (let i=13;i<w-15;i+=33) {
      shape(c,'M'+i+' 17l9 -8h13l-9 8Z','#ef782f',0);
    }
    c.restore();
  }
}
buildStage(stage.getContext('2d'));

// 画布可能被 object-fit 留白，按有效绘制比例反推字号，小屏用编号代替挤在一起的昵称。
export function badgeLayout(players,id,scale) {
  const font = Math.max(16,12.5/scale);
  const edge = Math.max(2,Math.ceil(.75/scale));
  const small = scale < .72;
  const used = [];
  const living = players.filter(p=>!p.respawn);
  const areas = living.map(p=>({x:p.x-20,y:p.y-64,w:40,h:64}));
  const overlaps=(a,b)=>a.x < b.x+b.w+2 && a.x+a.w+2 > b.x && a.y < b.y+b.h+2 && a.y+a.h+2 > b.y;
  for (const p of living.sort((a,b)=>Number(b.id===id)-Number(a.id===id))) {
    const mine = p.id===id;
    const label = (mine?'我 ':'')+(p.color+1)+(mine||small?'':' '+Array.from(p.name).slice(0,3).join(''));
    const w=Math.ceil(font*(mine?2.6:small?1.95:4.5)), h=Math.ceil(font*1.65);
    let best, cost=Infinity;
    // 优先紧挨头顶，扎堆时向两侧或上一行错开，移开后的标记用引线指回角色。
    for (const row of [0,-1,1,-2,2]) {
      for (const col of [0,1,-1,2,-2,3,-3]) {
        const x=Math.max(edge,Math.min(CFG.width-w-edge,p.x-w/2+col*(w+4)));
        const y=Math.max(edge,Math.min(CFG.height-h-edge,p.y-67-h+row*(h+4)));
        const block={x,y,w,h};
        const loss = used.some(b=>overlaps(block,b)) ? 10000 : 0;
        const penalty = areas.some(a=>overlaps(a,block)) ? 1000 : 0;
        const score=loss+penalty+Math.abs(col)*12+Math.abs(row)*18+(row>0?20:0);
        if (score<cost) {
          cost=score;
          best={...block,label,font,p,mine};
        }
        if (!cost) break;
      }
      if (!cost) break;
    }
    used.push(best);
  }
  return used;
}

// 本人的倒计时优先显示在上方正中。给字形、文字描边和牌边留足空间，
// 扎堆时从中间向两侧、再向下一行找空位，不挪玩家的编号和血条。
function respawnPrompt(c,me,scale,layout,leaders) {
  const text='复活 '+Math.ceil(me.respawn);
  c.save();
  c.font='900 '+Math.max(22,12/scale)+'px "Microsoft YaHei",sans-serif';
  c.textAlign='center'; c.lineJoin='round';
  c.strokeStyle=ink; c.lineWidth=3/scale; c.fillStyle='#ffee38';
  const m=c.measureText(text);
  const pad=Math.ceil(3/scale)+2;
  const w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight+2*pad;
  const h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent+2*pad;
  const zones=[...layout];
  for (const {p} of layout) zones.push({x:p.x-27,y:p.y-67,w:54,h:70});
  for (const [x,y,u,v] of leaders) {
    zones.push({x:Math.min(x,u),y:Math.min(y,v),w:Math.abs(x-u),h:Math.abs(y-v)});
  }
  let left=(CFG.width-w)/2, top=0;
  search: for (let y=0;y+h<=CFG.height;y+=h) {
    for (let i=0;i<CFG.width/w;i++) {
      const x=left+(i%2?-1:1)*Math.ceil(i/2)*w;
      if (x<0 || x+w>CFG.width) continue;
      if (zones.some(b=>x<b.x+b.w && x+w>b.x && y<b.y+b.h && y+h>b.y)) continue;
      left=x; top=y;
      break search;
    }
  }
  const x=left+pad+m.actualBoundingBoxLeft, y=top+pad+m.actualBoundingBoxAscent;
  c.strokeText(text,x,y); c.fillText(text,x,y);
  c.restore();
}

function badges(c,players,id) {
  const scale=Math.min(c.canvas.clientWidth/CFG.width,c.canvas.clientHeight/CFG.height) || 1;
  const layout=badgeLayout(players,id,scale);
  const leaders=[];
  for (const {x,y,w,h,p} of layout) {
    if (Math.abs(x+w/2-p.x)>w*.45 || Math.abs(y+h-p.y+67)>5) {
      leaders.push([x+w/2,y+h/2,p.x,p.y-60]);
    }
  }
  const me=players.find(p=>p.id===id);
  if (me?.respawn && CFG.respawn-me.respawn>=.6) respawnPrompt(c,me,scale,layout,leaders);
  c.save();
  for (const [x,y,u,v] of leaders) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(u,v);
    c.lineWidth=1.3/scale; c.strokeStyle=ink; c.stroke();
  }
  for (const {x,y,w,h,font,label,mine,p} of layout) {
    box(c,x,y,w,h,font*.36,mine?'#ffed44':'#fff',1.5/scale);
    c.fillStyle=ink; c.textAlign='center'; c.textBaseline='middle';
    c.font='900 '+font+'px "Microsoft YaHei",sans-serif';
    c.fillText(label,x+w/2,y+font*.65,w-font*.27);
    box(c,x+font*.1,y+h-font*.42,w-font*.2,font*.38,font*.2,ink);
    box(c,x+font*.16,y+h-font*.36,(w-font*.32)*p.hp/CFG.hp,font*.26,font*.13,colors[p.color]);
  }
  c.restore();
}

function fighter(c,p,mine,frame) {
  const color=colors[p.color];
  c.save();
  if (p.respawn) {
    const age=CFG.respawn-p.respawn;
    if (age<.6) {
      c.translate(p.x,p.y-25);
      c.save();
      c.translate(-p.dir*age*20,-50*Math.sin(age*Math.PI/.6));
      c.rotate(-p.dir*age*5);
      hero(c,0,25,62,p.color,{ko:true,dir:p.dir,frame});
      c.restore();
      const scale=Math.min(c.canvas.clientWidth/CFG.width,c.canvas.clientHeight/CFG.height)||1;
      c.font='900 '+Math.max(22,12/scale)+'px "Microsoft YaHei",sans-serif';
      c.textAlign='center'; c.strokeStyle=ink; c.lineWidth=3/scale; c.fillStyle='#ffee38';
      const offset=mine?Math.max(-p.x+60,Math.min(1140-p.x,0)):0;
      c.strokeText('KO!',offset,14); c.fillText('KO!',offset,14);
    }
    c.restore(); return;
  }
  const platform=PLATFORMS.filter(q=>q.y>=p.y && p.x>=q.x && p.x<=q.x+q.w).sort((a,b)=>a.y-b.y)[0];
  if (platform) oval(c,p.x,platform.y-1,21,4,mine?'#ffea2e':'#1920404a',mine?1.5:0);
  if (p.dash) for (let i=1;i<=4;i++) oval(c,p.x-p.dir*i*18,p.y-21-(i%2)*5,18-i,15-i,'#dcff7a',2);
  if (p.shield) oval(c,p.x,p.y-32,34,37,'#faffff98',1.5);
  hero(c,p.x,p.y,64,p.color,pose(p,frame));
  if (p.throwing>.10) {
    c.save();
    c.translate(p.x,p.y); c.scale(p.dir,1);
    c.translate(p.grounded?22:34,p.grounded?-44:-52);
    shape(c,'M0 0L9 -8 7 -2 15 0 6 3 8 8Z',p.skillCd>CFG.skillCd-.6?'#ffbe27':'#fff',1.5);
    c.restore();
  }
  if (p.hit) {
    c.translate(p.x-p.dir*14,p.y-34);
    shape(c,'M0-16 5-5 17-8 10 2 16 11 4 8 0 17 -4 7 -14 11 -8-1 -15-8 -4-5Z','#fff333',2,color);
  }
  c.restore();
}

export function paint(c,state,id) {
  c.clearRect(0,0,CFG.width,CFG.height);
  c.drawImage(stage,0,0);
  const actors = state.players.filter(p=>p.id!==id);
  const me=state.players.find(p=>p.id===id);
  if (me) actors.push(me);
  for (const p of actors) fighter(c,p,p===me,state.frame);
  paintMess(c,state.frame,actors);
  const scale=Math.min(c.canvas.clientWidth/CFG.width,c.canvas.clientHeight/CFG.height)||1;
  for (const s of state.shots) shootArt(c,s,state.frame,scale);
  badges(c,actors,id);
}
