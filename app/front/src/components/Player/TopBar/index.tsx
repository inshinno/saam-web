import React, { useEffect, useMemo, useRef, useState } from 'react'

import { Button, Popover, Switch, Tooltip, Typography } from 'antd'
import ButtonGroup from 'antd/lib/button/button-group'

import {
  AlignmentVerticalRight, AlignTextBottomOne, BackgroundColor,
  Contrast, FullScreenTwo, Loading, MovieBoard, Music, OffScreenTwo, Pause, PlayOne, SettingComputer,
  TvOne, VolumeMute
} from '@icon-park/react'

import { Trans } from 'react-i18next'

import { FpsReason, PlayerStats } from '..'
import { CatalogPair } from '../../../service/responses'
import { AIF } from '../../ImageFrame/aif'
import InfoCard from '../InfoCard'
import { getStatsText } from './statsText'

import styles from './index.module.scss'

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
  unmuted: boolean
  setUnmuted: (val: boolean) => void
  colorOn: boolean
  setColorOn: (val: boolean) => void
  colorOnToggling: boolean
  crtEffectOn: boolean
  setCrtEffectOn: (val: boolean) => void
  subtitleEnabled: boolean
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
  audioReady, unmuted, setUnmuted, colorOn, setColorOn, colorOnToggling,
  crtEffectOn, setCrtEffectOn, subtitleEnabled, subtitlesOn, setSubtitlesOn,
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
        {useMemo(() => (
          <Text code>
            <Tooltip
              placement="bottomLeft"
              arrowPointAtCenter
              title={
                moreStatsText.map(
                  (it, index) => <span key={index}>{it}<br /></span>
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
            <ButtonGroup>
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
            </ButtonGroup>
          ), [playing, preparing, zoomOutEnabled, sizeChanging, zoomIn, zoomOut])}

          <div className={styles.switches}>
            {useMemo(() => (
              <Tooltip
                placement="bottom"
                title={
                  audioReady && unmuted
                    ? <><Trans ns="play">Audio on</Trans></>
                    : <><Trans ns="play">Muted</Trans></>
                }
              >
                <Switch
                  checkedChildren={<Music />}
                  unCheckedChildren={<VolumeMute />}
                  checked={unmuted}
                  loading={!audioReady}
                  onChange={(checked) => setUnmuted(checked)}
                  size="small"
                  disabled={preparing}
                />
              </Tooltip>
            ), [unmuted, audioReady, setUnmuted, preparing])}

            {useMemo(() => (
              <Tooltip
                placement="bottom"
                title={
                  colorOn
                    ? <><Trans ns="play">Showing colors</Trans></>
                    : <><Trans ns="play">Monochrome</Trans></>
                }
              >
                <Switch
                  checkedChildren={<BackgroundColor />}
                  unCheckedChildren={<Contrast />}
                  checked={colorOn}
                  onChange={(checked) => setColorOn(checked)}
                  size="small"
                  disabled={preparing}
                  loading={colorOnToggling}
                />
              </Tooltip>
            ), [colorOn, colorOnToggling, setColorOn, preparing])}

            {useMemo(() => (
              <Tooltip
                placement="bottom"
                title={
                  crtEffectOn
                    ? <><Trans ns="play">CRT effects applied</Trans></>
                    : <><Trans ns="play">CRT effects off</Trans></>
                }
              >
                <Switch
                  checkedChildren={<TvOne />}
                  unCheckedChildren={<SettingComputer />}
                  checked={crtEffectOn}
                  onChange={(checked) => setCrtEffectOn(checked)}
                  size="small"
                  disabled={preparing}
                />
              </Tooltip>
            ), [crtEffectOn, setCrtEffectOn, preparing])}

            {useMemo(() => (
              <Tooltip
                placement="bottom"
                title={
                  subtitlesOn && subtitleEnabled
                    ? <><Trans ns="play">Subtitles on</Trans></>
                    : <><Trans ns="play">Subtitles off</Trans></>
                }
              >
                <Switch
                  checkedChildren={<AlignTextBottomOne />}
                  unCheckedChildren={<AlignmentVerticalRight />}
                  checked={subtitlesOn && subtitleEnabled}
                  onChange={(checked) => setSubtitlesOn(checked)}
                  size="small"
                  disabled={preparing || !subtitleEnabled}
                />
              </Tooltip>
            ), [subtitlesOn, setSubtitlesOn, subtitleEnabled, preparing])}
          </div>
        </div>
      </div>
    </>
  )
}

export default TopBar
