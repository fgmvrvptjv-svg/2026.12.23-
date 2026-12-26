import { hero } from './hero.js'
import { sound } from './audio.js'

const show = document.querySelector('#show')
const nickname = document.querySelector('#nickname')
const c = show.getContext('2d')
const ink = '#192040'
const city = new Image()
city.src = '/city.svg'
const key = 'game001.doll'
const cues = {
  idle: [],
  plunger: [[.35, 'throw'], [.93, 'splat'], [1.45, 'squeak'], [1.82, 'spawn'], [3.45, 'land']],
  balloon: [[.32, 'dash'], [1.25, 'splat'], [1.5, 'squeak'], [2.48, 'dash'], [2.82, 'dash'], [3.36, 'land']],
}
let frame, start, last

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

function act(trick) {
  show.dataset.trick = trick
  start = performance.now()
  last = 0
}

document.querySelector('#trick1').onclick = () => act('plunger')
document.querySelector('#trick2').onclick = () => act('balloon')
document.querySelector('#reset').onclick = () => {
  act('idle')
  nameDoll('')
  try { localStorage.removeItem(key) } catch { /* 本页已重置 */ }
  sound('click')
}

export function prank(enabled) {
  cancelAnimationFrame(frame)
  act('idle')
  if (enabled) draw(start)
}

// 所有局部道具以自身中心或脚底为原点，演出进度按秒计算。
const ramp = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)))
const pulse = (t, a, b) => t <= a || t >= b ? 0 : Math.sin(Math.PI * ramp(t, a, b))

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

function draw(now) {
  const t = Math.max(0, (now - start) / 1000)
  const trick = show.dataset.trick
  const a = trick === 'plunger' ? t : 0
  const b = trick === 'balloon' ? t : 0
  for (const [when, effect] of cues[trick]) {
    if (last < when && t >= when && t - when < .2) sound(effect)
  }
  last = t
  c.lineJoin = c.lineCap = 'round'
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
    if (off) at(0, -125, off * .1, () => {
      c.scale(.61, .61)
      dollHead('grin', 0)
    })
    at(a < 3 ? off * 72 : 0, -151 - 386 * off, a < 3 ? off * .36 : 0, () => {
      const surprise = a > .61 && a < 2 || b > .62 && b < 3.36
      dollHead(surprise ? 'surprise' : 'idle', air)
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
  if (trick === 'idle') label(show.dataset.name, x, 111)
  if (trick !== 'idle' && t >= 3.8) act('idle')
  frame = requestAnimationFrame(draw)
}
