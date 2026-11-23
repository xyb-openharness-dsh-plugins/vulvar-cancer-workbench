# 差异矩阵（DIFF-MATRIX）· 外阴癌（Vulvar Cancer · 小槿宝 VulvaPal）

- **核查日期**：2026-11-23
- **重名率门禁**：≤ 70%（严禁带入 MH/NK/LSCD/FHL/TIO/VWD/CerviPal/PinkyPal 等其他病种词条）

## 核心差异项比对

| 维度 | 参考工程底本（MH / Breast） | 外阴癌（Vulvar Cancer · 小槿宝 VulvaPal） | 判定 |
|---|---|---|---|
| **病种与分期** | 麻醉高热危象 / 乳腺癌 TNM | 2021 FIGO 外阴癌分期（DOI >1mm、下1/3尿道阴道肛门、淋巴结 ≤5mm vs >5mm、ENE+） | 完全独立（0% 重叠） |
| **分子/病因双通路** | RYR1 / HR/HER2 | HPV 依赖型（p16+/uVIN）vs HPV 非依赖型（p53 突变/dVIN/硬化性苔藓长期背景） | 专病独有（0% 重叠） |
| **核心指标 1 组** | CK, Mb / CA15-3, CEA | `SCC_AG`（鳞状细胞癌抗原）、`CRP`（C-反应蛋白） | 专病独有 |
| **核心指标 2 组** | T_MAX, EtCO2 / WBC, ANC | `HB`（血红蛋白）、`ALB`（血清白蛋白） | 营养切口耐受专属 |
| **核心指标 3 组** | K+, Lac / 臂围差, 前屈 | `LEG_CIRC_DIFF`（双下肢腿围差 cm）、`WOUND_HEAL`（会阴切口愈合评分） | 外阴术后淋巴水肿与会阴伤口专属 |
| **核心指标 4 组** | pH, Cr / 体重, BMI | `VULVAR_PAIN_ITCH`（外阴瘙痒/疼痛 NRS）、`RT_SKIN_GRADE`（放疗湿性脱皮反应分级） | 会阴皮肤与放疗反应专属 |
| **特异性业务表** | `mh_events`, `rescue_events` | `vulvar_pathology`, `surgery_margin_sln`（≥8mm 切缘 & SLN/IFLD）, `lymphedema_measurements`, `wound_care_logs`, `lichen_sclerosus_logs`, `radiation_skin_logs` | 完全独立（0% 重叠） |
| **品牌与视觉** | 小温宝 HeatPal / 小粉宝 PinkyPal | **小槿宝 VulvaPal**（Logo: `槿`，木槿花珊瑚玫瑰/梅红暖纸主题） | 0% 重叠 |

**结论**：专病词条与业务实体 0% 重名，通过差异核验门禁。
