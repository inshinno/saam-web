const secondsToTime = (seconds: number): string => {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  return [
    h,
    m > 9 ? m : ((h !== 0) ? `0${m}` : m.toString()),
    s > 9 ? s : `0${s}`
  ].filter(Boolean).join(':')
}

const humanBitrate = (size: number): string => {
  const i = size === 0 ? 0 : Math.max(0, Math.floor(Math.log(size) / Math.log(1000)))
  return `${(size / Math.pow(1024, i)).toFixed(2)} ${['b', 'kb', 'Mb', 'Gb', 'Tb'][i]}ps`
}

export { secondsToTime, humanBitrate }
