import React, { useEffect, useRef } from 'react'

import { Button } from 'antd'
import { WavesRight } from '@icon-park/react'
import { useRouter } from 'next/router'

import { useAppContext } from '../../AppContext'

import styles from './index.module.scss'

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

  const router = useRouter()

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
            id="channelButton"
            onClick={() => {
              void router.push({
                pathname: '/display/[id]',
                query: { id: 3 }
              })
            }}
          />
        {
          outlineHue != null && (
            <style>{`
              #channelButton {
                outline-color: hsl(${outlineHue} 100% 50% / 25%);
              }
              #channelButton:focus, #channelButton:hover {
                color: hsl(${outlineHue} 100% 73%);
                border-color: hsl(${outlineHue} 100% 73%);
              }
              #channelButton:active {
                color: hsl(${outlineHue} 65% 52%);
                border-color: hsl(${outlineHue} 65% 52%);
              }
              :where([data-theme=dark]) #channelButton:focus, :where([data-theme=dark]) #channelButton:hover {
                color: hsl(${outlineHue} 48% 39%);
                border-color: hsl(${outlineHue} 48% 39%);
              }
              :where([data-theme=dark]) #channelButton:active {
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
