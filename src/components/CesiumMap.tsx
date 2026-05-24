import { useEffect, useRef, useCallback, useState } from 'react'
import * as Cesium from 'cesium'
import { usePipelineStore } from '@/store/usePipelineStore'
import type { Pipeline } from '../../shared/types'

interface CesiumMapProps {
  onPipelineClick?: (pipeline: Pipeline) => void
}

const LOD_CONFIG = {
  HIGH: { maxDistance: 500, widthMultiplier: 1, detailLevel: 'high' },
  MEDIUM: { maxDistance: 2000, widthMultiplier: 0.7, detailLevel: 'medium' },
  LOW: { maxDistance: 5000, widthMultiplier: 0.4, detailLevel: 'low' },
}

const VIEW_FRUSTUM_CULLING_ENABLED = true
const MAX_VISIBLE_PIPELINES = 50
const BATCH_UPDATE_INTERVAL = 200

function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
}

function getPerformanceLevel(): 'high' | 'medium' | 'low' {
  if (typeof navigator === 'undefined') return 'medium'
  const cores = navigator.hardwareConcurrency || 4
  const memory = (navigator as any).deviceMemory || 4
  if (cores >= 8 && memory >= 8) return 'high'
  if (cores >= 4 && memory >= 4) return 'medium'
  return 'low'
}

function calculateDistance(cameraPos: Cesium.Cartesian3, pipelineCoords: number[]): number {
  if (pipelineCoords.length < 3) return Infinity
  const pipelineCenter = Cesium.Cartesian3.fromDegrees(
    pipelineCoords[0],
    pipelineCoords[1],
    pipelineCoords[2]
  )
  return Cesium.Cartesian3.distance(cameraPos, pipelineCenter)
}

function isInViewFrustum(
  cullingVolume: Cesium.CullingVolume,
  cameraPos: Cesium.Cartesian3,
  pipelineCoords: number[]
): boolean {
  if (!VIEW_FRUSTUM_CULLING_ENABLED || pipelineCoords.length < 3) return true
  
  for (let i = 0; i < pipelineCoords.length; i += 3) {
    const point = Cesium.Cartesian3.fromDegrees(
      pipelineCoords[i],
      pipelineCoords[i + 1],
      pipelineCoords[i + 2]
    )
    const boundingSphere = new Cesium.BoundingSphere(point, 100)
    if (cullingVolume.computeVisibility(boundingSphere) !== Cesium.Intersect.OUTSIDE) {
      return true
    }
  }
  return false
}

export function CesiumMap({ onPipelineClick }: CesiumMapProps) {
  const cesiumContainer = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<Cesium.Viewer | null>(null)
  const pipelineDataSourceRef = useRef<Cesium.CustomDataSource | null>(null)
  const cullingVolumeRef = useRef<Cesium.CullingVolume | null>(null)
  const lastUpdateTimeRef = useRef<number>(0)
  const cameraMoveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isMobile = useRef<boolean>(isMobileDevice())
  const performanceLevel = useRef<'high' | 'medium' | 'low'>(getPerformanceLevel())
  
  const [isLoading, setIsLoading] = useState(false)
  
  const { 
    pipelines, 
    highlightExpired, 
    undergroundMode,
    setSelectedPipeline 
  } = usePipelineStore()

  const getPipelineColor = useCallback((pipeline: Pipeline, highlight: boolean) => {
    if (highlight && pipeline.status === 'EXPIRED') {
      return Cesium.Color.RED.withAlpha(0.9)
    }
    if (highlight && pipeline.status === 'WARNING') {
      return Cesium.Color.ORANGE.withAlpha(0.8)
    }
    return Cesium.Color.fromCssColorString('#165DFF').withAlpha(0.7)
  }, [])

  const getLODLevel = useCallback((distance: number) => {
    if (distance < LOD_CONFIG.HIGH.maxDistance) return LOD_CONFIG.HIGH
    if (distance < LOD_CONFIG.MEDIUM.maxDistance) return LOD_CONFIG.MEDIUM
    return LOD_CONFIG.LOW
  }, [])

  const simplifyCoordinates = useCallback((coords: number[], detailLevel: string): number[] => {
    if (detailLevel === 'high') return coords
    if (detailLevel === 'medium' && coords.length > 12) {
      const simplified: number[] = []
      for (let i = 0; i < coords.length; i += 6) {
        simplified.push(coords[i], coords[i + 1], coords[i + 2])
      }
      if (coords.length > 0 && simplified.length < coords.length) {
        const lastIdx = coords.length - 3
        simplified.push(coords[lastIdx], coords[lastIdx + 1], coords[lastIdx + 2])
      }
      return simplified
    }
    if (detailLevel === 'low') {
      return [coords[0], coords[1], coords[2], coords[coords.length - 3], coords[coords.length - 2], coords[coords.length - 1]]
    }
    return coords
  }, [])

  const createPipelineEntity = useCallback((pipeline: Pipeline, highlight: boolean, cameraPos: Cesium.Cartesian3) => {
    const distance = calculateDistance(cameraPos, pipeline.coordinates)
    const lod = getLODLevel(distance)
    const simplifiedCoords = simplifyCoordinates(pipeline.coordinates, lod.detailLevel)
    
    const positions: Cesium.Cartesian3[] = []
    for (let i = 0; i < simplifiedCoords.length; i += 3) {
      positions.push(
        Cesium.Cartesian3.fromDegrees(
          simplifiedCoords[i],
          simplifiedCoords[i + 1],
          simplifiedCoords[i + 2]
        )
      )
    }

    const color = getPipelineColor(pipeline, highlight)
    const baseWidth = Math.max(pipeline.diameter / 100, 3)
    const width = Math.max(baseWidth * lod.widthMultiplier, 2)

    const entity = new Cesium.Entity({
      id: pipeline.id,
      name: pipeline.name,
      polyline: {
        positions,
        width,
        material: color,
        clampToGround: false,
      },
      properties: {
        pipelineData: pipeline,
        distance,
        lodLevel: lod.detailLevel,
      },
    })

    return entity
  }, [getPipelineColor, getLODLevel, simplifyCoordinates])

  const filterVisiblePipelines = useCallback((cameraPos: Cesium.Cartesian3): Pipeline[] => {
    if (!cullingVolumeRef.current) return pipelines

    const filtered = pipelines.filter((pipeline) => {
      if (!isInViewFrustum(cullingVolumeRef.current!, cameraPos, pipeline.coordinates)) {
        return false
      }
      return true
    })

    const sortedByDistance = filtered.sort((a, b) => {
      const distA = calculateDistance(cameraPos, a.coordinates)
      const distB = calculateDistance(cameraPos, b.coordinates)
      return distA - distB
    })

    const maxPipelines = performanceLevel.current === 'high' 
      ? MAX_VISIBLE_PIPELINES * 2 
      : performanceLevel.current === 'medium'
        ? MAX_VISIBLE_PIPELINES
        : MAX_VISIBLE_PIPELINES / 2

    return sortedByDistance.slice(0, maxPipelines)
  }, [pipelines])

  const updatePipelines = useCallback((forceUpdate: boolean = false) => {
    if (!viewerRef.current) return

    const now = Date.now()
    if (!forceUpdate && now - lastUpdateTimeRef.current < BATCH_UPDATE_INTERVAL) {
      return
    }
    lastUpdateTimeRef.current = now

    setIsLoading(true)

    requestAnimationFrame(() => {
      if (!viewerRef.current) {
        setIsLoading(false)
        return
      }

      const cameraPos = viewerRef.current.camera.position
      
      if (!pipelineDataSourceRef.current) {
        pipelineDataSourceRef.current = new Cesium.CustomDataSource('pipelines')
        viewerRef.current.dataSources.add(pipelineDataSourceRef.current)
      }

      pipelineDataSourceRef.current.entities.removeAll()

      const visiblePipelines = filterVisiblePipelines(cameraPos)

      visiblePipelines.forEach((pipeline) => {
        const entity = createPipelineEntity(pipeline, highlightExpired, cameraPos)
        pipelineDataSourceRef.current!.entities.add(entity)
      })

      setIsLoading(false)
    })
  }, [highlightExpired, filterVisiblePipelines, createPipelineEntity])

  const handleCameraMove = useCallback(() => {
    if (cameraMoveTimeoutRef.current) {
      clearTimeout(cameraMoveTimeoutRef.current)
    }
    
    cameraMoveTimeoutRef.current = setTimeout(() => {
      updatePipelines()
    }, 150)
  }, [updatePipelines])

  const handleClick = useCallback((movement: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
    if (!viewerRef.current) return

    const pickedObject = viewerRef.current.scene.pick(movement.position)
    
    if (Cesium.defined(pickedObject) && pickedObject.id) {
      const entity = pickedObject.id as Cesium.Entity
      
      if (entity.properties && entity.properties.pipelineData) {
        const pipelineData = entity.properties.pipelineData.getValue() as Pipeline
        setSelectedPipeline(pipelineData)
        onPipelineClick?.(pipelineData)
        viewerRef.current.selectedEntity = entity
      }
    } else {
      setSelectedPipeline(null)
      viewerRef.current.selectedEntity = undefined
    }
  }, [setSelectedPipeline, onPipelineClick])

  useEffect(() => {
    if (!cesiumContainer.current) return

    Cesium.Ion.defaultAccessToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJlYWE1OWUxNy1mMWZiLTQzYjYtYTQ0OS1kMWFjYmFkNjc5YzciLCJpZCI6NTM0NCwiaWF0IjoxNTYxODAxNjkyfQ.SJgvQkM_ZcXhTgcF0LgAHT3wZ0d8Jn9X6aW8L2yG1wE'

    const performance = performanceLevel.current
    const isMobileDevice = isMobile.current

    const viewer = new Cesium.Viewer(cesiumContainer.current, {
      animation: false,
      timeline: false,
      baseLayerPicker: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      fullscreenButton: false,
      vrButton: false,
      infoBox: false,
      selectionIndicator: true,
      shadows: false,
      terrainShadows: Cesium.ShadowMode.DISABLED,
      orderIndependentTranslucency: false,
      contextOptions: {
        webgl: {
          alpha: false,
          depth: true,
          stencil: false,
          antialias: performance === 'high' && !isMobileDevice,
          premultipliedAlpha: true,
          preserveDrawingBuffer: false,
          failIfMajorPerformanceCaveat: false,
        },
        allowTextureFilterAnisotropic: performance === 'high',
      },
    })

    viewer.scene.globe.depthTestAgainstTerrain = true
    viewer.scene.skyAtmosphere.show = performance === 'high'
    viewer.scene.fog.enabled = true
    viewer.scene.fog.density = isMobileDevice ? 0.0002 : 0.0001
    viewer.scene.fog.minimumBrightness = 0.9
    
    viewer.scene.maximumRenderTimeChange = isMobileDevice ? 0.5 : 0.25
    viewer.scene.requestRenderMode = true
    
    viewer.resolutionScale = isMobileDevice ? 0.8 : 1.0

    viewer.scene.globe.tileCacheSize = performance === 'high' ? 100 : performance === 'medium' ? 50 : 20
    viewer.scene.globe.maximumScreenSpaceError = isMobileDevice ? 4 : 2

    cullingVolumeRef.current = viewer.camera.frustum.computeCullingVolume(
      viewer.camera.position,
      viewer.camera.direction,
      viewer.camera.up
    )

    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(116.397, 39.908, 5000),
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-45),
        roll: 0,
      },
    })

    viewer.camera.moveStart.addEventListener(handleCameraMove)
    viewer.camera.moveEnd.addEventListener(() => {
      if (viewerRef.current) {
        cullingVolumeRef.current = viewerRef.current.camera.frustum.computeCullingVolume(
          viewerRef.current.camera.position,
          viewerRef.current.camera.direction,
          viewerRef.current.camera.up
        )
      }
      updatePipelines(true)
    })

    viewerRef.current = viewer

    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas)
    handler.setInputAction(handleClick, Cesium.ScreenSpaceEventType.LEFT_CLICK)

    const pipelineDataSource = new Cesium.CustomDataSource('pipelines')
    pipelineDataSourceRef.current = pipelineDataSource
    viewer.dataSources.add(pipelineDataSource)

    updatePipelines(true)

    return () => {
      if (cameraMoveTimeoutRef.current) {
        clearTimeout(cameraMoveTimeoutRef.current)
      }
      viewer.camera.moveStart.removeEventListener(handleCameraMove)
      handler.destroy()
      
      if (pipelineDataSourceRef.current) {
        pipelineDataSourceRef.current.entities.removeAll()
        viewer.dataSources.remove(pipelineDataSourceRef.current)
        pipelineDataSourceRef.current = null
      }
      
      viewer.destroy()
      viewerRef.current = null
      cullingVolumeRef.current = null
    }
  }, [handleClick, handleCameraMove, updatePipelines])

  useEffect(() => {
    if (!viewerRef.current) return

    const viewer = viewerRef.current

    if (undergroundMode) {
      viewer.scene.screenSpaceCameraController.enableCollisionDetection = false
      viewer.scene.globe.translucency.enabled = true
      viewer.scene.globe.translucency.frontFaceAlpha = 0.3
      viewer.scene.globe.translucency.backFaceAlpha = 0.1
    } else {
      viewer.scene.screenSpaceCameraController.enableCollisionDetection = true
      viewer.scene.globe.translucency.enabled = false
    }
  }, [undergroundMode])

  useEffect(() => {
    updatePipelines(true)
  }, [pipelines, highlightExpired, updatePipelines])

  return (
    <>
      <div 
        ref={cesiumContainer} 
        className="w-full h-full"
        style={{ position: 'absolute', top: 0, left: 0 }}
      />
      
      {isLoading && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20">
          <div className="px-3 py-1.5 rounded-lg bg-black/60 text-white text-xs flex items-center gap-2">
            <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            优化渲染中...
          </div>
        </div>
      )}

      <div className="absolute bottom-24 right-4 z-10">
        <div className="px-2 py-1 rounded-lg bg-white/80 backdrop-blur-sm text-xs text-gray-600">
          {performanceLevel.current === 'high' && '高性能模式'}
          {performanceLevel.current === 'medium' && '平衡模式'}
          {performanceLevel.current === 'low' && '省电模式'}
        </div>
      </div>
    </>
  )
}
