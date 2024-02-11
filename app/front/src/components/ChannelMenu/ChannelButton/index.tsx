import React, { useEffect, useRef, useState } from 'react'

import { WavesRight } from '@icon-park/react'
import { Button } from 'antd'

import ChannelMenu from '..'
import { useAppContext } from '../../AppContext'

import styles from './index.module.scss'

interface ChannelButtonProps {
  currentCatalogId?: string
  themeHue?: number
  className?: string
}

const ChannelButton: React.FC<ChannelButtonProps> = ({
  currentCatalogId, themeHue, className
}) => {
  const { context, updateContext } = useAppContext()

  const [menuOpen, setMenuOpen] = useState(false)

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

    return () => { updateContext({ channelButtonCoordUpdater: undefined }) }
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
          top: `${context.channelButtonY ?? 0}px`, //  in pixels
          left: `${context.channelButtonX ?? 100}%` // in percentage
        }}
      >
        <Button
          type={
            themeHue != null
              ? 'default'
              : 'primary'
          }
          shape="circle"
          icon={<WavesRight />}
          size="large"
          className={
            themeHue != null
              ? styles.colorButton
              : styles.button
          }
          id="channelButton"
          onClick={() => {
            setMenuOpen(true)
          }}
        />
        {
          themeHue != null && (
            <style>{`
              #channelButton {
                box-shadow: 0 0 0 3pt hsl(${themeHue} 100% 50% / 25%);
              }
              #channelButton:focus, #channelButton:hover {
                color: hsl(${themeHue} 100% 73%);
                border-color: hsl(${themeHue} 100% 73%);
              }
              #channelButton:active {
                color: hsl(${themeHue} 65% 52%);
                border-color: hsl(${themeHue} 65% 52%);
              }
              :where([data-theme=dark]) #channelButton:focus, :where([data-theme=dark]) #channelButton:hover {
                color: hsl(${themeHue} 48% 39%);
                border-color: hsl(${themeHue} 48% 39%);
              }
              :where([data-theme=dark]) #channelButton:active {
                color: hsl(${themeHue} 54% 60%);
                border-color: hsl(${themeHue} 54% 60%);
              }
            `}</style>
          )
        }
      </div>

      <ChannelMenu
        open={menuOpen}
        closeHandler={() => { setMenuOpen(false) }}
        currentCatalogId={currentCatalogId}
        themeHue={themeHue}
      />
    </div>
  )
}

export default ChannelButton
