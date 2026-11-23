#!/usr/bin/env node
/**
 * check-derivative-leftovers.mjs — 移植自底本时残留的旧病种名/品牌名检查（小槿宝 VulvaPal 全面覆盖版）。
 * 覆盖：MH/NK/LSCD/FHL/TIO/VWD/HeatPal/NeuroPal/LimbalPal/PhagoPal/PhosPal/VwdPal/CerviPal/PinkyPal/HealPal 等全家族底本词条。
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import { join, relative, resolve, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

export const LEFTOVER_PATTERNS = [
  [/\bCerviPal\b/, '宫颈工作台品牌名'],
  [/小莲宝/, '宫颈工作台品牌名（中文）'],
  [/cervical-workbench/, '宫颈工作台仓库名'],
  [/\bcervical\b/i, '宫颈病种词（英文）'],
  [/宫颈癌|宫颈/, '宫颈病种词（中文）'],
  [/\bPinkyPal\b/, '乳腺癌工作台品牌名'],
  [/小粉宝/, '乳腺癌工作台品牌名（中文）'],
  [/breast-cancer-workbench/, '乳腺癌工作台仓库名'],
  [/\bHeatPal\b/, '恶性高热工作台品牌名'],
  [/小温宝/, '恶性高热工作台品牌名（中文）'],
  [/mh-workbench/, '恶性高热工作台仓库名'],
  [/恶性高热|丹曲林/, '恶性高热病种词'],
  [/\bNeuroPal\b/, '神经营养角膜炎工作台品牌名'],
  [/\bLimbalPal\b/, '角膜缘干细胞缺乏症工作台品牌名'],
  [/\blscd-workbench\b/, 'LSCD 工作台仓库名'],
  [/\bLSCD\b/, 'LSCD 病种缩写'],
  [/\bPhagoPal\b/, 'FHL 工作台品牌名'],
  [/\bFHL\b/, 'FHL 病种缩写'],
  [/\bPhosPal\b/, 'TIO 工作台品牌名'],
  [/\bTIO\b/, 'TIO 病种缩写'],
  [/\bVwdPal\b/, 'VWD 工作台品牌名'],
  [/\bVWD\b/, 'VWD 病种缩写'],
  [/\bHealPal\b/, '天疱疮工作台品牌名'],
  [/小愈宝|天疱疮/, '天疱疮工作台品牌/病种词'],
  [/\bVagiPal\b/, '阴道癌工作台品牌名'],
  [/小兰宝/, '阴道癌工作台品牌名（中文）'],
  [/\bFibroPal\b/, '神经纤维瘤工作台品牌名'],
  [/小纤宝/, '神经纤维瘤工作台品牌名（中文）'],
  [/\bGranPal\b/, '慢粒工作台品牌名'],
  [/小粒宝/, '慢粒工作台品牌名（中文）'],
  [/\bUroPal\b/, '膀胱工作台品牌名'],
  [/小泉宝/, '膀胱工作台品牌名（中文）'],
  [/\bEndoPal\b/, '子宫内膜工作台品牌名'],
  [/小膜宝/, '子宫内膜/角膜工作台品牌名（中文）'],
  [/\bRenalPal\b/, '肾工作台品牌名'],
  [/小肾宝/, '肾工作台品牌名（中文）'],
  [/\bStarPal\b/, '胶质母细胞瘤工作台品牌名'],
  [/小星宝/, '胶质母细胞瘤工作台品牌名（中文）'],
  [/\bHepPal\b/, '肝癌工作台品牌名'],
  [/小甘宝/, '肝癌工作台品牌名（中文）'],
  [/\bMolePal\b/, '黑色素瘤工作台品牌名'],
  [/小痣宝/, '黑色素瘤工作台品牌名（中文）'],
  [/\bMyeloPal\b/, '骨髓瘤工作台品牌名'],
  [/小浆宝/, '骨髓瘤工作台品牌名（中文）'],
  [/\bAnalPal\b/, '肛管癌工作台品牌名'],
  [/小萌宝/, '肛管癌工作台品牌名（中文）'],
]

const SCAN_DIRS = ['dsh', 'lib', 'public', 'src', 'demo', 'scripts', 'test', 'prototypes']
const SCAN_ROOT_FILES = ['README.md']
const EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.html', '.css', '.md', '.json', '.sql'])
const SKIP_DIRS = new Set(['node_modules', '.git', 'release', 'docs/screenshots', 'docs/shots'])

function walk(dir, out = []) {
  let entries
  try { entries = readdirSync(dir, { withFileTypes: true }) } catch { return out }
  for (const e of entries) {
    if (SKIP_DIRS.has(e.name)) continue
    const full = join(dir, e.name)
    if (e.isDirectory()) walk(full, out)
    else if (EXTS.has(extname(e.name))) out.push(full)
  }
  return out
}

export function scanText(text, file = '<inline>') {
  const hits = []
  const lines = String(text).split('\n')
  lines.forEach((raw, i) => {
    if (/leftover-allow/.test(raw)) return
    for (const [re, reason] of LEFTOVER_PATTERNS) {
      const m = raw.match(re)
      if (m) hits.push({ file, line: i + 1, text: raw.trim().slice(0, 140), reason, hit: m[0] })
    }
  })
  return hits
}

export function scanProject(root = process.cwd()) {
  const files = []
  for (const d of SCAN_DIRS) {
    const p = join(root, d)
    if (existsSync(p) && statSync(p).isDirectory()) files.push(...walk(p))
  }
  for (const f of SCAN_ROOT_FILES) {
    const p = join(root, f)
    if (existsSync(p)) files.push(p)
  }
  const hits = []
  for (const f of files) {
    if (resolve(f) === fileURLToPath(import.meta.url)) continue
    let text
    try { text = readFileSync(f, 'utf8') } catch { continue }
    hits.push(...scanText(text, relative(root, f)))
  }
  return { files: files.length, hits }
}

function selfTest() {
  let fail = 0
  const t = (name, ok) => { if (!ok) { console.error('FAIL self-test: ' + name); fail++ } }

  const dirty = [
    "const TITLE = '小莲宝 CerviPal'",
    "const LEGACY = '小温宝 HeatPal / LimbalPal / PhagoPal / PhosPal / VwdPal / PinkyPal'",
    "const CODE = 'LSCD FHL TIO VWD'",
  ].join('\n')
  const dirtyHits = scanText(dirty)
  t('脏样本命中 ≥10', dirtyHits.length >= 10)
  t('脏样本命中 CerviPal', dirtyHits.some((h) => h.hit === 'CerviPal'))
  t('脏样本命中 HeatPal', dirtyHits.some((h) => h.hit === 'HeatPal'))
  t('脏样本命中 PinkyPal', dirtyHits.some((h) => h.hit === 'PinkyPal'))
  t('脏样本命中 LSCD', dirtyHits.some((h) => h.hit === 'LSCD'))

  const clean = [
    "const TITLE = '小槿宝 VulvaPal'",
    "const PANEL_TITLE = '小槿宝 VulvaPal · 外阴癌工作台'",
    '// 本仓病种：外阴癌（Vulvar Cancer · NCCN #59）',
  ].join('\n')
  t('净样本零命中', scanText(clean).length === 0)

  const allowed = '// 对照表：底本 CerviPal 与本仓对应关系  leftover-allow'
  t('带 allow 的行放行', scanText(allowed).length === 0)

  if (fail) { console.error(`check-derivative-leftovers --self-test: ${fail} 项失败`); process.exit(1) }
  console.log(`check-derivative-leftovers --self-test: PASS（${LEFTOVER_PATTERNS.length} 条全面禁词表，正反例全通过）`)
}

const args = process.argv.slice(2)
if (args.includes('--self-test')) { selfTest(); process.exit(0) }

const target = args.find((a) => !a.startsWith('-')) || process.cwd()
const { files, hits } = scanProject(target)
if (hits.length) {
  console.error(`✗ 发现 ${hits.length} 处底本残留（扫了 ${files} 个文件）：`)
  for (const h of hits.slice(0, 40)) console.error(`  ${h.file}:${h.line}  [${h.reason}]  ${h.text}`)
  if (hits.length > 40) console.error(`  …还有 ${hits.length - 40} 处`)
  process.exit(1)
}
console.log(`✓ 无底本残留（扫了 ${files} 个文件，${LEFTOVER_PATTERNS.length} 条全面禁词表）`)
