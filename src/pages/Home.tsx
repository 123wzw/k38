import { useState, useEffect } from 'react'
import { useQuery } from '@apollo/client'
import { CesiumMap } from '@/components/CesiumMap'
import { Toolbar } from '@/components/Toolbar'
import { PipelineDetailPanel } from '@/components/PipelineDetailPanel'
import { StatisticsPanel } from '@/components/StatisticsPanel'
import { ARView } from '@/components/ARView'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { usePipelineStore } from '@/store/usePipelineStore'
import { GET_PIPELINES, GET_PIPELINE_STATISTICS } from '@/graphql/queries'
import type { Pipeline } from '../../shared/types'

export default function Home() {
  const [showStatistics, setShowStatistics] = useState(false)
  const [showARView, setShowARView] = useState(false)
  const { setPipelines, setStatistics, setLoading, setError, loading, error } = usePipelineStore()

  const { data: pipelinesData, loading: pipelinesLoading, refetch: refetchPipelines } = useQuery(GET_PIPELINES, {
    fetchPolicy: 'network-only',
  })

  const { data: statsData, loading: statsLoading, refetch: refetchStats } = useQuery(GET_PIPELINE_STATISTICS, {
    fetchPolicy: 'network-only',
  })

  useEffect(() => {
    setLoading(pipelinesLoading || statsLoading)
  }, [pipelinesLoading, statsLoading, setLoading])

  useEffect(() => {
    if (pipelinesData?.pipelines) {
      setPipelines(pipelinesData.pipelines as Pipeline[])
    }
  }, [pipelinesData, setPipelines])

  useEffect(() => {
    if (statsData?.pipelineStatistics) {
      setStatistics(statsData.pipelineStatistics)
    }
  }, [statsData, setStatistics])

  const handleRefresh = async () => {
    await Promise.all([
      refetchPipelines(),
      refetchStats(),
    ])
  }

  const handlePipelineClick = (_pipeline: Pipeline) => {
    // 可以在这里添加额外的点击处理逻辑
  }

  return (
    <div className="relative w-full h-screen overflow-hidden bg-gray-900">
      <div className="absolute top-0 left-0 right-0 z-10 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/90 backdrop-blur-md shadow-lg">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm">管</span>
            </div>
            <div>
              <h1 className="text-sm font-bold text-gray-800">地下管线巡检</h1>
              <p className="text-xs text-gray-500">智能预警系统</p>
            </div>
          </div>

          {loading && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/90 backdrop-blur-md">
              <LoadingSpinner size="sm" />
              <span className="text-xs text-gray-600">加载中...</span>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="absolute top-20 left-4 right-4 z-20">
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        </div>
      )}

      <CesiumMap onPipelineClick={handlePipelineClick} />

      <PipelineDetailPanel />

      <Toolbar
        onShowStatistics={() => setShowStatistics(true)}
        onRefresh={handleRefresh}
        onToggleAR={() => setShowARView(true)}
      />

      {showStatistics && (
        <StatisticsPanel onClose={() => setShowStatistics(false)} />
      )}

      {showARView && (
        <ARView onClose={() => setShowARView(false)} />
      )}

      <div className="absolute bottom-24 left-4 z-10">
        <div className="p-3 rounded-xl bg-white/90 backdrop-blur-md shadow-lg">
          <div className="text-xs font-medium text-gray-700 mb-2">图例</div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="w-4 h-1 rounded bg-red-500" />
              <span className="text-xs text-gray-600">已过期（20年以上）</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-1 rounded bg-orange-500" />
              <span className="text-xs text-gray-600">即将过期（15-20年）</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-1 rounded bg-blue-500" />
              <span className="text-xs text-gray-600">正常（15年以内）</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
