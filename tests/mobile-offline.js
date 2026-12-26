// A1/A5 补测。桌面引擎的触屏模拟，由关闭本地服务保证页面无法从服务器加载。
import { webkit, chromium, errors } from 'playwright'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createServer } from '../server.js'

const folder = 'docs/tasks/GAME-001/FIX-01/evidence/h3/'
await mkdir(folder,{recursive:true})

// 仅观察页面。用开局点击和结算显示的真实时差排除驱动排队、点击超时及截屏耗时。
// 同步记录重开首帧，避免慢设备在驱动读取前已经走到 1:29。
async function observe(page) {
  return page.evaluateHandle(() => {
    const el = id => document.getElementById(id)
    const data = {}
    const clock = () => el('timer').textContent
    const scores = () => [...el('scores').children].map(b => b.lastChild.textContent.replace(/^我\s*/, ''))
    el('fight').addEventListener('click', () => { data.start = performance.now() }, { capture:true, once:true })
    const observer = new MutationObserver(() => {
      if (!el('playing').hidden && !data.names) {
        data.names = [...el('scores').children].map(b => b.title.split(' · ').at(-1))
      } else if (!el('result').hidden && data.duration === undefined) {
        data.duration = performance.now() - data.start
      } else if (data.duration !== undefined && !el('playing').hidden) {
        data.restart = { time:clock(), scores:scores() }
        observer.disconnect()
      }
    })
    for (const id of ['playing','result']) observer.observe(el(id), { attributeFilter:['hidden'] })
    return data
  })
}

function validate({ duration, names, rows, restart, faults }) {
  if (faults.length) throw faults[0]
  assert.ok(duration >= 89950 && duration <= 95000, '结算时长异常 ' + duration + ' ms')
  assert.equal(rows.length,8,'结算缺行')
  const board = rows.map(text => {
    const parts = /^第\s*(\d+)\s*名\s*(\S+)\s+(\d+)\s*分$/.exec(text)
    assert.ok(parts, '成绩不完整 ' + text)
    return { name:parts[2], rank:Number(parts[1]), score:Number(parts[3]) }
  })
  assert.equal(new Set(names).size,8)
  assert.deepEqual(board.map(p=>p.name).sort(), [...names].sort())
  board.forEach(({rank,score}, i) => {
    assert.equal(rank, 1 + board.filter(p=>p.score > score).length)
    if (i) assert.ok(board[i-1].score >= score)
  })
  assert.deepEqual(restart,{ time:'1:30', scores:Array(8).fill('0') },'重开时间或得分未归零')
}

async function tap(page, key, delay) {
  const selector = '[data-key=' + key + ']'
  if (delay) {
    const start = Date.now()
    await page.waitForTimeout(delay)
    console.log(page.context().browser().browserType().name(), '驱动实等', Date.now() - start, 'ms')
  }
  try {
    await page.tap(selector)
    return false
  } catch (error) {
    // 只处理该操作按钮随对局结束隐藏的 Playwright 等待超时。其他错误原样抛出。
    if (!(error instanceof errors.TimeoutError) || !error.message.includes('element is not visible') ||
        /intercepts pointer events|element is not enabled|element is not stable/.test(error.message) ||
        !await page.isVisible('#result') || await page.isVisible('#playing') ||
        !await page.locator('#playing[hidden] ' + selector).count()) throw error
    return true // 仅为候选，稍后仍须核实结算、时长、错误及重开。
  }
}

async function round(page, label, delayed, faults) {
  await page.tap('#solo')
  await page.tap('#bots button:last-child')
  const record = await observe(page)
  await page.tap('#fight')
  await page.waitForSelector('#playing')
  const start = Date.now()
  let injected = false, timedOut = false
  inputs: while (true) {
    for (const key of ['skill','fire','jump']) {
      if (faults.length) throw faults[0]
      if (Date.now() - start > 100000) throw Error('未正常结算')
      // 延迟局预先等到指定刻度，避免轮询跨度超过一秒而漏测。
      if (delayed && !injected && /^0:0[345]$/.test(await page.textContent('#timer'))) {
        await page.locator('#timer').filter({hasText:'0:02'}).waitFor({ timeout:6000 })
      }
      const state = await page.evaluate(key => {
        const button = document.querySelector('[data-key=' + key + ']')
        return {
          playing:!document.getElementById('playing').hidden,
          time:document.getElementById('timer').textContent,
          ready:button && !button.disabled && button.offsetWidth > 0 && button.offsetHeight > 0,
        }
      },key)
      if (!state.playing || state.time === '0:01') break inputs
      assert.ok(state.ready,key+' 在对局中不可用')
      const delay = delayed && !injected && state.time === '0:02' ? 2160 : 0
      if (delay) {
        injected = true
        console.log(label, state.time, key, '检查后仅测试驱动等待', delay, 'ms')
      }
      timedOut = await tap(page, key, delay)
      if (timedOut) {
        assert.equal(state.time,'0:02','输入在非结算阶段超时')
        console.log(label,key,'按钮隐藏导致点击超时，待核对完整结算')
        break inputs
      }
    }
    await page.waitForTimeout(720)
  }
  if (delayed) assert.ok(injected && timedOut,'未真正覆盖 0:02 延迟点击超时')
  await page.waitForSelector('#result')
  await page.locator('#result .rank-row').nth(7).waitFor()
  const rows = await page.locator('#result .rank-row').allTextContents()
  await page.screenshot({path:folder+label+'.png',timeout:60000})
  await page.tap('#again')
  await page.waitForSelector('#stick')
  const result = { ...await record.jsonValue(), rows, faults }
  await record.dispose()
  validate(result)
  console.log(label,'结算',result.duration,'ms',rows,'页面错误',faults.length,'重开',result.restart)
  return result
}

async function negative(page, result) {
  // 重开后旧成绩仍在 DOM 中。主动退回主页再点隐藏的技能键，不能按正常结算处理。
  await page.tap('#backBtn')
  await page.waitForSelector('#home')
  assert.equal(await page.locator('#result .rank-row').count(),8)
  await assert.rejects(tap(page,'skill',0), errors.TimeoutError)
  // 在真实结算的副本上分别破坏一项，不改游戏或浏览器的时钟。
  for (const bad of [
    {duration:50000}, {duration:130000}, {rows:result.rows.slice(1)},
    {faults:[Error('模拟页面错误')]}, {restart:{time:'1:29',scores:Array(8).fill('0')}},
    {restart:{time:'1:30',scores:Array(8).fill('1')}},
  ]) assert.throws(()=>validate({...result,...bad}))
}

async function check(engine, delayed) {
  const label = engine.name() + (delayed ? '-delayed' : '-regular')
  const browser = await engine.launch()
  const server = createServer()
  try {
    console.log(label,browser.version(),'812×375 触屏模拟')
    const context = await browser.newContext({
      viewport:{width:812,height:375},isMobile:true,hasTouch:true
    })
    const faults = []
    context.on('page',p=>p.on('pageerror',e=>faults.push(e)))
    context.setDefaultTimeout(12000)
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const url = 'http://127.0.0.1:'+server.address().port+'/'
    const first = await context.newPage()
    await first.goto(url)
    await first.waitForSelector('#cache.ready')
    await new Promise(resolve=>server.close(resolve))
    await context.setOffline(true)
    await first.close()
    const page = await context.newPage()
    await page.goto(url)
    await page.waitForSelector('#cache.ready')
    await page.tap('#prank')
    await page.fill('#nickname','小豆')
    await page.tap('#dollForm button')
    await page.waitForSelector('[data-name=小豆]')
    await page.tap('#trick2')
    await page.waitForSelector('[data-trick=balloon]')
    await page.waitForSelector('[data-trick=idle]')
    await page.tap('#reset')
    await page.tap('#backBtn')
    console.log(label,'关服断网重开和布偶通过，开始 90 秒触屏模拟')
    const result = await round(page,label,delayed,faults)
    if (delayed) {
      await negative(page,result)
      console.log(label,'反例通过：未正常结算的实际点击超时、时长异常、成绩缺行、页面错误和重开异常均被拒绝')
    }
    if (faults.length) throw faults[0]
  } finally {
    if (server.listening) server.close()
    await browser.close()
  }
}
for (const delayed of [false,true]) {
  for (const result of await Promise.allSettled([check(webkit,delayed),check(chromium,delayed)])) {
    if (result.status==='rejected') {
      console.error(result.reason)
      process.exitCode=1
    }
  }
}
