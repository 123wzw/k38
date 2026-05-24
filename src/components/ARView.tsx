import { useEffect, useRef, useState, useCallback } from 'react'
import { Camera, X, Compass, MapPin, RotateCw, AlertTriangle, Crosshair, ChevronUp, ChevronDown } from 'lucide-react'
import { usePipelineStore } from '@/store/usePipelineStore'
import type { Pipeline } from '../../shared/types'

interface DeviceOrientation {
  alpha: number | null
  beta: number | null
  gamma: number | null
}

interface Geolocation {
  latitude: number
  longitude: number
  accuracy: number
  altitude: number | null
}

export function ARView({ onClose }: { onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number>(0)
  
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [orientation, setOrientation] = useState<DeviceOrientation>({ alpha: null, beta: null, gamma: null })
  const [geolocation, setGeolocation] = useState<Geolocation | null>(null)
  const [geoAccuracy, setGeoAccuracy] = useState<number>(0)
  const [isARMode, setIsARMode] = useState(false)
  const [pipelineOpacity, setPipelineOpacity] = useState(0.8)
  const [showControls, setShowControls] = useState(true)
  
  const { pipelines, highlightExpired } = usePipelineStore()

  const getPipelineColor = useCallback((pipeline: Pipeline) => {
    if (highlightExpired && pipeline.status === 'EXPIRED') {
      return 'rgba(255, 77, 79, 0.9)'
    }
    if (highlightExpired && pipeline.status === 'WARNING') {
      return 'rgba(250, 173, 20, 0.8)'
    }
    return `rgba(22, 93, 255, ${pipelineOpacity})`
  }, [highlightExpired, pipelineOpacity])

  const projectToScreen = useCallback((
    pipelineCoords: number[],
    deviceLat: number,
    deviceLon: number,
    deviceAlt: number,
    bearing: number,
    pitch: number,
    canvasWidth: number,
    canvasHeight: number
  ): { x: number; y: number; visible: boolean }[] => {
    const projectedPoints: { x: number; y: number; visible: boolean }[] = []
    
    const fov = Math.PI / 3
    const aspectRatio = canvasWidth / canvasHeight
    const nearPlane = 1
    const farPlane = 500

    for (let i = 0; i < pipelineCoords.length; i += 3) {
      const pipLat = pipelineCoords[i + 1]
      const pipLon = pipelineCoords[i]
      const pipAlt = pipelineCoords[i + 2]

      const dLat = (pipLat - deviceLat) * 111320
      const dLon = (pipLon - deviceLon) * 111320 * Math.cos(deviceLat * Math.PI / 180)
      const dAlt = pipAlt - (deviceAlt || 0)

      const distance = Math.sqrt(dLat * dLat + dLon * dLon + dAlt * dAlt)
      
      if (distance < nearPlane || distance > farPlane) {
        projectedPoints.push({ x: 0, y: 0, visible: false })
        continue
      }

      const bearingToPoint = Math.atan2(dLon, dLat)
      let relativeBearing = bearingToPoint - bearing
      while (relativeBearing > Math.PI) relativeBearing -= 2 * Math.PI
      while (relativeBearing < -Math.PI) relativeBearing += 2 * Math.PI

      const horizontalAngle = relativeBearing
      const verticalAngle = Math.atan2(dAlt, Math.sqrt(dLat * dLat + dLon * dLon)) - pitch

      const screenX = canvasWidth / 2 - (horizontalAngle / (fov * aspectRatio)) * canvasWidth
      const screenY = canvasHeight / 2 - (verticalAngle / fov) * canvasHeight

      const visible = 
        screenX >= -100 && screenX <= canvasWidth + 100 &&
        screenY >= -100 && screenY <= canvasHeight + 100 &&
        Math.abs(horizontalAngle) < Math.PI / 2

      projectedPoints.push({ x: screenX, y: screenY, visible })
    }

    return projectedPoints
  }, [])

  const renderPipelines = useCallback(() => {
    if (!canvasRef.current || !videoRef.current || !geolocation) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = videoRef.current.videoWidth || window.innerWidth
    canvas.height = videoRef.current.videoHeight || window.innerHeight

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    if (!isARMode) return

    const bearing = orientation.alpha !== null ? (orientation.alpha * Math.PI / 180) : 0
    const pitch = orientation.beta !== null ? ((orientation.beta - 45) * Math.PI / 180) : 0

    pipelines.forEach((pipeline) => {
      const projected = projectToScreen(
        pipeline.coordinates,
        geolocation.latitude,
        geolocation.longitude,
        geolocation.altitude || 0,
        bearing,
        pitch,
        canvas.width,
        canvas.height
      )

      const visiblePoints = projected.filter(p => p.visible)
      if (visiblePoints.length < 2) return

      ctx.beginPath()
      ctx.strokeStyle = getPipelineColor(pipeline)
      ctx.lineWidth = Math.max(pipeline.diameter / 50, 3)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      let started = false
      for (let i = 0; i < projected.length; i++) {
        if (projected[i].visible) {
          if (!started) {
            ctx.moveTo(projected[i].x, projected[i].y)
            started = true
          } else {
            ctx.lineTo(projected[i].x, projected[i].y)
          }
        }
      }
      ctx.stroke()

      if (pipeline.status === 'EXPIRED' && highlightExpired) {
        ctx.shadowColor = 'rgba(255, 77, 79, 0.5)'
        ctx.shadowBlur = 10
        ctx.stroke()
        ctx.shadowBlur = 0
      }
    })

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(canvas.width / 2 - 20, canvas.height / 2)
    ctx.lineTo(canvas.width / 2 + 20, canvas.height / 2)
    ctx.moveTo(canvas.width / 2, canvas.height / 2 - 20)
    ctx.lineTo(canvas.width / 2, canvas.height / 2 + 20)
    ctx.stroke()
  }, [geolocation, orientation, pipelines, isARMode, projectToScreen, getPipelineColor, highlightExpired])

  const startCamera = useCallback(async () => {
    try {
      setCameraError(null)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      })

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setIsCameraActive(true)
      }
    } catch (error) {
      console.error('Camera error:', error)
      setCameraError('无法访问摄像头，请确保已授予权限')
    }
  }, [])

  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach(track => track.stop())
      videoRef.current.srcObject = null
      setIsCameraActive(false)
    }
  }, [])

  const handleOrientation = useCallback((event: DeviceOrientationEvent) => {
    setOrientation({
      alpha: event.alpha,
      beta: event.beta,
      gamma: event.gamma,
    })
  }, [])

  const handleGeolocation = useCallback((position: GeolocationPosition) => {
    setGeolocation({
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      altitude: position.coords.altitude,
    })
    setGeoAccuracy(position.coords.accuracy)
  }, [])

  const handleGeolocationError = useCallback((error: GeolocationPositionError) => {
    console.error('Geolocation error:', error)
    setGeolocation({
      latitude: 39.908,
      longitude: 116.397,
      accuracy: 100,
      altitude: 50,
    })
  }, [])

  useEffect(() => {
    startCamera()

    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', handleOrientation)
    }

    const geoOptions = {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 5000,
    }

    const geoWatcher = navigator.geolocation.watchPosition(
      handleGeolocation,
      handleGeolocationError,
      geoOptions
    )

    return () => {
      stopCamera()
      window.removeEventListener('deviceorientation', handleOrientation)
      navigator.geolocation.clearWatch(geoWatcher)
      cancelAnimationFrame(animationRef.current)
    }
  }, [startCamera, stopCamera, handleOrientation, handleGeolocation, handleGeolocationError])

  useEffect(() => {
    const animate = () => {
      renderPipelines()
      animationRef.current = requestAnimationFrame(animate)
    }
    animate()

    return () => {
      cancelAnimationFrame(animationRef.current)
    }
  }, [renderPipelines])

  const requestOrientationPermission = async () => {
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const permission = await (DeviceOrientationEvent as any).requestPermission()
        if (permission === 'granted') {
          window.addEventListener('deviceorientation', handleOrientation)
        }
      } catch (error) {
        console.error('Orientation permission error:', error)
      }
    }
  }

  const getAccuracyColor = () => {
    if (geoAccuracy < 10) return 'text-green-500'
    if (geoAccuracy < 30) return 'text-yellow-500'
    return 'text-red-500'
  }

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover"
        playsInline
        muted
      />

      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {!isARMode && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <div className="text-center px-8">
            <Camera size={64} className="mx-auto mb-4 text-white/60" />
            <h2 className="text-xl font-bold text-white mb-2">AR 透视模式</h2>
            <p className="text-sm text-white/70 mb-6">
              将摄像头对准路面，地下管线将叠加显示在实景上
            </p>
            <button
              onClick={() => {
                setIsARMode(true)
                requestOrientationPermission()
              }}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors"
            >
              开启 AR 模式
            </button>
          </div>
        </div>
      )}

      {cameraError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
          <div className="text-center px-8">
            <AlertTriangle size={48} className="mx-auto mb-4 text-red-500" />
            <p className="text-white mb-4">{cameraError}</p>
            <button
              onClick={startCamera}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg"
            >
              重试
            </button>
          </div>
        </div>
      )}

      <div className="absolute top-0 left-0 right-0 p-4">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/50 backdrop-blur-sm">
              <MapPin size={14} className={getAccuracyColor()} />
              <span className="text-xs text-white">
                精度: ±{geoAccuracy.toFixed(0)}m
              </span>
            </div>
            
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/50 backdrop-blur-sm">
              <Compass size={14} className="text-blue-400" />
              <span className="text-xs text-white">
                {orientation.alpha !== null ? `${orientation.alpha.toFixed(0)}°` : '—'}
              </span>
            </div>

            {geolocation && (
              <div className="text-xs text-white/60 px-2">
                {geolocation.latitude.toFixed(5)}, {geolocation.longitude.toFixed(5)}
              </div>
            )}
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-black/50 backdrop-blur-sm text-white hover:bg-black/70 transition-colors"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {isARMode && showControls && (
        <div className="absolute bottom-0 left-0 right-0">
          <button
            onClick={() => setShowControls(false)}
            className="absolute -top-6 left-1/2 -translate-x-1/2 px-4 py-1 rounded-t-lg bg-black/50 backdrop-blur-sm text-white/60 hover:text-white transition-colors"
          >
            <ChevronDown size={16} />
          </button>

          <div className="p-4 bg-gradient-to-t from-black/80 to-transparent">
            <div className="max-w-sm mx-auto space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-xs text-white/70 w-16">透明度</span>
                <input
                  type="range"
                  min="0.2"
                  max="1"
                  step="0.1"
                  value={pipelineOpacity}
                  onChange={(e) => setPipelineOpacity(parseFloat(e.target.value))}
                  className="flex-1 h-1.5 bg-white/20 rounded-full appearance-none cursor-pointer"
                />
                <span className="text-xs text-white w-10 text-right">
                  {(pipelineOpacity * 100).toFixed(0)}%
                </span>
              </div>

              <div className="flex items-center justify-center gap-4">
                <button
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 text-white text-sm hover:bg-white/20 transition-colors"
                >
                  <Crosshair size={16} />
                  校准
                </button>
                <button
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 text-white text-sm hover:bg-white/20 transition-colors"
                >
                  <RotateCw size={16} />
                  刷新定位
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isARMode && !showControls && (
        <button
          onClick={() => setShowControls(true)}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-black/50 backdrop-blur-sm text-white/60 hover:text-white transition-colors"
        >
          <ChevronUp size={16} />
        </button>
      )}

      {isARMode && (
        <div className="absolute left-4 bottom-20 space-y-1">
          <div className="flex items-center gap-2 px-2 py-1 rounded bg-black/50 text-xs">
            <div className="w-3 h-0.5 bg-red-500" />
            <span className="text-white/70">已过期</span>
          </div>
          <div className="flex items-center gap-2 px-2 py-1 rounded bg-black/50 text-xs">
            <div className="w-3 h-0.5 bg-orange-500" />
            <span className="text-white/70">即将过期</span>
          </div>
          <div className="flex items-center gap-2 px-2 py-1 rounded bg-black/50 text-xs">
            <div className="w-3 h-0.5 bg-blue-500" />
            <span className="text-white/70">正常</span>
          </div>
        </div>
      )}
    </div>
  )
}

export default ARView
