#!/usr/bin/env node
/**
 * capture-shots.mjs — 生成小槿宝 VulvaPal 10 张 1280×860 2x 高清真实渲染截图墙
 * 输出目录：docs/shots/v0.1/*.png（供 README.md 截图墙与验收核查）
 */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.env.PORT || 8163)
const OUT_DIR = join(ROOT, 'docs', 'shots', 'v0.1')
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
}

const server = createServer(async (req, rsp) => {
  const path = decodeURIComponent((req.url || '/').split('?')[0])
  if (path === '/favicon.ico') { rsp.writeHead(204).end(); return }
  const file = join(ROOT, normalize(path).replace(/^([/\\])+/, ''))
  try {
    const b = await readFile(file)
    rsp.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(b)
  } catch { rsp.writeHead(404).end() }
})

const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
].filter(Boolean).find(existsSync)

let puppeteer
try {
  puppeteer = createRequire('/Users/qinxiaoqiang/.workbuddy/binaries/node/workspace/')('puppeteer-core')
} catch {
  puppeteer = createRequire(import.meta.url)('puppeteer-core')
}

await new Promise((r) => server.listen(PORT, '127.0.0.1', r))
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 860, deviceScaleFactor: 2 })
const base = `http://127.0.0.1:${PORT}/prototypes/v0.1/index.html`
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync(OUT_DIR, { recursive: true })
const shot = async (name) => {
  await page.screenshot({ path: join(OUT_DIR, name) })
  console.log('saved docs/shots/v0.1/' + name)
}

try {
  await page.goto(base, { waitUntil: 'networkidle0' })
  await sleep(300)

  // 1. 档案 A 看板（陈秀兰 FIGO IB 期 · 术后切口与硬化性苔藓维持）
  await shot('01-dashboard-profile-a.png')

  // 2. 档案 B 病情一图秀（王美华 20 个月曲线 + 治疗泳道 + 离散自评节点）
  await page.evaluate(() => {
    window.VULVAR_APP.state.profileId = 'demo_b_wang'
    window.VULVAR_APP.state.sel = ['SCC_AG', 'LEG_CIRC_DIFF', 'HB', 'RT_SKIN_GRADE']
    window.VULVAR_APP.state.toggles = { treatment: true, keypoints: true, changes: true }
    window.VULVAR_APP.navigate('timeline', 'chart')
  })
  await sleep(950)
  await shot('02-onechart-profile-b.png')

  // 3. 检查与指标 4 组 8 项 3D 翻转卡（翻转首卡展示迷你走势）
  await page.evaluate(() => {
    window.VULVAR_APP.navigate('metrics', 'cards')
    document.querySelector('.mcard')?.click()
  })
  await sleep(450)
  await shot('03-metrics-3d-flip.png')

  // 4. 治疗历程：手术切缘 ≥8mm 刻度与 SLN/IFLD 淋巴结记录
  await page.evaluate(() => window.VULVAR_APP.navigate('treatment', 'surgery'))
  await sleep(250)
  await shot('04-treatment-margin-ifld.png')

  // 5. 专护与淋巴水肿：双下肢四点位腿围差监测与 2.0 cm 提示线
  await page.evaluate(() => window.VULVAR_APP.navigate('care', 'lymphedema'))
  await sleep(250)
  await shot('05-care-lymphedema.png')

  // 6. 专护：放疗湿性脱皮护理流水（CTCAE 0-4 级对照）
  await page.evaluate(() => window.VULVAR_APP.navigate('care', 'radiation_skin'))
  await sleep(250)
  await shot('06-care-radiation-skin.png')

  // 7. 临床试验粗筛与四档匹配（304 条真实快照）
  await page.evaluate(() => window.VULVAR_APP.navigate('trials', 'match'))
  await sleep(250)
  await shot('07-clinical-trials-match.png')

  // 8. 复诊准备与私密三出口隔离导出预览
  await page.evaluate(() => window.VULVAR_APP.navigate('visits', 'prep'))
  await sleep(250)
  await shot('08-visits-export-privacy.png')

  // 9. 疾病概要整页浮窗（顶栏 ? 入口）
  await page.evaluate(() => document.querySelector('[data-primer-open]')?.click())
  await sleep(350)
  await shot('09-disease-primer.png')
  await page.evaluate(() => document.querySelector('[data-dp="close"]')?.click())
  await sleep(250)

  // 10. 全局设置与安全目录守卫
  await page.evaluate(() => window.VULVAR_APP.navigate('settings', 'workspace'))
  await sleep(250)
  await shot('10-settings-workspace.png')
} finally {
  await browser.close()
  server.close()
}
console.log('✓ 已生成 10 张高清截图至 docs/shots/v0.1/')
