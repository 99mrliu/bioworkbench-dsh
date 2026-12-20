import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'

const root = new URL('../', import.meta.url).pathname

function collect(dir, extensions) {
  const out = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) out.push(...collect(path, extensions))
    else if (extensions.includes(extname(path))) out.push(path)
  }
  return out
}

test('runnable scripts contain no sanitization placeholders or personal paths', () => {
  const files = [
    ...collect(join(root, 'scripts'), ['.mjs', '.js', '.py']),
    ...collect(join(root, 'benchmark'), ['.mjs', '.js', '.py']),
    ...collect(join(root, 'experiments/exp-01-agent-tool-activation'), ['.mjs', '.js', '.sh']),
  ]
  const forbidden = [
    { label: '<DSH_HOME>', pattern: /<DSH_HOME>/ },
    { label: '<EXP01_WORKDIR>', pattern: /<EXP01_WORKDIR>/ },
    { label: '<USER_HOME>', pattern: /<USER_HOME>/ },
    { label: '/Users/<name>/', pattern: /\/Users\/[^/\s"']+\// },
    { label: 'PycharmProjects/', pattern: /PycharmProjects\// },
  ]
  const hits = []
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    for (const marker of forbidden) if (marker.pattern.test(text)) hits.push(`${file.slice(root.length)}: ${marker.label}`)
  }
  assert.deepEqual(hits, [])
})

test('EXP-01 reproduction exposes portable environment overrides', () => {
  const dir = join(root, 'experiments/exp-01-agent-tool-activation')
  const scripts = ['reproduce.sh', 'start-a.sh', 'run.mjs', 'connect.mjs', 'logs.mjs'].map(name => readFileSync(join(dir, name), 'utf8')).join('\n')
  for (const key of ['DSH', 'TU', 'PROFILE_A', 'PROFILE_B', 'PORT_A', 'PORT_B', 'CHROME_PATH', 'SESSION_ROOT']) assert.match(scripts, new RegExp(key))
  const reproduce = readFileSync(join(dir, 'reproduce.sh'), 'utf8')
  const exports = reproduce.match(/^export .+$/gm)?.join('\n') ?? ''
  for (const key of ['PROFILE_A', 'PROFILE_B', 'PORT_A', 'PORT_B', 'CHROME_PATH', 'SESSION_ROOT', 'RUN_DIR']) {
    assert.match(exports, new RegExp(`(?:^|\\s)${key}(?:=|\\s|$)`, 'm'), `${key} must be exported to child scripts`)
  }
  assert.doesNotMatch(scripts, /--profile\s+bw-v4/)
})

test('benchmark v3 supports custom output and does not mislabel semantic modes without an index', () => {
  const source = readFileSync(join(root, 'benchmark/run-v3.mjs'), 'utf8')
  assert.match(source, /BENCH_OUT_DIR/)
  assert.match(source, /\/\/ D:[\s\S]*if \(retriever\) \{[\s\S]*runMode\('D-pure-vector'[\s\S]*runMode\('E-bm25-vector'[\s\S]*runMode\('F-hybrid-reranker'[\s\S]*runMode\('G-domain-aware'[\s\S]*\} else \{/)
})

test('published lightweight static metric is recomputed with the pure BM25 config', () => {
  const source = readFileSync(join(root, 'scripts/audit-lightweight.mjs'), 'utf8')
  assert.match(source, /channels:\s*\{\s*keyword:\s*true,\s*domain:\s*false,\s*semantic:\s*false\s*\}/)
  assert.match(source, /rerank:\s*false/)
})

test('README links the six external-user guides', () => {
  const guides = ['quickstart.md', 'configuration.md', 'user-guide.md', 'examples.md', 'reproduce-experiments.md', 'troubleshooting.md']
  for (const guide of guides) assert.equal(existsSync(join(root, 'docs', guide)), true, `missing docs/${guide}`)
  for (const readme of ['README.md', 'README.zh-CN.md']) {
    const text = readFileSync(join(root, readme), 'utf8')
    for (const guide of guides) assert.match(text, new RegExp(`docs/${guide.replace('.', '\\.')}`), `${readme} missing ${guide}`)
  }
})
