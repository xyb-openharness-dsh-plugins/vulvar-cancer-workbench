# 开发需求与默认值 · 小槿宝 VulvaPal（外阴癌工作台）

> 无人值守研发窗口（2026-11-23）：继承 Track B 任务书与 M1–M2 分析定稿。

## 一、范围与不可让步约束

1. **资料目录真入口**：`cordis.patch.yml` 配置 `config.root: !!js dshHomePath('vulvar')`，设置页调用 `pickDirectory()`/`showDirectoryPicker()` 并硬拒主目录、桌面、下载根目录、tmp。
2. **临床试验四段齐全**：接入 `research/trials-snapshot.json` 与 `research/vulvar/`（304 条真实记录，269 条直接含外阴关键词，60 条招募中，32 条含中国中心，快照日期 `2026-11-23`）；可对照 `<2` 不出百分数；仅存 `trials_matches` 与本地收藏态，0 判读列。
3. **A/B 双演示档案 + 新建患者落 SQLite**：完整落地档案 A（陈秀兰 IB 期术后愈合与硬化性苔藓维持）与档案 B（王美华 IIIB 期清扫+辅助放化疗后 20 个月随访），支持 `POST /api/vulvar/subjects` 创建 `is_demo = 0` 真实档案并整页联动。
4. **一图秀参考小粉宝**：6 项数值曲线各自按全期 `min/max` 归一化平滑绘制；`VULVAR_PAIN_ITCH` 与 `RT_SKIN_GRADE` 仅画离散强度节点/轨道不连线；手术菱形竖线与放化疗顶部泳道独立分层。
5. **私密三出口隔离**：`feelings_logs` 等标 `is_private = 1` 的记录由统一过滤函数从看板摘要、导出文档、AI 上下文三出口完全排除。
6. **严禁残留旧病种词条**：`check-derivative-leftovers.mjs` 必须覆盖 MH/NK/LSCD/FHL/TIO/VWD/CerviPal/PinkyPal 等全部既往词表。

## 二、医学红线（K1–K5）

- **K1 仅回顾，不解读**：不推算 2021 FIGO 分期，不判定切缘补切或复发风险，仅照录病理原文与客观数值。
- **K2 解读归医生**：异常阈值（如切缘 <8mm、腿围差 ≥2.0cm、CTCAE 贫血/低白蛋白/放射性皮炎对照分级）统一引导向主诊/放疗/康复医生沟通。
- **K3 中国适应证只认中国官方来源**：不以境外批件替代国内适应证。
- **K4 0 患者访谈 · 0 临床审核诚实声明**：全站显式可见。
- **K5 0 判读列与 MinerU 6 部件闭环**：通过 `check-schema-words.mjs` 与 `check-conformance.mjs`。
