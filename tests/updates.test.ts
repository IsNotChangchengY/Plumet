import { describe, expect, it } from 'vitest'
import { compareVersions, isNewerVersion } from '../src/core/updates'

describe('版本比较', () => {
  it('按数字段比较而不是按字符串', () => {
    expect(compareVersions('1.0.10', '1.0.9')).toBe(1)
    expect(compareVersions('1.0.0', '1.0.10')).toBe(-1)
    expect(compareVersions('2.0.0', '10.0.0')).toBe(-1)
  })

  it('缺失的段按 0 补齐', () => {
    expect(compareVersions('1.2', '1.2.0')).toBe(0)
    expect(compareVersions('1.2.1', '1.2')).toBe(1)
    expect(isNewerVersion('1.2', '1.2.0')).toBe(false)
  })

  it('忽略 v 前缀与预发布后缀', () => {
    expect(compareVersions('v1.1.0', '1.0.9')).toBe(1)
    expect(compareVersions('1.1.0-beta.1', '1.1.0')).toBe(0)
    expect(isNewerVersion('v1.0.1', '1.0.0')).toBe(true)
  })

  it('非法版本不抛错且视为相同', () => {
    expect(compareVersions('', '1.0.0')).toBe(0)
    expect(compareVersions('abc', '1.0.0')).toBe(0)
    expect(compareVersions('1..0', '1.0')).toBe(0)
    expect(isNewerVersion('1.0.0.0.0', '1.0.0')).toBe(false)
  })
})