import React, { MutableRefObject, useCallback, useEffect, useRef, useState } from 'react'

import { AIF } from './aif'
import { aifFallback } from './constant'
import { EMPTY_WORKER_DATA, canvasWorker, WorkerData } from './canvasWorker'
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
  aifData?: AIF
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
    const workerId: MutableRefObject<number | null> = useRef(null)

    const evokeWorker = useCallback(
      (d: Partial<WorkerData>): void => {
        setWorkerData(oldData => ({ ...oldData, ...d }))

        if (workerId.current == null) {
          workerId.current = requestAnimationFrame(() => {
            workerId.current = requestAnimationFrame(() => {
              try {
                setWorkerData(d => canvasWorker(d))
              } catch { } // no state update when unmounted
              workerId.current = null
            })
          })
        }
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
          evokeWorker({ resized: true })
        })
        resizeObserver.observe(node)

        evokeWorker({
          canvas: {
            node,
            resizeObserver,
            glContext: initGlContext(node, () => evokeWorker({})),
            crtContext: null
          }
        })
      } else {
        if (workerData.canvas != null) {
          workerData.canvas.resizeObserver.disconnect()
          setWorkerData(workerData => ({ ...workerData, canvas: null }))
        }
      }
    }, [])

    useEffect(() => {
      evokeWorker({
        onScreenAif: aifData ?? aifFallback
      })
    }, [aifData])

    useEffect(() => {
      evokeWorker({
        onScreenFitCover: fitCover,
        needNewBounds: true
      })
    }, [fitCover])

    useEffect(() => {
      evokeWorker({
        onScreenCrtOn: crtEffect,
        needNewBounds: true
      })
    }, [crtEffect])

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
