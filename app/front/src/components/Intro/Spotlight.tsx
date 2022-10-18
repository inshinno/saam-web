import React, { useEffect, useRef } from 'react'

import styles from './index.module.scss'

const Spotlight: React.FC = () => {
  const maskNode = useRef<HTMLDivElement>(null)
  const maskEdgeNode = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (maskNode.current != null && maskEdgeNode.current != null) {
      const [mn, en] = [maskNode.current, maskEdgeNode.current]
      const body = document.documentElement
      const moveListener = (e: MouseEvent): void => {
        mn.style.clipPath = (
          `circle(12rem at ${e.clientX}px ${e.clientY}px`
        )
        en.style.clipPath = (
          `circle(20rem at ${e.clientX}px ${e.clientY}px`
        )
        mn.style.opacity = '1'
        en.style.opacity = '0.2'
      }
      const leaveListener = (e: MouseEvent): void => {
        mn.style.opacity = en.style.opacity = '0'
      }
      body.addEventListener('mousemove', moveListener)
      body.addEventListener('mouseleave', leaveListener)
      return () => {
        body.removeEventListener('mousemove', moveListener)
        body.removeEventListener('mouseleave', leaveListener)
      }
    }
  }, [maskNode])

  return (
    <>
      <div
        className={styles.aifTorch}
        ref={maskNode}
        style={{ clipPath: 'circle(0 at 0 0)', opacity: 0 }}
      />
      <div
        className={styles.aifTorchEdge}
        ref={maskEdgeNode}
        style={{ clipPath: 'circle(0 at 0 0)', opacity: 0 }}
      />
    </>
  )
}

export default Spotlight
