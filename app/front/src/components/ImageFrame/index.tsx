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

interface ImageFrameProps {
  aifData: AIF | null
  className?: string
  fitCover?: boolean
  renderTimer?: (ms: number) => void
  onResize?: (s: ImageFrameSizes) => void
}

const ImageFrame: React.FC<ImageFrameProps> = ({
  aifData, className, fitCover = false, renderTimer, onResize
}) => {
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
          })
        },
        coordChanged: true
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
      const { width: oldWidth, height: oldHeight } = onScreenAif
      const { width: newWidth, height: newHeight } = newAif

      evokeWorker({
        ...workerData,
        onScreenAif: newAif,
        coordChanged: (
          oldWidth !== newWidth || oldHeight !== newHeight
        )
      })
    }
  }, [aifData, workerData])

  useEffect(() => {
    if (fitCover !== workerData.onScreenFitCover) {
      evokeWorker({
        ...workerData,
        onScreenFitCover: fitCover,
        coordChanged: true
      })
    }
  }, [fitCover, workerData])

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
}

export default ImageFrame
