import {CFG, PLATFORMS} from './game.js';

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

export function hero(c,x,y,size,color=0,p={}) {
  const suit = colors[color], cycle = performance.now()/83;
  const running = p.grounded && p.vx, foot = running ? Math.sin(cycle)*8 : 0;
  c.save();
  c.translate(x,y); c.scale((p.dir || 1)*size/60,size/60);
  c.lineJoin = c.lineCap = 'round';
  if (p.hit) c.rotate(-.28);
  else if (p.dash) c.rotate(.4);
  else if (running) c.rotate(.09);
  // 披风、两只靴子、胸章和手套
  const flap = -10 + (running ? -9 : 0) + Math.sin(cycle*.6)*4;
  shape(c,'M-8-27 Q-28-29 -36 '+flap+' Q-26 '+(flap-4)+' -7-9Z',suit);
  for (const side of [-1,1]) {
    const raised = p.grounded ? Math.max(0,-side*foot*.55) : side === 1 ? 8 : 1;
    oval(c,side*(7+foot),-4-raised,7,4.7,suit,2.6);
  }
  c.translate(0,running ? -Math.abs(foot)*.28 : 0);
  box(c,-12,-28,24,21,8,'#2370ee',3);
  shape(c,'M-4-24H7L1-19H6L-4-10 -2-17H-6Z','#ffe337',1.4);
  oval(c,-14,-16+foot*.48,6,6,suit,2.5);
  if (p.throwing) box(c,7,-25,19,8,4,'#307aff',2.5);
  oval(c,p.throwing ? 25 : 15,p.throwing ? -24 : -16-foot*.5,6,6,suit,2.5);
  // 三层旋涡头盔
  c.translate(p.hit ? -3 : 0,-25);
  shape(c,'M-18-20Q-20-28-9-29Q1-30-2-36Q10-35 12-28Q21-26 19-19C32-6 17 2 1 2Q-30 1-18-20Z','#a74621');
  shape(c,'M-19-17Q-16-21-16-23Q-16-27-8-27Q2-29 1-33Q10-31 10-26Q20-24 17-17Z','#e98731',0);
  shape(c,'M-16-19Q-5-16 7-21M-8-28Q-1-25 8-28',null,2,'#753323');
  shape(c,'M-20-14Q-16-21 2-16Q19-20 22-15Q24-4 5-6Q-20-3-20-14Z',ink,1);
  if (p.hit || p.ko) {
    shape(c,'M-11-14L-5-8M-5-14L-11-8M9-14L15-8M9-8L15-14',null,2,'white');
    oval(c,3,-3,4,3,ink);
  } else {
    shape(c,'M-13-15L0-12Q-11-4-13-15M6-12L18-15Q16-4 6-12M-5-5H12Q3 3-5-5','white',.8);
  }
  c.restore();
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
        const x=Math.max(2,Math.min(CFG.width-w-2,p.x-w/2+col*(w+4)));
        const y=Math.max(2,Math.min(CFG.height-h-2,p.y-67-h+row*(h+4)));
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

function badges(c,players,id) {
  const scale=Math.min(c.canvas.clientWidth/CFG.width,c.canvas.clientHeight/CFG.height) || 1;
  const layout=badgeLayout(players,id,scale);
  c.save();
  for (const {x,y,w,h,p} of layout) {
    if (Math.abs(x+w/2-p.x)>w*.45 || Math.abs(y+h-p.y+67)>5) {
      c.beginPath(); c.moveTo(x+w/2,y+h/2); c.lineTo(p.x,p.y-60);
      c.lineWidth=1.3/scale; c.strokeStyle=ink; c.stroke();
    }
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

function fighter(c,p,mine) {
  const color = colors[p.color];
  c.save();
  if (p.respawn) {
    const age = CFG.respawn-p.respawn;
    if (mine || age < .55) {
      c.translate(p.x,p.y-25);
      if (age<.55) {
        c.save(); c.translate(0,-50*Math.sin(age*5.7)); c.rotate(age*9);
        hero(c,0,25,53,p.color,{ko:true}); c.restore();
      }
      c.font='1000 23px "Microsoft YaHei",sans-serif';c.textAlign='center';
      c.strokeStyle=ink; c.lineWidth=6;c.fillStyle='#ffee38';
      const t=mine?'复活 '+Math.ceil(p.respawn):'KO!';
      const offset=mine?Math.max(-p.x+40,Math.min(1160-p.x,0)):0;
      c.strokeText(t,offset,-20);c.fillText(t,offset,-20);
    }
    c.restore();return;
  }
  const platform = PLATFORMS.filter(q=>q.y>=p.y && p.x>=q.x && p.x<=q.x+q.w).sort((a,b)=>a.y-b.y)[0];
  if (platform) oval(c,p.x,platform.y-1,27,5,mine?'#ffea2e':'#1920404a',mine?2:0);
  if (p.dash) for (let i=1;i<=4;i++) oval(c,p.x-p.dir*i*19,p.y-21-(i%2)*5,19-i,16-i,'#dcff7a',2);
  if (p.shield) oval(c,p.x,p.y-31,39,39,'#faffff9c',2);
  hero(c,p.x,p.y,60,p.color,p);
  if (p.hit) {
    c.translate(p.x+20,p.y-42);
    shape(c,'M0-21 6-6 20-10 12 3 22 12 6 10 0 24 -5 8 -19 13 -10-1 -19-10 -6-6Z','#fff333',2.5,color);
  }
  c.restore();
}

export function paint(c,state,id) {
  c.clearRect(0,0,CFG.width,CFG.height);
  c.drawImage(stage,0,0);
  const actors = state.players.filter(p=>p.id!==id);
  const me=state.players.find(p=>p.id===id);
  if (me) actors.push(me);
  for (const p of actors) fighter(c,p,p===me);
  for (const s of state.shots) {
    c.save(); c.translate(s.x,s.y);c.rotate(Math.atan2(s.vy,s.vx));
    shape(c,'M-36 0L0-8V8Z',s.rapid?'#ff8e13':'#fff9',0);
    oval(c,0,0,10,10,s.rapid?'#fb7426':'#a34b20',3);
    oval(c,-1,-4,5,2,'#ffd975'); c.restore();
  }
  badges(c,actors,id);
}
