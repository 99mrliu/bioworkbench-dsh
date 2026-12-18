// v0.2 工具可用性状态模型与名称映射。状态为相互独立字段，而非单一枚举。
import type { CatalogTool } from './catalog.js'

export interface AvailabilityState {
  catalogued: boolean          // 已收录进目录
  backendMatched: boolean      // 后端存在对应工具
  verified: boolean            // 已通过真实调用验证
  requiresCredentials: boolean // 需要认证
  requiresDependencies: boolean// 缺少运行依赖
  unavailable: boolean         // 当前后端无法使用
  unknown: boolean             // 无法可靠确定
}

export type AvailabilityLabel = 'verified' | 'available' | 'requires-credentials' | 'requires-dependencies' | 'unavailable' | 'catalogued-only' | 'unknown'

export const AVAILABILITY_LABELS: Record<AvailabilityLabel, { zh: string; en: string }> = {
  verified: { zh: '已验证', en: 'Verified' },
  available: { zh: '后端可用', en: 'Backend-available' },
  'requires-credentials': { zh: '需要密钥', en: 'Requires credentials' },
  'requires-dependencies': { zh: '缺少依赖', en: 'Requires dependencies' },
  unavailable: { zh: '后端不可用', en: 'Unavailable' },
  'catalogued-only': { zh: '仅收录', en: 'Catalogued only' },
  unknown: { zh: '未知', en: 'Unknown' },
}

export function resolveAvailability(tool: CatalogTool, opts: { backendMatched: boolean; verified: boolean; missingDeps?: boolean }): AvailabilityState {
  return {
    catalogued: true,
    backendMatched: opts.backendMatched,
    verified: opts.verified,
    requiresCredentials: tool.gated,
    requiresDependencies: opts.missingDeps ?? false,
    unavailable: !opts.backendMatched,
    unknown: false,
  }
}

export function availabilityLabel(state: AvailabilityState): AvailabilityLabel {
  if (state.verified) return 'verified'
  if (state.requiresCredentials) return 'requires-credentials'
  if (state.requiresDependencies) return 'requires-dependencies'
  if (state.backendMatched) return 'available'
  if (state.unavailable) return 'unavailable'
  return 'unknown'
}

/** 工具能否被 Agent 安全选用（加载前检查）：后端可用且不缺依赖；需密钥的允许但标注。 */
export function isSelectable(state: AvailabilityState): boolean {
  return state.backendMatched && !state.requiresDependencies
}

/** 名称映射：原始名 ↔ 运行时名（超长名被上游缩短）。 */
export interface NameMapping {
  originalName: string   // 源码目录原始名
  runtimeName: string    // 后端实际名（可能为缩短名）
  shortened: boolean
}

export const MAX_TOOL_NAME_LENGTH = 64

export function buildNameMapping(originalName: string, backendNames: Set<string>): NameMapping {
  if (backendNames.has(originalName)) return { originalName, runtimeName: originalName, shortened: false }
  // 上游超长名缩短：后端名是原始名的前缀（截断到 64）
  if (originalName.length > MAX_TOOL_NAME_LENGTH) {
    const trunc = originalName.slice(0, MAX_TOOL_NAME_LENGTH)
    if (backendNames.has(trunc)) return { originalName, runtimeName: trunc, shortened: true }
  }
  // 反向：后端缩短名是某原始名的前缀
  for (const name of backendNames) {
    if (name.length === MAX_TOOL_NAME_LENGTH && originalName.startsWith(name)) {
      return { originalName, runtimeName: name, shortened: true }
    }
  }
  return { originalName, runtimeName: originalName, shortened: false }
}
