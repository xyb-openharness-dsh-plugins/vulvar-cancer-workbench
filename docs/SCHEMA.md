# 数据主体—关系—表（SCHEMA）· 小槿宝 VulvaPal

| 实体 | 稳定 ID | 主体/外键 | 核心字段/类型 | 约束/索引 | 来源/确认 | 生命周期 |
| --- | --- | --- | --- | --- | --- | --- |
| `subjects` | `profile_key` | 主体根 | `name`, `age_years`, `meta`, `headline`, `anchor_date`, `action_plan`, `is_demo` | `PRIMARY KEY(profile_key)` | 用户建档 / Demo 种子 | 永不覆盖删除 |
| `metric_defs` | `key` | 指标目录 | `title`, `category`, `unit`, `decimals`, `chart_mode`, `change_mode`, `color`, `ctcae_term` | `PRIMARY KEY(key)` | `CLINICAL-DATA.md` §6 | 4 组 8 项固定 |
| `lab_results` | `id` | `profile_key` / `metric_key` | `measured_on`, `care_phase`, `value`, `unit`, `ref_low`, `ref_high`, `method`, `org`, `is_private` | `idx_lab_profile_metric` | 报告/自录，带 `ver/superseded_by` | 修订新增行 |
| `vulvar_pathology` | `id` | `profile_key` | `specimen_date`, `biopsy_site`, `histology_text`, `tumor_size_mm`, `doi_mm`, `midline_distance_mm`, `hpv_pathway`, `p16_status`, `p53_status`, `vin_precursor`, `lichen_sclerosus_years`, `documented_figo_text` | `idx_pathology_profile` | 病理原文照录 | 修订新增行 |
| `surgery_margin_sln` | `id` | `profile_key` | `surgery_date`, `procedure_name`, `laterality`, `min_margin_mm`, `margin_status_text`, `lymph_node_method`, `sln_tracer`, `nodes_examined`, `nodes_positive`, `max_metastasis_mm`, `ene_present` | `idx_surgery_profile` | 手术与病理报告 | 修订新增行 |
| `treatment_courses` | `id` | `profile_key` | `course_kind`, `title`, `regimen_text`, `start_date`, `end_date`, `total_dose_gy`, `fractions`, `bolus_used`, `concurrent_chemo` | `idx_treatments_profile` | 放化疗小结 | 修订新增行 |
| `lymphedema_measurements` | `id` | `profile_key` | `measured_on`, `affected_side`, `posture_protocol`, 四点位左右腿围 `*_cm`, `max_diff_cm`, `compression_garment`, `heaviness_nrs` | `idx_lymphedema_profile` | 本人/家属/康复科 | 同协议可比 |
| `wound_care_logs` | `id` | `profile_key` | `logged_on`, `healing_score`, `exudate_text`, `erythema_text`, `dehiscence_flag`, `dressing_note`, `sitz_bath_done` | `idx_wound_profile` | 术后会阴专护 | 修订新增行 |
| `lichen_sclerosus_logs` | `id` | `profile_key` | `logged_on`, `topical_agent`, `frequency_text`, `itch_nrs`, `pain_nrs`, `skin_appearance_text`, `adherence_note` | `idx_ls_profile` | 硬化性苔藓维持 | 修订新增行 |
| `radiation_skin_logs` | `id` | `profile_key` | `logged_on`, `rt_fraction_no`, `skin_reaction_level`, `moist_desquamation`, `location_area`, `care_measure` | `idx_rtskin_profile` | 放疗皮肤观察 | 修订新增行 |
| `feelings_logs` | `id` | `profile_key` | `kind`, `noted_on`, `topic`, `body`, `author`, `is_private`（默认 `1`） | `idx_feelings_profile` | 患者/家属私密记录 | 三出口代码级隔离 |
| `visit_prep_items` | `id` | `profile_key` | `item_kind`, `content`, `source_ref`, `selected_for_export`, `added_on`, `answered_on`, `is_private` | `idx_visits_profile` | 复诊清单与导出 | 修订新增行 |
| `trials_matches` | `id` | `profile_key` | `nct_id`, `record_id`, `snapshot_date`, `tier_label`, `matched_count`, `checked_count`, `unknown_count`, `is_saved`, `user_track_state` | `UNIQUE(profile_key, nct_id)` | 匹配计算 + 用户收藏 | 仅存线索与收藏态 |
| `documents` / `import_*` | `id` | `profile_key` / `batch_id` | 原件路径、MinerU 候选 `payload`、`in_use`、`import_conflicts` | 外键约束 | 原件/MinerU 导入 | 核对入库才置 `in_use=1` |

## 持久化选型与边界

- **等级 A（本地 SQLite 唯一主库）**：使用 Node.js 内置 `node:sqlite` (`DatabaseSync`) 落盘于用户选定安全资料目录（`data_root/vulvar.sqlite`，`app_setting` 记忆用户选择，默认由 `cordis.patch.yml` 的 `dshHomePath('vulvar')` 提供）。
- **0 判读列与派生计算**：`min_margin_mm < 8` 提示、`max_diff_cm >= 2.0` 提示、CTCAE v5.0 贫血/低白蛋白/放射性皮炎对照分级、粗筛符合度 `pct = matched_count / checked_count`（`checked_count < 2` 不输出百分数）全部在读模型层动态计算，**绝不落库**。
- **三出口私密隔离**：`filterPublicRecords(rows)` 统一拦截 `is_private === 1`，覆盖：① 看板摘要；② 复诊 Markdown/文本导出；③ DSH 原生 AI 上下文。
- **扩展与迁移策略**：新增普通指标走 `metric_defs` 行插入；新增结构只允许新建 `0003_*.sql`（`0001_initial.sql` 已由 `schema/freeze-contract.md` SHA-256 冻结）。
