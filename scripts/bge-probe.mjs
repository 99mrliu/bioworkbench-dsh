// BGE-M3 可行性实测：经 hf-mirror 下载并加载 Xenova/bge-m3(q8)，CLS pooling，无 E5 前缀。
// 输出维度 + 跨语言语义一致性 sanity。仅探测，不改生产索引。
process.env.HF_ENDPOINT = process.env.HF_ENDPOINT || 'https://hf-mirror.com'
import { performance } from 'node:perf_hooks'

const t0 = performance.now()
const { env, pipeline } = await import('@huggingface/transformers')
env.cacheDir = new URL('../data/embeddings/model-cache/', import.meta.url).pathname
env.allowRemoteModels = true
if (process.env.HF_ENDPOINT) env.remoteHost = process.env.HF_ENDPOINT.endsWith('/') ? process.env.HF_ENDPOINT : process.env.HF_ENDPOINT + '/'

console.log('[bge] loading Xenova/bge-m3 q8 via', env.remoteHost)
const extractor = await pipeline('feature-extraction', 'Xenova/bge-m3', {
  dtype: 'q8',
  cache_dir: env.cacheDir,
})
console.log('[bge] loaded in', Math.round(performance.now() - t0), 'ms')

function norm(v) { let n = 0; for (const x of v) n += x * x; return Math.sqrt(n) || 1 }
function cos(a, b) { let d = 0; for (let i = 0; i < a.length; i++) d += a[i] * b[i]; return d / (norm(a) * norm(b)) }

async function embed(texts) {
  const out = await extractor(texts, { pooling: 'cls', normalize: true })
  const dims = out.dims
  const data = out.data
  const rows = []
  for (let r = 0; r < dims[0]; r++) rows.push(Array.from(data.slice(r * dims[1], (r + 1) * dims[1])))
  out.dispose?.()
  return { dims, rows }
}

const pairs = [
  ['find literature on CRISPR cancer', '查找关于 CRISPR 癌症治疗的文献'],       // 跨语言同义
  ['TP53 protein function', 'TP53 蛋白质功能'],
  ['search PubMed articles', '红烧肉怎么做'],                                     // 跨语言无关（应低相似）
]
for (const [a, b] of pairs) {
  const { dims, rows } = await embed([a, b])
  console.log(`[bge] dims=${dims.join('x')} cos=${cos(rows[0], rows[1]).toFixed(3)}  | "${a}" <-> "${b}"`)
}
console.log('[bge] DONE totalMs', Math.round(performance.now() - t0))
