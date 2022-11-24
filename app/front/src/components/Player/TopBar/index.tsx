import React, { useEffect, useMemo, useRef, useState } from 'react'

import { Button, Popover, Space, Tooltip, Typography } from 'antd'

import {
  FullScreenTwo, Loading, MovieBoard, OffScreenTwo, Pause, PlayOne
} from '@icon-park/react'

import { Trans } from 'next-i18next'

import { FpsReason, PlayerStats } from '..'
import { CatalogPair } from '../../../service/responses'
import { AIF } from '../../ImageFrame/aif'
import InfoCard from '../InfoCard'
import { getStatsText } from './statsText'

import styles from './index.module.scss'
import Settings from './Settings'
import ChannelButton from '../../ChannelMenu/ChannelButton'

const { Text } = Typography

interface TopBarProps {
  aifRef: React.RefObject<HTMLElement>
  record: CatalogPair
  playing: boolean
  setPlaying: (val: boolean) => void
  preparing: boolean
  zoomOut: () => void
  zoomIn: () => void
  zoomOutEnabled: boolean
  zoomInEnabled: boolean
  sizeChanging: boolean
  audioReady: boolean
  audioExists: boolean
  unmuted: boolean
  setUnmuted: (val: boolean) => void
  colorOn: boolean
  setColorOn: (val: boolean) => void
  colorOnToggling: boolean
  crtEffectOn: boolean
  setCrtEffectOn: (val: boolean) => void
  subtitleExists: boolean
  subtitlesOn: boolean
  setSubtitlesOn: (val: boolean) => void
  aif: AIF | undefined
  stats?: PlayerStats
  fpsReason: FpsReason
}

const TopBar: React.FC<TopBarProps> = ({
  aifRef, record,
  playing, setPlaying, preparing,
  zoomOut, zoomIn, zoomOutEnabled, zoomInEnabled, sizeChanging,
  audioReady, audioExists, unmuted, setUnmuted,
  colorOn, setColorOn, colorOnToggling, crtEffectOn, setCrtEffectOn,
  subtitleExists, subtitlesOn, setSubtitlesOn,
  aif, stats, fpsReason
}) => {
  const [sizeObserver, setSizeObserver] = useState<ResizeObserver>()
  const [infoCardOpen, setInfoCardOpen] = useState(false)
  const [startMargin, setStartMargin] = useState(0)
  const ref = useRef<HTMLDivElement>(null)

  const { statsText, moreStatsText } = useMemo(
    () => getStatsText(
      stats?.frameNumber ?? 0,
      stats?.fps ?? (record.catalog.framerate[0] / record.catalog.framerate[1]),
      stats?.bitrate ?? 0,
      stats?.audioDrift ?? 0,
      stats?.skippedFrames ?? 0,
      stats?.ping ?? 0,
      aif,
      record.catalog
    ),
    [stats, aif, record]
  )

  const alignToCrtAif = (): void => {
    if (ref.current != null && aifRef.current != null) {
      setStartMargin(
        Math.max(
          0,
          aifRef.current.getBoundingClientRect().left -
          ref.current.getBoundingClientRect().left
        )
      )
    }
  }

  useEffect(() => {
    let observer = sizeObserver
    if (observer == null) {
      observer = new ResizeObserver(alignToCrtAif)
      setSizeObserver(observer)
    }

    if (crtEffectOn && ref.current != null && aifRef.current != null) {
      alignToCrtAif()
      observer.observe(aifRef.current)
      observer.observe(ref.current)
      return () => observer?.disconnect()
    } else {
      observer.disconnect()
      setStartMargin(0)
    }
  }, [crtEffectOn])

  useEffect(() => { setInfoCardOpen(true) }, [])

  return (
    <>
      <div className={styles.topBarContent} ref={ref}>
        <div className={styles.controls}>
          {useMemo(() => (
            <Popover
              content={<InfoCard record={record} />}
              placement="bottomLeft"
              overlayClassName={styles.popoverNoPadding}
              trigger={['click']}
              open={infoCardOpen}
              onOpenChange={setInfoCardOpen}
            >
              <Tooltip
                placement="bottom"
                title={<Trans ns="play">Video info...</Trans>}
              >
                <Button
                  icon={<MovieBoard />}
                  style={{ marginInlineStart: startMargin }}
                />
              </Tooltip>
            </Popover>
          ), [infoCardOpen, startMargin, record])}

          {useMemo(() => (
            <Tooltip
              placement="bottom"
              title={
                playing
                  ? <><Trans ns="play">Pause</Trans></>
                  : <><Trans ns="play">Play</Trans></>
              }
            >
              <Button
                type="primary" shape="circle" size="large"
                icon={
                  playing
                    ? <Pause theme="filled" />
                    : <PlayOne theme="filled" />
                }
                id="playButton"
                onClick={() => setPlaying(!playing)}
                loading={preparing}
              />
            </Tooltip>
          ), [playing, preparing, setPlaying])}

          {useMemo(() => (
            <Space.Compact>
              <Tooltip
                placement="bottom"
                title={<Trans ns="play">Decrease text size</Trans>}
              >
                <Button
                  type="dashed" icon={<OffScreenTwo />}
                  disabled={!playing || preparing || !zoomInEnabled}
                  loading={sizeChanging} onClick={zoomIn}
                />
              </Tooltip>

              <Tooltip
                placement="bottom"
                title={<Trans ns="play">Increase text size</Trans>}
              >
                <Button
                  type="dashed" icon={<FullScreenTwo />}
                  disabled={!playing || preparing || !zoomOutEnabled}
                  loading={sizeChanging} onClick={zoomOut}
                />
              </Tooltip>
            </Space.Compact>
          ), [playing, preparing, zoomOutEnabled, sizeChanging, zoomIn, zoomOut])}

          {useMemo(() => (
            <Settings
              {...{
                unmuted,
                audioReady,
                audioExists,
                setUnmuted,
                colorOn,
                colorOnToggling,
                setColorOn,
                crtEffectOn,
                setCrtEffectOn,
                subtitlesOn,
                setSubtitlesOn,
                subtitleExists,
                preparing
              }}
            />
          ), [
            unmuted, audioReady, audioExists, setUnmuted,
            colorOn, colorOnToggling, setColorOn,
            crtEffectOn, setCrtEffectOn,
            subtitlesOn, setSubtitlesOn, subtitleExists,
            preparing
          ])}

          {useMemo(() => (
            <Text code className={styles.statsBar}>
              <Tooltip
                placement="bottomLeft"
                arrowPointAtCenter
                title={
                  moreStatsText.map(
                    (it, index) => <span key={index} lang="en">{it}<br /></span>
                  )
                }
                overlayStyle={{
                  maxWidth: 'unset'
                }}
                overlayInnerStyle={{
                  whiteSpace: 'nowrap'
                }}
              >
                <Loading />
              </Tooltip>{' '}
              {statsText}
              [<Trans ns="play.fps" i18nKey={`${fpsReason}`} />]
            </Text>
          ), [statsText, fpsReason, moreStatsText])}
        </div>

        {useMemo(() => (
          <ChannelButton
            className={styles.channelButton}
            currentCatalogId={record.id}
            themeHue={record.catalog.vibrantHue}
          />
        ), [record])}
      </div>
    </>
  )
}

export default TopBar
