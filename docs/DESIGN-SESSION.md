# 互动设计记录 · 小槿宝 VulvaPal（外阴癌工作台）

状态：M1–M2 分析定稿（无人值守赛道推进；继承 Track B 任务书已明确的医学与架构约束，供 Builder 与 Auditor 接力）。
当前阶段/范围：designer-alignment → research → scenarios → specification → prototype（下一阶段交由 `@vulvar-builder`）。
设计提示词：`docs/DESIGN-PROMPT.md`；设计者章程：`docs/DESIGNER-BRIEF.md`；独立审查：`docs/DESIGN-REVIEW.md`（待审计补全）。
权威内容：`docs/BRIEF.md`、`docs/SPEC.md`、`docs/CLINICAL-DATA.md`。

| 决策 ID | 待解决的问题 | 用户已确认内容/来源 | Agent 建议及原因 | 待确认项 | 确认人/日期 | 影响功能 ID |
| --- | --- | --- | --- | --- | --- | --- |
| DESIGN-01 | 品牌识别与视觉主基调 | 任务书指定：`小槿宝 VulvaPal`、单字 `槿`、温润梅红/珊瑚玫瑰（木槿花意象） | 主视觉采用木槿梅红（`#b83b68` / 珊瑚玫瑰 `#d45c7a`）配暖纸底色，避免刺眼纯白与冷冽工业感，兼顾老年患者高对比大字阅读模式 | 临床实机审视色彩对比度 | Coordinator / 2026-11-23 | F-THEME, F-TOPBAR |
| DESIGN-02 | 外阴癌双发病通路与分期存储边界 | 任务书与医学红线：禁止自动分期列，区分 HPV 依赖型（p16+/uVIN）与非依赖型（p53突变/dVIN/硬化性苔藓） | `vulvar_pathology` 只存储报告原文 `documented_figo_text`、`hpv_pathway`、`p16_status`、`p53_status`、`doi_mm`、`lichen_sclerosus_history`；不设 `stage`/`diagnosis` 判读列 | Builder 按此建表并通过 `check-schema-words` | Coordinator / 2026-11-23 | F-PATH, F-SCHEMA |
| DESIGN-03 | 4 组 8 项核心监测指标与一图秀曲线规范 | 用户特别指示：**一图秀的曲线和节点设置必须参考小粉宝** | 6 项数值指标（`SCC_AG`、`CRP`、`HB`、`ALB`、`LEG_CIRC_DIFF`、`WOUND_HEAL`）按全期 min/max 独立归一化平滑曲线 + 治疗泳道分离；2 项分类/自评指标（`VULVAR_PAIN_ITCH`、`RT_SKIN_GRADE`）在一图秀**仅画离散强度节点/轨道，不作趋势连线** | 原型浏览器 C1–C12 探针验收 | User & Coordinator / 2026-11-23 | F-ONECHART, F-METRICS |
| DESIGN-04 | 术后专护与淋巴水肿监测模块 | 覆盖广泛切除切缘（≥8mm）、SLN vs IFLD、腿围差、会阴切口、硬化性苔藓长期激素维持与放疗湿性脱皮 | 在独立「专护与淋巴水肿」一级页整合四段：会阴切口愈合日志、双下肢腿围差（含 2.0 cm 客观提示线与压力袜日志）、硬化性苔藓维持用药、放疗湿性脱皮 CTCAE 对照护理记录 | 老年患者表单字段精简度 | Coordinator / 2026-11-23 | F-CARE-WOUND, F-CARE-LYMPH |
| DESIGN-05 | 临床试验真实快照接入策略 | 要求调用 ClinicalTrials.gov API v2 并匹配 `check-trial-snapshot.mjs` 与 `check-trial-chain.mjs` | 实采 304 条去重试验，同时输出 `research/trials-snapshot.json` 与 `research/vulvar/` 四件套；UI 严格执行 35 号四段链路（可对照 <2 不出百分数） | 无（已通过 snapshot 门禁） | Analyst / 2026-11-23 | F-TRIALS |
| DESIGN-06 | 外阴私密记录三出口隔离 | 必须实现看板 / 导出 / AI 上下文三出口隔离 | 所有事实与护理/感受表均带 `is_private INTEGER DEFAULT 0`；读模型提供唯一 `filterNonPrivate()` 过滤函数供三出口复用 | Auditor 单测与 E2E 隔离核验 | Coordinator / 2026-11-23 | F-PRIVACY |

- 本轮已写入的章节：`docs/CLINICAL-DATA.md`、`docs/DESIGNER-BRIEF.md`、`docs/DESIGN-SESSION.md`、`docs/SPEC.md`、`docs/SCHEMA.md`、`docs/DIFF-MATRIX.md`、`docs/DEV-PLAN.md`、`docs/DEV-REQUIREMENTS-2026-11-23.md`、`schema/schema.sql`、`schema/0001_initial.sql`。
- 下一轮最关键的问题（交由 Builder 实施并在 HTML 原型阶段预览确认）：
  1. 「病情一图秀」中 6 项数值曲线与 2 项分类自评节点的双区布局在 390px 窄屏与右侧 AI 面板 35% 展开时无横向溢出；
  2. A/B 双演示档案（陈秀兰 IB 期术后愈合期 vs 王美华 IIIB 期 20 个月随访）切换时全页状态与图表、三出口隐私计数即时联动无串档。
- HTML 原型关口：待 `@vulvar-builder` 构建 `prototypes/v0.1/index.html` 并记录路径/hash 与探针证据。
- 数据演进关口：`schema/schema.sql` 与 `schema/0001_initial.sql` 已冻结核心关系与 `ver/superseded_by` 版本演进约定（见 `docs/SCHEMA.md` 与 `schema/freeze-contract.md`）。
