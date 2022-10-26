import React, { ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import { message } from 'antd'
import { debounce } from 'lodash'
import { useTranslation } from 'next-i18next'
import io from 'socket.io-client'

import { CatalogPair } from '../../service/responses'
import AppContext from '../AppContext'
import { ImageFrameSizes } from '../ImageFrame'
import { AIF, aifFromRawData, aifFromReferredData } from '../ImageFrame/aif'
import ImageViewLayout from '../ImageViewLayout'
import SubtitleBox from './SubtitleBox'
import { parseSubtitle, pickSubtitle } from './SubtitleBox/pickSubtitle'
import TopBar from './TopBar'
import { colorOnSwitch, SizeChangerType, SizeType, zoomIn, zoomInEnabled, zoomOut, zoomOutEnabled } from './zoomLimits'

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
    return () => setContext(context => ({
      ...context,
      title: undefined
    }))
  }, [])

  useEffect(() => {
    if (errorMessage != null) {
      void message.warning(t(errorMessage, { ns: 'play.err' }))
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
    const statsInterval = 250
    const audioDriftThreshold = 200

    let startTime = Date.now()
    let lastUpdateStatsTime = 0
    let playStartTime = 0
    let lastReqFrame = 0
    let currentFrame = 0
    let ongoingFrameCount = 0
    let lastAifSetTime = 0
    let lastPingTime = 0
    let lastSetAudioTime = 0
    let audioActiveTests = 0
    let audioFollowingTests = 0
    let audioDrift = 0
    let currentPing = 0
    let avgAnsTime = 0
    let avgRenderTime = 0
    let bitrate = 0
    let sizeChangingFrame = 0
    let firstFrame = 0
    let fps = 0
    let screenSize: SizeType | null = null
    let maxScreenSize = { width: 160, height: 90 }
    let fpsReason = FpsReason.ORIGINAL

    const reqTime: Array<{ n: number, t: number }> = []
    const frameQueue: Array<{ n: number, aif: AIF, referredBy: number[] }> = []

    const errorHandler = (msg: string, ...data: Array<string | number>): void => {
      setErrorMessage(msg)
      console.warn(msg, ...data)
    }

    const onResponsed = (n: number, refer: number, buf: ArrayBuffer): void => {
      if (refer != null && !Number.isNaN(refer)) {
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
        }
      } else {
        frameQueue.unshift({
          n,
          aif: aifFromRawData(buf),
          referredBy: []
        })
      }

      frameQueue.sort((a, b) => b.n - a.n)

      const prevReqTimeIndex = reqTime.findIndex(it => it.n <= n)
      const thisReqTime = reqTime[prevReqTimeIndex]?.t
      if (prevReqTimeIndex !== -1) {
        reqTime.length = prevReqTimeIndex
      }

      if (thisReqTime != null && currentPing !== 0) {
        const responseTime = Date.now()
        bitrate = (
          bitrate === 0
            ? buf.byteLength * 8 / ((responseTime - thisReqTime + 1) / 1000)
            : bitrate * 0.2 + (
              buf.byteLength * 8 / ((responseTime - thisReqTime + 1) / 1000)
            ) * 0.8
        )
        avgAnsTime = (
          avgAnsTime === 0
            ? responseTime - thisReqTime - currentPing
            : avgAnsTime * 0.2 + (
              responseTime - thisReqTime - currentPing
            ) * 0.8
        )
      }
    }

    const playingHandler = async (p: boolean): Promise<void> => {
      const playing: boolean = await new Promise(resolve => {
        setPlaying(val => { resolve(val); return val })
      })

      if (playing && !p) {
        setColorOnToggling(false)
        setSizeChanging(false)
        setPreparing(false)
        setPlaying(false)
        if (audio.current != null) {
          audio.current.pause()
          audio.current.currentTime = lastSetAudioTime = (
            currentFrame * interframeTime / 1000
          )
        }
      } else if (!playing && p) {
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
        avgAnsTime,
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
      return ans * 0.9
    }

    const requestCycle = async (): Promise<void> => {
      const frameToRequest = (
        Math.floor((Date.now() - startTime) / interframeTime + firstFrame)
      )
      let nextRequestInterval: number | null = null

      if (frameToRequest <= lastReqFrame) {
        nextRequestInterval = minFrameInterval
      } else if (frameToRequest >= record.catalog.last_frame) {
        await request(record.catalog.last_frame) // last request
        if (playStartTime === 0) endPlay()
      } else {
        if (frameToRequest - lastReqFrame < 3) {
          for (let i = lastReqFrame + 1; i <= frameToRequest; i++) {
            void request(i)
          }
        } else {
          void request(lastReqFrame)
        }
        lastReqFrame = frameToRequest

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
          void feedStart()
        }
      }

      if (nextRequestInterval != null) {
        const playing: boolean = await new Promise(resolve => {
          setPlaying(val => { resolve(val); return val })
        })
        if (playing) {
          setTimeout(() => {
            void requestCycle()
          }, nextRequestInterval)
        }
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
      ongoingFrameCount = 0
      lastUpdateStatsTime = 0
      bitrate = 0
      screenSize = null
      reqTime.length = 0
      frameQueue.length = 0

      setPreparing(true)
      setPlaying(true)
      if (audio.current != null) {
        audio.current.muted = true
        audio.current.play().catch(() => setUnmuted(false))
        audio.current.currentTime = lastSetAudioTime = (
          firstFrame * interframeTime / 1000
        )
        firstFrame = (
          audio.current.currentTime * 1000 / interframeTime
        )
      }

      void requestCycle()
    }

    setPreparing(true)
    void fetch(
      'https://srv.strear.cc/ax/saam/api/channel-s',
      { mode: 'no-cors' }
    )
    const socket = io(
      'srv.strear.cc',
      {
        path: '/ax/saam/api/channel-s',
        query: { videoId: record.id },
        transports: ['websocket']
      }
    )
    socket.on('r', onResponsed)
    socket.on('pingback', () => {
      currentPing = 1 + Date.now() - lastPingTime
    })
    beginPlay()

    const endPlay = (): void => {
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
      errorHandler(
        'Audio loading can not keep up, please wait a bit and try again.',
        audio.current.currentTime, lastSetAudioTime,
        (Date.now() - (playStartTime - interframeTime * firstFrame)) / 1000
      )

      audio.current.currentTime = lastSetAudioTime
    }, 200, { leading: true, trailing: false })

    const syncAudio = async (): Promise<void> => {
      const audioReady: boolean = await new Promise(resolve => {
        setAudioReady(val => { resolve(val); return val })
      })

      const virtualStartTime = playStartTime - interframeTime * firstFrame

      if (audioReady && audio.current != null) {
        const assumingTime = (): number => (Date.now() - virtualStartTime) / 1000
        let err = false
        audioDrift = audio.current.currentTime - assumingTime()

        // console.log(
        //   [audio.current.currentTime, lastSetAudioTime, assumingTime(), playStartTime]
        //     .map(n => n.toFixed(6)).join(' '),
        //   audioFollowingTests, audioActiveTests, firstFrame
        // )

        if (audioActiveTests < 15) {
          if (audio.current.currentTime - assumingTime() > audioDriftThreshold / 1000) {
            err = true
          } else if (Math.abs(audio.current.currentTime - lastSetAudioTime) > 1e-6) {
            playStartTime = (
              Date.now() - (
                audio.current.currentTime - interframeTime * firstFrame / 1000
              ) * 1000
            )
            lastSetAudioTime = audio.current.currentTime
            audioActiveTests++
          } else if (
            (
              assumingTime() - audio.current.currentTime >
              2 * audioDriftThreshold / 1000
            ) || (
              assumingTime() - lastSetAudioTime >
              2 * audioDriftThreshold / 1000
            )
          ) {
            err = true
          }
        } else {
          if (Math.abs(audio.current.currentTime - lastSetAudioTime) > 1e-6) {
            if (
              Math.abs(audioDrift) > audioDriftThreshold / 1000 &&
              !(
                audioFollowingTests !== 0 &&
                audio.current.currentTime < lastSetAudioTime + 0.5 &&
                audioDrift > 0
              )
            ) {
              let i = 0

              for (; i < 2; i++) {
                audio.current.currentTime = lastSetAudioTime = (
                  audioFollowingTests === 0 || audio.current.currentTime > lastSetAudioTime + 0.5
                    ? assumingTime()
                    : assumingTime() + Math.max(
                      0, 0.618 * (assumingTime() - lastSetAudioTime)
                    )
                )

                if (
                  Math.abs(
                    audio.current.currentTime - lastSetAudioTime
                  ) < audioDriftThreshold / 1000
                ) {
                  audioFollowingTests = 1
                  break
                }
              }

              if (i === 2) err = true
            } else {
              if (audioFollowingTests !== 0) {
                if (audioFollowingTests > 36) {
                  audioFollowingTests = 0
                  playStartTime = (
                    Date.now() - (
                      audio.current.currentTime - interframeTime * firstFrame / 1000
                    ) * 1000
                  )
                } else {
                  audioFollowingTests++
                }
              }
            }
          } else {
            err = (
              assumingTime() - lastSetAudioTime > stuckTimeout
            )
          }
        }

        if (err) {
          audioErrHandler()
        }
      }
    }

    const feedStart = async (): Promise<void> => {
      if (audio.current != null) {
        const unmuted: boolean = await new Promise(resolve => {
          setUnmuted(val => { resolve(val); return val })
        })
        audio.current.currentTime = lastSetAudioTime = (
          firstFrame * interframeTime / 1000
        )
        audio.current.muted = !unmuted
      }

      playStartTime = Date.now()

      const followAudioStart = (): void => {
        if (
          audio.current !== null &&
          Math.abs(audio.current.currentTime - lastSetAudioTime) > 1e-6
        ) {
          audioFollowingTests = 0
          lastSetAudioTime = audio.current?.currentTime ?? 0
          audioActiveTests++

          if (audioActiveTests > 1) {
            currentFrame = firstFrame
            setPreparing(false)
            void feedCycle()
            return
          }
        } else if (Date.now() - playStartTime > stuckTimeout) {
          audioErrHandler()
          return
        }

        setTimeout(followAudioStart, 1)
      }

      audioActiveTests = 0
      lastSetAudioTime = audio.current?.currentTime ?? 0
      followAudioStart()
    }

    const feedCycle = async (): Promise<void> => {
      const frameToPresent = (
        Math.floor((Date.now() - playStartTime) / interframeTime + firstFrame)
      )
      let nextFeedInterval: number | null = null

      const newAifIndex = (
        frameToPresent >= record.catalog.last_frame
          ? frameQueue.length > 0 ? 0 : -1
          : frameQueue.findIndex(it => it.n <= frameToPresent)
      )
      if (newAifIndex !== -1) {
        const newFrame = frameQueue[newAifIndex].n
        const newAif = frameQueue[newAifIndex].aif

        if (
          newFrame > currentFrame &&
          newAif.height > 0 && newAif.width > 0 // ignore transmission fault
        ) {
          lastAifSetTime = performance.now()
          setAif(newAif)
          setColorOn(colorOn => {
            setColorOnToggling(colorOn !== !newAif.isMonochrome)
            return colorOn
          })
          currentFrame = newFrame
          ongoingFrameCount++

          if (currentFrame >= sizeChangingFrame) {
            if (sizeChangingFrame !== 0) {
              setSizeChanging(false)
              sizeChangingFrame = 0
              screenSize = { width: newAif.width, height: newAif.height }
            }
          }
        }

        let dropIndex = frameQueue.length - 1
        for (; dropIndex >= newAifIndex; dropIndex--) {
          if (
            frameQueue[dropIndex].referredBy.length !== 0 &&
            frameQueue[dropIndex].referredBy.findIndex(n => n > currentFrame) !== -1
          ) {
            break
          }
        }
        dropIndex += 1
        frameQueue.length = dropIndex

        if (subtitleArray != null) {
          setCurrentSubtitle(pickSubtitle(
            (currentFrame * interframeTime) / 1000, subtitleArray
          ))
        }

        if (frameQueue.length > 0) {
          nextFeedInterval = Math.max(
            minFrameInterval,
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

      void syncAudio()

      if (nextFeedInterval != null) {
        const playing: boolean = await new Promise(resolve => {
          setPlaying(val => { resolve(val); return val })
        })
        if (playing) {
          setTimeout(() => {
            void feedCycle()
          }, nextFeedInterval)
        }
      }

      if (
        Date.now() - lastUpdateStatsTime > statsInterval ||
        nextFeedInterval == null
      ) {
        setStats({
          frameNumber: currentFrame,
          fps,
          bitrate,
          audioDrift,
          skippedFrames: currentFrame - firstFrame - ongoingFrameCount,
          ping: currentPing
        })
        setFpsReason(fpsReason)
        lastUpdateStatsTime = Date.now()
      }
    }
  }, [record, subtitleArray])

  function blankPlayingHandler (play: boolean): void {
    if (play) {
      setPlaying(playing => {
        if (!playing) {
          void playerWorker()
        }
        return playing
      })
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
        className={styles.hiddenAudio}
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
              aifRef,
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
        topBarContentClass={styles.topBarContent}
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
          onResize: setCanvasSizes,
          crtEffect: crtEffectOn
        }}
        aifClass={crtEffectOn ? styles.aifCrt : undefined}
        aifWrapper={(aifNode): ReactNode => (
          <div
            className={
              crtEffectOn
                ? styles.aifBoundary + ' ' + styles.aifBoundaryCrt
                : styles.aifBoundary
            }
          >
            {aifNode(aifRef)}
            {(canvasSizes != null) && (
              <SubtitleBox
                visible={subtitlesOn}
                canvasSizes={canvasSizes}
              >
                {currentSubtitle}
              </SubtitleBox>
            )}
          </div>
        )}
      />
    </>
  )
}

export default Player
