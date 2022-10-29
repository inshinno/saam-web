import React, { ReactNode, useContext, useRef } from 'react'

import useResizeObserver from '@react-hook/resize-observer'

import AppContext from '../AppContext'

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
  const ac = useContext(AppContext)
  if (ac == null) {
    throw new Error('missing AppContext')
  }

  const [context, setContext] = ac

  const topBarRef = useRef<HTMLDivElement>(null)

  useResizeObserver(topBarRef, entry => {
    const parent = entry.target.parentElement
    if (parent != null) {
      setContext(context => ({
        ...context,
        topBarHeight: (
          Array.isArray(entry.borderBoxSize)
            ? entry.borderBoxSize[0]
            : entry.borderBoxSize
        ).blockSize as number
      }))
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
      <div className={styles.mainAreaBound}>
        {children}
      </div>
    </div>
  )
}

export default TopBarLayout
