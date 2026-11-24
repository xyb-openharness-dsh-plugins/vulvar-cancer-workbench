import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { Workbench } from '../dsh/workbench.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

function loadMatcher() {
  const src = readFileSync(join(ROOT, 'prototypes/v0.1/trial-match.js'), 'utf8')
  const box = { window: {} }
  box.globalThis = box.window
  runInNewContext(src, box)
  return box.window.VulvarTrialMatch
}

test('VulvarTrialMatch：外阴癌干预性含中国中心试验命中高档「字段都对得上」', () => {
  const M = loadMatcher()
  const trial = {
    title: 'Phase II Study of Cardunolizumab in Recurrent Vulvar Cancer',
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: true,
    isVulvarSpecific: true,
  }
  const ev = M.items(trial, { type: 'interventional', region: 'china', pathway: 'all' })
  const sc = M.score(ev)
  assert.equal(sc.pct, 100)
  assert.equal(sc.tier, '字段都对得上')
  assert.equal(sc.unknown, 1) // 招募状态始终标待确认 '?'
})

test('VulvarTrialMatch：非外阴肿瘤试验落入「硬性条件不满足」', () => {
  const M = loadMatcher()
  const trial = {
    title: 'Oral Capecitabine in Unresectable Colorectal Cancer',
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'COMPLETED',
    hasChinaSite: false,
    isVulvarSpecific: false,
  }
  const ev = M.items(trial, { type: 'interventional', region: 'all', pathway: 'all' })
  const sc = M.score(ev)
  assert.equal(sc.tier, '硬性条件不满足')
  assert.equal(sc.pct, 0)
})

test('VulvarTrialMatch：可对照项不足 2 条不出百分数（pct === null）', () => {
  const M = loadMatcher()
  const sc = M.score([
    { state: '✓', hard: true },
    { state: '?', hard: false },
    { state: '?', hard: false },
  ])
  assert.equal(sc.pct, null)
  assert.equal(sc.tier, '需补充信息')
})

test('VulvarTrialMatch：待确认 "?" 不进入已对照分母', () => {
  const M = loadMatcher()
  const sc = M.score([
    { state: '✓', hard: true },
    { state: '✕', hard: false },
    { state: '?', hard: false },
  ])
  assert.equal(sc.m, 2)
  assert.equal(sc.ok, 1)
  assert.equal(sc.pct, 50)
  assert.equal(sc.tier, '部分对得上')
})

test('Workbench.trialMatch 真实读取 304 条外阴癌 SQLite 快照并支持关键词检索', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vulvar-trials-'))
  try {
    const wb = new Workbench({ root: dir })
    wb.open()
    const all = wb.trialMatch('')
    assert.equal(all.available, true)
    assert.equal(all.total, 304)
    assert.ok(all.records.length > 0)

    const sln = wb.trialMatch('Sentinel')
    assert.equal(sln.available, true)
    assert.ok(sln.records.some((r) => /sentinel/i.test(r.fullTitle || r.title)))
    wb.close()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Workbench.trialMatch 返回诚实声明（未核实）', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vulvar-trials2-'))
  try {
    const wb = new Workbench({ root: dir })
    wb.open()
    const res = wb.trialMatch('vulvar')
    assert.match(res.honestyNote, /未核实/)
    wb.close()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('VulvarTrialMatch：健康人群 / 预防性疫苗试验判硬性条件不满足（不得 100%）', () => {
  const M = loadMatcher()
  const vaccine = { fullTitle: 'Evaluate the Efficacy, Immunogenicity and Safety of 9-valent HPV Recombinant Vaccine in Chinese Healthy Females', conditions: ['Vulvar Cancer'], studyType: 'INTERVENTIONAL', overallStatus: 'RECRUITING', hasChinaSite: true }
  const s = M.score(M.items(vaccine, {}))
  assert.equal(s.pct, 0)
  assert.equal(s.tier, '硬性条件不满足')
  const therapeutic = { fullTitle: 'Therapeutic vaccine for patients with Vulvar Cancer', conditions: ['Vulvar Cancer'], studyType: 'INTERVENTIONAL', overallStatus: 'RECRUITING', hasChinaSite: true }
  const s2 = M.score(M.items(therapeutic, {}))
  assert.notEqual(s2.tier, '硬性条件不满足')
})
