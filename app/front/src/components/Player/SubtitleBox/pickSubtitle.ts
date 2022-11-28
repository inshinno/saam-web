export type SubtitleCues = Array<{
  startSeconds: number
  endSeconds: number
  text: string
}>

const timestampToSeconds = (srtTimestamp: string): number => {
  const match = srtTimestamp.trim().match(/(\d+):(\d+):(\d+).(\d+)/)
  if (match == null) return NaN

  const [, hours, minutes, seconds, milliseconds] = match
  return (
    parseInt(milliseconds) * 0.001 +
    parseInt(seconds) +
    60 * parseInt(minutes) +
    3600 * parseInt(hours)
  )
}

const checkSrtValidity = (srt: string): boolean => {
  const timeExp = /^(.+)\r?\n(\d+:\d+:\d+.\d+) --> (\d+:\d+:\d+.\d+)\r?\n/g
  return timeExp.test(srt)
}

const parseSubtitle = (srt?: string): SubtitleCues | null => {
  if (srt == null) return null
  srt = srt.replace(/\r/g, '')

  const timeExp = /(.+)\r?\n(\d+:\d+:\d+.\d+) --> (\d+:\d+:\d+.\d+)/g
  const dataArray = srt.split(timeExp)
  dataArray.shift()

  const items: SubtitleCues = []
  for (let i = 0; i < dataArray.length; i += 4) {
    items.push({
      startSeconds: timestampToSeconds(dataArray[i + 1]),
      endSeconds: timestampToSeconds(dataArray[i + 2]),
      text: dataArray[i + 3].trim()
    })
  }

  items.sort((a, b) => a.startSeconds - b.startSeconds)

  return items.length > 0 ? items : null
}

const pickSubtitle = (
  seconds: number, subtitles: SubtitleCues
): string | undefined => {
  const foundIndex = (
    subtitles.findIndex(({ startSeconds, endSeconds }) => (
      seconds >= startSeconds && seconds <= endSeconds
    ))
  )
  const ans = subtitles[foundIndex]?.text
  if (foundIndex > 10) {
    subtitles.push(...subtitles.splice(0, foundIndex))
  }

  return ans
}

export { parseSubtitle, checkSrtValidity, pickSubtitle }
