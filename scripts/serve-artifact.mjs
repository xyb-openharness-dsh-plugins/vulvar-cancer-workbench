#!/usr/bin/env node
/**
 * 把装机产物（或解包目录）的 UI + API 挂到本地端口，供真浏览器验收。
 * 用法：node scripts/serve-artifact.mjs [--port 5188] [--root /tmp/vulvar-artifact-root] [包目录]
 */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { homedir } from 'node:os'

const HERE = dirname(fileURLToPath(import.meta.url))
const PROJECT = resolve(HERE, '..')
const argv = process.argv.slice(2)
const opt = (name, dflt) => {
  const i = argv.indexOf(`--${name}`)
  return i >= 0 ? argv[i + 1] : dflt
}
const positional = []
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) { i++; continue }
  positional.push(argv[i])
}

const pkg = JSON.parse(await readFile(join(PROJECT, 'package.json'), 'utf8'))
const profileNodeModules = join(
  homedir(),
  'Library/Application Support/dsh-desktop/harness/profiles/web/node_modules',
)
const installed = join(profileNodeModules, pkg.name)
const pkgDir = resolve(positional[0] || (existsSync(installed) ? installed : PROJECT))

const port = Number(opt('port', 5188))
const rootDir = resolve(opt('root', '/tmp/vulvar-artifact-root'))
mkdirSync(rootDir, { recursive: true })

const { Workbench } = await import(pathToFileURL(join(pkgDir, 'dsh/workbench.js')).href)
const { createHandler } = await import(pathToFileURL(join(pkgDir, 'dsh/server.js')).href)
const { API_PREFIX } = await import(pathToFileURL(join(pkgDir, 'lib/identity.js')).href)
const { version, displayVersion, build: buildDate } = await import(pathToFileURL(join(pkgDir, 'lib/version.js')).href)

const workbench = new Workbench({ root: rootDir })
workbench.open()

const apiBase = `/api/${API_PREFIX}`
const handler = createHandler({
  apiBase,
  publicDir: join(pkgDir, 'public'),
  services: {
    version, displayVersion, buildDate,
    capabilities: ['bootstrap', 'health', 'data-root', 'subjects', 'records', 'trials'],
    bootstrap: () => workbench.bootstrap(),
    trialMatch: (kw) => workbench.trialMatch(kw),
    dataRoot: () => workbench.dataRoot,
    setDataRoot: (d) => workbench.setDataRoot(d),
    mineruStatus: () => workbench.mineruStatus(),
    saveMineruToken: (i) => workbench.saveMineruToken(i),
    mineruImport: (i) => workbench.mineruImport(i),
    mineruExtractLocal: (i) => workbench.mineruExtractLocal(i),
    mineruCloudExtract: (i) => workbench.mineruCloudExtract(i),
    mineruVerify: (i) => workbench.mineruVerify(i),
    saveHospital: (i) => workbench.saveHospital(i),
    listSubjects: () => workbench.listSubjects(),
    createSubject: (i) => workbench.createSubject(i),
    deleteSubject: (k) => workbench.deleteSubject(k),
    addRecord: (i) => workbench.addRecord(i),
  },
})

const server = createServer((req, res) => {
  Promise.resolve(handler(req, res)).catch((err) => {
    res.writeHead(500, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: 'handler_threw', message: String(err?.message) }))
  })
})

server.listen(port, '127.0.0.1', () => {
  console.log(`产物服务：http://127.0.0.1:${port}${apiBase}/ui/`)
  console.log(`包目录：${pkgDir}`)
  console.log(`数据根：${rootDir}`)
})

process.on('SIGINT', () => { workbench.close(); server.close(() => process.exit(0)) })
process.on('SIGTERM', () => { workbench.close(); server.close(() => process.exit(0)) })
