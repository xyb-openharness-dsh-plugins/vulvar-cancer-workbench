/* 外阴癌（Vulvar Cancer · 小槿宝 VulvaPal）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是患者/照护者视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * 外阴癌数据层红线（0 判读列）：
 *   A. 全库不设 diagnosis / risk_level / activity_score / grade / stage / staging /
 *      line_of_treatment / efficacy / response_status / mrd / relapse_score /
 *      severity_grade / day_index / prognosis / eligible / suitability 等判读列；
 *   B. 2021 FIGO 分期仅在 vulvar_pathology.documented_figo_text 原文照录，严禁系统推算；
 *   C. 切缘安全边界 ≥8mm 仅存客观毫米值 surgery_margin_sln.min_margin_mm，对照提示在读时计算；
 *   D. 放疗皮肤反应仅记录客观层级 skin_reaction_level（对照 CTCAE v5.0 0-4），不替代医生分级；
 *   E. 临床试验匹配仅存核对项数（matched_count / checked_count / unknown_count），pct 读时计算；
 *   F. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（feelings_logs 缺省为 1），
 *      读模型看板摘要 / 复诊导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与页面目录（4） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key   TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  age_years     INTEGER,
  meta          TEXT,            -- 侧栏第二行（如 FIGO IB 期 · 术后第 12 天）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- 术后/放疗结束状态卡计算锚点（YYYY-MM-DD，无则 NULL）
  anchor_label  TEXT,            -- 如「手术日」「放化疗结束日」
  action_plan   TEXT,            -- 医生行动计划【原话照录】，界面不生成；无则 NULL
  dash_keys     TEXT,            -- JSON 数组：看板快捷卡键序
  created_on    TEXT,
  is_demo       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, key)
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- tumor_inflammation / hematology_nutrition / wound_lymphedema / symptom_skin
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（数值平滑曲线） / discrete_node（分类自评只画节点不连线）
  change_mode   TEXT NOT NULL DEFAULT 'pct',   -- pct（检验类百分比） / abs（康复与评分绝对差值）
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联 CTCAE v5.0 条目（如 贫血 / 低白蛋白血症 / 放射性皮炎），无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_group_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  category    TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, category)
);

/* ---------- 二、核心化验与监测指标（1） ---------- */

/* 化验与监测时序：可比组 = care_phase + method + org + unit，不做跨组合并 */
CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- 术前基线 / 术后恢复期 / 放化疗期 / 随访期（仅分轨标签，非病期判读）
  value         REAL,            -- 数值型测量值
  value_text    TEXT,            -- 补充文本，与 value 可并存或二选一
  unit          TEXT,
  ref_low       REAL,            -- 本张化验单自带参考下限（NULL 则明示通用近似或无）
  ref_high      REAL,            -- 本张化验单自带参考上限（×ULN 型不可借用通用上限）
  method        TEXT,            -- 化学发光法 / 卷尺四点位 / NRS 自评 / CTCAE 对照记录
  org           TEXT,            -- 检验机构或「本人自录」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、外阴癌专属临床实体（7） ---------- */

/* 1. 外阴病理与双发病通路（2021 FIGO 原话照录 + HPV p16 vs 非HPV p53/硬化性苔藓） */
CREATE TABLE IF NOT EXISTS vulvar_pathology (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  specimen_date          TEXT,            -- 活检或手术病理报告日期
  biopsy_site            TEXT NOT NULL,   -- 如 左侧大阴唇外侧 / 右侧小阴唇累及阴道下1/3
  histology_text         TEXT NOT NULL,   -- 组织学类型原话（角化型鳞癌 / 基底细胞样鳞癌 / 腺癌等）
  tumor_size_mm          REAL,            -- 肿瘤最大径（mm）
  doi_mm                 REAL,            -- 浸润深度 Depth of Invasion（mm，关键阈值 >1mm）
  midline_distance_mm    REAL,            -- 距中线距离（mm，≤20mm 中央型 vs >20mm 外周型）
  adjacent_involvement   TEXT,            -- 相邻结构侵犯原文（尿道下1/3 / 阴道下1/3 / 肛门 / 无）
  hpv_pathway            TEXT,            -- hpv_associated / hpv_independent / unknown
  p16_status             TEXT,            -- positive_diffuse / negative / focal / not_tested
  p53_status             TEXT,            -- wild_type / mutant_overexpression / mutant_null / not_tested
  vin_precursor          TEXT,            -- uVIN_HSIL / dVIN / none / unknown
  lichen_sclerosus_years REAL,            -- 伴发硬化性苔藓病史年数（无则 NULL）
  documented_figo_text   TEXT,            -- 病历原话照录的 2021 FIGO 分期，工作台不推算
  pathology_org          TEXT,
  report_ref             TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER,
  created_on             TEXT
);

/* 2. 手术切缘安全口径与前哨淋巴结(SLN)/腹股沟清扫(IFLD)记录 */
CREATE TABLE IF NOT EXISTS surgery_margin_sln (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  surgery_date         TEXT NOT NULL,
  procedure_name       TEXT NOT NULL,     -- 改良广泛外阴切除 / 根治性外阴切除 / SLN / 双侧 IFLD
  laterality           TEXT,              -- left / right / bilateral / midline
  min_margin_mm        REAL,              -- 病理最近切缘距离（mm；安全口径对照 ≥8mm）
  margin_status_text   TEXT,              -- 切缘病理描述原文（如 阴性，最近基底切缘 9.0mm / 近切缘 6.0mm）
  lymph_node_method    TEXT,              -- SLN / IFLD / SLN_plus_IFLD / none
  sln_tracer           TEXT,              -- 纳米炭 / 亚甲蓝 / ICG / 核素+蓝染 / NULL
  nodes_examined       INTEGER,           -- 检出淋巴结总枚数
  nodes_positive       INTEGER,           -- 阳性淋巴结枚数
  max_metastasis_mm    REAL,              -- 淋巴结最大转移灶直径（mm；对照 ≤5mm vs >5mm）
  ene_present          INTEGER,           -- 包膜外侵犯记录：0 无 / 1 有 / NULL 未提及
  fixed_or_ulcerated   INTEGER DEFAULT 0, -- 腹股沟淋巴结固定或溃疡：0 否 / 1 是
  surgeon_org          TEXT,
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER,
  created_on           TEXT
);

/* 3. 放疗、同步化疗与全身治疗周期（对应一图秀治疗泳道） */
CREATE TABLE IF NOT EXISTS treatment_courses (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key      TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind      TEXT NOT NULL,     -- surgery / radio / chemo / targeted_immuno / maintenance
  title            TEXT NOT NULL,     -- 简短标签（用于一图秀泳道，如 术后放疗 IMRT）
  regimen_text     TEXT,              -- 完整方案原话（如 50.4Gy/28f + 瘤床/左腹股沟推量至 60Gy，用 Bolus）
  start_date       TEXT NOT NULL,
  end_date         TEXT,              -- NULL 表示进行中
  total_dose_gy    REAL,              -- 放疗处方总剂量（Gy）
  fractions        INTEGER,           -- 放疗分割次数
  bolus_used       INTEGER,           -- 是否使用组织补偿物 Bolus（0/1/NULL）
  concurrent_chemo TEXT,              -- 同期化疗（如 顺铂周方案 40mg/m2 × 5周期）
  status_text      TEXT,              -- 已完成 / 进行中 / 计划中
  org              TEXT,
  note             TEXT,
  is_private       INTEGER NOT NULL DEFAULT 0,
  ver              INTEGER NOT NULL DEFAULT 1,
  superseded_by    INTEGER,
  created_on       TEXT
);

/* 4. 双下肢腿围差与淋巴水肿康复监测 */
CREATE TABLE IF NOT EXISTS lymphedema_measurements (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  measured_on           TEXT NOT NULL,
  affected_side         TEXT,          -- left / right / bilateral
  posture_protocol      TEXT NOT NULL, -- 测量体位与点位协议（同协议才可比）
  measurer              TEXT,          -- 本人 / 家属 / 淋巴水肿专科护士
  thigh_upper_left_cm   REAL,          -- 腹股沟韧带下 10 cm（左）
  thigh_upper_right_cm  REAL,          -- 腹股沟韧带下 10 cm（右）
  thigh_mid_left_cm     REAL,          -- 髌骨上缘 10 cm（左）
  thigh_mid_right_cm    REAL,          -- 髌骨上缘 10 cm（右）
  calf_max_left_cm      REAL,          -- 髌骨下缘 10 cm / 小腿最粗处（左）
  calf_max_right_cm     REAL,          -- 髌骨下缘 10 cm / 小腿最粗处（右）
  ankle_left_cm         REAL,          -- 踝上最窄处（左）
  ankle_right_cm        REAL,          -- 踝上最窄处（右）
  max_diff_cm           REAL NOT NULL, -- 四点位左右最大绝对差值（cm）
  compression_garment   TEXT,          -- 压力袜使用情况（如 白天穿戴 II 级医用梯度压力袜）
  heaviness_nrs         INTEGER,       -- 下肢沉重/紧绷自评（0-10，NULL 未记录）
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* 5. 会阴切口愈合与护理流水 */
CREATE TABLE IF NOT EXISTS wound_care_logs (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on         TEXT NOT NULL,
  post_op_days_text TEXT,              -- 术后天数客观备注（如 术后第 11 天）
  healing_score     INTEGER,           -- 0-10 愈合观测记录分
  exudate_text      TEXT,              -- 渗液性状描述（无 / 少量淡血性 / 淡黄色血清样）
  erythema_text     TEXT,              -- 红肿/皮温观察
  dehiscence_flag   INTEGER DEFAULT 0, -- 是否观察到切口裂开（0 否 / 1 是）
  dressing_note     TEXT,              -- 换药与清洁方式（高锰酸钾坐浴 / 碘伏轻拭 / 烤灯干燥）
  sitz_bath_done    INTEGER DEFAULT 0, -- 当日坐浴完成标记
  note              TEXT,
  is_private        INTEGER NOT NULL DEFAULT 0,
  ver               INTEGER NOT NULL DEFAULT 1,
  superseded_by     INTEGER
);

/* 6. 硬化性苔藓（Lichen Sclerosus）终身外用激素维持日志 */
CREATE TABLE IF NOT EXISTS lichen_sclerosus_logs (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on             TEXT NOT NULL,
  topical_agent         TEXT NOT NULL, -- 药物原话（如 0.05% 丙酸氯倍他索乳膏）
  frequency_text        TEXT,          -- 频次原话（如 术前每周 2 次维持；术后待愈合恢复）
  itch_nrs              INTEGER,       -- 外阴瘙痒 NRS 自评（0-10）
  pain_nrs              INTEGER,       -- 外阴疼痛/灼痛 NRS 自评（0-10）
  skin_appearance_text  TEXT,          -- 皮肤客观外观记录（变白/萎缩/皲裂/色素恢复）
  adherence_note        TEXT,          -- 涂抹与避开瘢痕执行记录
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* 7. 放疗会阴湿性脱皮与皮肤反应护理日志 */
CREATE TABLE IF NOT EXISTS radiation_skin_logs (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on             TEXT NOT NULL,
  rt_fraction_no        INTEGER,       -- 放疗第几次（放疗后随访则为 NULL）
  skin_reaction_level   INTEGER,       -- 对照 CTCAE v5.0 放射性皮炎 0-4（不作诊断）
  moist_desquamation    INTEGER DEFAULT 0, -- 是否存在湿性脱皮（0 否 / 1 是）
  location_area         TEXT,          -- 受累部位（外阴皮肤 / 腹股沟皱褶 / 肛周）
  care_measure          TEXT,          -- 护理方式（生理盐水冲洗 / 暴露通风 / 医嘱外用凝胶）
  documented_by         TEXT,          -- 放疗科门诊记录 / 本人护理记录
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* ---------- 四、私密感受、复诊准备与临床试验（4） ---------- */

/* 私密与心理感受日志（缺省 is_private=1，强隔离） */
CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / body_image / intimacy / family
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- 外观顾虑 / 亲密关系与阴道干涩狭窄 / 照护尴尬 / 复发担忧
  body          TEXT NOT NULL,
  author        TEXT,            -- 本人 / 家属
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* 复诊准备条目与问题清单 */
CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / reminder
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明（如 切缘/腿围测量衍生）
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

/* 临床试验匹配线索与本地收藏（无 eligible / suitability 列，pct 只在展示层计算） */
CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,          -- JSON 数组：逐条判据三态证据链
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

/* 患者/照护者看法（恒不为结论） */
CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、资料档案、用药、医院与导入闭环（8） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 病理报告 / 手术记录 / 放疗小结 / 血常规生化 / 盆腔MRI / HPV-TCT
  reported_on   TEXT,
  source_state  TEXT,            -- 原件已登记 / 官方入口 / 未取得原件 / 仅题录
  key_finding   TEXT,            -- 报告原话摘录
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,            -- 已登记 / 已核对 / 待核对
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,            -- 处方医嘱原文照录
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS profile_facts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key      TEXT NOT NULL,
  fact_value    TEXT NOT NULL,
  fact_date     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  UNIQUE (profile_key, fact_key, ver)
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT             -- pending / partial / done / failed
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0, -- 核对采用才置 1；未采用不进事实层
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,            -- duplicate / unit_mismatch / method_mismatch
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_pathology_profile ON vulvar_pathology(profile_key, specimen_date);
CREATE INDEX IF NOT EXISTS idx_surgery_profile ON surgery_margin_sln(profile_key, surgery_date);
CREATE INDEX IF NOT EXISTS idx_treatments_profile ON treatment_courses(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_lymphedema_profile ON lymphedema_measurements(profile_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_wound_profile ON wound_care_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_ls_profile ON lichen_sclerosus_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_rtskin_profile ON radiation_skin_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
