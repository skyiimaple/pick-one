import { beforeEach, expect, it, vi } from 'vitest'
const taro = vi.hoisted(() => ({
  request: vi.fn(),
  getLocation: vi.fn(),
  getStorageSync: vi.fn(),
  setStorageSync: vi.fn(),
  removeStorageSync: vi.fn(),
  openLocation: vi.fn(),
  setClipboardData: vi.fn(),
}))
vi.mock('@tarojs/taro', () => ({ default: taro }))
import { storage, openMap, requestJson, currentLocation } from './platform'
beforeEach(() => vi.clearAllMocks())
it('preserves storage strings and handles absent values', () => {
  taro.getStorageSync.mockReturnValue('')
  expect(storage.getItem('x')).toBe(null)
  taro.getStorageSync.mockReturnValue('{"a":1}')
  expect(storage.getItem('x')).toBe('{"a":1}')
})
it('opens GCJ02 coordinates in native map', async () => {
  await openMap({ name: '餐馆', address: '路1号', location: '113.4,23.1' })
  expect(taro.openLocation).toHaveBeenCalledWith(
    expect.objectContaining({ latitude: 23.1, longitude: 113.4 }),
  )
})
it('invalid coordinates copy address instead', async () => {
  await openMap({ name: '餐馆', address: '路1号', location: '999,99' })
  expect(taro.openLocation).not.toHaveBeenCalled()
  expect(taro.setClipboardData).toHaveBeenCalled()
})
it('surfaces API errors', async () => {
  taro.request.mockResolvedValue({
    statusCode: 400,
    data: { success: false, code: 400, message: '地址不对', data: null },
  })
  await expect(requestJson('/api/places', {})).rejects.toThrow('地址不对')
})
it('rejects invalid success payload', async () => {
  taro.request.mockResolvedValue({ statusCode: 200, data: '<html>' })
  await expect(requestJson('/api/status')).rejects.toThrow('服务返回格式不正确')
})
it('reports network failures', async () => {
  taro.request.mockRejectedValue(new Error('fail'))
  await expect(requestJson('/api/status')).rejects.toThrow('网络不通')
})

it('unwraps successful responses', async () => {
  taro.request.mockResolvedValue({
    statusCode: 200,
    data: {
      success: true,
      code: 200,
      message: '操作成功！',
      msgType: 'text',
      data: { demo: true },
      timestamp: '2026-10-24 01:01:03',
    },
  })
  await expect(requestJson('/api/v1/eat-what/status')).resolves.toEqual({ demo: true })
})

it('gets GCJ02 current coordinates', async () => {
  taro.getLocation.mockResolvedValue({ longitude: 113.4, latitude: 23.1 })
  await expect(currentLocation()).resolves.toEqual({ longitude: 113.4, latitude: 23.1 })
  expect(taro.getLocation).toHaveBeenCalledWith({ type: 'gcj02' })
})
it('explains denied location without changing address', async () => {
  taro.getLocation.mockRejectedValue({ errMsg: 'getLocation:fail auth deny' })
  await expect(currentLocation()).rejects.toThrow('定位授权')
})
