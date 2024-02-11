import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useTranslation } from 'next-i18next'

import { type CatalogPair } from '../../service/interface'
import { hashCode } from '../../utils'
import { useAppContext } from '../AppContext'
import ImageFrame, { type ImageFrameSizes } from '../ImageFrame'
import { type AIF } from '../ImageFrame/aif'
import TopBarLayout from '../TopBarLayout'
import { listenersHook } from './eventListeners'
import getPlayerWorker, { DelayAfterPaused, type WorkerCalls } from './playerWorker'
import SubtitleBox from './SubtitleBox'
import { parseSubtitle, pickSubtitle } from './SubtitleBox/pickSubtitle'
import TopBar from './TopBar'
import { colorOnSwitch, zoomIn, zoomInEnabled, zoomOut, zoomOutEnabled } from './zoomLimits'

import styles from './index.module.scss'
import headerToggle from '../../imports/AppLayout/headerToggle'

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

const HAVE_FUTURE_DATA = 3

interface PlayerProps {
  record: CatalogPair
  subtitle?: string
  firstFrame?: AIF
}

const Player: React.FC<PlayerProps> = ({ record, subtitle, firstFrame }) => {
  const [playing, setPlaying] = useState(false)
  const [preparing, setPreparing] = useState(false)

  const [prevRecord, setPrevRecordHash] = useState<number>()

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

  const audio = useRef<HTMLAudioElement>(null)
  const [audioState, setAudioState] = useState(AudioState.Loading)

  const [errorMessage, setErrorMessage] = useState<string>()

  const aifRef = useRef<HTMLCanvasElement>(null)

  const { context: { messageApi }, updateContext } = useAppContext()

  const { t } = useTranslation('play')

  const errorHandler: PlayerErrorHandlerType = (msg, ...data) => {
    setErrorMessage(msg)
    console.warn(msg, ...data)
  }

  useEffect(() => {
    if (errorMessage != null) {
      messageApi.warning(t(`err.${errorMessage}`))
    }
    setErrorMessage(undefined)
  }, [errorMessage])

  useEffect(() => { // handle route change in player
    const recordHash = hashCode(JSON.stringify(record))

    if (recordHash !== prevRecord) { // ignore routing on same record
      updateContext({
        title: record.catalog.name
      })
      playingHandler(false)
      setWorkerCalls(undefined)

      setTimeout(() => {
        setAif(undefined)
        setStats(undefined)
        setCurrentSubtitle(
          subtitleArray != null ? pickSubtitle(0, subtitleArray) : undefined
        )

        // manually load here, to make sure the onError listener of <source> is called
        audio.current?.load()
        setAudioState(
          (audio.current?.readyState ?? 0) >= HAVE_FUTURE_DATA
            ? AudioState.Ready
            : AudioState.Loading
        )
      }, DelayAfterPaused)

      setPrevRecordHash(recordHash)
    }
  }, [record])

  useEffect(() => { // leaving player
    const a = audio.current
    return () => {
      updateContext({ title: undefined })
      if (a != null) a.srcObject = null
    }
  }, [])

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
        playerWorker({
          playing: play,
          audioState,
          colorOn,
          unmuted
        })
      }
    },
    [workerCalls, playerWorker, audioState, colorOn, unmuted]
  )

  const audioSource = `/ax/saam/api/audio/${encodeURIComponent(record.id)}`

  useEffect(headerToggle, [])

  return (
    <TopBarLayout
      topBar={
        <>
          <audio
            ref={audio}
            preload="none" // loaded only once, in the useEffect above
            loop={false}
            onLoadedMetadata={() => { setAudioState(AudioState.Ready) }}
            onCanPlay={() => { setAudioState(AudioState.Ready) }}
            onWaiting={() => { setAudioState(AudioState.Loading) }}
            onPlay={() => { if (!preparing) playingHandler(true) }}
            onPause={(e) => {
              const a = e.currentTarget
              const endingSoon = a.duration - a.currentTime < 0.2
              if (!preparing && !endingSoon) {
                playingHandler(false)
              }
            }}
            className={styles.hiddenAudio}
          >
            <source
              src={audioSource}
              type="audio/mpeg"
              onError={() => {
                setAudioState(audioState => (
                  audioState === AudioState.Loading
                    ? AudioState.NotExist
                    : audioState
                ))
              }}
            />
          </audio>

          <TopBar
            {...{
              aifRef,
              record,
              playing,
              setPlaying: playingHandler,
              preparing,
              zoomOut: () => { zoomOut(workerCalls?.sizeChanger) },
              zoomIn: () => { zoomIn(workerCalls?.sizeChanger) },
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
              setUnmuted: (val) => {
                if (audio.current != null) {
                  audio.current.muted = !val
                  if (playing) audio.current.play().catch(() => { setUnmuted(false) })
                }
                setUnmuted(val)
              },
              colorOn,
              setColorOn: (val) => { colorOnSwitch(val, setColorOn, aif, workerCalls?.sizeChanger) },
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
          onResize={(newSize: ImageFrameSizes) => {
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
    </TopBarLayout >
  )
}

export default Player
