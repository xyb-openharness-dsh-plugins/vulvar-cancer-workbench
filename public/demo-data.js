/* 小槿宝 VulvaPal · 外阴癌工作台合成演示数据（与 docs/SPEC.md §4 及 schema/schema.sql 完全同源）
 * 全部人物、病历、数值为高仿真虚构合成示例（isDemo: true），仅用于功能演示；
 * 临床试验样本直接取自 research/trials-snapshot.json（ClinicalTrials.gov API v2，2026-11-23，共 304 条）。 */
;(function (global) {
  'use strict'

  var METRIC_GROUPS = [
    { key: 'tumor_inflammation', title: '肿瘤标志物与炎症' },
    { key: 'hematology_nutrition', title: '血液耐受与营养' },
    { key: 'wound_lymphedema', title: '淋巴水肿与切口恢复' },
    { key: 'symptom_skin', title: '症状与放疗皮肤反应' }
  ]

  var METRIC_DEFS = [
    {
      key: 'SCC_AG',
      title: '鳞状细胞癌抗原（SCC-Ag）',
      shortTitle: 'SCC-Ag',
      category: 'tumor_inflammation',
      catTitle: '肿瘤标志物与炎症',
      unit: 'ng/mL',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#b83b68',
      ctcaeTerm: null,
      refNote: '常用参考上限 <1.5 ng/mL（以当次化验单自带上限为准，跨实验室/方法不合并）',
      note: '外阴鳞癌随访常用肿瘤标志物；仅回顾趋势，不替代影像或病理结论。'
    },
    {
      key: 'CRP',
      title: 'C-反应蛋白（CRP）',
      shortTitle: 'CRP',
      category: 'tumor_inflammation',
      catTitle: '肿瘤标志物与炎症',
      unit: 'mg/L',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#d45c7a',
      ctcaeTerm: null,
      refNote: '常用参考上限 <10.0 mg/L（随化验单留存 ref_high）',
      note: '辅助回顾术后切口炎性反应或放疗期皮肤炎症变化。'
    },
    {
      key: 'HB',
      title: '血红蛋白（Hb）',
      shortTitle: '血红蛋白 Hb',
      category: 'hematology_nutrition',
      catTitle: '血液耐受与营养',
      unit: 'g/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#b36b12',
      ctcaeTerm: '贫血（CTCAE v5.0：G1 <120–≥100；G2 <100–≥80；G3 <80）',
      refNote: '女性常用参考 115–150 g/L；启用 CTCAE v5.0 贫血客观阈值对照（对照不是诊断）',
      note: '手术失血与同步放化疗期间的骨髓耐受监测。'
    },
    {
      key: 'ALB',
      title: '血清白蛋白（Alb）',
      shortTitle: '白蛋白 Alb',
      category: 'hematology_nutrition',
      catTitle: '血液耐受与营养',
      unit: 'g/L',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#d18b2a',
      ctcaeTerm: '低白蛋白血症（CTCAE v5.0：G1 <35–30；G2 <30–20；G3 <20）',
      refNote: '常用参考 35–55 g/L；对照 CTCAE v5.0 低白蛋白客观区间',
      note: '会阴切口愈合与放化疗期营养支持的重要客观参考。'
    },
    {
      key: 'LEG_CIRC_DIFF',
      title: '双下肢腿围差',
      shortTitle: '双下肢腿围差',
      category: 'wound_lymphedema',
      catTitle: '淋巴水肿与切口恢复',
      unit: 'cm',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2d7d6b',
      ctcaeTerm: null,
      refNote: '四点位同体位测量左右最大绝对差；≥2.0 cm 仅提示值得向康复/治疗团队报告',
      note: '腹股沟 SLN / IFLD 术后及放疗后下肢淋巴水肿客观周径差，变化按绝对差值标注。'
    },
    {
      key: 'WOUND_HEAL',
      title: '会阴切口愈合评分',
      shortTitle: '切口愈合评分',
      category: 'wound_lymphedema',
      catTitle: '淋巴水肿与切口恢复',
      unit: '分',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#4e9a87',
      ctcaeTerm: null,
      refNote: '0–10 分护理/患者观察记录（渗液/红肿/裂开/干燥度），数值越高表示愈合越平稳',
      note: '仅记录同一评估协议下的客观变化，不替代切口感染临床检查。'
    },
    {
      key: 'VULVAR_PAIN_ITCH',
      title: '外阴瘙痒 / 疼痛自评',
      shortTitle: '外阴痛痒 NRS',
      category: 'symptom_skin',
      catTitle: '症状与放疗皮肤反应',
      unit: '分',
      decimals: 0,
      chartMode: 'discrete_node',
      changeMode: 'abs',
      color: '#7b5ea8',
      ctcaeTerm: null,
      refNote: '0–10 分 NRS 主观自评；一图秀仅画离散强度节点，不连线',
      note: '记录术后切口牵拉痛、硬化性苔藓瘙痒或放疗灼痛，不与检验数值混轴。'
    },
    {
      key: 'RT_SKIN_GRADE',
      title: '放疗湿性脱皮皮肤反应',
      shortTitle: '放疗皮肤反应',
      category: 'symptom_skin',
      catTitle: '症状与放疗皮肤反应',
      unit: '级',
      decimals: 0,
      chartMode: 'discrete_node',
      changeMode: 'abs',
      color: '#a3488a',
      ctcaeTerm: '放射性皮炎（CTCAE v5.0：0 无；1 淡红斑；2 皱褶斑片湿性脱皮；3 融合湿性脱皮；4 坏死溃疡）',
      refNote: '对照 CTCAE v5.0 0–4 级放射性皮炎，一图秀仅画离散节点，不连线',
      note: '记录放疗期间及放疗后外阴与腹股沟皮肤湿性脱皮反应，对照不是诊断。'
    }
  ]

  var TRIAL_SNAPSHOT_META = {
    snapshotDate: '2026-11-23',
    source: 'ClinicalTrials.gov API v2',
    total: 304,
    relevant: 269,
    recruiting: 60,
    chinaSites: 32,
    honestyNote: '当前快照采自 ClinicalTrials.gov API v2（2026-11-23，共 304 条）；登记状态一律未核实，粗筛符合度不代表入组资格或疗效，中国大陆药物适应证以国家药监局 NMPA 官方批件为准。'
  }

  var TRIAL_SAMPLES = [
    {
      recordId: 'ctgov:NCT06292689',
      nctId: 'NCT06292689',
      title: 'A Phase II, Single-arm, Multicenter, Prospective Study of Cardunolizumab in Recurrent or Metastatic Vulvar and Vaginal Cancer',
      fullTitle: 'A Phase II, Single-arm, Multicenter, Prospective Study of Cardunolizumab in Recurrent or Metastatic Vulvar and Vaginal Cancer',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE2'],
      conditions: ['Vulvar and Vaginal Cancer'],
      interventions: ['Cardunolizumab'],
      countries: ['China'],
      hasChinaSite: true,
      isVulvarSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT06292689',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    },
    {
      recordId: 'ctgov:NCT05076942',
      nctId: 'NCT05076942',
      title: 'Groningen International Study on Sentinel Nodes in Vulvar Cancer-III (GROINSS-V-III)',
      fullTitle: 'Groningen International Study on Sentinel Nodes in Vulvar Cancer-III, a Prospective Phase II Treatment Trial',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE2'],
      conditions: ['Vulvar Cancer', 'Sentinel Lymph Node', 'Lymph Node Metastases'],
      interventions: ['Radiotherapy combined with cisplatin', 'Cisplatin'],
      countries: ['United States', 'Netherlands'],
      hasChinaSite: false,
      isVulvarSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT05076942',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    },
    {
      recordId: 'ctgov:NCT05576831',
      nctId: 'NCT05576831',
      title: 'STRatIfication of Vulvar Squamous Cell Carcinoma by HPV and p53 Status to Guide Excision (STRIVE Study)',
      fullTitle: 'STRatIfication of Vulvar Squamous Cell Carcinoma by HPV and p53 Status to Guide Excision: STRIVE Study',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['NA'],
      conditions: ['Vulvar Cancer'],
      interventions: ['Re-excision'],
      countries: ['Canada'],
      hasChinaSite: false,
      isVulvarSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT05576831',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    },
    {
      recordId: 'ctgov:NCT04169763',
      nctId: 'NCT04169763',
      title: 'Nelfinavir, Cisplatin, and External Beam Radiation Therapy for Locally Advanced Vulvar Cancer',
      fullTitle: 'A Phase I Study of Nelfinavir and Cisplatin Chemotherapy Concurrent With Pelvic Radiation for Locally Advanced Vulvar Cancer Not Amenable to Surgical Resection',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE1'],
      conditions: ['Stage II Vulvar Cancer', 'Stage III Vulvar Cancer', 'Stage IIIA/IIIB Vulvar Cancer'],
      interventions: ['Cisplatin', 'External Beam Radiation Therapy', 'Nelfinavir'],
      countries: ['United States'],
      hasChinaSite: false,
      isVulvarSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT04169763',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    },
    {
      recordId: 'ctgov:NCT04192253',
      nctId: 'NCT04192253',
      title: 'Neoadjuvant Carboplatin and Paclitaxel Chemotherapy in Locally Advanced Vulvar Carcinoma (VULCANize)',
      fullTitle: 'Treatment of Locally Advanced VULvar CArcinoma in a Neoadjuvant Setting With Carboplatin and Paclitaxel Chemotherapy (VULCANize)',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE2'],
      conditions: ['Locally Advanced Squamous Cell Carcinoma of the Vulva'],
      interventions: ['Paclitaxel and Carboplatin'],
      countries: ['Netherlands'],
      hasChinaSite: false,
      isVulvarSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT04192253',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    },
    {
      recordId: 'ctgov:NCT04161664',
      nctId: 'NCT04161664',
      title: 'Treatment of Metastatic Vulvar Carcinoma With Carboplatin and Paclitaxel Chemotherapy (CRAVAT)',
      fullTitle: 'Treatment of Metastatic Vulvar Carcinoma With Carboplatin and Paclitaxel Chemotherapy (CRAVAT)',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE2'],
      conditions: ['Metastatic Squamous Cell Carcinoma of the Vulva'],
      interventions: ['Paclitaxel and Carboplatin'],
      countries: ['Netherlands'],
      hasChinaSite: false,
      isVulvarSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT04161664',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    },
    {
      recordId: 'ctgov:NCT05395962',
      nctId: 'NCT05395962',
      title: 'Electrochemotherapy With Carboplatinum Plus Bleomycin Versus Bleomycin Alone in Vulvar Cancer (ElechtraPlatinum)',
      fullTitle: 'Electrochemotherapy With Carboplatinum Plus Bleomycin Versus Bleomycin Alone in Vulvar Cancer: the ElechtraPlatinum Study',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE2'],
      conditions: ['Vulvar Cancer'],
      interventions: ['Carboplatin', 'Bleomycin'],
      countries: ['Italy'],
      hasChinaSite: false,
      isVulvarSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT05395962',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    },
    {
      recordId: 'ctgov:NCT05457595',
      nctId: 'NCT05457595',
      title: 'Clinical Study on the Re-irradiation of Lateral Pelvic Recurrences of Gynecological Malignancies',
      fullTitle: 'Phase II Clinical Study on the Re-irradiation of Lateral Pelvic Recurrences of Gynecological Malignancies',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['NA'],
      conditions: ['Tumor Recurrence', 'Malignant Epithelial Neoplasm of Vulva'],
      interventions: ['Carbon ion radiation therapy'],
      countries: ['Italy'],
      hasChinaSite: false,
      isVulvarSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT05457595',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    },
    {
      recordId: 'ctgov:NCT01300663',
      nctId: 'NCT01300663',
      title: 'Patient Reported Outcome Instrument to Assess Surgical Wound Symptoms in Women With Vulvar Neoplasms (WOMAN-PRO)',
      fullTitle: 'Creating and Validating a Patient-reported Outcome Instrument to Assess Symptom Experience Related to Surgical Wounds in Women With Vulvar Neoplasms',
      studyType: '观察性（OBSERVATIONAL）',
      rawStudyType: 'OBSERVATIONAL',
      overallStatus: 'UNKNOWN',
      phases: [],
      conditions: ['Vulvar Intraepithelial Neoplasia', 'Vulvar Cancer'],
      interventions: [],
      countries: ['Germany', 'Switzerland'],
      hasChinaSite: false,
      isVulvarSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT01300663',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    },
    {
      recordId: 'ctgov:NCT01321697',
      nctId: 'NCT01321697',
      title: 'Non-Randomized Study to Evaluate Leg Lymphatic Drainage Associated With Surgical Intervention for Vulvar Cancer',
      fullTitle: 'A Non-Randomized Study to Evaluate Leg Lymphatic Drainage Associated With Surgical Intervention for Vulvar Cancer',
      studyType: '观察性（OBSERVATIONAL）',
      rawStudyType: 'OBSERVATIONAL',
      overallStatus: 'TERMINATED',
      phases: [],
      conditions: ['Vulvar Cancer'],
      interventions: ['Routine Leg edema and groin dissection'],
      countries: ['United States'],
      hasChinaSite: false,
      isVulvarSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT01321697',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    },
    {
      recordId: 'ctgov:NCT01304667',
      nctId: 'NCT01304667',
      title: 'Chemo- and Radiotherapy in Epithelial Vulvar Cancer',
      fullTitle: 'Chemo- and Radiotherapy in Epithelial Vulvar Cancer',
      studyType: '观察性（OBSERVATIONAL）',
      rawStudyType: 'OBSERVATIONAL',
      overallStatus: 'COMPLETED',
      phases: [],
      conditions: ['Radio/Chemotherapy in Node Positive Advanced Vulvar Cancer'],
      interventions: [],
      countries: ['Germany'],
      hasChinaSite: false,
      isVulvarSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT01304667',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    },
    {
      recordId: 'ctgov:NCT00003325',
      nctId: 'NCT00003325',
      title: 'Intraoperative Lymphatic Mapping in Patients With Stage I and II Squamous Carcinoma of the Vulva (GOG-0173)',
      fullTitle: 'Intraoperative Lymphatic Mapping in Patients With Stage I and II Squamous Carcinoma of the Vulva',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'COMPLETED',
      phases: ['PHASE3'],
      conditions: ['Vulvar Cancer'],
      interventions: ['Sentinel lymph node mapping'],
      countries: ['United States'],
      hasChinaSite: false,
      isVulvarSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT00003325',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    },
    {
      recordId: 'ctgov:NCT00014599',
      nctId: 'NCT00014599',
      title: 'Paclitaxel in Treating Patients With Locally Advanced, Metastatic, or Recurrent Cancer of the Vulva',
      fullTitle: 'Phase II Clinical Trial On Taxol As Single Agent In Locally Advanced And/Or Metastatic Or Recurrent Vulva Cancer',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'COMPLETED',
      phases: ['PHASE2'],
      conditions: ['Vulvar Cancer'],
      interventions: ['Paclitaxel'],
      countries: ['Belgium', 'France', 'Italy', 'Netherlands'],
      hasChinaSite: false,
      isVulvarSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT00014599',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    },
    {
      recordId: 'ctgov:NCT00003704',
      nctId: 'NCT00003704',
      title: 'Oral Capecitabine With Pelvic Radiation in Unresectable or Recurrent Colorectal Cancer',
      fullTitle: 'Phase I Study of Oral Capecitabine (Xeloda) as a Radiation Enhancer in Locally Unresectable, Residual, or Recurrent Colorectal Cancer Localized in the Pelvis',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'COMPLETED',
      phases: ['PHASE1'],
      conditions: ['Pelvic Solid Tumor'],
      interventions: ['Capecitabine', 'Radiation therapy'],
      countries: ['United States', 'Canada'],
      hasChinaSite: false,
      isVulvarSpecific: false,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT00003704',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-23'
    }
  ]

  var PROFILES = [
    {
      id: 'demo_a_chen',
      name: '陈秀兰',
      ageYears: 67,
      tag: 'FIGO IB 期 · 术后第 12 天（愈合与苔藓维持期）',
      headline: '改良广泛切除 + 左侧 SLN 0/2 阴性 · 最近切缘 9.0 mm（≥8 mm 参考口径）· 硬化性苔藓背景',
      anchorDate: '2026-11-11',
      anchorLabel: '手术日',
      actionPlan: '切缘 ≥8 mm 阴性且前哨淋巴结阴性（0/2），术后暂不需要辅助放疗；待会阴切口完全愈合后恢复 0.05% 丙酸氯倍他索乳膏每周 2 次避开瘢痕区外涂维持，每 3 个月妇科门诊复查。',
      isDemo: true,
      pathology: {
        specimenDate: '2026-11-14',
        biopsySite: '左侧大阴唇外侧（距中线 2.6 cm，外周型）',
        histologyText: '高分化角化型鳞状细胞癌',
        tumorSizeMm: 28,
        doiMm: 3.2,
        midlineDistanceMm: 26,
        adjacentInvolvement: '无（未累及尿道、阴道及肛门）',
        hpvPathway: 'hpv_independent',
        hpvPathwayLabel: 'HPV 非依赖型（HPV-independent）',
        p16Status: '阴性（negative）',
        p53Status: '异常弥漫强过表达（突变型）',
        vinPrecursor: '分化型外阴上皮内瘤变（dVIN）',
        lichenSclerosusYears: 8,
        documentedFigoText: '2021 FIGO IB 期（原发灶 >2 cm 且 DOI >1 mm，淋巴结阴性）',
        pathologyOrg: '示例市妇产医院病理科',
        reportRef: 'BL-2026-1114-01'
      },
      surgery: [
        {
          id: 'chen-s1',
          surgeryDate: '2026-11-11',
          procedureName: '改良广泛外阴局部切除术 + 左侧腹股沟前哨淋巴结活检（SLN）',
          laterality: 'left',
          minMarginMm: 9.0,
          marginStatusText: '四象限及基底切缘均为阴性，最近病理切缘 9.0 mm（符合 ≥8 mm 安全边界参考口径）',
          lymphNodeMethod: 'SLN',
          slnTracer: '纳米炭 + 亚甲蓝双示踪',
          nodesExamined: 2,
          nodesPositive: 0,
          maxMetastasisMm: null,
          enePresent: 0,
          fixedOrUlcerated: 0,
          surgeonOrg: '示例市妇产医院妇科肿瘤科',
          note: '术中显影良好，左腹股沟检出 2 枚前哨淋巴结，冰冻及石蜡切片均未见宏转移或微转移。'
        }
      ],
      treatments: [
        {
          id: 'chen-t1',
          courseKind: 'surgery',
          title: '广泛切除 + 左 SLN',
          regimenText: '改良广泛外阴局部切除术 + 左侧前哨淋巴结活检（最近切缘 9.0 mm，SLN 0/2 阴性）',
          startDate: '2026-11-11',
          endDate: '2026-11-11',
          totalDoseGy: null,
          fractions: null,
          bolusUsed: null,
          concurrentChemo: null,
          statusText: '已完成',
          org: '示例市妇产医院妇科肿瘤科',
          note: '术后暂无需辅助放化疗。'
        },
        {
          id: 'chen-t2',
          courseKind: 'maintenance',
          title: '硬化性苔藓维持计划',
          regimenText: '待会阴切口完全愈合后恢复 0.05% 丙酸氯倍他索乳膏每周 2 次避开瘢痕区外涂',
          startDate: '2026-11-11',
          endDate: '2026-11-23',
          totalDoseGy: null,
          fractions: null,
          bolusUsed: null,
          concurrentChemo: null,
          statusText: '愈合等待恢复',
          org: '示例市妇产医院妇科门诊',
          note: '既往 8 年硬化性苔藓病史，术后切口期暂停外涂。'
        }
      ],
      labs: [
        { id: 'a-l1', metricKey: 'SCC_AG', date: '2026-11-05', carePhase: '术前基线', value: 1.2, unit: 'ng/mL', refLow: 0, refHigh: 1.5, method: '化学发光法', org: '示例市妇产医院检验科', reportId: 'LAB-A-01', private: false },
        { id: 'a-l2', metricKey: 'SCC_AG', date: '2026-11-18', carePhase: '术后恢复期', value: 1.1, unit: 'ng/mL', refLow: 0, refHigh: 1.5, method: '化学发光法', org: '示例市妇产医院检验科', reportId: 'LAB-A-02', private: false },
        { id: 'a-l3', metricKey: 'SCC_AG', date: '2026-11-22', carePhase: '术后恢复期', value: 1.1, unit: 'ng/mL', refLow: 0, refHigh: 1.5, method: '化学发光法', org: '示例市妇产医院检验科', reportId: 'LAB-A-03', private: false },

        { id: 'a-l4', metricKey: 'CRP', date: '2026-11-05', carePhase: '术前基线', value: 4.2, unit: 'mg/L', refLow: 0, refHigh: 10.0, method: '免疫比浊法', org: '示例市妇产医院检验科', reportId: 'LAB-A-01', private: false },
        { id: 'a-l5', metricKey: 'CRP', date: '2026-11-13', carePhase: '术后恢复期', value: 28.5, unit: 'mg/L', refLow: 0, refHigh: 10.0, method: '免疫比浊法', org: '示例市妇产医院检验科', reportId: 'LAB-A-02', private: false },
        { id: 'a-l6', metricKey: 'CRP', date: '2026-11-18', carePhase: '术后恢复期', value: 12.6, unit: 'mg/L', refLow: 0, refHigh: 10.0, method: '免疫比浊法', org: '示例市妇产医院检验科', reportId: 'LAB-A-02', private: false },
        { id: 'a-l7', metricKey: 'CRP', date: '2026-11-22', carePhase: '术后恢复期', value: 8.4, unit: 'mg/L', refLow: 0, refHigh: 10.0, method: '免疫比浊法', org: '示例市妇产医院检验科', reportId: 'LAB-A-03', private: false },

        { id: 'a-l8', metricKey: 'HB', date: '2026-11-05', carePhase: '术前基线', value: 126, unit: 'g/L', refLow: 115, refHigh: 150, method: '血细胞分析仪', org: '示例市妇产医院检验科', reportId: 'LAB-A-01', private: false },
        { id: 'a-l9', metricKey: 'HB', date: '2026-11-13', carePhase: '术后恢复期', value: 114, unit: 'g/L', refLow: 115, refHigh: 150, method: '血细胞分析仪', org: '示例市妇产医院检验科', reportId: 'LAB-A-02', private: false },
        { id: 'a-l10', metricKey: 'HB', date: '2026-11-22', carePhase: '术后恢复期', value: 118, unit: 'g/L', refLow: 115, refHigh: 150, method: '血细胞分析仪', org: '示例市妇产医院检验科', reportId: 'LAB-A-03', private: false },

        { id: 'a-l11', metricKey: 'ALB', date: '2026-11-05', carePhase: '术前基线', value: 39.8, unit: 'g/L', refLow: 35, refHigh: 55, method: '溴甲酚绿法', org: '示例市妇产医院检验科', reportId: 'LAB-A-01', private: false },
        { id: 'a-l12', metricKey: 'ALB', date: '2026-11-13', carePhase: '术后恢复期', value: 34.6, unit: 'g/L', refLow: 35, refHigh: 55, method: '溴甲酚绿法', org: '示例市妇产医院检验科', reportId: 'LAB-A-02', private: false },
        { id: 'a-l13', metricKey: 'ALB', date: '2026-11-22', carePhase: '术后恢复期', value: 36.5, unit: 'g/L', refLow: 35, refHigh: 55, method: '溴甲酚绿法', org: '示例市妇产医院检验科', reportId: 'LAB-A-03', private: false },

        { id: 'a-l14', metricKey: 'LEG_CIRC_DIFF', date: '2026-11-05', carePhase: '术前基线', value: 0.2, unit: 'cm', refLow: 0, refHigh: 2.0, method: '仰卧位四点位卷尺', org: '本人/家属自测', reportId: 'CARE-A-01', private: false },
        { id: 'a-l15', metricKey: 'LEG_CIRC_DIFF', date: '2026-11-15', carePhase: '术后恢复期', value: 0.4, unit: 'cm', refLow: 0, refHigh: 2.0, method: '仰卧位四点位卷尺', org: '本人/家属自测', reportId: 'CARE-A-02', private: false },
        { id: 'a-l16', metricKey: 'LEG_CIRC_DIFF', date: '2026-11-22', carePhase: '术后恢复期', value: 0.3, unit: 'cm', refLow: 0, refHigh: 2.0, method: '仰卧位四点位卷尺', org: '本人/家属自测', reportId: 'CARE-A-03', private: false },

        { id: 'a-l17', metricKey: 'WOUND_HEAL', date: '2026-11-13', carePhase: '术后恢复期', value: 3, unit: '分', refLow: 0, refHigh: 10, method: '会阴切口护理观察量表', org: '病房换药记录', reportId: 'WOUND-A-01', private: false },
        { id: 'a-l18', metricKey: 'WOUND_HEAL', date: '2026-11-17', carePhase: '术后恢复期', value: 5, unit: '分', refLow: 0, refHigh: 10, method: '会阴切口护理观察量表', org: '门诊换药记录', reportId: 'WOUND-A-02', private: false },
        { id: 'a-l19', metricKey: 'WOUND_HEAL', date: '2026-11-22', carePhase: '术后恢复期', value: 7, unit: '分', refLow: 0, refHigh: 10, method: '会阴切口护理观察量表', org: '本人/家属护理记录', reportId: 'WOUND-A-03', private: false },

        { id: 'a-l20', metricKey: 'VULVAR_PAIN_ITCH', date: '2026-11-13', carePhase: '术后恢复期', value: 6, unit: '分', refLow: 0, refHigh: 10, method: 'NRS 0-10 自评', org: '本人自录', reportId: 'SYM-A-01', private: false },
        { id: 'a-l21', metricKey: 'VULVAR_PAIN_ITCH', date: '2026-11-17', carePhase: '术后恢复期', value: 4, unit: '分', refLow: 0, refHigh: 10, method: 'NRS 0-10 自评', org: '本人自录', reportId: 'SYM-A-02', private: false },
        { id: 'a-l22', metricKey: 'VULVAR_PAIN_ITCH', date: '2026-11-22', carePhase: '术后恢复期', value: 3, unit: '分', refLow: 0, refHigh: 10, method: 'NRS 0-10 自评', org: '本人自录', reportId: 'SYM-A-03', private: false },

        { id: 'a-l23', metricKey: 'RT_SKIN_GRADE', date: '2026-11-22', carePhase: '术后恢复期', value: 0, unit: '级', refLow: 0, refHigh: 4, method: 'CTCAE v5.0 对照基线（未接受放疗）', org: '本人自录', reportId: 'RT-A-01', private: false }
      ],
      woundLogs: [
        { id: 'aw1', loggedOn: '2026-11-13', postOpDaysText: '术后第 2 天', healingScore: 3, exudateText: '少量淡血性渗液', erythemaText: '切口边缘轻度水肿微红', dehiscenceFlag: 0, dressingNote: '1:5000 高锰酸钾温水坐浴后红外线烤灯干燥 15 分钟', sitzBathDone: 1, note: '排尿后用温生理盐水冲洗轻拭干燥。', private: false },
        { id: 'aw2', loggedOn: '2026-11-17', postOpDaysText: '术后第 6 天', healingScore: 5, exudateText: '极少血清样渗液，无脓性分泌物', erythemaText: '红肿明显减轻', dehiscenceFlag: 0, dressingNote: '碘伏棉球由内向外轻拭，保持暴露通风', sitzBathDone: 1, note: '坐姿时使用中空减压软垫减少牵拉。', private: false },
        { id: 'aw3', loggedOn: '2026-11-22', postOpDaysText: '术后第 11 天', healingScore: 7, exudateText: '干燥结痂，无活动性渗液', erythemaText: '边缘颜色接近正常皮肤', dehiscenceFlag: 0, dressingNote: '清水轻柔冲洗后自然晾干，穿纯棉宽松内裤', sitzBathDone: 1, note: '未见裂开，待满两周复诊评估拆线。', private: false }
      ],
      lymphedemaLogs: [
        { id: 'al1', measuredOn: '2026-11-05', affectedSide: 'left', postureProtocol: '晨起仰卧位四点位卷尺测量', measurer: '家属协助', thighUpperL: 51.2, thighUpperR: 51.0, thighMidL: 44.6, thighMidR: 44.5, calfMaxL: 34.0, calfMaxR: 33.9, ankleL: 21.1, ankleR: 21.0, maxDiffCm: 0.2, compressionGarment: '未穿戴（术前基线）', heavinessNrs: 0, note: '术前双下肢对称基线。', private: false },
        { id: 'al2', measuredOn: '2026-11-15', affectedSide: 'left', postureProtocol: '晨起仰卧位四点位卷尺测量', measurer: '家属协助', thighUpperL: 51.6, thighUpperR: 51.2, thighMidL: 44.8, thighMidR: 44.5, calfMaxL: 34.1, calfMaxR: 33.9, ankleL: 21.2, ankleR: 21.0, maxDiffCm: 0.4, compressionGarment: '暂未穿戴（SLN 术后观察）', heavinessNrs: 1, note: '左侧腹股沟 SLN 活检后轻微紧绷，下肢无明显肿胀。', private: false },
        { id: 'al3', measuredOn: '2026-11-22', affectedSide: 'left', postureProtocol: '晨起仰卧位四点位卷尺测量', measurer: '家属协助', thighUpperL: 51.4, thighUpperR: 51.1, thighMidL: 44.7, thighMidR: 44.5, calfMaxL: 34.0, calfMaxR: 33.9, ankleL: 21.1, ankleR: 21.0, maxDiffCm: 0.3, compressionGarment: '暂未穿戴（每两周复测）', heavinessNrs: 0, note: '双下肢围度差维持在 0.3 cm，远低于 2.0 cm 关注线。', private: false }
      ],
      lichenLogs: [
        { id: 'als1', loggedOn: '2026-11-05', topicalAgent: '0.05% 丙酸氯倍他索乳膏', frequencyText: '术前 8 年病史，既往每周 2 次薄涂维持', itchNrs: 4, painNrs: 2, skinAppearanceText: '双侧小阴唇及大阴唇内侧见片状色素减退、皮肤略变薄', adherenceNote: '术前 3 天按医嘱暂停外用激素。', private: false },
        { id: 'als2', loggedOn: '2026-11-22', topicalAgent: '0.05% 丙酸氯倍他索乳膏（暂缓待复诊确认恢复）', frequencyText: '术后切口期停药，待复诊确认恢复每周 2 次避开瘢痕区外涂', itchNrs: 3, painNrs: 2, skinAppearanceText: '非手术侧外阴皮肤轻度发白干燥，无新发皲裂', adherenceNote: '复诊时需请医生现场划定避开手术瘢痕的涂抹边界。', private: false }
      ],
      radiationSkinLogs: [],
      meds: [
        { id: 'am1', name: '0.05% 丙酸氯倍他索乳膏', schedule: '待会阴切口完全愈合后恢复每周 2 次薄涂（避开手术瘢痕区）', since: '2018-06-01', note: '外阴硬化性苔藓终身外用激素维持医嘱原话。', private: false },
        { id: 'am2', name: '头孢呋辛酯片', schedule: '术后短期口服 5 天（已按疗程停药）', since: '2026-11-11', note: '预防切口感染短期处方，2026-11-16 已完成停用。', private: false }
      ],
      visitPrep: [
        { id: 'av1', itemKind: 'question', content: '术后满两周能否拆线？目前左侧切口末端牵拉感是否正常？', sourceRef: '会阴切口愈合日志（第 11 天评分 7/10）', selectedForExport: true, addedOn: '2026-11-22', answered: false, private: false },
        { id: 'av2', itemKind: 'question', content: '0.05% 丙酸氯倍他索乳膏具体从哪一天恢复涂抹？如何避开新生瘢痕区域？', sourceRef: '硬化性苔藓 8 年维持台账', selectedForExport: true, addedOn: '2026-11-22', answered: false, private: false },
        { id: 'av3', itemKind: 'checklist', content: '携带 2026-11-14 完整石蜡病理报告原件（含 9.0 mm 切缘与 SLN 0/2）及 11-22 血常规/SCC-Ag 化验单', sourceRef: '资料库核对清单', selectedForExport: true, addedOn: '2026-11-22', answered: false, private: false }
      ],
      feelings: [
        { id: 'af1', kind: 'body_image', notedOn: '2026-11-18', topic: '外阴外观与排尿顾虑', body: '换药照镜子时不敢看外阴手术部位，每次排尿都很紧张，担心尿液沾湿切口发炎。', author: '本人', private: true },
        { id: 'af2', kind: 'family', notedOn: '2026-11-21', topic: '照护尴尬与心理负担', body: '不想让女儿每天帮我冲洗擦药，觉得很不好意思，晚上翻身时总怕压到伤口睡不踏实。', author: '本人', private: true }
      ],
      reports: [
        { id: 'ar1', title: '术后石蜡病理及免疫组化报告（2021 FIGO IB）', kind: '病理报告', reportedOn: '2026-11-14', sourceState: '原件已登记', keyFinding: '左侧大阴唇高分化角化型鳞癌，大小 28mm，DOI 3.2mm，最近切缘 9.0mm 阴性；p16(-)，p53 突变型过表达，伴 dVIN 及硬化性苔藓背景；左腹股沟 SLN 0/2 阴性。', fullText: '【示例石蜡病理报告全文摘录】\n标本部位：左侧大阴唇广泛切除标本 + 左侧腹股沟前哨淋巴结 2 枚。\n肉眼所见：灰白质韧肿物 2.8 × 2.1 cm，距中线 2.6 cm。\n镜下与免疫组化：高分化角化型鳞状细胞癌，间质浸润深度 DOI = 3.2 mm；四周及基底切缘均阴性，最近基底切缘 9.0 mm；周围表皮见分化型外阴上皮内瘤变（dVIN）及典型硬化性苔藓改变；p16 阴性，p53 弥漫强阳性（突变模式）。\n淋巴结：左侧腹股沟前哨淋巴结 0/2 未见转移，无包膜外侵犯。\n病历原话分期：2021 FIGO IB 期。', private: false },
        { id: 'ar2', title: '术后第 11 天血常规、生化及 SCC-Ag 复查单', kind: '血常规生化', reportedOn: '2026-11-22', sourceState: '原件已登记', keyFinding: 'SCC-Ag 1.1 ng/mL（<1.5），CRP 8.4 mg/L，Hb 118 g/L，Alb 36.5 g/L。', fullText: '【示例化验单原文】\n检验日期：2026-11-22 · 机构：示例市妇产医院检验科\nSCC-Ag：1.1 ng/mL（参考 <1.5）\nCRP：8.4 mg/L（参考 <10.0）\nHb：118 g/L（参考 115–150）\nAlb：36.5 g/L（参考 35–55）', private: false }
      ],
      docs: [
        { id: 'ad1', name: '2026-11-14_术后病理与免疫组化报告.pdf', docType: '病理报告', docDate: '2026-11-14', state: '已核对', private: false },
        { id: 'ad2', name: '2026-11-11_广泛切除及SLN手术记录.pdf', docType: '手术记录', docDate: '2026-11-11', state: '已登记', private: false },
        { id: 'ad3', name: '2026-11-22_术后血常规生化SCC复查单.md', docType: '血常规生化', docDate: '2026-11-22', state: '已核对', private: false }
      ],
      hospitals: [
        { id: 'ah1', name: '示例市妇产医院', dept: '妇科肿瘤科（外阴专病门诊）', contact: '门诊楼 3 层 · 010-0000-0103（示例电话）', ver: 1 }
      ],
      savedTrials: ['NCT05576831', 'NCT01300663']
    },
    {
      id: 'demo_b_wang',
      name: '王美华',
      ageYears: 59,
      tag: 'FIGO IIIB 期 · 辅助放化疗后 20 个月随访',
      headline: '广泛切除 + 双侧 IFLD（左 2 枚转移 12mm ENE+ · 近切缘 6.0mm）+ IMRT 50.4/60Gy 同期顺铂后 20 个月平稳随访',
      anchorDate: '2025-03-20',
      anchorLabel: '放化疗结束日',
      actionPlan: '每 3 个月复查妇科查体、SCC-Ag 及双下肢腿围，坚持白天穿戴 II 级医用梯度压力袜及睡前抬高患肢，出现外阴新发破溃或下肢突发红肿热痛立即就诊。',
      isDemo: true,
      pathology: {
        specimenDate: '2025-01-12',
        biopsySite: '右侧小阴唇累及阴道下 1/3 边缘（距中线 1.4 cm，中央型）',
        histologyText: '非角化型基底细胞样鳞状细胞癌',
        tumorSizeMm: 42,
        doiMm: 6.5,
        midlineDistanceMm: 14,
        adjacentInvolvement: '累及阴道下 1/3 黏膜边缘（尿道及肛门未受累）',
        hpvPathway: 'hpv_associated',
        hpvPathwayLabel: 'HPV 依赖型（HPV-associated）',
        p16Status: '弥漫块状强阳性（positive_diffuse）',
        p53Status: '野生型（wild_type）',
        vinPrecursor: '普通型外阴上皮内瘤变（uVIN / HSIL），高危型 HPV16 阳性',
        lichenSclerosusYears: null,
        documentedFigoText: '2021 FIGO IIIB 期（原发灶累及下 1/3 阴道，伴左侧腹股沟淋巴结转移灶 >5 mm；局灶 ENE 倾向）',
        pathologyOrg: '示例省肿瘤医院病理科',
        reportRef: 'BL-2025-0112-88'
      },
      surgery: [
        {
          id: 'wang-s1',
          surgeryDate: '2025-01-08',
          procedureName: '改良广泛外阴切除术 + 双侧腹股沟股淋巴结清扫术（IFLD）',
          laterality: 'bilateral',
          minMarginMm: 6.0,
          marginStatusText: '近切缘 6.0 mm（低于 ≥8 mm 安全边界参考口径，阴道侧切缘距离最窄，病理报告提示辅助放疗高危指征）',
          lymphNodeMethod: 'IFLD',
          slnTracer: null,
          nodesExamined: 14,
          nodesPositive: 2,
          maxMetastasisMm: 12.0,
          enePresent: 1,
          fixedOrUlcerated: 0,
          surgeonOrg: '示例省肿瘤医院妇瘤外科',
          note: '双侧共检出 14 枚（左 7 / 右 7），左侧腹股沟 2 枚转移，最大径 12.0 mm（>5 mm），伴局灶包膜外侵犯（ENE+）。'
        }
      ],
      treatments: [
        {
          id: 'wang-t1',
          courseKind: 'surgery',
          title: '广泛切除 + 双侧 IFLD',
          regimenText: '改良广泛外阴切除 + 双侧腹股沟股淋巴结清扫（最近切缘 6.0 mm，左腹股沟 2/14 转移 12mm ENE+）',
          startDate: '2025-01-08',
          endDate: '2025-01-08',
          totalDoseGy: null,
          fractions: null,
          bolusUsed: null,
          concurrentChemo: null,
          statusText: '已完成',
          org: '示例省肿瘤医院妇瘤外科',
          note: '术后 4 周伤口平稳后转入放疗科。'
        },
        {
          id: 'wang-t2',
          courseKind: 'radio',
          title: '术后 IMRT 放疗 50.4/60Gy',
          regimenText: '仰卧蛙形腿位 IMRT：外阴瘤床及双侧腹股沟/盆腔 CTV 50.4 Gy/28f，近切缘瘤床与左腹股沟 ENE 区推量至 60.0 Gy，5 mm Bolus 覆盖瘢痕外扩 3 cm',
          startDate: '2025-02-10',
          endDate: '2025-03-20',
          totalDoseGy: 60.0,
          fractions: 28,
          bolusUsed: 1,
          concurrentChemo: '同期顺铂周方案 40 mg/m² × 5 周期',
          statusText: '已完成',
          org: '示例省肿瘤医院妇科放疗科',
          note: '第 24 次因局部融合湿性脱皮（CTCAE G3 对照）在医生评估下暂停 3 天护理后顺利完成全程。'
        },
        {
          id: 'wang-t3',
          courseKind: 'chemo',
          title: '同期顺铂周方案 ×5',
          regimenText: '顺铂 40 mg/m² 每周一次静脉滴注联合水化止吐，共完成 5 周期',
          startDate: '2025-02-12',
          endDate: '2025-03-14',
          totalDoseGy: null,
          fractions: null,
          bolusUsed: null,
          concurrentChemo: '顺铂周方案',
          statusText: '已完成',
          org: '示例省肿瘤医院妇科放疗科',
          note: '放化疗高峰期 Hb 最低 96 g/L，营养支持后恢复。'
        }
      ],
      labs: [
        { id: 'b-l01', metricKey: 'SCC_AG', date: '2025-01-03', carePhase: '术前基线', value: 4.8, unit: 'ng/mL', refLow: 0, refHigh: 1.5, method: '化学发光法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-01', private: false },
        { id: 'b-l02', metricKey: 'SCC_AG', date: '2025-02-05', carePhase: '术后恢复期', value: 1.6, unit: 'ng/mL', refLow: 0, refHigh: 1.5, method: '化学发光法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-02', private: false },
        { id: 'b-l03', metricKey: 'SCC_AG', date: '2025-03-14', carePhase: '放化疗期', value: 1.2, unit: 'ng/mL', refLow: 0, refHigh: 1.5, method: '化学发光法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-03', private: false },
        { id: 'b-l04', metricKey: 'SCC_AG', date: '2025-06-18', carePhase: '随访期', value: 0.9, unit: 'ng/mL', refLow: 0, refHigh: 1.5, method: '化学发光法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-04', private: false },
        { id: 'b-l05', metricKey: 'SCC_AG', date: '2025-09-22', carePhase: '随访期', value: 0.9, unit: 'ng/mL', refLow: 0, refHigh: 1.5, method: '化学发光法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-05', private: false },
        { id: 'b-l06', metricKey: 'SCC_AG', date: '2026-01-15', carePhase: '随访期', value: 0.8, unit: 'ng/mL', refLow: 0, refHigh: 1.5, method: '化学发光法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-06', private: false },
        { id: 'b-l07', metricKey: 'SCC_AG', date: '2026-05-18', carePhase: '随访期', value: 1.0, unit: 'ng/mL', refLow: 0, refHigh: 1.5, method: '化学发光法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-07', private: false },
        { id: 'b-l08', metricKey: 'SCC_AG', date: '2026-09-16', carePhase: '随访期', value: 0.9, unit: 'ng/mL', refLow: 0, refHigh: 1.5, method: '化学发光法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-08', private: false },
        { id: 'b-l09', metricKey: 'SCC_AG', date: '2026-11-18', carePhase: '随访期', value: 0.9, unit: 'ng/mL', refLow: 0, refHigh: 1.5, method: '化学发光法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-09', private: false },

        { id: 'b-l10', metricKey: 'CRP', date: '2025-01-03', carePhase: '术前基线', value: 14.6, unit: 'mg/L', refLow: 0, refHigh: 10.0, method: '免疫比浊法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-01', private: false },
        { id: 'b-l11', metricKey: 'CRP', date: '2025-02-05', carePhase: '术后恢复期', value: 18.2, unit: 'mg/L', refLow: 0, refHigh: 10.0, method: '免疫比浊法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-02', private: false },
        { id: 'b-l12', metricKey: 'CRP', date: '2025-03-14', carePhase: '放化疗期', value: 24.0, unit: 'mg/L', refLow: 0, refHigh: 10.0, method: '免疫比浊法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-03', private: false },
        { id: 'b-l13', metricKey: 'CRP', date: '2025-06-18', carePhase: '随访期', value: 6.5, unit: 'mg/L', refLow: 0, refHigh: 10.0, method: '免疫比浊法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-04', private: false },
        { id: 'b-l14', metricKey: 'CRP', date: '2025-09-22', carePhase: '随访期', value: 5.2, unit: 'mg/L', refLow: 0, refHigh: 10.0, method: '免疫比浊法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-05', private: false },
        { id: 'b-l15', metricKey: 'CRP', date: '2026-01-15', carePhase: '随访期', value: 3.8, unit: 'mg/L', refLow: 0, refHigh: 10.0, method: '免疫比浊法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-06', private: false },
        { id: 'b-l16', metricKey: 'CRP', date: '2026-05-18', carePhase: '随访期', value: 4.1, unit: 'mg/L', refLow: 0, refHigh: 10.0, method: '免疫比浊法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-07', private: false },
        { id: 'b-l17', metricKey: 'CRP', date: '2026-09-16', carePhase: '随访期', value: 3.6, unit: 'mg/L', refLow: 0, refHigh: 10.0, method: '免疫比浊法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-08', private: false },
        { id: 'b-l18', metricKey: 'CRP', date: '2026-11-18', carePhase: '随访期', value: 3.4, unit: 'mg/L', refLow: 0, refHigh: 10.0, method: '免疫比浊法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-09', private: false },

        { id: 'b-l19', metricKey: 'HB', date: '2025-01-03', carePhase: '术前基线', value: 122, unit: 'g/L', refLow: 115, refHigh: 150, method: '血细胞分析仪', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-01', private: false },
        { id: 'b-l20', metricKey: 'HB', date: '2025-02-05', carePhase: '术后恢复期', value: 108, unit: 'g/L', refLow: 115, refHigh: 150, method: '血细胞分析仪', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-02', private: false },
        { id: 'b-l21', metricKey: 'HB', date: '2025-03-14', carePhase: '放化疗期', value: 96, unit: 'g/L', refLow: 115, refHigh: 150, method: '血细胞分析仪', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-03', private: false },
        { id: 'b-l22', metricKey: 'HB', date: '2025-06-18', carePhase: '随访期', value: 112, unit: 'g/L', refLow: 115, refHigh: 150, method: '血细胞分析仪', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-04', private: false },
        { id: 'b-l23', metricKey: 'HB', date: '2025-09-22', carePhase: '随访期', value: 118, unit: 'g/L', refLow: 115, refHigh: 150, method: '血细胞分析仪', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-05', private: false },
        { id: 'b-l24', metricKey: 'HB', date: '2026-01-15', carePhase: '随访期', value: 121, unit: 'g/L', refLow: 115, refHigh: 150, method: '血细胞分析仪', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-06', private: false },
        { id: 'b-l25', metricKey: 'HB', date: '2026-05-18', carePhase: '随访期', value: 124, unit: 'g/L', refLow: 115, refHigh: 150, method: '血细胞分析仪', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-07', private: false },
        { id: 'b-l26', metricKey: 'HB', date: '2026-09-16', carePhase: '随访期', value: 123, unit: 'g/L', refLow: 115, refHigh: 150, method: '血细胞分析仪', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-08', private: false },
        { id: 'b-l27', metricKey: 'HB', date: '2026-11-18', carePhase: '随访期', value: 125, unit: 'g/L', refLow: 115, refHigh: 150, method: '血细胞分析仪', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-09', private: false },

        { id: 'b-l28', metricKey: 'ALB', date: '2025-01-03', carePhase: '术前基线', value: 41.2, unit: 'g/L', refLow: 35, refHigh: 55, method: '溴甲酚绿法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-01', private: false },
        { id: 'b-l29', metricKey: 'ALB', date: '2025-02-05', carePhase: '术后恢复期', value: 36.4, unit: 'g/L', refLow: 35, refHigh: 55, method: '溴甲酚绿法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-02', private: false },
        { id: 'b-l30', metricKey: 'ALB', date: '2025-03-14', carePhase: '放化疗期', value: 34.2, unit: 'g/L', refLow: 35, refHigh: 55, method: '溴甲酚绿法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-03', private: false },
        { id: 'b-l31', metricKey: 'ALB', date: '2025-06-18', carePhase: '随访期', value: 38.5, unit: 'g/L', refLow: 35, refHigh: 55, method: '溴甲酚绿法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-04', private: false },
        { id: 'b-l32', metricKey: 'ALB', date: '2025-09-22', carePhase: '随访期', value: 39.6, unit: 'g/L', refLow: 35, refHigh: 55, method: '溴甲酚绿法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-05', private: false },
        { id: 'b-l33', metricKey: 'ALB', date: '2026-01-15', carePhase: '随访期', value: 40.5, unit: 'g/L', refLow: 35, refHigh: 55, method: '溴甲酚绿法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-06', private: false },
        { id: 'b-l34', metricKey: 'ALB', date: '2026-05-18', carePhase: '随访期', value: 41.0, unit: 'g/L', refLow: 35, refHigh: 55, method: '溴甲酚绿法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-07', private: false },
        { id: 'b-l35', metricKey: 'ALB', date: '2026-09-16', carePhase: '随访期', value: 41.4, unit: 'g/L', refLow: 35, refHigh: 55, method: '溴甲酚绿法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-08', private: false },
        { id: 'b-l36', metricKey: 'ALB', date: '2026-11-18', carePhase: '随访期', value: 41.8, unit: 'g/L', refLow: 35, refHigh: 55, method: '溴甲酚绿法', org: '示例省肿瘤医院检验科', reportId: 'LAB-B-09', private: false },

        { id: 'b-l37', metricKey: 'LEG_CIRC_DIFF', date: '2025-01-03', carePhase: '术前基线', value: 0.2, unit: 'cm', refLow: 0, refHigh: 2.0, method: '晨起仰卧位四点位卷尺', org: '淋巴水肿康复门诊', reportId: 'LYMPH-B-01', private: false },
        { id: 'b-l38', metricKey: 'LEG_CIRC_DIFF', date: '2025-02-05', carePhase: '术后恢复期', value: 0.6, unit: 'cm', refLow: 0, refHigh: 2.0, method: '晨起仰卧位四点位卷尺', org: '淋巴水肿康复门诊', reportId: 'LYMPH-B-02', private: false },
        { id: 'b-l39', metricKey: 'LEG_CIRC_DIFF', date: '2025-06-18', carePhase: '随访期', value: 1.1, unit: 'cm', refLow: 0, refHigh: 2.0, method: '晨起仰卧位四点位卷尺', org: '淋巴水肿康复门诊', reportId: 'LYMPH-B-03', private: false },
        { id: 'b-l40', metricKey: 'LEG_CIRC_DIFF', date: '2025-09-22', carePhase: '随访期', value: 2.4, unit: 'cm', refLow: 0, refHigh: 2.0, method: '晨起仰卧位四点位卷尺', org: '淋巴水肿康复门诊', reportId: 'LYMPH-B-04', private: false },
        { id: 'b-l41', metricKey: 'LEG_CIRC_DIFF', date: '2026-01-15', carePhase: '随访期', value: 2.1, unit: 'cm', refLow: 0, refHigh: 2.0, method: '晨起仰卧位四点位卷尺', org: '淋巴水肿康复门诊', reportId: 'LYMPH-B-05', private: false },
        { id: 'b-l42', metricKey: 'LEG_CIRC_DIFF', date: '2026-05-18', carePhase: '随访期', value: 1.7, unit: 'cm', refLow: 0, refHigh: 2.0, method: '晨起仰卧位四点位卷尺', org: '淋巴水肿康复门诊', reportId: 'LYMPH-B-06', private: false },
        { id: 'b-l43', metricKey: 'LEG_CIRC_DIFF', date: '2026-09-16', carePhase: '随访期', value: 1.5, unit: 'cm', refLow: 0, refHigh: 2.0, method: '晨起仰卧位四点位卷尺', org: '淋巴水肿康复门诊', reportId: 'LYMPH-B-07', private: false },
        { id: 'b-l44', metricKey: 'LEG_CIRC_DIFF', date: '2026-11-18', carePhase: '随访期', value: 1.5, unit: 'cm', refLow: 0, refHigh: 2.0, method: '晨起仰卧位四点位卷尺', org: '淋巴水肿康复门诊', reportId: 'LYMPH-B-08', private: false },

        { id: 'b-l45', metricKey: 'WOUND_HEAL', date: '2025-01-18', carePhase: '术后恢复期', value: 4, unit: '分', refLow: 0, refHigh: 10, method: '会阴切口护理观察量表', org: '妇瘤外科换药室', reportId: 'WOUND-B-01', private: false },
        { id: 'b-l46', metricKey: 'WOUND_HEAL', date: '2025-02-05', carePhase: '术后恢复期', value: 8, unit: '分', refLow: 0, refHigh: 10, method: '会阴切口护理观察量表', org: '妇瘤外科换药室', reportId: 'WOUND-B-02', private: false },
        { id: 'b-l47', metricKey: 'WOUND_HEAL', date: '2025-03-14', carePhase: '放化疗期', value: 6, unit: '分', refLow: 0, refHigh: 10, method: '会阴切口护理观察量表', org: '放疗护理门诊', reportId: 'WOUND-B-03', private: false },
        { id: 'b-l48', metricKey: 'WOUND_HEAL', date: '2025-06-18', carePhase: '随访期', value: 9, unit: '分', refLow: 0, refHigh: 10, method: '会阴切口护理观察量表', org: '复查记录', reportId: 'WOUND-B-04', private: false },
        { id: 'b-l49', metricKey: 'WOUND_HEAL', date: '2026-01-15', carePhase: '随访期', value: 10, unit: '分', refLow: 0, refHigh: 10, method: '会阴切口护理观察量表', org: '复查记录', reportId: 'WOUND-B-05', private: false },
        { id: 'b-l50', metricKey: 'WOUND_HEAL', date: '2026-11-18', carePhase: '随访期', value: 10, unit: '分', refLow: 0, refHigh: 10, method: '会阴切口护理观察量表', org: '复查记录', reportId: 'WOUND-B-06', private: false },

        { id: 'b-l51', metricKey: 'VULVAR_PAIN_ITCH', date: '2025-01-18', carePhase: '术后恢复期', value: 5, unit: '分', refLow: 0, refHigh: 10, method: 'NRS 0-10 自评', org: '本人自录', reportId: 'SYM-B-01', private: false },
        { id: 'b-l52', metricKey: 'VULVAR_PAIN_ITCH', date: '2025-03-14', carePhase: '放化疗期', value: 7, unit: '分', refLow: 0, refHigh: 10, method: 'NRS 0-10 自评', org: '本人自录', reportId: 'SYM-B-02', private: false },
        { id: 'b-l53', metricKey: 'VULVAR_PAIN_ITCH', date: '2025-06-18', carePhase: '随访期', value: 3, unit: '分', refLow: 0, refHigh: 10, method: 'NRS 0-10 自评', org: '本人自录', reportId: 'SYM-B-03', private: false },
        { id: 'b-l54', metricKey: 'VULVAR_PAIN_ITCH', date: '2025-09-22', carePhase: '随访期', value: 2, unit: '分', refLow: 0, refHigh: 10, method: 'NRS 0-10 自评', org: '本人自录', reportId: 'SYM-B-04', private: false },
        { id: 'b-l55', metricKey: 'VULVAR_PAIN_ITCH', date: '2026-05-18', carePhase: '随访期', value: 1, unit: '分', refLow: 0, refHigh: 10, method: 'NRS 0-10 自评', org: '本人自录', reportId: 'SYM-B-05', private: false },
        { id: 'b-l56', metricKey: 'VULVAR_PAIN_ITCH', date: '2026-11-18', carePhase: '随访期', value: 1, unit: '分', refLow: 0, refHigh: 10, method: 'NRS 0-10 自评', org: '本人自录', reportId: 'SYM-B-06', private: false },

        { id: 'b-l57', metricKey: 'RT_SKIN_GRADE', date: '2025-02-05', carePhase: '术后恢复期', value: 0, unit: '级', refLow: 0, refHigh: 4, method: 'CTCAE v5.0 放射性皮炎对照', org: '放疗科基线', reportId: 'RT-B-01', private: false },
        { id: 'b-l58', metricKey: 'RT_SKIN_GRADE', date: '2025-02-24', carePhase: '放化疗期', value: 1, unit: '级', refLow: 0, refHigh: 4, method: 'CTCAE v5.0 放射性皮炎对照', org: '放疗护理门诊', reportId: 'RT-B-02', private: false },
        { id: 'b-l59', metricKey: 'RT_SKIN_GRADE', date: '2025-03-07', carePhase: '放化疗期', value: 2, unit: '级', refLow: 0, refHigh: 4, method: 'CTCAE v5.0 放射性皮炎对照', org: '放疗护理门诊', reportId: 'RT-B-03', private: false },
        { id: 'b-l60', metricKey: 'RT_SKIN_GRADE', date: '2025-03-14', carePhase: '放化疗期', value: 3, unit: '级', refLow: 0, refHigh: 4, method: 'CTCAE v5.0 放射性皮炎对照', org: '放疗科评估记录', reportId: 'RT-B-04', private: false },
        { id: 'b-l61', metricKey: 'RT_SKIN_GRADE', date: '2025-06-18', carePhase: '随访期', value: 1, unit: '级', refLow: 0, refHigh: 4, method: 'CTCAE v5.0 放射性皮炎对照', org: '放疗后 3 月随访', reportId: 'RT-B-05', private: false },
        { id: 'b-l62', metricKey: 'RT_SKIN_GRADE', date: '2026-01-15', carePhase: '随访期', value: 0, unit: '级', refLow: 0, refHigh: 4, method: 'CTCAE v5.0 放射性皮炎对照', org: '放疗后 10 月随访', reportId: 'RT-B-06', private: false },
        { id: 'b-l63', metricKey: 'RT_SKIN_GRADE', date: '2026-11-18', carePhase: '随访期', value: 0, unit: '级', refLow: 0, refHigh: 4, method: 'CTCAE v5.0 放射性皮炎对照', org: '放疗后 20 月随访', reportId: 'RT-B-07', private: false }
      ],
      woundLogs: [
        { id: 'bw1', loggedOn: '2025-01-18', postOpDaysText: '术后第 10 天', healingScore: 4, exudateText: '腹股沟引流管拔除后少量淡黄渗液', erythemaText: '左腹股沟切口边缘轻度发红', dehiscenceFlag: 0, dressingNote: '门诊每日换药加压包扎，外阴生理盐水冲洗', sitzBathDone: 1, note: '无裂开感染。', private: false },
        { id: 'bw2', loggedOn: '2025-02-05', postOpDaysText: '术后第 28 天（放疗前）', healingScore: 8, exudateText: '切口基本闭合干燥', erythemaText: '消退', dehiscenceFlag: 0, dressingNote: '放疗科评估切口愈合达标，具备放疗启动条件', sitzBathDone: 0, note: '顺利进入术后 IMRT 定位。', private: false }
      ],
      lymphedemaLogs: [
        { id: 'bl1', measuredOn: '2025-01-03', affectedSide: 'left', postureProtocol: '晨起仰卧位四点位卷尺测量', measurer: '淋巴水肿专科护士', thighUpperL: 52.0, thighUpperR: 51.8, thighMidL: 45.2, thighMidR: 45.1, calfMaxL: 34.4, calfMaxR: 34.3, ankleL: 21.3, ankleR: 21.2, maxDiffCm: 0.2, compressionGarment: '未穿戴（术前基线）', heavinessNrs: 0, note: '双下肢术前基线。', private: false },
        { id: 'bl2', measuredOn: '2025-09-22', affectedSide: 'left', postureProtocol: '晨起仰卧位四点位卷尺测量', measurer: '淋巴水肿专科护士', thighUpperL: 54.3, thighUpperR: 51.9, thighMidL: 47.4, thighMidR: 45.2, calfMaxL: 36.1, calfMaxR: 34.4, ankleL: 22.4, ankleR: 21.3, maxDiffCm: 2.4, compressionGarment: '开始白天穿戴 II 级医用梯度压力袜 + 康复科手法引流（CDT）', heavinessNrs: 5, note: '左大腿上段差值达 2.4 cm（超 2.0 cm 关注线），及时向康复团队报告并启动压力袜与睡前抬高患肢 30°。', private: false },
        { id: 'bl3', measuredOn: '2026-05-18', affectedSide: 'left', postureProtocol: '晨起仰卧位四点位卷尺测量', measurer: '本人/康复门诊复核', thighUpperL: 53.6, thighUpperR: 51.9, thighMidL: 46.7, thighMidR: 45.1, calfMaxL: 35.4, calfMaxR: 34.3, ankleL: 21.8, ankleR: 21.3, maxDiffCm: 1.7, compressionGarment: '坚持白天穿戴 II 级医用梯度压力袜', heavinessNrs: 2, note: '肿胀与沉重感较 2025-09 明显回落，继续规律抬高患肢与居家引流操。', private: false },
        { id: 'bl4', measuredOn: '2026-11-18', affectedSide: 'left', postureProtocol: '晨起仰卧位四点位卷尺测量', measurer: '本人/康复门诊复核', thighUpperL: 53.4, thighUpperR: 51.9, thighMidL: 46.5, thighMidR: 45.1, calfMaxL: 35.2, calfMaxR: 34.3, ankleL: 21.7, ankleR: 21.3, maxDiffCm: 1.5, compressionGarment: '白天穿戴 II 级医用梯度压力袜（已满 14 个月，拟复诊确认是否换新）', heavinessNrs: 1, note: '放疗后 20 个月随访稳定在 1.5 cm，未见丹毒或红肿热痛。', private: false }
      ],
      lichenLogs: [],
      radiationSkinLogs: [
        { id: 'brt1', loggedOn: '2025-02-24', rtFractionNo: 10, skinReactionLevel: 1, moistDesquamation: 0, locationArea: '外阴瘤床及左腹股沟皱褶', careMeasure: '温生理盐水轻柔冲洗，穿纯棉宽松裙装减少摩擦，保持通风', documentedBy: '放疗护理门诊', note: '淡红斑伴轻度干皮（对照 CTCAE v5.0 G1）。', private: false },
        { id: 'brt2', loggedOn: '2025-03-07', rtFractionNo: 18, skinReactionLevel: 2, moistDesquamation: 1, locationArea: '左侧腹股沟皮肤皱褶', careMeasure: '生理盐水清洁后医嘱外用表皮生长因子凝胶，蛙形腿暴露通风', documentedBy: '放疗护理门诊', note: '皱褶内出现斑片状湿性脱皮（对照 CTCAE v5.0 G2）。', private: false },
        { id: 'brt3', loggedOn: '2025-03-14', rtFractionNo: 24, skinReactionLevel: 3, moistDesquamation: 1, locationArea: '外阴及腹股沟推量区', careMeasure: '放疗医生评估暂停放疗 3 天，无菌硅酮敷料保护 + 生长因子凝胶换药', documentedBy: '放疗科门诊记录', note: '局灶融合性湿性脱皮伴灼痛（对照 CTCAE v5.0 G3），暂停 3 天恢复后顺利完成剩余 4 次。', private: false },
        { id: 'brt4', loggedOn: '2026-11-18', rtFractionNo: null, skinReactionLevel: 0, moistDesquamation: 0, locationArea: '会阴及双侧腹股沟', careMeasure: '放疗后 20 个月皮肤完整无破溃，日常使用无香精温和保湿霜缓解皮肤紧绷', documentedBy: '本人护理记录', note: '遗留轻度色素沉着与局部皮肤弹性下降，无溃疡。', private: false }
      ],
      meds: [
        { id: 'bm1', name: '医用 II 级梯度弹力压力袜（左下肢）', schedule: '每日晨起穿戴、睡前脱下并抬高患肢 30°', since: '2025-09-25', note: '康复科压力处方原话：每 6 个月核对弹力衰减情况。', private: false },
        { id: 'bm2', name: '无香精医用温和保湿乳（外阴外周与腹股沟皮肤）', schedule: '浴后薄涂，缓解放疗后皮肤干燥紧绷', since: '2025-06-20', note: '仅涂抹完整皮肤区。', private: false }
      ],
      visitPrep: [
        { id: 'bv1', itemKind: 'question', content: '左下肢大腿上段腿围差已从 2.4 cm 回落并稳定在 1.5 cm，II 级压力袜是否需要更换新袜或调整压力等级？', sourceRef: '淋巴水肿四点位监测曲线', selectedForExport: true, addedOn: '2026-11-18', answered: false, private: false },
        { id: 'bv2', itemKind: 'question', content: '辅助放化疗结束已满 20 个月，下一次盆腔 MRI 与高危型 HPV/TCT 联合复查建议安排在什么时间？', sourceRef: '20 个月随访节点与 HPV 依赖型档案', selectedForExport: true, addedOn: '2026-11-18', answered: false, private: false },
        { id: 'bv3', itemKind: 'question', content: '会阴放疗区皮肤仍有紧绷发硬感，日常保湿与护理还有哪些需要注意的事项？', sourceRef: '放疗后皮肤随访记录', selectedForExport: true, addedOn: '2026-11-18', answered: false, private: false }
      ],
      feelings: [
        { id: 'bf1', kind: 'intimacy', notedOn: '2026-09-20', topic: '亲密关系与阴道口狭窄顾虑', body: '放疗后觉得阴道口变窄、会阴皮肤发硬，很害怕与老伴过夫妻生活，一直不敢在女儿陪同复诊时开口问医生。', author: '本人', private: true },
        { id: 'bf2', kind: 'body_image', notedOn: '2026-07-12', topic: '社交与弹力袜心理负担', body: '夏天不敢穿裙子出门，怕邻居看见腿上的弹力袜追问得了什么病。', author: '本人', private: true }
      ],
      reports: [
        { id: 'br1', title: '术后病理报告（2021 FIGO IIIB · p16+ · 近切缘 6.0mm）', kind: '病理报告', reportedOn: '2025-01-12', sourceState: '原件已登记', keyFinding: '右侧小阴唇非角化型基底细胞样鳞癌 42mm，DOI 6.5mm，累及阴道下 1/3 边缘；最近切缘 6.0mm（<8mm）；p16 弥漫强阳，HPV16+，p53 野生型；左腹股沟淋巴结 2/7 转移（最大 12mm，伴局灶 ENE+），右侧 0/7。', fullText: '【示例石蜡病理报告全文摘录】\n标本：改良广泛外阴切除标本 + 双侧腹股沟股淋巴结清扫标本（14 枚）。\n病理类型：非角化型基底细胞样鳞状细胞癌，大小 4.2 × 3.0 cm，DOI = 6.5 mm，距中线 1.4 cm，累及阴道下 1/3 边缘。\n切缘：最近阴道侧切缘 6.0 mm（近切缘 <8 mm）。\n免疫组化：p16 弥漫块状强阳性，p53 野生型，高危型 HPV16 阳性，伴 uVIN/HSIL。\n淋巴结：左腹股沟 2/7 见转移（最大径 12.0 mm，伴局灶包膜外侵犯 ENE+）；右腹股沟 0/7 阴性。\n病历原话分期：2021 FIGO IIIB 期。', private: false },
        { id: 'br2', title: '术后辅助放化疗总结（IMRT 50.4/60Gy + Bolus + 顺铂 ×5）', kind: '放疗小结', reportedOn: '2025-03-20', sourceState: '原件已登记', keyFinding: '仰卧蛙形腿位 IMRT 外阴及双侧腹股沟/盆腔 CTV 50.4 Gy/28f，瘤床与左腹股沟推量至 60.0 Gy，5mm Bolus 覆盖；同期顺铂周方案 5 周期顺利完成。', fullText: '【示例放疗小结原文】\n放疗时间：2025-02-10 至 2025-03-20\n技术与体位：IMRT，仰卧蛙形腿位，5 mm 组织补偿物（Bolus）覆盖瘢痕周围 3 cm。\n处方剂量：CTV 50.4 Gy / 28f；瘤床近切缘及左腹股沟 ENE 转移区推量至 60.0 Gy。\n同期化疗：顺铂 40 mg/m² 每周 1 次 × 5 周期。\n皮肤反应记录：第 24 次见局灶融合湿性脱皮（对照 CTCAE G3），暂停 3 天规范湿性护理后完程。', private: false },
        { id: 'br3', title: '放疗后 20 个月随访化验及淋巴水肿评估单', kind: '血常规生化', reportedOn: '2026-11-18', sourceState: '原件已登记', keyFinding: 'SCC-Ag 0.9 ng/mL，CRP 3.4 mg/L，Hb 125 g/L，Alb 41.8 g/L；双下肢最大腿围差 1.5 cm。', fullText: '【示例 20 个月随访汇总】\n日期：2026-11-18\nSCC-Ag 0.9 ng/mL；CRP 3.4 mg/L；Hb 125 g/L；Alb 41.8 g/L。\n双下肢四点位测量：最大围度差 1.5 cm（左大腿上段 53.4 vs 右 51.9 cm），较 2025-09 高峰 2.4 cm 明显平稳。', private: false }
      ],
      docs: [
        { id: 'bd1', name: '2025-01-12_外阴癌术后病理及双侧IFLD报告.pdf', docType: '病理报告', docDate: '2025-01-12', state: '已核对', private: false },
        { id: 'bd2', name: '2025-03-20_IMRT放疗与同期顺铂小结.pdf', docType: '放疗小结', docDate: '2025-03-20', state: '已核对', private: false },
        { id: 'bd3', name: '2026-11-18_20个月随访化验与腿围记录.md', docType: '血常规生化', docDate: '2026-11-18', state: '已核对', private: false }
      ],
      hospitals: [
        { id: 'bh1', name: '示例省肿瘤医院', dept: '妇瘤外科 / 妇科放疗科 / 淋巴水肿康复门诊', contact: '住院部 6 层 · 020-0000-0103（示例电话）', ver: 1 }
      ],
      savedTrials: ['NCT06292689', 'NCT05076942', 'NCT04169763']
    }
  ]

  global.DEMO_DATA = {
    TODAY: '2026-11-23',
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    TRIAL_SNAPSHOT_META: TRIAL_SNAPSHOT_META,
    TRIAL_SAMPLES: TRIAL_SAMPLES,
    profiles: PROFILES
  }
})(typeof window !== 'undefined' ? window : globalThis)
