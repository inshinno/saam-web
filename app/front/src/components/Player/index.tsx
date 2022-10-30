import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import { message } from 'antd'
import { useTranslation } from 'next-i18next'

import { CatalogPair } from '../../service/responses'
import AppContext from '../AppContext'
import ImageFrame, { ImageFrameSizes } from '../ImageFrame'
import { AIF } from '../ImageFrame/aif'
import TopBarLayout from '../TopBarLayout'
import SubtitleBox from './SubtitleBox'
import { parseSubtitle } from './SubtitleBox/pickSubtitle'
import TopBar from './TopBar'
import { colorOnSwitch, zoomIn, zoomInEnabled, zoomOut, zoomOutEnabled } from './zoomLimits'
import getPlayerWorker, { WorkerCalls } from './playerWorker'

import styles from './index.module.scss'

interface PlayerProps {
  record: CatalogPair
  subtitle?: string
}

export enum FpsReason {
  NETWORK = 'network',
  ORIGINAL = 'original',
  RENDER = 'render',
  RESTRICTED = 'restricted'
}

export interface PlayerStats {
  frameNumber: number
  fps: number
  fpsReason: FpsReason
  bitrate: number
  audioDrift: number
  skippedFrames: number
  ping: number
}

const Player: React.FC<PlayerProps> = ({ record, subtitle }) => {
  const [playing, setPlaying] = useState(false)
  const [preparing, setPreparing] = useState(false)

  const [unmuted, setUnmuted] = useState(true)
  const [colorOn, setColorOn] = useState(true)
  const [crtEffectOn, setCrtEffectOn] = useState(false)
  const [subtitlesOn, setSubtitlesOn] = useState(true)

  const [aif, setAif] = useState<AIF>()

  const [workerCalls, setWorkerCalls] = useState<WorkerCalls>()

  const [colorOnToggling, setColorOnToggling] = useState(false)
  const [sizeChanging, setSizeChanging] = useState(false)

  const [canvasSizes, setCanvasSizes] = useState<ImageFrameSizes>()

  const [stats, setStats] = useState<PlayerStats>()

  const subtitleArray = useMemo(() => parseSubtitle(subtitle), [subtitle])
  const [currentSubtitle, setCurrentSubtitle] = useState<string>()

  const [audioReady, setAudioReady] = useState(false)
  const audio = useRef<HTMLAudioElement>(null)

  const [errorMessage, setErrorMessage] = useState<string>()

  const aifRef = useRef<HTMLCanvasElement>(null)

  const ac = useContext(AppContext)
  if (ac == null) {
    throw new Error('missing AppContext')
  }
  const { 1: setContext } = ac

  const { t } = useTranslation()

  useEffect(() => {
    setContext(context => ({
      ...context,
      title: record.catalog.name
    }))

    const toggleFullscreen = (): void => {
      if (document.fullscreenElement != null) {
        void document.exitFullscreen()
      } else {
        const aifBoundary = document.getElementById('aifBoundary')
        void aifBoundary?.requestFullscreen()
      }
    }

    const keyListener = (e: KeyboardEvent): void => {
      switch (e.key) {
        case ' ':
          if (document.activeElement === document.body) {
            e.preventDefault()
            document.getElementById('playButton')?.click()
          }
          break

        case 'F11':
          e.preventDefault()
          toggleFullscreen()
          break
      }
    }

    const aifNode = aifRef.current
    const aifMouseListener = (e: MouseEvent): void => {
      if (e.detail >= 2) {
        e.preventDefault()
        toggleFullscreen()
      }
    }

    document.addEventListener('keydown', keyListener)
    aifNode?.addEventListener('mousedown', aifMouseListener)

    return () => {
      document.removeEventListener('keydown', keyListener)
      aifNode?.removeEventListener('mousedown', aifMouseListener)
    }
  }, [])

  useEffect(() => {
    if (errorMessage != null) {
      void message.warning(t(errorMessage, { ns: 'play.err' }))
    }
    setErrorMessage(undefined)
  }, [errorMessage])

  useEffect(() => {
    workerCalls?.closureStatesHandler({ playing, audioReady, colorOn, unmuted })
  }, [playing, audioReady, colorOn, unmuted])

  const playerWorker = getPlayerWorker(
    record, subtitleArray, audio,
    setErrorMessage, setColorOnToggling, setSizeChanging, setPreparing, setPlaying,
    setUnmuted, setWorkerCalls,
    setAif, setCurrentSubtitle, setStats
  )

  const playingHandler = useCallback((play: boolean): void => {
    setPlaying(play)
    if (workerCalls != null) {
      workerCalls.playingHandler(play)
    } else if (play) {
      void playerWorker({ playing: play, audioReady, colorOn, unmuted })
    }
  }, [workerCalls, playerWorker])

  useEffect(() => {
    setAudioReady((audio.current?.readyState ?? 0) >= 3) // HAVE_FUTURE_DATA
    const a = audio.current
    return () => {
      if (a != null) a.srcObject = null
    }
  }, [])

  return (
    <>
      <audio
        preload="auto"
        loop={false}
        onLoadedMetadata={() => { setAudioReady(true) }}
        onCanPlay={() => { setAudioReady(true) }}
        onWaiting={() => { setAudioReady(false) }}
        onPlay={() => {
          if (!preparing) playingHandler(true)
        }}
        onPause={() => {
          if (!preparing) playingHandler(false)
        }}
        className={styles.hiddenAudio}
        ref={audio}
      >
        <source
          src={`/ax/saam/api/audio/${encodeURIComponent(record.id)}`}
          type="audio/mpeg"
        />
      </audio>
      <TopBarLayout
        topBar={
          <TopBar
            {...{
              aifRef,
              record,
              playing,
              setPlaying: playingHandler,
              preparing,
              zoomOut: useCallback(
                () => zoomOut(workerCalls?.sizeChanger), [zoomOut, workerCalls]
              ),
              zoomIn: useCallback(
                () => zoomIn(workerCalls?.sizeChanger), [zoomIn, workerCalls]
              ),
              zoomOutEnabled: useMemo(
                () => aif == null ? false : zoomOutEnabled(aif.width, aif.height),
                [zoomOutEnabled, aif?.width, aif?.height]
              ),
              zoomInEnabled: useMemo(
                () => aif == null ? false : zoomInEnabled(aif.width, aif.height, aif.isMonochrome),
                [zoomOutEnabled, aif?.width, aif?.height, aif?.isMonochrome]
              ),
              sizeChanging,
              audioReady,
              unmuted,
              setUnmuted: useCallback((val) => {
                setUnmuted(val)
                if (audio.current != null) {
                  audio.current.muted = !val
                  if (playing) audio.current.play().catch(() => setUnmuted(false))
                }
              }, [audio, setUnmuted]),
              colorOn,
              setColorOn: useCallback(
                (val) => colorOnSwitch(val, setColorOn, aif, workerCalls?.sizeChanger),
                [colorOnSwitch, setColorOn, aif?.width, aif?.height, workerCalls]
              ),
              colorOnToggling,
              crtEffectOn,
              setCrtEffectOn,
              subtitleEnabled: subtitleArray != null,
              subtitlesOn,
              setSubtitlesOn,
              aif,
              stats,
              fpsReason: stats?.fpsReason ?? FpsReason.ORIGINAL
            }}
          />
        }
        topBarContentClass={styles.topBarContent}
      >
        <div
          id="aifBoundary"
          className={
            crtEffectOn
              ? styles.aifBoundary + ' ' + styles.aifBoundaryCrt
              : styles.aifBoundary
          }
        >
          <ImageFrame
            className={crtEffectOn ? styles.aifCrt : styles.aif}
            ref={aifRef}
            aifData={aif}
            renderTimer={workerCalls?.renderTimer}
            onResize={(newSize) => {
              if (Object.keys(newSize).some(key => newSize[key] !== canvasSizes?.[key])) {
                setCanvasSizes(newSize)
              }
            }}
            crtEffect={crtEffectOn}
          />
          {(canvasSizes != null) && (
            <SubtitleBox
              visible={subtitlesOn}
              canvasSizes={canvasSizes}
              crtEffectOn={crtEffectOn}
            >
              {currentSubtitle}
            </SubtitleBox>
          )}
        </div>
      </TopBarLayout>
    </>
  )
}

export default Player
