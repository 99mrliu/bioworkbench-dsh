// Phase A: 经 stdio 连接本地 ToolUniverse MCP（uvx tooluniverse，Compact Mode）。
// A3 连接 + A5 取工具定义 + A6 真实科研查询（UniProt TP53 P04637）。
const SDK = '<DSH_HOME>/profiles/node_modules/@modelcontextprotocol/sdk/dist/esm/client'
const { Client } = await import(`${SDK}/index.js`)
const { StdioClientTransport } = await import(`${SDK}/stdio.js`)
const fs = await import('node:fs')

const outDir = new URL('../artifacts/', import.meta.url).pathname
fs.mkdirSync(outDir, { recursive: true })
const log = (...a) => console.log(...a)

const client = new Client({ name: 'bioworkbench-probe', version: '0.0.1' })
const transport = new StdioClientTransport({
  command: 'uvx',
  args: ['tooluniverse'],
  env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
  stderr: 'pipe',
})
let stderrBuf = ''
transport.stderr?.on('data', d => { stderrBuf += d.toString() })

const timer = setTimeout(() => { console.error('TIMEOUT 120s'); fs.writeFileSync(outDir + 'stdio-stderr.log', stderrBuf); process.exit(2) }, 120000)

function textOf(res) {
  return (res?.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n')
}

try {
  await client.connect(transport)
  log('CONNECTED stdio uvx tooluniverse')
  log('serverVersion:', JSON.stringify(client.getServerVersion?.()))
  const instructions = client.getInstructions?.() || ''
  log('INSTRUCTIONS:\n' + instructions.slice(0, 1500))
  fs.writeFileSync(outDir + 'stdio-instructions.txt', instructions)

  const list = await client.listTools()
  log('COMPACT TOOLS:', JSON.stringify(list.tools.map(t => t.name)))
  fs.writeFileSync(outDir + 'stdio-compact-tools.json', JSON.stringify(list.tools, null, 2))

  // A5: 完整工具定义
  const info = await client.callTool({ name: 'get_tool_info', arguments: { tool_names: 'UniProt_get_entry_by_accession', detail_level: 'full' } })
  const infoText = textOf(info)
  log('GET_TOOL_INFO (first 800):\n' + infoText.slice(0, 800))
  fs.writeFileSync(outDir + 'stdio-tool-info.json', infoText)

  // A6: 真实查询 UniProt TP53 (P04637)
  const exec = await client.callTool({ name: 'execute_tool', arguments: { tool_name: 'UniProt_get_entry_by_accession', arguments: { accession: 'P04637' } } })
  const execText = textOf(exec)
  log('EXECUTE_TOOL isError=' + !!exec.isError + ' len=' + execText.length)
  log('EXECUTE (first 600):\n' + execText.slice(0, 600))
  fs.writeFileSync(outDir + 'stdio-execute-tp53.json', execText)

  await client.close()
  clearTimeout(timer)
  fs.writeFileSync(outDir + 'stdio-stderr.log', stderrBuf)
  log('DONE')
  process.exit(0)
} catch (err) {
  clearTimeout(timer)
  console.error('FAILED:', err?.message || err)
  fs.writeFileSync(outDir + 'stdio-stderr.log', stderrBuf)
  fs.writeFileSync(outDir + 'stdio-probe-error.json', JSON.stringify({ at: new Date().toISOString(), error: String(err?.message || err) }, null, 2))
  process.exit(1)
}