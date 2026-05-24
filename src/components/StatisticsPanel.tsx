import { X, BarChart3, Circle, AlertTriangle, CheckCircle, Clock } from 'lucide-react'
import { usePipelineStore } from '@/store/usePipelineStore'

interface StatisticsPanelProps {
  onClose: () => void
}

export function StatisticsPanel({ onClose }: StatisticsPanelProps) {
  const { statistics } = usePipelineStore()

  if (!statistics) return null

  const expiredPercent = (statistics.expired / statistics.total) * 100
  const warningPercent = (statistics.warning / statistics.total) * 100
  const normalPercent = (statistics.normal / statistics.total) * 100

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="w-full max-w-md mx-4 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-white/60 overflow-hidden max-h-[80vh] flex flex-col">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 size={20} className="text-blue-600" />
            <h3 className="text-lg font-bold text-gray-800">管线统计</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <div className="text-sm opacity-80 mb-1">管线总数</div>
            <div className="text-3xl font-bold">{statistics.total}</div>
            <div className="text-xs opacity-60 mt-1">条地下管线</div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-gray-100 shadow-sm">
            <div className="text-sm font-medium text-gray-700 mb-4">状态分布</div>
            <div className="flex items-end gap-4 h-32">
              <div className="flex-1 flex flex-col items-center">
                <div 
                  className="w-full bg-red-500 rounded-t-lg transition-all duration-500"
                  style={{ height: `${Math.max(expiredPercent, 10)}%` }}
                />
                <div className="mt-2 text-center">
                  <div className="text-lg font-bold text-red-600">{statistics.expired}</div>
                  <div className="text-xs text-gray-500">已过期</div>
                </div>
              </div>
              <div className="flex-1 flex flex-col items-center">
                <div 
                  className="w-full bg-orange-500 rounded-t-lg transition-all duration-500"
                  style={{ height: `${Math.max(warningPercent, 10)}%` }}
                />
                <div className="mt-2 text-center">
                  <div className="text-lg font-bold text-orange-600">{statistics.warning}</div>
                  <div className="text-xs text-gray-500">即将过期</div>
                </div>
              </div>
              <div className="flex-1 flex flex-col items-center">
                <div 
                  className="w-full bg-green-500 rounded-t-lg transition-all duration-500"
                  style={{ height: `${Math.max(normalPercent, 10)}%` }}
                />
                <div className="mt-2 text-center">
                  <div className="text-lg font-bold text-green-600">{statistics.normal}</div>
                  <div className="text-xs text-gray-500">正常</div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-red-50 border border-red-100">
              <AlertTriangle size={20} className="text-red-500" />
              <div className="flex-1">
                <div className="text-sm font-medium text-red-700">已过期管线</div>
                <div className="text-xs text-red-500">铺设时间超过20年</div>
              </div>
              <div className="text-xl font-bold text-red-600">{statistics.expired}</div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-orange-50 border border-orange-100">
              <Clock size={20} className="text-orange-500" />
              <div className="flex-1">
                <div className="text-sm font-medium text-orange-700">即将过期管线</div>
                <div className="text-xs text-orange-500">铺设时间15-20年</div>
              </div>
              <div className="text-xl font-bold text-orange-600">{statistics.warning}</div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-green-50 border border-green-100">
              <CheckCircle size={20} className="text-green-500" />
              <div className="flex-1">
                <div className="text-sm font-medium text-green-700">正常管线</div>
                <div className="text-xs text-green-500">铺设时间少于15年</div>
              </div>
              <div className="text-xl font-bold text-green-600">{statistics.normal}</div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50">
            <div className="text-sm font-medium text-gray-700 mb-3">材质分布</div>
            <div className="space-y-2">
              {statistics.byMaterial.map((item, index) => (
                <div key={index} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                    <Circle size={14} className="text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-700">{item.material}</span>
                      <span className="text-xs text-gray-500">{item.count}条</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-500 rounded-full transition-all duration-500"
                        style={{ width: `${(item.count / statistics.total) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
