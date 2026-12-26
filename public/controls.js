const el = id => document.getElementById(id);
const stick = el('stick');
const pad = el('pad');
const mapping = {
  KeyA:'left', ArrowLeft:'left', KeyD:'right', ArrowRight:'right',
  KeyS:'down', ArrowDown:'down', KeyW:'jump', ArrowUp:'jump', Space:'jump',
  KeyJ:'fire', KeyK:'skill', KeyL:'dash'
};
const pointers = new Map();
const codes = new Set();
let keys = {}, pending = {}, active = false, notify;
const buttons = {};

function update() {
  const old = keys;
  keys = {};
  for (const code of codes) keys[mapping[code]]=true;
  for (const entry of pointers.values()) Object.assign(keys,entry.keys);
  for (const key in keys) if (!old[key]) pending[key] = true;
  for (const [key,b] of Object.entries(buttons)) b.classList.toggle('held',!!keys[key]);
  if (active) notify(keys);
}

export function readKeys() {
  const next = {...keys,...pending};
  pending = {};
  return next;
}
export function release() {
  pointers.clear(); codes.clear(); pending = {};
  stick.firstElementChild.style.transform='';
  update();
}
export function controls(enabled, callback) {
  release();
  active = enabled; notify = callback;
}
export function cooldown(key,value) {
  const text = value > 0 ? Math.ceil(value)+'s' : '';
  for (const output of [el(key+'Time'),buttons[key].lastElementChild]) {
    if (output.textContent!==text) output.textContent=text;
  }
}

function end(e) {
  const pointer = pointers.get(e.pointerId);
  if (!pointer) return;
  if (pointer.target===stick) stick.firstElementChild.style.transform='';
  pointers.delete(e.pointerId);
  update();
}
function move(e) {
  const pointer = pointers.get(e.pointerId);
  if (!pointer) return;
  const {target} = pointer;
  const r = target.getBoundingClientRect();
  const dx = e.clientX-r.left-r.width/2;
  const dy = e.clientY-r.top-r.height/2;
  if (Math.abs(dx)>r.width/2 || Math.abs(dy)>r.height/2) return end(e);
  if (target!==stick) return;
  const d = Math.max(1,Math.hypot(dx,dy)/(r.width*.27));
  stick.firstElementChild.style.transform='translate('+dx/d+'px,'+dy/d+'px)';
  const next = {};
  if (dx < -8) next.left = true;
  if (dx > 8) next.right = true;
  if (dy > r.height*.21) next.down = true;
  pointer.keys=next;
  update();
}
function bind(target,key) {
  target.addEventListener('pointerdown', e => {
    if (!active || e.button !== 0) return;
    e.preventDefault();
    if (target===stick && [...pointers.values()].some(p=>p.target===stick)) return;
    target.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{target,keys:key?{[key]:true}:{}});
    if (key) update(); else move(e);
  });
  target.addEventListener('pointermove',move);
  for (const name of ['pointerup','pointercancel','lostpointercapture']) target.addEventListener(name,end);
}
bind(stick);
for (const [key,name,style] of [
  ['dash','冲刺','mint'],['skill','连发','coral'],['jump','跳跃',''],['fire','投掷','gold']
]) {
  const b = document.createElement('button');
  b.className=style; b.dataset.key=key;
  b.innerHTML='<svg><use href="#'+key+'"/></svg>'+name+'<b></b>';
  pad.append(b); bind(b,key); buttons[key]=b;
}
for (const name of ['keydown','keyup']) window.addEventListener(name,e=>{
  if (!active || !mapping[e.code]) return;
  e.preventDefault();
  if (e.repeat) return;
  if (name==='keydown') codes.add(e.code); else codes.delete(e.code);
  update();
});
window.addEventListener('blur',release);
window.addEventListener('pagehide',release);
window.addEventListener('orientationchange',release);
document.addEventListener('visibilitychange',release);
document.addEventListener('freeze',release);
document.addEventListener('resume',release);
el('playing').addEventListener('contextmenu', e=>e.preventDefault());
// 混合设备按实际操作切换。某些桌面浏览器也会报告 coarse。
const mode = document.documentElement.classList;
mode.toggle('touch',navigator.maxTouchPoints>0);
window.addEventListener('pointerdown',e=>{
  if (e.pointerType === 'touch') mode.add('touch');
},true);
window.addEventListener('keydown',e=>{
  if (mapping[e.code] && !pointers.size) mode.remove('touch');
});
