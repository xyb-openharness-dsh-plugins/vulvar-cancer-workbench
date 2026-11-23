# 外阴癌（Vulvar Cancer · 小槿宝 VulvaPal）2026 临床试验实采快照

- **病种**：外阴癌（Vulvar Cancer / Vulvar Neoplasm，ICD-10: C51）
- **快照日期**：2026-11-23
- **抓取时间（UTC）**：2026-11-23T00:55:15.604Z
- **数据来源**：ClinicalTrials.gov API v2（`https://clinicaltrials.gov/api/v2/studies`）
- **采集脚本**：`scripts/fetch-vulvar-trials-2026.mjs`
- **去重后总记录数**：304 条
- **标题/适应症直接含外阴癌关键词**：269 条
- **登记状态为 RECRUITING（招募中，未核实）**：60 条
- **含中国/港澳台研究中心**：32 条

## 检索词与通道终态
- `vulvar cancer`：SUCCESS（抓取 301 / API totalCount=301）
- `vulvar neoplasm`：SUCCESS（抓取 301 / API totalCount=301）
- `vulvar squamous cell carcinoma`：SUCCESS（抓取 65 / API totalCount=65）
- `vulvar intraepithelial neoplasia`：SUCCESS（抓取 41 / API totalCount=41）

## 四件套文件
1. `manifest.json`：快照元数据与 SHA-256 校验
2. `trials-2026.jsonl`：标准 12 字段 JSONL（304 行）
3. `vulvar_trials_2026.sqlite`：结构化 SQLite 数据库（`trials` 表 304 行、`trial_details` 表 304 行、`source_statuses` 表 4 行）
4. `README.md`：本说明文档

## 口径声明
- 登记状态 ≠ 有效 ≠ 安全 ≠ 可入组；快照随时间过期，实际入组资格以研究中心与主诊医生核实为准
- 当前快照直接采自 ClinicalTrials.gov API v2 公开登记接口；ChiCTR/CDE 离线语料未覆盖外阴癌，如需国内中心补充需现场联网核验官方登记库
