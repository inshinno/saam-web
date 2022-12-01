import React, { useEffect, useRef } from 'react'
import CoverImageInfo from '../coverImageInfo.json'

import styles from './index.module.scss'

const Spotlight: React.FC = () => {
  const maskNode = useRef<HTMLDivElement>(null)
  const maskEdgeNode = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (maskNode.current != null && maskEdgeNode.current != null) {
      const [mn, en] = [maskNode.current, maskEdgeNode.current]
      const body = document.documentElement

      const enterHandler = (x: number, y: number): void => {
        const topOffset = mn.offsetTop // navbar
        mn.style.clipPath = `circle(12rem at ${x}px ${y - topOffset}px`
        en.style.clipPath = `circle(20rem at ${x}px ${y - topOffset}px`
        mn.style.opacity = '1'
        en.style.opacity = '0.6'
      }

      const leaveHandler = (): void => {
        mn.style.opacity = en.style.opacity = '0'
      }

      const mouseMoveListener = (e: MouseEvent): void => {
        enterHandler(e.clientX, e.clientY)
      }

      type ListenerArrayType = [
        keyof HTMLElementEventMap, EventListenerOrEventListenerObject
      ]
      const listeners: ListenerArrayType[] = ([
        ['mousedown', mouseMoveListener],
        ['mousemove', mouseMoveListener],
        ['mouseup', leaveHandler],
        ['mouseleave', leaveHandler]
      ])

      for (const [type, listener] of listeners) {
        body.addEventListener(type, listener)
      }

      return () => {
        for (const [type, listener] of listeners) {
          body.removeEventListener(type, listener)
        }
      }
    }
  }, [maskNode])

  const initialStyle = {
    backgroundImage: `url(/ax/saam/assets/${CoverImageInfo.path})`,
    clipPath: 'circle(0 at 0 0)',
    opacity: 0
  }

  return (
    <>
      <div
        className={styles.aifTorch}
        ref={maskNode}
        style={initialStyle}
      />
      <div
        className={styles.aifTorchEdge}
        ref={maskEdgeNode}
        style={initialStyle}
      />
    </>
  )
}

export default Spotlight
