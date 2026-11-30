import { ext } from '../core/webext'

export function extensionVersion(): string {
  try {
    const version = ext()?.runtime.getManifest().version
    if (version) return version
  } catch {
    // 非扩展环境（例如预览页）里取不到，回退到占位
  }
  return '0.0.0'
}
