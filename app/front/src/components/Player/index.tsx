import React, { MutableRefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { message } from 'antd'
import { useTranslation } from 'next-i18next'

import { CatalogPair } from '../../service/responses'
import { useAppContext } from '../AppContext'
import ImageFrame, { ImageFrameSizes } from '../ImageFrame'
import { AIF } from '../ImageFrame/aif'
import TopBarLayout from '../TopBarLayout'
import { listenersHook } from './eventListeners'
import getPlayerWorker, { WorkerCalls } from './playerWorker'
import SubtitleBox from './SubtitleBox'
import { parseSubtitle, pickSubtitle } from './SubtitleBox/pickSubtitle'
import TopBar from './TopBar'
import { colorOnSwitch, zoomIn, zoomInEnabled, zoomOut, zoomOutEnabled } from './zoomLimits'

import styles from './index.module.scss'

interface PlayerProps {
  record: CatalogPair
  subtitle?: string
  firstFrame?: AIF
}

export enum FpsReason {
  NETWORK = 'network',
  ORIGINAL = 'original',
  RENDER = 'render',
  RESTRICTED = 'restricted'
}

export type PlayerErrorHandlerType = (
  (msg: string, ...data: Array<string | number>) => void
)

export interface PlayerStats {
  frameNumber: number
  fps: number
  fpsReason: FpsReason
  bitrate: number
  audioDrift: number
  skippedFrames: number
  ping: number
}

export enum AudioState {
  NotExist,
  Loading,
  Ready
}

const Player: React.FC<PlayerProps> = ({ record, subtitle, firstFrame }) => {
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

  const audio: MutableRefObject<HTMLAudioElement | null> = useRef(null)
  const [audioState, setAudioState] = useState(AudioState.Loading)

  const [errorMessage, setErrorMessage] = useState<string>()

  const aifRef = useRef<HTMLCanvasElement>(null)

  const { updateContext } = useAppContext()

  const { t } = useTranslation()
  const [messageApi, messageSlot] = message.useMessage({ top: 75 })

  const errorHandler: PlayerErrorHandlerType = (msg, ...data) => {
    setErrorMessage(msg)
    console.warn(msg, ...data)
  }

  useEffect(() => {
    if (errorMessage != null) {
      void messageApi.warning(t(errorMessage, { ns: 'play.err' }))
    }
    setErrorMessage(undefined)
  }, [errorMessage])

  useEffect(() => {
    updateContext({
      title: record.catalog.name
    })
    playingHandler(false)

    setWorkerCalls(undefined)
    setAif(undefined)
    setStats(undefined)
    setCurrentSubtitle(
      subtitleArray != null ? pickSubtitle(0, subtitleArray) : undefined
    )

    return () => {
      updateContext({ title: undefined })
    }
  }, [record])

  useEffect(() => {
    const a = audio.current
    setAudioState(
      (a?.readyState ?? 0) >= 3 // HAVE_FUTURE_DATA
        ? AudioState.Ready
        : AudioState.Loading
    )
    return () => {
      if (a != null) a.srcObject = null
    }
  }, [record])

  useEffect(listenersHook(aifRef), [])

  const playerWorker = useCallback(
    getPlayerWorker(
      record, subtitleArray, audio,
      errorHandler, setColorOnToggling, setSizeChanging, setPreparing, setPlaying,
      setUnmuted, setWorkerCalls,
      setAif, setCurrentSubtitle, setStats
    ),
    [record, subtitleArray]
  )

  useEffect(() => {
    workerCalls?.closureStatesHandler({
      playing,
      audioState,
      colorOn,
      unmuted
    })
  }, [playing, audioState, colorOn, unmuted])

  const playingHandler = useCallback(
    (play: boolean): void => {
      setPlaying(play)
      if (workerCalls != null) {
        workerCalls.playingHandler(play)
      } else if (play) {
        void playerWorker({
          playing: play,
          audioState,
          colorOn,
          unmuted
        })
      }
    },
    [workerCalls, playerWorker, audioState, colorOn, unmuted]
  )

  return (
    <TopBarLayout
      topBar={
        <>
          <audio
            ref={useCallback((node: HTMLAudioElement | null) => {
              if (audio.current !== undefined) {
                // manually load here, to make sure the onError listener below is called
                node?.load()
                audio.current = node
              }
            }, [])}
            preload="none" // loaded only once, in the ref above
            loop={false}
            onLoadedMetadata={useCallback(() => { setAudioState(AudioState.Ready) }, [])}
            onCanPlay={useCallback(() => { setAudioState(AudioState.Ready) }, [])}
            onWaiting={useCallback(() => { setAudioState(AudioState.Loading) }, [])}
            onPlay={useCallback(() => {
              if (!preparing) playingHandler(true)
            }, [preparing])}
            onPause={useCallback(() => {
              if (!preparing) playingHandler(false)
            }, [preparing])}
            className={styles.hiddenAudio}
          >
            <source
              src={`/ax/saam/api/audio/${encodeURIComponent(record.id)}`}
              type="audio/mpeg"
              onError={useCallback(() => {
                setAudioState(audioState => (
                  audioState === AudioState.Loading
                    ? AudioState.NotExist
                    : audioState
                ))
              }, [])}
            />
          </audio>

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
              audioExists: audioState !== AudioState.NotExist,
              audioReady: audioState === AudioState.Ready,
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
              subtitleExists: subtitleArray != null,
              subtitlesOn,
              setSubtitlesOn,
              aif,
              stats,
              fpsReason: stats?.fpsReason ?? FpsReason.ORIGINAL
            }}
          />
        </>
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
          aifData={aif ?? firstFrame}
          renderTimer={workerCalls?.renderTimer}
          onResize={useCallback((newSize: ImageFrameSizes) => {
            if (Object.keys(newSize).some(key => newSize[key] !== canvasSizes?.[key])) {
              setCanvasSizes(newSize)
            }
          }, [])}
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
      {messageSlot}
    </TopBarLayout>
  )
}

export default Player
