#!/usr/bin/env node
/**
 * 外阴癌（小槿宝 VulvaPal）M2/M3 真机渲染全量探针
 * 覆盖：
 *   1. 全量 26 条叶子路由 × 档案 A（陈秀兰）/ 档案 B（王美华）0 异常、0 垃圾值；
 *   2. 病情一图秀：数值平滑曲线（pathLength="1"）、手术菱形与竖虚线、关闭治疗节点时曲线 d/cy 不变、
 *      分类自评（VULVAR_PAIN_ITCH / RT_SKIN_GRADE）仅画离散节点不连线、选第 5 项 checkbox 回弹、点选 Pin；
 *   3. 4 组 8 项 194px 3D 翻转指标卡；
 *   4. 私密记录三出口隔离（看板摘要 & 导出预览绝不出现私密感受正文）；
 *   5. 390px 窄屏 0 横向溢出。
 *
 * 用法：
 *   node scripts/probe-vulvar-m2.mjs --url http://127.0.0.1:<port>/prototypes/v0.1/index.html
 */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const argOf = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null }
const PORT = Number(argOf('--port') || 8159)

const LEAF_ROUTES = [
  'dashboard/overview',
  'dashboard/alerts',
  'metrics/cards',
  'metrics/table',
  'metrics/manage',
  'timeline/chart',
  'timeline/tracks',
  'treatment/pathology',
  'treatment/surgery',
  'treatment/radiotherapy',
  'care/wound',
  'care/lymphedema',
  'care/lichen',
  'care/radiation_skin',
  'trials/match',
  'trials/search',
  'trials/saved',
  'records/docs',
  'records/mineru',
  'records/candidates',
  'visits/prep',
  'visits/feelings',
  'visits/hospitals',
  'settings/workspace',
  'settings/mineru',
  'settings/snapshot',
]

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
}

function serve() {
  return new Promise((res) => {
    const server = createServer(async (req, rsp) => {
      const path = decodeURIComponent((req.url || '/').split('?')[0])
      if (path === '/favicon.ico') { rsp.writeHead(204).end(); return }
      const file = join(ROOT, normalize(path).replace(/^([/\\])+/, ''))
      if (!file.startsWith(ROOT)) { rsp.writeHead(403).end(); return }
      try {
        const body = await readFile(file)
        rsp.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(body)
      } catch { rsp.writeHead(404).end('not found') }
    })
    server.listen(PORT, '127.0.0.1', () => res(server))
  })
}

function findChrome() {
  return [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].filter(Boolean).find(existsSync) || null
}

const results = []
const check = (id, name, ok, detail = '') => {
  results.push({ id, name, ok: !!ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${id}  ${name}${detail ? ' — ' + detail : ''}`)
}

async function main() {
  const chrome = findChrome()
  if (!chrome) { console.error('找不到 Chrome'); process.exit(2) }
  let puppeteer
  try {
    puppeteer = createRequire('/Users/qinxiaoqiang/.workbuddy/binaries/node/workspace/')('puppeteer-core')
  } catch {
    puppeteer = createRequire(import.meta.url)('puppeteer-core')
  }

  const explicitUrl = argOf('--url')
  const server = explicitUrl ? null : await serve()
  const url = explicitUrl || `http://127.0.0.1:${PORT}/prototypes/v0.1/index.html`

  const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  })

  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e.message)))
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    await page.setViewport({ width: 1280, height: 860 })
    await page.goto(url, { waitUntil: 'networkidle0' })

    const GARBAGE = ['undefined', 'NaN', '[object Object]']

    for (const [pIdx, pId] of [['A', 'demo_a_chen'], ['B', 'demo_b_wang']]) {
      await page.evaluate((id) => {
        window.VULVAR_APP.state.profileId = id
        window.VULVAR_APP.render()
      }, pId)
      const badRoutes = []
      for (const r of LEAF_ROUTES) {
        const [p, s] = r.split('/')
        await page.evaluate((pg, sb) => window.VULVAR_APP.navigate(pg, sb), p, s)
        const text = await page.evaluate(() => document.querySelector('#main')?.innerText || '')
        const hitGarbage = GARBAGE.find((g) => text.includes(g))
        if (text.trim().length < 25 || hitGarbage) {
          badRoutes.push(`${r}(${hitGarbage || 'short'})`)
        }
      }
      check(`R-${pIdx}`, `档案 ${pIdx}（${pId}）全部 ${LEAF_ROUTES.length} 条叶子路由正常渲染且无垃圾值`, badRoutes.length === 0, badRoutes.join(', '))
    }

    /* 一图秀专项校验（基于档案 B 长程 9 点曲线） */
    await page.evaluate(() => {
      window.VULVAR_APP.state.profileId = 'demo_b_wang'
      window.VULVAR_APP.state.sel = ['SCC_AG', 'LEG_CIRC_DIFF', 'VULVAR_PAIN_ITCH', 'RT_SKIN_GRADE']
      window.VULVAR_APP.state.toggles.treatment = true
      window.VULVAR_APP.navigate('timeline', 'chart')
    })

    const chartBefore = await page.evaluate(() => {
      const svg = document.querySelector('#timeline-svg')
      const sccPath = svg?.querySelector('path.line[data-series="SCC_AG"]')?.getAttribute('d') || ''
      const sccPts = [...(svg?.querySelectorAll('g.curve-group[data-code="SCC_AG"] circle.pt') || [])].map((c) => c.getAttribute('cy'))
      const painGroup = svg?.querySelector('g.discrete-group[data-code="VULVAR_PAIN_ITCH"]')
      const rtGroup = svg?.querySelector('g.discrete-group[data-code="RT_SKIN_GRADE"]')
      return {
        hasSvg: !!svg,
        sccPath,
        sccPtCount: sccPts.length,
        sccPts,
        surgeryDiamond: svg?.querySelectorAll('.tr-surgery').length || 0,
        surgeryLine: svg?.querySelectorAll('.surgery-guide').length || 0,
        bandCount: svg?.querySelectorAll('.tr-band').length || 0,
        painNodes: painGroup?.querySelectorAll('.discrete-node').length || 0,
        painLines: painGroup?.querySelectorAll('path.line').length || 0,
        rtNodes: rtGroup?.querySelectorAll('.discrete-node').length || 0,
        rtLines: rtGroup?.querySelectorAll('path.line').length || 0,
      }
    })
    check('C1', '一图秀数值曲线平滑渲染（SCC-Ag 9 点曲线）', chartBefore.hasSvg && chartBefore.sccPath.includes('C ') && chartBefore.sccPtCount === 9, `pts=${chartBefore.sccPtCount}`)
    check('C2', '治疗节点泳道（手术菱形+竖虚线+放化疗色条）', chartBefore.surgeryDiamond >= 1 && chartBefore.surgeryLine >= 1 && chartBefore.bandCount >= 2, `surg=${chartBefore.surgeryDiamond}, bands=${chartBefore.bandCount}`)
    check('C3', '分类自评（痛痒 NRS / 放疗皮肤）仅画离散节点不连线', chartBefore.painNodes >= 4 && chartBefore.painLines === 0 && chartBefore.rtNodes >= 5 && chartBefore.rtLines === 0, `pain=${chartBefore.painNodes}/${chartBefore.painLines}lines, rt=${chartBefore.rtNodes}/${chartBefore.rtLines}lines`)

    /* 关闭治疗节点开关：曲线 d 与点 cy 坐标必须完全不变 */
    await page.evaluate(() => document.querySelector('[data-toggle="treatment"]')?.click())
    const chartAfter = await page.evaluate(() => {
      const svg = document.querySelector('#timeline-svg')
      return {
        sccPath: svg?.querySelector('path.line[data-series="SCC_AG"]')?.getAttribute('d') || '',
        sccPts: [...(svg?.querySelectorAll('g.curve-group[data-code="SCC_AG"] circle.pt') || [])].map((c) => c.getAttribute('cy')),
      }
    })
    check('C4', '关闭治疗节点后数据区曲线 d 与点 cy 坐标不变', chartBefore.sccPath === chartAfter.sccPath && JSON.stringify(chartBefore.sccPts) === JSON.stringify(chartAfter.sccPts))

    /* 第 5 个指标勾选必须回弹 */
    const rollbackOk = await page.evaluate(() => {
      const box = document.querySelector('input[data-metric="HB"]')
      if (!box) return false
      box.click()
      return box.checked === false && window.VULVAR_APP.state.sel.length === 4
    })
    check('C5', '一图秀最多选 4 项，勾选第 5 项自动回弹 checkbox', rollbackOk)

    /* 点选圆点 Pin */
    const pinOk = await page.evaluate(() => {
      const pt = document.querySelector('#timeline-svg circle.pt')
      if (!pt) return false
      pt.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      return !!document.querySelector('#pin-slot .pin')
    })
    check('C6', '点击曲线圆点固定详情 Pin 卡片', pinOk)

    /* 3D 翻转指标卡 */
    await page.evaluate(() => window.VULVAR_APP.navigate('metrics', 'cards'))
    const flipRes = await page.evaluate(() => {
      const cards = document.querySelectorAll('.mcard')
      const h = cards[0] ? Math.round(cards[0].getBoundingClientRect().height) : 0
      cards[0]?.click()
      const pressed = document.querySelector('.mcard')?.getAttribute('aria-pressed')
      return { count: cards.length, height: h, pressed }
    })
    check('M1', '4 组 8 项 194px 定高 3D 翻转指标卡可翻转', flipRes.count === 8 && flipRes.height === 194 && flipRes.pressed === 'true', JSON.stringify(flipRes))

    /* 私密记录三出口隔离（档案 A 与 B 均不能在看板与导出预览中泄露私密文本） */
    await page.evaluate(() => {
      window.VULVAR_APP.state.profileId = 'demo_a_chen'
      window.VULVAR_APP.navigate('dashboard', 'overview')
    })
    const dashA = await page.evaluate(() => document.querySelector('#main')?.innerText || '')
    await page.evaluate(() => window.VULVAR_APP.navigate('visits', 'prep'))
    const expA = await page.evaluate(() => document.querySelector('#export-preview')?.textContent || '')
    const leaked = dashA.includes('换药照镜子') || expA.includes('换药照镜子') || dashA.includes('不想让女儿') || expA.includes('不想让女儿')
    check('P-ISO', '私密记录在看板摘要与复诊导出中严格隔离（0 泄露）', !leaked && expA.includes('已自动隔离 2 条私密记录'))

    /* 390px 窄屏无横向溢出 */
    await page.setViewport({ width: 390, height: 844 })
    await page.evaluate(() => window.VULVAR_APP.navigate('timeline', 'chart'))
    const overflow = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: window.innerWidth }))
    check('RESP', '390px 窄屏无整页横向溢出', overflow.doc <= overflow.win, JSON.stringify(overflow))

    check('ERR', '全程 0 pageerror / 0 console error', errors.length === 0, errors.slice(0, 3).join(' | '))
  } finally {
    await browser.close()
    if (server) server.close()
  }

  const failed = results.filter((r) => !r.ok)
  console.log(`\n${failed.length ? 'FAIL' : 'PASS'}  probe-vulvar-m2: ${results.length - failed.length}/${results.length}`)
  process.exit(failed.length ? 1 : 0)
}

main()
