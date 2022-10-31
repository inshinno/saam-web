export interface AIF {
  width: number
  height: number
  isMonochrome: boolean
  data: ArrayBuffer
}

const aifFromRawData = (data: ArrayBuffer): AIF => {
  const buf = new Int32Array(data, 0, 1)
  return {
    width: Math.abs(buf[0]),
    height: Math.floor((data.byteLength - 4) / Math.abs(buf[0])) / (buf[0] < 0 ? 1 : 4),
    isMonochrome: buf[0] < 0,
    data: data.slice(4)
  }
}

const aifFromReferredData = (updateList: ArrayBuffer, referree: AIF): AIF => {
  const data = new ArrayBuffer(referree.data.byteLength)
  const dataView = new DataView(data, 0)
  new Uint8Array(data).set(new Uint8Array(referree.data))

  const updateView = new DataView(updateList)

  for (let i = 0; i < updateList.byteLength;) {
    const index = updateView.getUint16(i)
    i += 2
    const valLength = updateView.getUint16(i)
    i += 2

    if (referree.isMonochrome) {
      for (let j = 0; j < valLength; j++) {
        dataView.setUint8(index + j, updateView.getUint8(i))
        i += 1
      }
    } else {
      for (let j = 0; j < valLength; j++) {
        dataView.setUint32((index + j) * 4, updateView.getUint32(i), true)
        i += 4
      }
    }
  }

  return { ...referree, data }
}

// uint8: ascii char
// uint32: [ 8: red, 8: green, 8: blue, 8: ascii char ]

const aifGetBuf = (a: AIF): Uint8Array | Uint32Array => (
  a.isMonochrome ? new Uint8Array(a.data) : new Uint32Array(a.data)
)

export { aifFromRawData, aifFromReferredData, aifGetBuf }
