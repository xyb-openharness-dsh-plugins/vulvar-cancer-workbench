import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  openStore, closeStore, seedDemoData, listSubjects, createSubject,
  deleteSubject, addRecord, saveHospital, readBootstrap,
} from '../lib/db.mjs'

function makeDb() {
  const db = openStore(':memory:')
  seedDemoData(db)
  return db
}

test('播种后包含陈秀兰（A）与王美华（B）两套演示档案及 8 项核心指标', () => {
  const db = makeDb()
  const boot = readBootstrap(db)
  assert.equal(boot.profiles.length, 2)
  assert.equal(boot.profiles[0].id, 'demo_a_chen')
  assert.equal(boot.profiles[0].name, '陈秀兰')
  assert.equal(boot.profiles[1].id, 'demo_b_wang')
  assert.equal(boot.profiles[1].name, '王美华')
  assert.equal(boot.METRIC_DEFS.length, 8)
  closeStore(db)
})

test('新建真实患者档案写 is_demo = 0 且与 A/B 演示档案并存', () => {
  const db = makeDb()
  const created = createSubject(db, { name: '李阿姨', meta: 'FIGO IB 术后随访', ageYears: 62 })
  assert.equal(created.isDemo, false)
  const list = listSubjects(db)
  assert.equal(list.length, 3)
  const mine = list.find((s) => s.profileKey === created.profileKey)
  assert.equal(mine.isDemo, false)
  assert.equal(mine.name, '李阿姨')
  closeStore(db)
})

test('演示档案不可删除，真实个人档案可安全删除', () => {
  const db = makeDb()
  const denied = deleteSubject(db, 'demo_a_chen')
  assert.equal(denied.deleted, null)
  const created = createSubject(db, { name: '临时测试档案' })
  const removed = deleteSubject(db, created.profileKey)
  assert.equal(removed.deleted, created.profileKey)
  assert.equal(listSubjects(db).length, 2)
  closeStore(db)
})

test('addRecord 支持写入 lab 化验记录并立即可读', () => {
  const db = makeDb()
  const res = addRecord(db, {
    kind: 'lab',
    profileKey: 'demo_a_chen',
    payload: { metricKey: 'SCC_AG', date: '2026-11-23', value: 1.0, unit: 'ng/mL', carePhase: '随访期' },
  })
  assert.equal(res.ok, true)
  const chen = readBootstrap(db).profiles.find((p) => p.id === 'demo_a_chen')
  assert.ok(chen.labs.some((l) => l.metricKey === 'SCC_AG' && l.date === '2026-11-23' && l.value === 1.0))
  closeStore(db)
})

test('addRecord 支持写入会阴切口、淋巴水肿腿围差、硬化性苔藓与放疗皮肤四类专护流水', () => {
  const db = makeDb()
  assert.equal(addRecord(db, { kind: 'wound', profileKey: 'demo_a_chen', payload: { loggedOn: '2026-11-23', healingScore: 8, exudateText: '无渗液' } }).ok, true)
  assert.equal(addRecord(db, { kind: 'lymphedema', profileKey: 'demo_b_wang', payload: { measuredOn: '2026-11-23', maxDiffCm: 1.4, compressionGarment: 'II 级压力袜' } }).ok, true)
  assert.equal(addRecord(db, { kind: 'lichen', profileKey: 'demo_a_chen', payload: { loggedOn: '2026-11-23', topicalAgent: '0.05% 丙酸氯倍他索乳膏', itchNrs: 2 } }).ok, true)
  assert.equal(addRecord(db, { kind: 'radiation_skin', profileKey: 'demo_b_wang', payload: { loggedOn: '2026-11-23', skinReactionLevel: 0, careMeasure: '保湿护理' } }).ok, true)
  const boot = readBootstrap(db)
  assert.equal(boot.profiles[0].woundLogs.length, 4)
  assert.equal(boot.profiles[1].lymphedemaLogs.length, 5)
  closeStore(db)
})

test('addRecord 写入 feelings 默认 is_private = 1', () => {
  const db = makeDb()
  addRecord(db, { kind: 'feelings', profileKey: 'demo_a_chen', payload: { notedOn: '2026-11-23', topic: '隐私心事', body: '不想告诉家人' } })
  const chen = readBootstrap(db).profiles.find((p) => p.id === 'demo_a_chen')
  const added = chen.feelings.find((f) => f.topic === '隐私心事')
  assert.ok(added)
  assert.equal(added.private, true)
  closeStore(db)
})

test('saveHospital 支持新增并保留版本字段 ver', () => {
  const db = makeDb()
  const res = saveHospital(db, { profileKey: 'demo_a_chen', name: '示例第二医院', dept: '妇科肿瘤', contact: '2 楼', ver: 2 })
  assert.equal(res.ok, true)
  const chen = readBootstrap(db).profiles.find((p) => p.id === 'demo_a_chen')
  assert.ok(chen.hospitals.some((h) => h.name === '示例第二医院' && h.ver === 2))
  closeStore(db)
})

test('非法记录类型与缺失档案名均抛出明确错误', () => {
  const db = makeDb()
  assert.throws(() => createSubject(db, { name: '   ' }), /填写档案名/)
  assert.throws(() => addRecord(db, { kind: 'unknown_kind', profileKey: 'demo_a_chen', payload: {} }), /不支持的记录类型/)
  closeStore(db)
})
