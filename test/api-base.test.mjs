import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeApiBase, validateApiBase, buildApiUrl, guardStartupApiBase, detectForm } from '../lib/api-base.js'

test('独立形态 apiBase="" 合法且拼出 /api/bootstrap', () => {
  assert.equal(normalizeApiBase(''), '')
  assert.equal(validateApiBase('').ok, true)
  assert.equal(buildApiUrl('', '/api/bootstrap'), '/api/bootstrap')
  assert.equal(detectForm(''), 'standalone')
})

test('宿主形态 apiBase="/api/vulvar" 合法且拼出 /api/vulvar/api/bootstrap', () => {
  assert.equal(normalizeApiBase('/api/vulvar/'), '/api/vulvar')
  assert.equal(validateApiBase('/api/vulvar').ok, true)
  assert.equal(buildApiUrl('/api/vulvar', '/api/bootstrap'), '/api/vulvar/api/bootstrap')
  assert.equal(detectForm('/api/vulvar'), 'hosted')
})

test('交界处以 /api 结尾必须被拒绝（防止 /api/api）', () => {
  const res = validateApiBase('/api')
  assert.equal(res.ok, false)
  assert.match(res.reason, /\/api\/api/)
  assert.equal(validateApiBase('/vulvar/api').ok, false)
})

test('完整 http URL 必须被拒绝（防止跨源丢认证）', () => {
  const res = validateApiBase('http://127.0.0.1:7859/api/vulvar')
  assert.equal(res.ok, false)
  assert.match(res.reason, /完整 URL/)
})

test('guardStartupApiBase 失败时不抛错，返回可读横幅', () => {
  const res = guardStartupApiBase('/api')
  assert.equal(res.ok, false)
  assert.ok(res.banner && res.banner.title && res.banner.detail)
})
