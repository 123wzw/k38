import { useRef, useEffect, useCallback } from 'react'
import * as Cesium from 'cesium'

interface OptimizedTilesetProps {
  viewer: Cesium.Viewer
  url: string
  maximumScreenSpaceError?: number
  skipLevelOfDetail?: boolean
  baseScreenSpaceError?: number
  skipScreenSpaceErrorFactor?: number
  skipLevels?: number
  onLoad?: (tileset: Cesium.Cesium3DTileset) => void
  onError?: (error: Error) => void
}

function isLowEndMobile(): boolean {
  if (typeof navigator === 'undefined') return false
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
  const cores = navigator.hardwareConcurrency || 4
  const memory = (navigator as any).deviceMemory || 4
  return isMobile && (cores <= 4 || memory <= 4)
}

export function useOptimizedTileset({
  viewer,
  url,
  maximumScreenSpaceError,
  skipLevelOfDetail,
  baseScreenSpaceError,
  skipScreenSpaceErrorFactor,
  skipLevels,
  onLoad,
  onError,
}: OptimizedTilesetProps) {
  const tilesetRef = useRef<Cesium.Cesium3DTileset | null>(null)
  const isLowEnd = useRef(isLowEndMobile())

  const getOptimizedOptions = useCallback(() => {
    const lowEnd = isLowEnd.current

    return {
      url,
      maximumScreenSpaceError: maximumScreenSpaceError ?? (lowEnd ? 32 : 16),
      skipLevelOfDetail: skipLevelOfDetail ?? lowEnd,
      baseScreenSpaceError: baseScreenSpaceError ?? (lowEnd ? 1024 : 256),
      skipScreenSpaceErrorFactor: skipScreenSpaceErrorFactor ?? (lowEnd ? 16 : 8),
      skipLevels: skipLevels ?? (lowEnd ? 2 : 0),
      show: false,
      dynamicScreenSpaceError: true,
      dynamicScreenSpaceErrorDensity: 0.00278,
      dynamicScreenSpaceErrorFactor: 4.0,
      cullWithChildrenBounds: true,
      preloadWhenHidden: false,
      preloadFlightDestinations: false,
      preferLeaves: lowEnd,
      immediatelyLoadDesiredLevelOfDetail: false,
      loadSiblings: false,
    }
  }, [
    url,
    maximumScreenSpaceError,
    skipLevelOfDetail,
    baseScreenSpaceError,
    skipScreenSpaceErrorFactor,
    skipLevels,
  ])

  const loadTileset = useCallback(async () => {
    if (tilesetRef.current) {
      viewer.scene.primitives.remove(tilesetRef.current)
      tilesetRef.current = null
    }

    try {
      const options = getOptimizedOptions()
      const tileset = await Cesium.Cesium3DTileset.fromUrl(url, options)

      tileset.show = true
      onLoad?.(tileset)

      tileset.allTilesLoaded.addEventListener(() => {
        console.log('All tiles loaded')
      })

      tileset.loadProgress.addEventListener((numberOfPendingRequests, numberOfTilesProcessing) => {
        if (numberOfPendingRequests === 0 && numberOfTilesProcessing === 0) {
          console.log('Tileset loading complete')
        }
      })

      tileset.tileFailed.addEventListener((error: any) => {
        console.warn('Tile failed to load:', error)
        onError?.(new Error(`Tile load failed: ${error.message}`))
      })

      tilesetRef.current = tileset
      viewer.scene.primitives.add(tileset)

      return tileset
    } catch (error) {
      console.error('Failed to load tileset:', error)
      onError?.(error as Error)
      return null
    }
  }, [viewer, url, getOptimizedOptions, onLoad, onError])

  const unloadTileset = useCallback(() => {
    if (tilesetRef.current) {
      tilesetRef.current.show = false
      viewer.scene.primitives.remove(tilesetRef.current)
      tilesetRef.current = null
    }
  }, [viewer])

  useEffect(() => {
    loadTileset()
    return () => {
      unloadTileset()
    }
  }, [loadTileset, unloadTileset])

  return {
    tileset: tilesetRef.current,
    loadTileset,
    unloadTileset,
  }
}

export default useOptimizedTileset
