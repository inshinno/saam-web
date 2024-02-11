import { type CatalogItem } from '../../../service/interface'
import { humanBitrate, secondsToTime } from '../../../utils'
import { type AIF } from '../../ImageFrame/aif'

const getStatsText = (
  frameNumber: number, fps: number, bitrate: number,
  audioDrift: number, skippedFrames: number, ping: number,
  aif: AIF | undefined, catalog: CatalogItem
): { statsText: string, moreStatsText: string[] } => {
  const framerate = catalog.framerate[0] / catalog.framerate[1]
  const currentTime = secondsToTime(frameNumber / framerate)
  const totalTime = secondsToTime(catalog.last_frame / framerate)

  return {
    statsText: (
      `${currentTime} / ${totalTime} - ${fps.toFixed(2)} fps`
    ),
    moreStatsText: (
      aif != null
        ? [
          `${aif.width} × ${aif.height}, ${humanBitrate(bitrate)}` +
          ` [${(bitrate / catalog.original_bitrate).toFixed(1)}×$]`,
          ` audio ${(audioDrift > 0 ? '+' : '') + (audioDrift * 1000).toFixed(0)
          } ms, skip ${Math.max(0, skippedFrames / catalog.last_frame * 100).toFixed(2)
          }%, delay ${ping !== 0 ? `${ping} ms` : '...'}`
          ]
        : [humanBitrate(0.0)]
    )
  }
}

export { getStatsText }
