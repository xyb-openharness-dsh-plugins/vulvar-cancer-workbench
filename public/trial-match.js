/* 35 号 · 外阴癌临床试验粗筛纯函数（小槿宝 VulvaPal · 仅展示层计算）
 * 红线约束：
 *   1. 判据只来自快照真实字段（title/conditions/studyType/overallStatus/hasChinaSite）；未结构化项标 '?' 不进已对照分母；
 *   2. 可对照项不足 2 条不出百分数（pct = null，归入「暂不分层」）；
 *   3. 待确认（'?'）按 0 符合计，不进已对照分母；
 *   4. 符合度 pct 只在展示层计算，不写判读列、不称"入选资格"或"疗效预测"；
 *   5. 登记状态一律标注「未核实，以官方登记页与主诊医生为准 · 快照 2026-11-23」。
 */
;(function (global) {
  'use strict'

  var RELEVANT = /vulv(a|ar)|labia|clitor|bartholin|外阴|大阴唇|小阴唇|前庭大腺|uVIN|dVIN|VIN\b/i

  function items(facts, prefs) {
    var out = []
    var title = String((facts && (facts.fullTitle || facts.title)) || '')
    var conds = Array.isArray(facts && facts.conditions) ? facts.conditions.join(' / ') : String((facts && facts.conditions) || '')
    var haystack = title + ' ' + conds
    var rawType = String((facts && (facts.rawStudyType || facts.studyType)) || '')
    var status = String((facts && facts.overallStatus) || '')
    var hasChina = Boolean(facts && facts.hasChinaSite)
    var prefType = prefs && prefs.type ? String(prefs.type) : 'all'
    var prefRegion = prefs && prefs.region ? String(prefs.region) : 'all'
    var prefPathway = prefs && prefs.pathway ? String(prefs.pathway) : 'all'

    /* ① 疾病相关性（硬性条件） */
    var relOk = Boolean(facts && facts.isVulvarSpecific) || RELEVANT.test(haystack)
    out.push({
      state: relOk ? '✓' : '✕',
      label: '与本台疾病相关（外阴癌 / 外阴鳞癌 / 外阴上皮内瘤变）',
      hard: true,
      got: '题目「' + (title.length > 48 ? title.slice(0, 48) + '…' : title) + '」',
      req: '登记题目或适应症字段包含外阴肿瘤相关词条'
    })

    /* ①b 受试人群红线：健康人群 / 预防性疫苗试验不是肿瘤患者治疗试验（2026-11-24 实测 9 价 HPV 疫苗试验误判 100%） */
    var healthyPop = /healthy\s+(volunteer|participant|female|male|adult|subject|women|men)s?|健康(人群|志愿者|女性|男性|受试者)/i.test(haystack + ' ' + title)
    var prophVaccine = /vaccin|疫苗/i.test(haystack + ' ' + title) && /immunogenicity|prophylactic|preventive|9-valent|nine-valent|nonavalent|quadrivalent|bivalent|免疫原性|预防性/i.test(haystack + ' ' + title) && !/therapeutic|treatment of|治疗性/i.test(haystack + ' ' + title)
    if (healthyPop || prophVaccine) {
      out.push({
        state: '✕',
        label: '受试人群为肿瘤患者（非健康人群 / 预防性疫苗试验）',
        hard: true,
        got: '题目/适应症提示：健康人群或预防性疫苗研究',
        req: '本台只对照肿瘤患者治疗/随访类研究；预防性疫苗试验不适用已确诊患者'
      })
    }

    /* ② 研究类型偏好（建档确认后参与对照） */
    if (prefType !== 'all') {
      var wantInterv = prefType === 'interventional'
      var isInterv = /INTERVENTIONAL|干预|介入/i.test(rawType)
      var isObs = /OBSERVATIONAL|观察/i.test(rawType)
      var typeKnown = isInterv || isObs
      out.push({
        state: !typeKnown ? '?' : ((wantInterv && isInterv) || (!wantInterv && isObs) ? '✓' : '✕'),
        label: '研究类型与偏好一致',
        hard: false,
        got: rawType ? '快照字段 studyType：「' + rawType + '」' : '快照未填 studyType（待核原登记页）',
        req: '建档偏好：' + (wantInterv ? '干预性研究（INTERVENTIONAL）' : '观察性研究（OBSERVATIONAL）')
      })
    } else if (rawType) {
      out.push({
        state: /INTERVENTIONAL|OBSERVATIONAL|干预|观察/i.test(rawType) ? '✓' : '?',
        label: '已登记明确研究类型',
        hard: false,
        got: '快照字段 studyType：「' + rawType + '」',
        req: '登记库具备明确研究类型字段'
      })
    }

    /* ③ 地区/中国中心偏好 */
    if (prefRegion === 'china') {
      out.push({
        state: hasChina ? '✓' : '✕',
        label: '登记信息含中国/港澳台研究中心',
        hard: false,
        got: hasChina ? '快照地区字段含中国/港澳台中心（待核实地开组状态）' : '快照地区字段未见中国中心',
        req: '建档偏好：优先查看含中国/港澳台中心的登记研究'
      })
    }

    /* ④ 发病通路/病理关键词（仅当患者建档确认了通路） */
    if (prefPathway === 'hpv_associated') {
      var mentionsHpv = /\bHPV\b|p16|human papillomavirus|immunotherap|pembrolizumab|nivolumab|cemiplimab|chemoradi/i.test(haystack)
      out.push({
        state: mentionsHpv ? '✓' : '?',
        label: '登记词条提及 HPV 通路或外阴放化疗/系统研究',
        hard: false,
        got: mentionsHpv ? '标题/适应症含 HPV 或相关治疗词条（具体入排需核方案原文）' : '快照摘要未结构化标注 HPV 状态，标为待确认',
        req: '档案已确认 HPV 依赖型（p16+），实际入排条件以研究方案原文为准'
      })
    } else if (prefPathway === 'hpv_independent') {
      var mentionsSurgery = /surg|sentinel|lymph|margin|vulv|lichen|p53|dVIN|radiotherap/i.test(haystack)
      out.push({
        state: mentionsSurgery ? '✓' : '?',
        label: '登记词条涉及外阴手术/切缘/淋巴结或非HPV背景随访',
        hard: false,
        got: mentionsSurgery ? '标题/适应症含外阴手术、前哨淋巴结或随访相关词条' : '快照摘要未结构化标注 p53/硬化性苔藓状态，标为待确认',
        req: '档案已确认 HPV 非依赖型（p53 突变/硬化性苔藓），实际入排条件以方案原文为准'
      })
    }

    /* ⑤ 招募状态（硬口径：登记状态未核实，始终标待确认 '?' 不进分母） */
    out.push({
      state: '?',
      label: '当前招募与入排资格（待核官方登记页）',
      hard: false,
      got: '快照登记状态：' + (status || '未知') + '（登记状态一律未核实，条目无法结构化替代入排审核，标为待确认，需核方案原文 · 快照 2026-11-23）',
      req: '实时在招且符合全部入排标准——以 ClinicalTrials.gov 官方登记页与研究中心核实为准'
    })

    return out
  }

  function score(itemList) {
    var list = itemList || []
    var hardFail = list.some(function (i) { return i.hard && i.state === '✕' })
    var comparable = list.filter(function (i) { return i.state !== '?' })
    var unknown = list.filter(function (i) { return i.state === '?' }).length
    if (hardFail) {
      return {
        pct: 0,
        ok: 0,
        m: comparable.length,
        unknown: unknown,
        tier: '硬性条件不满足',
        reason: '未满足硬性条件（疾病相关性或受试人群为肿瘤患者）；仅作粗筛参考，登记状态未核实 · 快照 2026-11-23'
      }
    }
    if (comparable.length < 2) {
      return {
        pct: null,
        ok: comparable.filter(function (i) { return i.state === '✓' }).length,
        m: comparable.length,
        unknown: unknown,
        tier: '需补充信息',
        reason: '可对照项不足 2 条，暂不出粗筛百分数；待确认项按 0 符合计，需核方案原文 · 快照 2026-11-23'
      }
    }
    var ok = comparable.filter(function (i) { return i.state === '✓' }).length
    var pct = Math.round((ok / comparable.length) * 100)
    return {
      pct: pct,
      ok: ok,
      m: comparable.length,
      unknown: unknown,
      tier: tierOf(pct),
      reason: '粗筛符合度仅反映已对照字段命中比例，不是入组资格，也不代表效果；登记状态未核实 · 快照 2026-11-23'
    }
  }

  function tierOf(pct) {
    if (pct == null) return '需补充信息'
    if (pct >= 75) return '字段都对得上'
    if (pct >= 40) return '部分对得上'
    if (pct >= 1) return '需补充信息'
    return '硬性条件不满足'
  }

  function tierLabel(pct) {
    if (pct == null) return '需补充信息（可对照不足 2 条）'
    if (pct >= 75) return '高 · 字段都对得上'
    if (pct >= 40) return '中 · 部分对得上'
    if (pct >= 1) return '低 · 少数对得上'
    return '硬性条件不满足'
  }

  global.VulvarTrialMatch = {
    items: items,
    score: score,
    tier: tierOf,
    tierLabel: tierLabel,
    RELEVANT: RELEVANT
  }
})(typeof window !== 'undefined' ? window : globalThis)
