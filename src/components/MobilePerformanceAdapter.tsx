import { useEffect, useState } from 'react'
import { AlertTriangle, Zap, Battery, Gauge } from 'lucide-react'

interface PerformanceSettings {
  resolutionScale: number
  maxVisiblePipelines: number
  enableShadows: boolean
  enableAtmosphere: boolean
  enableAntialias: boolean
  tileCacheSize: number
  lodBias: number
}

const PERFORMANCE_PRESETS: Record<string, PerformanceSettings> = {
  high: {
    resolutionScale: 1.0,
    maxVisiblePipelines: 100,
    enableShadows: true,
    enableAtmosphere: true,
    enableAntialias: true,
    tileCacheSize: 100,
    lodBias: 0,
  },
  medium: {
    resolutionScale: 0.9,
    maxVisiblePipelines: 50,
    enableShadows: false,
    enableAtmosphere: true,
    enableAntialias: true,
    tileCacheSize: 50,
    lodBias: 1,
  },
  low: {
    resolutionScale: 0.7,
    maxVisiblePipelines: 25,
    enableShadows: false,
    enableAtmosphere: false,
    enableAntialias: false,
    tileCacheSize: 20,
    lodBias: 2,
  },
  power_saver: {
    resolutionScale: 0.6,
    maxVisiblePipelines: 15,
    enableShadows: false,
    enableAtmosphere: false,
    enableAntialias: false,
    tileCacheSize: 10,
    lodBias: 3,
  },
}

function detectDevicePerformance(): 'high' | 'medium' | 'low' {
  if (typeof navigator === 'undefined') return 'medium'

  const cores = navigator.hardwareConcurrency || 4
  const memory = (navigator as any).deviceMemory || 4
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)

  if (isMobile) {
    if (cores >= 8 && memory >= 8) return 'medium'
    if (cores >= 4 && memory >= 4) return 'low'
    return 'low'
  }

  if (cores >= 12 && memory >= 16) return 'high'
  if (cores >= 6 && memory >= 8) return 'high'
  if (cores >= 4 && memory >= 4) return 'medium'
  return 'low'
}

interface MobilePerformanceAdapterProps {
  onSettingsChange?: (settings: PerformanceSettings) => void
  showIndicator?: boolean
}

export function MobilePerformanceAdapter({
  onSettingsChange,
  showIndicator = true,
}: MobilePerformanceAdapterProps) {
  const [performanceLevel, setPerformanceLevel] = useState<'high' | 'medium' | 'low' | 'power_saver'>(() => {
    return detectDevicePerformance()
  })
  const [isBatterySaver, setIsBatterySaver] = useState(false)
  const [showMenu, setShowMenu] = useState(false)

  useEffect(() => {
    const settings = PERFORMANCE_PRESETS[performanceLevel]
    onSettingsChange?.(settings)
  }, [performanceLevel, onSettingsChange])

  useEffect(() => {
    if ('getBattery' in navigator) {
      ;(navigator as any).getBattery?.().then((battery: any) => {
        const updateBatteryStatus = () => {
          const isLowBattery = battery.level <= 0.2 && !battery.charging
          if (isLowBattery && !isBatterySaver) {
            setIsBatterySaver(true)
            setPerformanceLevel('power_saver')
          }
        }
        updateBatteryStatus()
        battery.addEventListener('levelchange', updateBatteryStatus)
        battery.addEventListener('chargingchange', updateBatteryStatus)
        return () => {
          battery.removeEventListener('levelchange', updateBatteryStatus)
          battery.removeEventListener('chargingchange', updateBatteryStatus)
        }
      })
    }
  }, [isBatterySaver])

  if (!showIndicator) return null

  const levelIcons = {
    high: <Zap size={14} className="text-green-500" />,
    medium: <Gauge size={14} className="text-yellow-500" />,
    low: <Battery size={14} className="text-orange-500" />,
    power_saver: <Battery size={14} className="text-red-500" />,
  }

  const levelLabels = {
    high: '高性能',
    medium: '平衡',
    low: '省电',
    power_saver: '超省电',
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/80 backdrop-blur-sm hover:bg-white/90 transition-colors"
      >
        {levelIcons[performanceLevel]}
        <span className="text-xs font-medium text-gray-700">{levelLabels[performanceLevel]}</span>
      </button>

      {showMenu && (
        <div className="absolute bottom-full mb-2 left-0 p-2 rounded-xl bg-white/95 backdrop-blur-md shadow-lg border border-gray-100 min-w-[160px]">
          <div className="text-xs font-semibold text-gray-600 mb-2 px-2">性能模式</div>
          {(['high', 'medium', 'low', 'power_saver'] as const).map((level) => (
            <button
              key={level}
              onClick={() => {
                setPerformanceLevel(level)
                setIsBatterySaver(level === 'power_saver')
                setShowMenu(false)
              }}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
                performanceLevel === level
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {levelIcons[level]}
              {levelLabels[level]}
            </button>
          ))}

          {isBatterySaver && (
            <div className="mt-2 pt-2 border-t border-gray-100">
              <div className="flex items-center gap-1.5 px-2 py-1 text-xs text-orange-600 bg-orange-50 rounded-lg">
                <AlertTriangle size={12} />
                低电量模式已激活
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default MobilePerformanceAdapter
