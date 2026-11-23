#!/usr/bin/env node
/**
 * fetch-vulvar-trials-2026.mjs — 外阴癌（Vulvar Cancer / 小槿宝 VulvaPal）临床试验实采快照
 *
 * 数据来源：ClinicalTrials.gov API v2（https://clinicaltrials.gov/api/v2/studies）
 * 产出文件：
 *   1. research/trials-snapshot.json（完整结构化快照，供原型与试匹配读模型使用）
 *   2. research/vulvar/manifest.json + trials-2026.jsonl + vulvar_trials_2026.sqlite + README.md
 *      （严格匹配 scripts/check-trial-snapshot.mjs 与 scripts/check-trial-chain.mjs 四件套校验）
 *
 * 用法：
 *   node scripts/fetch-vulvar-trials-2026.mjs
 *   node scripts/fetch-vulvar-trials-2026.mjs --dry-run
 */

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const RESEARCH_DIR = join(ROOT, 'research');
const OUT_DIR = join(RESEARCH_DIR, 'vulvar');
const DRY = process.argv.includes('--dry-run');
const API_BASE = 'https://clinicaltrials.gov/api/v2/studies';

const now = new Date();
const SNAPSHOT_DATE = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const RETRIEVED_AT = now.toISOString();

const QUERIES = [
  { key: 'vulvar_cancer', keyword: 'vulvar cancer', note: '英文标准病种名' },
  { key: 'vulvar_neoplasm', keyword: 'vulvar neoplasm', note: '英文 MeSH 上位病种词' },
  { key: 'vulvar_scc', keyword: 'vulvar squamous cell carcinoma', note: '最常见病理亚型（外阴鳞状细胞癌）' },
  { key: 'vin', keyword: 'vulvar intraepithelial neoplasia', note: '外阴癌前病变（uVIN / dVIN）' },
];

const sha256 = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');

async function fetchConditionStudies(keyword) {
  const all = [];
  let pageToken = null;
  let totalCount = null;
  let page = 0;

  while (true) {
    page += 1;
    const params = new URLSearchParams({
      'query.cond': keyword,
      pageSize: '200',
      countTotal: 'true',
    });
    if (pageToken) params.set('pageToken', pageToken);

    const url = `${API_BASE}?${params.toString()}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'VulvaPal-Workbench/0.1.0' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for "${keyword}" (page ${page})`);
    }
    const data = await res.json();
    if (totalCount === null && typeof data.totalCount === 'number') {
      totalCount = data.totalCount;
    }
    const studies = Array.isArray(data.studies) ? data.studies : [];
    all.push(...studies);
    if (!data.nextPageToken || studies.length === 0 || page >= 15) break;
    pageToken = data.nextPageToken;
  }

  return { studies: all, totalCount: totalCount ?? all.length };
}

function normalizeStudy(study, queryKeywords) {
  const ps = study?.protocolSection ?? {};
  const idMod = ps.identificationModule ?? {};
  const statusMod = ps.statusModule ?? {};
  const designMod = ps.designModule ?? {};
  const sponsorMod = ps.sponsorCollaboratorsModule ?? {};
  const condMod = ps.conditionsModule ?? {};
  const armsMod = ps.armsInterventionsModule ?? {};
  const eligMod = ps.eligibilityModule ?? {};
  const locMod = ps.contactsLocationsModule ?? {};

  const nctId = idMod.nctId || '';
  if (!nctId) return null;

  const recordId = `ctgov:${nctId}`;
  const title = idMod.officialTitle || idMod.briefTitle || nctId;
  const briefTitle = idMod.briefTitle || title;
  const studyType = designMod.studyType || null;

  const leadSponsor = sponsorMod.leadSponsor?.name
    ? {
        name: sponsorMod.leadSponsor.name,
        class: sponsorMod.leadSponsor.class ?? null,
      }
    : null;
  const collaborators = Array.isArray(sponsorMod.collaborators)
    ? sponsorMod.collaborators.map((c) => ({ name: c.name, class: c.class ?? null }))
    : [];
  const sponsor = leadSponsor ? { lead: leadSponsor, collaborators } : null;

  const registryNumbers = [{ registry: 'NCT', value: nctId, primary: true }];
  if (idMod.orgStudyIdInfo?.id) {
    registryNumbers.push({ registry: 'ORG', value: idMod.orgStudyIdInfo.id, primary: false });
  }

  const dates = {
    startDate: statusMod.startDateStruct?.date ?? null,
    primaryCompletionDate: statusMod.primaryCompletionDateStruct?.date ?? null,
    completionDate: statusMod.completionDateStruct?.date ?? null,
    firstPosted: statusMod.studyFirstPostDateStruct?.date ?? null,
    lastUpdated: statusMod.lastUpdatePostDateStruct?.date ?? null,
  };

  const phases = Array.isArray(designMod.phases) ? designMod.phases : [];
  const conditions = Array.isArray(condMod.conditions) ? condMod.conditions : [];
  const interventions = Array.isArray(armsMod.interventions)
    ? armsMod.interventions.map((iv) => ({
        type: iv.type ?? null,
        name: iv.name ?? null,
      }))
    : [];

  const locations = Array.isArray(locMod.locations) ? locMod.locations : [];
  const countries = [...new Set(locations.map((l) => l.country).filter(Boolean))];
  const hasChinaSite = countries.some((c) => /china|hong kong|taiwan/i.test(c));

  const titleAndConds = `${title} ${briefTitle} ${conditions.join(' ')}`;
  const isVulvarSpecific = /vulva|vulvar|外阴/i.test(titleAndConds);

  return {
    // check-trial-snapshot.mjs 严格比对的 12 个字段
    recordId,
    mergedSources: queryKeywords.map((k) => `ctgov:${k}`),
    sourceId: 'ctgov',
    title,
    studyType,
    sponsor,
    registryNumbers,
    dates,
    sourceUrl: `https://clinicaltrials.gov/study/${nctId}`,
    retrievedAt: RETRIEVED_AT,
    statusNote: '登记状态，未核实',
    snapshotDate: SNAPSHOT_DATE,
    // 扩展结构化字段（供 trials-snapshot.json 与 trial_details 表使用）
    detail: {
      nctId,
      briefTitle,
      acronym: idMod.acronym ?? null,
      overallStatus: statusMod.overallStatus ?? null,
      phases,
      conditions,
      interventions,
      countries,
      locationCount: locations.length,
      hasChinaSite,
      sex: eligMod.sex ?? null,
      minimumAge: eligMod.minimumAge ?? null,
      maximumAge: eligMod.maximumAge ?? null,
      eligibilityCriteria: eligMod.eligibilityCriteria ?? null,
      isVulvarSpecific,
      matchedQueries: queryKeywords,
    },
  };
}

async function main() {
  if (DRY) {
    console.log('[dry-run] 计划检索 ClinicalTrials.gov API v2：', JSON.stringify({ API_BASE, QUERIES, SNAPSHOT_DATE }, null, 2));
    return;
  }

  mkdirSync(RESEARCH_DIR, { recursive: true });
  mkdirSync(OUT_DIR, { recursive: true });

  const studyByNct = new Map();
  const queryHits = new Map();
  const sourceStatuses = [];

  for (const q of QUERIES) {
    process.stdout.write(`检索 ClinicalTrials.gov "${q.keyword}" … `);
    try {
      const { studies, totalCount } = await fetchConditionStudies(q.keyword);
      let added = 0;
      for (const s of studies) {
        const nctId = s?.protocolSection?.identificationModule?.nctId;
        if (!nctId) continue;
        if (!studyByNct.has(nctId)) {
          studyByNct.set(nctId, s);
          queryHits.set(nctId, [q.key]);
          added += 1;
        } else {
          const list = queryHits.get(nctId);
          if (!list.includes(q.key)) list.push(q.key);
        }
      }
      sourceStatuses.push({
        query: q.keyword,
        sourceId: 'ctgov',
        state: 'SUCCESS',
        reasonCode: null,
        totalRecords: totalCount,
        fetchedRecords: studies.length,
      });
      console.log(`返回 ${studies.length} 条（totalCount=${totalCount}，新增去重后 +${added}）`);
    } catch (err) {
      sourceStatuses.push({
        query: q.keyword,
        sourceId: 'ctgov',
        state: 'FAILED',
        reasonCode: String(err.message).slice(0, 120),
        totalRecords: null,
        fetchedRecords: 0,
      });
      console.error(`失败：${err.message}`);
    }
  }

  if (studyByNct.size === 0) {
    console.error('✗ 未抓取到任何临床试验记录，中止写出。');
    process.exit(1);
  }

  const normalized = [];
  for (const [nctId, raw] of studyByNct.entries()) {
    const rec = normalizeStudy(raw, queryHits.get(nctId) ?? []);
    if (rec) normalized.push(rec);
  }
  normalized.sort((a, b) => a.recordId.localeCompare(b.recordId));

  // 1. 写出 research/vulvar/trials-2026.jsonl（仅含 12 个标准校验字段）
  const jsonlPath = join(OUT_DIR, 'trials-2026.jsonl');
  const coreRecords = normalized.map(({ detail: _detail, ...core }) => core);
  writeFileSync(jsonlPath, coreRecords.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8');

  // 2. 写出 research/vulvar/vulvar_trials_2026.sqlite
  const dbPath = join(OUT_DIR, 'vulvar_trials_2026.sqlite');
  if (existsSync(dbPath)) rmSync(dbPath);
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE trials (
      record_id TEXT PRIMARY KEY,
      merged_sources TEXT NOT NULL,
      source_id TEXT NOT NULL,
      title TEXT,
      study_type TEXT,
      sponsors TEXT,
      registry_numbers TEXT,
      dates TEXT,
      source_url TEXT,
      retrieved_at TEXT,
      status_note TEXT NOT NULL DEFAULT '登记状态，未核实',
      snapshot_date TEXT NOT NULL
    );
    CREATE INDEX idx_trials_source ON trials(source_id);

    CREATE TABLE trial_details (
      record_id TEXT PRIMARY KEY REFERENCES trials(record_id),
      nct_id TEXT NOT NULL,
      brief_title TEXT,
      acronym TEXT,
      overall_status TEXT,
      phases TEXT,
      conditions TEXT,
      interventions TEXT,
      countries TEXT,
      location_count INTEGER,
      has_china_site INTEGER DEFAULT 0,
      sex TEXT,
      minimum_age TEXT,
      maximum_age TEXT,
      eligibility_criteria TEXT,
      is_vulvar_specific INTEGER DEFAULT 0,
      matched_queries TEXT
    );
    CREATE INDEX idx_trial_details_status ON trial_details(overall_status);

    CREATE TABLE source_statuses (
      query TEXT NOT NULL,
      source_id TEXT,
      state TEXT,
      reason_code TEXT,
      coverage TEXT,
      completeness TEXT,
      total_records INTEGER
    );
  `);

  const insTrial = db.prepare(`
    INSERT INTO trials (
      record_id, merged_sources, source_id, title, study_type,
      sponsors, registry_numbers, dates, source_url, retrieved_at,
      status_note, snapshot_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insDetail = db.prepare(`
    INSERT INTO trial_details (
      record_id, nct_id, brief_title, acronym, overall_status,
      phases, conditions, interventions, countries, location_count,
      has_china_site, sex, minimum_age, maximum_age, eligibility_criteria,
      is_vulvar_specific, matched_queries
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insStatus = db.prepare(`
    INSERT INTO source_statuses (
      query, source_id, state, reason_code, coverage, completeness, total_records
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const r of normalized) {
    insTrial.run(
      r.recordId,
      JSON.stringify(r.mergedSources),
      r.sourceId,
      r.title,
      r.studyType,
      r.sponsor ? JSON.stringify(r.sponsor) : null,
      r.registryNumbers ? JSON.stringify(r.registryNumbers) : null,
      r.dates ? JSON.stringify(r.dates) : null,
      r.sourceUrl,
      r.retrievedAt,
      r.statusNote,
      r.snapshotDate
    );
    const d = r.detail;
    insDetail.run(
      r.recordId,
      d.nctId,
      d.briefTitle,
      d.acronym,
      d.overallStatus,
      JSON.stringify(d.phases),
      JSON.stringify(d.conditions),
      JSON.stringify(d.interventions),
      JSON.stringify(d.countries),
      d.locationCount,
      d.hasChinaSite ? 1 : 0,
      d.sex,
      d.minimumAge,
      d.maximumAge,
      d.eligibilityCriteria,
      d.isVulvarSpecific ? 1 : 0,
      JSON.stringify(d.matchedQueries)
    );
  }
  for (const st of sourceStatuses) {
    insStatus.run(
      st.query,
      st.sourceId,
      st.state,
      st.reasonCode,
      JSON.stringify({ fetchedRecords: st.fetchedRecords }),
      JSON.stringify({ paginated: true }),
      st.totalRecords
    );
  }

  const dbCount = db.prepare('SELECT COUNT(*) AS n FROM trials').get().n;
  const statusCount = db.prepare('SELECT COUNT(*) AS n FROM source_statuses').get().n;
  db.close();

  const relevantCount = normalized.filter((r) => r.detail.isVulvarSpecific).length;
  const recruitingCount = normalized.filter((r) => r.detail.overallStatus === 'RECRUITING').length;
  const chinaCount = normalized.filter((r) => r.detail.hasChinaSite).length;

  const honesty = {
    sourceApi: API_BASE,
    offlineCorpora: '当前快照直接采自 ClinicalTrials.gov API v2 公开登记接口；ChiCTR/CDE 离线语料未覆盖外阴癌，如需国内中心补充需现场联网核验官方登记库',
    statusWording: '登记状态 ≠ 有效 ≠ 安全 ≠ 可入组；快照随时间过期，实际入组资格以研究中心与主诊医生核实为准',
    mergeRule: '按 NCT 登记号唯一去重合并，保留命中过的查询词来源（mergedSources）',
  };

  // 3. 写出 research/vulvar/manifest.json
  const manifest = {
    topic: 'vulvar cancer',
    year: '2026',
    snapshotDate: SNAPSHOT_DATE,
    retrievedAt: RETRIEVED_AT,
    source: 'ClinicalTrials.gov API v2',
    tool: 'scripts/fetch-vulvar-trials-2026.mjs',
    queries: QUERIES,
    recordCount: normalized.length,
    dbCount,
    sourceStatusRows: statusCount,
    relevantCount,
    recruitingCount,
    chinaSiteCount: chinaCount,
    honesty,
    files: {
      'trials-2026.jsonl': { sha256: sha256(jsonlPath) },
      'vulvar_trials_2026.sqlite': { sha256: sha256(dbPath) },
    },
  };
  writeFileSync(join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

  // 4. 写出 research/vulvar/README.md
  const readmeContent = `# 外阴癌（Vulvar Cancer · 小槿宝 VulvaPal）2026 临床试验实采快照

- **病种**：外阴癌（Vulvar Cancer / Vulvar Neoplasm，ICD-10: C51）
- **快照日期**：${SNAPSHOT_DATE}
- **抓取时间（UTC）**：${RETRIEVED_AT}
- **数据来源**：ClinicalTrials.gov API v2（\`${API_BASE}\`）
- **采集脚本**：\`scripts/fetch-vulvar-trials-2026.mjs\`
- **去重后总记录数**：${normalized.length} 条
- **标题/适应症直接含外阴癌关键词**：${relevantCount} 条
- **登记状态为 RECRUITING（招募中，未核实）**：${recruitingCount} 条
- **含中国/港澳台研究中心**：${chinaCount} 条

## 检索词与通道终态
${sourceStatuses.map((s) => `- \`${s.query}\`：${s.state}（抓取 ${s.fetchedRecords} / API totalCount=${s.totalRecords}）`).join('\n')}

## 四件套文件
1. \`manifest.json\`：快照元数据与 SHA-256 校验
2. \`trials-2026.jsonl\`：标准 12 字段 JSONL（${normalized.length} 行）
3. \`vulvar_trials_2026.sqlite\`：结构化 SQLite 数据库（\`trials\` 表 ${dbCount} 行、\`trial_details\` 表 ${dbCount} 行、\`source_statuses\` 表 ${statusCount} 行）
4. \`README.md\`：本说明文档

## 口径声明
- ${honesty.statusWording}
- ${honesty.offlineCorpora}
`;
  writeFileSync(join(OUT_DIR, 'README.md'), readmeContent, 'utf8');

  // 5. 写出 research/trials-snapshot.json（工作台统一快照 JSON）
  const snapshotJsonPath = join(RESEARCH_DIR, 'trials-snapshot.json');
  const snapshotPayload = {
    topic: 'vulvar cancer',
    disease: '外阴癌（Vulvar Cancer）',
    snapshotDate: SNAPSHOT_DATE,
    retrievedAt: RETRIEVED_AT,
    source: 'ClinicalTrials.gov API v2',
    sourceUrl: API_BASE,
    queries: QUERIES,
    sourceStatuses,
    recordCount: normalized.length,
    relevantCount,
    recruitingCount,
    chinaSiteCount: chinaCount,
    honesty,
    trials: normalized.map((r) => ({
      recordId: r.recordId,
      mergedSources: r.mergedSources,
      sourceId: r.sourceId,
      title: r.title,
      briefTitle: r.detail.briefTitle,
      acronym: r.detail.acronym,
      studyType: r.studyType,
      overallStatus: r.detail.overallStatus,
      phases: r.detail.phases,
      conditions: r.detail.conditions,
      interventions: r.detail.interventions,
      sponsor: r.sponsor,
      registryNumbers: r.registryNumbers,
      dates: r.dates,
      countries: r.detail.countries,
      locationCount: r.detail.locationCount,
      hasChinaSite: r.detail.hasChinaSite,
      sex: r.detail.sex,
      minimumAge: r.detail.minimumAge,
      maximumAge: r.detail.maximumAge,
      eligibilityCriteria: r.detail.eligibilityCriteria,
      isVulvarSpecific: r.detail.isVulvarSpecific,
      matchedQueries: r.detail.matchedQueries,
      sourceUrl: r.sourceUrl,
      retrievedAt: r.retrievedAt,
      statusNote: r.statusNote,
      snapshotDate: r.snapshotDate,
    })),
  };
  writeFileSync(snapshotJsonPath, JSON.stringify(snapshotPayload, null, 2), 'utf8');

  console.log(`\n✓ 完成：去重总计 ${normalized.length} 条（直接含外阴关键词 ${relevantCount} 条，招募中 ${recruitingCount} 条，含中国中心 ${chinaCount} 条）`);
  console.log(`  - ${snapshotJsonPath}`);
  console.log(`  - ${OUT_DIR}/ (manifest.json, trials-2026.jsonl, vulvar_trials_2026.sqlite, README.md)`);
}

main().catch((err) => {
  console.error('✗ 抓取失败：', err);
  process.exit(1);
});
