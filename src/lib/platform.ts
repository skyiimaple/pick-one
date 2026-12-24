import Taro from '@tarojs/taro'
import type { Restaurant } from '../shared/types'

interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
}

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

function isEnvelope<T>(value: unknown): value is ApiEnvelope<T> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'success' in value &&
    typeof (value as { success: unknown }).success === 'boolean' &&
    'data' in value
  )
}

export async function requestJson<T>(path: string, body?: unknown): Promise<T> {
  const base =
    typeof API_BASE_URL === 'string' ? API_BASE_URL.replace(/\/$/, '') : 'https://api.vorkweb.cn'
  const url = `${base}/${path.replace(/^\/+/, '')}`
  let response: Taro.request.SuccessCallbackResult<unknown>
  try {
    response = await Taro.request({
      url,
      method: body === undefined ? 'GET' : 'POST',
      data: body as Record<string, unknown> | undefined,
      header: {
        Accept: 'application/json',
        'content-type': 'application/json',
      },
      timeout: 60000,
    })
  } catch {
    throw new ApiError('网络不通，请检查服务地址和微信合法域名配置')
  }

  let payload: unknown = response.data
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload)
    } catch {
      throw new ApiError('服务返回格式不正确')
    }
  }

  if (!isEnvelope<T>(payload)) {
    throw new ApiError('服务返回格式不正确')
  }

  if (response.statusCode < 200 || response.statusCode >= 300 || !payload.success) {
    throw new ApiError(payload.message || '请求失败')
  }

  return payload.data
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
