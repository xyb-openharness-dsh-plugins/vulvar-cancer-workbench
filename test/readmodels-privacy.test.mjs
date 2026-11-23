import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  openStore, closeStore, seedDemoData, loadDemoSeed,
  readBootstrap, bootstrapForExit, readDerivedStatus, filterPublicRecords,
} from '../lib/db.mjs'

test('档案 A（陈秀兰）SQLite 读模型与 demo-data 关键病理/切缘/SLN 数值完全同源', () => {
  const db = openStore(':memory:')
  seedDemoData(db)
  const seedA = loadDemoSeed().profiles[0]
  const dbA = readBootstrap(db).profiles[0]
  assert.equal(dbA.name, seedA.name)
  assert.equal(dbA.pathology.doiMm, 3.2)
  assert.equal(dbA.pathology.hpvPathway, 'hpv_independent')
  assert.equal(dbA.surgery[0].minMarginMm, 9.0)
  assert.equal(dbA.surgery[0].nodesPositive, 0)
  assert.equal(dbA.surgery[0].nodesExamined, 2)
  assert.equal(dbA.labs.length, seedA.labs.length)
  closeStore(db)
})

test('档案 B（王美华）SQLite 读模型含 9 点 SCC-Ag 与 8 点双下肢腿围差', () => {
  const db = openStore(':memory:')
  seedDemoData(db)
  const dbB = readBootstrap(db).profiles[1]
  assert.equal(dbB.surgery[0].minMarginMm, 6.0)
  assert.equal(dbB.surgery[0].enePresent, 1)
  assert.equal(dbB.labs.filter((l) => l.metricKey === 'SCC_AG').length, 9)
  assert.equal(dbB.labs.filter((l) => l.metricKey === 'LEG_CIRC_DIFF').length, 8)
  assert.equal(dbB.labs.filter((l) => l.metricKey === 'RT_SKIN_GRADE').length, 7)
  closeStore(db)
})

test('8 项核心指标中 6 项为 curve，VULVAR_PAIN_ITCH 与 RT_SKIN_GRADE 为 discrete_node', () => {
  const db = openStore(':memory:')
  seedDemoData(db)
  const defs = readBootstrap(db).METRIC_DEFS
  const discrete = defs.filter((d) => d.chartMode === 'discrete_node').map((d) => d.key)
  assert.deepEqual(discrete, ['VULVAR_PAIN_ITCH', 'RT_SKIN_GRADE'])
  assert.equal(defs.filter((d) => d.chartMode === 'curve').length, 6)
  closeStore(db)
})

test('readDerivedStatus 读时计算术后天数、切缘 >=8mm 对照与私密隔离计数（不落库）', () => {
  const db = openStore(':memory:')
  seedDemoData(db)
  const stA = readDerivedStatus(db, 'demo_a_chen', '2026-11-23')
  assert.equal(stA.anchorDays, 12)
  assert.equal(stA.marginMeets8mm, true)
  assert.equal(stA.privateCount, 2)

  const stB = readDerivedStatus(db, 'demo_b_wang', '2026-11-23')
  assert.equal(stB.marginMeets8mm, false)
  assert.equal(stB.latestLegDiffCm, 1.5)
  assert.equal(stB.privateCount, 2)
  closeStore(db)
})

test('三出口隐私隔离：dashboard / export / ai 全部剥离 is_private = 1 记录', () => {
  const db = openStore(':memory:')
  seedDemoData(db)
  for (const exit of ['dashboard', 'export', 'ai']) {
    const out = bootstrapForExit(db, exit)
    for (const p of out.profiles) {
      assert.equal(p.feelings.length, 0, `${exit} 出口仍残留私密 feelings`)
      assert.equal(p.privateCount, 2)
    }
  }
  closeStore(db)
})

test('filterPublicRecords 同时识别 private:true 与 is_private:1', () => {
  const rows = [
    { id: 1, private: false },
    { id: 2, private: true },
    { id: 3, is_private: 1 },
    { id: 4, is_private: 0 },
  ]
  const pub = filterPublicRecords(rows)
  assert.deepEqual(pub.map((r) => r.id), [1, 4])
})

test('seedDemoData 重复调用不会产生重复记录（幂等）', () => {
  const db = openStore(':memory:')
  const first = seedDemoData(db)
  const second = seedDemoData(db)
  assert.equal(first.skipped, false)
  assert.equal(second.skipped, true)
  assert.equal(readBootstrap(db).profiles.length, 2)
  closeStore(db)
})
