// 单机恶搞用秒计时，独立于乱斗技能。动作、发射、音效和逐击计数共用发射时刻。
const ramp = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)))
const pulse = (t, a, b) => t <= a || t >= b ? 0 : Math.sin(Math.PI * ramp(t, a, b))
const smooth=(v,a,b)=>{const p=ramp(v,a,b);return p*p*(3-2*p)}
const windowed=(t,a,b,d,e)=>smooth(t,a,b)-smooth(t,d,e)
function wobble(t,n=19) {return t<0?0:Math.sin(t*n)*Math.exp(-5*t)}
const rapidFire=Array.from({length:12},(_,i)=>.48+i*.151+(i===11?.21:0))
const jets=[1.02,1.61,2.32,3.02]
const volley=Array.from({length:5},(_,i)=>.66+i*.27)
const modes={mask:4.25,spray:4.8,skid:4.15,meteor:5.15,rapid:5.05,jetkick:5.4}
const cues = {
  rinse:[[.09,'slosh'],[.43,'drop'],[.69,'drop']],
  rapid:[[.08,'churn'],...rapidFire.flatMap((q,i)=>[[q,'pop'],[q+.30,i===11?'slosh':'hit']]),[2.91,'drop'],[3.3,'squeak'],[3.96,'drop']],
  jetkick:[[.06,'churn'],[.41,'jet'],[.73,'jump'],[1.44,'jet'],[2.12,'jet'],[2.8,'jet'],...jets.flatMap((q,i)=>[[q,'pop'],[q+.32,i===3?'slosh':'splat']]),[3.96,'land'],[4.28,'drop']],
  mask: [[.04,'churn'],[.46,'jet'],[1.02,'slosh'],[1.72,'drop'],[2.14,'squeak'],[2.69,'drop'],[3.3,'drop']],
  spray: [[.21,'churn'], ...volley.map(q=>[q,'pop']), ...volley.map((q,i)=>[q+.41,i===4?'slosh':'splat']),[2.32,'land'],[2.69,'squeak'],[3.33,'drop'],[3.66,'drop']],
  skid: [[.35,'jet'],[.93,'splat'],[1.37,'squeak'],[1.5,'jump'],[2.49,'slosh'],[2.62,'land'],[3.22,'drop']],
  meteor: [[.1,'churn'],[.43,'jet'],[.62,'jump'],[1.47,'ko'],[1.87,'crush'],[2.01,'slosh'],[2.67,'drop'],[3.04,'spawn'],[3.45,'splat'],[3.67,'land'],[4.36,'drop']],
  idle: [],
  plunger: [[.35, 'throw'], [.93, 'splat'], [1.45, 'squeak'], [1.82, 'spawn'], [3.45, 'land']],
  balloon: [[.32, 'dash'], [1.25, 'splat'], [1.5, 'squeak'], [2.48, 'dash'], [2.82, 'dash'], [3.36, 'land']],
}
// 抛物线的末点由命中那一刻布偶的位置算出。每发施加短促冲量，整串结束后才停摆。
const tricks={
  spray:{shots:volley,flight:.41,spots:[[-2,-60,33],[47,-135,28],[-43,-167,33],[5,-184,30],[-9,-123,51]]},
  rapid:{shots:rapidFire,flight:.3,spots:[[-13,-63,20],[49,-148,17],[24,-180,14],[-60,-139,16],[13,-46,21],[-27,-189,16],[32,-104,17],[-45,-117,19],[0,-74,19],[54,-169,17],[-13,-149,17],[9,-132,41]]},
  jetkick:{shots:jets,flight:.32,spots:[[49,-141,24],[-24,-64,30],[-37,-185,28],[2,-124,48]]}
}
function hanging(name,t){
  const {shots,flight}=tricks[name],lastHit=shots.at(-1)+flight
  let angle=0,flail=0
  for(const q of shots){
    const age=t-q-flight
    if(age<0)continue
    const strength=q===shots.at(-1)?.44:name==='rapid'?.18:.29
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
  const {shots,flight,spots}=tricks[name],{x,y,twist,wave}=hanging(name,shots[i]+flight+delay)
  let [u,v]=spots[i]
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
  const {shots,flight,spots}=tricks[name]
  const time=shots[index]
  const pose=airborneLocation(time)
  const [x,y]=name==='spray'?[315,278]:name==='rapid'?[329,217]:[pose.x+27,pose.y]
  const [tx,ty]=contact(name,index)
  const height=name==='rapid'?9:43
  const point=u=>[x+u*(tx-x),y+u*(ty-y)-height*Math.sin(u*Math.PI)]
  return {time,hit:time+flight,point,tx,ty,mark:spots[index]}
}
for(const [name,spec] of Object.entries(tricks)) {
  spec.paths=spec.shots.map((_,i)=>trajectory(name,i))
}
export {cues, tricks, modes, contact, hanging, airborneLocation, rapidFire, ramp, pulse, smooth, windowed, wobble}
