import pako from 'pako'
import io from 'socket.io-client'

import { AudioState, FpsReason, type PlayerErrorHandlerType, type PlayerStats } from '.'
import { type CatalogPair, FirstFrameSize, ServerFirstFrame } from '../../service/interface'
import { type AIF, aifFromRawData, aifFromReferredData } from '../ImageFrame/aif'
import { pickSubtitle, type SubtitleCues } from './SubtitleBox/pickSubtitle'
import { type SizeChangerType, type SizeType, zoomInEnabled, zoomOutEnabled } from './zoomLimits'

export interface ClosureStates {
  playing: boolean
  audioState: AudioState
  colorOn: boolean
  unmuted: boolean
}

export interface WorkerCalls {
  renderTimer: (renderTime: number) => void
  sizeChanger: SizeChangerType
  playingHandler: (p: boolean) => void
  closureStatesHandler: (states: ClosureStates) => void
}

type ReactSet<T> = React.Dispatch<React.SetStateAction<T>>

const evalCompressedSize = async (buf: ArrayBuffer): Promise<number> => {
  return await new Promise(resolve => {
    resolve(pako.deflate(new Uint8Array(buf)).byteLength as number)
  })
}

export const DelayAfterPaused = 200

const getPlayerWorker = (
  record: CatalogPair,
  subtitleArray: SubtitleCues | null,
  audio: React.RefObject<HTMLAudioElement | undefined>,
  errorHandler: PlayerErrorHandlerType,
  setColorOnToggling: ReactSet<boolean>,
  setSizeChanging: ReactSet<boolean>,
  setPreparing: ReactSet<boolean>,
  setPlaying: ReactSet<boolean>,
  setUnmuted: ReactSet<boolean>,
  setWorkerCalls: ReactSet<WorkerCalls | undefined>,
  setAif: ReactSet<AIF | undefined>,
  setCurrentSubtitle: ReactSet<string | undefined>,
  setStats: ReactSet<PlayerStats | undefined>
): (initialStates: ClosureStates) => void =>
  (initialStates: ClosureStates): void => {
    const MaxByteRate = 1250000 / 1000 // bytes per second
    const StuckTimeout = 8000
    const MinFrameInterval = 10
    const PingInterval = 2000
    const StatsUpdateInterval = 250
    const AudioDriftThreshold = 200
    const FeedDelay = 2000

    const interframeTime = (
      1000 / (record.catalog.framerate[0] / record.catalog.framerate[1])
    )

    let startTime = Date.now()
    let lastUpdateStatsTime = 0
    let playStartTime = 0
    let lastReqFrame = 0
    let currentFrame = 0
    let pastFrameCount = 0
    let lastAifSetTime = 0
    let lastPingTime = 0
    let lastSetAudioTime = 0
    let audioActiveTests = 0
    let audioFollowingTests = 0
    let audioDrift = 0
    let currentPing = 0
    let avgAnsTime = 0
    let avgRenderTime = 0
    let calcBitrate: () => Promise<number> = async () => 0
    let sizeChangingFrame = 0
    let firstFrame = ServerFirstFrame
    let fps = 0
    let screenSize: SizeType | null = null
    let maxScreenSize = { width: FirstFrameSize[0], height: FirstFrameSize[1] }
    let fpsReason = FpsReason.ORIGINAL
    let { playing, audioState, colorOn, unmuted } = initialStates

    const reqTime: Array<{ n: number, t: number }> = []
    const frameQueue: Array<{ n: number, aif: AIF, referredBy: number[] }> = []

    const playingHandler = (p: boolean): void => {
      if (playing === p) return
      playing = p

      if (!p) {
        setColorOnToggling(false)
        setSizeChanging(false)
        setPreparing(false)
        setPlaying(false)

        if (audioState !== AudioState.NotExist && audio.current != null) {
          audio.current.pause()
          audio.current.currentTime = lastSetAudioTime = (
            currentFrame * interframeTime / 1000
          )
        }
      } else {
        firstFrame = (
          audioState === AudioState.Ready && audio.current != null
            ? audio.current.currentTime * 1000 / interframeTime + ServerFirstFrame
            : currentFrame
        )

        beginPlay()
      }
    }

    setWorkerCalls({
      renderTimer: (renderTime: number) => {
        // t: one WebGL cost + half React delay
        const t = (renderTime + performance.now() - lastAifSetTime) / 2
        avgRenderTime = (
          lastAifSetTime === 0
            ? 0
            : avgRenderTime === 0
              ? t
              : avgRenderTime * 0.2 + t * 0.8
        )
      },
      sizeChanger: (f: (oldScreenSize: SizeType) => SizeType) => {
        maxScreenSize = f(screenSize ?? maxScreenSize)
        screenSize = null
      },
      playingHandler,
      closureStatesHandler: (states: ClosureStates) => {
        ({ playing, audioState, colorOn, unmuted } = states)
      }
    })

    const requestCycle = (): void => {
      const frameToRequest = (
        Math.floor((Date.now() - startTime) / interframeTime + firstFrame)
      )
      let nextRequestInterval: number | null = null

      if (frameToRequest <= lastReqFrame) {
        nextRequestInterval = MinFrameInterval
      } else if (frameToRequest >= record.catalog.last_frame) {
        request(record.catalog.last_frame) // last request

        if (playStartTime === 0) {
          const startBroker = (): void => {
            if (frameQueue.length > 0) {
              feedStart()
            } else if (
              Date.now() - startTime > StuckTimeout
            ) {
              netErrHandler()
            } else {
              setTimeout(startBroker, MinFrameInterval)
            }
          }
          startBroker()
        }
      } else {
        if (frameToRequest - lastReqFrame < 3) {
          for (let i = lastReqFrame + 1; i <= frameToRequest; i++) {
            request(i)
          }
        } else {
          request(lastReqFrame)
        }
        lastReqFrame = frameToRequest

        if (
          lastPingTime === 0 ||
          (Date.now() - lastPingTime > PingInterval && currentPing !== 0)
        ) {
          currentPing = 0
          lastPingTime = Date.now()
          socket.timeout(StuckTimeout).emit('ping')
        } else if (
          currentPing === 0 && Date.now() - lastPingTime > StuckTimeout
        ) {
          netErrHandler()
        }

        nextRequestInterval = getRequestInterval()

        if (playStartTime === 0 && avgAnsTime !== 0) {
          playStartTime = -1 // pending
          setTimeout(() => { feedStart() }, FeedDelay)
        }
      }

      if (nextRequestInterval != null) {
        if (playing) {
          setTimeout(() => {
            requestCycle()
          }, nextRequestInterval)
        }
      }
    }

    const feedCycle = (): void => {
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

        if (newFrame > currentFrame &&
          newAif.height > 0 && newAif.width > 0 // ignore transmission fault
        ) {
          lastAifSetTime = performance.now()
          setPreparing(false)
          setAif(newAif)
          setColorOnToggling(colorOn !== !newAif.isMonochrome)
          currentFrame = newFrame
          pastFrameCount++

          if (currentFrame >= sizeChangingFrame) {
            if (sizeChangingFrame !== 0) {
              setSizeChanging(false)
              sizeChangingFrame = 0
              screenSize = { width: newAif.width, height: newAif.height }
            }
          }
        }

        let frameIndexToDrop = frameQueue.length - 1
        for (; frameIndexToDrop >= newAifIndex; frameIndexToDrop--) {
          if (
            frameQueue[frameIndexToDrop].referredBy.length !== 0 &&
            frameQueue[frameIndexToDrop].referredBy.findIndex(n => n > currentFrame) !== -1
          ) {
            break
          }
        }
        frameIndexToDrop += 1
        frameQueue.length = frameIndexToDrop

        if (subtitleArray != null) {
          const subtitleTime = ((currentFrame - ServerFirstFrame) * interframeTime) / 1000
          setCurrentSubtitle(pickSubtitle(subtitleTime, subtitleArray))
        }
      }

      if (frameQueue.length > 0) {
        nextFeedInterval = Math.max(
          MinFrameInterval,
          (frameQueue[frameQueue.length - 1].n - firstFrame) * interframeTime -
          (Date.now() - playStartTime)
        )
      } else if (
        playStartTime !== 0 &&
        frameToPresent >= record.catalog.last_frame
      ) {
        endPlay()
      } else {
        nextFeedInterval = MinFrameInterval
      }

      if (nextFeedInterval != null) {
        if (playing) {
          setTimeout(() => {
            feedCycle()
          }, nextFeedInterval)
        }
      }

      syncAudio()

      if (
        Date.now() - lastUpdateStatsTime > StatsUpdateInterval ||
        nextFeedInterval == null
      ) {
        void refreshStats()
      }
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

        avgAnsTime = (
          avgAnsTime === 0
            ? responseTime - thisReqTime - currentPing
            : avgAnsTime * 0.2 + (
              responseTime - thisReqTime - currentPing
            ) * 0.8
        )
      }

      calcBitrate = async () => {
        const compressedBytes = await evalCompressedSize(buf)
        return (compressedBytes * 8 / (interframeTime / 1000))
      }
    }

    const request = (n: number): void => {
      reqTime.unshift({ n, t: Date.now() })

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

      if (frameQueue.length > 0 &&
        frameQueue[0].aif.width === width && frameQueue[0].aif.height === height &&
        frameQueue[0].aif.isMonochrome === !colorOn) {
        frameQueue[0].referredBy.unshift(n)
        socket.timeout(StuckTimeout).emit('fr', width, height, n, frameQueue[0].n, !colorOn)
      } else {
        socket.timeout(StuckTimeout).emit('f', width, height, n, !colorOn)
      }
    }

    const getRequestInterval = (): number => {
      const cellCount = screenSize != null
        ? screenSize.width * screenSize.height
        : 0
      const restrictedSize = Math.max(
        MinFrameInterval,
        ((colorOn ? 4 : 1) * cellCount) / MaxByteRate
      )

      let ans: number
      const candidates: number[] = [
        avgAnsTime,
        interframeTime,
        restrictedSize,
        avgRenderTime
      ]

      // console.log(candidates)

      if (candidates[0] > candidates[1] &&
        candidates[0] > candidates[2] &&
        candidates[0] > candidates[3]) {
        ans = candidates[0]
        fpsReason = FpsReason.NETWORK
      } else if (candidates[1] > candidates[2] &&
        candidates[1] > candidates[3]) {
        ans = candidates[1]
        fpsReason = FpsReason.ORIGINAL
      } else if (candidates[2] > candidates[3]) {
        ans = candidates[2]
        fpsReason = FpsReason.RESTRICTED
      } else {
        ans = candidates[3]
        fpsReason = FpsReason.RENDER
      }

      fps = 1000 / ans
      return ans * 0.9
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
      pastFrameCount = 0
      lastUpdateStatsTime = 0
      calcBitrate = async () => 0
      screenSize = null
      reqTime.length = 0
      frameQueue.length = 0

      setPreparing(true)
      setPlaying(true)
      if (audioState !== AudioState.NotExist && audio.current != null) {
        audio.current.muted = true
        audio.current.play().catch(() => { setUnmuted(false) })
        audio.current.currentTime = lastSetAudioTime = (
          firstFrame * interframeTime / 1000
        )
        firstFrame = (
          audio.current.currentTime * 1000 / interframeTime + ServerFirstFrame
        )
      }

      requestCycle()
    }

    const endPlay = (): void => {
      setColorOnToggling(false)
      setSizeChanging(false)
      setPreparing(false)

      setPlaying(false)
      setWorkerCalls(undefined)
      if (audioState !== AudioState.NotExist && audio.current != null) {
        audio.current.currentTime = 0
      }
      socket.disconnect()
    }

    const netErrHandler = (): void => {
      errorHandler('Network error, playback has been suspended.')
      playingHandler(false)
    }

    const audioErrHandler = (): void => {
      if (audio.current == null) return
      playingHandler(false)
      audio.current.pause()
      errorHandler(
        'Audio loading can not keep up. Please wait a bit and try again.',
        audio.current.currentTime, lastSetAudioTime,
        (Date.now() - (playStartTime - interframeTime * firstFrame)) / 1000
      )

      audio.current.currentTime = lastSetAudioTime
    }

    const syncAudio = (): void => {
      const virtualStartTime = playStartTime - interframeTime * firstFrame

      if (audioState === AudioState.Ready && audio.current != null) {
        const assumingTime = (): number => (Date.now() - virtualStartTime) / 1000
        let err = false
        audioDrift = audio.current.currentTime - assumingTime()

        // console.log(
        //   [audio.current.currentTime, lastSetAudioTime, assumingTime(), playStartTime]
        //     .map(n => n.toFixed(6)).join(' '),
        //   audioFollowingTests, audioActiveTests, firstFrame
        // )
        if (audioActiveTests < 15) {
          if (audio.current.currentTime - assumingTime() > AudioDriftThreshold / 1000) {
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
              2 * AudioDriftThreshold / 1000
            ) || (
              assumingTime() - lastSetAudioTime >
              2 * AudioDriftThreshold / 1000
            )
          ) {
            err = true
          }
        } else {
          if (Math.abs(audio.current.currentTime - lastSetAudioTime) > 1e-6) {
            if (
              Math.abs(audioDrift) > AudioDriftThreshold / 1000 &&
              !(
                audioFollowingTests !== 0 &&
                audio.current.currentTime < lastSetAudioTime + 0.5 &&
                audioDrift > 0
              )
            ) {
              let i = 0

              for (; i < 2; i++) {
                audio.current.currentTime = lastSetAudioTime = (
                  audioFollowingTests === 0 ||
                    audio.current.currentTime > lastSetAudioTime + 0.5
                    ? assumingTime()
                    : assumingTime() + Math.max(
                      0, 0.618 * (assumingTime() - lastSetAudioTime)
                    )
                )

                if (Math.abs(
                  audio.current.currentTime - lastSetAudioTime
                ) < AudioDriftThreshold / 1000) {
                  audioFollowingTests = 1
                  break
                }
              }

              if (i === 2) { err = true }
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
              assumingTime() - lastSetAudioTime > StuckTimeout
            )
          }
        }

        if (err) {
          audioErrHandler()
        }
      }
    }

    const feedStart = (): void => {
      if (audioState !== AudioState.NotExist && audio.current != null) {
        audio.current.currentTime = lastSetAudioTime = (
          firstFrame * interframeTime / 1000
        )
        audio.current.muted = !unmuted
      }

      playStartTime = Date.now()

      const followAudioStart = (): void => {
        if (audioState === AudioState.NotExist || audio.current == null) {
          feedCycle()
          return
        } else if (
          Math.abs(audio.current.currentTime - lastSetAudioTime) > 1e-6
        ) {
          audioFollowingTests = 0
          lastSetAudioTime = audio.current?.currentTime ?? 0
          audioActiveTests++

          if (audioActiveTests > 1) {
            currentFrame = firstFrame - ServerFirstFrame
            feedCycle()
            return
          }
        } else if (Date.now() - playStartTime > StuckTimeout) {
          audioErrHandler()
          return
        }

        setTimeout(followAudioStart, 1)
      }

      audioActiveTests = 0
      lastSetAudioTime = audio.current?.currentTime ?? 0
      followAudioStart()
    }

    const refreshStats = async (): Promise<void> => {
      let bitrate = 0

      try {
        bitrate = await calcBitrate()
      } catch { }

      setStats({
        frameNumber: currentFrame,
        fps,
        fpsReason,
        bitrate,
        audioDrift,
        skippedFrames: currentFrame - firstFrame + 1 - pastFrameCount,
        ping: currentPing
      })
      lastUpdateStatsTime = Date.now()
    }

    const loadScreenSize = (): void => {
      const aifInitSize = globalThis.aifInitSize
      if (
        aifInitSize != null && Array.isArray(aifInitSize) &&
        aifInitSize.length === 2 &&
        Number.isInteger(aifInitSize[0]) && aifInitSize[0] > 0 &&
        Number.isInteger(aifInitSize[1]) && aifInitSize[1] > 0 &&
        zoomOutEnabled(aifInitSize[0] as number, aifInitSize[1] as number) &&
        zoomInEnabled(aifInitSize[0] as number, aifInitSize[1] as number, !colorOn)
      ) {
        maxScreenSize = {
          width: aifInitSize[0], height: aifInitSize[1]
        }
      }
    }

    setPreparing(true)
    loadScreenSize()
    const socket = io(
      'https://srv.strear.cc',
      {
        // transports: ['websocket'], // CORS solution
        path: '/ax/saam/api/channel-s',
        query: { videoId: record.id }
      }
    )
    socket.on('r', onResponsed)
    socket.on('pingback', () => {
      currentPing = 1 + Date.now() - lastPingTime
    })
    beginPlay()
  }

export default getPlayerWorker
