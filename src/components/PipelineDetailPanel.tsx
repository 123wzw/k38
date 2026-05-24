import { X, Circle, Ruler, Calendar, Package, Clock, AlertTriangle } from 'lucide-react'
import { usePipelineStore } from '@/store/usePipelineStore'
import type { PipelineStatus } from '../../shared/types'

const statusConfig: Record<PipelineStatus, { label: string; color: string; bgColor: string }> = {
  NORMAL: { label: '正常', color: 'text-green-600', bgColor: 'bg-green-100' },
  WARNING: { label: '即将过期', color: 'text-orange-600', bgColor: 'bg-orange-100' },
  EXPIRED: { label: '已过期', color: 'text-red-600', bgColor: 'bg-red-100' },
}

export function PipelineDetailPanel() {
  const { selectedPipeline, setSelectedPipeline } = usePipelineStore()

  if (!selectedPipeline) return null

  const status = statusConfig[selectedPipeline.status]

  return (
    <div className="absolute top-4 left-4 right-4 z-10 md:left-auto md:right-4 md:w-80">
      <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-white/60 overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-lg font-bold text-gray-800 mb-1">
                {selectedPipeline.name}
              </h3>
              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${status.bgColor} ${status.color}`}>
                {selectedPipeline.status === 'EXPIRED' && <AlertTriangle size={12} />}
                {status.label}
              </div>
            </div>
            <button
              onClick={() => setSelectedPipeline(null)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-blue-50">
              <div className="flex items-center gap-2 text-blue-600 mb-1">
                <Circle size={14} />
                <span className="text-xs font-medium">管径</span>
              </div>
              <div className="text-xl font-bold text-blue-700">
                {selectedPipeline.diameter}
                <span className="text-sm font-normal ml-1">mm</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-purple-50">
              <div className="flex items-center gap-2 text-purple-600 mb-1">
                <Ruler size={14} />
                <span className="text-xs font-medium">长度</span>
              </div>
              <div className="text-xl font-bold text-purple-700">
                {selectedPipeline.length}
                <span className="text-sm font-normal ml-1">m</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white shadow-sm">
                  <Package size={16} className="text-gray-600" />
                </div>
                <div>
                  <div className="text-xs text-gray-500">材质</div>
                  <div className="font-semibold text-gray-800">{selectedPipeline.material}</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white shadow-sm">
                  <Calendar size={16} className="text-gray-600" />
                </div>
                <div>
                  <div className="text-xs text-gray-500">铺设年份</div>
                  <div className="font-semibold text-gray-800">{selectedPipeline.laidYear}年</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white shadow-sm">
                  <Clock size={16} className="text-gray-600" />
                </div>
                <div>
                  <div className="text-xs text-gray-500">使用年限</div>
                  <div className={`font-semibold ${
                    selectedPipeline.age >= 20 ? 'text-red-600' : 
                    selectedPipeline.age >= 15 ? 'text-orange-600' : 'text-gray-800'
                  }`}>
                    {selectedPipeline.age}年
                  </div>
                </div>
              </div>
            </div>
          </div>

          {selectedPipeline.status === 'EXPIRED' && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-100">
              <div className="flex items-start gap-2">
                <AlertTriangle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-red-700">预警提示</div>
                  <div className="text-xs text-red-600 mt-0.5">
                    该管线已超过20年使用寿命，建议尽快安排检修或更换
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50/50">
          <div className="text-xs text-gray-500">
            管线ID: <code className="text-gray-700">{selectedPipeline.id.slice(0, 8)}...</code>
          </div>
        </div>
      </div>
    </div>
  )
}
