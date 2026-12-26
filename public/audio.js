// 全部是本地合成的短音效。参数依次为声源、起止频率、秒数、音量、延迟秒数。
const effects = {
  churn: [['triangle',95,35,.27,.24],['noise',782,180,.18,.21],['sine',88,230,.1,.27,.16]],
  jet: [['sawtooth',133,42,.29,.22],['noise',1150,230,.32,.31],['triangle',105,58,.16,.29,.12]],
  pop: [['triangle',214,69,.085,.31],['noise',1700,350,.11,.25],['sine',84,205,.07,.23,.05]],
  drop: [['sine',355,109,.083,.27],['sine',148,465,.10,.2,.05],['noise',1100,470,.065,.1,.04]],
  slosh: [['noise',3200,310,.29,.43],['triangle',141,36,.19,.4],['sine',220,81,.1,.32,.07],['noise',1280,186,.24,.34,.13],['sine',130,330,.09,.22,.23],['sine',231,93,.13,.18,.34]],
  crush: [['noise',1630,140,.4,.41],['sine',127,31,.47,.52],['triangle',79,25,.27,.4]],

  step:   [['noise', 1050, 310, .055, .16], ['sine', 150, 85, .05, .09]],
  hit:    [['noise', 4200, 260, .11, .34], ['triangle', 225, 52, .145, .37]],
  ko:     [['triangle', 560, 50, .42, .37], ['noise', 1650, 150, .17, .36, .26]],
  throw:  [['sine', 155, 445, .075, .22], ['noise', 2400, 400, .11, .17, .02]],
  jump:   [['triangle', 185, 735, .18, .24]],
  dash:   [['sawtooth', 115, 37, .22, .13], ['noise', 1800, 100, .24, .38]],
  land:   [['sine', 138, 57, .1, .28], ['noise', 840, 260, .09, .19]],
  skill:  [['triangle', 945, 150, .09, .25], ['triangle', 720, 90, .1, .24, .08]],
  spawn:  [['sine', 245, 1220, .22, .2], ['sine', 320, 1590, .18, .12, .055]],
  click:  [['sine', 750, 425, .055, .21]],
  splat:  [['noise', 3600, 280, .25, .42], ['sine', 265, 62, .2, .34],
           ['triangle', 395, 150, .09, .18, .13]],
  squeak: [['sine', 610, 1450, .1, .2], ['sine', 1450, 280, .13, .2, .095]],
}

let ctx, volume, noise, muted = false
const playing = new Set()
const last = new Map()

// 由用户手势调用，兼容手机锁屏后再次唤醒。无 Web Audio 时游戏仍可操作。
export function unlock() {
  if (muted) return
  try {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext
      if (!Audio) return
      ctx = new Audio()
      volume = ctx.createGain()
      volume.gain.value = .32
      volume.connect(ctx.destination)
      noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .3), ctx.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  } catch {
    ctx = null
  }
}

export function setMute(value) {
  muted = value
  if (!ctx) return
  volume.gain.value = muted ? 0 : .32
  if (muted) {
    for (const src of playing) src.stop()
    playing.clear()
    last.clear()
  }
}

function playPart(kind, from, to, duration, strength, delay = 0) {
  const t = ctx.currentTime + delay
  const gain = ctx.createGain()
  let src, pitch
  if (kind === 'noise') {
    src = ctx.createBufferSource()
    src.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    src.connect(filter)
    filter.connect(gain)
    pitch = filter.frequency
  } else {
    src = ctx.createOscillator()
    src.type = kind
    src.connect(gain)
    pitch = src.frequency
  }
  pitch.setValueAtTime(from, t)
  pitch.exponentialRampToValueAtTime(to, t + duration)
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(strength, t + .004)
  gain.gain.exponentialRampToValueAtTime(.001, t + duration)
  gain.connect(volume)
  playing.add(src)
  src.onended = () => {
    playing.delete(src)
    src.disconnect()
    gain.disconnect()
  }
  src.start(t)
  src.stop(t + duration)
}

export function sound(type) {
  if (muted || ctx?.state !== 'running') return
  const parts = effects[type]
  // 八人齐射时合并同类音效，留出声部给击倒提示。
  if (!parts || playing.size + parts.length > (type === 'ko' ? 12 : 10)) return
  const since = ctx.currentTime - (last.get(type) ?? -1)
  if (since < (type === 'step' ? .12 : .045)) return
  last.set(type, ctx.currentTime)
  for (const part of parts) playPart(...part)
}
