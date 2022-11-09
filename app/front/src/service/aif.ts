import fileToAif from '../native/file-to-aif'
import { getServerPath } from './catalog'
import { FirstFrameSize, ServerFirstFrame } from './responses'

const loadAif = (
  width: number, height: number, videoId: string, frame: number, monochrome: boolean
): ArrayBuffer => (
  fileToAif(
    width, height, getServerPath(
      videoId, `${Math.max(ServerFirstFrame, frame)}.jpg`
    ), monochrome
  )
)

const loadFirstFrame = (
  videoId: string
): ArrayBuffer | undefined => {
  const aifData = loadAif(
    FirstFrameSize[0], FirstFrameSize[1], videoId, ServerFirstFrame, false
  )

  const notBlank = new Uint32Array(aifData, 4).some(n => n !== 0x20000000)

  return notBlank ? aifData : undefined
}

const aifDiff = (
  m: boolean, target: ArrayBuffer, source: ArrayBuffer
): ArrayBuffer | null => {
  const srcArray = (
    m ? new Uint8Array(source, 4) : new Uint32Array(source, 4)
  )
  const dstArray = (
    m ? new Uint8Array(target, 4) : new Uint32Array(target, 4)
  )
  const diffList: Array<{ index: number, val: number[] }> = []
  let listBufLength = 0

  for (let i = 0; i < dstArray.length; i++) {
    if (srcArray[i] !== dstArray[i]) {
      const lastDiff = diffList[diffList.length - 1]
      if (
        lastDiff != null &&
        lastDiff.index + lastDiff.val.length === i
      ) {
        lastDiff.val.push(dstArray[i])
        listBufLength += m ? 1 : 4
      } else {
        diffList.push({ index: i, val: [dstArray[i]] })
        listBufLength += m ? 5 : 8
      }

      if (listBufLength >= target.byteLength) {
        return null
      }
    }
  }

  const ansBuffer = new ArrayBuffer(listBufLength)
  const ansView = new DataView(ansBuffer)
  let i = 0
  for (const { index, val } of diffList) {
    ansView.setUint16(i, index)
    i += 2
    ansView.setUint16(i, val.length)
    i += 2
    for (const v of val) {
      if (m) {
        ansView.setUint8(i, v)
        i += 1
      } else {
        ansView.setUint32(i, v)
        i += 4
      }
    }
  }

  return ansBuffer
}

export { FirstFrameSize, loadAif, loadFirstFrame, aifDiff }
