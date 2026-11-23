/* 36 号 · 疾病概要（外阴癌 Vulvar Cancer · 小槿宝 VulvaPal）
 * 四段固定顺序：definition → evidence → landscape → trend
 * 同步自 docs/DISEASE-PRIMER.md；仅陈述公开指南与实采事实，不作诊断或个体推荐。 */
window.DISEASE_PRIMER = {
  disease: '外阴癌（Vulvar Cancer · ICD-10: C51）',
  brand: '小槿宝 VulvaPal',
  updated: '2026-11-23',
  disclaimer: '本概要基于公开医学指南与本地整理资料撰写（当前 0 患者访谈 · 0 临床审核），仅供背景认知与复诊沟通准备，不构成诊断或个体化治疗选择。',
  sections: [
    {
      id: 'definition',
      title: '1. 定义',
      intro: '外阴癌是发生于女性外生殖器（大阴唇、小阴唇、阴蒂、前庭、尿道口及会阴区域）的恶性肿瘤，约占全部妇科恶性肿瘤的 4%，多见于 65～70 岁女性。',
      points: [
        '病理类型构成：约 90% 为外阴鳞状细胞癌（VSCC），约 8% 为腺癌（多起源于前庭大腺），其余少见类型包括外阴佩吉特病、恶性黑色素瘤与肉瘤。',
        '双发病通路（WHO 第 5 版女性生殖系统肿瘤分类）：① HPV 依赖型（p16 弥漫块状强阳性，常伴普通型外阴上皮内瘤变 uVIN/HSIL）；② HPV 非依赖型（p16 阴性，常见 p53 突变型，常在长期外阴硬化性苔藓与分化型外阴上皮内瘤变 dVIN 背景下发生）。',
        '解剖与淋巴引流特征：中线 2 cm 以内（中央型）病灶可发生双侧腹股沟淋巴结转移；中线 2 cm 以外（外周型）多为单侧引流；间质浸润深度（DOI）≤ 1 mm 极少发生淋巴结转移，DOI > 1 mm 时需按指南评估腹股沟淋巴结。'
      ],
      sources: [
        {
          org: '中华医学会妇科肿瘤学分会 / 中国抗癌协会',
          doc: '《妇科肿瘤放射治疗管理指南》第四章 外阴癌放射治疗（P36–P39）',
          version: '2024–2025（本地 JSON 原文）',
          nolink: true,
          note: '本地整理原文（MinerU 解析自纸质/PDF 指南，未挂外网链接；工作台内已登记出处与页码）'
        },
        {
          org: 'WHO / IARC',
          doc: 'WHO Classification of Female Genital Tumours（第 5 版）',
          version: '2020',
          original: false,
          secondaryUrl: 'https://publications.iarc.fr/Book-And-Report-Series/Who-Classification-Of-Tumours/Female-Genital-Tumours-2020',
          note: '未取得原件，据二次来源整理双通路口径'
        }
      ]
    },
    {
      id: 'evidence',
      title: '2. 医学资料规范和指南情况',
      intro: '本工作台仅对照公开权威指南与本机已核标准整理字段结构，明确标注“已取得原件”“官方入口（需自行注册）”与“未取得原件（据二次来源）”三类来源状态。',
      table: {
        head: ['机构', '文件', '版本 / 年份', '原件状态', '本台的用途'],
        rows: [
          [
            '中华医学会妇科肿瘤学分会等',
            '《妇科肿瘤放射治疗管理指南》外阴癌专章',
            '2024–2025',
            { nolink: true, text: '本地原文已核（P36–P39）', note: '本机归档的指南解析文本，非外网链接' },
            'IMRT 放疗原则、蛙形腿定位、Bolus、靶区与危及器官限制及随访节奏'
          ],
          [
            'FIGO 妇科肿瘤委员会',
            '2021 FIGO 外阴癌分期更新',
            '2021',
            { url: 'https://obgyn.onlinelibrary.wiley.com/doi/10.1002/ijgo.13880', kind: 'fulltext', text: '官方期刊页 ↗' },
            '2021 FIGO 分期条目原文结构化照录（DOI >1mm、下1/3结构、淋巴结 ≤5mm/>5mm 与 ENE）'
          ],
          [
            'NCCN',
            'NCCN Clinical Practice Guidelines in Oncology: Vulvar Cancer',
            'NCCN #59',
            { url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1476', kind: 'hub', text: '官方入口（需自行注册）↗', note: 'NCCN 临床版需在官网注册登录后阅读，本台未随包分发原件' },
            '目录对标与临床流程边界参照'
          ],
          [
            'WHO / IARC',
            'WHO Classification of Female Genital Tumours',
            '第 5 版（2020）',
            { url: 'https://publications.iarc.fr/Book-And-Report-Series/Who-Classification-Of-Tumours/Female-Genital-Tumours-2020', kind: 'hub', text: '官方出版目录页 ↗', note: '图书需自行购买/订阅，本台未取得全本原件，仅据公开目录二次来源整理双通路口径' },
            'HPV 依赖型（p16+）vs HPV 非依赖型（p53 突变/硬化性苔藓）双通路字段定义'
          ],
          [
            'NCI / CTEP',
            'CTCAE 常见不良事件评价标准 v5.0',
            'v5.0（2017-11-27）',
            { url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf', kind: 'pdf', text: '官方 PDF 原件 ↗' },
            '血红蛋白贫血、白蛋白与放射性皮炎湿性脱皮客观阈值对照（对照不是诊断）'
          ]
        ]
      },
      sources: [
        {
          org: 'FIGO',
          doc: 'Revised 2021 FIGO staging for carcinoma of the vulva',
          version: 'Int J Gynaecol Obstet 2021',
          original: true,
          kind: 'fulltext',
          url: 'https://obgyn.onlinelibrary.wiley.com/doi/10.1002/ijgo.13880'
        },
        {
          org: 'NCCN',
          doc: 'Vulvar Cancer Guidelines (NCCN #59)',
          version: '官方目录入口',
          entry: true,
          url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1476',
          note: '临床版全文需读者自行在 NCCN 官网免费注册后查看，本台未取得该版原件'
        },
        {
          org: 'NCI / CTEP',
          doc: 'Common Terminology Criteria for Adverse Events (CTCAE) v5.0',
          version: '2017-11-27',
          original: true,
          kind: 'pdf',
          url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf'
        }
      ]
    },
    {
      id: 'landscape',
      title: '3. 目前治疗全景概要',
      intro: '按 2021 FIGO 分期与指南常见路径整理现有治疗与随访手段；药物在中国大陆的具体适应证以国家药监局（NMPA）官方批件与说明书为准。',
      groups: [
        {
          label: '3.1 早期与局限于外阴（如 2021 FIGO I–II 期）',
          points: [
            '手术切除与切缘管理：指南列出外阴局部广泛切除或改良根治性外阴切除；病理报告通常记录最近切缘距离（参考安全边界 ≥8 mm）及浸润深度（DOI >1 mm 时需评估腹股沟淋巴结）。',
            '腹股沟淋巴结评估：单灶、直径 ≤4 cm 且临床/影像阴性者指南常列出前哨淋巴结活检（SLN）；病灶较大、多灶或临床/影像可疑转移时常列出腹股沟股淋巴结清扫（IFLD）。',
            '术后辅助放疗评估：存在近切缘（<8 mm）、切缘阳性或淋巴结转移等高危复发因素时，指南列出在会阴切口愈合后（通常术后 6～8 周）由多学科团队评估辅助放疗。'
          ]
        },
        {
          label: '3.2 局部晚期（如 2021 FIGO III–IVA 期）',
          points: [
            '根治性同步放化疗：当病灶累及下 1/3 尿道、阴道或肛门难以直接保留功能切除时，指南列出调强放疗（IMRT）联合同期顺铂周方案，并按靶区与淋巴结包膜外侵（ENE）情况调整推量或联合近距离插植。',
            '术后综合治疗：广泛切除与淋巴结清扫后，根据阳性淋巴结数量、最大转移灶直径（≤5 mm vs >5 mm）及包膜外侵（ENE）情况，指南列出辅助外照射放疗或同步放化疗。'
          ]
        },
        {
          label: '3.3 复发、转移与背景皮肤长期管理',
          points: [
            '局部复发或远处转移（FIGO IVB 期）：既往未放疗的局部复发指南列出外照射放疗 ± 近距离插植或挽救性手术；远处转移或不可切除病变指南列出系统性化疗、靶向或免疫治疗（国内具体适应证需核对 NMPA 说明书，未以境外结论替代）。',
            '硬化性苔藓终身维持与淋巴水肿康复：HPV 非依赖型伴发外阴硬化性苔藓者在切口完全愈合后，临床常需按医嘱长期外用强效糖皮质激素维持并定期随访；腹股沟清扫及放疗后需长期记录双下肢腿围差与压力袜康复护理。',
            '以上是文献与指南里列出的手段，按病期与线序排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。'
          ]
        }
      ],
      sources: [
        {
          org: '中华医学会妇科肿瘤学分会等',
          doc: '《妇科肿瘤放射治疗管理指南》外阴癌专章（P36–P39）',
          version: '2024–2025',
          nolink: true,
          note: '本地指南原文整理；中国大陆具体适应证以国家药监局 NMPA 官方批件为准'
        },
        {
          org: 'NCCN',
          doc: 'NCCN Vulvar Cancer 公开目录口径',
          version: 'NCCN #59',
          entry: true,
          url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1476',
          note: '需自行注册 NCCN 账号查看全文'
        }
      ]
    },
    {
      id: 'trend',
      title: '4. 发展趋势（已发生的客观更新与登记数据）',
      intro: '本段只记录已经发生的分类更替、指南版本变化与公开临床试验登记数量，不作疗效评价或远期猜测。',
      points: [
        '分期与分类体系更替：2021 年 FIGO 发布新版外阴癌分期，将腹股沟淋巴结转移进一步按最大径 ≤5 mm（IIIA）、>5 mm（IIIB）与包膜外侵犯（IIIC）划分；2020 年 WHO 第 5 版女性生殖系统肿瘤分类将外阴鳞癌正式区分为 HPV 依赖型（p16 阳性）与 HPV 非依赖型（常伴 p53 突变与硬化性苔藓）两条路径。',
        '放疗技术与随访节奏规范：中华医学会《妇科肿瘤放射治疗管理指南》明确不采用二维或三维适形外照射，采用调强放疗（IMRT）结合仰卧蛙形腿体位及选择性体表补偿物（Bolus），并列明治疗后前 2 年每 3～6 个月、第 3～5 年每 6～12 个月复查。',
        '在研临床试验实采快照（2026-11-23）：本工作台通过 ClinicalTrials.gov API v2 以 vulvar cancer、vulvar neoplasm、vulvar squamous cell carcinoma、vulvar intraepithelial neoplasia 四组词实采去重共 304 条登记记录，其中标题/适应症直接含外阴关键词 269 条，登记状态为 RECRUITING（招募中，未核实）60 条，含中国/港澳台研究中心 32 条。'
      ],
      sources: [
        {
          org: 'ClinicalTrials.gov',
          doc: 'API v2 外阴癌公开登记实采快照（304 条，2026-11-23）',
          version: '2026-11-23',
          original: true,
          kind: 'registry',
          url: 'https://clinicaltrials.gov/search?cond=vulvar%20cancer'
        },
        {
          org: 'FIGO',
          doc: '2021 FIGO 外阴癌分期更新原文页',
          version: '2021',
          original: true,
          kind: 'fulltext',
          url: 'https://obgyn.onlinelibrary.wiley.com/doi/10.1002/ijgo.13880'
        }
      ]
    }
  ]
}
