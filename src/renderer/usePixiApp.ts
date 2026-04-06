import { useEffect, useRef } from 'react'
import type { DependencyList } from 'react'
import { Application } from 'pixi.js'
import type { Theme } from '../themes'

interface Options {
  theme: Theme
  onReady: (app: Application) => (() => void) | void
  onResize?: (app: Application, width: number, height: number) => void
  deps?: DependencyList
}

/**
 * containerRef: 캔버스를 동적으로 붙일 div 엘리먼트
 * 매 마운트마다 새 <canvas>를 생성하여 WebGL 컨텍스트 충돌을 피함
 */
export function usePixiApp(
  containerRef: React.RefObject<HTMLDivElement | null>,
  options: Options
) {
  const appRef = useRef<Application | null>(null)
  const depList = options.deps ?? []

  useEffect(() => {
    if (!containerRef.current) return

    let destroyed = false
    let cleanup: (() => void) | void
    let canvas: HTMLCanvasElement | null = null
    let resizeHandler: (() => void) | null = null

    const init = async () => {
      if (!containerRef.current || destroyed) return

      // 매번 새 canvas 생성
      canvas = document.createElement('canvas')
      canvas.style.width = '100%'
      canvas.style.height = '100%'
      canvas.style.display = 'block'
      containerRef.current.appendChild(canvas)

      const container = containerRef.current
      const width = container.clientWidth || window.innerWidth
      const height = container.clientHeight || window.innerHeight

      const app = new Application()
      await app.init({
        canvas,
        width,
        height,
        backgroundColor: options.theme.skyColor,
        antialias: true,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
      })

      if (destroyed) {
        app.destroy(true)
        canvas?.remove()
        return
      }

      appRef.current = app
      cleanup = options.onReady(app)

      resizeHandler = () => {
        if (!containerRef.current || !appRef.current) return
        const width = containerRef.current.clientWidth || window.innerWidth
        const height = containerRef.current.clientHeight || window.innerHeight
        appRef.current.renderer.resize(width, height)
        options.onResize?.(appRef.current, width, height)
      }

      resizeHandler()
      window.addEventListener('resize', resizeHandler)
      document.addEventListener('fullscreenchange', resizeHandler)
    }

    // 레이아웃 완성 후 초기화 (rAF × 2 → 확실하게)
    let raf1: number, raf2: number
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (!destroyed) init()
      })
    })

    return () => {
      destroyed = true
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
      if (resizeHandler) {
        window.removeEventListener('resize', resizeHandler)
        document.removeEventListener('fullscreenchange', resizeHandler)
      }
      cleanup?.()
      appRef.current?.destroy(true)
      appRef.current = null
      canvas?.remove()
      canvas = null
    }
  }, [containerRef, ...depList])

  return appRef
}
