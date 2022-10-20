import React, { ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import { message } from 'antd'
import { debounce } from 'lodash'
import io from 'socket.io-client'
import { useTranslation } from 'next-i18next'

import { CatalogPair } from '../../service/responses'
import AppContext from '../AppContext'
import { ImageFrameSizes } from '../ImageFrame'
import { AIF, aifFromRawData, aifFromReferredData } from '../ImageFrame/aif'
import ImageViewLayout from '../ImageViewLayout'
import SubtitleBox from './SubtitleBox'
import { parseSubtitle, pickSubtitle } from './SubtitleBox/pickSubtitle'
import TopBar from './TopBar'
import { colorOnSwitch, SizeChangerType, SizeType, zoomIn, zoomInEnabled, zoomOut, zoomOutEnabled } from './zoomLimits'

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
  bitrate: number
  ping: number
}

const Player: React.FC<PlayerProps> = ({ record, subtitle }) => {
  const [playing, setPlaying] = useState(false)
  const [preparing, setPreparing] = useState(false)

  const [unmuted, setUnmuted] = useState(true)
  const [colorOn, setColorOn] = useState(true)
  const [crtEffectOn, setCrtEffectOn] = useState(false)
  const [subtitlesOn, setSubtitlesOn] = useState(true)

  const [aif, setAif] = useState<AIF | null>(null)

  const [playingHandler, setPlayingHandler] = (
    useState<((p: boolean) => void) | null>(null)
  )
  const [sizeChanger, setSizeChanger] = useState<SizeChangerType>()
  const [renderTimer, setRenderTimer] =
    useState<(f: (avgRenderTime: number, lastAifSetTime: number) => number) => void>()

  const [colorOnToggling, setColorOnToggling] = useState(false)
  const [sizeChanging, setSizeChanging] = useState(false)

  const [canvasSizes, setCanvasSizes] = useState<ImageFrameSizes>()

  const [stats, setStats] = useState<PlayerStats>()
  const [fpsReason, setFpsReason] = useState<FpsReason>(FpsReason.ORIGINAL)

  const subtitleArray = useMemo(() => parseSubtitle(subtitle), [subtitle])
  const [currentSubtitle, setCurrentSubtitle] = useState<string>()

  const [audioReady, setAudioReady] = useState(false)
  const audio = useRef<HTMLAudioElement>(null)

  const [errorMessage, setErrorMessage] = useState<string>()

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
    return () => setContext(context => ({
      ...context,
      title: undefined
    }))
  }, [])

  useEffect(() => {
    if (errorMessage != null) {
      void message.error(t(errorMessage, { ns: 'play.err' }))
    }
    setErrorMessage(undefined)
  }, [errorMessage])

  const playerWorker = useCallback((): void => {
    const interframeTime = (
      1000 / (record.catalog.framerate[0] / record.catalog.framerate[1])
    )
    const maxByteRate = 1250000 / 1000 // bytes per second
    const stuckTimeout = 8000
    const minFrameInterval = 10
    const pingInterval = 2000

    let startTime = Date.now()
    let lastUpdateStatsTime = startTime
    let playStartTime = 0
    let lastReqFrame = 0
    let currentFrame = 0
    let lastAifSetTime = 0
    let lastPingTime = 0
    let lastSetAudioTime = 0
    let currentPing = 0
    let avgAnsTime = 0
    let avgRenderTime = 0
    let bitrate = 0
    let sizeChangingFrame = 0
    let firstFrame = 0
    let fps = 0
    let screenSize: SizeType | null = null
    let maxScreenSize = { width: 180, height: 100 }
    let fpsReason = FpsReason.ORIGINAL

    const reqTime: Array<{ n: number, t: number }> = []
    const frameQueue: Array<{ n: number, aif: AIF, referredBy: number[] }> = []

    const errorHandler = (msg: string, ...data: Array<string | number>): void => {
      setErrorMessage(msg)
      console.error(msg, ...data)
    }

    const onResponsed = (n: number, refer: number, buf: ArrayBuffer): void => {
      if (refer != null && !isNaN(refer)) {
        const referree = frameQueue.find(it => it.n === Math.abs(refer))
        if (referree != null) { // else: ignore frame
          if (refer > 0) {
            frameQueue.unshift({
              n,
              aif: aifFromReferredData(buf, referree.aif),
              referredBy: []
            })
          } else {
            frameQueue.unshift({
              n,
              aif: aifFromRawData(buf),
              referredBy: []
            })
          }
          referree.referredBy.splice(referree.referredBy.indexOf(n), 1)
        }
      } else {
        frameQueue.unshift({
          n,
          aif: aifFromRawData(buf),
          referredBy: []
        })
      }

      frameQueue.sort((a, b) => b.n - a.n)

      const prevReqTimes = reqTime.splice(reqTime.findIndex(it => it.n <= n), Infinity)
      const thisReqTime = prevReqTimes[0]?.t
      if (thisReqTime != null && currentPing !== 0) {
        const responseTime = Date.now()
        avgAnsTime = (
          avgAnsTime === 0
            ? responseTime - thisReqTime - currentPing
            : avgAnsTime * 0.2 + (
              responseTime - thisReqTime - currentPing
            ) * 0.8
        )
        bitrate = (
          bitrate === 0
            ? buf.byteLength * 8 / ((responseTime - thisReqTime) / 1000)
            : bitrate * 0.2 + (
              buf.byteLength * 8 / ((responseTime - thisReqTime) / 1000)
            ) * 0.8
        )
      }
    }

    const playingHandler = async (p: boolean): Promise<void> => {
      if (!p) {
        setColorOnToggling(false)
        setSizeChanging(false)
        setPreparing(false)
        setPlaying(false)
        audio.current?.pause()
      } else {
        const audioReady: boolean = await new Promise(resolve => {
          setAudioReady(val => { resolve(val); return val })
        })
        firstFrame = (
          audioReady && audio.current != null
            ? audio.current.currentTime * 1000 / interframeTime
            : currentFrame
        )

        beginPlay()
      }
    }

    setRenderTimer(() => (f: (avgRenderTime: number, lastAifSetTime: number) => number) => {
      avgRenderTime = f(avgRenderTime, lastAifSetTime)
    })
    setSizeChanger(() => (f: (oldScreenSize: SizeType) => SizeType) => {
      maxScreenSize = f(screenSize ?? maxScreenSize)
      screenSize = null
    })
    setPlayingHandler(() => playingHandler)

    const request = async (n: number): Promise<void> => {
      reqTime.unshift({ n, t: Date.now() })

      const colorOn: boolean = await new Promise(resolve => {
        setColorOn(val => { resolve(val); return val })
      })

      let width: number, height: number
      if (screenSize == null) {
        if (sizeChangingFrame === 0) {
          setSizeChanging(true)
          sizeChangingFrame = n + 1
        }
        width = maxScreenSize.width
        height = maxScreenSize.height
      } else {
        width = screenSize.width
        height = screenSize.height
      }

      if (
        frameQueue.length > 0 &&
        frameQueue[0].aif.width === width && frameQueue[0].aif.height === height &&
        frameQueue[0].aif.isMonochrome === !colorOn
      ) {
        frameQueue[0].referredBy.unshift(n)
        socket.timeout(stuckTimeout).emit('fr', width, height, n, frameQueue[0].n, !colorOn)
      } else {
        socket.timeout(stuckTimeout).emit('f', width, height, n, !colorOn)
      }
    }

    const requestCycle = async (): Promise<void> => {
      const frameToRequest = Math.floor((Date.now() - startTime) / interframeTime + firstFrame)
      let nextRequestInterval: number | null = null

      if (frameToRequest <= lastReqFrame) {
        nextRequestInterval = minFrameInterval
      } else if (frameToRequest >= record.catalog.last_frame) {
        await request(record.catalog.last_frame) // last request
        if (playStartTime === 0) endPlay()
      } else {
        lastReqFrame = frameToRequest
        await request(frameToRequest)

        if (lastPingTime === 0 ||
          (Date.now() - lastPingTime > pingInterval && currentPing !== 0)
        ) {
          currentPing = 0
          lastPingTime = Date.now()
          socket.timeout(stuckTimeout).emit('ping')
        } else if (
          currentPing === 0 &&
          Date.now() - lastPingTime > stuckTimeout
        ) {
          netErrHandler()
        }

        nextRequestInterval = await getRequestInterval(colorOn)

        if (playStartTime === 0 && avgAnsTime !== 0) {
          const unmuted: boolean = await new Promise(resolve => {
            setUnmuted(val => { resolve(val); return val })
          })

          playStartTime = Date.now()

          if (audio.current != null) {
            audio.current.currentTime = lastSetAudioTime = (
              firstFrame * interframeTime / 1000
            )
            audio.current.muted = !unmuted
          }

          const feedStarter = (): void => {
            if (
              audio.current != null &&
              Math.abs(audio.current.currentTime - lastSetAudioTime) < 1e-6
            ) {
              if (Date.now() - playStartTime > stuckTimeout) {
                audioErrHandler()
              } else {
                setTimeout(feedStarter, minFrameInterval)
              }
            } else {
              lastSetAudioTime = 0
              setPreparing(false)
              void feedCycle()
            }
          }
          feedStarter()
        }
      }

      if (nextRequestInterval != null) {
        setTimeout(() => {
          setPlaying(playing => {
            if (playing) { void requestCycle() }
            return playing
          })
        }, nextRequestInterval)
      }
    }

    const beginPlay = (): void => {
      startTime = Date.now()
      playStartTime = 0
      lastPingTime = 0
      currentPing = 0
      avgAnsTime = 0
      lastAifSetTime = 0
      lastReqFrame = 0
      avgRenderTime = 0
      bitrate = 0
      screenSize = null
      reqTime.splice(0, Infinity)
      frameQueue.splice(0, Infinity)

      setPreparing(true)
      setPlaying(true)
      if (audio.current != null) {
        audio.current.muted = true
        audio.current.play().catch(() => setUnmuted(false))
      }

      void requestCycle()
    }

    setPreparing(true)
    const socket = io({
      path: '/ax/saam/api/channel-s',
      query: { videoId: record.id }
    })
    socket.on('r', onResponsed)
    socket.on('pingback', () => {
      currentPing = 1 + Date.now() - lastPingTime
    })
    beginPlay()

    const endPlay = (): void => {
      firstFrame = 0
      setColorOnToggling(false)
      setSizeChanging(false)
      setPreparing(false)
      setPlaying(false)
      setPlayingHandler(null)
      socket.disconnect()
    }

    const netErrHandler = debounce(async (): Promise<void> => {
      errorHandler('Network error, playback has been suspended.')
      await playingHandler(false)
    }, 200, { leading: true, trailing: false })

    const audioErrHandler = debounce(async (): Promise<void> => {
      if (audio.current == null) return
      await playingHandler(false)
      audio.current.pause()
      audio.current.currentTime = lastSetAudioTime
      errorHandler(
        'Audio loading can not keep up, please wait a bit and try again.',
        audio.current.currentTime, lastSetAudioTime
      )
    }, 200, { leading: true, trailing: false })

    const syncAudio = async (): Promise<void> => {
      const audioReady: boolean = await new Promise(resolve => {
        setAudioReady(val => { resolve(val); return val })
      })

      const diffThreshold = 0.4
      const virtualStartTime = playStartTime - interframeTime * firstFrame

      if (audioReady && audio.current != null) {
        if (
          Math.abs(
            audio.current.currentTime - (Date.now() - virtualStartTime) / 1000
          ) > diffThreshold
        ) {
          let err = false

          if (Math.abs(audio.current.currentTime - lastSetAudioTime) > 1e-6) {
            let i = 0
            for (; i < 2; i++) {
              lastSetAudioTime = (
                lastSetAudioTime === 0
                  ? (Date.now() - virtualStartTime) / 1000
                  : 1.5 * (Date.now() - virtualStartTime) / 1000 - lastSetAudioTime / 2
              )

              audio.current.currentTime = lastSetAudioTime
              if (Math.abs(audio.current.currentTime - lastSetAudioTime) < diffThreshold) break
            }
            if (i === 2) err = true
          } else {
            err = (
              (Date.now() - virtualStartTime) / 1000 - lastSetAudioTime > stuckTimeout
            )
          }

          if (err) {
            audioErrHandler()
          }
        } else {
          if (Math.abs(audio.current.currentTime - lastSetAudioTime) > 1e-6) {
            lastSetAudioTime = 0
          }
        }
      }
    }

    const feedCycle = (): void => {
      const frameToPresent = (
        Math.floor((Date.now() - playStartTime) / interframeTime + firstFrame)
      )
      const newAifIndex = (
        frameToPresent >= record.catalog.last_frame
          ? frameQueue.length > 0 ? 0 : -1
          : frameQueue.findIndex(it => it.n <= frameToPresent)
      )
      let nextFeedInterval: number | null = null

      if (newAifIndex !== -1) {
        currentFrame = frameQueue[newAifIndex].n
        const newAif = frameQueue[newAifIndex].aif

        if (newAif.height > 0 && newAif.width > 0) { // ignore transmission fault
          lastAifSetTime = performance.now()
          setAif(newAif)
          setColorOn(colorOn => {
            setColorOnToggling(colorOn !== !newAif.isMonochrome)
            return colorOn
          })
          if (currentFrame >= sizeChangingFrame) {
            if (sizeChangingFrame !== 0) {
              setSizeChanging(false)
              sizeChangingFrame = 0
            }
            screenSize = { width: newAif.width, height: newAif.height }
          }
        }

        let dropIndex = frameQueue.length - 1
        for (; dropIndex >= newAifIndex; dropIndex--) {
          if (frameQueue[dropIndex].referredBy.length !== 0) break
        }
        dropIndex += 1
        frameQueue.splice(dropIndex, Infinity)

        if (subtitleArray != null) {
          setCurrentSubtitle(pickSubtitle(
            (currentFrame * interframeTime) / 1000, subtitleArray
          ))
        }

        void syncAudio()

        if (frameQueue.length > 0) {
          nextFeedInterval = (
            (frameQueue[frameQueue.length - 1].n - firstFrame) * interframeTime -
            (Date.now() - playStartTime)
          )
        } else {
          nextFeedInterval = minFrameInterval
        }
      } else {
        if (
          playStartTime !== 0 &&
          frameToPresent >= record.catalog.last_frame
        ) {
          endPlay()
        } else {
          nextFeedInterval = minFrameInterval
        }
      }

      if (nextFeedInterval != null) {
        setTimeout(() => {
          setPlaying(playing => {
            if (playing) { void feedCycle() }
            return playing
          })
        }, nextFeedInterval)
      }

      if (Date.now() - lastUpdateStatsTime > 125 || nextFeedInterval == null) {
        setStats({
          frameNumber: currentFrame, fps, bitrate, ping: currentPing
        })
        setFpsReason(fpsReason)
        lastUpdateStatsTime = Date.now()
      }
    }

    const getRequestInterval = async (colorOn: boolean): Promise<number> => {
      const cellCount = screenSize != null
        ? screenSize.width * screenSize.height
        : 0
      const restrictedSize = Math.max(
        minFrameInterval,
        ((colorOn ? 4 : 1) * cellCount) / maxByteRate
      )

      let ans: number
      const candidates: number[] = [
        avgAnsTime * 0.8,
        interframeTime,
        restrictedSize,
        avgRenderTime
      ]

      if (
        candidates[0] > candidates[1] &&
        candidates[0] > candidates[2] &&
        candidates[0] > candidates[3]
      ) {
        ans = candidates[0]
        fpsReason = FpsReason.NETWORK
      } else if (
        candidates[1] > candidates[2] &&
        candidates[1] > candidates[3]
      ) {
        ans = candidates[1]
        fpsReason = FpsReason.ORIGINAL
      } else if (
        candidates[2] > candidates[3]
      ) {
        ans = candidates[2]
        fpsReason = FpsReason.RESTRICTED
      } else {
        ans = candidates[3]
        fpsReason = FpsReason.RENDER
      }

      fps = 1000 / ans
      return ans
    }
  }, [record, subtitleArray])

  function blankPlayingHandler (play: boolean): void {
    if (play) {
      void playerWorker()
    }
  }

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
        onPlay={() => { if (!preparing) (playingHandler ?? blankPlayingHandler)(true) }}
        onPause={() => { if (!preparing) (playingHandler ?? blankPlayingHandler)(false) }}
        ref={audio}
      >
        <source
          src={`/ax/saam/api/audio/${encodeURIComponent(record.id)}`}
          type="audio/mpeg"
        />
      </audio>
      <ImageViewLayout
        topBar={
          <TopBar
            {...{
              record,
              playing,
              setPlaying: playingHandler ?? blankPlayingHandler,
              preparing,
              zoomOut: () => zoomOut(sizeChanger),
              zoomIn: () => zoomIn(sizeChanger),
              zoomOutEnabled: zoomOutEnabled(aif),
              zoomInEnabled: zoomInEnabled(aif),
              sizeChanging,
              audioReady,
              unmuted,
              setUnmuted: (val) => {
                setUnmuted(val)
                if (audio.current != null) {
                  audio.current.muted = !val
                  if (playing) audio.current.play().catch(() => setUnmuted(false))
                }
                return val
              },
              colorOn,
              setColorOn: (val) => colorOnSwitch(val, setColorOn, aif, sizeChanger),
              colorOnToggling,
              crtEffectOn,
              setCrtEffectOn,
              subtitleEnabled: subtitleArray != null,
              subtitlesOn,
              setSubtitlesOn,
              aif,
              stats,
              fpsReason
            }}
          />
        }
        imageFrameProps={{
          aifData: aif,
          renderTimer: () => {
            renderTimer?.(
              (avgRenderTime, lastAifSetTime) => (
                lastAifSetTime === 0
                  ? 0
                  : avgRenderTime === 0
                    ? performance.now() - lastAifSetTime
                    : avgRenderTime * 0.2 + (performance.now() - lastAifSetTime) * 0.8
              )
            )
          },
          onResize: setCanvasSizes
        }}
        aifWrapper={(aifNode: ReactNode): ReactNode => (
          <>
            {aifNode}
            {(canvasSizes != null) && (
              <SubtitleBox
                visible={subtitlesOn}
                canvasSizes={canvasSizes}
              >
                {currentSubtitle}
              </SubtitleBox>
            )}
          </>
        )}
      />
    </>
  )
}

export default Player
