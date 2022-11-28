import React, { useEffect, useRef } from 'react'

import styles from './index.module.scss'

interface Animate18Props {
  className?: string
}

const Animate18: React.FC<Animate18Props> = ({ className }) => {
  const canvasNode = useRef<HTMLCanvasElement>(null)
  const workerRef = useRef(NaN)

  useEffect(() => {
    if (canvasNode.current != null) {
      const am = canvasNode.current?.getContext('2d')

      const animate18 = (t: number): void => {
        if (am == null || canvasNode.current == null) {
          return
        }

        const amw = canvasNode.current.width = canvasNode.current.clientWidth
        const amh = canvasNode.current.height = canvasNode.current.clientHeight

        t /= 512

        am.fillStyle = getComputedStyle(canvasNode.current).color
        am.clearRect(0, 0, amw / 19, amh)

        for (let n = 1; n <= 18; n++) {
          const p1 = amh / 4 * (1 + (t + n) % 2 + Math.sin(n - t))
          const p2 = amh / 4 * (3 - 2 * (Math.floor((t + n) / 2) % 2) + Math.sin(n - t))

          if (p1 > p2) { am.fillRect(n * amw / 19, p2, 6, p1 - p2) } else { am.fillRect(n * amw / 19, p1, 6, p2 - p1) }
        }

        window.requestAnimationFrame(animate18)
      }

      if (isNaN(workerRef.current)) {
        workerRef.current = window.requestAnimationFrame(animate18)
      }
    }
  }, [canvasNode])

  return (
    <>
      <canvas
        className={[styles.animate18, className].join(' ').trim()}
        ref={canvasNode}
      />
    </>
  )
}

export default Animate18
