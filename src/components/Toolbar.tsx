import { Layers, AlertTriangle, Eye, EyeOff, BarChart3, RefreshCw, Camera } from 'lucide-react'
import { usePipelineStore } from '@/store/usePipelineStore'

interface ToolbarProps {
  onShowStatistics: () => void
  onRefresh: () => void
  onToggleAR: () => void
}

export function Toolbar({ onShowStatistics, onRefresh, onToggleAR }: ToolbarProps) {
  const { highlightExpired, undergroundMode, setHighlightExpired, setUndergroundMode } = usePipelineStore()

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
      <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/90 backdrop-blur-md shadow-lg border border-white/50">
        <button
          onClick={() => setHighlightExpired(!highlightExpired)}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all duration-200 min-w-[60px] ${
            highlightExpired 
              ? 'bg-red-50 text-red-600' 
              : 'text-gray-600 hover:bg-gray-100'
          }`}
          title={highlightExpired ? '关闭过期高亮' : '开启过期高亮'}
        >
          {highlightExpired ? <AlertTriangle size={22} /> : <AlertTriangle size={22} />}
          <span className="text-xs font-medium">过期预警</span>
        </button>

        <div className="w-px h-8 bg-gray-200" />

        <button
          onClick={() => setUndergroundMode(!undergroundMode)}
          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all duration-200 min-w-[60px] ${
            undergroundMode 
              ? 'bg-blue-50 text-blue-600' 
              : 'text-gray-600 hover:bg-gray-100'
          }`}
          title={undergroundMode ? '退出地下模式' : '进入地下模式'}
        >
          {undergroundMode ? <Eye size={22} /> : <EyeOff size={22} />}
          <span className="text-xs font-medium">地下视角</span>
        </button>

        <div className="w-px h-8 bg-gray-200" />

        <button
          onClick={onShowStatistics}
          className="flex flex-col items-center gap-1 p-2 rounded-xl transition-all duration-200 min-w-[60px] text-gray-600 hover:bg-gray-100"
          title="查看统计"
        >
          <BarChart3 size={22} />
          <span className="text-xs font-medium">统计</span>
        </button>

        <div className="w-px h-8 bg-gray-200" />

        <button
          onClick={onRefresh}
          className="flex flex-col items-center gap-1 p-2 rounded-xl transition-all duration-200 min-w-[60px] text-gray-600 hover:bg-gray-100"
          title="刷新数据"
        >
          <RefreshCw size={22} />
          <span className="text-xs font-medium">刷新</span>
        </button>

        <div className="w-px h-8 bg-gray-200" />

        <button
          onClick={onToggleAR}
          className="flex flex-col items-center gap-1 p-2 rounded-xl transition-all duration-200 min-w-[60px] text-gray-600 hover:bg-gray-100"
          title="AR 透视模式"
        >
          <Camera size={22} />
          <span className="text-xs font-medium">AR 透视</span>
        </button>

        <div className="w-px h-8 bg-gray-200" />

        <button
          className="flex flex-col items-center gap-1 p-2 rounded-xl transition-all duration-200 min-w-[60px] text-gray-600 hover:bg-gray-100"
          title="图层管理"
        >
          <Layers size={22} />
          <span className="text-xs font-medium">图层</span>
        </button>
      </div>
    </div>
  )
}
