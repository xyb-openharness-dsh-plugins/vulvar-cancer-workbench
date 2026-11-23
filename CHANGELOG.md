# 变更记录

只增不删；每条写清"改了什么 + 为什么 + 用户可见结果"。版本号与 VERSION、package.json 三处必须一致。

## 0.1.0 — 2026-11-23

- 完成外阴癌（Vulvar Cancer · 小槿宝 VulvaPal · NCCN #59）M1–M6 全栈构建与打包：
  - 真实抓取 ClinicalTrials.gov API v2 外阴癌临床试验快照 304 条（含中国中心 32 条）；
  - 落地 25 张外阴癌规范化 SQLite 业务表（0 判读列）及 `lib/db.mjs` 完整 CRUD、多档案切换与 `lib/privacy.mjs` 三出口私密隔离；
  - 交付温润木槿花梅红/珊瑚玫瑰主题 `prototypes/v0.1/` 与同源 `public/`：9 大一级页 26 个二级页签、4 组 8 项 194px 3D 翻转指标卡、独立归一化平滑曲线 + 顶部治疗泳道 + 分类自评离散节点一图秀、疾病概要整页浮窗与 32 号多层整页视图；
  - 接入 DSH Desktop `customFrame: true`（0.65 / 0.35）原生右侧 AI 面板与 MinerU 六部件文档解析闭环，通过全套门禁、60 项单元测试与真浏览器探针验证。
