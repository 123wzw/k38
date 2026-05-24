export type PipelineStatus = 'NORMAL' | 'WARNING' | 'EXPIRED'

export interface Pipeline {
  id: string
  name: string
  diameter: number
  material: string
  laidYear: number
  length: number
  coordinates: number[]
  status: PipelineStatus
  age: number
}

export interface PipelineStatistics {
  total: number
  expired: number
  warning: number
  normal: number
  byMaterial: { material: string; count: number }[]
}
