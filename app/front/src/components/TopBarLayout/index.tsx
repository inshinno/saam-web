import React, { ReactNode, useRef } from 'react'

import useResizeObserver from '@react-hook/resize-observer'

import { useAppContext } from '../AppContext'

import styles from './index.module.scss'

interface TopBarLayoutProps {
  topBar: ReactNode
  topBarWrapperClass?: string
  topBarContentClass?: string
  children: ReactNode
}

const TopBarLayout: React.FC<TopBarLayoutProps> = ({
  topBar, topBarWrapperClass, topBarContentClass, children
}) => {
  const { context, updateContext } = useAppContext()

  const topBarRef = useRef<HTMLDivElement>(null)

  useResizeObserver(topBarRef, entry => {
    const clientRect = entry.target.getBoundingClientRect()
    updateContext({
      topBarHeight: clientRect.height
    })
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
      <div className={styles.mainAreaBound}>
        {children}
      </div>
    </div>
  )
}

export default TopBarLayout
