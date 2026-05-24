import { create } from 'zustand'
import type { Pipeline, PipelineStatistics } from '../../shared/types'

interface PipelineState {
  pipelines: Pipeline[]
  selectedPipeline: Pipeline | null
  statistics: PipelineStatistics | null
  highlightExpired: boolean
  undergroundMode: boolean
  loading: boolean
  error: string | null
  
  setPipelines: (pipelines: Pipeline[]) => void
  setSelectedPipeline: (pipeline: Pipeline | null) => void
  setStatistics: (stats: PipelineStatistics) => void
  setHighlightExpired: (value: boolean) => void
  setUndergroundMode: (value: boolean) => void
  setLoading: (value: boolean) => void
  setError: (error: string | null) => void
}

export const usePipelineStore = create<PipelineState>((set) => ({
  pipelines: [],
  selectedPipeline: null,
  statistics: null,
  highlightExpired: true,
  undergroundMode: false,
  loading: false,
  error: null,

  setPipelines: (pipelines) => set({ pipelines }),
  setSelectedPipeline: (pipeline) => set({ selectedPipeline: pipeline }),
  setStatistics: (stats) => set({ statistics: stats }),
  setHighlightExpired: (value) => set({ highlightExpired: value }),
  setUndergroundMode: (value) => set({ undergroundMode: value }),
  setLoading: (value) => set({ loading: value }),
  setError: (error) => set({ error }),
}))
