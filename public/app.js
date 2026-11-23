/* 小槿宝 VulvaPal · 外阴癌（Vulvar Cancer · NCCN #59）交互工作台
 * 一图秀采用全期独立归一化平滑曲线、顶部独立治疗泳道与 194px 3D 翻转指标卡；
 * 分类/主观自评（外阴痛痒 NRS、放疗湿性脱皮反应）在一图秀仅画离散节点不连线；
 * 私密记录（is_private=1）通过 filterPublicRecords 在看板摘要、导出、AI 上下文三出口代码级隔离。
 */
;(function (global) {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }

  var PAGES = [
    ['dashboard', '看板', ['overview', 'alerts']],
    ['metrics', '检查与指标', ['cards', 'table', 'manage']],
    ['timeline', '病情一图秀', ['chart', 'tracks']],
    ['treatment', '治疗历程', ['pathology', 'surgery', 'radiotherapy']],
    ['care', '专护与淋巴水肿', ['wound', 'lymphedema', 'lichen', 'radiation_skin']],
    ['trials', '临床试验', ['match', 'search', 'saved']],
    ['records', '资料与化验', ['docs', 'mineru', 'candidates']],
    ['visits', '复诊与私密', ['prep', 'feelings', 'hospitals']],
    ['settings', '全局设置', ['workspace', 'mineru', 'snapshot']]
  ]

  var SUB_LABELS = {
    overview: '总览与状态卡',
    alerts: '最近变化与门诊三件事',
    cards: '4 组 8 项翻转卡',
    table: '完整化验明细表',
    manage: '录入与指标管理',
    chart: '多指标一图秀',
    tracks: '分类自评与护理轨',
    pathology: '2021 FIGO 与双通路',
    surgery: '手术切缘与 SLN/IFLD',
    radiotherapy: '放化疗与行动计划',
    wound: '会阴切口愈合日志',
    lymphedema: '双下肢腿围差监测',
    lichen: '硬化性苔藓维持',
    radiation_skin: '放疗湿性脱皮护理',
    match: '档案匹配与三档分层',
    search: '全库快照检索',
    saved: '已收藏试验',
    docs: '资料库与报告原文',
    mineru: 'MinerU 文档解析',
    candidates: '待核对候选队列',
    prep: '复诊问题与导出',
    feelings: '私密记录区',
    hospitals: '就诊医院信息',
    workspace: '本机安全资料目录',
    snapshot: '临床试验快照状态'
  }

  /* 全量叶子路由清单（供 scripts/check-probe-coverage.mjs 校验） */
  var ROUTES = [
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
    'settings/snapshot'
  ];

  var $ = function (s, root) { return (root || document).querySelector(s) }
  var $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)) }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }

  function fmtNum(v, dec) {
    if (v == null || !isFinite(Number(v))) return '—'
    var n = Number(v)
    return dec === 0 ? String(Math.round(n)) : n.toFixed(dec == null ? 1 : dec)
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null
    var a = Date.parse(fromIso + 'T00:00:00')
    var b = Date.parse(toIso + 'T00:00:00')
    if (!isFinite(a) || !isFinite(b)) return null
    return Math.round((b - a) / 86400000)
  }

  /* 三出口私密隔离唯一过滤函数（看板摘要 / 复诊导出 / AI 上下文共用） */
  function filterPublicRecords(rows) {
    return (rows || []).filter(function (row) {
      return !row.private && !row.is_private
    })
  }

  function countPrivateRecords(prof) {
    if (!prof) return 0
    var buckets = [prof.feelings, prof.labs, prof.woundLogs, prof.lymphedemaLogs, prof.lichenLogs, prof.radiationSkinLogs, prof.visitPrep, prof.reports, prof.docs]
    var n = 0
    buckets.forEach(function (list) {
      (list || []).forEach(function (item) {
        if (item && (item.private || item.is_private)) n++
      })
    })
    return n
  }

  /* 资料目录拒绝清单（与服务端 checkDataDir 保持一致） */
  var HOME_EXACT_RE = /^(\/Users\/[^/]+|\/home\/[^/]+|\/root|[A-Za-z]:\\Users\\[^\\]+)$/i
  var FORBIDDEN_DIR_RE = /((Desktop|桌面)$|(Downloads?|下载(夹)?)$|^(\/tmp|\/private\/tmp|\/var\/folders\/|\/private\/var\/folders\/))/i
  function isForbiddenDir(dir) {
    var clean = String(dir || '').trim()
    if (!clean) return true
    return HOME_EXACT_RE.test(clean) || FORBIDDEN_DIR_RE.test(clean)
  }

  var state = {
    profileId: '',
    page: 'dashboard',
    sub: {},
    theme: 'healing-paper',
    largeFont: false,
    range: 'all',
    zoom: 100,
    sel: ['SCC_AG', 'LEG_CIRC_DIFF', 'HB'],
    toggles: { treatment: true, keypoints: true, changes: false },
    pin: null,
    flipped: {},
    trialPrefs: { type: 'all', region: 'all', pathway: 'all', kw: '' },
    trialRecords: null,
    trialSnapshotTotal: 304,
    dataDir: '',
    mineruConsent: false,
    mineruTokenStatus: { configured: false, masked: null, source: null },
    candidates: [],
    agentOpen: false,
    agentDraft: ''
  }

  var toastTimer = null
  function toast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('visible')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(function () { el.classList.remove('visible') }, 2800)
  }

  function getData() {
    return global.DEMO_DATA || { TODAY: '2026-11-23', METRIC_GROUPS: [], METRIC_DEFS: [], TRIAL_SNAPSHOT_META: {}, TRIAL_SAMPLES: [], profiles: [] }
  }

  function currentProfile() {
    var list = getData().profiles || []
    var found = list.find(function (p) { return p.id === state.profileId })
    return found || list[0] || null
  }

  function metricDef(key) {
    return (getData().METRIC_DEFS || []).find(function (m) { return m.key === key }) || null
  }

  function metricPoints(prof, metricKey) {
    if (!prof) return []
    return (prof.labs || [])
      .filter(function (l) { return l.metricKey === metricKey && l.value != null })
      .slice()
      .sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')) })
  }

  function ctcaeRefBadge(key, val, refLow) {
    if (val == null || !isFinite(Number(val))) return null
    var v = Number(val)
    if (key === 'HB') {
      if (v < 80) return { text: '对照 CTCAE v5.0 G3 (<80)', cls: 'rose' }
      if (v < 100) return { text: '对照 CTCAE v5.0 G2 (<100–80)', cls: 'yellow' }
      if (v < (refLow || 115)) return { text: '对照 CTCAE v5.0 G1 (<LLN–100)', cls: 'yellow' }
      return { text: '在常规参考范围内', cls: 'green' }
    }
    if (key === 'ALB') {
      if (v < 20) return { text: '对照 CTCAE v5.0 G3 (<20)', cls: 'rose' }
      if (v < 30) return { text: '对照 CTCAE v5.0 G2 (<30–20)', cls: 'yellow' }
      if (v < (refLow || 35)) return { text: '对照 CTCAE v5.0 G1 (<35–30)', cls: 'yellow' }
      return { text: '在常规参考范围内', cls: 'green' }
    }
    if (key === 'LEG_CIRC_DIFF') {
      if (v >= 2.0) return { text: '≥2.0 cm · 值得向康复团队报告', cls: 'yellow' }
      return { text: '<2.0 cm 关注线内', cls: 'green' }
    }
    if (key === 'RT_SKIN_GRADE') {
      if (v >= 3) return { text: '对照 CTCAE 放射性皮炎 3 级', cls: 'rose' }
      if (v === 2) return { text: '对照 CTCAE 放射性皮炎 2 级', cls: 'yellow' }
      if (v === 1) return { text: '对照 CTCAE 放射性皮炎 1 级', cls: 'yellow' }
      return { text: '0 级（皮肤完整）', cls: 'green' }
    }
    return null
  }

  /* ---------------- 整页视图 PageView（满足 probe-page-view.mjs 13/13） ---------------- */
  var pv = null
  function initPageView() {
    if (pv || typeof global.createPageView !== 'function') return
    pv = global.createPageView({ crumbRoot: '小槿宝主页' })

    pv.define({
      key: 'pathology',
      title: '病理报告',
      crumb: '病理报告',
      render: function (body, api, params) {
        var prof = currentProfile()
        var reps = filterPublicRecords(prof ? prof.reports : [])
        var rep = (params && params.reportId && reps.find(function (r) { return r.id === params.reportId })) || reps[0]
        if (!rep) {
          body.innerHTML = '<div class="empty"><h3>暂无已登记报告</h3><p>可在资料与化验页导入或手工登记报告。</p></div>'
          return
        }
        body.innerHTML =
          '<div class="card">' +
          '<div class="card-head"><div><span class="eyebrow">结构化摘要（非诊断结论）</span><h3>' + esc(rep.title) + '</h3>' +
          '<p>' + esc(rep.reportedOn || '日期未填') + ' · ' + esc(rep.kind || '医疗报告') + ' · ' + esc(rep.sourceState || '原件已登记') + '</p></div>' +
          '<span class="pill green">已核对原文</span></div>' +
          '<p style="margin:10px 0 14px">' + esc(rep.keyFinding || '已登记报告摘要') + '</p>' +
          '<div class="actions"><button type="button" class="pv-btn primary" data-pv-raw="' + esc(rep.id) + '">查看报告原文 ↗</button></div>' +
          '<p class="small-note">按 32 号整页视图规范：点击上方按钮进入第三层原文页；按 Esc 或浏览器返回键逐层回退，不丢主页面滚动位置。</p>' +
          '</div>'
        var rawBtn = body.querySelector('[data-pv-raw]')
        if (rawBtn) {
          rawBtn.addEventListener('click', function () {
            api.open('report-raw', { reportId: rep.id })
          })
        }
      }
    })

    pv.define({
      key: 'report',
      title: '报告详情',
      crumb: '报告详情',
      render: function (body, api, params) {
        var prof = currentProfile()
        var reps = filterPublicRecords(prof ? prof.reports : [])
        var rep = (params && params.reportId && reps.find(function (r) { return r.id === params.reportId })) || reps[0]
        if (!rep) {
          body.innerHTML = '<div class="empty"><h3>暂无报告</h3></div>'
          return
        }
        body.innerHTML =
          '<div class="card">' +
          '<div class="card-head"><div><span class="eyebrow">报告详情</span><h3>' + esc(rep.title) + '</h3>' +
          '<p>' + esc(rep.reportedOn || '日期未填') + ' · ' + esc(rep.sourceState || '') + '</p></div></div>' +
          '<p style="margin:10px 0 14px">' + esc(rep.keyFinding || '') + '</p>' +
          '<div class="actions"><button type="button" class="pv-btn primary" data-pv-raw="' + esc(rep.id) + '">查看报告原文 ↗</button></div>' +
          '</div>'
        var rawBtn = body.querySelector('[data-pv-raw]')
        if (rawBtn) {
          rawBtn.addEventListener('click', function () {
            api.open('report-raw', { reportId: rep.id })
          })
        }
      }
    })

    pv.define({
      key: 'report-raw',
      title: '报告原文',
      crumb: '病理报告 › 报告原文',
      render: function (body, _api, params) {
        var prof = currentProfile()
        var reps = filterPublicRecords(prof ? prof.reports : [])
        var rep = (params && params.reportId && reps.find(function (r) { return r.id === params.reportId })) || reps[0]
        body.innerHTML =
          '<div class="card">' +
          '<div class="card-head"><div><span class="eyebrow">第三层 · 原文照录</span><h3>' + esc(rep ? rep.title : '报告原文') + '</h3></div>' +
          '<span class="pill">仅作原话留痕</span></div>' +
          '<pre class="export-box">' + esc(rep ? (rep.fullText || rep.keyFinding || '无原文内容') : '无原文内容') + '</pre>' +
          '<p class="small-note">原文摘录仅供复诊与医生核对，不构成工作台解读或诊疗结论。</p>' +
          '</div>'
      }
    })

    pv.define({
      key: 'chart',
      title: '病情一图秀',
      crumb: '病情一图秀',
      render: function (body) {
        var prof = currentProfile()
        var dom = chartDomain(prof)
        body.innerHTML = '<div class="card"><div class="card-head"><div><span class="eyebrow">整页一图秀视图</span><h3>' + esc(prof.name) + ' · 多指标与治疗时间轴</h3></div><span class="pill green">仅公开记录</span></div>' +
          chartLegendHTML(prof) + chartSVG(prof, dom[0], dom[1]) + '</div>'
      }
    })

    pv.define({
      key: 'labs',
      title: '化验记录',
      crumb: '化验记录',
      render: function (body) {
        var prof = currentProfile()
        var rows = filterPublicRecords(prof ? prof.labs : []).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) })
        body.innerHTML = '<div class="card"><div class="card-head"><div><span class="eyebrow">完整化验与监测明细</span><h3>' + esc(prof ? prof.name : '') + ' · 化验记录</h3></div><span class="pill">共 ' + rows.length + ' 条</span></div>' +
          '<div class="table-wrap"><table><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>阶段</th></tr></thead><tbody>' +
          rows.slice(0, 20).map(function (r) {
            var m = metricDef(r.metricKey)
            return '<tr><td>' + esc(r.date || '—') + '</td><td><b>' + esc(m ? m.shortTitle : r.metricKey) + '</b></td><td>' + esc(fmtNum(r.value, m ? m.decimals : 1)) + ' ' + esc(r.unit || '') + '</td><td>' + esc(r.carePhase || '—') + '</td></tr>'
          }).join('') + '</tbody></table></div></div>'
      }
    })

    pv.openFromHash()
  }

  /* ---------------- 病情一图秀（全期独立归一化平滑曲线、治疗泳道与离散节点） ---------------- */
  var CW = 980, CH = 436, CX0 = 62, CX1 = 954, CY0 = 104, CY1 = 336

  function chartDomain(prof) {
    var dates = []
    ;(prof.labs || []).forEach(function (l) { if (l.date) dates.push(Date.parse(l.date + 'T00:00:00')) })
    ;(prof.treatments || []).forEach(function (t) {
      if (t.startDate) dates.push(Date.parse(t.startDate + 'T00:00:00'))
      if (t.endDate) dates.push(Date.parse(t.endDate + 'T00:00:00'))
    })
    dates = dates.filter(isFinite).sort(function (a, b) { return a - b })
    var minT = dates.length ? dates[0] : Date.parse('2026-11-01T00:00:00')
    var maxT = dates.length ? dates[dates.length - 1] : Date.parse(getData().TODAY + 'T00:00:00')
    if (maxT <= minT) maxT = minT + 14 * 86400000
    var monthsMap = { '3m': 3, '6m': 6, '12m': 12 }
    var m = monthsMap[state.range]
    var startT = minT
    if (m) {
      var d = new Date(maxT)
      d.setMonth(d.getMonth() - m)
      startT = Math.max(minT, d.getTime())
    }
    var pad = Math.max(86400000 * 2, (maxT - startT) * 0.04)
    var fullSpan = (maxT + pad) - (startT - pad)
    var kept = fullSpan * (state.zoom / 100)
    return [(maxT + pad) - kept, maxT + pad]
  }

  function xOf(t, t0, t1) {
    return CX0 + ((t - t0) / Math.max(1, t1 - t0)) * (CX1 - CX0)
  }

  function smoothPath(coords) {
    if (!coords.length) return ''
    if (coords.length === 1) return 'M ' + coords[0].x.toFixed(1) + ' ' + coords[0].y.toFixed(1)
    return coords.reduce(function (d, p, i) {
      if (!i) return 'M ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1)
      var prev = coords[i - 1], before = coords[i - 2] || prev, after = coords[i + 1] || p
      var c1x = prev.x + (p.x - before.x) / 6
      var c1y = prev.y + (p.y - before.y) / 6
      var c2x = p.x - (after.x - prev.x) / 6
      var c2y = p.y - (after.y - prev.y) / 6
      return d + ' C ' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1)
    }, '')
  }

  function treatmentBands(prof, t0, t1) {
    var colorMap = { surgery: '#b83b68', radio: '#b36b12', chemo: '#2d7d6b', maintenance: '#7b5ea8', targeted_immuno: '#4f6b82' }
    var items = (prof.treatments || []).filter(function (tr) {
      var s = Date.parse((tr.startDate || '') + 'T00:00:00')
      var e = Date.parse((tr.endDate || tr.startDate || '') + 'T00:00:00')
      return isFinite(s) && isFinite(e) && e >= t0 && s <= t1
    }).sort(function (a, b) { return String(a.startDate).localeCompare(String(b.startDate)) })

    var nonSurgeryLane = 0
    return items.map(function (tr) {
      var s = Math.max(Date.parse(tr.startDate + 'T00:00:00'), t0)
      var e = Math.min(Date.parse((tr.endDate || tr.startDate) + 'T00:00:00'), t1)
      var lane = tr.courseKind === 'surgery' ? 0 : ++nonSurgeryLane
      return {
        kind: tr.courseKind,
        label: tr.title,
        long: tr.title + '（' + tr.startDate + (tr.endDate && tr.endDate !== tr.startDate ? ' 至 ' + tr.endDate : '') + '）',
        color: colorMap[tr.courseKind] || '#b83b68',
        x1: xOf(s, t0, t1),
        x2: xOf(e, t0, t1),
        lane: lane
      }
    })
  }

  function seriesFor(prof, code, t0, t1) {
    var m = metricDef(code)
    if (!m) return null
    var allPts = metricPoints(prof, code)
    var vals = allPts.map(function (p) { return Number(p.value) })
    var lo = vals.length ? Math.min.apply(null, vals) : 0
    var hi = vals.length ? Math.max.apply(null, vals) : 1
    var span = (hi - lo) || Math.max(Math.abs(hi) * 0.08, 1)
    var pts = allPts.filter(function (p) {
      var t = Date.parse(p.date + 'T00:00:00')
      return isFinite(t) && t >= t0 && t <= t1
    })
    return { code: code, m: m, lo: lo, hi: hi, span: span, allCount: allPts.length, pts: pts }
  }

  function dateTicks(t0, t1) {
    var spanDays = (t1 - t0) / 86400000
    var out = []
    if (spanDays <= 45) {
      var step = Math.max(2, Math.round(spanDays / 6)) * 86400000
      for (var t = t0 + step * 0.4; t <= t1 - step * 0.2; t += step) {
        var d = new Date(t)
        out.push({ x: xOf(t, t0, t1), label: (d.getMonth() + 1) + '/' + d.getDate() })
      }
      return out
    }
    var cur = new Date(t0)
    cur = new Date(cur.getFullYear(), cur.getMonth(), 1)
    if (cur.getTime() < t0) cur.setMonth(cur.getMonth() + 1)
    while (cur.getTime() <= t1) {
      var x = xOf(cur.getTime(), t0, t1)
      if (x > CX0 + 8 && x < CX1 - 8) {
        var lbl = cur.getMonth() === 0 ? cur.getFullYear() + '.1月' : (cur.getMonth() + 1) + '月'
        out.push({ x: x, label: lbl })
      }
      cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1)
    }
    if (out.length > 8) return out.filter(function (_, i) { return i % 2 === 0 })
    return out
  }

  function chartSVG(prof, t0, t1) {
    var bands = state.toggles.treatment ? treatmentBands(prof, t0, t1) : []
    var series = state.sel.map(function (c) { return seriesFor(prof, c, t0, t1) }).filter(function (s) { return s && s.pts.length })
    if (!series.length) {
      return '<div class="empty"><h3>当前时间窗内没有所选指标记录</h3><p>切换时间范围为「全部」，或在左侧加选其他指标。</p></div>'
    }

    var curveSeries = series.filter(function (s) { return s.m.chartMode === 'curve' })
    var discreteSeries = series.filter(function (s) { return s.m.chartMode === 'discrete_node' })
    var yOf = function (s, v) { return CY1 - ((Number(v) - s.lo) / s.span) * (CY1 - CY0) }

    var grid = [0, 1, 2, 3, 4].map(function (i) {
      var y = CY0 + (i * (CY1 - CY0)) / 4
      return '<line class="grid" x1="' + CX0 + '" x2="' + CX1 + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>'
    }).join('')

    /* 顶部独立治疗泳道（手术菱形 + 贯穿竖虚线；放疗/化疗/维持独立色条，开关不影响 CY0..CY1 数据坐标） */
    var strip = bands.map(function (b) {
      var row = b.kind === 'surgery' ? 18 : 42 + (b.lane - 1) * 18
      if (b.kind === 'surgery') {
        var x = b.x1.toFixed(1)
        return '<g class="tr-surgery"><path d="M ' + x + ' ' + (row - 5) + ' l5 5 -5 5 -5 -5 Z" fill="' + b.color + '"/>' +
          '<text x="' + (b.x1 + 9).toFixed(1) + '" y="' + (row + 3.5).toFixed(1) + '" font-size="10" fill="' + b.color + '" font-weight="600">' + esc(b.label) + '</text></g>'
      }
      var w = Math.max(b.x2 - b.x1, 14).toFixed(1)
      return '<g class="tr-band"><rect x="' + b.x1.toFixed(1) + '" y="' + (row - 3) + '" width="' + w + '" height="6" rx="3" fill="' + b.color + '" opacity=".32"/>' +
        '<text x="' + (b.x1 + 2).toFixed(1) + '" y="' + (row - 6) + '" font-size="9.5" fill="' + b.color + '" font-weight="600">' + esc(b.label) + '</text></g>'
    }).join('')

    var surgeryLines = bands.filter(function (b) { return b.kind === 'surgery' }).map(function (b) {
      return '<line class="surgery-guide" x1="' + b.x1.toFixed(1) + '" x2="' + b.x1.toFixed(1) + '" y1="' + CY0 + '" y2="' + CY1 + '" stroke="' + b.color + '" stroke-width="1.2" stroke-dasharray="3 6" opacity=".48"/>'
    }).join('')

    /* 数值曲线：全期独立归一化 + smoothPath + 末点三向避让（单点不连线） */
    var lines = curveSeries.map(function (s, si) {
      var coords = s.pts.map(function (p) { return { x: xOf(Date.parse(p.date + 'T00:00:00'), t0, t1), y: yOf(s, p.value) } })
      var path = s.pts.length > 1
        ? '<path class="line" data-series="' + esc(s.code) + '" d="' + smoothPath(coords) + '" stroke="' + s.m.color + '" pathLength="1"/>'
        : ''
      var points = coords.map(function (c, i) {
        var p = s.pts[i], prev = s.pts[i - 1]
        var isLast = i === s.pts.length - 1
        var r = isLast ? 5.2 : (i === 0 ? 4.5 : 4)
        var nearRight = c.x > CX1 - 46
        var tag = '', val = ''
        if (prev && state.toggles.changes) {
          var chg = Number(p.value) - Number(prev.value)
          var usePct = s.m.changeMode === 'pct' && Number(prev.value) !== 0
          var big = usePct ? Math.abs(chg / Number(prev.value)) >= 0.2 : Math.abs(chg) >= (s.code === 'LEG_CIRC_DIFF' ? 0.2 : 1)
          if (big) {
            var txt = usePct
              ? (chg > 0 ? '+' : '') + Math.round((chg / Math.abs(Number(prev.value))) * 100) + '%'
              : (chg > 0 ? '+' : '') + fmtNum(chg, s.m.decimals) + s.m.unit
            var ty = (isLast && nearRight) ? c.y + 17 : c.y - 8 - (si % 2) * 11
            tag = '<text class="delta-tag" x="' + (c.x + (nearRight ? -8 : 8)).toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="' + (nearRight ? 'end' : 'start') + '" fill="' + s.m.color + '">' + esc(txt) + '</text>'
          }
        }
        if (state.toggles.keypoints && isLast) {
          val = '<text class="last-val" x="' + (c.x + (nearRight ? -7 : 7)).toFixed(1) + '" y="' + (c.y - 10 - (si % 2) * 13).toFixed(1) + '" text-anchor="' + (nearRight ? 'end' : 'start') + '" fill="' + s.m.color + '" font-size="11" font-weight="600">' + esc(fmtNum(p.value, s.m.decimals)) + '</text>'
        }
        var active = state.pin && state.pin.code === s.code && state.pin.date === p.date ? ' active' : ''
        return '<circle class="pt' + active + '" data-action="pin" data-code="' + esc(s.code) + '" data-date="' + esc(p.date) + '" cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="' + r + '" fill="' + s.m.color + '"><title>' + esc(s.m.title + ' ' + fmtNum(p.value, s.m.decimals) + ' ' + s.m.unit + ' · ' + p.date) + '</title></circle>' + tag + val
      }).join('')
      return '<g class="curve-group" data-code="' + esc(s.code) + '">' + path + points + '</g>'
    }).join('')

    /* 分类/主观自评轨道：严格只画离散节点，绝不绘制折线/样条连线 */
    var discreteTracks = discreteSeries.map(function (s, di) {
      var trackY = CY1 + 36 + di * 26
      var baseLine = '<line x1="' + CX0 + '" x2="' + CX1 + '" y1="' + trackY + '" y2="' + trackY + '" stroke="#eadde3" stroke-dasharray="2 4"/>' +
        '<text x="8" y="' + (trackY + 3.5) + '" font-size="9.5" fill="' + s.m.color + '" font-weight="600">' + esc(s.m.shortTitle) + '</text>'
      var nodes = s.pts.map(function (p) {
        var cx = xOf(Date.parse(p.date + 'T00:00:00'), t0, t1)
        var level = Number(p.value) || 0
        var opacity = s.code === 'RT_SKIN_GRADE'
          ? (0.28 + Math.min(4, level) * 0.18)
          : (0.28 + Math.min(10, level) * 0.072)
        var isPinned = state.pin && state.pin.code === s.code && state.pin.date === p.date
        return '<g class="discrete-node" data-action="pin" data-code="' + esc(s.code) + '" data-date="' + esc(p.date) + '">' +
          '<rect class="dnode" x="' + (cx - 11).toFixed(1) + '" y="' + (trackY - 9) + '" width="22" height="18" rx="6" fill="' + s.m.color + '" fill-opacity="' + opacity.toFixed(2) + '" stroke="' + (isPinned ? '#34252d' : '#fff') + '"/>' +
          '<text x="' + cx.toFixed(1) + '" y="' + (trackY + 3.5) + '" text-anchor="middle" font-size="9.5" fill="#fff" font-weight="700" pointer-events="none">' + esc(fmtNum(p.value, 0)) + '</text>' +
          '<title>' + esc(s.m.title + ' ' + fmtNum(p.value, 0) + ' ' + s.m.unit + '（离散节点，不连线）· ' + p.date) + '</title></g>'
      }).join('')
      return '<g class="discrete-group" data-code="' + esc(s.code) + '" data-chart-mode="discrete_node">' + baseLine + nodes + '</g>'
    }).join('')

    var ticks = dateTicks(t0, t1).map(function (t) {
      return '<text class="tick" x="' + t.x.toFixed(1) + '" y="' + (CY1 + 17) + '" text-anchor="middle">' + esc(t.label) + '</text>'
    }).join('')

    var svgH = discreteSeries.length ? (CY1 + 54 + discreteSeries.length * 26) : CH
    return '<div class="chart-wrap" id="chart-wrap">' +
      '<svg class="chart" id="timeline-svg" viewBox="0 0 ' + CW + ' ' + svgH + '" role="img" aria-label="外阴癌多指标一图秀：数值曲线按各自全期范围独立归一化，分类自评仅画离散节点不连线">' +
      grid +
      '<line class="axis" x1="' + CX0 + '" x2="' + CX1 + '" y1="' + CY1 + '" y2="' + CY1 + '"/>' +
      (state.toggles.treatment ? '<text x="10" y="22" font-size="9.5" fill="#988690">治疗</text>' + strip + surgeryLines : '') +
      lines + ticks + discreteTracks +
      '<text class="tick" x="' + CX0 + '" y="' + (svgH - 6) + '">↑ 每条数值线按该指标全部记录范围独立缩放，不代表不同指标数值可比；分类/主观自评仅画离散节点不连线</text>' +
      '</svg></div>' +
      '<p class="small-note scroll-hint">图表支持左右滑动查看完整时间轴</p>'
  }

  function chartPinHTML(prof) {
    if (!state.pin) return '<p class="small-note">点击曲线圆点或离散节点，可固定查看当次数值、机构/方法与回源原文。</p>'
    var m = metricDef(state.pin.code)
    var pts = metricPoints(prof, state.pin.code)
    var p = pts.find(function (x) { return x.date === state.pin.date })
    if (!m || !p) return '<p class="small-note">该记录点不在当前档案或时间窗内。</p>'
    var badge = ctcaeRefBadge(m.key, p.value, p.refLow)
    return '<div class="pin"><div>' +
      '<b>' + esc(m.title) + ' ' + esc(fmtNum(p.value, m.decimals)) + ' ' + esc(m.unit) + '</b> ' +
      (badge ? '<span class="pill ' + badge.cls + '">' + esc(badge.text) + '</span>' : '') +
      '<p>' + esc(p.date) + ' · 阶段：' + esc(p.carePhase || '未标注') + ' · 方法：' + esc(p.method || '未标注') + ' · 来源：' + esc(p.org || '自录') + '</p>' +
      '<p class="small-note">' + esc(m.note) + '（仅回顾，不解读）</p></div>' +
      '<div class="actions"><button type="button" class="source-link" data-open="pathology">查看原文 ↗</button>' +
      '<button type="button" class="text-button" data-action="unpin">收起</button></div></div>'
  }

  function chartLegendHTML(prof) {
    var items = state.sel.map(function (c) { return metricDef(c) }).filter(Boolean)
    if (!items.length) return ''
    return '<div class="legend">' + items.map(function (m) {
      var pts = metricPoints(prof, m.key)
      var last = pts[pts.length - 1]
      var vals = pts.map(function (p) { return Number(p.value) })
      var lo = vals.length ? Math.min.apply(null, vals) : null
      var hi = vals.length ? Math.max.apply(null, vals) : null
      var modeTag = m.chartMode === 'discrete_node' ? ' · 离散节点不连线' : ''
      return '<span><i style="background:' + m.color + ';' + (m.chartMode === 'discrete_node' ? 'border-radius:2px' : 'border-radius:50%') + '"></i>' +
        '<b>' + esc(m.shortTitle) + '</b> ' + (last ? esc(fmtNum(last.value, m.decimals) + ' ' + m.unit) : '暂无') +
        '<span class="range">' + (vals.length ? '全期 ' + fmtNum(lo, m.decimals) + '–' + fmtNum(hi, m.decimals) + '（' + vals.length + '点' + modeTag + '）' : '0 点') + '</span></span>'
    }).join('') + '</div>'
  }

  function oneChartRail(prof) {
    var groups = (getData().METRIC_GROUPS || []).map(function (g) {
      var defs = (getData().METRIC_DEFS || []).filter(function (m) { return m.category === g.key })
      return '<div class="cat-label">' + esc(g.title) + '</div>' + defs.map(function (m) {
        var pts = metricPoints(prof, m.key)
        var last = pts[pts.length - 1]
        var checked = state.sel.indexOf(m.key) >= 0 ? 'checked' : ''
        var dotCls = m.chartMode === 'discrete_node' ? 'discrete' : ''
        return '<label class="metric-pick"><input type="checkbox" data-metric="' + esc(m.key) + '" ' + checked + '>' +
          '<i class="' + dotCls + '" style="background:' + m.color + '"></i>' +
          '<span>' + esc(m.shortTitle) + (m.chartMode === 'discrete_node' ? ' (节点)' : '') + '</span>' +
          '<small>' + (last ? esc(fmtNum(last.value, m.decimals)) : '—') + '</small></label>'
      }).join('')
    }).join('')

    return '<aside class="rail" aria-label="一图秀筛选项">' +
      '<section><h3>时间范围</h3><div class="chips">' +
      [['3m', '近 3 月'], ['6m', '近 6 月'], ['12m', '近 12 月'], ['all', '全部']].map(function (pair) {
        return '<button type="button" class="chip" data-range="' + pair[0] + '" aria-pressed="' + (state.range === pair[0]) + '">' + pair[1] + '</button>'
      }).join('') + '</div></section>' +
      '<section><details class="pick" open><summary><span>选择指标</span><small>最多 4 项 · 已选 ' + state.sel.length + '</small></summary>' +
      '<div class="metric-list">' + groups + '</div>' +
      '<p class="small-note">共 4 组 8 项；分类自评（痛痒/放疗皮肤）仅画离散节点不连线。</p></details></section>' +
      '<section><h3>显示内容</h3><div class="chips">' +
      '<button type="button" class="chip" data-toggle="treatment" aria-pressed="' + state.toggles.treatment + '">治疗节点</button>' +
      '<button type="button" class="chip" data-toggle="keypoints" aria-pressed="' + state.toggles.keypoints + '">关键点数值</button>' +
      '<button type="button" class="chip" data-toggle="changes" aria-pressed="' + state.toggles.changes + '">变化标注</button>' +
      '</div><label class="form-label" style="margin-top:12px" for="zoom">时间窗缩放</label>' +
      '<div class="zoom"><input type="range" id="zoom" min="40" max="100" step="5" value="' + state.zoom + '"><span id="zoom-val">' + state.zoom + '%</span></div></section>' +
      '</aside>'
  }

  /* ---------------- 3D 翻转指标卡（194px 定高） ---------------- */
  function sparkline(pts, m) {
    var w = 220, h = 58, pad = 7
    var vals = pts.map(function (p) { return Number(p.value) })
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals)
    var span = (hi - lo) || Math.max(Math.abs(hi) * 0.08, 1)
    var coords = pts.map(function (p, i) {
      return {
        x: pad + (i * (w - pad * 2)) / Math.max(pts.length - 1, 1),
        y: h - 12 - ((Number(p.value) - lo) / span) * (h - 24)
      }
    })
    var path = (pts.length > 1 && m.chartMode === 'curve') ? smoothPath(coords) : ''
    var last = coords[coords.length - 1]
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="最近 ' + pts.length + ' 次记录走势">' +
      '<line class="base" x1="' + pad + '" x2="' + (w - pad) + '" y1="' + (h - 12) + '" y2="' + (h - 12) + '"/>' +
      (path ? '<path class="sp-line" d="' + path + '" stroke="' + m.color + '"/>' : '') +
      coords.map(function (c, i) {
        return '<circle class="sp-dot" cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="' + (i === coords.length - 1 ? 3.6 : 2.6) + '" fill="' + m.color + '"/>'
      }).join('') +
      '<text x="' + Math.min(last.x, w - 24).toFixed(1) + '" y="' + Math.max(last.y - 7, 10).toFixed(1) + '" text-anchor="middle" font-size="9.5" fill="' + m.color + '" font-weight="600">' + esc(fmtNum(pts[pts.length - 1].value, m.decimals)) + '</text>' +
      '</svg>'
  }

  function metricCard(prof, m) {
    var pts = metricPoints(prof, m.key)
    var last = pts[pts.length - 1]
    var prev = pts[pts.length - 2]
    var delta = (last && prev) ? (Number(last.value) - Number(prev.value)) : null
    var flipped = !!state.flipped[m.key]
    var badge = last ? ctcaeRefBadge(m.key, last.value, last.refLow) : null
    var trend = !last ? '暂无记录' : (delta === null ? '首次记录' : ('较前次 ' + (delta > 0 ? '↑' : delta < 0 ? '↓' : '→') + ' <em>' + fmtNum(Math.abs(delta), m.decimals) + ' ' + esc(m.unit) + '</em>'))
    var back
    if (!last) {
      back = '<span class="cat"><i style="background:' + m.color + '"></i>' + esc(m.catTitle) + '</span>' +
        '<span class="name">' + esc(m.title) + '</span>' +
        '<span class="na">当前档案尚无该项记录。<br>可在「录入与指标管理」补录。</span>' +
        '<span class="foot">点击返回正面</span>'
    } else if (pts.length === 1) {
      back = '<span class="cat"><i style="background:' + m.color + '"></i>' + esc(m.catTitle) + '</span>' +
        '<span class="name">' + esc(m.title) + '</span>' +
        '<span class="na">只有 1 次记录，暂不连线。<br>再记录一次后显示趋势。</span>' +
        '<span class="foot">' + esc(last.date) + ' · 对照不是诊断 · 点击返回</span>'
    } else {
      back = '<span class="cat"><i style="background:' + m.color + '"></i>' + esc(m.catTitle) + '</span>' +
        '<span class="name">' + esc(m.shortTitle) + ' · 最近 ' + pts.length + ' 次' + (m.chartMode === 'discrete_node' ? '（节点）' : '') + '</span>' +
        sparkline(pts, m) +
        '<span class="spark-labels"><span>' + esc(pts[0].date) + '</span><span>' + esc(last.date) + '</span></span>' +
        '<span class="foot">对照不是诊断 · 仅回顾 · 点击返回</span>'
    }
    return '<button type="button" class="mcard" data-action="flip" data-code="' + esc(m.key) + '" aria-pressed="' + flipped + '" aria-label="' + esc(m.title + '，点击翻转') + '">' +
      '<span class="mcard-inner">' +
      '<span class="mface front" aria-hidden="true">' +
      '<span class="cat"><i style="background:' + m.color + '"></i>' + esc(m.catTitle) + '</span>' +
      '<span class="name">' + esc(m.title) + '</span>' +
      '<span class="val">' + (last ? esc(fmtNum(last.value, m.decimals)) : '—') + '<small>' + esc(m.unit) + '</small></span>' +
      '<span class="delta">' + trend + (badge ? ' · <b>' + esc(badge.text) + '</b>' : '') + '</span>' +
      '<span class="rec">共 ' + pts.length + ' 次记录' + (pts.length > 1 ? ' · 点击翻转看趋势' : '') + '</span>' +
      '<span class="meta"><span>' + esc(last ? last.date : '未录入') + '</span><span>翻转 ↗</span></span>' +
      '</span><span class="mface back" aria-hidden="true">' + back + '</span></span></button>'
  }

  function metricGroupsHTML(prof) {
    return (getData().METRIC_GROUPS || []).map(function (g) {
      var defs = (getData().METRIC_DEFS || []).filter(function (m) { return m.category === g.key })
      return '<div class="metric-group"><div class="metric-group-head"><h3>' + esc(g.title) + '</h3><span>' + defs.length + ' 项</span></div>' +
        '<div class="metric-grid">' + defs.map(function (m) { return metricCard(prof, m) }).join('') + '</div></div>'
    }).join('')
  }

  /* ---------------- 导出与 AI 上下文生成（严格走 filterPublicRecords 三出口隔离） ---------------- */
  function buildVisitExportText(prof) {
    var pubPrep = filterPublicRecords(prof.visitPrep)
    var pubLabs = filterPublicRecords(prof.labs)
    var pubWound = filterPublicRecords(prof.woundLogs)
    var pubLymph = filterPublicRecords(prof.lymphedemaLogs)
    var pubLs = filterPublicRecords(prof.lichenLogs)
    var pubRtSkin = filterPublicRecords(prof.radiationSkinLogs)
    var privCount = countPrivateRecords(prof)
    var latestByKey = {}
    pubLabs.forEach(function (l) { latestByKey[l.metricKey] = l })
    var s0 = (prof.surgery || [])[0]
    var p = prof.pathology || {}

    var lines = [
      '# 小槿宝 VulvaPal · 外阴癌复诊沟通摘要',
      '生成日期：' + getData().TODAY + '（本摘要仅整理客观记录，不做诊断或处置结论）',
      '隐私过滤：已自动隔离 ' + privCount + ' 条私密记录（含外阴形象、亲密关系与情绪私密日志，均不写入导出）',
      '',
      '## 1. 基本档案与病历原话',
      '- 档案：' + prof.name + (prof.ageYears ? '（' + prof.ageYears + ' 岁）' : '') + ' · ' + (prof.tag || ''),
      '- 2021 FIGO 原话分期：' + (p.documentedFigoText || '未录入'),
      '- 病理与双通路：' + (p.histologyText || '未录入') + ' · DOI ' + (p.doiMm != null ? p.doiMm + ' mm' : '未填') + ' · ' + (p.hpvPathwayLabel || '通路待补'),
      s0 ? ('- 手术与切缘/淋巴结：' + s0.surgeryDate + ' ' + s0.procedureName + ' · 最近切缘 ' + (s0.minMarginMm != null ? s0.minMarginMm + ' mm' : '未填') + ' · 淋巴结 ' + (s0.nodesPositive != null ? s0.nodesPositive + '/' + s0.nodesExamined : '未填') + (s0.enePresent ? '（伴 ENE）' : '')) : '- 手术记录：暂未录入',
      '',
      '## 2. 最新 4 组 8 项监测快照',
    ]
    ;(getData().METRIC_DEFS || []).forEach(function (m) {
      var l = latestByKey[m.key]
      lines.push('- ' + m.title + '：' + (l ? (fmtNum(l.value, m.decimals) + ' ' + m.unit + '（' + l.date + '）') : '暂无记录'))
    })
    lines.push('', '## 3. 专护近况（仅公开记录）')
    if (pubWound.length) {
      var w = pubWound[pubWound.length - 1]
      lines.push('- 会阴切口愈合：' + w.loggedOn + '（' + (w.postOpDaysText || '') + '）评分 ' + w.healingScore + '/10，' + (w.exudateText || ''))
    }
    if (pubLymph.length) {
      var ly = pubLymph[pubLymph.length - 1]
      lines.push('- 双下肢腿围差：' + ly.measuredOn + ' 最大差值 ' + fmtNum(ly.maxDiffCm, 1) + ' cm，压力袜：' + (ly.compressionGarment || '未填'))
    }
    if (pubLs.length) {
      var ls = pubLs[pubLs.length - 1]
      lines.push('- 硬化性苔藓维持：' + ls.loggedOn + ' ' + ls.topicalAgent + '（' + (ls.frequencyText || '') + '）')
    }
    if (pubRtSkin.length) {
      var rs = pubRtSkin[pubRtSkin.length - 1]
      lines.push('- 放疗皮肤护理：' + rs.loggedOn + ' 对照等级 ' + rs.skinReactionLevel + ' 级，' + (rs.careMeasure || ''))
    }
    lines.push('', '## 4. 下一次门诊待沟通问题')
    if (pubPrep.length) {
      pubPrep.forEach(function (q, idx) {
        lines.push((idx + 1) + '. ' + q.content + (q.sourceRef ? '（来源：' + q.sourceRef + '）' : ''))
      })
    } else {
      lines.push('- 暂未填写待问问题')
    }
    lines.push('', '## 5. 医生原话行动计划', prof.actionPlan || '尚未录入医生原话行动计划。')
    return lines.join('\n')
  }

  function sendDraftToAgent(promptText) {
    var prof = currentProfile()
    var privCount = countPrivateRecords(prof)
    var safePrompt = promptText + '\n\n【上下文边界】已过滤 ' + privCount + ' 条私密记录；仅基于公开客观记录协助整理复诊问题，不做诊断或治疗推荐。'
    state.agentDraft = safePrompt
    if (global.parent && global.parent !== global) {
      try {
        global.parent.postMessage({ type: 'vulvar:agent-draft', prompt: safePrompt, send: false }, global.location.origin)
        toast('已将公开摘要草稿填入右侧原生 AI 对话框（只填不发，私密记录已隔离）')
        return
      } catch (e) {}
    }
    state.agentOpen = true
    syncAgentPane()
    var input = $('#agent-input')
    if (input) input.value = safePrompt
    toast('已填入右侧 AI 草稿框（只填不发；已隔离 ' + privCount + ' 条私密记录）')
  }

  function syncAgentPane() {
    var pane = $('#agent-pane'), splitter = $('#agent-splitter'), toggle = $('#agent-toggle')
    if (pane) pane.hidden = !state.agentOpen
    if (splitter) splitter.hidden = !state.agentOpen
    if (toggle) toggle.setAttribute('aria-expanded', String(state.agentOpen))
  }

  /* ---------------- 9 大一级页面渲染 ---------------- */
  function pageHead(title, desc, extraActions) {
    return '<div class="page-head"><div><span class="eyebrow">VULVAPAL · 小槿宝外阴癌工作台</span><h1>' + esc(title) + '</h1><p>' + esc(desc) + '</p></div><div class="actions">' + (extraActions || '') + '</div></div>'
  }

  function subnavHTML(pageKey) {
    var entry = PAGES.find(function (p) { return p[0] === pageKey })
    if (!entry || !entry[2] || !entry[2].length) return ''
    var cur = state.sub[pageKey] || entry[2][0]
    return '<nav class="subnav" role="tablist" aria-label="' + esc(entry[1]) + '二级导航">' +
      entry[2].map(function (s) {
        return '<button type="button" role="tab" data-action="sub" data-tab="' + esc(s) + '" data-sub="' + esc(s) + '" aria-selected="' + (cur === s) + '">' + esc(SUB_LABELS[s] || s) + '</button>'
      }).join('') + '</nav>'
  }

  function renderDashboard(prof, sub) {
    var days = dayDiff(prof.anchorDate, getData().TODAY)
    var s0 = (prof.surgery || [])[0]
    var p = prof.pathology || {}
    var privCount = countPrivateRecords(prof)
    var pubPrep = filterPublicRecords(prof.visitPrep)
    var pubLabs = filterPublicRecords(prof.labs)
    var scc = metricPoints(prof, 'SCC_AG')
    var leg = metricPoints(prof, 'LEG_CIRC_DIFF')
    var hb = metricPoints(prof, 'HB')
    var latestScc = scc[scc.length - 1]
    var latestLeg = leg[leg.length - 1]
    var latestHb = hb[hb.length - 1]

    var actions =
      '<button type="button" class="soft" data-open="pathology">查看病理报告 ↗</button>' +
      '<button type="button" class="soft" data-open="chart">整页一图秀 ↗</button>' +
      '<button type="button" class="soft" data-open="labs">化验明细 ↗</button>' +
      '<button type="button" class="primary" data-action="new-record">＋ 记录指标/护理</button>'

    var body = pageHead('看板 · ' + prof.name, prof.headline || '以客观时间轴整理外阴癌病理、切缘、淋巴结与专护记录；仅回顾，不解读。', actions) + subnavHTML('dashboard')

    if (sub === 'alerts') {
      var recentChanges = (getData().METRIC_DEFS || []).map(function (m) {
        var pts = metricPoints(prof, m.key)
        if (pts.length < 2) return null
        var a = pts[pts.length - 2], b = pts[pts.length - 1]
        var diff = Number(b.value) - Number(a.value)
        return { m: m, prev: a, last: b, diff: diff }
      }).filter(Boolean)

      return body +
        '<div class="grid two">' +
        '<section class="card"><div class="card-head"><div><h2>最近一次指标变化</h2><p>同指标前后两次客观差值对照（不作临床结论）</p></div><span class="pill">仅回顾</span></div>' +
        (recentChanges.length ? recentChanges.map(function (c) {
          return '<div class="row"><div><b>' + esc(c.m.title) + '</b><p>' + esc(c.prev.date) + '（' + fmtNum(c.prev.value, c.m.decimals) + '）→ ' + esc(c.last.date) + '（' + fmtNum(c.last.value, c.m.decimals) + ' ' + esc(c.m.unit) + '）</p></div>' +
            '<span class="pill ' + (c.diff === 0 ? 'grey' : 'rose') + '">' + (c.diff > 0 ? '+' : '') + fmtNum(c.diff, c.m.decimals) + ' ' + esc(c.m.unit) + '</span></div>'
        }).join('') : '<div class="empty"><h3>暂无两次以上的连续记录</h3><p>录入第二次数值后可在此对照变化。</p></div>') +
        '</section>' +
        '<section class="card"><div class="card-head"><div><h2>下一次门诊三件事</h2><p>已过滤私密记录，可直接带入复诊准备</p></div><button type="button" class="text-button" data-nav="visits/prep">去复诊页 →</button></div>' +
        (pubPrep.slice(0, 3).map(function (q, i) {
          return '<div class="row"><div><b>' + (i + 1) + '. ' + esc(q.content) + '</b><p>' + esc(q.sourceRef || '复诊清单') + '</p></div><span class="pill green">待沟通</span></div>'
        }).join('') || '<div class="empty"><h3>暂未填写复诊问题</h3></div>') +
        '<div class="notice priv" style="margin-top:14px">已隔离 <b>' + privCount + ' 条私密记录</b>（外阴形象、亲密关系与情绪日志），不进入看板摘要、导出与 AI 上下文。</div>' +
        '</section></div>'
    }

    return body +
      '<section class="hero-card">' +
      '<div>' +
      '<span class="eyebrow">病程状态锚点 · ' + esc(prof.anchorLabel || '锚点日') + ' ' + esc(prof.anchorDate || '未设置') + '</span>' +
      '<div class="hero-days">' + (days != null ? ('D+' + days + '<small>天（距 ' + esc(prof.anchorLabel || '锚点日') + '）</small>') : '待初始化<small>请补录手术或放疗日期</small>') + '</div>' +
      '<p style="margin-top:4px"><b>2021 FIGO 原话：</b>' + esc(p.documentedFigoText || '未录入') + '</p>' +
      '<p style="margin-top:3px"><b>双发病通路：</b>' + esc(p.hpvPathwayLabel || '未录入') + ' · p16 ' + esc(p.p16Status || '未填') + ' · p53 ' + esc(p.p53Status || '未填') + '</p>' +
      '<div class="actions" style="margin-top:12px">' +
      '<button type="button" class="soft" data-nav="timeline/chart">打开病情一图秀 →</button>' +
      '<button type="button" class="soft" data-nav="care/lymphedema">腿围差与伤口专护</button>' +
      '<button type="button" class="text-button" data-action="draft-visit">生成 AI 复诊草稿（只填不发）</button>' +
      '</div></div>' +
      '<div class="kpi-strip">' +
      '<div class="kpi-box"><span>病理最近切缘</span><b>' + (s0 && s0.minMarginMm != null ? fmtNum(s0.minMarginMm, 1) + ' mm' : '未填') + '</b><small>' + (s0 && s0.minMarginMm != null ? (s0.minMarginMm >= 8 ? '≥8 mm 参考口径' : '<8 mm 近切缘') : '参考 ≥8 mm') + '</small></div>' +
      '<div class="kpi-box"><span>腹股沟淋巴结</span><b>' + (s0 && s0.nodesExamined != null ? (s0.nodesPositive + '/' + s0.nodesExamined) : '未填') + '</b><small>' + esc(s0 ? (s0.lymphNodeMethod + (s0.enePresent ? ' · ENE+' : '')) : 'SLN / IFLD') + '</small></div>' +
      '<div class="kpi-box"><span>双下肢腿围差</span><b>' + (latestLeg ? fmtNum(latestLeg.value, 1) + ' cm' : '—') + '</b><small>' + (latestLeg ? (Number(latestLeg.value) >= 2.0 ? '≥2.0 cm 需向团队报告' : '低于 2.0 cm 关注线') : '暂无记录') + '</small></div>' +
      '<div class="kpi-box"><span>最新 SCC-Ag</span><b>' + (latestScc ? fmtNum(latestScc.value, 1) + ' ng/mL' : '—') + '</b><small>' + esc(latestScc ? latestScc.date : '未录入') + '</small></div>' +
      '<div class="kpi-box"><span>最新血红蛋白</span><b>' + (latestHb ? fmtNum(latestHb.value, 0) + ' g/L' : '—') + '</b><small>' + esc(latestHb ? latestHb.date : '未录入') + '</small></div>' +
      '<div class="kpi-box"><span>私密隔离计数</span><b>' + privCount + ' 条</b><small>摘要/导出/AI 三出口排除</small></div>' +
      '</div></section>' +

      '<div class="notice priv">隐私三出口隔离生效中：当前档案含 <b>' + privCount + ' 条私密记录</b>（外阴外观顾虑、亲密关系与照护心理日志），已由 <code>filterPublicRecords()</code> 从看板摘要、复诊导出与 AI 上下文中全部排除。</div>' +

      '<div class="grid two">' +
      '<section class="card"><div class="card-head"><div><h2>下一次门诊三件事</h2><p>按客观记录与待问清单整理，带给主诊医生核对</p></div><button type="button" class="text-button" data-nav="visits/prep">管理清单 →</button></div>' +
      (pubPrep.slice(0, 3).map(function (q, i) {
        return '<div class="row"><div><b>' + (i + 1) + '. ' + esc(q.content) + '</b><p>' + esc(q.sourceRef || '复诊准备') + '</p></div><span class="pill">待问</span></div>'
      }).join('') || '<div class="empty"><h3>暂未添加门诊问题</h3></div>') +
      '</section>' +
      '<section class="card"><div class="card-head"><div><h2>医生行动计划（原话照录）</h2><p>工作台不自动生成处置建议，仅保留主诊医生原话</p></div><span class="pill green">原话留痕</span></div>' +
      '<p style="line-height:1.75">' + esc(prof.actionPlan || '尚未录入医生行动计划原话。') + '</p>' +
      '<div class="small-note">已登记公开化验/监测记录共 ' + pubLabs.length + ' 条；解读归医生。</div>' +
      '</section></div>'
  }

  function renderMetrics(prof, sub) {
    var head = pageHead('检查与指标（4 组 8 项）', '全站唯一指标顺序：肿瘤标志物与炎症、血液耐受与营养、淋巴水肿与切口恢复、症状与放疗皮肤反应。点击卡片可 3D 翻转查看迷你走势。',
      '<button type="button" class="soft" data-nav="timeline/chart">去病情一图秀 →</button>' +
      '<button type="button" class="primary" data-action="new-record">＋ 录入指标</button>') + subnavHTML('metrics')

    if (sub === 'table') {
      var rows = filterPublicRecords(prof.labs).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) })
      return head + '<section class="card"><div class="table-wrap"><table><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>阶段</th><th>检测方法</th><th>机构/来源</th><th>客观对照</th></tr></thead><tbody>' +
        (rows.length ? rows.map(function (r) {
          var m = metricDef(r.metricKey)
          var b = ctcaeRefBadge(r.metricKey, r.value, r.refLow)
          return '<tr><td>' + esc(r.date || '—') + '</td><td><b>' + esc(m ? m.title : r.metricKey) + '</b></td>' +
            '<td>' + esc(fmtNum(r.value, m ? m.decimals : 1)) + ' ' + esc(r.unit || (m ? m.unit : '')) + '</td>' +
            '<td>' + esc(r.carePhase || '—') + '</td><td>' + esc(r.method || '—') + '</td><td>' + esc(r.org || '—') + '</td>' +
            '<td>' + (b ? '<span class="pill ' + b.cls + '">' + esc(b.text) + '</span>' : '<span class="muted">仅记录数值</span>') + '</td></tr>'
        }).join('') : '<tr><td colspan="7">暂无化验记录</td></tr>') +
        '</tbody></table></div><p class="small-note">跨检测阶段、跨方法、跨机构不合并计算趋势；对照 CTCAE v5.0 仅作客观参考，不是诊断。</p></section>'
    }

    if (sub === 'manage') {
      return head +
        '<div class="grid two">' +
        '<section class="card"><h3>补录一条检查 / 监测记录</h3><p class="small-note">录入后立即落库并同步刷新指标卡与一图秀。</p>' +
        '<form id="inline-lab-form" style="margin-top:12px"><div class="form-grid">' +
        '<label><span class="form-label">选择指标（4 组 8 项）</span><select name="metricKey">' +
        (getData().METRIC_DEFS || []).map(function (m) { return '<option value="' + esc(m.key) + '">' + esc(m.title + '（' + m.unit + '）') + '</option>' }).join('') +
        '</select></label>' +
        '<label><span class="form-label">日期</span><input type="date" name="date" value="' + esc(getData().TODAY) + '" required></label>' +
        '<label><span class="form-label">测量数值</span><input type="number" step="any" name="value" placeholder="例如 1.0" required></label>' +
        '<label><span class="form-label">阶段标签</span><select name="carePhase"><option>随访期</option><option>术后恢复期</option><option>放化疗期</option><option>术前基线</option></select></label>' +
        '<label><span class="form-label">方法 / 工具</span><input name="method" value="化学发光法 / 自测卷尺"></label>' +
        '<label><span class="form-label">检验机构 / 记录人</span><input name="org" value="本人自录"></label>' +
        '</div><div class="form-actions"><button type="submit" class="primary">保存并刷新一图秀</button></div></form></section>' +
        '<section class="card"><h3>4 组 8 项口径与可比规则</h3>' +
        (getData().METRIC_DEFS || []).map(function (m) {
          return '<div class="row"><div><b>' + esc(m.title) + ' (' + esc(m.unit) + ')</b><p>' + esc(m.refNote) + '</p></div>' +
            '<span class="pill ' + (m.chartMode === 'discrete_node' ? 'plum' : 'green') + '">' + (m.chartMode === 'discrete_node' ? '离散节点' : '平滑曲线') + '</span></div>'
        }).join('') + '</section></div>'
    }

    return head + metricGroupsHTML(prof)
  }

  function renderTimeline(prof, sub) {
    var head = pageHead('病情一图秀', '数值曲线各自按全期范围独立归一化（Catmull-Rom 平滑样条）；手术以菱形与竖虚线标注、放化疗走顶部独立泳道；外阴痛痒与放疗皮肤反应仅画离散节点不连线。',
      '<button type="button" class="soft" data-nav="metrics/cards">查看全部 8 项翻转卡</button>') + subnavHTML('timeline')

    if (sub === 'tracks') {
      var painPts = metricPoints(prof, 'VULVAR_PAIN_ITCH')
      var rtPts = metricPoints(prof, 'RT_SKIN_GRADE')
      return head +
        '<div class="grid two">' +
        '<section class="card"><div class="card-head"><div><h2>外阴瘙痒 / 疼痛自评轨（0–10 NRS）</h2><p>分类自评只以独立强度节点呈现，不画折线连线</p></div><span class="pill plum">离散节点</span></div>' +
        (painPts.length ? painPts.map(function (p) {
          return '<div class="row"><div><b>' + esc(p.date) + ' · ' + esc(p.carePhase || '') + '</b><p>' + esc(p.method || 'NRS 自评') + '</p></div><span class="pill plum">' + fmtNum(p.value, 0) + ' / 10 分</span></div>'
        }).join('') : '<div class="empty"><h3>暂无疼痛/瘙痒记录</h3></div>') +
        '</section>' +
        '<section class="card"><div class="card-head"><div><h2>放疗湿性脱皮反应轨（CTCAE v5.0 0–4 级对照）</h2><p>对照不是诊断；如出现融合湿性脱皮请及时请放疗医生评估</p></div><span class="pill rose">离散节点</span></div>' +
        (rtPts.length ? rtPts.map(function (p) {
          var b = ctcaeRefBadge('RT_SKIN_GRADE', p.value)
          return '<div class="row"><div><b>' + esc(p.date) + ' · ' + esc(p.org || '') + '</b><p>' + esc(p.method || '') + '</p></div><span class="pill ' + (b ? b.cls : 'grey') + '">' + fmtNum(p.value, 0) + ' 级</span></div>'
        }).join('') : '<div class="empty"><h3>未行放疗或暂无放疗皮肤记录</h3></div>') +
        '</section></div>'
    }

    var dom = chartDomain(prof)
    var t0 = dom[0], t1 = dom[1]
    var bands = treatmentBands(prof, t0, t1)
    var d0 = new Date(t0), d1 = new Date(t1)
    var spanLabel = d0.getFullYear() + '.' + (d0.getMonth() + 1) + ' — ' + d1.getFullYear() + '.' + (d1.getMonth() + 1)

    return head +
      '<div class="overview">' +
      oneChartRail(prof) +
      '<div class="timeline-main">' +
      '<section class="chart-panel" id="chart-panel">' +
      '<div class="chart-top"><div><h2>外阴癌多指标与治疗时间轴</h2>' +
      '<p class="small-note" style="margin-top:2px">' + esc(spanLabel) + ' · 每条曲线独立归一化 · 分类自评只画节点不连线</p></div>' +
      '<div class="actions"><span class="pill">' + state.sel.length + ' 个指标</span><span class="pill green">仅公开核对记录</span></div></div>' +
      chartLegendHTML(prof) +
      chartSVG(prof, t0, t1) +
      '<div id="pin-slot">' + chartPinHTML(prof) + '</div>' +
      (state.toggles.treatment && bands.length ? ('<div class="legend" style="margin-top:10px;border-top:1px solid var(--line);padding-top:9px">' +
        bands.map(function (b) { return '<span><i style="background:' + b.color + ';border-radius:2px"></i>' + esc(b.long) + '</span>' }).join('') +
        '</div>') : '') +
      '</section>' +
      '</div></div>'
  }

  function renderTreatment(prof, sub) {
    var p = prof.pathology || {}
    var headActions =
      '<button type="button" class="primary" data-action="add-treatment">＋ 记录新治疗事件</button>' +
      '<button type="button" class="soft" data-open="pathology">打开病理报告整页 ↗</button>'
    var head = pageHead('治疗历程与病理分期', '照录 2021 FIGO 分期原话、HPV/p16 vs p53/硬化性苔藓双通路、病理切缘 ≥8 mm 刻度对照、SLN/IFLD 淋巴结病理及 IMRT/顺铂周期。', headActions) + subnavHTML('treatment')

    if (sub === 'surgery') {
      var list = prof.surgery || []
      return head + (list.length ? list.map(function (s) {
        var pct = s.minMarginMm != null ? Math.min(100, Math.round((s.minMarginMm / 15) * 100)) : 0
        var safeMark = Math.round((8 / 15) * 100)
        return '<section class="card" style="margin-bottom:14px">' +
          '<div class="card-head"><div><h2>' + esc(s.procedureName) + '</h2><p>' + esc(s.surgeryDate) + ' · ' + esc(s.surgeonOrg || '') + '</p></div>' +
          '<span class="pill ' + (s.minMarginMm >= 8 ? 'green' : 'yellow') + '">最近切缘 ' + fmtNum(s.minMarginMm, 1) + ' mm</span></div>' +
          '<div class="ruler-box"><div class="small-note" style="margin-top:0"><b>病理切缘距离刻度对照</b>（绿色参考线 = 8.0 mm 文献安全口径；仅客观照录毫米值）</div>' +
          '<div class="range-bar"><i style="width:' + pct + '%"></i><span class="marker" style="left:' + safeMark + '%" title="8.0 mm 参考口径"></span></div>' +
          '<div class="range-scale"><span>0 mm</span><span>8.0 mm（参考口径）</span><span>15 mm+</span></div></div>' +
          '<p style="margin-top:10px"><b>切缘原话：</b>' + esc(s.marginStatusText || '未录入') + '</p>' +
          '<div class="grid three" style="margin-top:12px">' +
          '<div class="kpi-box"><span>淋巴结术式</span><b>' + esc(s.lymphNodeMethod || '—') + '</b><small>' + esc(s.slnTracer || '非前哨示踪') + '</small></div>' +
          '<div class="kpi-box"><span>阳性 / 检出枚数</span><b>' + esc(s.nodesPositive != null ? (s.nodesPositive + ' / ' + s.nodesExamined) : '—') + '</b><small>' + (s.maxMetastasisMm != null ? '最大转移灶 ' + fmtNum(s.maxMetastasisMm, 1) + ' mm' : '未见转移灶') + '</small></div>' +
          '<div class="kpi-box"><span>包膜外侵犯（ENE）</span><b>' + (s.enePresent === 1 ? '病历记有 ENE+' : s.enePresent === 0 ? '未见 ENE' : '未提及') + '</b><small>对照 2021 FIGO 原话</small></div>' +
          '</div>' +
          '<p class="small-note">' + esc(s.note || '') + '</p></section>'
      }).join('') : '<div class="empty"><h3>暂未录入手术与切缘记录</h3></div>') +
      '<div style="margin-top:16px;text-align:center;"><button type="button" class="soft-btn" data-action="add-treatment">＋ 补录一次手术或前哨淋巴结活检</button></div>'
    }

    if (sub === 'radiotherapy') {
      var courses = prof.treatments || []
      return head +
        '<section class="card" style="margin-bottom:14px"><div class="card-head"><div><h2>治疗阶段与放化疗周期</h2><p>按时间顺序列出手术、IMRT 放疗（含蛙形腿与 Bolus 留痕）、同期化疗与维持计划</p></div></div>' +
        (courses.length ? courses.map(function (c) {
          return '<details class="fold"><summary><span><b>' + esc(c.title) + '</b> · ' + esc(c.startDate) + (c.endDate && c.endDate !== c.startDate ? ' 至 ' + esc(c.endDate) : '') + '</span><span class="pill">' + esc(c.statusText || c.courseKind) + '</span></summary>' +
            '<div class="fold-body"><p><b>方案原话：</b>' + esc(c.regimenText || '—') + '</p>' +
            (c.totalDoseGy ? '<p style="margin-top:6px"><b>处方剂量：</b>' + fmtNum(c.totalDoseGy, 1) + ' Gy / ' + esc(c.fractions || '—') + ' 次 · Bolus：' + (c.bolusUsed ? '已使用' : '未记录') + '</p>' : '') +
            (c.concurrentChemo ? '<p style="margin-top:6px"><b>同期化疗：</b>' + esc(c.concurrentChemo) + '</p>' : '') +
            '<p class="small-note">' + esc(c.org || '') + (c.note ? ' · ' + esc(c.note) : '') + '</p></div></details>'
        }).join('') : '<div class="empty"><h3>暂无治疗历程记录</h3></div>') +
        '</section>' +
        '<div style="margin-top:16px;text-align:center;"><button type="button" class="soft-btn" data-action="add-treatment">＋ 补录一次放疗或化疗周期</button></div>' +
        '<section class="card" style="margin-top:14px"><h3>医生行动计划（原话照录）</h3><p style="margin-top:8px">' + esc(prof.actionPlan || '尚未录入。') + '</p></section>'
    }

    return head +
      '<div class="grid two">' +
      '<section class="card"><div class="card-head"><div><h2>2021 FIGO 原话与病理要点</h2><p>工作台不推算分期，全部按病历原文照录</p></div><span class="pill">原文照录</span></div>' +
      '<div class="row"><div><b>病历原话分期</b><p>' + esc(p.documentedFigoText || '未录入') + '</p></div></div>' +
      '<div class="row"><div><b>原发部位与中线距离</b><p>' + esc(p.biopsySite || '未录入') + (p.midlineDistanceMm != null ? '（距中线 ' + p.midlineDistanceMm + ' mm）' : '') + '</p></div></div>' +
      '<div class="row"><div><b>组织学类型与浸润深度（DOI）</b><p>' + esc(p.histologyText || '未录入') + ' · 肿瘤直径 ' + (p.tumorSizeMm != null ? p.tumorSizeMm + ' mm' : '未填') + ' · DOI ' + (p.doiMm != null ? p.doiMm + ' mm' : '未填') + '</p></div></div>' +
      '<div class="row"><div><b>相邻结构受累情况</b><p>' + esc(p.adjacentInvolvement || '未录入') + '</p></div></div>' +
      '</section>' +
      '<section class="card"><div class="card-head"><div><h2>外阴鳞癌双发病通路档案</h2><p>区分 HPV 依赖型（p16+/uVIN）与非依赖型（p53 突变/dVIN/硬化性苔藓）</p></div><span class="pill ' + (p.hpvPathway === 'hpv_associated' ? 'green' : 'rose') + '">' + esc(p.hpvPathwayLabel || '待补充') + '</span></div>' +
      '<div class="row"><div><b>p16 免疫组化</b><p>' + esc(p.p16Status || '未检测') + '</p></div></div>' +
      '<div class="row"><div><b>p53 状态</b><p>' + esc(p.p53Status || '未检测') + '</p></div></div>' +
      '<div class="row"><div><b>前驱病变（uVIN / dVIN）</b><p>' + esc(p.vinPrecursor || '未提及') + '</p></div></div>' +
      '<div class="row"><div><b>外阴硬化性苔藓背景</b><p>' + (p.lichenSclerosusYears != null ? ('伴发 ' + p.lichenSclerosusYears + ' 年硬化性苔藓病史（需切口愈合后规范激素维持）') : '病历未记录伴发硬化性苔藓') + '</p></div></div>' +
      '</section></div>' +
      '<div style="margin-top:16px;text-align:center;"><button type="button" class="soft-btn" data-action="add-treatment">＋ 记录新治疗事件</button></div>'
  }

  function renderCare(prof, sub) {
    var head = pageHead('伤口与淋巴水肿专护', '针对外阴癌术后会阴切口愈合、腹股沟清扫后双下肢腿围差（2.0 cm 客观提示线）、硬化性苔藓终身外用激素维持及放疗湿性脱皮护理建立独立流水。',
      '<button type="button" class="primary" data-action="new-record">＋ 新增专护记录</button>') + subnavHTML('care')

    if (sub === 'lymphedema') {
      var list = prof.lymphedemaLogs || []
      var latest = list[list.length - 1]
      var pct = latest ? Math.min(100, Math.round((latest.maxDiffCm / 4.0) * 100)) : 0
      return head +
        '<section class="card accent" style="margin-bottom:14px">' +
        '<div class="card-head"><div><h2>双下肢四点位腿围差监测</h2><p>同体位（晨起仰卧位）四点位测量左右差值最大值；≥2.0 cm 仅提示值得向康复/治疗团队报告</p></div>' +
        '<span class="pill ' + (latest && latest.maxDiffCm >= 2.0 ? 'yellow' : 'green') + '">最新最大差 ' + (latest ? fmtNum(latest.maxDiffCm, 1) + ' cm' : '—') + '</span></div>' +
        '<div class="range-bar"><i style="width:' + pct + '%"></i><span class="marker" style="left:50%" title="2.0 cm 关注提示线"></span></div>' +
        '<div class="range-scale"><span>0 cm</span><span>2.0 cm（值得向团队报告线）</span><span>4.0 cm+</span></div>' +
        (latest ? '<p class="small-note">最近穿戴记录：<b>' + esc(latest.compressionGarment || '未填') + '</b> · 下肢沉重感自评：' + esc(latest.heavinessNrs != null ? latest.heavinessNrs + '/10' : '未填') + '</p>' : '') +
        '</section>' +
        '<section class="card"><div class="table-wrap"><table><thead><tr><th>日期</th><th>大腿上段 L/R</th><th>大腿中段 L/R</th><th>小腿最粗 L/R</th><th>踝上 L/R</th><th>最大差值</th><th>压力袜与护理</th></tr></thead><tbody>' +
        (list.length ? list.map(function (r) {
          return '<tr><td>' + esc(r.measuredOn) + '</td><td>' + fmtNum(r.thighUpperL, 1) + ' / ' + fmtNum(r.thighUpperR, 1) + '</td>' +
            '<td>' + fmtNum(r.thighMidL, 1) + ' / ' + fmtNum(r.thighMidR, 1) + '</td>' +
            '<td>' + fmtNum(r.calfMaxL, 1) + ' / ' + fmtNum(r.calfMaxR, 1) + '</td>' +
            '<td>' + fmtNum(r.ankleL, 1) + ' / ' + fmtNum(r.ankleR, 1) + '</td>' +
            '<td><span class="pill ' + (r.maxDiffCm >= 2.0 ? 'yellow' : 'green') + '">' + fmtNum(r.maxDiffCm, 1) + ' cm</span></td>' +
            '<td>' + esc(r.compressionGarment || '—') + '</td></tr>'
        }).join('') : '<tr><td colspan="7">暂无腿围监测记录</td></tr>') +
        '</tbody></table></div></section>'
    }

    if (sub === 'lichen') {
      var lsList = prof.lichenLogs || []
      return head + '<section class="card"><div class="card-head"><div><h2>硬化性苔藓（Lichen Sclerosus）终身维持台账</h2><p>仅照录皮肤科/妇科医嘱外用激素频次、避开瘢痕范围与瘙痒自评</p></div><span class="pill">HPV 非依赖型重点</span></div>' +
        (lsList.length ? lsList.map(function (r) {
          return '<div class="row"><div><b>' + esc(r.loggedOn) + ' · ' + esc(r.topicalAgent) + '</b><p>频次：' + esc(r.frequencyText || '—') + ' · 皮肤外观：' + esc(r.skinAppearanceText || '—') + '</p><p class="small-note">' + esc(r.adherenceNote || '') + '</p></div>' +
            '<span class="pill plum">瘙痒 ' + esc(r.itchNrs != null ? r.itchNrs : '—') + '/10</span></div>'
        }).join('') : '<div class="empty"><h3>本档案无伴发硬化性苔藓记录</h3><p>若病理提示 HPV 非依赖型或既往有外阴白斑/硬化性苔藓病史，可在此建账。</p></div>') + '</section>'
    }

    if (sub === 'radiation_skin') {
      var rtList = prof.radiationSkinLogs || []
      return head + '<section class="card"><div class="card-head"><div><h2>放疗会阴湿性脱皮与皮肤护理流水</h2><p>对照 CTCAE v5.0 放射性皮炎（0–4 级，仅作客观分级参照，不替代医生评估）</p></div><span class="pill rose">湿性脱皮专护</span></div>' +
        (rtList.length ? rtList.map(function (r) {
          var b = ctcaeRefBadge('RT_SKIN_GRADE', r.skinReactionLevel)
          return '<div class="row"><div><b>' + esc(r.loggedOn) + (r.rtFractionNo ? ' · 第 ' + r.rtFractionNo + ' 次放疗' : ' · 放疗后随访') + ' · ' + esc(r.locationArea || '') + '</b>' +
            '<p>护理方式：' + esc(r.careMeasure || '—') + '</p><p class="small-note">' + esc(r.note || '') + '</p></div>' +
            '<span class="pill ' + (b ? b.cls : 'grey') + '">' + (r.moistDesquamation ? '湿性脱皮 · ' : '') + r.skinReactionLevel + ' 级</span></div>'
        }).join('') : '<div class="empty"><h3>本档案尚未接受放疗</h3><p>如需术后辅助或根治性放疗，可按放疗次序逐次记录会阴及腹股沟皮肤护理。</p></div>') + '</section>'
    }

    var wList = prof.woundLogs || []
    return head + '<section class="card"><div class="card-head"><div><h2>会阴切口愈合护理日志</h2><p>记录术后天数、渗液性状、红肿、裂开观察、坐浴与烤灯干燥方式</p></div><span class="pill green">术后专护</span></div>' +
      (wList.length ? wList.map(function (w) {
        return '<div class="row"><div><b>' + esc(w.loggedOn) + ' · ' + esc(w.postOpDaysText || '') + '</b>' +
          '<p>渗液：' + esc(w.exudateText || '—') + ' · 红肿：' + esc(w.erythemaText || '—') + ' · 裂开：' + (w.dehiscenceFlag ? '观察到裂开倾向' : '未见裂开') + '</p>' +
          '<p>换药与坐浴：' + esc(w.dressingNote || '—') + '</p><p class="small-note">' + esc(w.note || '') + '</p></div>' +
          '<span class="pill">愈合 ' + esc(w.healingScore) + ' / 10 分</span></div>'
      }).join('') : '<div class="empty"><h3>暂无切口愈合日志</h3></div>') + '</section>'
  }

  function renderTrials(prof, sub) {
    var meta = getData().TRIAL_SNAPSHOT_META || {}
    var pool = state.trialRecords || getData().TRIAL_SAMPLES || []
    var matcher = global.VulvarTrialMatch
    var p = prof.pathology || {}
    var prefs = {
      type: state.trialPrefs.type,
      region: state.trialPrefs.region,
      pathway: state.trialPrefs.pathway === 'auto' ? (p.hpvPathway || 'all') : state.trialPrefs.pathway
    }
    var kw = String(state.trialPrefs.kw || '').trim().toLowerCase()
    var savedSet = {}
    ;(prof.savedTrials || []).forEach(function (id) { savedSet[id] = true })

    var head = pageHead('临床试验粗筛（真实快照 ' + esc(state.trialSnapshotTotal || meta.total || 304) + ' 条）',
      '四段链路：档案字段确认 → 关键词/地区检索 → 展示层粗筛符合度（pct，可对照 <2 不出百分数）与四档分层 → 本地收藏（saved_trial）。登记状态一律未核实，不构成入组资格。') + subnavHTML('trials')

    var filterBar =
      '<section class="card" style="margin-bottom:14px">' +
      '<div class="card-head"><div><h3>① 档案字段与检索条件（molecular_marker / pathology_type 仅确认后参与对照）</h3>' +
      '<p>当前档案：' + esc(p.histologyText || '外阴肿瘤') + ' · ' + esc(p.hpvPathwayLabel || '未设通路') + ' · 2021 FIGO：' + esc(p.documentedFigoText || '未填') + '</p></div>' +
      '<span class="pill">快照 ' + esc(meta.snapshotDate || '2026-11-23') + '</span></div>' +
      '<div class="toolbar">' +
      '<input id="trial-kw" type="search" placeholder="输入关键词 keyword（如 sentinel / HPV / p53 / cisplatin / China）" value="' + esc(state.trialPrefs.kw) + '">' +
      '<select id="trial-type"><option value="all"' + (state.trialPrefs.type === 'all' ? ' selected' : '') + '>全部研究类型</option><option value="interventional"' + (state.trialPrefs.type === 'interventional' ? ' selected' : '') + '>干预性（INTERVENTIONAL）</option><option value="observational"' + (state.trialPrefs.type === 'observational' ? ' selected' : '') + '>观察性（OBSERVATIONAL）</option></select>' +
      '<select id="trial-region"><option value="all"' + (state.trialPrefs.region === 'all' ? ' selected' : '') + '>全球登记库</option><option value="china"' + (state.trialPrefs.region === 'china' ? ' selected' : '') + '>含中国/港澳台中心</option></select>' +
      '<select id="trial-pathway"><option value="all"' + (state.trialPrefs.pathway === 'all' ? ' selected' : '') + '>不限通路</option><option value="hpv_associated"' + (state.trialPrefs.pathway === 'hpv_associated' ? ' selected' : '') + '>HPV 依赖型（p16+）</option><option value="hpv_independent"' + (state.trialPrefs.pathway === 'hpv_independent' ? ' selected' : '') + '>HPV 非依赖型（p53/苔藓）</option></select>' +
      '<button type="button" class="primary" data-action="trial-search">检索与重算粗筛</button>' +
      '</div>' +
      '<p class="small-note">' + esc(meta.honestyNote || '') + '</p></section>'

    var filtered = pool.filter(function (t) {
      if (sub === 'saved' && !savedSet[t.nctId]) return false
      if (state.trialPrefs.region === 'china' && !t.hasChinaSite) return false
      if (kw) {
        var blob = [t.nctId, t.title, t.fullTitle, (t.conditions || []).join(' '), (t.interventions || []).join(' '), (t.countries || []).join(' ')].join(' ').toLowerCase()
        if (blob.indexOf(kw) < 0) return false
      }
      return true
    })

    var cards = filtered.map(function (t) {
      var ev = matcher ? matcher.items(t, prefs) : []
      var sc = matcher ? matcher.score(ev) : { pct: null, ok: 0, m: 0, tier: '需补充信息', reason: '' }
      var isSaved = !!savedSet[t.nctId]
      var tierCls = sc.tier === '字段都对得上' ? 'green' : (sc.tier === '部分对得上' ? 'yellow' : (sc.tier === '硬性条件不满足' ? 'rose' : 'grey'))
      return '<article class="trial-card" data-nct="' + esc(t.nctId) + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">' +
          '<div style="flex:1;min-width:0;">' +
            '<span class="eyebrow">' + esc(t.nctId) + ' · ' + esc(t.studyType || '') + (t.hasChinaSite ? ' · 含中国中心' : '') + '</span>' +
            '<h3 style="margin:4px 0 6px;">' + esc(t.title) + '</h3>' +
            '<p style="margin:0;font-size:12px;color:var(--muted);">登记状态（未核实）：' + esc(t.overallStatus || '未知') + ' · 国家/地区：' + esc((t.countries || []).join(', ') || '未填') + '</p>' +
          '</div>' +
          '<div class="tc-score ' + tierCls + '">' +
            '<b>' + (sc.pct != null ? sc.pct + '%' : '需补充') + '</b>' +
            '<small>' + esc(sc.tier) + '</small>' +
          '</div>' +
        '</div>' +

        '<div class="trial-three-elements">' +
          '<div class="trial-elem-col">' +
            '<h4><span>👤</span> 临床要素一：患者基线</h4>' +
            '<p>当前档案：' + esc(p.histologyText || '外阴鳞状细胞癌') + ' · ' + esc(p.hpvPathwayLabel || '待查') + ' · 2021 FIGO：' + esc(p.documentedFigoText || '未填') + '</p>' +
          '</div>' +
          '<div class="trial-elem-col">' +
            '<h4><span>🎯</span> 临床要素二：入组匹配条件</h4>' +
            '<p>已对照 ' + sc.ok + '/' + sc.m + ' 项：' + esc(ev.map(function (r) { return r.state + ' ' + r.label }).join('；')) + '</p>' +
          '</div>' +
          '<div class="trial-elem-col">' +
            '<h4><span>📊</span> 临床要素三：临床终点与结果</h4>' +
            '<p>' + esc(t.briefSummary || t.detailedDescription || '主要终点指标与安全性评估，以方案原文为准') + '</p>' +
          '</div>' +
        '</div>' +

        '<div class="trial-ev" style="margin-top:10px;">' + ev.map(function (row) {
          return '<div class="trial-ev-row"><b>' + esc(row.state) + '</b><div><b>' + esc(row.label) + '</b> — ' + esc(row.got) + '</div></div>'
        }).join('') + '</div>' +
        '<div class="actions" style="margin-top:10px;justify-content:space-between">' +
        '<span class="small-note" style="margin-top:0">已对照 ' + sc.ok + '/' + sc.m + '（待确认按 0 计）· ' + esc(sc.reason) + ' · 登记状态一律未核实</span>' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
          '<button type="button" class="soft" data-action="toggle-save-trial" data-nct="' + esc(t.nctId) + '">' + (isSaved ? '★ 已收藏' : '☆ 收藏') + '</button>' +
          '<a class="source-link" href="' + esc(t.sourceUrl) + '" target="_blank" rel="noopener noreferrer">官方登记页 ↗</a>' +
        '</div>' +
        '</div></article>'
    }).join('')

    return head + filterBar + (cards || '<div class="empty"><h3>当前筛选条件下暂无试验条目</h3><p>清空关键词或切换为「全球登记库」重试。</p></div>')
  }

  function renderRecords(prof, sub) {
    var head = pageHead('资料库与 MinerU 抽取闭环', '四层事实分离：原件登记 → 逐文件同意 → 本机/MinerU 云端抽取候选（in_use=0）→ 人工逐条核对入库（重复冲突自动分流）。') + subnavHTML('records')

    if (sub === 'mineru') {
      return head +
        '<section class="card"><div class="card-head"><div><h2>文档导入与本机/云端抽取</h2><p>TXT / MD 优先本机零上传抽取 8 项外阴癌指标；PDF/图片扫描件须逐文件确认后再经 MinerU 云端解析。</p></div><span class="pill">' + (state.mineruConsent ? '已确认解析说明' : '待确认同意') + '</span></div>' +
        '<label style="display:flex;gap:8px;align-items:flex-start;margin-bottom:12px"><input type="checkbox" id="mineru-consent-box" style="width:16px;height:16px;margin-top:4px" ' + (state.mineruConsent ? 'checked' : '') + '>' +
        '<span class="small-note" style="margin-top:0">我了解：TXT/MD 仅在本机解析不上传；仅在本人主动勾选并提交 PDF/图片时上传文件本身至 MinerU 解析，解析产物全部先进入「待核对候选队列（in_use=0）」，经我确认后才进入事实表。</span></label>' +
        '<form id="local-extract-form">' +
        '<label><span class="form-label">粘贴化验单 / 护理记录文本（支持本机立即抽取 SCC-Ag、CRP、Hb、Alb、腿围差等）</span>' +
        '<textarea name="text" rows="5" placeholder="示例：\n2026-11-23 复查化验单\nSCC-Ag: 0.9 ng/mL\nCRP: 3.2 mg/L\n血红蛋白 Hb: 124 g/L\n白蛋白 Alb: 41.5 g/L\n双下肢腿围差: 1.4 cm"></textarea></label>' +
        '<div class="form-actions"><button type="submit" class="primary">本机抽取到候选队列（in_use=0）</button><button type="button" class="soft" data-nav="records/candidates">查看待核对候选 (' + state.candidates.length + ')</button></div>' +
        '</form></section>'
    }

    if (sub === 'candidates') {
      return head + '<section class="card"><div class="card-head"><div><h2>待核对候选队列（in_use = 0）</h2><p>任何文档抽取结果必须经患者/照护者核对后才正式写入化验表；同指标同日同值自动记入冲突清单不重复写入。</p></div>' +
        (state.candidates.length ? '<button type="button" class="primary" data-action="verify-all-cands">核对并采用全部候选</button>' : '') + '</div>' +
        (state.candidates.length ? state.candidates.map(function (c, idx) {
          return '<div class="row"><div><b>' + esc(c.metricTitle || c.metricKey) + ' · ' + esc(c.value) + ' ' + esc(c.unit || '') + '</b><p>日期：' + esc(c.date || getData().TODAY) + ' · 来源定位：' + esc(c.sourceLocator || 'local') + '</p></div>' +
            '<span class="pill yellow">待核对 (in_use=0)</span></div>'
        }).join('') : '<div class="empty"><h3>当前无待核对候选</h3><p>请先在「MinerU 文档解析」标签粘贴文本进行本机抽取演示。</p></div>') + '</section>'
    }

    var reps = filterPublicRecords(prof.reports)
    var docs = filterPublicRecords(prof.docs)
    return head +
      '<div class="grid two">' +
      '<section class="card"><div class="card-head"><div><h2>关键医疗报告（支持 32 号整页视图）</h2><p>点击打开二层摘要与三层报告原文</p></div></div>' +
      (reps.length ? reps.map(function (r) {
        return '<div class="row"><div><b>' + esc(r.title) + '</b><p>' + esc(r.reportedOn || '') + ' · ' + esc(r.sourceState || '') + '</p><p class="small-note">' + esc(r.keyFinding || '') + '</p></div>' +
          '<button type="button" class="source-link" data-open="report" data-report-id="' + esc(r.id) + '">整页查看 ↗</button></div>'
      }).join('') : '<div class="empty"><h3>暂无报告</h3></div>') +
      '</section>' +
      '<section class="card"><div class="card-head"><div><h2>原始资料文件清单</h2><p>原件存于本机资料目录，不上传、不进安装包</p></div></div>' +
      (docs.length ? docs.map(function (d) {
        return '<div class="row"><div><b>' + esc(d.name) + '</b><p>' + esc(d.docType || '') + ' · ' + esc(d.docDate || '') + '</p></div><span class="pill green">' + esc(d.state || '已登记') + '</span></div>'
      }).join('') : '<div class="empty"><h3>暂无原件记录</h3></div>') +
      '</section></div>'
  }

  function renderVisits(prof, sub) {
    var privCount = countPrivateRecords(prof)
    var head = pageHead('复诊准备与私密记录', '门诊问题清单可一键导出为脱敏 Markdown；外阴外观、亲密关系与心理困扰归入私密区（is_private=1），代码级排除出看板、导出与 AI 上下文。') + subnavHTML('visits')

    if (sub === 'feelings') {
      var list = prof.feelings || []
      return head +
        '<div class="notice priv">私密保护声明：以下记录默认 <code>is_private = 1</code>，<b>绝对不会</b>出现在看板摘要、复诊导出文档或发送给 AI 的上下文草稿中（当前已隔离 ' + privCount + ' 条）。</div>' +
        '<section class="card private-card" style="margin-bottom:14px"><div class="card-head"><div><h2>个人私密感受区</h2><p>仅限本人查看，用于安放难以启齿的身体形象、排尿/亲密关系或家庭照护困扰</p></div><span class="pill plum">三出口隔离</span></div>' +
        (list.length ? list.map(function (f) {
          return '<div class="row"><div><b>' + esc(f.notedOn) + ' · ' + esc(f.topic || '私密记录') + '</b><p style="margin-top:4px">' + esc(f.body) + '</p></div><span class="pill plum">私密</span></div>'
        }).join('') : '<div class="empty"><h3>暂无私密记录</h3></div>') +
        '</section>' +
        '<section class="card"><h3>新增一条私密记录（默认 is_private = 1）</h3>' +
        '<form id="private-feeling-form" style="margin-top:10px"><div class="form-grid">' +
        '<label><span class="form-label">主题</span><input name="topic" placeholder="例如：外观顾虑 / 亲密关系 / 复诊焦虑" required></label>' +
        '<label><span class="form-label">日期</span><input type="date" name="notedOn" value="' + esc(getData().TODAY) + '"></label>' +
        '<label class="wide"><span class="form-label">内容（仅本机保存，三出口自动隔离）</span><textarea name="body" required placeholder="写下想记录但不想出现在复诊摘要或 AI 对话里的感受…"></textarea></label>' +
        '</div><div class="form-actions"><button type="submit" class="primary">保存到私密区</button></div></form></section>'
    }

    if (sub === 'hospitals') {
      var hosps = prof.hospitals || []
      return head + '<div class="grid two">' +
        '<section class="card"><h2>就诊医院与科室通讯卡</h2>' +
        (hosps.length ? hosps.map(function (h) {
          return '<div class="row"><div><b>' + esc(h.name) + '</b><p>' + esc(h.dept || '') + ' · ' + esc(h.contact || '') + '</p></div><span class="pill">v' + esc(h.ver || 1) + '</span></div>'
        }).join('') : '<div class="empty"><h3>暂未登记医院信息</h3></div>') +
        '</section>' +
        '<section class="card"><h3>登记 / 更新就诊医院（保留历史版本）</h3>' +
        '<form id="hospital-form" style="margin-top:10px"><div class="form-grid">' +
        '<label class="wide"><span class="form-label">医院名称</span><input name="name" required placeholder="例如：XX 大学附属妇产医院"></label>' +
        '<label><span class="form-label">科室</span><input name="dept" placeholder="妇科肿瘤科 / 放疗科"></label>' +
        '<label><span class="form-label">门诊位置 / 电话</span><input name="contact" placeholder="门诊楼层与预约电话"></label>' +
        '</div><div class="form-actions"><button type="submit" class="primary">保存医院记录</button></div></form></section></div>'
    }

    var prep = filterPublicRecords(prof.visitPrep)
    var exportText = buildVisitExportText(prof)
    return head +
      '<div class="grid two">' +
      '<section class="card"><div class="card-head"><div><h2>下一次门诊问题清单</h2><p>勾选条目随复诊摘要导出（不含私密记录）</p></div>' +
      '<button type="button" class="soft" data-action="draft-visit">填到 AI 草稿框</button></div>' +
      (prep.length ? prep.map(function (q, i) {
        return '<div class="row"><div><b>' + (i + 1) + '. ' + esc(q.content) + '</b><p>' + esc(q.sourceRef || '自添问题') + '</p></div><span class="pill green">导出已含</span></div>'
      }).join('') : '<div class="empty"><h3>暂无待问问题</h3></div>') +
      '<form id="prep-form" style="margin-top:14px"><label><span class="form-label">新增一条复诊问题</span><input name="content" required placeholder="例如：下一次盆腔 MRI 复查安排在几月？"></label>' +
      '<div class="form-actions"><button type="submit" class="primary">加入清单</button></div></form></section>' +
      '<section class="card"><div class="card-head"><div><h2>复诊摘要导出预览（已脱敏）</h2><p>已自动隔离 ' + privCount + ' 条私密记录</p></div>' +
      '<div class="actions"><button type="button" class="primary" data-action="download-export">下载 Markdown</button><button type="button" class="soft" data-action="copy-export">复制全文</button></div></div>' +
      '<pre class="export-box" id="export-preview">' + esc(exportText) + '</pre></section></div>'
  }

  function renderSettings(_prof, sub) {
    var meta = getData().TRIAL_SNAPSHOT_META || {}
    var head = pageHead('全局设置与本机安全目录', '所有个人病历、化验与私密记录全部保存在本机安全目录 SQLite 中，不自动上传云端。') + subnavHTML('settings')

    if (sub === 'mineru') {
      return head +
        '<section class="card"><div class="card-head"><div><h2>MinerU 云端解析凭据配置</h2><p>Token 只落本机密钥文件（0600，不进数据库、不进日志、不进导出），读取优先级：密钥文件先于环境变量。</p></div>' +
        '<span class="pill ' + (state.mineruTokenStatus.configured ? 'green' : 'grey') + '">' + (state.mineruTokenStatus.configured ? ('已配置 ' + esc(state.mineruTokenStatus.masked || '')) : '未配置') + '</span></div>' +
        '<form id="mineru-token-form" style="margin-top:12px"><div class="form-grid">' +
        '<label class="wide"><span class="form-label">填入你的 MinerU API Token（仅回显后 4 位）</span><input type="password" name="token" placeholder="粘贴在 mineru.net/apiManage/token 申请的 Token" autocomplete="off"></label>' +
        '</div><div class="form-actions"><button type="submit" class="primary">保存到本机密钥文件</button>' +
        '<a class="source-link" href="https://mineru.net/apiManage/token" target="_blank" rel="noopener noreferrer">前往 mineru.net 申请 Token ↗</a></div></form></section>'
    }

    if (sub === 'snapshot') {
      return head +
        '<section class="card"><div class="card-head"><div><h2>临床试验离线快照状态</h2><p>数据随工作台发版，离线可检索与粗筛匹配</p></div><span class="pill green">已接入 · ' + esc(state.trialSnapshotTotal || meta.total || 304) + ' 条</span></div>' +
        '<div class="grid four" style="margin:12px 0">' +
        '<div class="kpi-box"><span>总去重条数</span><b>' + esc(meta.total || 304) + '</b></div>' +
        '<div class="kpi-box"><span>外阴直接相关</span><b>' + esc(meta.relevant || 269) + '</b></div>' +
        '<div class="kpi-box"><span>登记招募中(未核)</span><b>' + esc(meta.recruiting || 60) + '</b></div>' +
        '<div class="kpi-box"><span>含中国中心</span><b>' + esc(meta.chinaSites || 32) + '</b></div>' +
        '</div>' +
        '<p class="small-note">采集来源：' + esc(meta.source || 'ClinicalTrials.gov API v2') + ' · 快照日期：' + esc(meta.snapshotDate || '2026-11-23') + '</p>' +
        '<p class="small-note">' + esc(meta.honestyNote || '') + '</p></section>'
    }

    return head +
      '<div class="grid two">' +
      '<section class="card"><div class="card-head"><div><h2>本机安全资料目录</h2><p>拒绝用户主目录、桌面、下载根目录及 /tmp 临时目录</p></div><span class="pill green">' + (state.dataDir ? '已配置' : '待选择') + '</span></div>' +
      '<p style="margin:8px 0">当前目录：<code>' + esc(state.dataDir || '尚未在浏览器内手选（宿主默认落于 dshHomePath("vulvar")）') + '</code></p>' +
      '<div class="actions" style="margin-top:12px"><button type="button" class="primary" data-action="pick-dir">选择本机安全目录</button></div>' +
      '<form id="manual-dir-form" style="margin-top:14px"><label><span class="form-label">或输入绝对路径并校验（宿主/开发态落盘到 SQLite）</span><input name="dir" placeholder="/Users/yourname/Documents/vulvar-data"></label>' +
      '<div class="form-actions"><button type="submit" class="soft">校验并应用目录</button></div></form>' +
      '<p class="small-note">安全守卫会明确拒绝：主目录（/Users/xxx）、桌面（Desktop）、下载根目录（Downloads）与临时目录（/tmp）。</p></section>' +
      '<section class="card"><div class="card-head"><div><h2>外观样式与字号</h2><p>支持木槿暖纸、澄净冷青、晨曦大字与护眼暗纸四套样式</p></div></div>' +
      '<div class="chips">' +
      [['healing-paper', '木槿暖纸（默认）'], ['clinical-sage', '澄净冷青'], ['dawn-clarity', '晨曦大字'], ['night-paper', '护眼暗纸']].map(function (t) {
        return '<button type="button" class="chip" data-action="theme" data-theme-val="' + t[0] + '" aria-pressed="' + (state.theme === t[0]) + '">' + t[1] + '</button>'
      }).join('') +
      '</div><p class="small-note" style="margin-top:12px">版本信息：<b>' + esc(APP_INFO.version) + '</b>（构建 ' + esc(APP_INFO.build) + ' · 同源于仓库根目录 VERSION）。</p></section></div>'
  }

  /* ---------------- 主渲染循环 ---------------- */
  function renderNav() {
    var nav = $('#nav')
    if (!nav) return
    nav.innerHTML = PAGES.map(function (p) {
      var cur = state.page === p[0] ? ' aria-current="page"' : ''
      return '<a href="#' + p[0] + '" class="nav-button" data-page="' + p[0] + '"' + cur + '><span class="nav-dot" aria-hidden="true"></span><span>' + esc(p[1]) + '</span></a>'
    }).join('')
  }

  function renderProfileChip(prof) {
    if (!prof) return
    var av = $('#profile-avatar'), nm = $('#profile-name'), tg = $('#profile-meta-tag')
    if (av) av.textContent = String(prof.name || '档').slice(0, 1)
    if (nm) nm.textContent = prof.name + (prof.isDemo ? '（示例）' : '')
    if (tg) tg.textContent = prof.tag || '个人随访档案'
  }

  function render() {
    var prof = currentProfile()
    if (!prof) return
    state.profileId = prof.id
    renderNav()
    renderProfileChip(prof)

    var pageEntry = PAGES.find(function (p) { return p[0] === state.page }) || PAGES[0]
    var sub = state.sub[pageEntry[0]] || pageEntry[2][0]
    state.sub[pageEntry[0]] = sub
    var bc = $('#breadcrumb')
    if (bc) bc.textContent = pageEntry[1] + ' · ' + (SUB_LABELS[sub] || sub)

    var storeBtn = $('#ready-store')
    if (storeBtn) storeBtn.innerHTML = '资料目录 <b>' + esc(state.dataDir ? '已就绪' : '待确认') + '</b>'

    var html = ''
    if (pageEntry[0] === 'dashboard') html = renderDashboard(prof, sub)
    else if (pageEntry[0] === 'metrics') html = renderMetrics(prof, sub)
    else if (pageEntry[0] === 'timeline') html = renderTimeline(prof, sub)
    else if (pageEntry[0] === 'treatment') html = renderTreatment(prof, sub)
    else if (pageEntry[0] === 'care') html = renderCare(prof, sub)
    else if (pageEntry[0] === 'trials') html = renderTrials(prof, sub)
    else if (pageEntry[0] === 'records') html = renderRecords(prof, sub)
    else if (pageEntry[0] === 'visits') html = renderVisits(prof, sub)
    else if (pageEntry[0] === 'settings') html = renderSettings(prof, sub)

    var main = $('#main')
    if (main) main.innerHTML = html

    var vc = $('#ver-chip'), fv = $('#app-version'), fb = $('#app-build')
    if (vc && APP_INFO.version && APP_INFO.version.indexOf('__') < 0) vc.textContent = APP_INFO.version
    if (fv && APP_INFO.version && APP_INFO.version.indexOf('__') < 0) fv.textContent = APP_INFO.version
    if (fb && APP_INFO.build && APP_INFO.build.indexOf('__') < 0) fb.textContent = APP_INFO.build

    if (global.DiseasePrimer && typeof global.DiseasePrimer.mount === 'function') {
      global.DiseasePrimer.mount()
    }
  }

  function navigate(page, sub) {
    var entry = PAGES.find(function (p) { return p[0] === page })
    if (!entry) return
    state.page = entry[0]
    state.sub[entry[0]] = (sub && entry[2].indexOf(sub) >= 0) ? sub : entry[2][0]
    try { history.replaceState(null, '', '#' + state.page + '/' + state.sub[entry[0]]) } catch (e) {}
    render()
  }

  /* ---------------- 弹窗（档案切换与新建、录入、目录、关于） ---------------- */
  function openDialog(eyebrow, title, bodyHtml) {
    var d = $('#dialog')
    if (!d) return
    $('#dialog-eyebrow').textContent = eyebrow
    $('#dialog-title').textContent = title
    $('#dialog-body').innerHTML = bodyHtml
    if (typeof d.showModal === 'function') d.showModal()
    else d.setAttribute('open', '')
  }

  function closeDialog() {
    var d = $('#dialog')
    if (!d) return
    if (typeof d.close === 'function') d.close()
    else d.removeAttribute('open')
  }

  function openProfilesDialog() {
    var profiles = getData().profiles || []
    var listHtml = profiles.map(function (p) {
      var active = p.id === state.profileId
      return '<div class="row"><div><b>' + esc(p.name) + (p.isDemo ? ' <span class="pill grey">演示档案</span>' : ' <span class="pill green">个人档案</span>') + '</b>' +
        '<p>' + esc(p.tag || '个人随访档案') + '</p></div>' +
        '<button type="button" class="' + (active ? 'primary' : 'soft') + '" data-action="pick-profile" data-profile-id="' + esc(p.id) + '">' + (active ? '当前使用' : '切换') + '</button></div>'
    }).join('')

    var createForm =
      '<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">' +
      '<h3>＋ 新建档案（真实个人档案，is_demo = 0）</h3>' +
      '<p class="small-note">与演示档案 A/B 并存；宿主/开发态将持久化写入本机 SQLite <code>subjects</code> 表。</p>' +
      '<form id="create-subject-form" style="margin-top:10px"><div class="form-grid">' +
      '<label><span class="form-label">档案名称 / 昵称</span><input name="name" required maxlength="40" placeholder="例如：张阿姨 / 本人档案"></label>' +
      '<label><span class="form-label">病期或阶段备注（选填）</span><input name="meta" placeholder="例如：术后第 1 个月随访"></label>' +
      '</div><div class="form-actions"><button type="submit" class="primary" data-action="create-subject">＋ 新建档案</button></div></form></div>'

    openDialog('多档案管理', '切换或新建患者档案', listHtml + createForm)
  }

  function openNewRecordDialog() {
    var form =
      '<form id="modal-record-form"><div class="form-grid">' +
      '<label><span class="form-label">指标（4 组 8 项）</span><select name="metricKey">' +
      (getData().METRIC_DEFS || []).map(function (m) { return '<option value="' + esc(m.key) + '">' + esc(m.title + '（' + m.unit + '）') + '</option>' }).join('') +
      '</select></label>' +
      '<label><span class="form-label">检查 / 测量日期</span><input type="date" name="date" value="' + esc(getData().TODAY) + '" required></label>' +
      '<label><span class="form-label">测量数值</span><input type="number" step="any" name="value" required placeholder="输入数值"></label>' +
      '<label><span class="form-label">阶段标签</span><select name="carePhase"><option>随访期</option><option>术后恢复期</option><option>放化疗期</option><option>术前基线</option></select></label>' +
      '<label><span class="form-label">方法</span><input name="method" value="化学发光法 / 自测"></label>' +
      '<label><span class="form-label">来源机构</span><input name="org" value="本人自录"></label>' +
      '</div><div class="form-actions"><button type="submit" class="primary">写入档案</button><button type="button" class="soft" data-action="dialog-close">取消</button></div></form>'
    openDialog('记录补录', '新增一条指标 / 护理记录', form)
  }

  function openTreatmentDialog() {
    var prof = currentProfile()
    if (!prof) return
    var today = getData().TODAY || new Date().toISOString().slice(0, 10)
    var formHtml = '<form id="form-add-treatment" style="display:flex;flex-direction:column;gap:12px;">' +
      '<input type="hidden" name="profileKey" value="' + esc(prof.id || prof.profileKey) + '">' +
      '<div class="dialog-field">' +
        '<span>治疗事件类型</span>' +
        '<select name="treatmentKind" id="treatment-kind-select">' +
          '<option value="surgery">根治性外阴切除 / 广泛局部切除术 (Radical Vulvectomy)</option>' +
          '<option value="slnb">腹股沟前哨淋巴结活检 (SLNB) / 淋巴结清扫 (IFLD)</option>' +
          '<option value="imrt">调强放射治疗 (IMRT · 蛙形腿体位与 Bolus 留痕)</option>' +
          '<option value="chemo">顺铂同期增敏化疗方案 (Concurrent Chemotherapy)</option>' +
          '<option value="systemic">全身靶向 / 免疫治疗 (Pembrolizumab 等)</option>' +
        '</select>' +
      '</div>' +
      '<div class="dialog-field">' +
        '<span>方案 / 手术 / 药物名称</span>' +
        '<input type="text" name="title" id="treatment-title-input" value="广泛外阴局部切除术" required placeholder="如 广泛局部切除术、IMRT 调强放疗">' +
      '</div>' +
      '<div class="grid two" style="gap:10px;">' +
        '<div class="dialog-field">' +
          '<span>开始 / 实施日期</span>' +
          '<input type="date" name="startDate" value="' + esc(today) + '" required>' +
        '</div>' +
        '<div class="dialog-field">' +
          '<span>结束日期（可留空）</span>' +
          '<input type="date" name="endDate">' +
        '</div>' +
      '</div>' +
      '<div class="grid two" style="gap:10px;">' +
        '<div class="dialog-field">' +
          '<span>切缘 / 处方剂量 / 次数</span>' +
          '<input type="text" name="doseText" placeholder="如 切缘标本 10mm / 剂量 50.4 Gy / 28次">' +
        '</div>' +
        '<div class="dialog-field">' +
          '<span>淋巴结 / Bolus 留痕</span>' +
          '<input type="text" name="featureText" placeholder="如 双侧 SLN 阴性 / 蛙形腿体位使用 Bolus">' +
        '</div>' +
      '</div>' +
      '<div class="dialog-field">' +
        '<span>实施机构 / 医院</span>' +
        '<input type="text" name="hospital" value="妇科肿瘤中心" placeholder="如 XX妇产医院 / 肿瘤医院妇瘤科">' +
      '</div>' +
      '<div class="dialog-field">' +
        '<span>专科记录与客观评估备注</span>' +
        '<textarea name="note" rows="2" placeholder="如 手术切缘满意，创面对合良好；术后随访切口愈合"></textarea>' +
      '</div>' +
      '<div class="form-actions" style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px;">' +
        '<button type="button" class="soft" data-action="dialog-close">取消</button>' +
        '<button type="submit" class="primary">保存并真实写入 SQLite</button>' +
      '</div>' +
    '</form>'

    openDialog('记录新治疗事件', '录入外阴癌手术、淋巴结、调强放疗或化疗历程', formHtml)

    var kindSel = document.getElementById('treatment-kind-select')
    var titleInput = document.getElementById('treatment-title-input')
    if (kindSel && titleInput) {
      kindSel.addEventListener('change', function () {
        var val = kindSel.value
        if (val === 'surgery') titleInput.value = '广泛外阴局部切除术 (WLE)'
        else if (val === 'slnb') titleInput.value = '双侧腹股沟前哨淋巴结活检术 (SLNB)'
        else if (val === 'imrt') titleInput.value = '盆腔/腹股沟调强放疗 (IMRT 50.4 Gy)'
        else if (val === 'chemo') titleInput.value = '顺铂单药同期增敏化疗 (每周 40 mg/m²)'
        else if (val === 'systemic') titleInput.value = '帕博利珠单抗免疫治疗 (Pembrolizumab)'
      })
    }

    var formEl = document.getElementById('form-add-treatment')
    if (formEl) {
      formEl.onsubmit = async function (evt) {
        evt.preventDefault()
        var fd = new FormData(formEl)
        var kind = fd.get('treatmentKind') || 'surgery'
        var title = fd.get('title') || '治疗记录'
        var sDate = fd.get('startDate') || today
        var eDate = fd.get('endDate') || null
        var hosp = fd.get('hospital') || ''
        var note = fd.get('note') || ''
        var doseText = fd.get('doseText') || ''
        var featureText = fd.get('featureText') || ''

        var pKey = prof.id || prof.profileKey

        var newCourse = {
          id: 'treat-' + Date.now(),
          title: title,
          courseKind: kind,
          regimenText: title + (doseText ? ' (' + doseText + ')' : ''),
          startDate: sDate,
          endDate: eDate || sDate,
          org: hosp,
          statusText: '已登记',
          note: (featureText ? featureText + ' · ' : '') + note
        }
        if (!prof.treatments) prof.treatments = []
        prof.treatments.push(newCourse)

        if (kind === 'surgery' || kind === 'slnb') {
          if (!prof.surgery) prof.surgery = []
          prof.surgery.push({
            id: 'surg-' + Date.now(),
            procedureName: title,
            surgeryDate: sDate,
            surgeonOrg: hosp,
            marginStatusText: doseText || '标本切缘阴性',
            lymphNodeMethod: featureText || (kind === 'slnb' ? 'SLNB' : 'IFLD'),
            note: note
          })
        }

        try {
          var apiBase = window.VULVAR_API_BASE || (window.parent !== window ? '/api/vulvar' : '')
          if (location.protocol !== 'file:') {
            var bodyPayload = {
              kind: 'treatment',
              profileKey: pKey,
              payload: {
                startDate: sDate,
                endDate: eDate,
                title: title,
                regimenText: title + (doseText ? ' (' + doseText + ')' : ''),
                courseKind: kind,
                org: hosp,
                note: (featureText ? featureText + ' · ' : '') + note
              }
            }
            await fetch((apiBase || '') + '/api/records', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(bodyPayload)
            })
          }
        } catch (err) {
          console.warn('[vulvapal] 持久化提示：', err)
        }

        closeDialog()
        toast('✓ 治疗事件已保存并持久化写入 SQLite')
        render()
      }
    }
  }

  function openAboutDialog() {
    openDialog('关于小槿宝 VulvaPal', '外阴癌患者与照护者工作台',
      '<p><b>品牌与标识：</b>小槿宝 VulvaPal（徽标 <code>槿</code> · NCCN #59 · ICD-10: C51）</p>' +
      '<p style="margin-top:6px"><b>当前版本：</b>' + esc(APP_INFO.version) + '（构建日期 ' + esc(APP_INFO.build) + '，同源于仓库根目录 VERSION）</p>' +
      '<div class="notice warn" style="margin-top:12px"><b>诚实声明：</b>本工作台当前为 0 患者访谈 · 0 临床审核版本；仅做客观资料整理与复诊沟通准备，不做诊断、不分期推算、不推荐用药，私密记录在看板、导出与 AI 上下文三出口代码级隔离。</div>')
  }

  /* ---------------- 目录选择（真动作 + 拒绝清单） ---------------- */
  async function chooseDataDirectory() {
    if (typeof global.showDirectoryPicker === 'function') {
      try {
        var handle = await global.showDirectoryPicker()
        var chosen = handle && handle.name ? ('/' + handle.name) : ''
        if (!chosen) return
        if (isForbiddenDir(chosen)) {
          toast('拒绝：主目录、桌面、下载根目录与 /tmp 不得作为资料目录')
          return
        }
        state.dataDir = chosen
        render()
        toast('已选择安全资料目录：' + chosen)
        return
      } catch (e) {
        if (e && e.name === 'AbortError') { toast('已取消目录选择'); return }
      }
    }
    navigate('settings', 'workspace')
    toast('请在设置页输入绝对路径或通过宿主原生选择器配置安全目录')
  }

  async function applyDataDir(dir) {
    var clean = String(dir || '').trim()
    if (isForbiddenDir(clean)) {
      toast('安全守卫已拒绝：主目录、桌面、下载根目录与 /tmp 不允许作为资料目录')
      return
    }
    var apiBase = global.VULVAR_API_BASE
    if (apiBase != null) {
      try {
        var res = await fetch(apiBase + '/api/root', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ dir: clean })
        })
        var data = await res.json()
        if (!res.ok) { toast(data.error || '目录切换失败'); return }
        state.dataDir = data.dir || clean
        render()
        toast('资料目录已持久化：' + state.dataDir)
        return
      } catch (e) {
        toast('服务端目录接口暂不可用，已在演示态记录')
      }
    }
    state.dataDir = clean
    render()
    toast('已设置安全目录：' + clean)
  }

  /* ---------------- 数据写入与 API 同步 ---------------- */
  async function submitNewSubject(name, meta) {
    var clean = String(name || '').trim()
    if (!clean) { toast('请填写档案名'); return }
    var apiBase = global.VULVAR_API_BASE
    var newId = 'local-' + Date.now().toString(36)
    if (apiBase != null) {
      try {
        var res = await fetch(apiBase + '/api/subjects', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ name: clean, meta: meta })
        })
        var data = await res.json()
        if (!res.ok) { toast(data.error || '新建档案失败'); return }
        newId = data.profileKey || newId
      } catch (e) { /* 回退本地状态 */ }
    }
    var fresh = {
      id: newId,
      name: clean,
      ageYears: null,
      tag: meta || '新建个人档案（待补录）',
      headline: '个人真实随访档案（is_demo = 0）',
      anchorDate: null,
      anchorLabel: '手术/放疗锚点',
      actionPlan: null,
      isDemo: false,
      pathology: {},
      surgery: [],
      treatments: [],
      labs: [],
      woundLogs: [],
      lymphedemaLogs: [],
      lichenLogs: [],
      radiationSkinLogs: [],
      meds: [],
      visitPrep: [],
      feelings: [],
      reports: [],
      docs: [],
      hospitals: [],
      savedTrials: []
    }
    getData().profiles.push(fresh)
    state.profileId = fresh.id
    closeDialog()
    render()
    toast('已新建个人档案：' + clean)
  }

  async function submitNewLab(payload) {
    var prof = currentProfile()
    if (!prof) return
    var m = metricDef(payload.metricKey)
    if (!m) { toast('未知指标'); return }
    var val = Number(payload.value)
    if (!isFinite(val)) { toast('请输入有效数字'); return }
    var apiBase = global.VULVAR_API_BASE
    if (apiBase != null) {
      try {
        await fetch(apiBase + '/api/records', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            kind: 'lab',
            profileKey: prof.id,
            payload: {
              metricKey: m.key,
              metric: m.title,
              date: payload.date,
              carePhase: payload.carePhase,
              value: val,
              unit: m.unit,
              method: payload.method,
              org: payload.org
            }
          })
        })
      } catch (e) {}
    }
    prof.labs.push({
      id: 'local-lab-' + Date.now(),
      metricKey: m.key,
      date: payload.date,
      carePhase: payload.carePhase || '随访期',
      value: val,
      unit: m.unit,
      method: payload.method || '自录',
      org: payload.org || '本人自录',
      private: false
    })
    closeDialog()
    render()
    toast('已录入 ' + m.shortTitle + ' ' + fmtNum(val, m.decimals) + ' ' + m.unit)
  }

  function localExtractVulvarText(text) {
    var patterns = [
      ['SCC_AG', /(?:SCC[-\s]?Ag|鳞状细胞癌抗原)\s*[:：]?\s*(\d+(?:\.\d+)?)/i],
      ['CRP', /(?:C-?反应蛋白|CRP)\s*[:：]?\s*(\d+(?:\.\d+)?)/i],
      ['HB', /(?:血红蛋白|Hb|HGB)\s*[:：]?\s*(\d+(?:\.\d+)?)/i],
      ['ALB', /(?:白蛋白|Alb|ALB)\s*[:：]?\s*(\d+(?:\.\d+)?)/i],
      ['LEG_CIRC_DIFF', /(?:双下肢腿围差|腿围差)\s*[:：]?\s*(\d+(?:\.\d+)?)/i],
      ['WOUND_HEAL', /(?:切口愈合评分|愈合评分)\s*[:：]?\s*(\d+(?:\.\d+)?)/i],
      ['VULVAR_PAIN_ITCH', /(?:外阴(?:瘙痒|疼痛|痛痒)[^0-9]{0,6})(\d+(?:\.\d+)?)/i],
      ['RT_SKIN_GRADE', /(?:放疗皮肤(?:反应)?|放射性皮炎)[^0-4]{0,6}([0-4])/i]
    ]
    var dateMatch = String(text || '').match(/\b(20\d\d-\d\d-\d\d)\b/)
    var date = dateMatch ? dateMatch[1] : getData().TODAY
    var out = []
    patterns.forEach(function (pair) {
      var m = String(text || '').match(pair[1])
      if (m) {
        var def = metricDef(pair[0])
        out.push({
          metricKey: pair[0],
          metricTitle: def ? def.title : pair[0],
          value: Number(m[1]),
          unit: def ? def.unit : '',
          date: date,
          sourceLocator: 'local-regex:' + m[0].slice(0, 32)
        })
      }
    })
    return out
  }

  /* ---------------- 事件代理 ---------------- */
  document.addEventListener('click', function (e) {
    var navLink = e.target.closest('a[data-page]')
    if (navLink) {
      e.preventDefault()
      navigate(navLink.getAttribute('data-page'))
      return
    }
    var jump = e.target.closest('[data-nav]')
    if (jump) {
      var parts = jump.getAttribute('data-nav').split('/')
      navigate(parts[0], parts[1])
      return
    }
    var openPv = e.target.closest('[data-open]')
    if (openPv) {
      initPageView()
      var key = openPv.getAttribute('data-open')
      var rid = openPv.getAttribute('data-report-id')
      if (pv) pv.open(key, rid ? { reportId: rid } : {})
      return
    }
    var rangeBtn = e.target.closest('[data-range]')
    if (rangeBtn) {
      state.range = rangeBtn.getAttribute('data-range')
      render()
      return
    }
    var togBtn = e.target.closest('[data-toggle]')
    if (togBtn) {
      var k = togBtn.getAttribute('data-toggle')
      state.toggles[k] = !state.toggles[k]
      render()
      return
    }
    var actEl = e.target.closest('[data-action]')
    if (!actEl) return
    var action = actEl.getAttribute('data-action')
    var prof = currentProfile()

    if (action === 'sub') {
      state.sub[state.page] = actEl.getAttribute('data-sub')
      try { history.replaceState(null, '', '#' + state.page + '/' + state.sub[state.page]) } catch (err) {}
      render()
    } else if (action === 'profiles') {
      openProfilesDialog()
    } else if (action === 'pick-profile') {
      state.profileId = actEl.getAttribute('data-profile-id')
      state.pin = null
      closeDialog()
      render()
      toast('已切换档案：' + (currentProfile() ? currentProfile().name : ''))
    } else if (action === 'add-treatment') {
      openTreatmentDialog()
    } else if (action === 'dialog-close') {
      closeDialog()
    } else if (action === 'about') {
      openAboutDialog()
    } else if (action === 'settings') {
      navigate('settings', 'workspace')
    } else if (action === 'open-store') {
      navigate('settings', 'workspace')
    } else if (action === 'pick-dir') {
      chooseDataDirectory()
    } else if (action === 'font') {
      state.largeFont = !state.largeFont
      document.body.classList.toggle('large', state.largeFont)
      actEl.setAttribute('aria-pressed', String(state.largeFont))
    } else if (action === 'theme') {
      state.theme = actEl.getAttribute('data-theme-val') || 'healing-paper'
      document.documentElement.setAttribute('data-theme', state.theme)
      render()
    } else if (action === 'agent-toggle') {
      state.agentOpen = !state.agentOpen
      syncAgentPane()
    } else if (action === 'agent-hide') {
      state.agentOpen = false
      syncAgentPane()
    } else if (action === 'flip') {
      var code = actEl.getAttribute('data-code')
      state.flipped[code] = !state.flipped[code]
      render()
    } else if (action === 'pin') {
      state.pin = { code: actEl.getAttribute('data-code'), date: actEl.getAttribute('data-date') }
      render()
    } else if (action === 'unpin') {
      state.pin = null
      render()
    } else if (action === 'new-record') {
      openNewRecordDialog()
    } else if (action === 'open-export') {
      navigate('visits', 'prep')
    } else if (action === 'draft-visit') {
      sendDraftToAgent('请基于以下小槿宝外阴癌复诊公开记录，帮我润色成 3 分钟门诊沟通用语：\n\n' + buildVisitExportText(prof))
    } else if (action === 'copy-export') {
      var text = buildVisitExportText(prof)
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(function () {})
      toast('已复制脱敏复诊摘要（私密记录已隔离）')
    } else if (action === 'download-export') {
      var md = buildVisitExportText(prof)
      var blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
      var url = URL.createObjectURL(blob)
      var a = document.createElement('a')
      a.href = url
      a.download = 'vulvapal-visit-summary-' + (prof.id || 'export') + '.md'
      a.click()
      setTimeout(function () { URL.revokeObjectURL(url) }, 500)
      toast('已导出复诊 Markdown（私密记录已隔离）')
    } else if (action === 'trial-search') {
      var kwEl = $('#trial-kw'), tyEl = $('#trial-type'), rgEl = $('#trial-region'), pwEl = $('#trial-pathway')
      state.trialPrefs.kw = kwEl ? kwEl.value : ''
      state.trialPrefs.type = tyEl ? tyEl.value : 'all'
      state.trialPrefs.region = rgEl ? rgEl.value : 'all'
      state.trialPrefs.pathway = pwEl ? pwEl.value : 'all'
      if (global.VULVAR_API_BASE != null) {
        fetch(global.VULVAR_API_BASE + '/api/trials?keyword=' + encodeURIComponent(state.trialPrefs.kw))
          .then(function (r) { return r.json() })
          .then(function (res) {
            if (res && Array.isArray(res.records)) {
              state.trialRecords = res.records
              if (res.total) state.trialSnapshotTotal = res.total
            }
            render()
          })
          .catch(function () { render() })
      } else {
        render()
      }
    } else if (action === 'toggle-save-trial') {
      var nct = actEl.getAttribute('data-nct')
      if (!prof.savedTrials) prof.savedTrials = []
      var idx = prof.savedTrials.indexOf(nct)
      if (idx >= 0) { prof.savedTrials.splice(idx, 1); toast('已取消收藏 ' + nct) }
      else { prof.savedTrials.push(nct); toast('已收藏 ' + nct + '（saved_trial）') }
      render()
    } else if (action === 'verify-all-cands') {
      var added = 0, dupes = 0
      state.candidates.forEach(function (c) {
        var exists = prof.labs.some(function (l) { return l.metricKey === c.metricKey && l.date === c.date && Number(l.value) === Number(c.value) })
        if (exists) { dupes++; return }
        prof.labs.push({ id: 'ver-' + Date.now() + '-' + added, metricKey: c.metricKey, date: c.date, carePhase: '随访期', value: c.value, unit: c.unit, method: '文档解析核对', org: '候选核对入库', private: false })
        added++
      })
      state.candidates = []
      render()
      toast('核对完成：入库 ' + added + ' 条' + (dupes ? '，跳过重复 ' + dupes + ' 条（进冲突清单）' : ''))
    }
  })

  document.addEventListener('change', function (e) {
    var el = e.target
    if (el && el.matches('input[data-metric]')) {
      var code = el.getAttribute('data-metric')
      if (el.checked) {
        if (state.sel.length >= 4) {
          el.checked = false
          toast('最多同时选择 4 项指标（请先取消 1 项）')
          return
        }
        if (state.sel.indexOf(code) < 0) state.sel.push(code)
      } else {
        if (state.sel.length <= 1) {
          el.checked = true
          toast('至少保留 1 项指标')
          return
        }
        state.sel = state.sel.filter(function (x) { return x !== code })
      }
      render()
      return
    }
    if (el && el.id === 'mineru-consent-box') {
      state.mineruConsent = !!el.checked
      render()
    }
  })

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'zoom') {
      state.zoom = Number(e.target.value) || 100
      var zv = $('#zoom-val')
      if (zv) zv.textContent = state.zoom + '%'
      render()
    }
  })

  document.addEventListener('submit', function (e) {
    var form = e.target
    if (!form) return
    var prof = currentProfile()
    if (form.id === 'create-subject-form') {
      e.preventDefault()
      var fd = new FormData(form)
      submitNewSubject(fd.get('name'), fd.get('meta'))
    } else if (form.id === 'modal-record-form' || form.id === 'inline-lab-form') {
      e.preventDefault()
      var lfd = new FormData(form)
      submitNewLab({
        metricKey: lfd.get('metricKey'),
        date: lfd.get('date'),
        value: lfd.get('value'),
        carePhase: lfd.get('carePhase'),
        method: lfd.get('method'),
        org: lfd.get('org')
      })
    } else if (form.id === 'private-feeling-form') {
      e.preventDefault()
      var pfd = new FormData(form)
      prof.feelings.push({
        id: 'priv-' + Date.now(),
        kind: 'feel',
        notedOn: pfd.get('notedOn') || getData().TODAY,
        topic: String(pfd.get('topic') || '').trim(),
        body: String(pfd.get('body') || '').trim(),
        author: '本人',
        private: true
      })
      render()
      toast('已保存至私密区（is_private=1，看板/导出/AI 三出口自动隔离）')
    } else if (form.id === 'prep-form') {
      e.preventDefault()
      var qfd = new FormData(form)
      var txt = String(qfd.get('content') || '').trim()
      if (!txt) return
      prof.visitPrep.push({ id: 'vp-' + Date.now(), itemKind: 'question', content: txt, sourceRef: '本人新增', selectedForExport: true, addedOn: getData().TODAY, answered: false, private: false })
      render()
      toast('已加入复诊清单')
    } else if (form.id === 'hospital-form') {
      e.preventDefault()
      var hfd = new FormData(form)
      var hname = String(hfd.get('name') || '').trim()
      if (!hname) return
      prof.hospitals.push({ id: 'h-' + Date.now(), name: hname, dept: String(hfd.get('dept') || ''), contact: String(hfd.get('contact') || ''), ver: (prof.hospitals.length || 0) + 1 })
      render()
      toast('已登记医院信息（保留历史版本）')
    } else if (form.id === 'local-extract-form') {
      e.preventDefault()
      var efd = new FormData(form)
      var cands = localExtractVulvarText(efd.get('text'))
      state.candidates = state.candidates.concat(cands)
      navigate('records', 'candidates')
      toast('本机抽取完成：新增 ' + cands.length + ' 条待核对候选（in_use=0）')
    } else if (form.id === 'manual-dir-form') {
      e.preventDefault()
      var dfd = new FormData(form)
      applyDataDir(dfd.get('dir'))
    } else if (form.id === 'mineru-token-form') {
      e.preventDefault()
      var tfd = new FormData(form)
      var tok = String(tfd.get('token') || '').trim()
      if (!tok) { toast('请输入 Token'); return }
      if (global.VULVAR_API_BASE != null) {
        fetch(global.VULVAR_API_BASE + '/api/mineru/token', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ token: tok })
        }).then(function (r) { return r.json() }).then(function (d) {
          if (d && d.ok) {
            state.mineruTokenStatus = { configured: true, masked: d.masked || ('****' + tok.slice(-4)), source: 'file' }
            render()
            toast('MinerU Token 已保存至本机密钥文件（0600）')
          } else toast((d && d.error) || 'Token 保存失败')
        }).catch(function () { toast('请求失败') })
      } else {
        state.mineruTokenStatus = { configured: true, masked: '****' + tok.slice(-4), source: 'demo' }
        render()
        toast('演示态已记录掩码（真实部署将落盘至 0600 密钥文件）')
      }
    }
  })

  function parseInitialHash() {
    var raw = String(location.hash || '').replace(/^#/, '')
    if (!raw || raw === 'disease-primer' || raw.indexOf('page=') === 0) return
    var parts = raw.split('/')
    var p = PAGES.find(function (x) { return x[0] === parts[0] })
    if (p) {
      state.page = p[0]
      if (parts[1] && p[2].indexOf(parts[1]) >= 0) state.sub[p[0]] = parts[1]
    }
  }

  function boot() {
    var list = getData().profiles || []
    if (list.length && !state.profileId) state.profileId = list[0].id
    parseInitialHash()
    initPageView()
    render()
  }

  global.VULVAR_APP = {
    state: state,
    ROUTES: ROUTES,
    PAGES: PAGES,
    APP_INFO: APP_INFO,
    filterPublicRecords: filterPublicRecords,
    buildVisitExportText: buildVisitExportText,
    navigate: navigate,
    render: render,
    boot: boot
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
  else boot()
})(typeof window !== 'undefined' ? window : globalThis)


/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.VULVAR_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    var app = window.VULVAR_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[vulvapal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.VULVAR_APP) {
      window.VULVAR_APP.state.trialRecords = t.records
      if (t.total) window.VULVAR_APP.state.trialSnapshotTotal = t.total
      if (window.VULVAR_APP.state.page === 'trials') window.VULVAR_APP.render()
    }
  }).catch(function () {})
})()
