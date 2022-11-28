import React, { useEffect, useRef } from 'react'

import { ampatterns } from './a72patterns'

import styles from './index.module.scss'

interface Animate72Props {
  className?: string
}

const center = [0.5, 0.5]
const duration = 300
const size = 0.04
const oversamplingRatio = 2

const Animate72: React.FC<Animate72Props> = ({ className }) => {
  const canvasNode = useRef<HTMLCanvasElement>(null)
  const workerRef = useRef(NaN)

  useEffect(() => {
    if (canvasNode.current != null) {
      const am = canvasNode.current?.getContext('2d')

      let frame = duration
      let beginPos: number[][], endPos: number[][]

      const shuffleSort = (): 1 | -1 => Math.random() > 0.5 ? -1 : 1

      endPos = ampatterns[Math.trunc(Math.random() * ampatterns.length)]
      endPos.sort(shuffleSort)

      const animate72 = (): void => {
        if (am == null || canvasNode.current == null) {
          return
        }

        if (frame >= duration) {
          frame = 0

          beginPos = endPos
          endPos = ampatterns[Math.trunc(Math.random() * ampatterns.length)]
          endPos.sort(shuffleSort)
        } else {
          frame++

          const amw = canvasNode.current.width = (
            canvasNode.current.clientWidth * oversamplingRatio
          )
          const amh = canvasNode.current.height = (
            canvasNode.current.clientHeight * oversamplingRatio
          )

          am.fillStyle = getComputedStyle(canvasNode.current).color
          am.clearRect(0, 0, amw, amh)

          let p = frame / duration
          p = p > 0.5
            ? (7 - 2 / (3 * p - 1)) / 6
            : (2 / (2 - 3 * p) - 1) / 6

          for (let i = 0; i < ampatterns[0].length; i++) {
            const offseta = [beginPos[i][0] - center[0], beginPos[i][1] - center[1]]
            const offsetb = [endPos[i][0] - center[0], endPos[i][1] - center[1]]
            const da = Math.sqrt(offseta[0] * offseta[0] + offseta[1] * offseta[1])
            const db = Math.sqrt(offsetb[0] * offsetb[0] + offsetb[1] * offsetb[1])
            const aa = Math.atan2(offseta[1], offseta[0])
            let ab = Math.atan2(offsetb[1], offsetb[0])

            if (aa > ab) {
              ab += 2 * Math.PI
            }

            const distance = p * (db - da) + da
            const angle = p * (ab - aa) + aa
            const currentPos = [distance * Math.cos(angle), distance * Math.sin(angle)]

            am.fillRect((currentPos[0] + center[0]) * amw,
              (currentPos[1] + center[1]) * amh, size * amw, size * amh)
          }
        }

        workerRef.current = window.requestAnimationFrame(animate72)
      }

      if (isNaN(workerRef.current)) {
        workerRef.current = window.requestAnimationFrame(animate72)
      }
    }
  }, [canvasNode])

  return (
    <>
      <canvas
        className={[styles.animate72, className].join(' ').trim()}
        ref={canvasNode}
      />
    </>
  )
}

export default Animate72
