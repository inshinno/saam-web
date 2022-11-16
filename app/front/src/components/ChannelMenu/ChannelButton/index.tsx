import React, { useEffect, useRef, useState } from 'react'

import { Button } from 'antd'
import { WavesRight } from '@icon-park/react'

import { useAppContext } from '../../AppContext'

import styles from './index.module.scss'
import Link from 'next/link'

interface ChannelButtonProps {
  baseColor?: string
  className?: string
}

const ChannelButton: React.FC<ChannelButtonProps> = ({
  baseColor, className
}) => {
  const { updateContext } = useAppContext()
  const [coord, setCoord] = useState<{ x: number, y: number }>() // in percentage

  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    updateContext({
      channelButtonCoordUpdater: () => {
        const wrapperNode = wrapperRef.current
        const wrapperParentNode = wrapperNode?.offsetParent
        if (wrapperParentNode == null || wrapperNode == null) return

        setCoord({
          x: wrapperNode.offsetLeft / wrapperParentNode.clientWidth * 100,
          y: wrapperNode.offsetTop / wrapperParentNode.clientHeight * 100
        })
      }
    })

    return () => updateContext({ channelButtonCoordUpdater: undefined })
  }, [])

  return (
    <div
      className={
        className != null
          ? `${styles.wrapper} ${className}`
          : styles.wrapper
      }
      ref={wrapperRef}
    >
      <div
        className={styles.coordBox}
        style={{
          top: `${coord?.y ?? 50}%`,
          left: `${coord?.x ?? 110}%`
        }}
      >
        <Link
          prefetch={false}
          href={{
            pathname: '/display/[id]',
            query: { id: 3 }
          }}
        >
          <Button
            type="primary"
            shape="circle"
            icon={<WavesRight />}
            size="large"
            className={styles.button}
          />
        </Link>
      </div>
    </div>
  )
}

export default ChannelButton
