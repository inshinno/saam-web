import React, { useEffect, useRef } from 'react'

import { Button } from 'antd'
import { WavesRight } from '@icon-park/react'

import { useAppContext } from '../../AppContext'

import styles from './index.module.scss'
import Link from 'next/link'

interface ChannelButtonProps {
  outlineHue?: number
  className?: string
}

const ChannelButton: React.FC<ChannelButtonProps> = ({
  outlineHue, className
}) => {
  const { context, updateContext } = useAppContext()
  const coord = {
    x: context.channelButtonX, // in percentage
    y: context.channelButtonY //  in pixels
  }

  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    updateContext({
      channelButtonCoordUpdater: () => {
        const wrapperNode = wrapperRef.current
        const wrapperParentNode = wrapperNode?.offsetParent
        if (wrapperParentNode == null || wrapperNode == null) return

        updateContext({
          channelButtonX: (
            wrapperNode.offsetLeft / wrapperParentNode.clientWidth * 100
          ),
          channelButtonY: wrapperNode.offsetTop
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
          top: `${coord.y ?? 0}px`,
          left: `${coord.x ?? 100}%`
        }}
      >
        <Link
          prefetch={false}
          href={{
            pathname: '/display/[id]',
            query: { id: 3 }
          }}
          passHref legacyBehavior
        >
          <Button
            type={
              outlineHue != null
                ? 'default'
                : 'primary'
            }
            shape="circle"
            icon={<WavesRight />}
            size="large"
            className={
              outlineHue != null
                ? styles.colorButton
                : styles.button
            }
            id="channelBtn"
          />
        </Link>
        {
          outlineHue != null && (
            <style>{`
              #channelBtn {
                outline-color: hsl(${outlineHue} 100% 50% / 25%);
              }
              #channelBtn:focus, #channelBtn:hover {
                color: hsl(${outlineHue} 100% 73%);
                border-color: hsl(${outlineHue} 100% 73%);
              }
              #channelBtn:active {
                color: hsl(${outlineHue} 65% 52%);
                border-color: hsl(${outlineHue} 65% 52%);
              }
              :where([data-theme=dark]) #channelBtn:focus, :where([data-theme=dark]) #channelBtn:hover {
                color: hsl(${outlineHue} 48% 39%);
                border-color: hsl(${outlineHue} 48% 39%);
              }
              :where([data-theme=dark]) #channelBtn:active {
                color: hsl(${outlineHue} 54% 60%);
                border-color: hsl(${outlineHue} 54% 60%);
              }
            `}</style>
          )
        }
      </div>
    </div>
  )
}

export default ChannelButton
