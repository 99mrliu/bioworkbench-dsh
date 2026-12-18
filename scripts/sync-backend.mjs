// Phase C: 从运行中的 ToolUniverse 后端同步真实工具清单，与源码目录比对，标记可用性。
const SDK = '<DSH_HOME>/profiles/node_modules/@modelcontextprotocol/sdk/dist/esm/client'
const { Client } = await import(`${SDK}/index.js`)
const { StdioClientTransport } = await import(`${SDK}/stdio.js`)
const fs = await import('node:fs')
const outDir = new URL('../artifacts/', import.meta.url).pathname
const dataDir = new URL('../data/', import.meta.url).pathname

const client = new Client({ name: 'bioworkbench-sync', version: '0.1.0' })
const transport = new StdioClientTransport({ command: 'uvx', args: ['tooluniverse'], env: { ...process.env, PYTHONIOENCODING: 'utf-8' }, stderr: 'pipe' })
const textOf = (r) => (r?.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n')
const parse = (r) => { try { return JSON.parse(textOf(r)) } catch { return textOf(r) } }

await client.connect(transport)
const serverVersion = client.getServerVersion?.()
console.log('backend', JSON.stringify(serverVersion))

const namesRes = parse(await client.callTool({ name: 'list_tools', arguments: { mode: 'names' } }))
let backendNames = []
if (Array.isArray(namesRes)) backendNames = namesRes
else if (Array.isArray(namesRes?.tools)) backendNames = namesRes.tools.map(t => typeof t === 'string' ? t : t.name)
else if (Array.isArray(namesRes?.names)) backendNames = namesRes.names
console.log('backend names count:', backendNames.length, 'total_tools field:', namesRes?.total_tools)
fs.writeFileSync(outDir + 'backend-tools.json', JSON.stringify({ serverVersion, fetchedAt: new Date().toISOString(), total: backendNames.length, names: backendNames }, null, 2))

// compare with source catalog
const index = JSON.parse(fs.readFileSync(dataDir + 'catalog-index.json', 'utf8'))
const sourceNames = new Set(index.tools.map(t => t.name))
const backendSet = new Set(backendNames)
const matched = index.tools.filter(t => backendSet.has(t.name))
const catalogOnly = index.tools.filter(t => !backendSet.has(t.name))
const backendOnly = backendNames.filter(n => !sourceNames.has(n))
console.log(`source=${sourceNames.size} backend=${backendSet.size} matched=${matched.length} catalogOnly=${catalogOnly.length} backendOnly=${backendOnly.length}`)
fs.writeFileSync(outDir + 'backend-alignment.json', JSON.stringify({
  serverVersion, sourceTotal: sourceNames.size, backendTotal: backendSet.size,
  matched: matched.length, catalogOnly: catalogOnly.length, backendOnly: backendOnly.length,
  backendOnlySample: backendOnly.slice(0, 40), catalogOnlySample: catalogOnly.map(t => t.name).slice(0, 40),
}, null, 2))
await client.close()
process.exit(0)