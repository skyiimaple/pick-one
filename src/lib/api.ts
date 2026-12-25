import { requestJson as request } from './platform'
export { ApiError } from './platform'
import type {
  Budget,
  DecideResponse,
  PlacesResponse,
  Restaurant,
  StatusResponse,
} from '../shared/types'
import { HOME_CONFIG_API_PATH, type HomeRemoteConfig } from './home-config'

export function fetchHomeConfig(): Promise<HomeRemoteConfig> {
  return request<HomeRemoteConfig>(HOME_CONFIG_API_PATH)
}

export function fetchStatus(): Promise<StatusResponse> {
  return request<StatusResponse>('/api/v1/eat-what/status')
}

export function fetchPlaces(input: {
  coordinates?: { longitude: number; latitude: number }
  address: string
  budgetMin: number | null
  budgetMax: number | null
}): Promise<PlacesResponse> {
  return request<PlacesResponse>('/api/v1/eat-what/places', input)
}

export function fetchDecide(input: {
  address: string
  budget: Budget
  places: Restaurant[]
  mood?: string
  date?: string
  avoidNames?: string[]
  taste?: string
  voter?: 'laya' | 'jev'
  discuss?: boolean
  vote?: boolean
  voterKey?: string
}): Promise<DecideResponse> {
  return request<DecideResponse>('/api/v1/eat-what/decide', input)
}
