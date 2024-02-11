import React, { type ReactNode, useEffect, useRef } from 'react'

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

    if (topBarWrapperNode == null || topBarNode == null) {
      return
    }

    const ccHeaderNode = document.getElementById('cc-header')

    type ObserverEntryType = ResizeObserverEntry & IntersectionObserverEntry

    const observeCallback = (entries: ObserverEntryType[]): void => {
      const getNewContext = {
        ccHeaderHeight: () => {
          const { top, height } = ccHeaderNode?.getBoundingClientRect() ?? {}
          return (top ?? 0) + (height ?? 0)
        },
        topBarHeight: () => (
          topBarNode.getBoundingClientRect().height
        )
      }

      const contextNewFields = new Set<keyof typeof getNewContext>()

      for (const e of entries) {
        const t = e.target

        if (t === topBarNode) {
          contextNewFields.add('topBarHeight')
        } else if (t === ccHeaderNode) {
          contextNewFields.add('ccHeaderHeight')
        } else {
          contextNewFields.add('topBarHeight')
          contextNewFields.add('ccHeaderHeight')
        }
      }

      updateContext(Object.fromEntries(
        Array.from(contextNewFields).map(f => [f, getNewContext[f]()])
      ))

      context.channelButtonCoordUpdater?.()
    }

    const resizeObserver = new ResizeObserver(observeCallback)
    const intersectionObserver = new IntersectionObserver(observeCallback, {
      // transition-duration(.3s) × 60fps = 18
      threshold: Array.from(new Array(18), (_, i) => i / (18 - 1)),
      root: ccHeaderNode?.offsetParent
    })

    resizeObserver.observe(topBarNode)
    resizeObserver.observe(topBarWrapperNode)

    if (ccHeaderNode != null) {
      resizeObserver.observe(ccHeaderNode)
      intersectionObserver.observe(ccHeaderNode)
    }

    return () => {
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
    }
  }, [context])

  return (
    <div className={[styles.contentArea, className].join(' ').trim()}>
      <div
        className={[styles.topBarWrapper, topBarWrapperClass].join(' ').trim()}
        style={{
          height: `${context.topBarHeight + context.ccHeaderHeight}px`,
          paddingTop: `${context.ccHeaderHeight}px`
        }}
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
