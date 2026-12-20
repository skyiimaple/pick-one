import { ApiClientError, createApiClient } from '@telosia/vork-sdk/request'
import Taro from '@tarojs/taro'
import type { Restaurant } from '../shared/types'

export class ApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

export const storage = {
  getItem(key: string): string | null {
    try {
      const value: unknown = Taro.getStorageSync(key)
      return typeof value === 'string' && value ? value : null
    } catch {
      return null
    }
  },
  setItem(key: string, value: string) {
    try {
      Taro.setStorageSync(key, value)
    } catch {
      void Taro.showToast({ title: '本地存储失败，请检查空间', icon: 'none' })
    }
  },
  removeItem(key: string) {
    try {
      Taro.removeStorageSync(key)
    } catch {
      void Taro.showToast({ title: '清除存储失败，请重试', icon: 'none' })
    }
  },
}

function headerRecord(headers?: HeadersInit): Record<string, string> {
  const result: Record<string, string> = {}
  if (!headers) return result
  if (Array.isArray(headers)) {
    for (const [key, value] of headers) result[key] = value
    return result
  }
  if (typeof Headers !== 'undefined' && headers instanceof Headers) {
    headers.forEach((value, key) => {
      result[key] = value
    })
    return result
  }
  for (const [key, value] of Object.entries(headers)) result[key] = String(value)
  return result
}

async function taroFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const method = (init?.method ?? 'GET').toUpperCase()
  let data: unknown
  if (typeof init?.body === 'string' && init.body) {
    try {
      data = JSON.parse(init.body)
    } catch {
      data = init.body
    }
  }
  const response = await Taro.request({
    url: String(input),
    method: method as 'GET' | 'POST',
    data: data as Record<string, unknown> | undefined,
    header: headerRecord(init?.headers),
    timeout: 60000,
  })
  return {
    status: response.statusCode,
    ok: response.statusCode >= 200 && response.statusCode < 300,
    json: async () => response.data,
    body: null,
  } as Response
}

export async function requestJson<T>(path: string, body?: unknown): Promise<T> {
  const base =
    typeof API_BASE_URL === 'string' ? API_BASE_URL.replace(/\/$/, '') : 'https://api.vorkweb.cn'
  const client = createApiClient(base, taroFetch as typeof fetch)
  try {
    const envelope = await client.request<T>(path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!envelope) throw new ApiError('服务返回格式不正确')
    return envelope.data
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error instanceof ApiClientError) {
      if (error.message.includes('格式') || error.message.includes('JSON'))
        throw new ApiError('服务返回格式不正确')
      throw new ApiError(error.message || '请求失败')
    }
    throw new ApiError('网络不通，请检查服务地址和微信合法域名配置')
  }
}

export async function openMap(place: Pick<Restaurant, 'name' | 'address' | 'location'>) {
  const values = /^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/.test(place.location || '')
    ? place.location!.split(',').map(Number)
    : []
  const [longitude, latitude] = values
  try {
    if (
      Number.isFinite(longitude) &&
      Number.isFinite(latitude) &&
      Math.abs(longitude!) <= 180 &&
      Math.abs(latitude!) <= 90
    ) {
      await Taro.openLocation({
        latitude: latitude!,
        longitude: longitude!,
        name: place.name,
        address: place.address,
        scale: 16,
      })
    } else {
      await Taro.setClipboardData({ data: `${place.name} ${place.address}`.trim() })
    }
  } catch (error) {
    if (!String((error as { errMsg?: string }).errMsg || '').includes('cancel')) {
      void Taro.showToast({ title: '地图打开失败，请稍后重试', icon: 'none' })
    }
  }
}

export async function currentLocation(): Promise<{ longitude: number; latitude: number }> {
  try {
    const { longitude, latitude } = await Taro.getLocation({ type: 'gcj02' })
    if (
      !Number.isFinite(longitude) ||
      !Number.isFinite(latitude) ||
      Math.abs(longitude) > 180 ||
      Math.abs(latitude) > 90
    )
      throw new Error('invalid coordinates')
    return { longitude, latitude }
  } catch (error) {
    const message = String((error as { errMsg?: string })?.errMsg || '')
    if (/auth|deny|denied|authorize/i.test(message))
      throw new ApiError('未获得定位授权，可在右上角设置中开启，或手动填写地址')
    throw new ApiError('获取位置失败，请检查手机定位权限，或手动填写地址')
  }
}
