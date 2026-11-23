# 数据库迁移冻结合同（小槿宝 VulvaPal）

> 门禁脚本 `scripts/check-schema-words.mjs` 核对本文件记录的 `0001_initial.sql` SHA-256。
> 原则：`0001_initial.sql` 冻结后只增不改；后续结构变更只允许新增 `0003_*.sql`。

- **主 Schema 基准**：`schema/schema.sql`（与 `schema/0001_initial.sql` 同源）
- **冻结日期**：2026-11-23
- **0001_initial.sql SHA-256**：`7bf5610f8f29e22f9e0804093ca6f3f9745a27dfb80217ce8d790df1e1d21ef9`
- **0002_app_setting.sql**：运行时键值配置表（`data_root`）
