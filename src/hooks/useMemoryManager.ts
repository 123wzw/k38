import { useEffect, useRef, useCallback, useState } from 'react'

interface MemoryInfo {
  usedJSHeapSize?: number
  totalJSHeapSize?: number
  jsHeapSizeLimit?: number
}

interface MemoryManagerOptions {
  memoryThresholdMB?: number
  onHighMemory?: () => void
  checkInterval?: number
}

export function useMemoryManager({
  memoryThresholdMB = 500,
  onHighMemory,
  checkInterval = 10000,
}: MemoryManagerOptions = {}) {
  const [memoryUsage, setMemoryUsage] = useState<MemoryInfo>({})
  const [isHighMemory, setIsHighMemory] = useState(false)
  const checkIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const getMemoryInfo = useCallback((): MemoryInfo | null => {
    if (typeof performance === 'undefined') return null
    const memory = (performance as any).memory
    if (!memory) return null
    return {
      usedJSHeapSize: memory.usedJSHeapSize,
      totalJSHeapSize: memory.totalJSHeapSize,
      jsHeapSizeLimit: memory.jsHeapSizeLimit,
    }
  }, [])

  const toMB = useCallback((bytes: number | undefined): number => {
    return bytes ? Math.round(bytes / (1024 * 1024)) : 0
  }, [])

  const checkMemory = useCallback(() => {
    const info = getMemoryInfo()
    if (!info) return

    setMemoryUsage(info)

    const usedMB = toMB(info.usedJSHeapSize)
    if (usedMB > memoryThresholdMB) {
      if (!isHighMemory) {
        setIsHighMemory(true)
        onHighMemory?.()
      }
    } else {
      setIsHighMemory(false)
    }
  }, [getMemoryInfo, toMB, memoryThresholdMB, isHighMemory, onHighMemory])

  const forceGC = useCallback(() => {
    if (typeof window !== 'undefined' && (window as any).gc) {
      ;(window as any).gc()
    }
  }, [])

  useEffect(() => {
    checkMemory()
    checkIntervalRef.current = setInterval(checkMemory, checkInterval)

    return () => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current)
      }
    }
  }, [checkMemory, checkInterval])

  return {
    memoryUsage,
    isHighMemory,
    usedMB: toMB(memoryUsage.usedJSHeapSize),
    totalMB: toMB(memoryUsage.totalJSHeapSize),
    limitMB: toMB(memoryUsage.jsHeapSizeLimit),
    forceGC,
  }
}

export default useMemoryManager
