import React, { ReactNode, useEffect, useRef } from 'react'

import { useAppContext } from '../AppContext'

import styles from './index.module.scss'

interface TopBarLayoutProps {
  topBar: ReactNode
  className?: string
  topBarWrapperClass?: string
  topBarContentClass?: string
  mainAreaClass?: string
  children: ReactNode
}

const TopBarLayout: React.FC<TopBarLayoutProps> = ({
  topBar, className, topBarWrapperClass, topBarContentClass, mainAreaClass, children
}) => {
  const { context, updateContext } = useAppContext()

  const topBarRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const topBarNode = topBarRef.current
    const topBarWrapperNode = topBarRef.current?.parentElement
    if (topBarWrapperNode == null || topBarNode == null) return

    const resizeObserver = new ResizeObserver((entry) => {
      const clientRect = entry[0].target.getBoundingClientRect()
      updateContext({ topBarHeight: clientRect.height })

      context.channelButtonCoordUpdater?.()
    })

    resizeObserver.observe(topBarNode)
    resizeObserver.observe(topBarWrapperNode)

    return () => resizeObserver.disconnect()
  }, [context])

  return (
    <div className={[styles.contentArea, className].join(' ').trim()}>
      <div
        className={[styles.topBarWrapper, topBarWrapperClass].join(' ').trim()}
        style={{ height: `${context.topBarHeight}px` }}
      >
        <div className={[styles.topBar, topBarContentClass].join(' ').trim()} ref={topBarRef}>
          {topBar}
        </div>
      </div>
      <div className={[styles.mainAreaBound, mainAreaClass].join(' ').trim()}>
        {children}
      </div>
    </div>
  )
}

export default TopBarLayout
