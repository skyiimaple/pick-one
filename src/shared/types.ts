export type Restaurant = {
  id: string
  name: string
  address: string
  distance: number | null
  type: string
  cost: number | null
  rating: number | null
  location?: string | null
}

export type Budget = {
  min: number | null
  max: number | null
}

export type PlacesResponse = {
  source: 'amap' | 'demo'
  address: string
  resolvedAddress: string
  budget: Budget
  relaxed: boolean
  places: Restaurant[]
}

export type DeepseekResult =
  { source: 'live' | 'demo'; text: string } | { source: 'error'; error: string }

export type ProbabilityBar = {
  id: string
  name: string
  probability: number
}

export type LayaSuccess = {
  source: 'live' | 'demo'
  choice: string
  choiceName: string
  confidence: number
  probabilities: ProbabilityBar[]
}

export type LayaResult = LayaSuccess | { source: 'error'; error: string }

export type Voter = 'laya' | 'jev'

export type DecideResponse = {
  deepseek: DeepseekResult
  voter: Voter
  laya: LayaResult
}

export type ProviderMode = 'live' | 'demo'

export type StatusResponse = {
  demo: boolean
  providers: {
    amap: ProviderMode
    deepseek: ProviderMode
    laya: ProviderMode
    jev: ProviderMode
  }
}
