# 开发计划（DEV-PLAN）· 小槿宝 VulvaPal

- **目标版本**：`0.1.0`
- **多智能体分工**：
  - **M1–M2（`vulvar-analyst`，已完成）**：ClinicalTrials.gov 真实快照抓取（304 条）、医学边界与双通路规范（`CLINICAL-DATA.md`）、规格与 A/B 双档案契约（`SPEC.md`）、规范化 SQLite Schema（`schema/schema.sql` + `0001_initial.sql` + `freeze-contract.md`）。
  - **M3–M6（`vulvar-builder`，下一棒）**：
    1. M3：构建 `prototypes/v0.1/index.html`（木槿梅红/珊瑚玫瑰主视觉、`槿` 标识、4 组 8 项 3D 翻转卡、参考小粉宝的一图秀归一化曲线+分类离散节点+治疗泳道、专护四页、304 条试验四段匹配、疾病概要 `?` 整页视图、私密三出口隔离、A/B 档案切换 + 新建档案）。
    2. M4–M5：实现 `lib/db.mjs`、`src/`、`dsh/`、`scripts/migrate-public.mjs`（同步 `public/`）、`scripts/check-derivative-leftovers.mjs`（补充全量禁词表）、探针脚本与 ≥42 条单元测试。
    3. M6：版本四处同源（`0.1.0`）、README 疾病概要+截图墙、打包 `release/xyb-community-vulvar-cancer-workbench-0.1.0.tgz`。
  - **M7（`vulvar-auditor`）**：运行六道硬门禁及其 `--self-test`、面板契约、探针验收、`npm test`、`npm run audit` 与包加载验证。
