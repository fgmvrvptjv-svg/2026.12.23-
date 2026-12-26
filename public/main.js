import { CFG, createGame, step, ranking } from './game.js';
import { colors, paint, motion } from './art.js';
import { controls, release, readKeys, cooldown } from './controls.js';
import { sound, setMute, unlock } from './audio.js';
import { prank } from './prank.js';

const $ = id => document.getElementById(id);
const ctx = $('arena').getContext('2d');
const on = (id, handler) => $(id).addEventListener('click', handler);
const sections = [...document.querySelectorAll('main > section')];
let screen = 'home', muted = false, botCount = 3, toastTimer;
let game, room, socket, self, animation, last, debt, scoreTag, lastStep = 0;
let latestInput = {}, inputSentAt, connectTimer, previous, receivedAt, lastPacket;
let deadline, hiddenAt;

function toast(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => $('toast').hidden=true,3500);
}

function show(id) {
  const inGame = id === 'playing';
  if (screen === 'joke') prank(false);
  if (screen === 'playing') {
    cancelAnimationFrame(animation);
    controls(false);
  }
  screen = id;
  for (const section of sections) section.hidden = section.id !== id;
  $('backBtn').hidden = id === 'home';
  $('cache').hidden = $('help').hidden = id !== 'home';
  $('hud').hidden = !inGame;
  $('toast').hidden = true;
  document.body.classList.toggle('in-game',inGame);
  document.activeElement.blur();
  window.scrollTo(0,0);
  if (id === 'joke') prank(true);
  if (id === 'network') connectionHint();
}

function home() {
  show('home');
  disconnect();
  game = previous = null;
}
on('backBtn',home);
on('exit',home);
on('help',()=>show('guide'));
on('ok',home);
on('prank',()=>show('joke'));
on('solo',()=>show('setup'));
on('online',()=>show('network'));
window.addEventListener('keydown',e=>{
  unlock();
  if (e.key==='Escape' && screen!=='home') home();
});
document.addEventListener('pointerdown',unlock);
document.addEventListener('pointerup',unlock);
document.addEventListener('click',e=>{ if(e.target.closest('button')) sound('click'); });
window.addEventListener('pagehide',()=>{ if (socket) home(); });
$('wechat').hidden = !/MicroMessenger/i.test(navigator.userAgent);
function updateMute() {
  setMute(muted);
  $('mute').setAttribute('aria-label',muted?'开启声音':'静音');
  $('mute').querySelector('use').setAttribute('href',muted?'#silent':'#speaker');
}
try { muted = localStorage.getItem('muted') === '1'; } catch {}
updateMute();
on('mute',()=>{
  muted = !muted;
  updateMute();
  if (!muted) unlock();
  try { localStorage.setItem('muted',muted?'1':'0'); } catch {}
});

// 虚拟键盘改变可视高度时，将输入框和同一行的提交按钮一并滚入视口。
function revealInput() {
  const input = document.activeElement;
  if (input.tagName !== 'INPUT' || !window.visualViewport) return;
  const view = window.visualViewport;
  const group = input.closest('form') || input;
  const bounds = group.getBoundingClientRect();
  const gap = input === $('playerName') ? 75 : 14;
  const bottom = view.height + view.offsetTop;
  if (bounds.bottom+gap>bottom || bounds.top<view.offsetTop)
    window.scrollBy(0, bounds.top-view.offsetTop-Math.max(10,(view.height-bounds.height-gap)/2));
}
window.visualViewport?.addEventListener('resize',revealInput);
document.addEventListener('focusin',()=>setTimeout(revealInput,300));

const rules = CFG.seconds+' 秒一局，击倒得 1 分，倒地后自动复活。时间到按分数排名，同分并列。';
$('rules').textContent = rules;
$('guideRules').textContent = rules+'单机切到后台时暂停，联机继续计时。';
for (let n=1; n<=7; n++) {
  const b=document.createElement('button');
  b.textContent = n;
  b.setAttribute('aria-pressed',n===botCount);
  b.onclick = ()=>{
    botCount=n;
    for(const item of $('bots').children) item.setAttribute('aria-pressed',item===b);
  };
  $('bots').append(b);
}
function single() {
  const names = ['我','辣椒','团子','汽水','青豆','桃子','波波','芥末'];
  const roster = names.slice(0,botCount+1).map((name,color)=>({id:'p'+color,name,color,bot:color>0}));
  self = 'p0';
  game = createGame(roster);
  begin();
}
on('fight',single);
on('again',()=>room ? send({type:'start'}) : single());
on('returnRoom',()=>show('room'));

function begin() {
  show('playing');
  scoreTag = '';
  motion(game);
  latestInput = {};
  previous = null;
  debt = 0;
  last = performance.now();
  deadline = last + game.time*1000;
  hiddenAt = document.hidden ? last : null;
  controls(true,keys=>{
    if (!room) return;
    latestInput=keys;
    sendKeys();
  });
  frame(last);
}
// 单机只在页面隐藏时暂停。恢复时同时平移截止时间和上一帧时间，
// 不把后台的时间算进倒计时或物理补算。联机始终跟随服务器。
document.addEventListener('visibilitychange',()=>{
  if (screen!=='playing' || room) return;
  const now = performance.now();
  if (document.hidden && hiddenAt===null) {
    hiddenAt = now;
    cancelAnimationFrame(animation);
  } else if (!document.hidden && hiddenAt!==null) {
    deadline += now-hiddenAt;
    last += now-hiddenAt;
    hiddenAt = null;
    frame(now);
  }
});
function sendKeys() {
  send({type:'input',keys:latestInput});
  inputSentAt = performance.now();
}
function effects(state) {
  motion(state);
  for (const e of state.events) {
    if (e.id===self || e.type==='ko' || e.type==='hit') sound(e.type);
  }
}

// 联机画面只在服务器给出的两帧间补间，判定与计分始终用最新权威值。
function smooth(now) {
  if (!previous) return game;
  const t = Math.max(0,Math.min(1,(now-receivedAt)/50));
  const tween = (list,prior) => list.map(p=>{
    const q = prior.find(q=>q.id===p.id);
    if (!q || q.respawn || p.respawn || Math.abs(q.x-p.x)>100) return p;
    return {...p,x:q.x+(p.x-q.x)*t,y:q.y+(p.y-q.y)*t};
  });
  return {...game,players:tween(game.players,previous.players),shots:tween(game.shots,previous.shots)};
}

function frame(now) {
  if (screen!=='playing') return;
  if (room) {
    if (now-inputSentAt>200 && Object.keys(latestInput).length) sendKeys();
  } else {
    if (hiddenAt!==null) return;
    now = Math.max(now,last);
    // 只限制单帧要做的物理计算量，前台时间按真实经过的毫秒数计算。
    debt += Math.min(250,Math.min(now,deadline)-last);
    while (debt >= 1000/CFG.hz && !game.done) {
      step(game,{[self]:readKeys()});
      effects(game);
      debt -= 1000/CFG.hz;
    }
    if (now>=deadline) {
      game.time = 0;
      game.done = true;
    }
  }
  last = now;
  if (game.done) return settle();
  const player = game.players.find(p=>p.id===self);
  if (player.grounded && player.vx && !player.dash && now-lastStep>175) {
    sound('step'); lastStep=now;
  }
  paint(ctx,smooth(now),self);
  cooldown('skill',player.skillCd);
  cooldown('dash',player.dashCd);
  const sec=Math.ceil(room ? game.time : (deadline-now)/1000);
  const clock = Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  if ($('timer').textContent!==clock) $('timer').textContent=clock;
  const tag=game.players.map(p=>p.id+':'+p.score).join('/');
  if (tag!==scoreTag) {
    scoreTag=tag;
    $('scores').replaceChildren(...game.players.map(p=>{
      const badge=document.createElement('span');
      if (p.id===self) badge.className='mine';
      badge.title=(p.color+1)+' 号 · '+p.name;
      const marker=dot(p);
      marker.textContent=p.color+1;
      badge.append(marker,(p.id===self?'我 ':'')+p.score);
      return badge;
    }));
  }
  animation=requestAnimationFrame(frame);
}
function dot(p) {
  const i = document.createElement('i');
  i.style.backgroundColor=colors[p.color];
  return i;
}
function row(p,ranked) {
  const line=document.createElement('div');
  line.className=(ranked?'rank-row':'member')+(p.id===self?' mine':'');
  const name = document.createElement('strong');
  name.textContent = p.name+(p.id===self && p.name!=='我'?'（我）':'');
  if (ranked) line.append('第 '+p.rank+' 名 ');
  line.append(dot(p),name);
  if (ranked) line.append(' '+p.score+' 分');
  else if (p.id===room.host) line.append('房主');
  return line;
}
function nextRound() {
  const alone = room && room.roster.length<2;
  const wait = room && room.host!==self;
  $('returnRoom').hidden=!room;
  $('again').disabled=!!(alone || wait);
  $('again').textContent=alone?'等待好友加入':wait?'等待房主再开一局':'再来一局';
}
function settle() {
  show('result');
  const list=ranking(game), mine=list.find(p=>p.id===self);
  const tie=list.filter(p=>p.rank===mine.rank).length>1;
  $('verdict').textContent='你击倒了 '+mine.score+' 次，'+(tie?'并列':'')+'第 '+mine.rank+' 名！';
  $('ranks').replaceChildren(...list.map(p=>row(p,true)));
  nextRound();
}

// 仅发送本机按键。退出、重试时解除旧连接的所有页面回调。
function send(msg) {
  if (socket?.readyState===WebSocket.OPEN) socket.send(JSON.stringify(msg));
}
function disconnect() {
  clearTimeout(connectTimer);
  if (socket) {
    socket.onmessage=socket.onclose=socket.onopen=null;
    socket.close();
  }
  socket=room=null;
  $('create').disabled=$('join').disabled=false;
}
// 网络仍显示连接、但已收不到服务端消息时也允许玩家重新建房。
setInterval(()=>{
  if (room && performance.now()-lastPacket>12500) failed('联机服务长时间未响应，请检查网络后重试。');
},1000);
function connectionHint(message) {
  $('netMsg').textContent=message || (navigator.onLine?'邀请好友输入房间号，2 人就能开局。':'好友联机需要联网，恢复后可重试。');
}
function failed(message) {
  const keepResult = screen==='result' && room;
  disconnect();
  if (keepResult) {
    $('returnRoom').hidden=true;
    $('again').disabled=true;
    $('again').textContent='连接已断开，请返回主页重新联机';
    return toast(message);
  }
  show('network');
  connectionHint(message);
}
window.addEventListener('offline',()=>{
  release();
  if (socket) failed('网络已断开，请联网后重新建房或加入。');
  else if (screen==='network') connectionHint();
});
window.addEventListener('online',()=>{ if (screen==='network') connectionHint(); });

function connect(type) {
  document.activeElement.blur();
  if (!navigator.onLine) return connectionHint();
  const code=$('code').value.trim();
  if (type==='join' && !/^\d{6}$/.test(code)) return connectionHint('请输入 6 位数字房间号。');
  disconnect();
  try {
    const endpoint=$('endpoint').value.trim();
    const url = new URL(endpoint || location.origin);
    if (url.protocol==='https:') url.protocol='wss:';
    if (url.protocol==='http:') url.protocol='ws:';
    if (!['ws:','wss:'].includes(url.protocol) || url.username || url.password) throw Error();
    if (url.pathname==='/') url.pathname='/ws';
    socket=new WebSocket(url);
  } catch {
    return failed('请检查服务地址，HTTPS 页面请使用 wss:// 地址。');
  }
  $('create').disabled=$('join').disabled=true;
  connectionHint('正在连接房间服务…');
  connectTimer=setTimeout(()=>failed('连接超时，请检查网络和联机服务后重试。'),7000);
  socket.onopen=()=>send({type,name:$('playerName').value,code});
  socket.onclose=()=>failed('已断开连接，请检查网络和联机服务后重试。');
  socket.onmessage=e=>{
    lastPacket=performance.now();
    const m=JSON.parse(e.data);
    if (m.type==='error') return room ? toast(m.message) : failed(m.message);
    if (m.type==='notice') return toast(m.message);
    if (m.type==='room') {
      clearTimeout(connectTimer);
      room=m; self=m.id;
      if (m.phase!=='playing') {
        // 更新房主和人数时，留在本机的成绩表不动。补进来的新人直接看房间。
        if (screen==='result') nextRound();
        else if (screen!=='room') show('room');
        $('roomCode').textContent=m.code;
        $('population').textContent=m.roster.length+' / 8 人 · 把房间号告诉好友';
        $('members').replaceChildren(...m.roster.map(p=>row(p,false)));
        const alone=m.roster.length<2;
        $('start').textContent=alone?'等待好友加入':self===m.host?'开始乱斗':'等待房主开局';
        $('start').disabled=alone || self!==m.host;
      }
    }
    if (m.type==='state') {
      previous=game;
      game=m.state;
      receivedAt=performance.now();
      effects(game);
      if (game.done) settle();
      else if (screen!=='playing') begin();
    }
  };
}
on('create',()=>connect('create'));
$('joinForm').onsubmit=e=>{ e.preventDefault(); connect('join'); };
on('start',()=>send({type:'start'}));

function offlineStatus(text,ready=false) {
  $('cache').textContent=text;
  $('cache').classList.toggle('ready',ready);
  $('offlineGuide').textContent=ready?'已缓存。在同一浏览器打开相同地址，断网也能玩两个单机模式。':
    '离线准备需联网使用 HTTPS 或本机 localhost，并允许缓存。首次加载等到「离线可玩」再关页。';
}
async function cacheGame() {
  if (!window.isSecureContext || !navigator.serviceWorker) return offlineStatus('未启用离线缓存');
  const sw=navigator.serviceWorker;
  const check=()=>sw.controller?.postMessage('check');
  sw.addEventListener('controllerchange',check);
  sw.addEventListener('message',e=>{
    if (e.source!==sw.controller || !('offlineReady' in e.data)) return;
    if (e.data.offlineReady) offlineStatus('离线可玩',true);
    else offlineStatus('缓存不完整');
  });
  sw.addEventListener('messageerror',()=>offlineStatus('缓存检查失败'));
  window.addEventListener('pageshow',check);
  offlineStatus('准备离线包…');
  check();
  const reg=await sw.register('/sw.js');
  reg.installing?.addEventListener('statechange',e=>{
    if (e.target.state==='redundant' && !sw.controller) offlineStatus('缓存失败，请刷新');
  });
  await sw.ready;
  check();
}
cacheGame().catch(()=>offlineStatus('未启用离线缓存'));
