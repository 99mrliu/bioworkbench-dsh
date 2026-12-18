// Phase A 探针：连接 ToolUniverse MCP，验证连通性并抓取工具目录快照。
// 用法: node scripts/probe-mcp.mjs [url]
const SDK = '<DSH_HOME>/profiles/node_modules/@modelcontextprotocol/sdk/dist/esm/client'
const { Client } = await import(`${SDK}/index.js`)
const { StreamableHTTPClientTransport } = await import(`${SDK}/streamableHttp.js`)
const fs = await import('node:fs')

const url = process.argv[2] || 'https://aiscientist.tools/mcp'
const outDir = new URL('../artifacts/', import.meta.url).pathname
fs.mkdirSync(outDir, { recursive: true })

const client = new Client({ name: 'bioworkbench-probe', version: '0.0.1' })
const transport = new StreamableHTTPClientTransport(new URL(url))

const timer = setTimeout(() => { console.error('TIMEOUT after 45s'); process.exit(2) }, 45000)
try {
  await client.connect(transport)
  const version = client.getServerVersion?.()
  const instructions = client.getInstructions?.()
  console.log('CONNECTED', url)
  console.log('serverVersion:', JSON.stringify(version))
  console.log('instructions:', (instructions || '').slice(0, 2000))

  const tools = []
  let cursor
  do {
    const page = await client.listTools(cursor ? { cursor } : {})
    tools.push(...(page.tools || []))
    cursor = page.nextCursor
  } while (cursor)
  console.log('TOOL COUNT:', tools.length)
  console.log('TOOLS:', JSON.stringify(tools.map(t => t.name)))
  fs.writeFileSync(outDir + 'mcp-tools-list.json', JSON.stringify({ url, fetchedAt: new Date().toISOString(), serverVersion: version, instructions, tools }, null, 2))
  console.log('SNAPSHOT: artifacts/mcp-tools-list.json')
  await client.close()
  clearTimeout(timer)
  process.exit(0)
} catch (err) {
  clearTimeout(timer)
  console.error('FAILED:', err?.message || err)
  fs.writeFileSync(outDir + 'mcp-probe-error.json', JSON.stringify({ url, at: new Date().toISOString(), error: String(err?.message || err) }, null, 2))
  process.exit(1)
}