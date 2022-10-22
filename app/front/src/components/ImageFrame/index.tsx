import React, { useCallback, useEffect, useState } from 'react'

import { AIF } from './aif'
import { aifFallback } from './constant'
import { EMPTY_WORKER_DATA, worker, WorkerData } from './canvasWorker'
import { initGlContext } from './glContext'
import { registerAifForSVGSaver } from '../ImageFrame/renderDOM'

import styles from './index.module.scss'

export interface ImageFrameSizes {
  xPadding: number
  yPadding: number
  viewportWidth: number
  viewportHeight: number
  columns: number
  lines: number
}

export interface ImageFrameProps {
  aifData: AIF | null
  className?: string
  fitCover?: boolean
  crtEffect?: boolean
  renderTimer?: (ms: number) => void
  onResize?: (s: ImageFrameSizes) => void
}

const ImageFrame =
  React.forwardRef<HTMLCanvasElement, ImageFrameProps>(({
    aifData, className, fitCover = false,
    crtEffect = false, renderTimer, onResize
  }, passRef) => {
    const [workerData, setWorkerData] = useState<WorkerData>(EMPTY_WORKER_DATA)

    const evokeWorker = useCallback(
      (d: React.SetStateAction<WorkerData>): void => {
        setWorkerData(d)
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            try {
              setWorkerData(d => worker(d))
            } catch { } // no state update when unmounted
          })
        })
      }, []
    )

    const canvasRef = useCallback((node: HTMLCanvasElement | null) => {
      if (passRef != null) {
        if (typeof passRef === 'function') {
          passRef(node)
        } else {
          passRef.current = node
        }
      }

      if (node != null) {
        const resizeObserver = new ResizeObserver(() => {
          evokeWorker(d => d)
        })
        resizeObserver.observe(node)

        evokeWorker({
          ...workerData,
          canvas: {
            node,
            resizeObserver,
            glContext: initGlContext(node, () => {
              evokeWorker(d => ({ ...d, coordChanged: true }))
            }),
            crtContext: null
          }
        })
      } else {
        if (workerData.canvas != null) {
          workerData.canvas.resizeObserver.disconnect()
          setWorkerData({ ...workerData, canvas: null })
        }
      }
    }, [])

    useEffect(() => {
      const newAif = aifData ?? aifFallback
      const { onScreenAif } = workerData

      if (onScreenAif !== newAif) {
        evokeWorker({
          ...workerData,
          onScreenAif: newAif
        })
      }
    }, [aifData, workerData])

    useEffect(() => {
      if (fitCover !== workerData.onScreenFitCover) {
        evokeWorker({
          ...workerData,
          onScreenFitCover: fitCover,
          needNewBounds: true
        })
      }
    }, [fitCover, workerData])

    useEffect(() => {
      if (crtEffect !== workerData.onScreenCrtOn) {
        evokeWorker({
          ...workerData,
          onScreenCrtOn: crtEffect,
          needNewBounds: true
        })
      }
    }, [crtEffect, workerData])

    useEffect(() => {
      setWorkerData(workerData => {
        return { ...workerData, renderTimer }
      })
    }, [renderTimer])

    useEffect(() => {
      setWorkerData(workerData => {
        return { ...workerData, onResize }
      })
    }, [onResize])

    useEffect(
      registerAifForSVGSaver(aifData ?? aifFallback), [aifData]
    )

    return (
      <canvas
        className={[styles.imageFrameCanvas, className].join(' ').trim()}
        ref={canvasRef}
      />
    )
  })

ImageFrame.displayName = 'ImageFrame'

export default ImageFrame
