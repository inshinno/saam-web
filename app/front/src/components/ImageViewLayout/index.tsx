import React, { ReactNode, useContext, useRef } from 'react'

import useResizeObserver from '@react-hook/resize-observer'

import AppContext from '../AppContext'
import ImageFrame, { ImageFrameSizes } from '../ImageFrame'
import { AIF } from '../ImageFrame/aif'

import styles from './index.module.scss'

interface ImageViewLayoutProps {
  topBar: ReactNode
  topBarWrapperClass?: string
  topBarContentClass?: string
  imageFrameProps: {
    aifData: AIF | null
    fitCover?: boolean
    renderTimer?: (ms: number) => void
    onResize?: (s: ImageFrameSizes) => void
  }
  aifClass?: string
  aifWrapper?: (aifNode: ReactNode) => ReactNode
}

const ImageViewLayout: React.FC<ImageViewLayoutProps> = ({
  topBar, topBarWrapperClass, topBarContentClass, imageFrameProps, aifClass, aifWrapper
}) => {
  const ac = useContext(AppContext)
  if (ac == null) {
    throw new Error('missing AppContext')
  }

  const { 0: context, 1: setContext } = ac

  const topBarRef = useRef<HTMLDivElement>(null)

  useResizeObserver(topBarRef, entry => {
    const parent = entry.target.parentElement
    if (parent != null) {
      setContext({
        ...context,
        topBarHeight: (
          Array.isArray(entry.contentBoxSize)
            ? entry.contentBoxSize[0]
            : entry.contentBoxSize
        ).blockSize as number
      })
    }
  })

  return (
    <div className={styles.contentArea}>
      <div
        className={[styles.topBarWrapper, topBarWrapperClass].join(' ').trim()}
        style={{ height: `${context.topBarHeight}px` }}
      >
        <div className={[styles.topBar, topBarContentClass].join(' ').trim()} ref={topBarRef}>
          {topBar}
        </div>
      </div>
      <div className={styles.aifBound}>
        {(aifWrapper ?? (n => n))(
          <ImageFrame
            className={[styles.aif, aifClass].join(' ').trim()}
            {...imageFrameProps}
          />
        )}
      </div>
    </div>
  )
}

export default ImageViewLayout
