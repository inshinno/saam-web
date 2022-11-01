import React, { useCallback, useEffect, useState } from 'react'

import { registerAifForSVGSaver } from '../ImageFrame/renderDOM'
import { AIF } from './aif'
import { canvasWorker, EMPTY_WORKER_DATA, WorkerData } from './canvasWorker'
import { AifFallback } from './constant'
import { initGlContext } from './glContext'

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

    const evokeWorker = useCallback(
      (mutation: Partial<WorkerData>, moreInfo: Partial<WorkerData> = {}): void => {
        setWorkerData(oldData => {
          const needUpdate = (
            Object.keys(mutation).some(key => mutation[key] !== oldData[key])
          )

          return (
            !needUpdate
              ? oldData
              : { ...oldData, ...mutation, ...moreInfo, processed: false }
          )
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
          evokeWorker({ resized: true })
        })
        resizeObserver.observe(node)

        evokeWorker({
          canvas: {
            node,
            resizeObserver,
            glContext: initGlContext(
              node,
              () => evokeWorker({
                aifUpdated: true
              })
            ),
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
      evokeWorker(
        { onScreenAif: aifData ?? AifFallback },
        { aifUpdated: true }
      )
    }, [aifData])

    useEffect(() => {
      evokeWorker(
        { onScreenFitCover: fitCover },
        { needNewBounds: true }
      )
    }, [fitCover])

    useEffect(() => {
      evokeWorker(
        { onScreenCrtOn: crtEffect },
        { needNewBounds: true }
      )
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
      registerAifForSVGSaver(aifData ?? AifFallback), [aifData]
    )

    useEffect(() => {
      setWorkerData(d => d.processed ? d : canvasWorker(d))
    }, [workerData])

    return (
      <canvas
        className={[styles.imageFrameCanvas, className].join(' ').trim()}
        ref={canvasRef}
      />
    )
  })

ImageFrame.displayName = 'ImageFrame'

export default ImageFrame
