// 两个定格的轮廓按参考图原坐标分别绘制。以髋部为根节点，屈膝和踏步时脚底独立定位。
// 首页 SVG 也从这里的站姿生成（node tools/hero-svg.js），运行时无需参考 PNG。
const red = '#fa0505', skin = '#ffc59a', hose = '#5bf4fa', line = '#090608';
const clamp = n => Math.max(0, Math.min(1,n));
const pulse = t => Math.sin(clamp(t)*Math.PI);

// 双脚站定时保留原稿的非对称鞋面和膝弯。
function restingLegs(draw) {
  draw('M493 505 Q532 539 496 660 C540 700 535 759 559 791 Q588 835 549 836 L496 843 C464 845 472 817 493 812 Q528 803 518 790 L452 683 Q445 670 445 625 L456 519',red);
  draw('M423 508 C402 550 361 648 358 679 Q357 691 367 709 Q418 799 412 819 C401 829 355 831 356 848 Q357 864 403 860 L451 857 Q479 855 456 819 C438 790 449 742 421 690 Q414 683 445 622 L478 522',red);
}

// 由髋与踝反算膝关节。两节腿在同一圆形膝盖处相接，弯得再深也不会翻折轮廓。
function movingLeg(c, lift, stride, tuck, side, scale) {
  const hip=[460+side*17,530+lift];
  const ankle=[481+(54+stride)*side,812-tuck];
  const dx=ankle[0]-hip[0], dy=ankle[1]-hip[1];
  const distance=Math.hypot(dx,dy);
  const bend=Math.sqrt(Math.max(0,150*150-distance*distance/4))/distance;
  const knee=[hip[0]+dx/2-dy*bend,hip[1]+dy/2+dx*bend];
  function segment(a,b,r,s) {
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const nx=Math.sin(angle),ny=-Math.cos(angle);
    c.beginPath();
    c.moveTo(a[0]+nx*r,a[1]+ny*r);
    c.lineTo(b[0]+nx*s,b[1]+ny*s);
    c.lineTo(b[0]-nx*s,b[1]-ny*s);
    c.lineTo(a[0]-nx*r,a[1]-ny*r);
    c.fill();
    for (const [point,radius] of [[a,r],[b,s]]) {
      c.beginPath();c.arc(...point,radius,0,Math.PI*2);c.fill();
    }
  }
  const edge=Math.max(6,.78/scale);
  for (const extra of [edge,0]) {
    c.fillStyle=extra ? line : red;
    segment(hip,knee,36+extra,27+extra);
    segment(knee,ankle,27+extra,19+extra);
    c.save();c.translate(...ankle);
    const shoe=new Path2D('M-18-4 Q-16 7-44 11 C-88 18-83 48-47 45 L17 42 Q43 40 19-3Z');
    if (extra) { c.lineWidth=2*extra; c.strokeStyle=line; c.stroke(shoe); }
    c.fill(shoe);c.restore();
  }
}

// 侧身朝左。管口、握管手、手肘和接头随同一次后坐发力。
export function standing(draw,{recoil=0,blink=0,reach=0,lean=0}={}) {
  const r=recoil*28-reach*21, up=-recoil*32-reach*12, elbow=r*.65;
  const arc=lean*60+r;
  draw('M545 278 C'+(671+arc)+' 299 '+(680+arc)+' 559 574 588 Q558 593 496 576 L501 547 Q556 558 568 558 C'+(635+arc)+' 521 '+(644+arc)+' 364 538 315Z',hose);
  draw('M524 279 Q559 268 565 282 C579 308 571 340 537 329Z',hose);
  draw('M476 529 Q517 519 511 549 Q499 567 511 578 Q508 598 477 585Z',hose);
  draw('M518 311 Q560 306 572 404 Q576 419 563 434 L521 501 L498 483 L533 412 L506 360Z',red);
  // 灰管连接到背后，底边与手指接触。
  const x=206+r, y=309+up;
  draw('M'+x+' '+(y-18)+' Q315 '+(279+up*.6)+' 440 284 L440 314 L'+x+' '+(y+19)+' Q'+(x-10)+' '+y+' '+x+' '+(y-18)+'Z','#a7a6a6');
  draw('M418 285 Q425 298 418 314',null,5);
  draw('M'+x+' '+(y-17)+' c-7 4 -7 31 0 34 c9 2 9 -34 0 -34Z','#555556',5);
  draw('M'+(284+r)+' '+(336+up)+' q-6 -18 23 -10 c-10 -20 29 -28 31 -6 l-5 21Z',skin);
  // 方下巴、平嘴、一个眼孔，头套和上衣共用连续的外轮廓。
  draw('M421 167 C408 214 393 258 416 268 Q433 274 458 264 L474 161Z',skin);
  draw('M414 205 L445 206',null);
  draw('M423 511 Q409 467 430 402 Q408 446 391 466 Q385 476 371 466 Q316 437 297 356 L'+
    (284+r)+' '+(336+up)+' L'+(334+r)+' '+(335+up)+' Q'+(345+elbow)+' '+(386+up*.65)+' '+(375+elbow)+' '+(407+up*.48)+
    ' Q397 346 418 304 Q428 286 457 279 L455 265 Q464 247 462 175 L404 177 C398 120 423 46 469 47 C504 48 536 101 519 180 Q508 238 509 255 C541 255 554 293 549 329 Q539 365 524 382 Q492 446 502 481',red);
  // 跨髋的连体衣，保留颈口和胳膊内侧黑线。
  draw('M428 448 L495 445 L498 484 L485 504 L478 529 L443 582 L409 549 L425 510Z',red,0);
  draw('M430 402 L457 355 M524 382 L538 340 M509 254 L509 261 M456 279 L461 277',null);
  draw('M499 482 L520 498 Q523 541 496 531 Q461 523 481 497Z',skin);
  draw('M480 500 Q480 519 494 505',null);
  draw('M434 617 C425 588 443 522 466 521 C494 518 503 594 478 618 Q457 633 434 617Z',skin);
  if (blink>.6) draw('M427 114 L454 110',null,8);
  else draw('M428 128 C421 115 435 83 453 90 C472 97 458 127 438 131 Q431 132 428 128Z','#fff',6);
}

// 背身扭转朝右，蹬起的腿、向下伸出的腿、握拳和尖角衣褶分别收放。
export function airborne(draw, extension=1, kick=1) {
  const arm=(1-extension)*80, knee=(1-kick)*70;
  draw('M1155 331 Q1083 288 1047 231 Q1015 194 986 205 Q940 220 '+(900+knee)+' '+(219+knee)+
    ' L'+(875+knee)+' '+(152+knee)+' c-9 -27 -32 -14 -30 17 l20 77 q2 16 22 15 Q948 '+(271+knee)+' 997 272 L1115 415Z',red);
  draw('M1138 432 Q1196 522 1258 596 Q1287 629 1290 655 L1324 759 Q1317 795 1367 808 L1400 819 C1426 822 1406 788 1383 767 Q1354 742 1352 721 L1333 614 Q1308 516 1259 444 Q1292 374 1322 342 Q1359 311 1384 272 C1415 229 1521 196 '+(1596-arm)+' '+(175+arm*.66)+
    ' c4 27 21 27 41 4 q6 -7 25 -13 c30 -12 15 -32 -8 -29 Q1533 145 1494 155 Q1430 177 1357 206 C1400 145 1387 114 1351 108 Q1301 104 1286 153 Q1268 209 1240 229 Q1214 225 1185 237 Q1164 233 1149 263Z',red);
  draw('M1347 211 L1358 205 M1240 229 L1217 250',null);
  draw('M1155 326 Q1130 289 1153 257 C1130 202 1169 216 1184 235 L1188 254 Q1216 263 1235 277 C1263 299 1238 345 1230 408Z',red);
  draw('M1108 404 C1100 390 1120 329 1144 322 Q1175 314 1207 373 Q1235 397 1229 416 Q1228 488 1204 489 Q1165 493 1139 437 Q1116 422 1108 404Z',skin);
  draw('M1139 437 L1164 388',null);
}

function artist(c,scale) {
  return (d,fill,width=6)=>{
    const path=new Path2D(d);
    if (fill) { c.fillStyle=fill; c.fill(path); }
    if (width) {
      c.lineWidth=Math.max(width,.8/scale);
      c.strokeStyle=line;
      c.stroke(path);
    }
  };
}

export function idle(draw) {
  restingLegs(draw);
  standing(draw);
}

// x、y 为物理脚底中心。动画只读模拟快照，左右两端按相同帧号画动作。
export function hero(c,x,y,size,color,p={}) {
  const scale=size/816, dir=p.dir||1;
  const beat=(p.frame||0)/60, running=p.grounded && !!p.vx;
  const phase=beat*14, step=running?Math.sin(phase):0;
  const air=p.grounded===false && !p.ko;
  const power=p.throwing>0?clamp((.18-p.throwing)/.18):0;
  const shot=!!p.throwing;
  const hit=clamp((p.hit||0)/.17);
  const wind=clamp((p.dash||0)*10);
  const squat=clamp(p.land||0)+clamp(p.crouch||0);
  const spawn=clamp(p.spawn||0);
  const draw=artist(c,scale);
  c.save();
  c.lineJoin=c.lineCap='round';
  c.translate(x,y); c.scale(dir*scale,scale);
  if (air && shot) {
    // 先折膝，出手时完全伸展，收势再回到侧身落地。
    const ease=clamp(Math.min(power*4,(1-power)*3.5));
    c.translate(0,-360); c.rotate((1-ease)*.28);
    c.translate(-1250,-462);
    airborne(draw,ease,.4+.6*ease);
  } else {
    c.scale(-1,1);
    c.translate(-460,-860);
    const bob=running?Math.abs(Math.cos(phase))*23:6*Math.sin(beat*3);
    const lift=bob+76*squat+43*wind+105*spawn+(p.ko?92:0);
    const stride=wind?114:air?80:step*119;
    const swing=running && !wind ? 110*Math.cos(phase) : 0;
    if (air || running || wind || squat || spawn || p.ko) {
      movingLeg(c,lift,stride,air?44:Math.max(0,-swing),1,scale);
      movingLeg(c,lift,stride,air?135:Math.max(0,swing),-1,scale);
    } else restingLegs(draw);
    const recoil=shot?pulse(power):0;
    const lean=wind*.48+(running ? .18 : 0)+squat*.22-hit*.41-recoil*.14+(air ? .15 : 0)+(p.ko ? .65 : 0);
    c.translate(460,509+lift);
    c.rotate(-lean);
    c.translate(-460,-509);
    standing(draw,{recoil,blink:hit || (p.ko?1:0),reach:step*.65,lean});
  }
  c.restore();
}
