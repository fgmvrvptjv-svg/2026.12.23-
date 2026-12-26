// 单机恶搞用秒计时，独立于乱斗技能。动作、发射、音效和逐击计数共用发射时刻。
const ramp = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)))
const pulse = (t, a, b) => t <= a || t >= b ? 0 : Math.sin(Math.PI * ramp(t, a, b))
const smooth=(v,a,b)=>{const p=ramp(v,a,b);return p*p*(3-2*p)}
const windowed=(t,a,b,d,e)=>smooth(t,a,b)-smooth(t,d,e)
function wobble(t,n=19) {return t<0?0:Math.sin(t*n)*Math.exp(-5*t)}
// 仅把排好的事件写成整数毫秒。浏览器时钟保留原精度，禁止先把当前帧取整。
function volley(shots, flightMs, spots, impactSound) {
  // 发射姿势和弹道插值仍沿用原件的秒数序列，时间表只在初始化时转换一次。
  const events = shots.map((time,i) => {
    const ms = Math.round(time*1000)
    const hitMs = ms + flightMs
    return {
      fireMs: ms, hitMs, time, hit: hitMs/1000, mark: spots[i],
      sound: i === shots.length-1 ? 'slosh' : impactSound,
    }
  })
  return { events, shots, flightMs }
}
const tricks = {
  spray: volley(Array.from({length:5},(_,i)=>.66+i*.27),410,[[-2,-60,33],[47,-135,28],[-43,-167,33],[5,-184,30],[-9,-123,51]],'splat'),
  rapid: volley(Array.from({length:12},(_,i)=>.48+i*.151+(i===11?.21:0)),300,
    [[-13,-63,20],[49,-148,17],[24,-180,14],[-60,-139,16],[13,-46,21],[-27,-189,16],[32,-104,17],[-45,-117,19],[0,-74,19],[54,-169,17],[-13,-149,17],[9,-132,41]],'hit'),
  jetkick: volley([1.02,1.61,2.32,3.02],320,[[49,-141,24],[-24,-64,30],[-37,-185,28],[2,-124,48]],'splat'),
}
const jets = tricks.jetkick.shots
const shotCues = name => tricks[name].events.flatMap(e=>[[e.fireMs,'pop'],[e.hitMs,e.sound]])
const modes={mask:4.25,spray:4.8,skid:4.15,meteor:5.15,rapid:5.05,jetkick:5.4}
const cues = {
  rinse:[[90,'slosh'],[430,'drop'],[690,'drop']],
  rapid:[[80,'churn'],...shotCues('rapid'),[2910,'drop'],[3300,'squeak'],[3960,'drop']],
  jetkick:[[60,'churn'],[410,'jet'],[730,'jump'],[1440,'jet'],[2120,'jet'],[2800,'jet'],
    ...shotCues('jetkick'),[3960,'land'],[4280,'drop']],
  mask:[[40,'churn'],[460,'jet'],[1020,'slosh'],[1720,'drop'],[2140,'squeak'],[2690,'drop'],[3300,'drop']],
  spray:[[210,'churn'],...shotCues('spray'),[2320,'land'],[2690,'squeak'],[3330,'drop'],[3660,'drop']],
  skid:[[350,'jet'],[930,'splat'],[1370,'squeak'],[1500,'jump'],[2490,'slosh'],[2620,'land'],[3220,'drop']],
  meteor:[[100,'churn'],[430,'jet'],[620,'jump'],[1470,'ko'],[1870,'crush'],[2010,'slosh'],
    [2670,'drop'],[3040,'spawn'],[3450,'splat'],[3670,'land'],[4360,'drop']],
  idle: [],
  plunger:[[350,'throw'],[930,'splat'],[1450,'squeak'],[1820,'spawn'],[3450,'land']],
  balloon:[[320,'dash'],[1250,'splat'],[1500,'squeak'],[2480,'dash'],[2820,'dash'],[3360,'land']],
}

// 局部动作仍用秒。摆动、挂点和弹道都引用同一个事件的 hit，不再从当前帧反推是否命中。
function hanging(name,t){
  const {events}=tricks[name],lastHit=events.at(-1).hit
  let angle=0,flail=0
  for(const event of events){
    const age=t-event.hit
    if(age<0)continue
    const strength=event===events.at(-1) ? .44 : name==='rapid' ? .18 : .29
    angle+=strength*Math.sin(age*6.9)*Math.exp(-2.49*age)
    flail+=wobble(age,19)
  }
  const raised=windowed(t,.16,.61,lastHit+1.36,lastHit+1.92)
  const twist=-angle*raised
  const len=445-raised*(49+4*flail)
  return {x:797-len*Math.sin(twist),y:len*Math.cos(twist)-17,twist,raised,
    wave:raised*(.43+.22*Math.cos(9*t)+flail*.98),jolt:flail}
}
function contact(name,i,delay=0){
  const {hit,mark}=tricks[name].events[i]
  const {x,y,twist,wave}=hanging(name,hit+delay)
  let [u,v]=mark
  if(v<=-100) {
    const a=-wave*.07
    ;[u,v]=[u*Math.cos(a)-(v+151)*Math.sin(a),u*Math.sin(a)+(v+151)*Math.cos(a)-151]
  }
  return [x+u*Math.cos(twist)-v*Math.sin(twist),y+u*Math.sin(twist)+v*Math.cos(twist)]
}
function airborneLocation(t){
  const lift=windowed(t,.38,1,3.39,3.98)
  const lunge=windowed(t,.64,2.71,3.18,3.98)
  const kick=jets.reduce((sum,q)=>sum+pulse(t,q-.11,q+.35),0)
  return {x:232+295*lunge+kick*22,y:303-99*lift+7*lift*Math.sin(t*11)-kick*7,kick,lift}
}

// 记录发射瞬间的姿势，后坐和摆动不会把在途弹丸拖走。
function trajectory(name,index) {
  const event=tricks[name].events[index]
  const {time}=event
  const pose=airborneLocation(time)
  const [x,y]=name==='spray'?[315,278]:name==='rapid'?[329,217]:[pose.x+27,pose.y]
  const [tx,ty]=contact(name,index)
  const height=name==='rapid'?9:43
  const point=u=>[x+u*(tx-x),y+u*(ty-y)-height*Math.sin(u*Math.PI)]
  return {...event,point,tx,ty}
}
for(const [name,spec] of Object.entries(tricks)) {
  spec.paths=spec.shots.map((_,i)=>trajectory(name,i))
}
export {cues, tricks, modes, contact, hanging, airborneLocation, ramp, pulse, smooth, windowed, wobble}
