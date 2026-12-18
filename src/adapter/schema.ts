import type { JsonSchemaNode } from '../host/dsh-host.js'

/**
 * 将 ToolUniverse 参数 Schema 规范化为合法 JSON Schema。
 * ToolUniverse 在每个 property 内用 `required: true`（布尔）标记必填，
 * 而 JSON Schema / 模型函数调用 API 要求顶层 `required: string[]`。
 * 此函数把 property 级布尔 required 提升为顶层数组，并递归处理嵌套对象。
 */
export function normalizeParameters(input: unknown): JsonSchemaNode {
  if (!input || typeof input !== 'object') return { type: 'object', properties: {}, additionalProperties: true }
  const node = structuredClone(input) as Record<string, unknown>
  normalizeObject(node)
  if (node.type !== 'object') node.type = 'object'
  if (!node.properties || typeof node.properties !== 'object') node.properties = {}
  return node as JsonSchemaNode
}

function normalizeObject(node: Record<string, unknown>): void {
  const properties = node.properties as Record<string, Record<string, unknown>> | undefined
  if (!properties || typeof properties !== 'object') return
  const required: string[] = Array.isArray(node.required) ? [...(node.required as string[])] : []
  for (const [name, prop] of Object.entries(properties)) {
    if (!prop || typeof prop !== 'object') continue
    if (prop.required === true) {
      if (!required.includes(name)) required.push(name)
      delete prop.required
    } else if (prop.required === false) {
      delete prop.required
    }
    if (prop.properties && typeof prop.properties === 'object') normalizeObject(prop)
    if (prop.items && typeof prop.items === 'object') {
      const items = prop.items as Record<string, unknown>
      if (items.properties && typeof items.properties === 'object') normalizeObject(items)
    }
  }
  if (required.length) node.required = required
  else delete node.required
}