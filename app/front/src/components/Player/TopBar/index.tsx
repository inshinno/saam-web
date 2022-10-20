import React, { useEffect, useMemo, useState } from 'react'

import { Button, Popover, Space, Switch, Tooltip, Typography } from 'antd'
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
  aif: AIF | null
  stats?: PlayerStats
  fpsReason: FpsReason
}

const TopBar: React.FC<TopBarProps> = ({
  record,
  playing, setPlaying, preparing,
  zoomOut, zoomIn, zoomOutEnabled, zoomInEnabled, sizeChanging,
  audioReady, unmuted, setUnmuted, colorOn, setColorOn, colorOnToggling,
  crtEffectOn, setCrtEffectOn, subtitleEnabled, subtitlesOn, setSubtitlesOn,
  aif, stats, fpsReason
}) => {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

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

  return (
    <>
      <Space wrap className={styles.topBarContent}>
        {useMemo(() => mounted && (
          <Popover
            content={<InfoCard record={record} />}
            placement="bottomLeft"
            overlayClassName={styles.popoverNoPadding}
            trigger={['click']}
            defaultOpen
          >
            <Tooltip
              placement="bottom"
              title={<Trans ns="play">View video info</Trans>}
            >
              <Button icon={<MovieBoard />} />
            </Tooltip>
          </Popover>
        ), [mounted, record])}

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
              onClick={() => setPlaying(!playing)}
              loading={preparing}
            />
          </Tooltip>
        ), [playing, preparing, setPlaying])}

        <ButtonGroup>
          {useMemo(() => (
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
          ), [playing, preparing, zoomInEnabled, sizeChanging, zoomIn])}

          {useMemo(() => (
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
          ), [playing, preparing, zoomOutEnabled, sizeChanging, zoomOut])}
        </ButtonGroup>

        <div className={styles.switches}>
          {useMemo(() => (
            <Tooltip
              placement="bottom"
              title={
                audioReady && unmuted
                  ? <><Trans ns="play">Audio enabled</Trans></>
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
                  ? <><Trans ns="play">Show colors</Trans></>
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
                  : <><Trans ns="play">CRT effects hidden</Trans></>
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
      </Space>
    </>
  )
}

export default TopBar
